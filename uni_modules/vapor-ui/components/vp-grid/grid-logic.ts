/**
 * vp-grid 宫格纯逻辑计算模块
 *
 * 与 UI 运行时解耦，便于单元测试全量校验列数收敛、等宽间距分配、
 * 零重叠边线判定及正方形格高计算。
 */

import { clampInt, parseLengthToPx, resolveEnum, roundPx } from '../../utils/style'
import type { GridDirection, GridItemPosition, GridLinkType } from './types'

export const DEFAULT_GRID_COLUMNS = 4
export const MIN_GRID_COLUMNS = 1
export const MAX_GRID_COLUMNS = 8

const VALID_DIRECTIONS : readonly GridDirection[] = ['vertical', 'horizontal']
const VALID_LINK_TYPES : readonly GridLinkType[] = ['navigateTo', 'redirectTo', 'switchTab', 'reLaunch']

/** 归一化列数（收敛至 [1, 8]，非法值回退 4） */
export function resolveGridColumns(raw : number | null | undefined) : number {
	return clampInt(raw, MIN_GRID_COLUMNS, MAX_GRID_COLUMNS, DEFAULT_GRID_COLUMNS, 'floor')
}

/** 归一化排列方向 */
export function resolveGridDirection(raw : any) : GridDirection {
	return resolveEnum(raw, VALID_DIRECTIONS, 'vertical')
}

/** 归一化路由跳转方式 */
export function resolveGridLinkType(raw : any) : GridLinkType {
	return resolveEnum(raw, VALID_LINK_TYPES, 'navigateTo')
}

/** 解析宫格间距（px，负数或非法值回退 0） */
export function resolveGridGutterPx(raw : number | string | null | undefined, screenWidth : number = 375) : number {
	const px = parseLengthToPx(raw, screenWidth, false, true)
	return px != null && px > 0 ? px : 0
}

/** 计算单个宫格项在网格中的逻辑位置 */
export function computeGridItemPosition(index : number, total : number, columnNum : number) : GridItemPosition {
	const cols = resolveGridColumns(columnNum)
	const safeTotal = typeof total == 'number' && isFinite(total) && total > 0 ? Math.floor(total) : 1
	const safeIndex = typeof index == 'number' && isFinite(index) && index >= 0 ? Math.floor(index) : 0
	const colIndex = safeIndex % cols
	const rowIndex = Math.floor(safeIndex / cols)
	const totalRows = Math.max(1, Math.ceil(safeTotal / cols))
	return {
		index: safeIndex,
		total: safeTotal,
		columnNum: cols,
		colIndex,
		rowIndex,
		totalRows,
		isLastCol: colIndex == cols - 1,
		isLastRow: rowIndex == totalRows - 1,
		isLastItem: safeIndex == safeTotal - 1
	}
}

/**
 * 计算单项百分比宽度与精准左右/上内边距：
 * 利用 padLeft = col * gutter / N、padRight = (N - 1 - col) * gutter / N，
 * 保证每格内容宽度严格一致、相邻间隔恰好为 gutter、首末列紧贴边缘且无需负 margin / calc()。
 */
export function computeGridItemBoxStyle(pos : GridItemPosition, gutterPx : number) : string {
	const cols = pos.columnNum
	const widthPct = roundPx(100 / cols)
	const parts : string[] = [`width:${widthPct}%;`]

	if (gutterPx > 0 && cols > 1) {
		const padLeft = roundPx((pos.colIndex * gutterPx) / cols)
		const padRight = roundPx(((cols - 1 - pos.colIndex) * gutterPx) / cols)
		if (padLeft > 0) {
			parts.push(`padding-left:${padLeft}px;`)
		}
		if (padRight > 0) {
			parts.push(`padding-right:${padRight}px;`)
		}
	}
	if (gutterPx > 0 && pos.rowIndex > 0) {
		parts.push(`padding-top:${roundPx(gutterPx)}px;`)
	}
	return parts.join('')
}

/**
 * 无 gutter 网格模式下判定是否需要绘制右边线与底边线，
 * 确保任意行列数（含末行不满场景）均无双倍重叠线。
 */
export function computeGridCellBorderFlags(
	pos : GridItemPosition,
	border : boolean,
	gutterPx : number
) : { showRight : boolean; showBottom : boolean } {
	if (!border || gutterPx > 0) {
		return { showRight: false, showBottom: false }
	}
	const showRight = !pos.isLastCol
	const showBottom = !pos.isLastRow
	return { showRight, showBottom }
}

/** 计算正方形模式下单格卡片的目标高度（px） */
export function computeGridSquareHeightPx(
	containerWidth : number,
	columnNum : number,
	gutterPx : number
) : number {
	if (typeof containerWidth != 'number' || !isFinite(containerWidth) || containerWidth <= 0) {
		return 0
	}
	const cols = resolveGridColumns(columnNum)
	const safeGutter = gutterPx > 0 ? gutterPx : 0
	const cellWidth = (containerWidth - safeGutter * (cols - 1)) / cols
	return cellWidth > 0 ? roundPx(cellWidth) : 0
}
