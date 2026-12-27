/**
 * vp-index-bar / vp-index-anchor 索引栏类型定义
 */

import type { InjectionKey, Ref } from 'vue'
import type { ElementRect } from '../../utils/rect'

export type IndexBarKey = string | number

export type IndexBarTipPosition = 'center' | 'side'

export type IndexBarScrollEvent = {
	scrollTop : number
	activeIndex : IndexBarKey
}

export type IndexBarScrollToEvent = {
	index : IndexBarKey
	top : number
}

export type IndexBarAnchorRecord = {
	uid : string
	index : IndexBarKey
	title : string
	/** 相对文档或滚动容器顶部的偏移量（px） */
	offsetTop : number
	/** 锚点标题栏高度（px） */
	height : number
	/** 在锚点自身组件作用域内测量边界矩形 */
	measureRect : () => Promise<ElementRect | null>
}

export type IndexBarMeasuredAnchor = {
	index : IndexBarKey
	title : string
	offsetTop : number
	height : number
}

export type IndexBarContext = {
	activeIndex : Ref<IndexBarKey>
	highlightColor : Ref<string>
	registerAnchor : (record : IndexBarAnchorRecord) => void
	updateAnchor : (uid : string, index : IndexBarKey, title : string) => void
	unregisterAnchor : (uid : string) => void
}

export const VAPOR_INDEX_BAR_KEY : InjectionKey<IndexBarContext> = Symbol('vapor-index-bar')

export type IndexBarInstance = {
	/** 滚动跳转至指定索引锚点 */
	scrollTo : (index : IndexBarKey) => void
	/** 重新测量容器与全部锚点位置（异步数据变更或布局高度变化后可手动调用） */
	refresh : () => Promise<void>
	/** 获取当前激活的索引值 */
	getActiveIndex : () => IndexBarKey
}
