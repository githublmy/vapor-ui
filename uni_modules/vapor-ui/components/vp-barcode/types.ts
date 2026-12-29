/**
 * vp-barcode 条形码组件类型定义
 */

/** 支持的国际标准条形码码制 */
export type BarcodeFormat =
	| 'CODE128'
	| 'CODE128A'
	| 'CODE128B'
	| 'CODE128C'
	| 'EAN13'
	| 'EAN8'
	| 'UPCA'
	| 'CODE39'
	| 'ITF14'
	| 'ITF'
	| 'CODABAR'

/** 明文水平对齐方式 */
export type BarcodeTextAlign = 'left' | 'center' | 'right'

/** 明文显示位置 */
export type BarcodeTextPosition = 'bottom' | 'top'

/** 明文字重 */
export type BarcodeFontWeight = 'normal' | 'bold'

/** 单个条纹段（仅描述深色条纹的位置与模块宽，空白自然留空） */
export type BarcodeBar = {
	/** 起始模块偏移量（从 0 起算，不含左右静区） */
	x : number
	/** 模块宽度 */
	width : number
	/** 是否为 EAN / UPC 加长保护条 */
	guard : boolean
}

/** 分段明文标注（用于 EAN-13 / EAN-8 / UPC-A 保护条嵌合排版） */
export type BarcodeTextGroup = {
	text : string
	/** 居中基准点所在的模块坐标（负值表示位于左静区，大于 totalModules 表示位于右静区） */
	startModule : number
	endModule : number
}

/** 条形码编码结果 */
export type BarcodeEncodingResult = {
	valid : boolean
	format : BarcodeFormat
	/** 编码后的规范展示明文（例如 EAN-13 补齐校验位后的 13 位数字） */
	displayText : string
	/** 计算或校验得到的校验位字符（无校验位的码制为空串） */
	checkDigit : string
	/** 合并后的深色条纹段列表 */
	bars : BarcodeBar[]
	/** 总编码模块数（不含左右静区） */
	totalModules : number
	/** 原始 0/1 模块比特串（便于测试与外部校验） */
	binary : string
	/** 是否支持保护条下探与分组明文排版（EAN13 / EAN8 / UPCA） */
	hasGuardBars : boolean
	/** 保护条嵌合分组文字 */
	textGroups : BarcodeTextGroup[]
	/** 编码失败原因码 */
	errorCode : '' | 'EMPTY' | 'INVALID_VALUE'
	/** 编码失败说明 */
	errorMessage : string
}

/** 绘制就绪事件载荷 */
export type BarcodeReadyPayload = {
	format : BarcodeFormat
	width : number
	height : number
	displayText : string
	checkDigit : string
}

/** 异常事件载荷 */
export type BarcodeErrorPayload = {
	code : 'EMPTY' | 'INVALID_VALUE' | 'CANVAS_UNAVAILABLE'
	message : string
	format : BarcodeFormat
}

/** vp-barcode 组件暴露的实例方法类型 */
export type BarcodeInstance = {
	/** 手动重绘条形码 */
	redraw : () => void
	/** 导出 Base64 DataURL 图片 */
	toDataURL : (type? : string, quality? : number) => Promise<string>
	/** 导出可用于预览或保存的图片路径 */
	toTempFilePath : () => Promise<string>
	/** 保存条形码图片（Web 触发下载，App / 小程序保存到相册） */
	save : (fileName? : string) => Promise<string>
}
