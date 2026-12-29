/**
 * vp-image-cropper 图片裁剪组件类型定义
 */

/** 裁剪框形状：矩形 / 正圆 */
export type CropperShape = 'rect' | 'circle'

/** 导出图片格式 */
export type CropperExportType = 'png' | 'jpeg'

/** 三分九宫格参考线显示时机 */
export type CropperGridMode = 'always' | 'dragging' | 'none'

/** 裁剪框 8 向调节手柄标识 */
export type CropperResizeHandle = 'tl' | 'tr' | 'bl' | 'br' | 't' | 'b' | 'l' | 'r'

/** 内置快捷比例预设键 */
export type CropperAspectPresetKey =
	| 'free'
	| '1:1'
	| '4:3'
	| '3:4'
	| '16:9'
	| '9:16'
	| '3:2'
	| '2:3'
	| 'circle'

/** 单个比例预设配置项 */
export type CropperAspectPreset = {
	/** 唯一标识键 */
	key? : string
	/** 按钮展示文案 */
	label : string
	/** 宽高比 width / height；<= 0 表示自由比例 */
	ratio : number
	/** 切换此预设时联动的裁剪框形状 */
	shape? : CropperShape
}

/** 归一化后的比例预设项 */
export type NormalizedCropperAspectPreset = {
	key : string
	label : string
	ratio : number
	shape : CropperShape
}

/** 比例预设输入联合类型 */
export type CropperAspectPresetInput = CropperAspectPresetKey | CropperAspectPreset

/** 舞台坐标系中的矩形 */
export type CropperRect = {
	x : number
	y : number
	width : number
	height : number
}

/** 图片与裁剪框初始化完成回调载荷 */
export type CropperReadyPayload = {
	/** 原图固有宽度（px） */
	naturalWidth : number
	/** 原图固有高度（px） */
	naturalHeight : number
	/** 舞台宽度（px） */
	stageWidth : number
	/** 舞台高度（px） */
	stageHeight : number
	/** 初始裁剪框矩形（舞台坐标） */
	cropRect : CropperRect
}

/** 变换与预计导出尺寸变更回调载荷 */
export type CropperChangePayload = {
	/** 当前缩放倍率（相对初始适配基准） */
	scale : number
	/** 当前总顺时针旋转角度（deg） */
	rotate : number
	/** 90° 基础旋转角度（deg） */
	baseRotate : number
	/** -45° ~ +45° 精细微调角度（deg） */
	fineRotate : number
	/** 是否水平镜像翻转 */
	flipX : boolean
	/** 是否垂直镜像翻转 */
	flipY : boolean
	/** 当前裁剪框形状 */
	shape : CropperShape
	/** 当前裁剪框位置与尺寸（舞台坐标） */
	cropRect : CropperRect
	/** 当前预计输出图片宽度（px） */
	outputWidth : number
	/** 当前预计输出图片高度（px） */
	outputHeight : number
}

/** 命令式 crop() 可选覆盖导出参数 */
export type CropperExportOptions = {
	/** 覆盖导出格式：png / jpeg */
	type? : CropperExportType
	/** 覆盖压缩质量（0.1 ~ 1） */
	quality? : number
	/** 覆盖输出宽度（px） */
	outputWidth? : number
	/** 覆盖输出高度（px） */
	outputHeight? : number
	/** 覆盖导出最大边长限制（px） */
	maxOutputSize? : number
	/** 覆盖导出背景色 */
	backgroundColor? : string
	/** 覆盖圆形裁剪框是否按圆形透明蒙版导出（仅 png 生效） */
	roundOutput? : boolean
}

/** 裁剪完成导出结果 */
export type CropperResult = {
	/** 跨端可用图片路径（Web 为 Base64 DataURL，App / 小程序为沙盒临时文件路径） */
	tempFilePath : string
	/** Base64 DataURL（便于直接预览或上传） */
	dataUrl : string
	/** 导出图片实际宽度（px） */
	width : number
	/** 导出图片实际高度（px） */
	height : number
	/** 实际导出格式 */
	type : CropperExportType
	/** 导出时的缩放倍率 */
	scale : number
	/** 导出时的总旋转角度（deg） */
	rotate : number
	/** 导出时是否水平翻转 */
	flipX : boolean
	/** 导出时是否垂直翻转 */
	flipY : boolean
	/** 导出时的裁剪框矩形（舞台坐标） */
	cropRect : CropperRect
}

/** 异常错误载荷 */
export type CropperErrorPayload = {
	code : 'IMAGE_LOAD_FAILED' | 'CANVAS_UNAVAILABLE' | 'CORS_TAINTED' | 'EXPORT_FAILED' | 'EMPTY_SOURCE'
	message : string
}

/** 头部 / 底部插槽作用域参数 */
export type CropperSlotScope = {
	loading : boolean
	cropping : boolean
	ready : boolean
	scale : number
	rotate : number
	fineRotate : number
	flipX : boolean
	flipY : boolean
	shape : CropperShape
	outputWidth : number
	outputHeight : number
	rotateLeft : () => void
	rotateRight : () => void
	setFineRotate : (deg : number) => void
	toggleFlipX : () => void
	toggleFlipY : () => void
	zoomIn : (step? : number) => void
	zoomOut : (step? : number) => void
	reset : () => void
	chooseImage : () => Promise<string>
	cancel : () => void
	confirm : () => Promise<CropperResult | null>
}

/** vp-image-cropper 组件实例方法 */
export type ImageCropperInstance = {
	/** 执行裁剪并导出图片结果 */
	crop : (options? : CropperExportOptions) => Promise<CropperResult>
	/** 逆时针旋转 90° */
	rotateLeft : () => void
	/** 顺时针旋转 90° */
	rotateRight : () => void
	/** 设置精细微调旋转角度（-45 ~ 45°） */
	setFineRotate : (deg : number) => void
	/** 切换水平镜像翻转 */
	flipX : () => void
	/** 切换垂直镜像翻转 */
	flipY : () => void
	/** 放大图片 */
	zoomIn : (step? : number) => void
	/** 缩小图片 */
	zoomOut : (step? : number) => void
	/** 动态切换目标裁剪比例与形状 */
	setAspectRatio : (ratio : number, shape? : CropperShape) => void
	/** 重置缩放、平移、旋转、翻转与裁剪框 */
	reset : () => void
	/** 唤起系统相册/相机重新选图 */
	chooseImage : () => Promise<string>
	/** 获取当前裁剪变换与预计输出参数 */
	getCropData : () => CropperChangePayload
}
