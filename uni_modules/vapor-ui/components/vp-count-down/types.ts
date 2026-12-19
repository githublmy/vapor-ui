/**
 * vp-count-down 公共类型
 */

/** 展示形态：text 纯文本 / block 数字色块 */
export type CountDownVariant = 'text' | 'block'

/** 语义配色 */
export type CountDownType = 'default' | 'primary' | 'success' | 'warning' | 'danger'

/** 尺寸档位 */
export type CountDownSize = 'small' | 'medium' | 'large'

/** 剩余时间拆分结果（change 事件与默认插槽透传） */
export type CountDownTimeData = {
	/** 剩余总毫秒数 */
	total : number
	/** 剩余天数 */
	days : number
	/** 剩余小时（0-23） */
	hours : number
	/** 剩余分钟（0-59） */
	minutes : number
	/** 剩余秒数（0-59） */
	seconds : number
	/** 剩余毫秒（0-999） */
	milliseconds : number
}

/** 格式化片段：unit 为时间数字，sep 为分隔文字 */
export type CountDownSegment = {
	kind : 'unit' | 'sep'
	text : string
}

/** 组件实例方法（通过 ref 调用） */
export type CountDownInstance = {
	/** 开始倒计时；已归零且初始时长大于 0 时自动恢复初始时长重新开始 */
	start : () => void
	/** 暂停倒计时 */
	pause : () => void
	/** 重置为初始时长；autoStart 为 true 时自动重新开始 */
	reset : () => void
	/** 获取当前剩余毫秒数 */
	getRemain : () => number
}
