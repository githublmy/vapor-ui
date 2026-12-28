import type { InjectionKey } from 'vue'

/** 侧边导航单项标识类型 */
export type SidebarValue = number | string

/** 数据驱动模式下的菜单项配置 */
export type SidebarItemOption = {
	/** 分类标题 */
	title : string
	/** 唯一标识值，不传时回退为项索引 */
	name? : SidebarValue
	/** 可选前置图标名（来自 vp-icon） */
	icon? : string
	/** 右上角数字/短文本徽标 */
	badge? : string | number
	/** 数字徽标上限，默认 99 */
	badgeMax? : number
	/** 是否显示小红点（与 badge 共存时优先显示 badge） */
	dot? : boolean
	/** 是否禁用 */
	disabled? : boolean
	/** 业务扩展字段 */
	[key : string] : any
}

/** 切换回调与事件载荷 */
export type SidebarChangePayload = {
	value : SidebarValue
	index : number
	title : string
	item? : SidebarItemOption
}

/** 切换前拦截钩子，返回 false 或 Promise<false> 可阻止切换 */
export type SidebarBeforeChange = (
	value : SidebarValue,
	payload : SidebarChangePayload
) => boolean | Promise<boolean>

/** 注册到父容器的子项元数据 */
export type SidebarItemRecord = {
	uid : number
	name : SidebarValue | null
	title : string
	disabled : boolean
	order? : number
	option? : SidebarItemOption
}

/** vp-sidebar 提供给 vp-sidebar-item 的上下文 */
export type SidebarContext = {
	createUid() : number
	registerItem(record : SidebarItemRecord) : void
	unregisterItem(uid : number) : void
	getItemIndex(uid : number) : number
	getItemValue(uid : number) : SidebarValue
	getActiveIndex() : number
	getActiveColor() : string
	getShowLine() : boolean
	getLineWidth() : string
	getLineHeight() : string
	getRoundedCorner() : boolean
	selectByUid(uid : number) : void
}

export const VAPOR_SIDEBAR_KEY : InjectionKey<SidebarContext> = Symbol('vp-sidebar')
