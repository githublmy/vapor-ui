/**
 * vp-swiper 轮播图类型定义
 */

export type SwiperImageMode =
	| 'scaleToFill'
	| 'aspectFit'
	| 'aspectFill'
	| 'widthFix'
	| 'heightFix'
	| 'top'
	| 'bottom'
	| 'center'
	| 'left'
	| 'right'
	| 'top left'
	| 'top right'
	| 'bottom left'
	| 'bottom right'

export type SwiperRadius = 'none' | 'small' | 'medium' | 'large' | number | string

export type SwiperIndicatorType = 'dot' | 'pill' | 'line' | 'number'

export type SwiperIndicatorPosition =
	| 'bottom'
	| 'bottom-left'
	| 'bottom-right'
	| 'top'
	| 'top-left'
	| 'top-right'
	| 'left'
	| 'right'
	| 'outside'

export type SwiperEasingFunction =
	| 'default'
	| 'linear'
	| 'easeInCubic'
	| 'easeOutCubic'
	| 'easeInOutCubic'

export type SwiperItemRecord = {
	/** 唯一键（用于 v-for 稳定性） */
	key? : string | number
	id? : string | number
	/** 图片地址（兼容 url / image / src 三种常见字段） */
	url? : string
	image? : string
	src? : string
	/** 底部说明标题（配合 showTitle 展示） */
	title? : string
	/** 替代描述文案 */
	alt? : string
	/** 右上角轻量标签 */
	badge? : string
	/** 滑块独立背景色（无图纯色卡片或加载前底色） */
	background? : string
	[prop : string] : any
}

export type SwiperItemInput = string | SwiperItemRecord

export type NormalizedSwiperItem = {
	key : string
	url : string
	title : string
	alt : string
	badge : string
	background : string
	index : number
	raw : SwiperItemInput
}

export type SwiperChangePayload = {
	current : number
	source : string
	item : NormalizedSwiperItem | null
}

export type SwiperTransitionPayload = {
	dx : number
	dy : number
}

export type SwiperClickPayload = {
	index : number
	item : NormalizedSwiperItem
}

export type SwiperInstance = {
	/** 切换到上一张（受 circular 控制是否循环） */
	prev : () => void
	/** 切换到下一张（受 circular 控制是否循环） */
	next : () => void
	/** 跳转到指定索引 */
	goto : (index : number) => void
	/** 读取当前激活索引 */
	getCurrent : () => number
}
