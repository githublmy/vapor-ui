#!/usr/bin/env node
/**
 * vp-tree-select 树形选择器纯逻辑回归测试
 *
 *   node tools/verify-tree-select.mjs
 *
 * 覆盖：索引构建与循环引用防护、数字 0 与原始 key 类型还原、自定义字段映射（字符串/函数）、
 * 单选与多选规范化（联动 / checkStrictly / leaf）、all/parent/leaf 三种回显策略与折叠计数、
 * 完整路径拼接与名称记忆、触发框移除标签联动重算（防父节点脏 key 复活）、
 * 自动展开祖先链、半选态载荷计算、参数归一化与中英语言包联动。
 */

import { createRequire } from 'node:module'
import { mkdtempSync, existsSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-tree-select] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-tree-select-test-'))
const cleanupOutDir = () => {
	try {
		rmSync(outDir, { recursive: true, force: true })
	} catch {}
}
process.on('exit', cleanupOutDir)

const outFile = join(outDir, 'tree-select-bundle.cjs')
const entryCode = `
export * as tsLogic from './uni_modules/vapor-ui/components/vp-tree-select/tree-select-logic.ts'
export * as localeCore from './uni_modules/vapor-ui/locale/core.ts'
export { en } from './uni_modules/vapor-ui/locale/lang/en.ts'
`

esbuild.buildSync({
	stdin: {
		contents: entryCode,
		resolveDir: root,
		loader: 'ts'
	},
	bundle: true,
	platform: 'node',
	format: 'cjs',
	target: 'node18',
	outfile: outFile
})

const { tsLogic, localeCore, en } = require(outFile)

let passed = 0
let failed = 0
const failures = []

function test(name, fn) {
	try {
		localeCore.resetLocale()
		fn()
		console.log(`  ✓ ${name}`)
		passed++
	} catch (err) {
		failed++
		failures.push({ name, message: err && err.message ? err.message : String(err) })
		console.error(`  ✗ ${name}: ${err && err.message ? err.message : err}`)
	}
}

function assertEq(actual, expected, msg = '') {
	const a = JSON.stringify(actual)
	const e = JSON.stringify(expected)
	if (a !== e) {
		throw new Error(`${msg ? msg + '：' : ''}期望 ${e}，实际 ${a}`)
	}
}

const orgTree = [
	{
		id: '1',
		label: '总部',
		children: [
			{
				id: '1-1',
				label: '技术中心',
				children: [
					{ id: '1-1-1', label: '前端组' },
					{ id: '1-1-2', label: '后端组' },
					{ id: '1-1-3', label: '已冻结小组', disabled: true }
				]
			},
			{
				id: '1-2',
				label: '产品中心',
				children: [
					{ id: '1-2-1', label: '设计组' },
					{ id: '1-2-2', label: '产品组' }
				]
			}
		]
	},
	{
		id: '2',
		label: '冻结分公司',
		disabled: true,
		children: [
			{ id: '2-1', label: '子部门' }
		]
	}
]

const numericTree = [
	{
		code: 0,
		title: '根节点',
		nodes: [
			{ code: 10, title: '子项 A' },
			{ code: 20, title: '子项 B', locked: true }
		]
	}
]

console.log('\nvp-tree-select 纯逻辑回归测试\n')

test('buildTreeSelectIndex：构建全量索引、防御循环引用与保留数字 0 原始 key', () => {
	const a = { id: 'a', label: 'A', children: [] }
	const b = { id: 'b', label: 'B', children: [a] }
	a.children.push(b)

	const cycleIdx = tsLogic.buildTreeSelectIndex([a])
	assertEq(cycleIdx.orderedKeys, ['a', 'b'])

	const numIdx = tsLogic.buildTreeSelectIndex(numericTree, {
		key: 'code',
		label: (n) => `[${n.code}]${n.title}`,
		children: 'nodes',
		disabled: (n) => n.locked === true
	})
	assertEq(numIdx.orderedKeys, ['0', '10', '20'])
	assertEq(numIdx.infoMap.get('0').rawKey, 0)
	assertEq(numIdx.infoMap.get('10').label, '[10]子项 A')
	assertEq(numIdx.infoMap.get('10').path, '[0]根节点 / [10]子项 A')
	assertEq(numIdx.disabledMap.get('20'), true)

	// 数字 0 在单选模式必须被视为有效值而非空值
	const zeroNormalized = tsLogic.normalizeTreeSelectKeys(0, numIdx, false, 'all', false)
	assertEq(zeroNormalized, ['0'])
	const zeroPayload = tsLogic.buildTreeSelectPayload(zeroNormalized, numIdx, {
		multiple: false,
		selectableType: 'all',
		checkStrictly: false,
		pathSeparator: ' / '
	})
	assertEq(zeroPayload.value, 0)
	assertEq(zeroPayload.keys, [0])
})

test('normalizeTreeSelectKeys：单选过滤禁用/非叶子，多选支持父节点展开与严格模式', () => {
	const idx = tsLogic.buildTreeSelectIndex(orgTree)

	// 单选：有效节点保留，禁用与继承禁用过滤，leaf 策略过滤父节点
	assertEq(tsLogic.normalizeTreeSelectKeys('1-1-1', idx, false, 'all', false), ['1-1-1'])
	assertEq(tsLogic.normalizeTreeSelectKeys('2-1', idx, false, 'all', false), [])
	assertEq(tsLogic.normalizeTreeSelectKeys('1-1', idx, false, 'leaf', false), [])
	assertEq(tsLogic.normalizeTreeSelectKeys('1-1-1', idx, false, 'leaf', false), ['1-1-1'])

	// 多选联动：传入父节点 1-1 自动展开全部未禁用子节点并排除禁用子节点 1-1-3
	assertEq(tsLogic.normalizeTreeSelectKeys(['1-1'], idx, true, 'all', false), ['1-1', '1-1-1', '1-1-2'])

	// 多选联动：逐个传入全部未禁用子节点，父节点 1-1 自动提升为完全勾选
	assertEq(tsLogic.normalizeTreeSelectKeys(['1-1-1', '1-1-2'], idx, true, 'all', false), ['1-1', '1-1-1', '1-1-2'])

	// 多选 leaf 模式：直接传父节点被忽略，只保留叶子节点
	assertEq(tsLogic.normalizeTreeSelectKeys(['1-1', '1-2-1'], idx, true, 'leaf', false), ['1-2-1'])

	// 多选 checkStrictly 模式：父子不联动且禁用父节点的子节点 2-1 仍可选
	assertEq(tsLogic.normalizeTreeSelectKeys(['1-1', '2', '2-1'], idx, true, 'all', true), ['1-1', '2-1'])

	// 异步数据未到达（空树）时暂存合法 key
	const emptyIdx = tsLogic.buildTreeSelectIndex([])
	assertEq(tsLogic.normalizeTreeSelectKeys(['1-1-1', '1-2-1'], emptyIdx, true), ['1-1-1', '1-2-1'])
})

test('resolveTreeSelectDisplay：单选路径拼接、多选 all/parent/leaf 策略与折叠计数', () => {
	const idx = tsLogic.buildTreeSelectIndex(orgTree)

	// 单选：节点名 vs 完整路径
	const singleName = tsLogic.resolveTreeSelectDisplay(['1-1-1'], idx, {
		multiple: false,
		checkStrictly: false,
		strategy: 'all',
		showPath: false,
		pathSeparator: ' / ',
		collapseCount: 0
	})
	assertEq(singleName.singleLabel, '前端组')

	const singlePath = tsLogic.resolveTreeSelectDisplay(['1-1-1'], idx, {
		multiple: false,
		checkStrictly: false,
		strategy: 'all',
		showPath: true,
		pathSeparator: ' > ',
		collapseCount: 0
	})
	assertEq(singlePath.singleLabel, '总部 > 技术中心 > 前端组')

	// 多选全选技术中心 + 设计组：keys = ['1-1', '1-1-1', '1-1-2', '1-2-1']
	const checked = ['1-1', '1-1-1', '1-1-2', '1-2-1']

	const stratAll = tsLogic.resolveTreeSelectDisplay(checked, idx, {
		multiple: true,
		checkStrictly: false,
		strategy: 'all',
		showPath: false,
		pathSeparator: ' / ',
		collapseCount: 2
	})
	assertEq(stratAll.tags.map((t) => t.key), ['1-1', '1-1-1'])
	assertEq(stratAll.collapsed, 2)
	assertEq(stratAll.displayCount, 4)

	const stratParent = tsLogic.resolveTreeSelectDisplay(checked, idx, {
		multiple: true,
		checkStrictly: false,
		strategy: 'parent',
		showPath: false,
		pathSeparator: ' / ',
		collapseCount: 0
	})
	assertEq(stratParent.tags.map((t) => t.key), ['1-1', '1-2-1'])
	assertEq(stratParent.tags.map((t) => t.label), ['技术中心', '设计组'])
	assertEq(stratParent.displayCount, 2)

	const stratLeaf = tsLogic.resolveTreeSelectDisplay(checked, idx, {
		multiple: true,
		checkStrictly: false,
		strategy: 'leaf',
		showPath: false,
		pathSeparator: ' / ',
		collapseCount: 0
	})
	assertEq(stratLeaf.tags.map((t) => t.key), ['1-1-1', '1-1-2', '1-2-1'])

	// checkStrictly 模式下不按父子策略合并折叠
	const stratStrict = tsLogic.resolveTreeSelectDisplay(['1-1', '1-1-1'], idx, {
		multiple: true,
		checkStrictly: true,
		strategy: 'parent',
		showPath: false,
		pathSeparator: ' / ',
		collapseCount: 0
	})
	assertEq(stratStrict.tags.map((t) => t.key), ['1-1', '1-1-1'])
})

test('removeTreeSelectTag：多选触发框移除标签时联动清除祖先/后代并防父节点脏 key 复活', () => {
	const idx = tsLogic.buildTreeSelectIndex(orgTree)
	const initial = ['1-1', '1-1-1', '1-1-2', '1-2-1']

	// 1. 联动模式移除叶子 1-1-1：祖先 1-1 必须一并取消全选，仅剩 1-1-2 与 1-2-1
	const r1 = tsLogic.removeTreeSelectTag(initial, '1-1-1', idx, 'all', false)
	assertEq(r1.changed, true)
	assertEq(r1.keys, ['1-1-2', '1-2-1'])
	// 再次规范化不得把 1-1-1 复活
	assertEq(tsLogic.normalizeTreeSelectKeys(r1.rawKeys, idx, true, 'all', false), ['1-1-2', '1-2-1'])

	// 2. 联动模式移除父节点 1-1（如 parent 策略展示时点掉父标签）：自身与所有后代均移除，仅剩 1-2-1
	const r2 = tsLogic.removeTreeSelectTag(initial, '1-1', idx, 'all', false)
	assertEq(r2.changed, true)
	assertEq(r2.keys, ['1-2-1'])

	// 3. 严格模式移除父节点 1-1：仅移除 1-1 自身，后代 1-1-1 / 1-1-2 保持勾选
	const r3 = tsLogic.removeTreeSelectTag(['1-1', '1-1-1', '1-1-2'], '1-1', idx, 'all', true)
	assertEq(r3.changed, true)
	assertEq(r3.keys, ['1-1-1', '1-1-2'])

	// 4. 禁用节点不可被移除
	const r4 = tsLogic.removeTreeSelectTag(['1-1-3', '1-1-1'], '1-1-3', idx, 'all', true)
	assertEq(r4.changed, false)
})

test('buildTreeSelectPayload：完整输出 keys/labels/paths/nodes 与半选态', () => {
	const idx = tsLogic.buildTreeSelectIndex(orgTree)
	const payload = tsLogic.buildTreeSelectPayload(['1-1-1'], idx, {
		multiple: true,
		selectableType: 'all',
		checkStrictly: false,
		pathSeparator: ' / '
	})
	assertEq(payload.value, ['1-1-1'])
	assertEq(payload.labels, ['前端组'])
	assertEq(payload.paths, ['总部 / 技术中心 / 前端组'])
	assertEq(payload.indeterminateKeys, ['1', '1-1'])
	assertEq(payload.indeterminateNodes.map((n) => n.label), ['总部', '技术中心'])

	// checkStrictly 或 leaf 模式下半选为空
	const strictPayload = tsLogic.buildTreeSelectPayload(['1-1-1'], idx, {
		multiple: true,
		selectableType: 'all',
		checkStrictly: true,
		pathSeparator: ' / '
	})
	assertEq(strictPayload.indeterminateKeys, [])
})

test('computeAutoExpandKeys：合并已选节点祖先链并保留原始类型去重', () => {
	const idx = tsLogic.buildTreeSelectIndex(orgTree)
	const expanded = tsLogic.computeAutoExpandKeys(['1-1-1', '1-2-1'], idx, ['1'])
	assertEq(expanded, ['1', '1-1', '1-2'])

	const numIdx = tsLogic.buildTreeSelectIndex(numericTree, {
		key: 'code',
		label: 'title',
		children: 'nodes'
	})
	const numExpanded = tsLogic.computeAutoExpandKeys(['10'], numIdx, [])
	assertEq(numExpanded, [0])
})

test('mergeTreeSelectRememberedLabels：树数据临时清空时保留已记忆标签', () => {
	const idx = tsLogic.buildTreeSelectIndex(orgTree)
	const mem1 = tsLogic.mergeTreeSelectRememberedLabels(['1-1-1'], idx, new Map(), true, ' / ')
	assertEq(mem1.get('1-1-1'), '总部 / 技术中心 / 前端组')

	const emptyIdx = tsLogic.buildTreeSelectIndex([])
	const mem2 = tsLogic.mergeTreeSelectRememberedLabels(['1-1-1'], emptyIdx, mem1, true, ' / ')
	const display = tsLogic.resolveTreeSelectDisplay(['1-1-1'], emptyIdx, {
		multiple: false,
		checkStrictly: false,
		strategy: 'all',
		showPath: true,
		pathSeparator: ' / ',
		collapseCount: 0,
		rememberedLabels: mem2
	})
	assertEq(display.singleLabel, '总部 / 技术中心 / 前端组')
})

test('入参归一化与国际化词条中英联动', () => {
	assertEq(tsLogic.resolveTreeSelectHeight(420), '420px')
	assertEq(tsLogic.resolveTreeSelectHeight('600rpx'), '600rpx')
	assertEq(tsLogic.resolveTreeSelectHeight('60%'), '360px', '禁止百分比导致弹窗内树高度塌陷')
	assertEq(tsLogic.resolveTreeSelectHeight(-10), '360px')
	assertEq(tsLogic.resolveTreeSelectPosition('right'), 'right')
	assertEq(tsLogic.resolveTreeSelectPosition('invalid'), 'bottom')
	assertEq(tsLogic.resolveTreeSelectSize('invalid'), 'medium')
	assertEq(tsLogic.resolveTreeSelectVariant('invalid'), 'outlined')
	assertEq(tsLogic.resolveTreeSelectCheckedStrategy('parent'), 'parent')
	assertEq(tsLogic.resolveTreeSelectCheckedStrategy('unknown'), 'all')

	// 语言包中英切换
	assertEq(localeCore.t('treeSelect.title'), '请选择')
	assertEq(localeCore.t('treeSelect.selectedCount', { count: 3 }), '已选 3 项')
	assertEq(localeCore.t('treeSelect.expandAll'), '展开全部')

	localeCore.setLocale('en', en)
	assertEq(localeCore.t('treeSelect.title'), 'Please select')
	assertEq(localeCore.t('treeSelect.selectedCount', { count: 3 }), '3 selected')
	assertEq(localeCore.t('treeSelect.collapseAll'), 'Collapse all')
})

cleanupOutDir()

if (failed > 0) {
	console.error(`\n❌ verify-tree-select 失败：${passed} 通过，${failed} 失败`)
	for (const f of failures) {
		console.error(`  - ${f.name}: ${f.message}`)
	}
	process.exit(1)
}

console.log(`\n✅ verify-tree-select 全部通过（${passed}/${passed}）\n`)
