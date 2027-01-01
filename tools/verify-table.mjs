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
	// 默认不开启单行省略（defaultEllipsis 默认 false），左固定与滚动列均允许自动换行（由三区行高同步保障齐平）
	assertEq(layout.scrollColumns[1].resolvedEllipsis, false)
	assertEq(layout.fixedColumns[0].resolvedEllipsis, false)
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
	assertEq(rightOnly.scrollColumns[0].resolvedEllipsis, false)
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
	// 左右冻结列滚动阴影：最左仅右侧有阴影、中间两侧均有、最右仅左侧有阴影、不可滚时均隐藏
	assertEq(ts.resolveTableScrollShadowState({ canScrollX: false, scrollLeft: 0, maxScrollLeft: 200 }), { left: false, right: false })
	assertEq(ts.resolveTableScrollShadowState({ canScrollX: true, scrollLeft: 0, maxScrollLeft: 200 }), { left: false, right: true })
	assertEq(ts.resolveTableScrollShadowState({ canScrollX: true, scrollLeft: 80, maxScrollLeft: 200 }), { left: true, right: true })
	assertEq(ts.resolveTableScrollShadowState({ canScrollX: true, scrollLeft: 199, maxScrollLeft: 200 }), { left: true, right: false })
	assertEq(ts.resolveTableScrollShadowState({ canScrollX: true, scrollLeft: 200, maxScrollLeft: 200 }), { left: true, right: false })
	assertEq(ts.resolveTableScrollShadowState({ canScrollX: true, scrollLeft: 0, maxScrollLeft: 1 }), { left: false, right: false })
	assertEq(ts.resolveTableRowClass({ rowIndex: 1, clickable: true, stripe: true, highlightCurrentRow: true, currentRowKey: 'r2', rowKey: 'r2' }), 'vp-table__row--clickable vp-table__row--stripe vp-table__row--current')

	assertEq(ts.resolveTablePointerClientX({ clientX: 88 }), 88)
	assertEq(ts.resolveTablePointerClientX({ detail: { x: 64 } }), 64)
	assertEq(ts.resolveTablePointerClientX({ changedTouches: [{ clientX: 42 }] }), 42)
	assert(Number.isNaN(ts.resolveTablePointerClientX(null)))
	assertEq(
		ts.resolveTableRowClass({ rowIndex: 0, clickable: false, stripe: false, highlightCurrentRow: false, currentRowKey: null, rowKey: 'k1', selected: true, expanded: true }),
		'vp-table__row--first vp-table__row--selected vp-table__row--expanded'
	)
})

await test('选择列与展开列布局归属、偏移补偿与坐标反算', () => {
	// 无固定列：selection(44) + expand(40) + index(48) = 132 位于滚动区最左侧
	const plain = tl.computeTableColumnLayout({
		columns: [
			{ field: 'name', title: '姓名', width: 100 },
			{ field: 'role', title: '角色', width: 120 }
		],
		containerWidth: 352,
		showIndex: true,
		indexWidth: 48,
		showSelection: true,
		selectionWidth: 44,
		showExpand: true,
		expandWidth: 40
	})
	assertEq(plain.selectionColWidth, 44)
	assertEq(plain.expandColWidth, 40)
	assertEq(plain.selectionInFixed, false)
	assertEq(plain.expandInFixed, false)
	assertEq(plain.scrollColumns[0].zoneOffsetLeft, 132)
	// 点击落在前三列系统辅助区均应返回 null，132 起命中 name 列
	assertEq(tl.resolveClickedColumnByOffsetX(plain.scrollColumns, 20), null)
	assertEq(tl.resolveClickedColumnByOffsetX(plain.scrollColumns, 131), null)
	assertEq(tl.resolveClickedColumnByOffsetX(plain.scrollColumns, 132)?.field, 'name')

	// 有左固定列：selection / expand / index 自动归入左固定区
	const fixed = tl.computeTableColumnLayout({
		columns: [
			{ field: 'name', title: '姓名', width: 100, fixed: 'left' },
			{ field: 'a', title: 'A', width: 120 },
			{ field: 'b', title: 'B', width: 120 }
		],
		containerWidth: 360,
		showIndex: false,
		indexWidth: 48,
		showSelection: true,
		selectionWidth: 44,
		showExpand: true,
		expandWidth: 40
	})
	assertEq(fixed.selectionInFixed, true)
	assertEq(fixed.expandInFixed, true)
	assertEq(fixed.fixedColumns[0].zoneOffsetLeft, 84)
	assertEq(fixed.fixedTotalWidth, 184)
	assertEq(fixed.scrollColumns[0].zoneOffsetLeft, 0)
})

await test('行选择纯逻辑：checkbox 多选、radio 单选、半选全选与跨页保留', () => {
	const rows = [
		{ id: 'r1', disabled: false },
		{ id: 'r2', disabled: true },
		{ id: 'r3', disabled: false }
	]
	const keys = ['r1', 'r2', 'r3']
	const rowSelectable = (row) => !row.disabled

	// 多选切换
	const s1 = tl.toggleTableRowSelection({ currentKeys: [], rowKey: 'r1', selectionType: 'checkbox' })
	assertEq(s1, { keys: ['r1'], selected: true })
	const h1 = tl.computeSelectionHeaderState({ rows, rowKeys: keys, selectedSet: new Set(s1.keys), rowSelectable })
	assertEq(h1, { selectableCount: 2, selectedCount: 1, allSelected: false, indeterminate: true })

	// 全选跳过禁用行 r2，并保留其他页已选的 offpage-9
	const allOn = tl.toggleTableAllSelection({ currentKeys: ['offpage-9', 'r1'], rows, rowKeys: keys, rowSelectable })
	assertEq(allOn, { keys: ['offpage-9', 'r1', 'r3'], selected: true })
	const h2 = tl.computeSelectionHeaderState({ rows, rowKeys: keys, selectedSet: new Set(allOn.keys), rowSelectable })
	assertEq(h2, { selectableCount: 2, selectedCount: 2, allSelected: true, indeterminate: false })

	// 取消全选仅移除当前页可选行，保留 offpage-9
	const allOff = tl.toggleTableAllSelection({ currentKeys: allOn.keys, rows, rowKeys: keys, rowSelectable })
	assertEq(allOff, { keys: ['offpage-9'], selected: false })

	// 单选模式自动互斥
	const rad1 = tl.toggleTableRowSelection({ currentKeys: ['r1'], rowKey: 'r3', selectionType: 'radio' })
	assertEq(rad1, { keys: ['r3'], selected: true })
	const selectedRows = tl.resolveSelectedRows(rows, keys, ['r1', 'r3'])
	assertEq(selectedRows.map((r) => r.id), ['r1', 'r3'])
})

await test('展开行纯逻辑：多开、手风琴互斥与行级禁展开过滤', () => {
	const rows = [
		{ id: 'e1', canExpand: true },
		{ id: 'e2', canExpand: false },
		{ id: 'e3', canExpand: true }
	]
	const keys = ['e1', 'e2', 'e3']
	const rowExpandable = (r) => r.canExpand

	const m1 = tl.toggleTableRowExpansion({ currentKeys: ['e1'], rowKey: 'e3', accordion: false })
	assertEq(m1, { keys: ['e1', 'e3'], expanded: true })

	const acc = tl.toggleTableRowExpansion({ currentKeys: ['e1'], rowKey: 'e3', accordion: true })
	assertEq(acc, { keys: ['e3'], expanded: true })
	const accClose = tl.toggleTableRowExpansion({ currentKeys: ['e3'], rowKey: 'e3', accordion: true })
	assertEq(accClose, { keys: [], expanded: false })

	assertEq(tl.expandAllTableRows({ rows, rowKeys: keys, rowExpandable }), ['e1', 'e3'])
})

await test('大表纵向虚拟滚动：阈值开关、O(1) 等高切片、含展开行 O(log N) 二分与定位偏移', () => {
	// 低于阈值不启用切片
	const small = tl.computeTableVirtualRange({
		rowCount: 20,
		rowHeight: 44,
		viewportHeight: 260,
		scrollTop: 0,
		virtual: true,
		threshold: 40,
		buffer: 5
	})
	assertEq(small.active, false)
	assertEq(small.startIndex, 0)
	assertEq(small.endIndex, 20)
	assertEq(small.totalHeight, 880)

	// 5000 行等高 O(1) 切片
	const bigMid = tl.computeTableVirtualRange({
		rowCount: 5000,
		rowHeight: 44,
		viewportHeight: 264,
		scrollTop: 44 * 1000,
		virtual: true,
		threshold: 40,
		buffer: 5
	})
	assertEq(bigMid.active, true)
	assertEq(bigMid.startIndex, 995)
	assertEq(bigMid.endIndex, 1011)
	assertEq(bigMid.topSpacerHeight, 995 * 44)
	assertEq(bigMid.bottomSpacerHeight, (5000 - 1011) * 44)
	assertEq(bigMid.totalHeight, 5000 * 44)

	// 含展开行（第 10 行展开 120px）：前缀和与二分查找精确命中
	const count = 200
	const keys = Array.from({ length: count }, (_, i) => `k${i}`)
	const offsets = tl.buildTableRowOffsets({
		rowCount: count,
		rowKeys: keys,
		rowHeight: 44,
		expandable: true,
		expandedSet: new Set(['k10']),
		expandHeight: 120
	})
	assertEq(offsets.length, count + 1)
	assertEq(offsets[10], 440)
	assertEq(offsets[11], 440 + 44 + 120)
	assertEq(offsets[count], count * 44 + 120)

	const varRange = tl.computeTableVirtualRange({
		rowCount: count,
		rowHeight: 44,
		viewportHeight: 220,
		scrollTop: offsets[11],
		virtual: true,
		threshold: 40,
		buffer: 4,
		offsets
	})
	assertEq(varRange.active, true)
	assertEq(varRange.startIndex, 7)
	assertEq(varRange.topSpacerHeight, offsets[7])
	assertEq(varRange.topSpacerHeight + (offsets[varRange.endIndex] - offsets[varRange.startIndex]) + varRange.bottomSpacerHeight, offsets[count])

	// scrollToRow 精确定位
	assertEq(tl.resolveTableRowScrollTop({ rowIndex: 11, rowCount: count, rowHeight: 44, offsets }), 604)
	assertEq(tl.resolveTableRowScrollTop({ rowIndex: 999, rowCount: count, rowHeight: 44, offsets }), offsets[count - 1])
})

await test('虚拟滚动防白屏：恒定环形槽位池、方向前瞻配额与增量滞回更新', () => {
	const count = 1000
	const rowH = 44
	const vpH = 260 // visibleCount = 6
	const buffer = 16
	const expectedPoolSize = 6 + buffer * 2 // 38

	// 1. 顶部、中部、底部与高速上下滑，槽位池长度严格恒定（零节点创建/销毁）
	const atTop = tl.computeTableVirtualRange({
		rowCount: count, rowHeight: rowH, viewportHeight: vpH, scrollTop: 0,
		virtual: true, threshold: 40, buffer, direction: 0
	})
	const flingDown = tl.computeTableVirtualRange({
		rowCount: count, rowHeight: rowH, viewportHeight: vpH, scrollTop: 200 * rowH,
		virtual: true, threshold: 40, buffer, direction: 1, velocityRows: 12
	})
	const flingUp = tl.computeTableVirtualRange({
		rowCount: count, rowHeight: rowH, viewportHeight: vpH, scrollTop: 500 * rowH,
		virtual: true, threshold: 40, buffer, direction: -1, velocityRows: 12
	})
	const atBottom = tl.computeTableVirtualRange({
		rowCount: count, rowHeight: rowH, viewportHeight: vpH, scrollTop: count * rowH,
		virtual: true, threshold: 40, buffer, direction: 0
	})
	assertEq(atTop.endIndex - atTop.startIndex, expectedPoolSize)
	assertEq(flingDown.endIndex - flingDown.startIndex, expectedPoolSize)
	assertEq(flingUp.endIndex - flingUp.startIndex, expectedPoolSize)
	assertEq(atBottom.endIndex - atBottom.startIndex, expectedPoolSize)
	assertEq(atTop.startIndex, 0)
	assertEq(atBottom.endIndex, count)

	// 2. 向下高速滑时前方缓冲远大于后方（>= 24 行前瞻跑道）；向上高速滑镜像对称
	assert(flingDown.endIndex - 206 >= 24, `downward lookahead should be >= 24 rows, got ${flingDown.endIndex - 206}`)
	assert(200 - flingDown.startIndex <= 6, `downward trail should be <= 6 rows, got ${200 - flingDown.startIndex}`)
	assert(500 - flingUp.startIndex >= 24, `upward lookahead should be >= 24 rows, got ${500 - flingUp.startIndex}`)
	assert(flingUp.endIndex - 506 <= 6, `upward trail should be <= 6 rows, got ${flingUp.endIndex - 506}`)

	// 3. 环形槽位池：窗口前进 6 行时，仅 6 个离屏槽位变化，其余 32 个槽位原位不变
	const slotsA = tl.buildTableVirtualPoolSlots({ startIndex: 0, endIndex: expectedPoolSize, rowHeight: rowH })
	const slotsB = tl.buildTableVirtualPoolSlots({ startIndex: 6, endIndex: 6 + expectedPoolSize, rowHeight: rowH })
	assertEq(slotsA.length, expectedPoolSize)
	assertEq(slotsB.length, expectedPoolSize)
	let changedCount = 0
	for (let k = 0; k < expectedPoolSize; k++) {
		assertEq(slotsA[k].poolIdx, k)
		assertEq(slotsB[k].poolIdx, k)
		if (slotsA[k].rowIndex !== slotsB[k].rowIndex || slotsA[k].top !== slotsB[k].top) {
			changedCount++
		}
	}
	assertEq(changedCount, 6)

	// 含展开行偏移时，槽位 top 严格与前缀和一致
	const keys = Array.from({ length: 100 }, (_, i) => `r${i}`)
	const offsets = tl.buildTableRowOffsets({
		rowCount: 100, rowKeys: keys, rowHeight: rowH, expandable: true, expandedSet: new Set(['r5']), expandHeight: 120
	})
	const expSlots = tl.buildTableVirtualPoolSlots({ startIndex: 0, endIndex: 16, rowHeight: rowH, offsets })
	assertEq(expSlots[5].top, 5 * rowH)
	assertEq(expSlots[6].top, 6 * rowH + 120)

	// 4. 方向感知滞回：充足前瞻跑道内微滑跳过更新，跌破前瞻安全线或反向/跳转立即更新
	const cur = flingDown // startIndex=196, endIndex=234, visible=200..206 (28 rows ahead)
	const microScrollNext = tl.computeTableVirtualRange({
		rowCount: count, rowHeight: rowH, viewportHeight: vpH, scrollTop: 202 * rowH,
		virtual: true, threshold: 40, buffer, direction: 1, velocityRows: 8
	})
	assertEq(
		tl.shouldUpdateTableVirtualWindow({
			current: cur, next: microScrollNext, rowCount: count, rowHeight: rowH, viewportHeight: vpH,
			scrollTop: 202 * rowH, safeMarginRows: 7, leadSafeMarginRows: 21, direction: 1
		}),
		false
	)
	const nearEdgeNext = tl.computeTableVirtualRange({
		rowCount: count, rowHeight: rowH, viewportHeight: vpH, scrollTop: 209 * rowH,
		virtual: true, threshold: 40, buffer, direction: 1, velocityRows: 8
	})
	assertEq(
		tl.shouldUpdateTableVirtualWindow({
			current: cur, next: nearEdgeNext, rowCount: count, rowHeight: rowH, viewportHeight: vpH,
			scrollTop: 209 * rowH, safeMarginRows: 7, leadSafeMarginRows: 21, direction: 1
		}),
		true
	)
	// 反向回拉时立即翻转窗口补充上方跑道
	const reverseNext = tl.computeTableVirtualRange({
		rowCount: count, rowHeight: rowH, viewportHeight: vpH, scrollTop: 199 * rowH,
		virtual: true, threshold: 40, buffer, direction: -1, velocityRows: 4
	})
	assertEq(
		tl.shouldUpdateTableVirtualWindow({
			current: cur, next: reverseNext, rowCount: count, rowHeight: rowH, viewportHeight: vpH,
			scrollTop: 199 * rowH, safeMarginRows: 7, leadSafeMarginRows: 21, direction: -1
		}),
		true
	)
})

await test('树形表格：层级拍平、缩进保护、树内同级排序、根/叶汇总与父子联动勾选', () => {
	const treeData = [
		{
			id: 'r1',
			name: '研发中心',
			budget: 560,
			children: [
				{
					id: 'r1-1',
					name: '基础平台部',
					budget: 320,
					children: [
						{ id: 'r1-1-1', name: '蒸汽引擎组', budget: 190 },
						{ id: 'r1-1-2', name: '跨端组件组', budget: 130 }
					]
				},
				{ id: 'r1-2', name: '质量效能部', budget: 240 }
			]
		},
		{
			id: 'r2',
			name: '商业中心',
			budget: 380,
			children: [
				{ id: 'r2-1', name: '渠道部', budget: 220 },
				{ id: 'r2-2', name: '审计组', budget: 160, locked: true }
			]
		}
	]
	const rowSelectable = (r) => r.locked !== true

	// 1. 索引与根/叶汇总口径（避免父+子重复累加）
	const idx = tl.buildTableTreeIndex({
		rows: treeData,
		rowKeyProp: 'id',
		childrenKey: 'children',
		hasChildrenKey: 'hasChildren',
		rowSelectable
	})
	assertEq(idx.allKeys, ['r1', 'r1-1', 'r1-1-1', 'r1-1-2', 'r1-2', 'r2', 'r2-1', 'r2-2'])
	assertEq(idx.rootRows.map((r) => r.id), ['r1', 'r2'])
	assertEq(idx.leafRows.map((r) => r.id), ['r1-1-1', 'r1-1-2', 'r1-2', 'r2-1', 'r2-2'])
	assertEq(idx.expandableKeys, ['r1', 'r1-1', 'r2'])

	// 2. 展开拍平与树内同级排序（子行不脱离父行）
	const budgetCol = { field: 'budget', title: '预算', sortable: true }
	const flatAsc = tl.flattenTableTreeRows({
		rows: treeData,
		rowKeyProp: 'id',
		childrenKey: 'children',
		hasChildrenKey: 'hasChildren',
		expandedSet: new Set(['r1', 'r1-1']),
		sortBy: 'budget',
		sortOrder: 'asc',
		sortColumn: budgetCol
	})
	// 顶层按预算升序：r2(380) 在 r1(560) 前；r1 下 r1-2(240) 在 r1-1(320) 前；r1-1 下 r1-1-2(130) 在 r1-1-1(190) 前
	assertEq(flatAsc.map((it) => `${it.rowKey}@L${it.level}`), [
		'r2@L0', 'r1@L0', 'r1-2@L1', 'r1-1@L1', 'r1-1-2@L2', 'r1-1-1@L2'
	])

	// 缩进上限保护
	assertEq(tl.resolveTableTreeIndentPx(0, 16), 0)
	assertEq(tl.resolveTableTreeIndentPx(2, 16), 32)
	assertEq(tl.resolveTableTreeIndentPx(10, 16), 80)

	// 3. 父子联动勾选：勾选叶节点 r1-1-1 -> r1-1 与 r1 进入半选态（未入已选键）
	const s1 = tl.toggleTableTreeSelection({
		currentKeys: [], rowKey: 'r1-1-1', selectionType: 'checkbox', checkStrictly: false, treeIndex: idx
	})
	assertEq(s1, { keys: ['r1-1-1'], selected: true })
	assertEq(Array.from(tl.computeTreeIndeterminateKeys(idx, new Set(s1.keys))), ['r1-1', 'r1'])

	// 再勾选 r1-1-2 -> 自动向上晋升 r1-1 为选中态，r1 仍为半选态
	const s2 = tl.toggleTableTreeSelection({
		currentKeys: s1.keys, rowKey: 'r1-1-2', selectionType: 'checkbox', checkStrictly: false, treeIndex: idx
	})
	assertEq(s2, { keys: ['r1-1', 'r1-1-1', 'r1-1-2'], selected: true })
	assertEq(Array.from(tl.computeTreeIndeterminateKeys(idx, new Set(s2.keys))), ['r1'])

	// 再勾选 r1-2 -> 自动向上晋升 r1 为选中态，所有半选消除
	const s3 = tl.toggleTableTreeSelection({
		currentKeys: s2.keys, rowKey: 'r1-2', selectionType: 'checkbox', checkStrictly: false, treeIndex: idx
	})
	assertEq(s3, { keys: ['r1', 'r1-1', 'r1-1-1', 'r1-1-2', 'r1-2'], selected: true })
	assertEq(Array.from(tl.computeTreeIndeterminateKeys(idx, new Set(s3.keys))), [])

	// 取消勾选 r1-1-2 -> 向上自动撤回 r1-1 与 r1，二者回到半选态
	const s4 = tl.toggleTableTreeSelection({
		currentKeys: s3.keys, rowKey: 'r1-1-2', selectionType: 'checkbox', checkStrictly: false, treeIndex: idx
	})
	assertEq(s4, { keys: ['r1-1-1', 'r1-2'], selected: false })
	assertEq(Array.from(tl.computeTreeIndeterminateKeys(idx, new Set(s4.keys))), ['r1-1', 'r1'])

	// 4. 点击半选父节点 r1 -> 向下全选整个 r1 子树
	const s5 = tl.toggleTableTreeSelection({
		currentKeys: s4.keys, rowKey: 'r1', selectionType: 'checkbox', checkStrictly: false, treeIndex: idx
	})
	assertEq(s5, { keys: ['r1', 'r1-1', 'r1-1-1', 'r1-1-2', 'r1-2'], selected: true })

	// 5. 勾选含禁用子节点的折叠父节点 r2 -> 勾选 r2 与可选子 r2-1，跳过禁用子 r2-2，且跨页键保留
	const s6 = tl.toggleTableTreeSelection({
		currentKeys: ['offpage-1'], rowKey: 'r2', selectionType: 'checkbox', checkStrictly: false, treeIndex: idx
	})
	assertEq(s6, { keys: ['offpage-1', 'r2', 'r2-1'], selected: true })
	assertEq(Array.from(tl.computeTreeIndeterminateKeys(idx, new Set(s6.keys))), [])

	// 6. checkStrictly=true 独立模式：勾父不联动子节点
	const strict = tl.toggleTableTreeSelection({
		currentKeys: [], rowKey: 'r1', selectionType: 'checkbox', checkStrictly: true, treeIndex: idx
	})
	assertEq(strict, { keys: ['r1'], selected: true })

	// 7. 懒加载元数据：hasChildren=true 初始可展开，加载返回空数组后自动变为叶节点
	const lazyRow = { id: 'lz1', name: '延迟节点', hasChildren: true }
	assertEq(tl.hasTableTreeChildren(lazyRow, 'lz1', 'children', 'hasChildren', true, {}), true)
	assertEq(tl.hasTableTreeChildren(lazyRow, 'lz1', 'children', 'hasChildren', true, { lz1: [] }), false)
	assertEq(tl.hasTableTreeChildren(lazyRow, 'lz1', 'children', 'hasChildren', true, { lz1: [{ id: 'lz1-1' }] }), true)
})

await test('表头合并：colSpan 合并相邻列宽、跨区截断与非法值兜底', () => {
	const layout = tl.computeTableColumnLayout({
		columns: [
			{ field: 'a', title: 'A', width: 100 },
			{ field: 'b', title: 'B', width: 80, colSpan: 2 },
			{ field: 'c', title: 'C', width: 60 },
			{ field: 'd', title: 'D', width: 90, colSpan: 5 }
		],
		containerWidth: 400,
		showIndex: false
	})
	const cells = tl.buildTableHeaderCells(layout.scrollColumns)
	assertEq(cells.length, 3)
	assertEq(cells[0].col.field, 'a')
	assertEq(cells[0].span, 1)
	assertEq(cells[0].spanWidth, layout.scrollColumns[0].computedWidth)
	assertEq(cells[0].isLast, false)
	assertEq(cells[1].col.field, 'b')
	assertEq(cells[1].span, 2)
	assertEq(cells[1].spanWidth, layout.scrollColumns[1].computedWidth + layout.scrollColumns[2].computedWidth)
	assertEq(cells[1].isLast, false)
	assertEq(cells[2].col.field, 'd')
	assertEq(cells[2].span, 1)
	assertEq(cells[2].isLast, true)

	// 跨分区截断：右固定区只有 1 列时 colSpan=3 按 1 处理
	const fixedLayout = tl.computeTableColumnLayout({
		columns: [
			{ field: 'x', title: 'X', width: 100 },
			{ field: 'y', title: 'Y', width: 100, fixed: 'right', colSpan: 3 }
		],
		containerWidth: 400,
		showIndex: false
	})
	const rightCells = tl.buildTableHeaderCells(fixedLayout.fixedRightColumns)
	assertEq(rightCells.length, 1)
	assertEq(rightCells[0].span, 1)
	assertEq(rightCells[0].spanWidth, 100)
	assertEq(rightCells[0].isLast, true)

	// 非法/缺省 colSpan 兜底为 1；空分区返回空数组
	assertEq(tl.buildTableHeaderCells([]), [])
	const odd = tl.buildTableHeaderCells([
		{ field: 'p', title: 'P', computedWidth: 50, colSpan: 0 },
		{ field: 'q', title: 'Q', computedWidth: 50, colSpan: -2 },
		{ field: 'r', title: 'R', computedWidth: 50, colSpan: NaN }
	])
	assertEq(odd.map((c) => c.span), [1, 1, 1])
})

await test('表体合并矩阵：spanMethod 行列合并、截断与默认值', () => {
	const layout = tl.computeTableColumnLayout({
		columns: [
			{ field: 'group', title: '分组', width: 80 },
			{ field: 'name', title: '项目', width: 120 },
			{ field: 'owner', title: '负责人', width: 80 }
		],
		containerWidth: 400,
		showIndex: false
	})
	const rows = [
		{ id: 'r1', group: 'A', name: 'x1', owner: 'o1' },
		{ id: 'r2', group: 'A', name: 'x2', owner: 'o2' },
		{ id: 'r3', group: 'B', name: 'x3', owner: 'o3' }
	]
	const matrix = tl.buildTableBodyCellMatrix({
		rows,
		zoneColumns: layout.scrollColumns,
		spanMethod: ({ row, rowIndex, column }) => {
			if (column.field == 'group') {
				if (rowIndex == 0) return [2, 1]
				if (rowIndex == 2) return { rowSpan: 5, colSpan: 3 }
			}
			return undefined
		}
	})
	assertEq(matrix.length, 3)
	assertEq(matrix[0].map((c) => c.column.field), ['group', 'name', 'owner'])
	assertEq(matrix[0][0].rowSpan, 2)
	assertEq(matrix[0][0].width, layout.scrollColumns[0].computedWidth)
	assertEq(matrix[0][0].left, layout.scrollColumns[0].zoneOffsetLeft)
	// 第二行 group 被上一行 rowSpan 覆盖，只剩 name / owner
	assertEq(matrix[1].map((c) => c.column.field), ['name', 'owner'])
	// 第三行 rowSpan=5 截断到剩余行数，colSpan=3 截断到剩余列数
	assertEq(matrix[2][0].rowSpan, 1)
	assertEq(matrix[2][0].colSpan, 3)
	assertEq(matrix[2][0].isLast, true)
	assertEq(matrix[2].length, 1)
	assertEq(matrix[2][0].width, layout.scrollColumns[0].computedWidth + layout.scrollColumns[1].computedWidth + layout.scrollColumns[2].computedWidth)

	// 无 spanMethod：每行每列各一个单元格
	const plain = tl.buildTableBodyCellMatrix({ rows, zoneColumns: layout.scrollColumns, spanMethod: null })
	assertEq(plain.map((r) => r.length), [3, 3, 3])
	assertEq(plain[0][2].isLast, true)

	// 返回值归一化兜底
	assertEq(tl.normalizeTableBodySpan(2), { rowSpan: 1, colSpan: 2 })
	assertEq(tl.normalizeTableBodySpan([3, 2]), { rowSpan: 3, colSpan: 2 })
	assertEq(tl.normalizeTableBodySpan({ rowSpan: 2 }), { rowSpan: 2, colSpan: 1 })
	assertEq(tl.normalizeTableBodySpan(null), { rowSpan: 1, colSpan: 1 })
	assertEq(tl.normalizeTableBodySpan(0), { rowSpan: 1, colSpan: 1 })
	assertEq(tl.normalizeTableBodySpan([NaN, -1]), { rowSpan: 1, colSpan: 1 })
})

await test('多行自动换行配置优先级、样式类与冻结列三区行高合并', () => {
	// 1. 默认（未传 defaultEllipsis）全列自动换行，单列 ellipsis: true 可单独覆盖；左右冻结列均放行换行
	const wrapLayout = tl.computeTableColumnLayout({
		columns: [
			{ field: 'id', title: '单号', width: 96, fixed: 'left' },
			{ field: 'desc', title: '说明', width: 150 },
			{ field: 'tag', title: '单行备注', width: 90, ellipsis: true },
			{ field: 'review', title: '审批', width: 96, fixed: 'right' }
		],
		containerWidth: 360
	})
	assertEq(wrapLayout.fixedColumns[0].resolvedEllipsis, false)
	assertEq(wrapLayout.scrollColumns[0].resolvedEllipsis, false)
	assertEq(wrapLayout.scrollColumns[1].resolvedEllipsis, true)
	assertEq(wrapLayout.fixedRightColumns[0].resolvedEllipsis, false)

	// 1b. 表级 defaultEllipsis: true 开启全表单行省略，单列 ellipsis: false 可单独开启换行
	const singleDefaultLayout = tl.computeTableColumnLayout({
		columns: [
			{ field: 'id', title: '单号', width: 96, fixed: 'left' },
			{ field: 'desc', title: '说明', width: 150, ellipsis: false },
			{ field: 'review', title: '审批', width: 96, fixed: 'right' }
		],
		containerWidth: 360,
		defaultEllipsis: true
	})
	assertEq(singleDefaultLayout.fixedColumns[0].resolvedEllipsis, true)
	assertEq(singleDefaultLayout.scrollColumns[0].resolvedEllipsis, false)
	assertEq(singleDefaultLayout.fixedRightColumns[0].resolvedEllipsis, true)

	// 2. 单元格文本样式类：换行态带 vp-table__text--wrap，单行态带 vp-table__text--ellipsis
	const wrapCls = ts.resolveTableCellTextClass(wrapLayout.scrollColumns[0], 'medium')
	assert(wrapCls.includes('vp-table__text--wrap'), `expected wrap class, got ${wrapCls}`)
	assert(!wrapCls.includes('vp-table__text--ellipsis'), `unexpected ellipsis class in ${wrapCls}`)
	const singleCls = ts.resolveTableCellTextClass(wrapLayout.scrollColumns[1], 'medium')
	assert(singleCls.includes('vp-table__text--ellipsis'), `expected ellipsis class, got ${singleCls}`)
	assert(!singleCls.includes('vp-table__text--wrap'), `unexpected wrap class in ${singleCls}`)

	// 3. 虚拟滚动 / 表体合并层（forceSingleLine: true）始终强制单行省略
	const forcedLayout = tl.computeTableColumnLayout({
		columns: [
			{ field: 'id', title: '单号', width: 96, fixed: 'left', ellipsis: false },
			{ field: 'desc', title: '说明', width: 150, ellipsis: false }
		],
		containerWidth: 360,
		defaultEllipsis: false,
		forceSingleLine: true
	})
	assertEq(forcedLayout.fixedColumns[0].resolvedEllipsis, true)
	assertEq(forcedLayout.scrollColumns[0].resolvedEllipsis, true)

	// 4. 三区实测行高合并：逐行取 max 并保底 minRowHeight，向上取整防止亚像素裁切
	assertEq(
		tl.mergeTableSyncedRowHeights({
			rowCount: 4,
			minRowHeight: 44,
			leftHeights: [44, 62.2, 44, 44],
			scrollHeights: [40, 81.4, 63, 44],
			rightHeights: [44, 44, 44, 96.1]
		}),
		[44, 82, 63, 97]
	)
	// 空行 / 部分区缺失 / 非法数值兜底
	assertEq(tl.mergeTableSyncedRowHeights({ rowCount: 0, minRowHeight: 44 }), [])
	assertEq(
		tl.mergeTableSyncedRowHeights({
			rowCount: 2,
			minRowHeight: 44,
			leftHeights: [NaN],
			scrollHeights: [50.2, 30],
			rightHeights: null
		}),
		[51, 44]
	)
})

console.log(`\n通过 ${passed} 项，失败 ${failed} 项\n`)
if (failed > 0) process.exit(1)
