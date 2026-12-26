/**
 * vp-table 轻量数据表格纯逻辑模块
 * 包含列宽自适应分配、左右固定列分区、拍平单元格点击坐标反算、本地排序、点路径取值与汇总计算。
 */

import { roundPx } from '../../utils/style'
import type {
	ResolvedTableColumn,
	TableAlign,
	TableColumn,
	TableColumnLayout,
	TableRow,
	TableRowKeyProp,
	TableSize,
	TableSortOrder,
	TableSummaryMethod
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
	const indexColWidth = options.showIndex
		? Math.max(36, roundPx(typeof options.indexWidth == 'number' && isFinite(options.indexWidth) && options.indexWidth > 0 ? options.indexWidth : 48))
		: 0
	const indexInFixed = options.showIndex && hasFixedLeft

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
		const indexBudget = indexInFixed ? indexColWidth : 0
		const sideFixedCount = fixedRaw.length + fixedRightRaw.length
		const maxAllowedFixedTotal = Math.max(MIN_ALLOWED_COL_WIDTH + indexBudget, containerW - 80)
		const fixedColsBudget = Math.max(MIN_ALLOWED_COL_WIDTH * sideFixedCount, maxAllowedFixedTotal - indexBudget)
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
	let sumWidth = indexColWidth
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

	let fixedCursor = indexInFixed ? indexColWidth : 0
	let scrollCursor = (!indexInFixed && options.showIndex) ? indexColWidth : 0
	let fixedRightCursor = 0

	for (let i = 0; i < ordered.length; i++) {
		const d = ordered[i]
		const width = finalWidths[i]
		const align = resolveTableAlign(d.col.align)
		const headerAlign = d.col.headerAlign != null ? resolveTableAlign(d.col.headerAlign) : align
		// 存在任一侧冻结列时强制单行省略以严格保障各区行高 1:1 对齐；无固定列时默认 true 且允许显式设为 false 折行
		const resolvedEllipsis = (hasFixedLeft || hasFixedRight) ? true : (d.col.ellipsis !== false)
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
		indexInFixed
	}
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
