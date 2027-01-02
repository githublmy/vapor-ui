/**
 * vp-slide-verify 滑动与拼图验证组件类型定义
 */

export type SlideVerifyMode = 'puzzle' | 'bar'

export type SlideVerifyStatus = 'idle' | 'dragging' | 'verifying' | 'success' | 'fail'

export type SlideVerifyTrailPoint = {
	/** 相对拖拽起点的水平偏移（px） */
	x : number
	/** 相对拖拽起点的垂直偏移（px） */
	y : number
	/** 相对拖拽开始的耗时（ms） */
	t : number
}

export type SlideVerifyResultPayload = {
	/** 当前验证模式：puzzle 拼图滑块 / bar 滑动解锁条 */
	mode : SlideVerifyMode
	/** 当前位置偏移（puzzle 为拼图块 X，bar 为滑块 X） */
	offsetX : number
	/** 目标位置 X（服务端模式下为 0） */
	targetX : number
	/** 与目标位置的像素绝对误差（服务端模式下为 0） */
	diff : number
	/** 归一化滑动比例（0 ~ 1），服务端校验可直接按比例还原坐标 */
	ratio : number
	/** 拖拽总耗时（ms） */
	duration : number
	/** 拖拽采样轨迹点 */
	trail : SlideVerifyTrailPoint[]
	/** 轨迹 Y 轴偏移方差（衡量人手自然微抖动） */
	yVariance : number
	/** 校验提示信息 */
	message : string
}

export type SlideVerifyCustomResult = boolean | {
	pass : boolean
	message? : string
}

export type SlideVerifyHandler = (
	payload : SlideVerifyResultPayload
) => SlideVerifyCustomResult | Promise<SlideVerifyCustomResult>

export type PuzzleTabEdge = -1 | 0 | 1

export type PuzzleShapeSpec = {
	/** 拼图主体边长（px） */
	size : number
	/** 凹凸圆耳半径（px） */
	tabRadius : number
	/** 目标缺口主体左上角 X（px） */
	targetX : number
	/** 目标缺口主体左上角 Y（px） */
	targetY : number
	/** 四边凹凸配置（上/右/下/左：1 凸出，-1 凹陷，0 平边） */
	top : PuzzleTabEdge
	right : PuzzleTabEdge
	bottom : PuzzleTabEdge
	left : PuzzleTabEdge
	/** 拼图块独立画布内边距 */
	padLeft : number
	padTop : number
	padRight : number
	padBottom : number
	/** 拼图块独立画布总宽 */
	pieceCanvasWidth : number
	/** 拼图块独立画布总高 */
	pieceCanvasHeight : number
	/** 内置矢量场景编号（0 ~ 5） */
	sceneIndex : number
}

export type SlideVerifyInstance = {
	/** 重置回未验证状态（滑块回弹、清空通过状态） */
	reset : () => void
	/** 刷新拼图图案与缺口位置并重置滑块 */
	refresh : () => void
	/** 打开弹窗（仅 popup=true 时有效） */
	open : () => void
	/** 关闭弹窗（仅 popup=true 时有效） */
	close : () => void
	/** 获取当前是否已验证通过 */
	getVerified : () => boolean
	/** 获取当前状态 */
	getStatus : () => SlideVerifyStatus
}
