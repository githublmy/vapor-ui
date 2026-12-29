/**
 * vp-signature 手写电子签名组件类型定义
 */

/** 画布辅助参考线风格 */
export type SignatureGuideLine = 'none' | 'baseline' | 'grid'

/** 导出图片格式 */
export type SignatureExportType = 'png' | 'jpeg'

/** 导出旋转角度（顺时针度数） */
export type SignatureRotate = 0 | 90 | 180 | 270

/** 单个采样轨迹点（画布逻辑像素坐标） */
export type SignaturePoint = {
	/** 相对画布左上角 X 坐标（px） */
	x : number
	/** 相对画布左上角 Y 坐标（px） */
	y : number
	/** 采样时间戳（ms） */
	t : number
	/** 该点计算得到的笔迹线宽（px） */
	w : number
}

/** 单条矢量笔画记录 */
export type SignatureStroke = {
	/** 笔画颜色 */
	color : string
	/** 笔画基准线宽（px） */
	lineWidth : number
	/** 是否开启速度感应笔锋 */
	pressure : boolean
	/** 笔锋最小线宽（px） */
	minWidth : number
	/** 笔锋最大线宽（px） */
	maxWidth : number
	/** 采样点序列 */
	points : SignaturePoint[]
}

/** 画布就绪事件载荷 */
export type SignatureReadyPayload = {
	/** 画布逻辑宽度（px） */
	width : number
	/** 画布逻辑高度（px） */
	height : number
}

/** 书写过程事件载荷 */
export type SignatureStrokeEvent = {
	/** 当前画布中已有笔画数（含正在书写的这一笔） */
	strokeCount : number
	/** 当前笔画已采集的点数 */
	pointCount : number
}

/** 笔画历史变更事件载荷 */
export type SignatureChangePayload = {
	/** 画布是否为空 */
	isEmpty : boolean
	/** 当前有效笔画数 */
	strokeCount : number
	/** 是否可执行撤销 */
	canUndo : boolean
	/** 是否可执行重做 */
	canRedo : boolean
}

/** 导出配置项（可按次覆盖组件默认导出属性） */
export type SignatureExportOptions = {
	/** 导出图片格式：png / jpeg */
	type? : SignatureExportType
	/** 导出压缩质量（0.1 ~ 1，主要用于 jpeg） */
	quality? : number
	/** 导出背景色；传 "transparent" 可导出透明底 PNG */
	backgroundColor? : string
	/** 是否自动裁剪四周空白，仅保留墨迹区域 */
	trim? : boolean
	/** 自动裁剪四周留白内边距（px） */
	trimPadding? : number
	/** 顺时针旋转角度（0 / 90 / 180 / 270） */
	rotate? : SignatureRotate
	/** 导出图片时是否一并写入水印 */
	includeWatermark? : boolean
}

/** 确认导出结果载荷 */
export type SignatureExportResult = {
	/** 是否为空白画布 */
	isEmpty : boolean
	/** Base64 DataURL（空白或导出失败时为空串） */
	dataUrl : string
	/** 本地临时文件路径（Web 端同 dataUrl；空白时为空串） */
	tempFilePath : string
	/** 导出图像逻辑宽度（px） */
	width : number
	/** 导出图像逻辑高度（px） */
	height : number
	/** 有效笔画数 */
	strokeCount : number
}

/** 错误事件载荷 */
export type SignatureErrorPayload = {
	/** 错误码：CANVAS_UNAVAILABLE 画布不可用 / EXPORT_FAILED 导出失败 / EMPTY 空白画布 */
	code : 'CANVAS_UNAVAILABLE' | 'EXPORT_FAILED' | 'EMPTY'
	/** 可读错误说明 */
	message : string
}

/** 导出裁剪与旋转几何参数 */
export type SignatureExportGeometry = {
	/** 源裁剪区左上角 X（px） */
	sx : number
	/** 源裁剪区左上角 Y（px） */
	sy : number
	/** 源裁剪区宽度（px） */
	sw : number
	/** 源裁剪区高度（px） */
	sh : number
	/** 旋转后输出图像逻辑宽度（px） */
	outW : number
	/** 旋转后输出图像逻辑高度（px） */
	outH : number
	/** 归一化后的顺时针旋转角 */
	rotate : SignatureRotate
}

/** 工具栏插槽作用域参数 */
export type SignatureToolbarSlotProps = {
	/** 当前画布是否为空 */
	isEmpty : boolean
	/** 是否可撤销 */
	canUndo : boolean
	/** 是否可重做 */
	canRedo : boolean
	/** 当前笔画数量 */
	strokeCount : number
	/** 当前激活画笔颜色 */
	penColor : string
	/** 当前激活画笔粗细 */
	lineWidth : number
	/** 撤销一笔 */
	undo : () => boolean
	/** 重做一笔 */
	redo : () => boolean
	/** 清空画布 */
	clear : () => void
	/** 确认并导出签名 */
	confirm : (options? : SignatureExportOptions) => Promise<SignatureExportResult>
	/** 切换画笔颜色 */
	setPenColor : (color : string) => void
	/** 切换画笔粗细 */
	setLineWidth : (width : number) => void
}

/** vp-signature 组件实例暴露方法 */
export type SignatureInstance = {
	/** 撤销最后一笔，返回是否撤销成功 */
	undo : () => boolean
	/** 重做一笔，返回是否重做成功 */
	redo : () => boolean
	/** 清空画布与历史栈 */
	clear : () => void
	/** 当前画布是否为空 */
	isEmpty : () => boolean
	/** 强制重新同步 HiDPI 缓冲并重绘 */
	redraw : () => void
	/** 获取当前矢量笔画深拷贝（可用于序列化草稿或跨画板同步） */
	getStrokes : () => SignatureStroke[]
	/** 导入矢量笔画数据并重绘 */
	setStrokes : (strokes : SignatureStroke[]) => void
	/** 动态切换当前画笔颜色 */
	setPenColor : (color : string) => void
	/** 动态切换当前画笔粗细 */
	setLineWidth : (width : number) => void
	/** 导出 Base64 DataURL */
	toDataURL : (options? : SignatureExportOptions) => Promise<string>
	/** 导出可用于预览或上传的临时文件路径（Web 端返回 DataURL） */
	toTempFilePath : (options? : SignatureExportOptions) => Promise<string>
	/** 保存签名图片至相册（Web 端触发 PNG/JPEG 下载） */
	save : (fileName? : string, options? : SignatureExportOptions) => Promise<string>
	/** 触发确认导出流程并发出 confirm（或 empty）事件 */
	confirm : (options? : SignatureExportOptions) => Promise<SignatureExportResult>
}
