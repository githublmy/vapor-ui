/**
 * vp-table 轻量数据表格纯逻辑模块
 * 包含列宽自适应分配、左右固定列分区、拍平单元格点击坐标反算、本地排序、点路径取值与汇总计算。
 */

import { roundPx } from '../../utils/style'
import type {
	FlattenedTableTreeItem,
	ResolvedTableColumn,
	TableAlign,
	TableBodyMergeCell,
	TableBodySpanResult,
	TableColumn,
	TableColumnLayout,
	TableHeaderCell,
	TableRow,
	TableSpanMethod,
	TableRowExpandableFn,
	TableRowKey,
	TableRowKeyProp,
	TableRowSelectableFn,
	TableSelectionType,
	TableSize,
	TableSortOrder,
	TableSummaryMethod,
	TableTreeIndex,
	TableTreeProps,
	TableVirtualPoolSlot,
	TableVirtualRange
} from './types'

const DEFAULT_COL_MIN_WIDTH = 80
const DEFAULT_FIXED_COL_WIDTH = 96
const DEFAULT_FLEX_COL_WIDTH = 92
const MIN_ALLOWED_COL_WIDTH = 40

/** 按密度档位解析默认行高（px） */
export function resolveTableRowHeight(size : TableSize, explicitHeight? : number) : number {
	if (typeof explicitHeight == 'number' && isFinite(explicitHeight) && explicitHeight > 0) {
		return roundPx(explicitHeight)
	}
	if (size == 'small') return 38
	if (size == 'large') return 52
	return 44
}

/** 按密度档位解析默认表头高度（px） */
export function resolveTableHeaderHeight(size : TableSize, explicitHeight? : number) : number {
	if (typeof explicitHeight == 'number' && isFinite(explicitHeight) && explicitHeight > 0) {
		return roundPx(explicitHeight)
	}
	if (size == 'small') return 38
	if (size == 'large') return 48
	return 42
}

/** 规范化表格尺寸档位 */
export function resolveTableSize(raw? : unknown) : TableSize {
	if (raw == 'small' || raw == 'large') return raw
	return 'medium'
}

/** 规范化对齐方式 */
export function resolveTableAlign(raw? : unknown) : TableAlign {
	if (raw == 'center' || raw == 'right') return raw
	return 'left'
}

/** 规范化排序方向 */
export function resolveTableSortOrder(raw? : unknown) : TableSortOrder {
	if (raw == 'asc' || raw == 'desc') return raw
	return ''
}

/** 规范化行选择模式 */
export function resolveTableSelectionType(raw? : unknown) : TableSelectionType {
	return raw == 'radio' ? 'radio' : 'checkbox'
}

/** 规范化去重后的行键数组 */
export function normalizeTableKeyList(keys : TableRowKey[] | null | undefined) : TableRowKey[] {
	if (!Array.isArray(keys) || keys.length == 0) {
		return []
	}
	const result : TableRowKey[] = []
	const seen = new Set<TableRowKey>()
	for (let i = 0; i < keys.length; i++) {
		const k = keys[i]
		if ((typeof k == 'string' || typeof k == 'number') && k !== '' && !seen.has(k)) {
			seen.add(k)
			result.push(k)
		}
	}
	return result
}

/** 点击可排序表头时计算下一个排序方向（同列按 asc → desc → '' 循环，切列默认 asc） */
export function getNextSortState(
	currentField : string,
	currentOrder : TableSortOrder,
	clickedField : string
) : { field : string; order : TableSortOrder } {
	if (clickedField == '') {
		return { field: '', order: '' }
	}
	if (currentField != clickedField) {
		return { field: clickedField, order: 'asc' }
	}
	if (currentOrder == 'asc') {
		return { field: clickedField, order: 'desc' }
	}
	if (currentOrder == 'desc') {
		return { field: '', order: '' }
	}
	return { field: clickedField, order: 'asc' }
}

/** 解析单列显式宽度（返回 px 数值；弹性列返回 null）。% 基于 containerWidth，rpx 基于屏幕宽度 windowWidth */
export function parseColumnWidthPx(
	rawWidth : number | string | undefined,
	containerWidth : number,
	windowWidth : number = 375
) : number | null {
	if (rawWidth == null || rawWidth === '') {
		return null
	}
	if (typeof rawWidth == 'number') {
		if (!isFinite(rawWidth) || rawWidth <= 0) return null
		return Math.max(MIN_ALLOWED_COL_WIDTH, roundPx(rawWidth))
	}
	const trimmed = String(rawWidth).trim()
	if (trimmed == '') return null
	const pctMatch = /^([0-9]+(?:\.[0-9]+)?)%$/.exec(trimmed)
	if (pctMatch != null) {
		const pct = parseFloat(pctMatch[1])
		if (!isFinite(pct) || pct <= 0 || containerWidth <= 0) return null
		return Math.max(MIN_ALLOWED_COL_WIDTH, roundPx((containerWidth * pct) / 100))
	}
	const rpxMatch = /^([0-9]+(?:\.[0-9]+)?)(?:rpx|upx)$/i.exec(trimmed)
	if (rpxMatch != null) {
		const rpx = parseFloat(rpxMatch[1])
		if (!isFinite(rpx) || rpx <= 0) return null
		const baseScreenW = typeof windowWidth == 'number' && isFinite(windowWidth) && windowWidth > 0 ? windowWidth : 375
		return Math.max(MIN_ALLOWED_COL_WIDTH, roundPx((rpx * baseScreenW) / 750))
	}
	const pxMatch = /^([0-9]+(?:\.[0-9]+)?)(?:px)?$/i.exec(trimmed)
	if (pxMatch != null) {
		const px = parseFloat(pxMatch[1])
		if (!isFinite(px) || px <= 0) return null
		return Math.max(MIN_ALLOWED_COL_WIDTH, roundPx(px))
	}
	return null
}

/**
 * 计算拍平列布局：
 * 1. 过滤隐藏列并按「左固定列 + 普通滚动列 + 右固定列」稳定分组；若全部为固定列（无滚动列）自动退化为单区全宽，避免 0px 空区；
 * 2. 若左右固定区总宽过大导致中间可滚动视口不足，自动按比例收紧固定列宽保障中间区始终可见；
 * 3. 将每列解析为精确 px 宽度（总宽不足容器时优先均分给弹性列，确保铺满外框不留空白）；
 * 4. 为每列写入所属区内的精确 zoneOffsetLeft，支撑 flatten 拍平行的点击坐标反算。
 */
export function computeTableColumnLayout(options : {
	columns : TableColumn[]
	containerWidth : number
	windowWidth? : number
	showIndex : boolean
	indexWidth : number
	showSelection? : boolean
	selectionWidth? : number
	showExpand? : boolean
	expandWidth? : number
	defaultEllipsis? : boolean
	forceSingleLine? : boolean
}) : TableColumnLayout {
	const rawCols = Array.isArray(options.columns) ? options.columns : []
	const visibleCols = rawCols.filter((c) => c != null && c.field != null && c.field != '' && c.hidden !== true)
	const containerW = typeof options.containerWidth == 'number' && isFinite(options.containerWidth) && options.containerWidth > 0
		? roundPx(options.containerWidth)
		: 358
	const screenW = typeof options.windowWidth == 'number' && isFinite(options.windowWidth) && options.windowWidth > 0
		? roundPx(options.windowWidth)
		: 375

	let fixedRaw : TableColumn[] = []
	let scrollRaw : TableColumn[] = []
	let fixedRightRaw : TableColumn[] = []
	for (let i = 0; i < visibleCols.length; i++) {
		const col = visibleCols[i]
		if (col.fixed === true || col.fixed == 'left') {
			fixedRaw.push(col)
		} else if (col.fixed == 'right') {
			fixedRightRaw.push(col)
		} else {
			scrollRaw.push(col)
		}
	}

	// 若全部可见列都设置了 fixed（无中间滚动列），无需拆分多区，退化为单区全宽布局（保持原始列序）
	if ((fixedRaw.length > 0 || fixedRightRaw.length > 0) && scrollRaw.length == 0) {
		scrollRaw = visibleCols
		fixedRaw = []
		fixedRightRaw = []
	}

	const hasFixedLeft = fixedRaw.length > 0
	const hasFixedRight = fixedRightRaw.length > 0
	const showSelection = options.showSelection === true
	const showExpand = options.showExpand === true
	const selectionColWidth = showSelection
		? Math.max(36, roundPx(typeof options.selectionWidth == 'number' && isFinite(options.selectionWidth) && options.selectionWidth > 0 ? options.selectionWidth : 44))
		: 0
	const expandColWidth = showExpand
		? Math.max(36, roundPx(typeof options.expandWidth == 'number' && isFinite(options.expandWidth) && options.expandWidth > 0 ? options.expandWidth : 40))
		: 0
	const indexColWidth = options.showIndex
		? Math.max(36, roundPx(typeof options.indexWidth == 'number' && isFinite(options.indexWidth) && options.indexWidth > 0 ? options.indexWidth : 48))
		: 0
	const selectionInFixed = showSelection && hasFixedLeft
	const expandInFixed = showExpand && hasFixedLeft
	const indexInFixed = options.showIndex && hasFixedLeft
	const leadingTotalWidth = roundPx(selectionColWidth + expandColWidth + indexColWidth)

	type DraftCol = {
		col : TableColumn
		isFixedLeft : boolean
		isFixedRight : boolean
		fixedPx : number | null
		baseWidth : number
		isFlex : boolean
	}

	const ordered : DraftCol[] = []
	for (let i = 0; i < fixedRaw.length; i++) {
		const col = fixedRaw[i]
		const explicit = parseColumnWidthPx(col.width, containerW, screenW)
		const minW = typeof col.minWidth == 'number' && isFinite(col.minWidth) && col.minWidth > 0
			? Math.max(MIN_ALLOWED_COL_WIDTH, roundPx(col.minWidth))
			: DEFAULT_FIXED_COL_WIDTH
		const base = explicit != null ? explicit : minW
		ordered.push({ col, isFixedLeft: true, isFixedRight: false, fixedPx: base, baseWidth: base, isFlex: false })
	}

	for (let i = 0; i < scrollRaw.length; i++) {
		const col = scrollRaw[i]
		const explicit = parseColumnWidthPx(col.width, containerW, screenW)
		const hasExplicitMinW = typeof col.minWidth == 'number' && isFinite(col.minWidth) && col.minWidth > 0
		const minW = hasExplicitMinW
			? Math.max(MIN_ALLOWED_COL_WIDTH, roundPx(col.minWidth as number))
			: DEFAULT_COL_MIN_WIDTH
		if (explicit != null) {
			ordered.push({ col, isFixedLeft: false, isFixedRight: false, fixedPx: explicit, baseWidth: explicit, isFlex: false })
		} else {
			const base = hasExplicitMinW ? minW : Math.max(minW, DEFAULT_FLEX_COL_WIDTH)
			ordered.push({ col, isFixedLeft: false, isFixedRight: false, fixedPx: null, baseWidth: base, isFlex: true })
		}
	}

	for (let i = 0; i < fixedRightRaw.length; i++) {
		const col = fixedRightRaw[i]
		const explicit = parseColumnWidthPx(col.width, containerW, screenW)
		const minW = typeof col.minWidth == 'number' && isFinite(col.minWidth) && col.minWidth > 0
			? Math.max(MIN_ALLOWED_COL_WIDTH, roundPx(col.minWidth))
			: DEFAULT_FIXED_COL_WIDTH
		const base = explicit != null ? explicit : minW
		ordered.push({ col, isFixedLeft: false, isFixedRight: true, fixedPx: base, baseWidth: base, isFlex: false })
	}

	// 防护：存在任一侧固定列且容器宽足够时，为中间滚动视口至少预留 80px，避免中间区被完全挤没（左右固定列按比例共同收紧）
	if ((hasFixedLeft || hasFixedRight) && containerW >= 200) {
		const leadingBudget = hasFixedLeft ? leadingTotalWidth : 0
		const sideFixedCount = fixedRaw.length + fixedRightRaw.length
		const maxAllowedFixedTotal = Math.max(MIN_ALLOWED_COL_WIDTH + leadingBudget, containerW - 80)
		const fixedColsBudget = Math.max(MIN_ALLOWED_COL_WIDTH * sideFixedCount, maxAllowedFixedTotal - leadingBudget)
		let rawFixedColsSum = 0
		for (let i = 0; i < ordered.length; i++) {
			if (ordered[i].isFixedLeft || ordered[i].isFixedRight) rawFixedColsSum += ordered[i].baseWidth
		}
		if (rawFixedColsSum > fixedColsBudget && rawFixedColsSum > 0) {
			const scale = fixedColsBudget / rawFixedColsSum
			for (let i = 0; i < ordered.length; i++) {
				if (!(ordered[i].isFixedLeft || ordered[i].isFixedRight)) continue
				const scaled = Math.max(MIN_ALLOWED_COL_WIDTH, Math.floor(ordered[i].baseWidth * scale))
				ordered[i].baseWidth = scaled
				ordered[i].fixedPx = scaled
			}
		}
	}

	// 计算初始总宽，若小于容器宽则把多余空间分配给可滚动弹性列（无弹性列时补给非固定列或全部列）
	let sumWidth = leadingTotalWidth
	for (let i = 0; i < ordered.length; i++) {
		sumWidth += ordered[i].baseWidth
	}

	const finalWidths : number[] = ordered.map((d) => d.baseWidth)
	if (ordered.length > 0 && sumWidth < containerW) {
		const extra = containerW - sumWidth
		let targets : number[] = []
		for (let i = 0; i < ordered.length; i++) {
			if (ordered[i].isFlex) targets.push(i)
		}
		if (targets.length == 0) {
			for (let i = 0; i < ordered.length; i++) {
				if (!ordered[i].isFixedLeft && !ordered[i].isFixedRight) targets.push(i)
			}
		}
		if (targets.length == 0) {
			for (let i = 0; i < ordered.length; i++) targets.push(i)
		}
		const share = Math.floor(extra / targets.length)
		let remainder = Math.round(extra - share * targets.length)
		for (let t = 0; t < targets.length; t++) {
			const idx = targets[t]
			const bonus = share + (remainder > 0 ? 1 : 0)
			if (remainder > 0) remainder--
			finalWidths[idx] = roundPx(finalWidths[idx] + bonus)
		}
	}

	const fixedColumns : ResolvedTableColumn[] = []
	const scrollColumns : ResolvedTableColumn[] = []
	const fixedRightColumns : ResolvedTableColumn[] = []
	const allColumns : ResolvedTableColumn[] = []

	let fixedCursor = hasFixedLeft ? leadingTotalWidth : 0
	let scrollCursor = !hasFixedLeft ? leadingTotalWidth : 0
	let fixedRightCursor = 0

	const fallbackEllipsis = options.defaultEllipsis === true
	for (let i = 0; i < ordered.length; i++) {
		const d = ordered[i]
		const width = finalWidths[i]
		const align = resolveTableAlign(d.col.align)
		const headerAlign = d.col.headerAlign != null ? resolveTableAlign(d.col.headerAlign) : align
		// 仅虚拟滚动 / 合并单元格层强制单行省略以保障精确偏移；默认允许自动换行，支持表级/列级 ellipsis 按需切换单行省略（冻结列由三区行高同步保持齐平）
		const resolvedEllipsis = options.forceSingleLine === true
			? true
			: (d.col.ellipsis !== undefined ? d.col.ellipsis !== false : fallbackEllipsis)
		const zoneOffsetLeft = d.isFixedLeft ? fixedCursor : (d.isFixedRight ? fixedRightCursor : scrollCursor)
		const resolved : ResolvedTableColumn = {
			...d.col,
			colIndex: i,
			resolvedAlign: align,
			resolvedHeaderAlign: headerAlign,
			isFixedLeft: d.isFixedLeft,
			isFixedRight: d.isFixedRight,
			resolvedEllipsis,
			computedWidth: width,
			zoneOffsetLeft
		}
		allColumns.push(resolved)
		if (d.isFixedLeft) {
			fixedColumns.push(resolved)
			fixedCursor = roundPx(fixedCursor + width)
		} else if (d.isFixedRight) {
			fixedRightColumns.push(resolved)
			fixedRightCursor = roundPx(fixedRightCursor + width)
		} else {
			scrollColumns.push(resolved)
			scrollCursor = roundPx(scrollCursor + width)
		}
	}

	const fixedTotalWidth = hasFixedLeft ? fixedCursor : 0
	const fixedRightTotalWidth = hasFixedRight ? fixedRightCursor : 0
	const scrollTotalWidth = scrollCursor
	const totalWidth = roundPx(fixedTotalWidth + scrollTotalWidth + fixedRightTotalWidth)
	const canScrollX = totalWidth > containerW + 1

	return {
		allColumns,
		fixedColumns,
		scrollColumns,
		fixedRightColumns,
		hasFixedLeft,
		hasFixedRight,
		fixedTotalWidth,
		fixedRightTotalWidth,
		scrollTotalWidth,
		totalWidth,
		canScrollX,
		indexColWidth,
		indexInFixed,
		selectionColWidth,
		selectionInFixed,
		expandColWidth,
		expandInFixed
	}
}

/**
 * 构建表头单元格列表：按 colSpan 合并相邻列，仅在所属分区内合并（跨区自动截断到分区末尾）。
 * 返回仅包含合并起点列的表头单元数组，总宽由各列 computedWidth 累加得出。
 */
export function buildTableHeaderCells(zoneColumns : ResolvedTableColumn[]) : TableHeaderCell[] {
	if (!Array.isArray(zoneColumns) || zoneColumns.length == 0) {
		return []
	}
	const cells : TableHeaderCell[] = []
	let i = 0
	while (i < zoneColumns.length) {
		const col = zoneColumns[i]
		const rawSpan = typeof col.colSpan == 'number' && isFinite(col.colSpan) ? Math.floor(col.colSpan) : 1
		const span = Math.max(1, Math.min(rawSpan, zoneColumns.length - i))
		let spanWidth = 0
		for (let k = 0; k < span; k++) {
			spanWidth += zoneColumns[i + k].computedWidth
		}
		cells.push({
			col,
			span,
			spanWidth: roundPx(spanWidth),
			isLast: i + span >= zoneColumns.length
		})
		i += span
	}
	return cells
}

/** 规范化 spanMethod 返回值：兼容对象 / 数组 / 单数字，非法值兜底为 1 */
export function normalizeTableBodySpan(result : TableBodySpanResult) : { rowSpan : number; colSpan : number } {
	let rowSpan = 1
	let colSpan = 1
	if (result == null) {
		return { rowSpan, colSpan }
	}
	if (typeof result == 'number') {
		if (isFinite(result)) colSpan = Math.floor(result)
	} else if (Array.isArray(result)) {
		if (typeof result[0] == 'number' && isFinite(result[0])) rowSpan = Math.floor(result[0])
		if (typeof result[1] == 'number' && isFinite(result[1])) colSpan = Math.floor(result[1])
	} else {
		if (typeof result.rowSpan == 'number' && isFinite(result.rowSpan)) rowSpan = Math.floor(result.rowSpan)
		if (typeof result.colSpan == 'number' && isFinite(result.colSpan)) colSpan = Math.floor(result.colSpan)
	}
	return {
		rowSpan: Math.max(1, rowSpan),
		colSpan: Math.max(1, colSpan)
	}
}

/**
 * 构建表体合并矩阵：按 spanMethod 计算每个起始单元格的跨行/跨列数，
 * 仅在所属分区内合并（跨分区自动截断到分区边界），被覆盖的单元格不再单独生成。
 * 返回按行下标组织的合并单元格数组（每行只包含从该行起始的单元格）。
 */
export function buildTableBodyCellMatrix(options : {
	rows : TableRow[]
	zoneColumns : ResolvedTableColumn[]
	spanMethod? : TableSpanMethod | null
}) : TableBodyMergeCell[][] {
	const rows = Array.isArray(options.rows) ? options.rows : []
	const cols = Array.isArray(options.zoneColumns) ? options.zoneColumns : []
	const rowCount = rows.length
	const colCount = cols.length
	const matrix : TableBodyMergeCell[][] = []
	for (let r = 0; r < rowCount; r++) {
		matrix.push([])
	}
	if (rowCount == 0 || colCount == 0) {
		return matrix
	}
	const occupied : boolean[][] = []
	for (let r = 0; r < rowCount; r++) {
		const rowFlags : boolean[] = []
		for (let c = 0; c < colCount; c++) {
			rowFlags.push(false)
		}
		occupied.push(rowFlags)
	}
	const method = typeof options.spanMethod == 'function' ? options.spanMethod : null
	for (let r = 0; r < rowCount; r++) {
		for (let c = 0; c < colCount; c++) {
			if (occupied[r][c]) continue
			const col = cols[c]
			let rowSpan = 1
			let colSpan = 1
			if (method != null) {
				const normalized = normalizeTableBodySpan(method({
					row: rows[r],
					rowIndex: r,
					column: col,
					colIndex: col.colIndex
				}))
				rowSpan = Math.min(normalized.rowSpan, rowCount - r)
				colSpan = Math.min(normalized.colSpan, colCount - c)
			}
			for (let rr = r; rr < r + rowSpan; rr++) {
				for (let cc = c; cc < c + colSpan; cc++) {
					occupied[rr][cc] = true
				}
			}
			let width = 0
			for (let cc = c; cc < c + colSpan; cc++) {
				width += cols[cc].computedWidth
			}
			matrix[r].push({
				rowIndex: r,
				column: col,
				rowSpan,
				colSpan,
				left: col.zoneOffsetLeft,
				width: roundPx(width),
				isLast: c + colSpan >= colCount
			})
		}
	}
	return matrix
}

/**
 * 合并左固定 / 中间滚动 / 右固定三区实测行高：
 * 逐行取三区最大值并与基础 minRowHeight 取上限，用于冻结列动态换行时保证三区逐行严格齐平。
 */
export function mergeTableSyncedRowHeights(options : {
	rowCount : number
	minRowHeight : number
	leftHeights? : number[] | null
	scrollHeights? : number[] | null
	rightHeights? : number[] | null
}) : number[] {
	const count = Math.max(0, Math.floor(options.rowCount))
	if (count == 0) return []
	const baseH = Math.max(1, roundPx(options.minRowHeight))
	const left = Array.isArray(options.leftHeights) ? options.leftHeights : null
	const scroll = Array.isArray(options.scrollHeights) ? options.scrollHeights : null
	const right = Array.isArray(options.rightHeights) ? options.rightHeights : null
	const out : number[] = new Array(count)
	for (let i = 0; i < count; i++) {
		let maxH = baseH
		if (left != null && i < left.length && typeof left[i] == 'number' && isFinite(left[i]) && left[i] > maxH) {
			maxH = left[i]
		}
		if (scroll != null && i < scroll.length && typeof scroll[i] == 'number' && isFinite(scroll[i]) && scroll[i] > maxH) {
			maxH = scroll[i]
		}
		if (right != null && i < right.length && typeof right[i] == 'number' && isFinite(right[i]) && right[i] > maxH) {
			maxH = right[i]
		}
		// 向上取整 1px，避免亚像素舍入裁切末行文字或造成跨区累计误差
		out[i] = Math.ceil(maxH)
	}
	return out
}

/**
 * 拍平行点击坐标反算：根据点击相对行容器左边缘的偏移 offsetX 定位命中的列。
 * 落在序号列或超出列范围时返回 null；末列右边缘提供 0.5px 浮点舍入容错。
 */
export function resolveClickedColumnByOffsetX(
	zoneColumns : ResolvedTableColumn[],
	offsetX : number
) : ResolvedTableColumn | null {
	if (!Array.isArray(zoneColumns) || zoneColumns.length == 0 || !isFinite(offsetX) || offsetX < 0) {
		return null
	}
	const lastIdx = zoneColumns.length - 1
	for (let i = 0; i < zoneColumns.length; i++) {
		const col = zoneColumns[i]
		const end = col.zoneOffsetLeft + col.computedWidth
		if (i == lastIdx) {
			if (offsetX >= col.zoneOffsetLeft && offsetX <= end + 0.5) {
				return col
			}
		} else if (offsetX >= col.zoneOffsetLeft && offsetX < end) {
			return col
		}
	}
	return null
}

/** 按点路径读取单元格原始值（兼容直接属性名含点与嵌套对象路径） */
export function getRowFieldValue(row : TableRow | null | undefined, field : string) : any {
	if (row == null || field == '') {
		return undefined
	}
	if (Object.prototype.hasOwnProperty.call(row, field)) {
		return row[field]
	}
	if (field.indexOf('.') < 0) {
		return undefined
	}
	const parts = field.split('.')
	let cur : any = row
	for (let i = 0; i < parts.length; i++) {
		if (cur == null || typeof cur != 'object') {
			return undefined
		}
		cur = cur[parts[i]]
	}
	return cur
}

/**
 * 格式化单元格展示文本：
 * - 严格遵守空值展示规范：null / undefined / 纯空白字符串直接返回 ''，不添加 '-' 等占位符；
 * - 数值 0 与布尔 false 正常转为 '0' / 'false'；
 * - 若配置了 formatter 则优先使用 formatter 返回结果。
 */
export function formatTableCellValue(
	row : TableRow,
	column : TableColumn,
	rowIndex : number
) : string {
	const raw = getRowFieldValue(row, column.field)
	const result = typeof column.formatter == 'function'
		? column.formatter(row, column, raw, rowIndex)
		: raw
	if (result === null || result === undefined) {
		return ''
	}
	if (typeof result == 'string') {
		return result.trim() == '' ? '' : result
	}
	if (typeof result == 'number') {
		return isFinite(result) ? String(result) : ''
	}
	return String(result)
}

/** 提取行唯一键 */
export function resolveTableRowKey(
	row : TableRow,
	rowIndex : number,
	rowKeyProp? : TableRowKeyProp
) : string | number {
	if (typeof rowKeyProp == 'function') {
		const v = rowKeyProp(row, rowIndex)
		if (v != null && v !== '') return v
	} else if (typeof rowKeyProp == 'string' && rowKeyProp != '') {
		const v = getRowFieldValue(row, rowKeyProp)
		if (typeof v == 'string' || typeof v == 'number') {
			if (v !== '') return v
		}
	}
	if (row != null) {
		if (typeof row.id == 'string' || typeof row.id == 'number') {
			if (row.id !== '') return row.id
		}
		if (typeof row.key == 'string' || typeof row.key == 'number') {
			if (row.key !== '') return row.key
		}
	}
	return rowIndex
}

/** 本地稳定排序（数值按数值大小，其余按字典序，空值始终排在末尾） */
export function sortTableRows(
	rows : TableRow[],
	sortBy : string,
	sortOrder : TableSortOrder,
	column : TableColumn | null
) : TableRow[] {
	if (!Array.isArray(rows) || rows.length <= 1 || sortBy == '' || sortOrder == '' || column == null) {
		return Array.isArray(rows) ? rows.slice() : []
	}
	const dir = sortOrder == 'desc' ? -1 : 1
	const indexed = rows.map((row, idx) => ({ row, idx }))
	indexed.sort((a, b) => {
		let cmp = 0
		if (typeof column.sortMethod == 'function') {
			cmp = column.sortMethod(a.row, b.row)
			if (cmp != 0) return cmp * dir
			return a.idx - b.idx
		}
		const va = getRowFieldValue(a.row, sortBy)
		const vb = getRowFieldValue(b.row, sortBy)
		const aEmpty = va === null || va === undefined || (typeof va == 'string' && va.trim() == '')
		const bEmpty = vb === null || vb === undefined || (typeof vb == 'string' && vb.trim() == '')
		if (aEmpty && bEmpty) return a.idx - b.idx
		if (aEmpty) return 1
		if (bEmpty) return -1

		const na = typeof va == 'number' ? va : (typeof va == 'string' && /^-?[0-9]+(?:\.[0-9]+)?$/.test(va.trim()) ? Number(va.trim()) : NaN)
		const nb = typeof vb == 'number' ? vb : (typeof vb == 'string' && /^-?[0-9]+(?:\.[0-9]+)?$/.test(vb.trim()) ? Number(vb.trim()) : NaN)
		if (isFinite(na) && isFinite(nb)) {
			cmp = na - nb
		} else {
			cmp = String(va).localeCompare(String(vb), 'zh-Hans-CN')
		}
		if (cmp != 0) return cmp * dir
		return a.idx - b.idx
	})
	return indexed.map((item) => item.row)
}

/**
 * 计算底部汇总行各列展示文案：
 * - 若传入 summaryMethod，直接消费其结果（空值同样留空不兜底）；
 * - 否则自动对每列可解析的有限数值求和（自动保留合理小数位，首列显示 summaryLabel，非数值列留空）。
 */
export function computeTableSummaryMap(options : {
	columns : ResolvedTableColumn[]
	rows : TableRow[]
	showIndex : boolean
	summaryLabel : string
	summaryMethod? : TableSummaryMethod | null
}) : Record<string, string> {
	const result : Record<string, string> = {}
	const cols = Array.isArray(options.columns) ? options.columns : []
	const rows = Array.isArray(options.rows) ? options.rows : []

	if (typeof options.summaryMethod == 'function') {
		const custom = options.summaryMethod(cols, rows)
		if (custom != null && typeof custom == 'object') {
			for (let i = 0; i < cols.length; i++) {
				const field = cols[i].field
				const val = custom[field]
				if (val === null || val === undefined) {
					result[field] = ''
				} else if (typeof val == 'string') {
					result[field] = val.trim() == '' ? '' : val
				} else if (typeof val == 'number') {
					result[field] = isFinite(val) ? String(val) : ''
				} else {
					result[field] = String(val)
				}
			}
		}
		return result
	}

	for (let i = 0; i < cols.length; i++) {
		const col = cols[i]
		// 无序号列时首列承载「合计」标签
		if (!options.showIndex && i == 0) {
			result[col.field] = options.summaryLabel
			continue
		}
		if (col.summable === false) {
			result[col.field] = ''
			continue
		}
		let sum = 0
		let numericCount = 0
		let maxDecimals = 0
		for (let r = 0; r < rows.length; r++) {
			const v = getRowFieldValue(rows[r], col.field)
			if (typeof v == 'number' && isFinite(v)) {
				sum += v
				numericCount++
				const str = String(v)
				const dotIdx = str.indexOf('.')
				if (dotIdx >= 0) {
					maxDecimals = Math.max(maxDecimals, str.length - dotIdx - 1)
				}
			} else if (typeof v == 'string' && /^-?[0-9]+(?:\.[0-9]+)?$/.test(v.trim())) {
				const num = Number(v.trim())
				if (isFinite(num)) {
					sum += num
					numericCount++
					const trimmed = v.trim()
					const dotIdx = trimmed.indexOf('.')
					if (dotIdx >= 0) {
						maxDecimals = Math.max(maxDecimals, trimmed.length - dotIdx - 1)
					}
				}
			}
		}
		if (numericCount == 0) {
			result[col.field] = ''
		} else {
			const decimals = Math.min(4, maxDecimals)
			result[col.field] = decimals > 0 ? String(Number(sum.toFixed(decimals))) : String(Math.round(sum))
		}
	}

	return result
}

/** 判定某列是否使用自定义插槽（若任意列声明了 customFlag，则仅标记列走插槽；否则只要外部传了对应插槽就全部走插槽） */
export function resolveCustomSlotUsage(
	columns : TableColumn[],
	hasSlot : boolean,
	flagKey : 'customCell' | 'customHeader'
) : Record<string, boolean> {
	const map : Record<string, boolean> = {}
	if (!hasSlot) {
		return map
	}
	let anyMarked = false
	for (let i = 0; i < columns.length; i++) {
		if (columns[i][flagKey] === true) {
			anyMarked = true
			break
		}
	}
	for (let i = 0; i < columns.length; i++) {
		const col = columns[i]
		map[col.field] = anyMarked ? col[flagKey] === true : true
	}
	return map
}

/* ==================== 行选择纯逻辑 ==================== */

/** 判定单行是否允许勾选 */
export function isTableRowSelectable(
	row : TableRow,
	rowIndex : number,
	rowSelectable? : TableRowSelectableFn | null
) : boolean {
	if (typeof rowSelectable != 'function') {
		return true
	}
	return rowSelectable(row, rowIndex) !== false
}

/** 计算表头全选复选框的勾选态与半选态（仅统计当前可见数据中允许勾选的行） */
export function computeSelectionHeaderState(options : {
	rows : TableRow[]
	rowKeys : TableRowKey[]
	selectedSet : Set<TableRowKey>
	rowSelectable? : TableRowSelectableFn | null
}) : { selectableCount : number; selectedCount : number; allSelected : boolean; indeterminate : boolean } {
	let selectableCount = 0
	let selectedCount = 0
	const rows = Array.isArray(options.rows) ? options.rows : []
	const keys = Array.isArray(options.rowKeys) ? options.rowKeys : []
	for (let i = 0; i < rows.length; i++) {
		if (!isTableRowSelectable(rows[i], i, options.rowSelectable)) {
			continue
		}
		selectableCount++
		if (options.selectedSet.has(keys[i])) {
			selectedCount++
		}
	}
	const allSelected = selectableCount > 0 && selectedCount == selectableCount
	const indeterminate = selectedCount > 0 && selectedCount < selectableCount
	return { selectableCount, selectedCount, allSelected, indeterminate }
}

/** 切换单行选择态（支持 checkbox 多选与 radio 单选） */
export function toggleTableRowSelection(options : {
	currentKeys : TableRowKey[]
	rowKey : TableRowKey
	selectionType : TableSelectionType
	selected? : boolean
}) : { keys : TableRowKey[]; selected : boolean } {
	const current = normalizeTableKeyList(options.currentKeys)
	const idx = current.indexOf(options.rowKey)
	const isCurrentlySelected = idx >= 0
	const nextSelected = options.selected !== undefined ? options.selected === true : !isCurrentlySelected

	if (options.selectionType == 'radio') {
		return {
			keys: nextSelected ? [options.rowKey] : [],
			selected: nextSelected
		}
	}

	if (nextSelected) {
		if (!isCurrentlySelected) {
			current.push(options.rowKey)
		}
	} else if (isCurrentlySelected) {
		current.splice(idx, 1)
	}
	return { keys: current, selected: nextSelected }
}

/** 切换当前页全部可选行的全选态（保留跨页已选 key） */
export function toggleTableAllSelection(options : {
	currentKeys : TableRowKey[]
	rows : TableRow[]
	rowKeys : TableRowKey[]
	rowSelectable? : TableRowSelectableFn | null
}) : { keys : TableRowKey[]; selected : boolean } {
	const current = normalizeTableKeyList(options.currentKeys)
	const selectedSet = new Set<TableRowKey>(current)
	const headerState = computeSelectionHeaderState({
		rows: options.rows,
		rowKeys: options.rowKeys,
		selectedSet,
		rowSelectable: options.rowSelectable
	})
	if (headerState.selectableCount == 0) {
		return { keys: current, selected: false }
	}
	const targetSelected = !headerState.allSelected
	const selectableKeySet = new Set<TableRowKey>()
	const selectableKeyOrder : TableRowKey[] = []
	for (let i = 0; i < options.rows.length; i++) {
		if (isTableRowSelectable(options.rows[i], i, options.rowSelectable)) {
			const k = options.rowKeys[i]
			if (!selectableKeySet.has(k)) {
				selectableKeySet.add(k)
				selectableKeyOrder.push(k)
			}
		}
	}
	if (targetSelected) {
		const next = current.slice()
		for (let i = 0; i < selectableKeyOrder.length; i++) {
			const k = selectableKeyOrder[i]
			if (!selectedSet.has(k)) {
				selectedSet.add(k)
				next.push(k)
			}
		}
		return { keys: next, selected: true }
	}
	const next : TableRowKey[] = []
	for (let i = 0; i < current.length; i++) {
		if (!selectableKeySet.has(current[i])) {
			next.push(current[i])
		}
	}
	return { keys: next, selected: false }
}

/** 按当前选中 key 集合提取在当前数据中命中的行记录 */
export function resolveSelectedRows(
	rows : TableRow[],
	rowKeys : TableRowKey[],
	selectedKeys : TableRowKey[]
) : TableRow[] {
	if (!Array.isArray(rows) || rows.length == 0 || !Array.isArray(selectedKeys) || selectedKeys.length == 0) {
		return []
	}
	const set = new Set<TableRowKey>(selectedKeys)
	const out : TableRow[] = []
	for (let i = 0; i < rows.length; i++) {
		if (set.has(rowKeys[i])) {
			out.push(rows[i])
		}
	}
	return out
}

/* ==================== 展开行纯逻辑 ==================== */

/** 判定单行是否允许展开 */
export function isTableRowExpandable(
	row : TableRow,
	rowIndex : number,
	rowExpandable? : TableRowExpandableFn | null
) : boolean {
	if (typeof rowExpandable != 'function') {
		return true
	}
	return rowExpandable(row, rowIndex) !== false
}

/** 切换单行展开状态（支持 accordion 手风琴互斥） */
export function toggleTableRowExpansion(options : {
	currentKeys : TableRowKey[]
	rowKey : TableRowKey
	accordion : boolean
	expanded? : boolean
}) : { keys : TableRowKey[]; expanded : boolean } {
	const current = normalizeTableKeyList(options.currentKeys)
	const idx = current.indexOf(options.rowKey)
	const isCurrentlyExpanded = idx >= 0
	const nextExpanded = options.expanded !== undefined ? options.expanded === true : !isCurrentlyExpanded

	if (options.accordion) {
		return {
			keys: nextExpanded ? [options.rowKey] : [],
			expanded: nextExpanded
		}
	}

	if (nextExpanded) {
		if (!isCurrentlyExpanded) {
			current.push(options.rowKey)
		}
	} else if (isCurrentlyExpanded) {
		current.splice(idx, 1)
	}
	return { keys: current, expanded: nextExpanded }
}

/** 收集当前全部可展开行的 key 集合 */
export function expandAllTableRows(options : {
	rows : TableRow[]
	rowKeys : TableRowKey[]
	rowExpandable? : TableRowExpandableFn | null
}) : TableRowKey[] {
	const result : TableRowKey[] = []
	const seen = new Set<TableRowKey>()
	for (let i = 0; i < options.rows.length; i++) {
		if (!isTableRowExpandable(options.rows[i], i, options.rowExpandable)) {
			continue
		}
		const k = options.rowKeys[i]
		if (!seen.has(k)) {
			seen.add(k)
			result.push(k)
		}
	}
	return result
}

/* ==================== 纵向虚拟滚动纯逻辑 ==================== */

/**
 * 构建带展开行时的行累计偏移前缀和（长度 rowCount + 1）；
 * 若无展开行则返回 null，供虚拟窗口走 O(1) 等高快路径。
 */
export function buildTableRowOffsets(options : {
	rowCount : number
	rowKeys : TableRowKey[]
	rowHeight : number
	expandable : boolean
	expandedSet : Set<TableRowKey>
	expandHeight : number
}) : number[] | null {
	if (!options.expandable || options.expandedSet.size == 0 || options.rowCount <= 0) {
		return null
	}
	const expH = Math.max(40, roundPx(options.expandHeight > 0 ? options.expandHeight : 120))
	const offsets : number[] = new Array(options.rowCount + 1)
	offsets[0] = 0
	let cursor = 0
	for (let i = 0; i < options.rowCount; i++) {
		cursor = roundPx(cursor + options.rowHeight + (options.expandedSet.has(options.rowKeys[i]) ? expH : 0))
		offsets[i + 1] = cursor
	}
	return offsets
}

/**
 * 计算虚拟滚动切片窗口：
 * - 激活后始终维持恒定槽位池长度 `poolSize = min(count, visibleCount + overscan * 2)`，滚动过程中零节点创建/销毁；
 * - 静止时上下对称缓冲；快速滑动时将更多配额倾斜至滚动前方（保留 4~6 行回拉垫片，前方可达 ~28+ 行 ≈ 1,200px+）。
 */
export function computeTableVirtualRange(options : {
	rowCount : number
	rowHeight : number
	viewportHeight : number
	scrollTop : number
	virtual : boolean
	threshold : number
	buffer : number
	offsets? : number[] | null
	direction? : -1 | 0 | 1
	velocityRows? : number
}) : TableVirtualRange {
	const count = Math.max(0, Math.floor(options.rowCount))
	const rowH = Math.max(1, roundPx(options.rowHeight))
	const offsets = options.offsets != null && options.offsets.length == count + 1 ? options.offsets : null
	const totalHeight = offsets != null ? offsets[count] : roundPx(count * rowH)
	const threshold = Math.max(0, Math.floor(isFinite(options.threshold) ? options.threshold : 40))

	if (!options.virtual || count == 0 || count <= threshold || options.viewportHeight <= 0) {
		return {
			active: false,
			startIndex: 0,
			endIndex: count,
			topSpacerHeight: 0,
			bottomSpacerHeight: 0,
			totalHeight
		}
	}

	const overscan = Math.max(2, Math.floor(isFinite(options.buffer) ? options.buffer : 16))
	const visibleCount = Math.max(1, Math.ceil(options.viewportHeight / rowH))
	const poolSize = Math.min(count, visibleCount + overscan * 2)
	const dir = options.direction == 1 ? 1 : (options.direction == -1 ? -1 : 0)
	const velocityRows = typeof options.velocityRows == 'number' && isFinite(options.velocityRows) && options.velocityRows > 0
		? Math.ceil(options.velocityRows)
		: 0
	const baseBehind = Math.min(6, Math.max(2, Math.floor(overscan * 0.35)))
	const fastBehind = Math.min(4, baseBehind)
	const trailQuota = velocityRows >= 6 ? fastBehind : baseBehind

	const maxTop = Math.max(0, totalHeight - options.viewportHeight)
	const top = Math.min(maxTop, Math.max(0, options.scrollTop))
	const bottom = top + options.viewportHeight

	let rawStart = 0
	let rawEnd = 0
	if (offsets == null) {
		rawStart = Math.min(count - 1, Math.floor(top / rowH))
		rawEnd = Math.min(count, rawStart + visibleCount)
	} else {
		// 二分查找首条底边 > top 的行
		let lo = 0
		let hi = count - 1
		while (lo < hi) {
			const mid = (lo + hi) >> 1
			if (offsets[mid + 1] > top) {
				hi = mid
			} else {
				lo = mid + 1
			}
		}
		rawStart = lo

		// 二分查找首条顶边 >= bottom 的行
		lo = rawStart
		hi = count
		while (lo < hi) {
			const mid = (lo + hi) >> 1
			if (offsets[mid] >= bottom) {
				hi = mid
			} else {
				lo = mid + 1
			}
		}
		rawEnd = lo
	}

	let startIndex = 0
	let endIndex = poolSize
	if (dir > 0) {
		startIndex = Math.max(0, rawStart - trailQuota)
		endIndex = startIndex + poolSize
		if (endIndex > count) {
			endIndex = count
			startIndex = Math.max(0, count - poolSize)
		}
	} else if (dir < 0) {
		endIndex = Math.min(count, rawEnd + trailQuota)
		startIndex = endIndex - poolSize
		if (startIndex < 0) {
			startIndex = 0
			endIndex = Math.min(count, poolSize)
		}
	} else {
		startIndex = Math.max(0, rawStart - overscan)
		endIndex = startIndex + poolSize
		if (endIndex > count) {
			endIndex = count
			startIndex = Math.max(0, count - poolSize)
		}
	}

	const topSpacerHeight = offsets != null ? offsets[startIndex] : roundPx(startIndex * rowH)
	const endOffset = offsets != null ? offsets[endIndex] : roundPx(endIndex * rowH)
	const bottomSpacerHeight = Math.max(0, roundPx(totalHeight - endOffset))
	return {
		active: true,
		startIndex,
		endIndex,
		topSpacerHeight,
		bottomSpacerHeight,
		totalHeight
	}
}

/**
 * 构建固定槽位环形复用池：
 * 每行稳定映射到 `poolIdx = rowIndex % poolSize` 并按 `poolIdx` 升序排列。
 * 当滚动窗口前进 k 行时，仅 k 个离屏槽位更新数据与偏移，其余 `poolSize - k` 个在屏/近屏槽位保持原位零 diff。
 */
export function buildTableVirtualPoolSlots(options : {
	startIndex : number
	endIndex : number
	rowHeight : number
	offsets? : number[] | null
}) : TableVirtualPoolSlot[] {
	const start = Math.max(0, Math.floor(options.startIndex))
	const end = Math.max(start, Math.floor(options.endIndex))
	const poolSize = end - start
	if (poolSize <= 0) {
		return []
	}
	const rowH = Math.max(1, roundPx(options.rowHeight))
	const offsets = options.offsets != null && options.offsets.length > end ? options.offsets : null
	const slots : TableVirtualPoolSlot[] = new Array(poolSize)
	for (let i = start; i < end; i++) {
		const poolIdx = i % poolSize
		slots[poolIdx] = {
			poolIdx,
			rowIndex: i,
			top: offsets != null ? offsets[i] : roundPx(i * rowH)
		}
	}
	return slots
}

/**
 * 方向感知滞回安全边距判定：
 * - 滚动前进侧保留更高的前瞻安全边距（leadSafeMarginRows），每滑过少量行即增量回收离屏槽位，
 *   始终保持充足预渲染跑道（~20+ 行）防止高速甩屏触底白屏；
 * - 静止或反向时按 safeMarginRows 判定，避免微距抖动反复触发更新。
 */
export function shouldUpdateTableVirtualWindow(options : {
	current : TableVirtualRange
	next : TableVirtualRange
	rowCount : number
	rowHeight : number
	viewportHeight : number
	scrollTop : number
	safeMarginRows? : number
	leadSafeMarginRows? : number
	direction? : -1 | 0 | 1
}) : boolean {
	const { current, next, rowCount, rowHeight, viewportHeight, scrollTop } = options
	if (current.active != next.active || current.totalHeight != next.totalHeight) {
		return true
	}
	if (!next.active) {
		return current.startIndex != next.startIndex || current.endIndex != next.endIndex
	}
	if (current.startIndex == next.startIndex && current.endIndex == next.endIndex && current.topSpacerHeight == next.topSpacerHeight) {
		return false
	}
	const baseSafe = typeof options.safeMarginRows == 'number' && isFinite(options.safeMarginRows) && options.safeMarginRows >= 0
		? options.safeMarginRows
		: 6
	const leadSafe = typeof options.leadSafeMarginRows == 'number' && isFinite(options.leadSafeMarginRows) && options.leadSafeMarginRows >= 0
		? options.leadSafeMarginRows
		: baseSafe
	const trailSafe = Math.min(baseSafe, 3)
	const dir = options.direction == 1 ? 1 : (options.direction == -1 ? -1 : 0)
	const topSafeRows = dir < 0 ? leadSafe : (dir > 0 ? trailSafe : baseSafe)
	const bottomSafeRows = dir > 0 ? leadSafe : (dir < 0 ? trailSafe : baseSafe)
	const rowH = Math.max(1, rowHeight)
	const topSafePx = roundPx(rowH * topSafeRows)
	const bottomSafePx = roundPx(rowH * bottomSafeRows)
	const renderedTop = current.topSpacerHeight
	const renderedBottom = Math.max(renderedTop, current.totalHeight - current.bottomSpacerHeight)
	const maxTop = Math.max(0, current.totalHeight - viewportHeight)
	const clampedTop = Math.min(maxTop, Math.max(0, scrollTop))
	const topSafe = current.startIndex == 0 || clampedTop >= renderedTop + topSafePx
	const bottomSafe = current.endIndex >= rowCount || clampedTop + viewportHeight <= renderedBottom - bottomSafePx
	return !(topSafe && bottomSafe)
}

/** 计算指定行在纵滚容器中的目标 scrollTop（供 scrollToRow 使用） */
export function resolveTableRowScrollTop(options : {
	rowIndex : number
	rowCount : number
	rowHeight : number
	offsets? : number[] | null
}) : number {
	const count = Math.max(0, Math.floor(options.rowCount))
	if (count == 0) return 0
	const idx = Math.max(0, Math.min(count - 1, Math.floor(options.rowIndex)))
	if (options.offsets != null && options.offsets.length == count + 1) {
		return options.offsets[idx]
	}
	return roundPx(idx * Math.max(1, roundPx(options.rowHeight)))
}

/* ==================== 树形表格纯逻辑（展开拍平、树内排序与父子联动勾选） ==================== */

/** 规范化树形字段映射（默认 children / hasChildren） */
export function resolveTableTreeFieldNames(treeProps? : TableTreeProps | null) : {
	childrenKey : string
	hasChildrenKey : string
} {
	const childrenKey = treeProps != null && typeof treeProps.children == 'string' && treeProps.children.trim() != ''
		? treeProps.children.trim()
		: 'children'
	const hasChildrenKey = treeProps != null && typeof treeProps.hasChildren == 'string' && treeProps.hasChildren.trim() != ''
		? treeProps.hasChildren.trim()
		: 'hasChildren'
	return { childrenKey, hasChildrenKey }
}

/** 计算树节点左侧缩进像素（含移动端窄屏深层缩进上限保护，避免挤压文本） */
export function resolveTableTreeIndentPx(level : number, indent : number = 16) : number {
	const lv = Math.max(0, Math.floor(isFinite(level) ? level : 0))
	if (lv == 0) return 0
	const step = typeof indent == 'number' && isFinite(indent) && indent > 0 ? roundPx(indent) : 16
	const maxIndent = Math.max(80, roundPx(step * 5))
	return Math.min(maxIndent, roundPx(lv * step))
}

/** 获取树节点当前已加载的子节点数组（优先行内 children，其次懒加载缓存） */
export function getTableTreeChildren(
	row : TableRow,
	rowKey : TableRowKey,
	childrenKey : string,
	loadedChildrenMap? : Record<string, TableRow[]> | null
) : TableRow[] {
	const inline = row != null ? row[childrenKey] : null
	if (Array.isArray(inline) && inline.length > 0) {
		return inline
	}
	if (loadedChildrenMap != null) {
		const cached = loadedChildrenMap[String(rowKey)]
		if (Array.isArray(cached)) {
			return cached
		}
	}
	return []
}

/** 判定树节点是否存在可展开子节点（兼容静态 children 与 lazy hasChildren） */
export function hasTableTreeChildren(
	row : TableRow,
	rowKey : TableRowKey,
	childrenKey : string,
	hasChildrenKey : string,
	lazy : boolean,
	loadedChildrenMap? : Record<string, TableRow[]> | null
) : boolean {
	const inline = row != null ? row[childrenKey] : null
	if (Array.isArray(inline) && inline.length > 0) {
		return true
	}
	if (loadedChildrenMap != null && Object.prototype.hasOwnProperty.call(loadedChildrenMap, String(rowKey))) {
		const cached = loadedChildrenMap[String(rowKey)]
		return Array.isArray(cached) && cached.length > 0
	}
	return lazy === true && row != null && row[hasChildrenKey] === true
}

/** 树内递归稳定排序：逐层对同级兄弟节点排序，不破坏父子隶属关系 */
export function sortTableTreeRows(
	rows : TableRow[],
	sortBy : string,
	sortOrder : TableSortOrder,
	column : TableColumn | null,
	childrenKey : string = 'children'
) : TableRow[] {
	if (!Array.isArray(rows) || rows.length == 0 || sortBy == '' || sortOrder == '' || column == null) {
		return Array.isArray(rows) ? rows.slice() : []
	}
	const sorted = sortTableRows(rows, sortBy, sortOrder, column)
	return sorted.map((row) => {
		const children = row != null ? row[childrenKey] : null
		if (Array.isArray(children) && children.length > 1) {
			return {
				...row,
				[childrenKey]: sortTableTreeRows(children, sortBy, sortOrder, column, childrenKey)
			}
		}
		if (Array.isArray(children) && children.length == 1) {
			const nested = sortTableTreeRows(children, sortBy, sortOrder, column, childrenKey)
			if (nested[0] !== children[0]) {
				return {
					...row,
					[childrenKey]: nested
				}
			}
		}
		return row
	})
}

/** 构建树形全量索引（含已折叠子树，支撑父子联动勾选、半选态计算、全选与汇总口径） */
export function buildTableTreeIndex(options : {
	rows : TableRow[]
	rowKeyProp? : TableRowKeyProp
	childrenKey : string
	hasChildrenKey : string
	lazy? : boolean
	loadedChildrenMap? : Record<string, TableRow[]> | null
	rowSelectable? : TableRowSelectableFn | null
}) : TableTreeIndex {
	const allRows : TableRow[] = []
	const allKeys : TableRowKey[] = []
	const rootRows : TableRow[] = []
	const leafRows : TableRow[] = []
	const rowByKey = new Map<TableRowKey, TableRow>()
	const parentByKey = new Map<TableRowKey, TableRowKey | null>()
	const childrenKeysByKey = new Map<TableRowKey, TableRowKey[]>()
	const selectableByKey = new Map<TableRowKey, boolean>()
	const expandableKeys : TableRowKey[] = []
	const lazy = options.lazy === true

	const walk = (list : TableRow[], parentKey : TableRowKey | null, pathPrefix : string) : TableRowKey[] => {
		const siblingKeys : TableRowKey[] = []
		if (!Array.isArray(list) || list.length == 0) {
			return siblingKeys
		}
		for (let i = 0; i < list.length; i++) {
			const row = list[i]
			const fallbackIndex = allRows.length
			const rawKey = resolveTableRowKey(row, fallbackIndex, options.rowKeyProp)
			// 防御性避免无 rowKey 时父子索引撞键
			const key : TableRowKey = rowByKey.has(rawKey) ? `${pathPrefix}${i}-${rawKey}` : rawKey
			const flatIdx = allRows.length
			allRows.push(row)
			allKeys.push(key)
			if (parentKey == null) {
				rootRows.push(row)
			}
			rowByKey.set(key, row)
			parentByKey.set(key, parentKey)
			selectableByKey.set(key, isTableRowSelectable(row, flatIdx, options.rowSelectable))
			siblingKeys.push(key)

			const children = getTableTreeChildren(row, key, options.childrenKey, options.loadedChildrenMap)
			const hasKids = hasTableTreeChildren(row, key, options.childrenKey, options.hasChildrenKey, lazy, options.loadedChildrenMap)
			if (hasKids) {
				expandableKeys.push(key)
			}
			if (children.length > 0) {
				const childKeys = walk(children, key, `${pathPrefix}${i}-`)
				childrenKeysByKey.set(key, childKeys)
			} else {
				childrenKeysByKey.set(key, [])
				if (!hasKids) {
					leafRows.push(row)
				}
			}
		}
		return siblingKeys
	}

	walk(Array.isArray(options.rows) ? options.rows : [], null, '')

	return {
		allRows,
		allKeys,
		rootRows,
		leafRows,
		rowByKey,
		parentByKey,
		childrenKeysByKey,
		selectableByKey,
		expandableKeys
	}
}

/** 按当前展开集合将树形数据拍平为 DFS 前序可见行列表 */
export function flattenTableTreeRows(options : {
	rows : TableRow[]
	rowKeyProp? : TableRowKeyProp
	childrenKey : string
	hasChildrenKey : string
	expandedSet : Set<TableRowKey>
	lazy? : boolean
	loadedChildrenMap? : Record<string, TableRow[]> | null
	loadingKeySet? : Set<TableRowKey> | null
	sortBy? : string
	sortOrder? : TableSortOrder
	sortColumn? : TableColumn | null
	remoteSort? : boolean
}) : FlattenedTableTreeItem[] {
	const result : FlattenedTableTreeItem[] = []
	const seen = new Set<TableRowKey>()
	const lazy = options.lazy === true
	const shouldSort = !options.remoteSort && options.sortBy != null && options.sortBy != '' && options.sortOrder != null && options.sortOrder != '' && options.sortColumn != null

	const walk = (list : TableRow[], level : number, parentKey : TableRowKey | null, pathPrefix : string) : void => {
		if (!Array.isArray(list) || list.length == 0) {
			return
		}
		const ordered = shouldSort ? sortTableRows(list, options.sortBy as string, options.sortOrder as TableSortOrder, options.sortColumn as TableColumn) : list
		for (let i = 0; i < ordered.length; i++) {
			const row = ordered[i]
			const rawKey = resolveTableRowKey(row, result.length, options.rowKeyProp)
			const key : TableRowKey = seen.has(rawKey) ? `${pathPrefix}${i}-${rawKey}` : rawKey
			seen.add(key)

			const children = getTableTreeChildren(row, key, options.childrenKey, options.loadedChildrenMap)
			const hasKids = hasTableTreeChildren(row, key, options.childrenKey, options.hasChildrenKey, lazy, options.loadedChildrenMap)
			const expanded = hasKids && options.expandedSet.has(key)
			const loading = options.loadingKeySet != null && options.loadingKeySet.has(key)

			result.push({
				row,
				rowKey: key,
				level,
				parentKey,
				hasChildren: hasKids,
				isLeaf: !hasKids,
				expanded,
				loading
			})

			if (expanded && children.length > 0) {
				walk(children, level + 1, key, `${pathPrefix}${i}-`)
			}
		}
	}

	walk(Array.isArray(options.rows) ? options.rows : [], 0, null, '')
	return result
}

/**
 * O(N) 自底向上计算树形行级半选态集合（indeterminate）：
 * 利用 DFS 前序列表逆序遍历保证先子后父；某节点自身未选中但其子树中存在已选节点时，进入半选态。
 */
export function computeTreeIndeterminateKeys(
	treeIndex : TableTreeIndex,
	selectedSet : Set<TableRowKey>
) : Set<TableRowKey> {
	const indeterminate = new Set<TableRowKey>()
	if (selectedSet.size == 0 || treeIndex.allKeys.length == 0) {
		return indeterminate
	}
	const hasCheckedSubtree = new Set<TableRowKey>()
	const allKeys = treeIndex.allKeys
	for (let i = allKeys.length - 1; i >= 0; i--) {
		const k = allKeys[i]
		const children = treeIndex.childrenKeysByKey.get(k)
		if (children == null || children.length == 0) {
			continue
		}
		let anyChecked = false
		for (let c = 0; c < children.length; c++) {
			const childKey = children[c]
			if (selectedSet.has(childKey) || hasCheckedSubtree.has(childKey)) {
				anyChecked = true
				break
			}
		}
		if (anyChecked) {
			hasCheckedSubtree.add(k)
			if (!selectedSet.has(k)) {
				indeterminate.add(k)
			}
		}
	}
	return indeterminate
}

/**
 * 树形表格单行勾选切换：
 * - `selectionType == 'radio'` 或 `checkStrictly == true`：单节点独立切换；
 * - `selectionType == 'checkbox' && !checkStrictly`：父子联动勾选（向下级联全部可选后代、向上按可选子节点完备度自动勾选/取消祖先，跳过禁用行且保留跨页已选键）。
 */
export function toggleTableTreeSelection(options : {
	currentKeys : TableRowKey[]
	rowKey : TableRowKey
	selectionType : TableSelectionType
	checkStrictly : boolean
	treeIndex : TableTreeIndex
	selected? : boolean
}) : { keys : TableRowKey[]; selected : boolean } {
	if (options.selectionType == 'radio' || options.checkStrictly) {
		return toggleTableRowSelection({
			currentKeys: options.currentKeys,
			rowKey: options.rowKey,
			selectionType: options.selectionType,
			selected: options.selected
		})
	}

	const { treeIndex, rowKey } = options
	const current = normalizeTableKeyList(options.currentKeys)
	const nextSet = new Set<TableRowKey>(current)
	const isCurrentlySelected = nextSet.has(rowKey)
	const nextSelected = options.selected !== undefined ? options.selected === true : !isCurrentlySelected

	// 1. 向下级联：批量设置当前节点与所有可选后代节点（禁用节点保持原状）
	const stack : TableRowKey[] = [rowKey]
	while (stack.length > 0) {
		const cur = stack.pop() as TableRowKey
		if (treeIndex.selectableByKey.get(cur) !== false) {
			if (nextSelected) {
				nextSet.add(cur)
			} else {
				nextSet.delete(cur)
			}
		}
		const children = treeIndex.childrenKeysByKey.get(cur)
		if (children != null && children.length > 0) {
			for (let i = 0; i < children.length; i++) {
				stack.push(children[i])
			}
		}
	}

	// 2. 向上回溯：按直接可选子节点是否全部选中同步祖先状态
	let parent = treeIndex.parentByKey.get(rowKey) ?? null
	while (parent != null) {
		if (treeIndex.selectableByKey.get(parent) !== false) {
			const children = treeIndex.childrenKeysByKey.get(parent) ?? []
			let selectableCount = 0
			let selectedCount = 0
			for (let i = 0; i < children.length; i++) {
				const c = children[i]
				if (treeIndex.selectableByKey.get(c) !== false) {
					selectableCount++
					if (nextSet.has(c)) {
						selectedCount++
					}
				}
			}
			if (selectableCount > 0) {
				if (selectedCount == selectableCount) {
					nextSet.add(parent)
				} else {
					nextSet.delete(parent)
				}
			}
		}
		parent = treeIndex.parentByKey.get(parent) ?? null
	}

	// 3. 保持确定顺序：先保留树外（跨页）键，再按树 DFS 序输出树内已选键
	const ordered : TableRowKey[] = []
	for (let i = 0; i < current.length; i++) {
		const k = current[i]
		if (!treeIndex.rowByKey.has(k) && nextSet.has(k)) {
			ordered.push(k)
		}
	}
	for (let i = 0; i < treeIndex.allKeys.length; i++) {
		const k = treeIndex.allKeys[i]
		if (nextSet.has(k)) {
			ordered.push(k)
		}
	}
	return { keys: ordered, selected: nextSelected }
}
