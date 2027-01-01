/**
 * vp-waterfall 瀑布流组件类型定义
 * 供组件内部、业务逻辑及外部 ref / 事件标注复用
 */

import type { LoadMoreStatus } from '../vp-load-more/types'

/** 瀑布流排布策略：auto 智能最短列 / measure 始终实测列高 / order 顺序轮询 */
export type WaterfallMode = 'auto' | 'measure' | 'order'

/** 默认卡片图片裁剪模式（留空表示自动：有计算高度时用 aspectFill，否则用 widthFix） */
export type WaterfallImageMode = '' | 'aspectFill' | 'widthFix' | 'aspectFit' | 'scaleToFill'

/** 底部集成加载状态条状态（留空不渲染） */
export type WaterfallLoadStatus = '' | LoadMoreStatus

/** 列表项唯一 key 提取器：支持字段名（含点路径）或自定义函数 */
export type WaterfallItemKey = string | ((item : any, index : number) => string | number)

/** 自定义高度估算函数（返回卡片预估高度 px；返回 null / undefined / <= 0 时回退实测列高） */
export type WaterfallEstimateHeight = (
	item : any,
	index : number,
	columnWidth : number
) => number | null | undefined

/** 外容器内边距输入：单值表示四边统一，二元组表示 [上下, 左右] */
export type WaterfallPaddingInput = number | string | [number | string, number | string]

/** 归一化后的四边内边距（px） */
export type WaterfallPadding = {
	top : number
	right : number
	bottom : number
	left : number
}

/** 瀑布流内部渲染条目 */
export type WaterfallEntry = {
	/** 唯一渲染键（已自动去重） */
	key : string
	/** 原始数据对象引用 */
	item : any
	/** 在原 list 中的下标（0-based） */
	index : number
	/** 所在列下标（0-based） */
	column : number
	/** 在所属列内的顺序下标（0-based） */
	columnIndex : number
	/** 根据列宽与尺寸元数据推算的媒体高度（px，未知时为 0） */
	imageHeight : number
	/** 排布时采用的估算/记录高度（px，用于增量删除扣除） */
	estimatedHeight : number
}

/** 单次列表差异判定结果 */
export type WaterfallListDiff =
	| { kind : 'empty' }
	| { kind : 'noop' }
	| { kind : 'append'; startIndex : number }
	| { kind : 'remove'; removedKeys : Set<string> }
	| { kind : 'reset' }

/** 高度估算选项 */
export type WaterfallEstimateOptions = {
	mode : WaterfallMode
	widthKey : string
	heightKey : string
	aspectRatioKey : string
	extraHeight : number
	minImageHeight : number
	maxImageHeight : number
	estimateHeight? : WaterfallEstimateHeight
}

/** 高度估算结果 */
export type WaterfallEstimateResult = {
	height : number
	hasHint : boolean
}

/** 瀑布流骨架占位项 */
export type WaterfallSkeletonItem = {
	id : string
	mediaHeight : number
	showSecondLine : boolean
}

/** 卡片点击事件载荷 */
export type WaterfallItemClickPayload = {
	item : any
	index : number
	column : number
	columnIndex : number
	key : string
}

/** 排布完成事件载荷 */
export type WaterfallLayoutPayload = {
	columnCount : number
	columnWidth : number
	columnHeights : number[]
	totalCount : number
}

/** 几何测量结果 */
export type WaterfallMeasureResult = {
	containerWidth : number
	columnWidth : number
	columnHeights : number[]
}

/** vp-waterfall 组件实例方法类型 */
export type WaterfallInstance = {
	relayout : () => Promise<void>
	clear : () => void
	remove : (key : string | number) => boolean
	measure : () => Promise<WaterfallMeasureResult>
	getColumns : () => WaterfallEntry[][]
	getColumnHeights : () => number[]
}
