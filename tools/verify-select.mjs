#!/usr/bin/env node
/**
 * vp-select 纯函数核心逻辑回归测试
 *
 *   node tools/verify-select.mjs
 *
 * 借助 docs/node_modules 中的 esbuild 把 select-logic.ts 编译为 CJS 执行断言。
 */

import { createRequire } from 'node:module'
import { mkdtempSync, existsSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-select] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-select-test-'))
const cleanupOutDir = () => {
	try {
		rmSync(outDir, { recursive: true, force: true })
	} catch {}
}
process.on('exit', cleanupOutDir)

const logicOut = join(outDir, 'select-logic.cjs')

esbuild.buildSync({
	entryPoints: [join(root, 'uni_modules/vapor-ui/components/vp-select/select-logic.ts')],
	bundle: true,
	platform: 'node',
	format: 'cjs',
	target: 'node18',
	outfile: logicOut
})

const logic = require(logicOut)

let passed = 0
let failed = 0
const failures = []

function test(name, fn) {
	try {
		fn()
		passed++
	} catch (err) {
		failed++
		failures.push({ name, message: err.message })
	}
}

function assertEq(actual, expected, msg = '') {
	const a = JSON.stringify(actual)
	const e = JSON.stringify(expected)
	if (a !== e) {
		throw new Error(`${msg ? msg + '：' : ''}期望 ${e}，实际 ${a}`)
	}
}

const DEFAULT_KEYS = { labelKey: 'label', valueKey: 'value', disabledKey: 'disabled' }

test('支持对象与原始值数组归一化，严格区分 0 与 "0" 且按首条去重', () => {
	const list = logic.normalizeSelectOptions(
		[
			{ label: '杭州', value: 0 },
			{ label: '重复数字零', value: 0 },
			{ label: '字符零', value: '0' },
			'上海',
			{ label: '禁用项', value: 'x', disabled: true },
			{ label: '无效NaN', value: Number.NaN },
			null
		],
		DEFAULT_KEYS
	)
	assertEq(
		list.map((o) => ({ label: o.label, value: o.value, disabled: o.disabled })),
		[
			{ label: '杭州', value: 0, disabled: false },
			{ label: '字符零', value: '0', disabled: false },
			{ label: '上海', value: '上海', disabled: false },
			{ label: '禁用项', value: 'x', disabled: true }
		]
	)
})

test('支持自定义字段映射 labelKey / valueKey / disabledKey', () => {
	const list = logic.normalizeSelectOptions(
		[
			{ name: '湖滨店', id: 101, closed: false },
			{ name: '江南店', id: 102, closed: true }
		],
		{ labelKey: 'name', valueKey: 'id', disabledKey: 'closed' }
	)
	assertEq(list.length, 2)
	assertEq(list[0].label, '湖滨店')
	assertEq(list[0].value, 101)
	assertEq(list[1].disabled, true)
})

test('支持 disabledKey 传入函数动态判定禁用态（对象数组、原始值数组及异常兜底）', () => {
	const numList = logic.normalizeSelectOptions([5, 10, 15, 20], {
		labelKey: 'label',
		valueKey: 'value',
		disabledKey: (v) => v > 10
	})
	assertEq(
		numList.map((o) => ({ value: o.value, disabled: o.disabled })),
		[
			{ value: 5, disabled: false },
			{ value: 10, disabled: false },
			{ value: 15, disabled: true },
			{ value: 20, disabled: true }
		]
	)

	const objList = logic.normalizeSelectOptions(
		[
			{ name: 'A', id: 1, stock: 5 },
			{ name: 'B', id: 2, stock: 0 },
			{ name: 'C', id: 3, stock: 2 }
		],
		{
			labelKey: 'name',
			valueKey: 'id',
			disabledKey: (item, index) => item.stock <= 0 || index == 2
		}
	)
	assertEq(
		objList.map((o) => o.disabled),
		[false, true, true]
	)

	const safeList = logic.normalizeSelectOptions([{ label: '异常兜底', value: 1 }], {
		labelKey: 'label',
		valueKey: 'value',
		disabledKey: () => {
			throw new Error('boom')
		}
	})
	assertEq(safeList[0].disabled, false)
})

test('单选值解析：数字 0 为有效选中；空串仅在显式存在该选项时视为选中', () => {
	const opts = logic.normalizeSelectOptions(
		[
			{ label: '杭州', value: 0 },
			{ label: '成都', value: 1 }
		],
		DEFAULT_KEYS
	)
	const map = logic.buildOptionMap(opts)
	assertEq(logic.resolveSelectedValues(0, false, map), [0])
	assertEq(logic.resolveSelectedValues(null, false, map), [])
	assertEq(logic.resolveSelectedValues('', false, map), [])

	const withEmpty = logic.normalizeSelectOptions([{ label: '全部', value: '' }], DEFAULT_KEYS)
	const mapWithEmpty = logic.buildOptionMap(withEmpty)
	assertEq(logic.resolveSelectedValues('', false, mapWithEmpty), [''])
})

test('多选值解析、标签构建、折叠计数与单独移除', () => {
	const opts = logic.normalizeSelectOptions(
		[
			{ label: '研发中心', value: 'dev' },
			{ label: '市场中心', value: 'market' },
			{ label: '财务中心', value: 'finance' },
			{ label: '职能中心', value: 'office', disabled: true }
		],
		DEFAULT_KEYS
	)
	const map = logic.buildOptionMap(opts)
	const selected = logic.resolveSelectedValues(['dev', 'market', 'dev', 'finance'], true, map)
	assertEq(selected, ['dev', 'market', 'finance'])

	const remembered = logic.mergeRememberedLabels(selected, map, new Map())
	assertEq(logic.buildSelectionLabel(['dev'], remembered), '研发中心')

	const collapsed = logic.buildSelectionTags(selected, map, remembered, 2)
	assertEq(
		collapsed.tags.map((t) => ({ value: t.value, label: t.label, disabled: t.disabled })),
		[
			{ value: 'dev', label: '研发中心', disabled: false },
			{ value: 'market', label: '市场中心', disabled: false }
		]
	)
	assertEq(collapsed.collapsed, 1)

	const uncollapsed = logic.buildSelectionTags(['dev', 'office'], map, logic.mergeRememberedLabels(['dev', 'office'], map, new Map()), 0)
	assertEq(uncollapsed.tags.length, 2)
	assertEq(uncollapsed.tags[1].disabled, true)
	assertEq(uncollapsed.collapsed, 0)

	// 单独移除 dev 后，原本折叠的 finance 自动递补展示
	const afterRemove = logic.removeMultipleValue(selected, 'dev')
	assertEq(afterRemove, ['market', 'finance'])
	const nextTags = logic.buildSelectionTags(afterRemove, map, remembered, 2)
	assertEq(
		nextTags.tags.map((t) => t.value),
		['market', 'finance']
	)
	assertEq(nextTags.collapsed, 0)

	assertEq(logic.toggleMultipleValue(selected, 'market'), ['dev', 'finance'])
	assertEq(logic.toggleMultipleValue(['dev'], 'hr'), ['dev', 'hr'])
})

test('远程搜索跨页切换 options 后保留已选项名称记忆', () => {
	const page1 = logic.normalizeSelectOptions(
		[
			{ label: '林清远', value: 1001 },
			{ label: '周明哲', value: 1002 }
		],
		DEFAULT_KEYS
	)
	const mem1 = logic.mergeRememberedLabels([1001], logic.buildOptionMap(page1), new Map())
	assertEq(mem1.get(1001), '林清远')

	// 搜索新关键词后页面只剩其他成员，1001 仍保留「林清远」
	const page2 = logic.normalizeSelectOptions([{ label: '陈思琪', value: 1003 }], DEFAULT_KEYS)
	const mem2 = logic.mergeRememberedLabels([1001], logic.buildOptionMap(page2), mem1)
	assertEq(mem2.get(1001), '林清远')

	// 取消选中 1001 后不再残留缓存
	const mem3 = logic.mergeRememberedLabels([1003], logic.buildOptionMap(page2), mem2)
	assertEq(mem3.has(1001), false)
	assertEq(mem3.get(1003), '陈思琪')
})

test('本地搜索不区分大小写，远程/关闭模式不改动列表', () => {
	const opts = logic.normalizeSelectOptions(
		[
			{ label: 'Alpha 店', value: 1 },
			{ label: '湖滨旗舰店', value: 2 },
			{ label: '北站店', value: 3 }
		],
		DEFAULT_KEYS
	)
	assertEq(
		logic.filterSelectOptions(opts, 'local', 'alpha').map((o) => o.value),
		[1]
	)
	assertEq(
		logic.filterSelectOptions(opts, 'local', ' 湖滨 ').map((o) => o.value),
		[2]
	)
	assertEq(logic.filterSelectOptions(opts, 'remote', 'alpha').length, 3)
	assertEq(logic.filterSelectOptions(opts, 'none', 'alpha').length, 3)
})

test('键盘光标上下移动跳过禁用项并循环', () => {
	const rows = [{ disabled: true }, { disabled: false }, { disabled: true }, { disabled: false }]
	assertEq(logic.moveSelectCursor(rows, -1, 1), 1)
	assertEq(logic.moveSelectCursor(rows, 1, 1), 3)
	assertEq(logic.moveSelectCursor(rows, 3, 1), 1)
	assertEq(logic.moveSelectCursor(rows, -1, -1), 3)
	assertEq(logic.moveSelectCursor(rows, 1, -1), 3)
	assertEq(logic.moveSelectCursor([{ disabled: true }], -1, 1), -1)
})

test('初始滚动定位：首屏内保持顶部，超出首屏时将选中项居中对齐', () => {
	// 240px / 40px = 6 行，前 6 项（0..5）已在首屏内无需滚动
	assertEq(logic.computeInitialScrollAnchor(2, 1000, 40, 240), { anchorIndex: 0, scrollTop: 0 })
	// 第 15 项（下标 14）居中对齐到下标 12（480px）
	assertEq(logic.computeInitialScrollAnchor(14, 1000, 40, 240), { anchorIndex: 12, scrollTop: 480 })
	// 第 520 项（下标 519）居中对齐到下标 517（20680px）
	assertEq(logic.computeInitialScrollAnchor(519, 1000, 40, 240), { anchorIndex: 517, scrollTop: 20680 })
	// 末尾项（下标 999）钳制到最大起点 994（39760px）
	assertEq(logic.computeInitialScrollAnchor(999, 1000, 40, 240), { anchorIndex: 994, scrollTop: 39760 })
})

test('几何定位：下方充裕时向下展开并输出全屏遮罩层级', () => {
	const geo = logic.computeSelectGeometry(
		{ left: 20, top: 120, width: 320, height: 36 },
		{ width: 375, height: 812, safeTop: 44, safeBottom: 0 },
		{ maxHeight: 240, searchable: false, zIndex: 9995 }
	)
	assertEq(geo.above, false)
	assertEq(geo.panel.left, '20px')
	assertEq(geo.panel.width, '320px')
	assertEq(geo.panel.top, '162px')
	assertEq(geo.panel.zIndex, 9996)
	assertEq(geo.maskZIndex, 9995)
	assertEq(geo.limit, 240)
})

test('几何定位：靠近页面底部时自动向上翻转展开', () => {
	const geo = logic.computeSelectGeometry(
		{ left: 16, top: 720, width: 343, height: 36 },
		{ width: 375, height: 812, safeTop: 44, safeBottom: 0 },
		{ maxHeight: 240, searchable: true, zIndex: 10000 }
	)
	assertEq(geo.above, true)
	assertEq(geo.panel.bottom, '98px')
	assertEq(geo.panel.top, undefined)
	assertEq(geo.panel.zIndex, 10001)
	assertEq(geo.limit, 240)
})

test('几何定位：触发框滑出可见视口时返回 null 触发收起', () => {
	const geoOutTop = logic.computeSelectGeometry(
		{ left: 16, top: 0, width: 300, height: 36 },
		{ width: 375, height: 812, safeTop: 44, safeBottom: 0 },
		{ maxHeight: 240, searchable: false, zIndex: 9995 }
	)
	assertEq(geoOutTop, null)

	const geoOutBottom = logic.computeSelectGeometry(
		{ left: 16, top: 820, width: 300, height: 36 },
		{ width: 375, height: 812, safeTop: 44, safeBottom: 0 },
		{ maxHeight: 240, searchable: false, zIndex: 9995 }
	)
	assertEq(geoOutBottom, null)
})

test('全局下拉层互斥：打开新实例自动收起上一个实例', () => {
	let closedFirst = false
	const id1 = logic.registerActiveSelect(() => {
		closedFirst = true
	})
	assertEq(logic.isActiveSelect(id1), true)

	const id2 = logic.registerActiveSelect(() => {})
	assertEq(closedFirst, true)
	assertEq(logic.isActiveSelect(id1), false)
	assertEq(logic.isActiveSelect(id2), true)

	logic.unregisterActiveSelect(id2)
	assertEq(logic.isActiveSelect(id2), false)
})

if (failed > 0) {
	console.error(`❌ vp-select 回归测试失败：通过 ${passed}，失败 ${failed}`)
	for (const f of failures) {
		console.error(`  - ${f.name}: ${f.message}`)
	}
	process.exit(1)
} else {
	console.log(`✅ vp-select 回归测试全部通过：${passed} / ${passed}`)
}
