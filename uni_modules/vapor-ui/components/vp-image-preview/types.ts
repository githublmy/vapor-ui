/**
 * vp-image-preview 图片预览类型定义
 */

export type ImagePreviewItemRecord = {
	/** 唯一键 */
	key? : string | number
	id? : string | number
	/** 图片地址（兼容 url / src / image） */
	url? : string
	src? : string
	image? : string
	/** 缩略图地址（可选元数据透传） */
	thumb? : string
	/** 图片标题（底部柔和展示） */
	title? : string
	/** 图片详细说明（底部柔和展示） */
	description? : string
	/** 替代描述文案 */
	alt? : string
	[prop : string] : any
}

export type ImagePreviewItemInput = string | ImagePreviewItemRecord

export type NormalizedImagePreviewItem = {
	key : string
	url : string
	thumb : string
	title : string
	description : string
	alt : string
	index : number
	raw : ImagePreviewItemInput
}

export type ImagePreviewChangePayload = {
	index : number
	item : NormalizedImagePreviewItem | null
}

export type ImagePreviewScalePayload = {
	index : number
	scale : number
}

export type ImagePreviewRotatePayload = {
	index : number
	rotate : number
}

export type ImagePreviewClosePayload = {
	index : number
	item : NormalizedImagePreviewItem | null
	source : 'button' | 'image' | 'swipe' | 'esc' | 'programmatic' | 'mask'
}

export type ImagePreviewActionPayload = {
	index : number
	item : NormalizedImagePreviewItem
}

export type ImagePreviewSlotScope = {
	index : number
	total : number
	item : NormalizedImagePreviewItem | null
	scale : number
	rotate : number
}

export type ImagePreviewOptions = {
	/** 图片数组（字符串 URL 或对象） */
	images : ImagePreviewItemInput[]
	/** 起始预览索引，默认 0 */
	startPosition? : number
	/** 是否循环切换，默认 true */
	loop? : boolean
	/** 最小缩放倍率，默认 1 */
	minZoom? : number
	/** 最大缩放倍率，默认 3 */
	maxZoom? : number
	/** 双击放大倍率，默认 2 */
	doubleTapScale? : number
	/** 是否支持双击缩放，默认 true */
	doubleTapZoom? : boolean
	/** 是否支持下滑关闭，默认 true */
	swipeToClose? : boolean
	/** 点击图片是否关闭（false 时点击切换顶/底操作栏沉浸显隐），默认 true */
	closeOnClickImage? : boolean
	/** 是否显示顶部页码（如 1 / 5），默认 true */
	showIndex? : boolean
	/** 是否显示底部圆点指示器，默认 false */
	showIndicators? : boolean
	/** 是否显示右上角关闭按钮，默认 true */
	closeable? : boolean
	/** 是否显示底部缩放/旋转工具栏，默认 true */
	showToolbar? : boolean
	/** 工具栏是否允许旋转，默认 true */
	rotatable? : boolean
	/** 工具栏是否显示保存/下载按钮，默认 false */
	downloadable? : boolean
	/** 点击下载按钮时是否执行内置保存逻辑，默认 true */
	autoDownload? : boolean
	/** 是否显示左右悬浮切换箭头，默认 false */
	showArrows? : boolean
	/** 背景色，默认 #000000 */
	background? : string
	/** 弹层层级，默认 9550 */
	zIndex? : number
	/** 开关过渡动画时长（ms），默认 220 */
	duration? : number
	/** 切换图片回调 */
	onChange? : (payload : ImagePreviewChangePayload) => void
	/** 缩放回调 */
	onScale? : (payload : ImagePreviewScalePayload) => void
	/** 旋转回调 */
	onRotate? : (payload : ImagePreviewRotatePayload) => void
	/** 关闭回调 */
	onClose? : (payload : ImagePreviewClosePayload) => void
	/** 长按回调 */
	onLongpress? : (payload : ImagePreviewActionPayload) => void
	/** 点击下载回调 */
	onDownload? : (payload : ImagePreviewActionPayload) => void
}

export type NormalizedImagePreviewOptions = {
	images : ImagePreviewItemInput[]
	startPosition : number
	loop : boolean
	minZoom : number
	maxZoom : number
	doubleTapScale : number
	doubleTapZoom : boolean
	swipeToClose : boolean
	closeOnClickImage : boolean
	showIndex : boolean
	showIndicators : boolean
	closeable : boolean
	showToolbar : boolean
	rotatable : boolean
	downloadable : boolean
	autoDownload : boolean
	showArrows : boolean
	background : string
	zIndex : number
	duration : number
	onChange : ((payload : ImagePreviewChangePayload) => void) | null
	onScale : ((payload : ImagePreviewScalePayload) => void) | null
	onRotate : ((payload : ImagePreviewRotatePayload) => void) | null
	onClose : ((payload : ImagePreviewClosePayload) => void) | null
	onLongpress : ((payload : ImagePreviewActionPayload) => void) | null
	onDownload : ((payload : ImagePreviewActionPayload) => void) | null
}

export type ImagePreviewController = {
	close : () => void
}

export type ImagePreviewInstance = {
	/** 打开预览（声明式模式下可选指定索引） */
	open : (index? : number) => void
	/** 关闭预览 */
	close : () => void
	/** 切换至上一张 */
	prev : () => void
	/** 切换至下一张 */
	next : () => void
	/** 跳转至指定索引 */
	swipeTo : (index : number) => void
	/** 放大一档 */
	zoomIn : () => void
	/** 缩小一档 */
	zoomOut : () => void
	/** 直接设置缩放倍率 */
	setScale : (scale : number) => void
	/** 向左旋转 90° */
	rotateLeft : () => void
	/** 向右旋转 90° */
	rotateRight : () => void
	/** 重置缩放、平移与旋转 */
	resetTransform : () => void
	/** 获取当前预览索引 */
	getCurrent : () => number
}
