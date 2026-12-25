/**
 * vp-swipe-action / vp-swipe-action-group 滑动单元格类型与上下文约定
 */

/** 滑动单元格组向下提供的通道名 */
export const VAPOR_SWIPE_ACTION_GROUP_KEY = 'vaporSwipeActionGroup'

/** 操作按钮语义色 */
export type SwipeActionType = 'primary' | 'success' | 'warning' | 'danger' | 'info'

/** 打开方向 */
export type SwipeActionSide = 'left' | 'right'

/** 当前展开状态 */
export type SwipeActionStatus = 'close' | 'left' | 'right'

/** 触发关闭的位置来源 */
export type SwipeActionClosePosition = 'left' | 'right' | 'cell' | 'outside'

/** 数据驱动操作按钮配置 */
export type SwipeActionOption = {
	/** 唯一标识，缺省回退索引 */
	key? : string | number
	/** 按钮文案 */
	text : string
	/** 语义色类型 */
	type? : SwipeActionType
	/** 自定义文字/图标颜色 */
	color? : string
	/** 自定义背景色（支持纯色或三参数渐变） */
	bgColor? : string
	/** 图标名（取自 vp-icon） */
	icon? : string
	/** 图标尺寸 */
	iconSize? : number | string
	/** 单个按钮固定宽度（默认 72px） */
	width? : number | string
	/** 是否禁用 */
	disabled? : boolean
	/** 是否加载中 */
	loading? : boolean
	/** 按钮自定义样式类 */
	customClass? : string
}

/** 展开事件载荷 */
export type SwipeActionOpenEvent = {
	position : SwipeActionSide
	name : string | number
}

/** 收起事件载荷 */
export type SwipeActionCloseEvent = {
	position : SwipeActionClosePosition
	name : string | number
}

/** 点击操作按钮事件载荷 */
export type SwipeActionClickEvent = {
	position : SwipeActionSide
	index : number
	action : SwipeActionOption
	name : string | number
}

/** beforeClose 回调参数 */
export type SwipeActionBeforeClosePayload = {
	position : SwipeActionClosePosition
	name : string | number
	index? : number
	action? : SwipeActionOption
}

/** 关闭前拦截钩子，返回 false 或 Promise<false> 阻止关闭 */
export type SwipeActionBeforeClose = (
	payload : SwipeActionBeforeClosePayload
) => boolean | void | Promise<boolean | void>

/** vp-swipe-action 实例暴露方法 */
export type SwipeActionInstance = {
	open : (position : SwipeActionSide) => void
	close : () => void
	getStatus : () => SwipeActionStatus
	measure : () => Promise<{ leftWidth : number; rightWidth : number }>
}

/** vp-swipe-action-group 实例暴露方法 */
export type SwipeActionGroupInstance = {
	closeAll : () => void
}

/** 组内注册项句柄 */
export type SwipeActionGroupEntry = {
	close : () => void
}

/** 组上下文 */
export type SwipeActionGroupContext = {
	register : (uid : number, entry : SwipeActionGroupEntry) => void
	unregister : (uid : number) => void
	notifyWillOpen : (uid : number) => void
	isDisabled : () => boolean
}
