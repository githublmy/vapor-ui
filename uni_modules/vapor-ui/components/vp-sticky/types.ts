/**
 * vp-sticky 粘性吸顶组件类型定义
 */

export type StickyPosition = 'top' | 'bottom'

export type StickyScrollEvent = {
	/** 当前滚动距离（px） */
	scrollTop : number
	/** 当前是否处于吸顶/吸底状态 */
	isFixed : boolean
}

export type StickyGeometryResult = {
	/** 是否处于固定吸顶/吸底状态 */
	fixed : boolean
	/** 到达限位容器边缘时的推出偏移量（px，top 吸顶为负值，bottom 吸底为正值） */
	translateY : number
}

export type StickyInstance = {
	/** 重新测量吸顶节点与限位容器的位置和尺寸 */
	refresh : () => Promise<void>
	/** 获取当前是否处于吸顶/吸底状态 */
	isFixed : () => boolean
}
