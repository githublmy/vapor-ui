/**
 * vp-popover 气泡弹出框 / 文字提示类型定义
 */

export type PopoverSide = 'top' | 'bottom' | 'left' | 'right'

export type PopoverAlign = 'start' | 'center' | 'end'

export type PopoverPlacement =
	| 'top'
	| 'top-start'
	| 'top-end'
	| 'bottom'
	| 'bottom-start'
	| 'bottom-end'
	| 'left'
	| 'left-start'
	| 'left-end'
	| 'right'
	| 'right-start'
	| 'right-end'

export type PopoverTheme = 'light' | 'dark'

export type PopoverTrigger = 'click' | 'manual'

export type PopoverAction = {
	/** 菜单项显示文字 */
	text : string
	/** 可选业务值（未传时可按索引或 text 识别） */
	value? : string | number
	/** 前置 vp-icon 图标名 */
	icon? : string
	/** 自定义文字与图标颜色 */
	color? : string
	/** 是否禁用该操作项 */
	disabled? : boolean
	/** 右侧徽标文本或数字 */
	badge? : number | string
	/** 是否显示小红点（存在 badge 时优先展示 badge） */
	dot? : boolean
	/** 是否在上方显示分隔线 */
	divided? : boolean
}

export type PopoverNormalizedAction = {
	text : string
	value : string | number
	icon : string
	color : string
	disabled : boolean
	badgeText : string
	showDot : boolean
	divided : boolean
	raw : PopoverAction
}

export type PopoverRect = {
	left : number
	top : number
	width : number
	height : number
}

export type PopoverSize = {
	width : number
	height : number
}

export type PopoverViewport = {
	width : number
	height : number
	safeTop : number
	safeBottom : number
}

export type PopoverGeometry = {
	placement : PopoverPlacement
	side : PopoverSide
	left : number
	top : number
	arrowLeft : number | null
	arrowTop : number | null
	origin : string
	maskZIndex : number
	zIndex : number
}

export type PopoverInstance = {
	open : () => void
	close : () => void
	toggle : () => void
	updatePosition : () => Promise<void>
}
