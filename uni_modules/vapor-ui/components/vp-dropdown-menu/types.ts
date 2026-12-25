/**
 * vp-dropdown-menu / vp-dropdown-item 下拉筛选菜单类型定义
 */

export type DropdownDirection = 'down' | 'up'

export type DropdownValue = string | number

export type DropdownOption = {
	/** 选项展示文本（与 text 二选一，优先取 label） */
	label? : string
	/** 选项展示文本别名（兼容 Vant / 常见业务字段） */
	text? : string
	/** 选项唯一业务值（严格区分 0 与 '0'） */
	value : DropdownValue
	/** 可选副说明文案（展示在主文案下方或右侧） */
	desc? : string
	/** 可选前置 vp-icon 图标名 */
	icon? : string
	/** 是否禁用该选项 */
	disabled? : boolean
}

export type DropdownNormalizedOption = {
	label : string
	value : DropdownValue
	desc : string
	icon : string
	disabled : boolean
	raw : DropdownOption
}

export type DropdownRect = {
	left : number
	top : number
	right : number
	bottom : number
	width : number
	height : number
}

export type DropdownViewport = {
	width : number
	height : number
	safeTop : number
	safeBottom : number
}

export type DropdownLayerGeometry = {
	direction : DropdownDirection
	stageTop : number | null
	stageBottom : number | null
	guardTop : number | null
	guardBottom : number | null
	guardHeight : number | null
	maxPanelHeight : number
	zIndex : number
}

export type DropdownBeforeToggle = (nextOpen : boolean) => boolean | void | Promise<boolean | void>

export type DropdownItemRegistration = {
	uid : number
	title : string
	displayTitle : string
	disabled : boolean
	titleClass : string
	active : boolean
	toggle : (show? : boolean) => Promise<void>
	closeImmediate : () => void
}

export type DropdownMenuContext = {
	createUid : () => number
	registerItem : (payload : DropdownItemRegistration) => void
	unregisterItem : (uid : number) => void
	isItemActive : (uid : number) => boolean
	requestToggle : (uid : number, forceOpen? : boolean) => Promise<void>
	closeAll : (immediate? : boolean) => void
	getGeometry : () => DropdownLayerGeometry | null
	getDirection : () => DropdownDirection
	getActiveColor : () => string
	getOverlay : () => boolean
	getCloseOnClickOverlay : () => boolean
	getDuration : () => number
	getRound : () => boolean
	getMaxHeight : () => number
}

export const VAPOR_DROPDOWN_MENU_KEY = Symbol('vapor-dropdown-menu')

export type DropdownMenuInstance = {
	/** 关闭当前已展开的下拉项 */
	close : () => void
}

export type DropdownItemInstance = {
	/** 切换或指定当前下拉项的展开/收起状态 */
	toggle : (show? : boolean) => Promise<void>
	/** 关闭当前下拉项 */
	close : () => void
}
