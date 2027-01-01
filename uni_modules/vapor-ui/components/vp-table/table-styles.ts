/**
 * vp-table 数据表格样式类、滚动区高度与指针坐标解析模块（零框架依赖）
 */

import { roundPx } from '../../utils/style'
import type { ResolvedTableColumn, TableSize, TableSortOrder } from './types'

/** 解析 maxHeight 为像素数值（支持 number / px / rpx / upx），其余返回 0 */
export function parseTableMaxHeightPx(raw : number | string | null | undefined, windowWidth : number) : number {
	if (typeof raw == 'number' && isFinite(raw) && raw > 0) {
		return roundPx(raw)
	}
	if (typeof raw == 'string') {
		const trimmed = raw.trim()
		const pxMatch = /^([0-9]+(?:\.[0-9]+)?)(?:px)?$/i.exec(trimmed)
		if (pxMatch != null) {
			const n = parseFloat(pxMatch[1])
			if (isFinite(n) && n > 0) return roundPx(n)
		}
		const rpxMatch = /^([0-9]+(?:\.[0-9]+)?)(?:rpx|upx)$/i.exec(trimmed)
		if (rpxMatch != null) {
			const n = parseFloat(rpxMatch[1])
			if (isFinite(n) && n > 0) return roundPx((n * windowWidth) / 750)
		}
	}
	return 0
}

/** 构造表体纵向滚动区样式：全单行且自然总高小于 maxHeight 时收紧高度，避免底部大块空白 */
export function buildTableBodyScrollStyle(options : {
	maxHeightPx : number
	normalizedMaxHeight : string
	rowCount : number
	rowHeight : number
	allSingleLine : boolean
	totalHeight? : number
}) : string {
	const { maxHeightPx, normalizedMaxHeight, rowCount, rowHeight, allSingleLine, totalHeight } = options
	if (maxHeightPx > 0) {
		const estimated = typeof totalHeight == 'number' && isFinite(totalHeight) && totalHeight > 0
			? roundPx(totalHeight)
			: roundPx(rowCount * rowHeight)
		const h = allSingleLine && estimated > 0 && estimated < maxHeightPx ? estimated : maxHeightPx
		return `height:${h}px;max-height:${maxHeightPx}px;`
	}
	return `height:${normalizedMaxHeight};max-height:${normalizedMaxHeight};`
}

/** 计算横向滚动时左右冻结列的阴影显隐状态：最左仅右侧有阴影、中间两侧均有、最右仅左侧有阴影、不可滚时均隐藏 */
export function resolveTableScrollShadowState(options : {
	canScrollX : boolean
	scrollLeft : number
	maxScrollLeft : number
	threshold? : number
}) : { left : boolean; right : boolean } {
	if (!options.canScrollX) {
		return { left: false, right: false }
	}
	const threshold = typeof options.threshold == 'number' && isFinite(options.threshold) && options.threshold >= 0
		? options.threshold
		: 2
	const maxX = Math.max(0, roundPx(options.maxScrollLeft))
	if (maxX <= threshold) {
		return { left: false, right: false }
	}
	const x = Math.max(0, roundPx(options.scrollLeft))
	return {
		left: x > threshold,
		right: x < maxX - threshold
	}
}

/** 左/右冻结列边界分隔线与滚动阴影类名 */
export function resolveTableFixedSideClass(
	side : 'left' | 'right',
	border : boolean,
	canScrollX : boolean,
	showShadow : boolean
) : string {
	const classes : string[] = []
	if (border || canScrollX) {
		classes.push(`vp-table__fixed-${side}--divided`)
	}
	if (showShadow) {
		classes.push(`vp-table__fixed-${side}--shadow`)
	}
	return classes.join(' ')
}

export function resolveTableThClass(
	col : ResolvedTableColumn,
	size : TableSize,
	border : boolean,
	isLast : boolean
) : string {
	const classes : string[] = [`vp-table__th--${size}`, `vp-table__th--${col.resolvedHeaderAlign}`]
	if (border && !isLast) {
		classes.push('vp-table__th--border')
	}
	if (col.sortable === true) {
		classes.push('vp-table__th--sortable')
	}
	return classes.join(' ')
}

export function resolveTableThTextClass(
	col : ResolvedTableColumn,
	size : TableSize,
	sortBy : string,
	sortOrder : TableSortOrder
) : string {
	const classes : string[] = [`vp-table__th-text--${size}`, `vp-table__text--${col.resolvedHeaderAlign}`]
	if (sortBy == col.field && sortOrder != '') {
		classes.push('vp-table__th-text--active')
	}
	return classes.join(' ')
}

export function resolveTableAriaSort(
	col : ResolvedTableColumn,
	sortBy : string,
	sortOrder : TableSortOrder
) : string {
	if (col.sortable !== true) return 'none'
	if (sortBy == col.field && sortOrder == 'asc') return 'ascending'
	if (sortBy == col.field && sortOrder == 'desc') return 'descending'
	return 'none'
}

export function resolveTableCellClass(
	col : ResolvedTableColumn,
	size : TableSize,
	border : boolean,
	isLast : boolean
) : string {
	const classes : string[] = [`vp-table__cell--${size}`, `vp-table__cell--${col.resolvedAlign}`]
	if (border && !isLast) {
		classes.push('vp-table__cell--border')
	}
	return classes.join(' ')
}

export function resolveTableCellTextClass(col : ResolvedTableColumn, size : TableSize) : string {
	const classes : string[] = [`vp-table__cell-text--${size}`, `vp-table__text--${col.resolvedAlign}`]
	if (col.resolvedEllipsis) {
		classes.push('vp-table__text--ellipsis')
	} else {
		classes.push('vp-table__text--wrap')
	}
	if (col.cellClass != null && col.cellClass != '') {
		classes.push(col.cellClass)
	}
	return classes.join(' ')
}

export function resolveTableRowClass(options : {
	rowIndex : number
	clickable : boolean
	stripe : boolean
	highlightCurrentRow : boolean
	currentRowKey : string | number | null
	rowKey : string | number
	selected? : boolean
	expanded? : boolean
}) : string {
	const classes : string[] = []
	if (options.rowIndex == 0) {
		classes.push('vp-table__row--first')
	}
	if (options.clickable) {
		classes.push('vp-table__row--clickable')
	}
	if (options.stripe && options.rowIndex % 2 == 1) {
		classes.push('vp-table__row--stripe')
	}
	if (options.selected === true) {
		classes.push('vp-table__row--selected')
	}
	if (options.expanded === true) {
		classes.push('vp-table__row--expanded')
	}
	if (options.highlightCurrentRow && options.currentRowKey != null && options.rowKey === options.currentRowKey) {
		classes.push('vp-table__row--current')
	}
	return classes.join(' ')
}

/** 跨端提取点击事件 clientX（兼容 Web/App、微信小程序 detail.x 与 touch 列表） */
export function resolveTablePointerClientX(e : any) : number {
	if (e == null) return NaN
	if (typeof e.clientX == 'number' && isFinite(e.clientX)) return e.clientX
	if (e.detail != null && typeof e.detail.x == 'number' && isFinite(e.detail.x)) return e.detail.x
	if (e.touches != null && e.touches.length > 0 && typeof e.touches[0].clientX == 'number') return e.touches[0].clientX
	if (e.changedTouches != null && e.changedTouches.length > 0 && typeof e.changedTouches[0].clientX == 'number') {
		return e.changedTouches[0].clientX
	}
	return NaN
}
