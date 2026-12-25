import type { InjectionKey } from 'vue'

/** 宫格内容排列方向 */
export type GridDirection = 'vertical' | 'horizontal'

/** 宫格路由跳转方式 */
export type GridLinkType = 'navigateTo' | 'redirectTo' | 'switchTab' | 'reLaunch'

/** 单个宫格项的布局位置信息 */
export type GridItemPosition = {
	index : number
	total : number
	columnNum : number
	colIndex : number
	rowIndex : number
	totalRows : number
	isLastCol : boolean
	isLastRow : boolean
	isLastItem : boolean
}

/** 宫格项点击事件载荷 */
export type GridItemClickPayload = {
	index : number
	text : string
	url : string
}

/** vp-grid 向子项 vp-grid-item 注入的上下文 */
export type GridContext = {
	createUid : () => number
	registerItem : (uid : number) => void
	unregisterItem : (uid : number) => void
	getItemPosition : (uid : number) => GridItemPosition
	getColumnNum : () => number
	getIconSize : () => number | string
	getGutterPx : () => number
	getBorder : () => boolean
	getCenter : () => boolean
	getSquare : () => boolean
	getSquareHeightPx : () => number
	getClickable : () => boolean
	getDirection : () => GridDirection
	getReverse : () => boolean
	getBgColor : () => string
	getRadius : () => string
}

export const VAPOR_GRID_KEY : InjectionKey<GridContext> = Symbol('vapor-grid')
