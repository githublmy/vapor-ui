#!/usr/bin/env node
/**
 * vp-table 拍平表格纯逻辑回归测试
 *
 *   node tools/verify-table.mjs
 */

import { createRequire } from 'node:module'
import { mkdtempSync, existsSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-table] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-table-test-'))
process.on('exit', () => {
	try { rmSync(outDir, { recursive: true, force: true }) } catch {}
})

const outFile = join(outDir, 'table_bundle.cjs')
esbuild.buildSync({
	stdin: {
		contents: `
			export * as tl from './uni_modules/vapor-ui/components/vp-table/table-logic.ts'
			export * as ts from './uni_modules/vapor-ui/components/vp-table/table-styles.ts'
		`,
		resolveDir: root,
		loader: 'ts'
	},
	bundle: true,
	platform: 'node',
	format: 'cjs',
	target: 'node18',
	nodePaths: [join(root, 'docs/node_modules')],
	logLevel: 'warning',
	outfile: outFile
})

const { tl, ts } = require(outFile)

let passed = 0
let failed = 0
function assert(cond, msg) { if (!cond) throw new Error(msg || 'assertion failed') }
function assertEq(a, b, msg) {
	if (JSON.stringify(a) !== JSON.stringify(b)) {
		throw new Error(`${msg || 'mismatch'}: expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`)
	}
}
async function test(name, fn) {
	try {
		await fn()
		console.log(`  ✓ ${name}`)
		passed++
	} catch (e) {
		console.error(`  ✗ ${name}: ${e && e.message ? e.message : e}`)
		failed++
	}
}

console.log('\nvp-table 回归测试\n')

await test('列宽自适应分配：弹性列填满容器、宽表保持真实总宽触发横滚', () => {
	// 总宽小于容器 360px：多余空间均分给未设 width 的弹性列
	const narrow = tl.computeTableColumnLayout({
		columns: [
			{ field: 'name', title: '姓名' },
			{ field: 'age', title: '年龄', width: 80 },
			{ field: 'dept', title: '部门' }
		],
		containerWidth: 360,
		showIndex: false,
		indexWidth: 48
	})
	assertEq(narrow.hasFixedLeft, false)
	assertEq(narrow.totalWidth, 360)
	assertEq(narrow.allColumns[1].computedWidth, 80)
	assertEq(narrow.allColumns[0].computedWidth, 140)
	assertEq(narrow.allColumns[2].computedWidth, 140)

	// 宽表超出容器：不挤压，保留真实列宽
	const wide = tl.computeTableColumnLayout({
		columns: [
			{ field: 'a', title: 'A', width: 120 },
			{ field: 'b', title: 'B', width: 150 },
			{ field: 'c', title: 'C', width: 150 },
			{ field: 'd', title: 'D', width: 120 }
		],
		containerWidth: 360,
		showIndex: false,
		indexWidth: 48
	})
	assertEq(wide.totalWidth, 540)
	assertEq(wide.scrollTotalWidth, 540)
})

await test('左侧冻结列分区、隐藏列过滤与序号列归属', () => {
	const layout = tl.computeTableColumnLayout({
		columns: [
			{ field: 'dept', title: '部门', width: 100 },
			{ field: 'name', title: '产品', width: 110, fixed: 'left' },
			{ field: 'secret', title: '隐藏', width: 90, hidden: true },
			{ field: 'sales', title: '销量', width: 90, ellipsis: false }
		],
		containerWidth: 360,
		showIndex: true,
		indexWidth: 48
	})
	assertEq(layout.hasFixedLeft, true)
	assertEq(layout.indexInFixed, true)
	assertEq(layout.fixedColumns.map((c) => c.field), ['name'])
	assertEq(layout.scrollColumns.map((c) => c.field), ['dept', 'sales'])
	assertEq(layout.fixedTotalWidth, 158) // 48 + 110
	// 左固定列开启时强制单行省略以保障左右行高 1:1 对齐
	assertEq(layout.scrollColumns[1].resolvedEllipsis, true)
	// 坐标偏移校验：左固定 name 位于序号列 48 之后
	assertEq(layout.fixedColumns[0].zoneOffsetLeft, 48)
	assertEq(layout.scrollColumns[0].zoneOffsetLeft, 0)
})

await test('flatten 拍平行点击坐标反算：精准命中列并跳过序号列', () => {
	const layout = tl.computeTableColumnLayout({
		columns: [
			{ field: 'dept', title: '部门', width: 100 },
			{ field: 'owner', title: '负责人', width: 80 },
			{ field: 'rev', title: '营收', width: 120 }
		],
		containerWidth: 348,
		showIndex: true,
		indexWidth: 48
	})
	// 落在序号列 [0, 48) -> null
	assertEq(tl.resolveClickedColumnByOffsetX(layout.scrollColumns, 20), null)
	// 落在 dept [48, 148)
	assertEq(tl.resolveClickedColumnByOffsetX(layout.scrollColumns, 48)?.field, 'dept')
	assertEq(tl.resolveClickedColumnByOffsetX(layout.scrollColumns, 147)?.field, 'dept')
	// 落在 owner [148, 228)
	assertEq(tl.resolveClickedColumnByOffsetX(layout.scrollColumns, 150)?.field, 'owner')
	// 落在 rev [228, 348)
	assertEq(tl.resolveClickedColumnByOffsetX(layout.scrollColumns, 300)?.field, 'rev')
	// 越界 -> null，末列最右边界 0.5px 容错命中末列
	assertEq(tl.resolveClickedColumnByOffsetX(layout.scrollColumns, 348)?.field, 'rev')
	assertEq(tl.resolveClickedColumnByOffsetX(layout.scrollColumns, 348.4)?.field, 'rev')
	assertEq(tl.resolveClickedColumnByOffsetX(layout.scrollColumns, -5), null)
	assertEq(tl.resolveClickedColumnByOffsetX(layout.scrollColumns, 500), null)
})

await test('边界防护：rpx 基于屏幕宽换算、全固定列自动退化、固定列超宽保护', () => {
	// 1. rpx 严格按 windowWidth/750 换算，不受窄 containerWidth 影响
	assertEq(tl.parseColumnWidthPx('200rpx', 200, 375), 100)
	assertEq(tl.parseColumnWidthPx('50%', 200, 375), 100)

	// 2. 所有列都设 fixed='left' 时退化为单区铺满，不渲染 0px 空右区
	const allFixed = tl.computeTableColumnLayout({
		columns: [
			{ field: 'a', title: 'A', width: 100, fixed: 'left' },
			{ field: 'b', title: 'B', width: 100, fixed: 'left' }
		],
		containerWidth: 360,
		windowWidth: 390,
		showIndex: false,
		indexWidth: 48
	})
	assertEq(allFixed.hasFixedLeft, false)
	assertEq(allFixed.fixedColumns.length, 0)
	assertEq(allFixed.scrollColumns.length, 2)
	assertEq(allFixed.totalWidth, 360)
	assertEq(allFixed.canScrollX, false)

	// 3. 左固定列过宽时按比例收缩，至少为右侧预留 80px 可滚动视口
	const overFixed = tl.computeTableColumnLayout({
		columns: [
			{ field: 'f1', title: '固定1', width: 200, fixed: 'left' },
			{ field: 'f2', title: '固定2', width: 200, fixed: 'left' },
			{ field: 's1', title: '滚动1', width: 120 }
		],
		containerWidth: 360,
		windowWidth: 390,
		showIndex: false,
		indexWidth: 48
	})
	assertEq(overFixed.hasFixedLeft, true)
	assert(overFixed.fixedTotalWidth <= 280, `fixedTotalWidth should leave >=80px viewport, got ${overFixed.fixedTotalWidth}`)
	assertEq(overFixed.canScrollX, true)
})

await test('空值展示规范与点路径读取：空值留空不填占位符，0 和 false 正常保留', () => {
	const row = {
		id: 1,
		zero: 0,
		flag: false,
		emptyStr: '   ',
		nil: null,
		user: { name: '林致远' }
	}
	assertEq(tl.formatTableCellValue(row, { field: 'zero', title: '零' }, 0), '0')
	assertEq(tl.formatTableCellValue(row, { field: 'flag', title: '布尔' }, 0), 'false')
	assertEq(tl.formatTableCellValue(row, { field: 'emptyStr', title: '空白' }, 0), '')
	assertEq(tl.formatTableCellValue(row, { field: 'nil', title: '空' }, 0), '')
	assertEq(tl.formatTableCellValue(row, { field: 'missing', title: '缺失' }, 0), '')
	assertEq(tl.formatTableCellValue(row, { field: 'user.name', title: '姓名' }, 0), '林致远')

	const formatted = tl.formatTableCellValue(
		{ price: 99 },
		{ field: 'price', title: '价格', formatter: (_r, _c, v) => `¥${v}` },
		0
	)
	assertEq(formatted, '¥99')
})

await test('排序循环、本地稳定排序（数值与空值置底）与自定义排序', () => {
	assertEq(tl.getNextSortState('', '', 'price'), { field: 'price', order: 'asc' })
	assertEq(tl.getNextSortState('price', 'asc', 'price'), { field: 'price', order: 'desc' })
	assertEq(tl.getNextSortState('price', 'desc', 'price'), { field: '', order: '' })
	assertEq(tl.getNextSortState('price', 'desc', 'qty'), { field: 'qty', order: 'asc' })

	const rows = [
		{ id: 'a', val: 20 },
		{ id: 'b', val: null },
		{ id: 'c', val: 5 },
		{ id: 'd', val: 100 }
	]
	const col = { field: 'val', title: '数值', sortable: true }
	const asc = tl.sortTableRows(rows, 'val', 'asc', col)
	assertEq(asc.map((r) => r.id), ['c', 'a', 'd', 'b'])

	const desc = tl.sortTableRows(rows, 'val', 'desc', col)
	assertEq(desc.map((r) => r.id), ['d', 'a', 'c', 'b'])
})

await test('底部汇总行自动求和与空值留空、自定义汇总函数', () => {
	const layout = tl.computeTableColumnLayout({
		columns: [
			{ field: 'name', title: '商品' },
			{ field: 'price', title: '单价', summable: false },
			{ field: 'qty', title: '销量' },
			{ field: 'amount', title: '总额' }
		],
		containerWidth: 360,
		showIndex: false,
		indexWidth: 48
	})
	const rows = [
		{ name: 'A', price: 10, qty: 2, amount: 20.5 },
		{ name: 'B', price: 20, qty: 3, amount: 60.25 }
	]
	const map = tl.computeTableSummaryMap({
		columns: layout.allColumns,
		rows,
		showIndex: false,
		summaryLabel: '合计'
	})
	assertEq(map.name, '合计')
	assertEq(map.price, '')
	assertEq(map.qty, '5')
	assertEq(map.amount, '80.75')

	const customMap = tl.computeTableSummaryMap({
		columns: layout.allColumns,
		rows,
		showIndex: false,
		summaryLabel: '合计',
		summaryMethod: () => ({ name: '总计', price: null, qty: 5, amount: '¥80.75' })
	})
	assertEq(customMap.name, '总计')
	assertEq(customMap.price, '')
	assertEq(customMap.amount, '¥80.75')
})

await test('右侧冻结与左右同冻三区布局、边界防护与全冻结退化', () => {
	// 纯右侧冻结：中间滚动区在前、右固定列在后，序号列留在滚动区左起
	const rightOnly = tl.computeTableColumnLayout({
		columns: [
			{ field: 'a', title: 'A', width: 100 },
			{ field: 'b', title: 'B', width: 120 },
			{ field: 'op', title: '操作', width: 90, fixed: 'right' }
		],
		containerWidth: 360,
		showIndex: true,
		indexWidth: 48
	})
	assertEq(rightOnly.hasFixedLeft, false)
	assertEq(rightOnly.hasFixedRight, true)
	assertEq(rightOnly.indexInFixed, false)
	assertEq(rightOnly.scrollColumns.map((c) => c.field), ['a', 'b'])
	assertEq(rightOnly.fixedRightColumns.map((c) => c.field), ['op'])
	assertEq(rightOnly.fixedRightTotalWidth, 90)
	assertEq(rightOnly.scrollTotalWidth, 270) // 48 + 100 + 120 + 2（容器补齐均分给中间滚动列，右固定列不参与扩张）
	assertEq(rightOnly.scrollColumns[0].zoneOffsetLeft, 48)
	assertEq(rightOnly.fixedRightColumns[0].zoneOffsetLeft, 0)
	assertEq(rightOnly.fixedRightColumns[0].isFixedRight, true)
	assertEq(rightOnly.scrollColumns[0].resolvedEllipsis, true)
	// 右区点击坐标反算同样精准命中
	assertEq(tl.resolveClickedColumnByOffsetX(rightOnly.fixedRightColumns, 89)?.field, 'op')
	assertEq(tl.resolveClickedColumnByOffsetX(rightOnly.fixedRightColumns, 91), null)

	// 左右同冻：三区各就其位，序号列归左固定区
	const both = tl.computeTableColumnLayout({
		columns: [
			{ field: 'mid', title: '中间', width: 100 },
			{ field: 'name', title: '名称', width: 110, fixed: 'left' },
			{ field: 'op', title: '操作', width: 80, fixed: 'right' }
		],
		containerWidth: 360,
		showIndex: true,
		indexWidth: 48
	})
	assertEq(both.fixedColumns.map((c) => c.field), ['name'])
	assertEq(both.scrollColumns.map((c) => c.field), ['mid'])
	assertEq(both.fixedRightColumns.map((c) => c.field), ['op'])
	assertEq(both.fixedTotalWidth, 158) // 48 + 110
	assertEq(both.totalWidth, 360) // 158 + 100 + 80 = 338，差额 22 补齐到中间滚动列后铺满容器
	assertEq(both.allColumns.map((c) => c.colIndex), [0, 1, 2])

	// 左右固定列过宽共同收紧，中间至少留 80px 可见宽
	const over = tl.computeTableColumnLayout({
		columns: [
			{ field: 'l', title: 'L', width: 200, fixed: 'left' },
			{ field: 'm', title: 'M', width: 120 },
			{ field: 'r', title: 'R', width: 200, fixed: 'right' }
		],
		containerWidth: 360,
		showIndex: false,
		indexWidth: 48
	})
	assert(over.fixedTotalWidth + over.fixedRightTotalWidth <= 280, `sides should leave >=80px viewport, got ${over.fixedTotalWidth + over.fixedRightTotalWidth}`)
	assertEq(over.canScrollX, true)

	// 全部列都冻结（左右混合）时退化为单区全宽、保持配置原序
	const allFixed = tl.computeTableColumnLayout({
		columns: [
			{ field: 'r', title: 'R', width: 100, fixed: 'right' },
			{ field: 'l', title: 'L', width: 100, fixed: 'left' }
		],
		containerWidth: 360,
		showIndex: false,
		indexWidth: 48
	})
	assertEq(allFixed.hasFixedLeft, false)
	assertEq(allFixed.hasFixedRight, false)
	assertEq(allFixed.scrollColumns.map((c) => c.field), ['r', 'l'])
	assertEq(allFixed.totalWidth, 360)
})

await test('拍平按列自定义插槽解析（customCell 按需隔离 flatten）', () => {
	const cols = [
		{ field: 'name', title: '姓名' },
		{ field: 'status', title: '状态', customCell: true },
		{ field: 'action', title: '操作', customCell: true }
	]
	// 无插槽时全走 flatten
	assertEq(tl.resolveCustomSlotUsage(cols, false, 'customCell'), {})
	// 传了 #cell 且部分列声明 customCell：仅声明列走插槽，其余列保留 flatten 拍平
	assertEq(tl.resolveCustomSlotUsage(cols, true, 'customCell'), {
		name: false,
		status: true,
		action: true
	})
	// 传了 #cell 但未在任何列声明 customCell：所有列走插槽
	const plainCols = [
		{ field: 'a', title: 'A' },
		{ field: 'b', title: 'B' }
	]
	assertEq(tl.resolveCustomSlotUsage(plainCols, true, 'customCell'), {
		a: true,
		b: true
	})
})

await test('table-styles：maxHeight 解析、滚动收紧、冻结区阴影与跨端指针 X 提取', () => {
	assertEq(ts.parseTableMaxHeightPx(260, 375), 260)
	assertEq(ts.parseTableMaxHeightPx('240px', 375), 240)
	assertEq(ts.parseTableMaxHeightPx('400rpx', 375), 200)
	assertEq(ts.parseTableMaxHeightPx('invalid', 375), 0)

	assertEq(
		ts.buildTableBodyScrollStyle({ maxHeightPx: 300, normalizedMaxHeight: '300px', rowCount: 3, rowHeight: 44, allSingleLine: true }),
		'height:132px;max-height:300px;'
	)
	assertEq(
		ts.buildTableBodyScrollStyle({ maxHeightPx: 300, normalizedMaxHeight: '300px', rowCount: 10, rowHeight: 44, allSingleLine: true }),
		'height:300px;max-height:300px;'
	)

	assertEq(ts.resolveTableFixedSideClass('left', false, true, true), 'vp-table__fixed-left--divided vp-table__fixed-left--shadow')
	assertEq(ts.resolveTableFixedSideClass('right', true, false, false), 'vp-table__fixed-right--divided')
	assertEq(ts.resolveTableRowClass({ rowIndex: 1, clickable: true, stripe: true, highlightCurrentRow: true, currentRowKey: 'r2', rowKey: 'r2' }), 'vp-table__row--clickable vp-table__row--stripe vp-table__row--current')

	assertEq(ts.resolveTablePointerClientX({ clientX: 88 }), 88)
	assertEq(ts.resolveTablePointerClientX({ detail: { x: 64 } }), 64)
	assertEq(ts.resolveTablePointerClientX({ changedTouches: [{ clientX: 42 }] }), 42)
	assert(Number.isNaN(ts.resolveTablePointerClientX(null)))
})

console.log(`\n通过 ${passed} 项，失败 ${failed} 项\n`)
if (failed > 0) process.exit(1)
