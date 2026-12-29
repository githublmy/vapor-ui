/**
 * vp-watermark 水印组件类型定义
 */

/** 水印文字对齐方式 */
export type WatermarkTextAlign = 'left' | 'center' | 'right'

/** 水印字体风格 */
export type WatermarkFontStyle = 'normal' | 'italic'

/** 水印字重 */
export type WatermarkFontWeight = 'normal' | 'medium' | 'bold' | number

/** 当前生效的渲染引擎模式 */
export type WatermarkRenderMode = 'canvas-bg' | 'dom-grid'

/** 防篡改触发原因 */
export type WatermarkTamperReason = 'removed' | 'attribute'

/** 水印异常错误码 */
export type WatermarkErrorCode = 'IMAGE_LOAD_FAILED' | 'CANVAS_FALLBACK'

/** 单瓦片周期与步长几何参数 */
export type WatermarkTileMetrics = {
	/** 单个水印内容区宽度（px） */
	width : number
	/** 单个水印内容区高度（px） */
	height : number
	/** 水平间距（px） */
	gapX : number
	/** 垂直间距（px） */
	gapY : number
	/** 水平步长 width + gapX（px） */
	stepX : number
	/** 垂直步长 height + gapY（px） */
	stepY : number
	/** Canvas 平铺周期宽度（px） */
	periodW : number
	/** Canvas 平铺周期高度（px） */
	periodH : number
	/** 旋转角度（deg） */
	rotate : number
	/** 是否交错砖墙排列 */
	stagger : boolean
	/** 起始 X 偏移（px） */
	offsetX : number
	/** 起始 Y 偏移（px） */
	offsetY : number
}

/** 轻量 DOM 网格单个水印瓦片描述 */
export type WatermarkDomTile = {
	key : string
	cx : number
	cy : number
	left : number
	top : number
	boxW : number
	boxH : number
	style : string
}

/** ready 事件载荷 */
export type WatermarkReadyPayload = {
	mode : WatermarkRenderMode
	tileWidth : number
	tileHeight : number
	stepX : number
	stepY : number
}

/** tamper 防篡改事件载荷 */
export type WatermarkTamperPayload = {
	reason : WatermarkTamperReason
}

/** error 事件载荷 */
export type WatermarkErrorPayload = {
	code : WatermarkErrorCode
	message : string
}

/** 组件实例对外暴露的方法 */
export type WatermarkInstance = {
	/** 手动重新测量容器尺寸并刷新水印 */
	refresh : () => void
	/** 获取当前生成的平铺瓦片 PNG DataURL（Canvas 模式有效，DOM 网格模式返回空串） */
	getDataURL : () => string
}
