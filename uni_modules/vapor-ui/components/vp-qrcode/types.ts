/**
 * vp-qrcode 二维码组件类型定义
 */

/** 二维码纠错等级：L(7%) / M(15%) / Q(25%) / H(30%) */
export type QrcodeErrorLevel = 'L' | 'M' | 'Q' | 'H'

/** 二维码覆盖状态 */
export type QrcodeStatus = 'active' | 'loading' | 'expired' | 'scanned'

/** 数据码点形状 */
export type QrcodeDotStyle = 'square' | 'rounded' | 'dots'

/** 三个定位码眼形状 */
export type QrcodeEyeStyle = 'square' | 'rounded' | 'circle'

/** 二维码编码模式 */
export type QrcodeEncodingMode = 'numeric' | 'alphanumeric' | 'byte'

/** 编码生成的标准 QR 矩阵结果 */
export type QrcodeMatrix = {
	/** QR 版本号（1 ~ 40） */
	version : number
	/** 矩阵边长（21 ~ 177） */
	size : number
	/** 最终采用的纠错等级 */
	errorLevel : QrcodeErrorLevel
	/** 选中的最优掩码编号（0 ~ 7） */
	mask : number
	/** 采用的编码模式 */
	mode : QrcodeEncodingMode
	/** 模块矩阵（true 为深色模块，false 为浅色模块） */
	modules : boolean[][]
	/** 定位码眼模块标记（含三个 7x7 Finder Pattern 区域，便于定制码眼形态与配色） */
	isFinder : boolean[][]
	/** 功能模块标记（定位符、分隔符、对齐符、定时线、格式/版本信息与固定暗模块） */
	isFunction : boolean[][]
}

/** 绘制就绪事件载荷 */
export type QrcodeReadyPayload = {
	/** 渲染逻辑边长（px） */
	size : number
	/** QR 版本号（1 ~ 40） */
	version : number
	/** 矩阵单边模块数（不含静区） */
	moduleCount : number
}

/** 异常事件载荷 */
export type QrcodeErrorPayload = {
	code : 'EMPTY' | 'OVERFLOW' | 'ICON_LOAD_FAILED' | 'CANVAS_UNAVAILABLE'
	message : string
}

/** 中心 Logo 几何布局信息 */
export type QrcodeLogoLayout = {
	boxX : number
	boxY : number
	boxSize : number
	boxRadius : number
	imgX : number
	imgY : number
	imgSize : number
	imgRadius : number
}

/** vp-qrcode 组件暴露的实例方法类型 */
export type QrcodeInstance = {
	/** 手动重绘二维码 */
	redraw : () => void
	/** 导出 Base64 DataURL 图片 */
	toDataURL : (type? : string, quality? : number) => Promise<string>
	/** 导出可用于预览或保存的图片路径 */
	toTempFilePath : () => Promise<string>
	/** 保存二维码图片（Web 触发下载，App / 小程序保存到相册） */
	save : (fileName? : string) => Promise<string>
}
