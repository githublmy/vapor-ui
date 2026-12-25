/**
 * vp-avatar-group 头像组组件类型定义与上下文契约
 */

import type { InjectionKey } from 'vue'
import type { AvatarShape, AvatarSize, AvatarType } from '../vp-avatar/types'

/** 叠放层叠方向：right-up 后者压在前者之上；left-up 前者压在后者之上 */
export type AvatarGroupCascade = 'right-up' | 'left-up'

/** 数据驱动模式下的单个头像配置 */
export type AvatarGroupItem = {
	src? : string
	text? : string
	initials? : boolean
	icon? : string
	iconSize? : number | string
	type? : AvatarType
	plain? : boolean
	randomBgColor? : boolean
	bgColor? : string
	color? : string
	alt? : string
	bordered? : boolean
	borderColor? : string
}

/** 点击溢出 +N 计数块事件载荷 */
export type AvatarGroupMoreEvent = {
	/** 折叠隐藏的头像数量 */
	count : number
	/** 头像总数量 */
	total : number
}

/** 子头像在组内的布局信息 */
export type AvatarGroupChildLayout = {
	/** 在组内的序号（未登记返回 -1） */
	index : number
	/** 是否因超出 maxCount 被隐藏 */
	hidden : boolean
	/** 相邻项左侧间距（首项为空串） */
	marginLeft : string
	/** 叠放层级 z-index */
	zIndex : number
}

/** vp-avatar-group 通过 provide 下发给子 vp-avatar 的上下文 */
export type AvatarGroupContext = {
	/** 是否处于数据驱动 items 模式（该模式下布局由外层 wrapper 控制，子头像不重复注册） */
	isItemsMode() : boolean
	/** 分配唯一子项 uid */
	createUid() : number
	/** 登记子头像 */
	register(uid : number) : void
	/** 注销子头像 */
	unregister(uid : number) : void
	/** 查询子头像在组内的位置、可见性与叠放样式参数 */
	getChildLayout(uid : number) : AvatarGroupChildLayout
	/** 获取组级默认尺寸 */
	getSize() : AvatarSize
	/** 获取组级默认形状 */
	getShape() : AvatarShape
	/** 获取组级默认自定义圆角 */
	getRadius() : number | string
	/** 获取组级默认是否开启外框描边 */
	isBordered() : boolean
	/** 获取组级自定义描边色 */
	getBorderColor() : string
}

export const VAPOR_AVATAR_GROUP_KEY : InjectionKey<AvatarGroupContext> = Symbol('vapor-avatar-group')
