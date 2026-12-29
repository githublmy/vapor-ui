/**
 * vp-count-to 公共类型
 */

/** 动画模式：count 数值插值计数 / roll 逐位纵向滚轮 */
export type CountToMode = 'count' | 'roll'

/** 展示形态：text 纯文本 / block 数字色块 */
export type CountToVariant = 'text' | 'block'

/** 语义配色 */
export type CountToType = 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'info'

/** 尺寸档位 */
export type CountToSize = 'small' | 'medium' | 'large' | 'xlarge'

/** 缓动曲线 */
export type CountToEasing = 'easeOutExpo' | 'easeOutCubic' | 'easeOutQuad' | 'linear'

/** 自定义格式化函数 */
export type CountToFormatter = (value : number) => string

/** 格式化片段：digit 为单个阿拉伯数字，symbol 为分隔符/小数点/负号等非数字字符 */
export type CountToSegment = {
	kind : 'digit' | 'symbol'
	text : string
	/** 仅 kind === 'digit' 时为 0-9，其余为 -1 */
	digit : number
}

/** 逐位滚轮槽位计划 */
export type CountToRollSlot = {
	kind : 'digit' | 'symbol'
	text : string
	fromDigit : number
	toDigit : number
	/** 需要滚动的总格数（>= 0） */
	totalSteps : number
	/** 滚动方向：1 向上递增 / -1 向下递减 */
	direction : 1 | -1
}

/** 数值格式化拆分结果（供默认作用域插槽自由排版） */
export type CountToParts = {
	/** 当前实时数值（归一化后的有限数字） */
	value : number
	/** 完整展示文本（含 prefix + text + suffix） */
	formatted : string
	/** 数值本体文本（不含 prefix / suffix，含负号、千分位与小数） */
	text : string
	/** 符号位：负数时为 '-'，其余为空串 */
	sign : string
	/** 整数部分（不含负号，已包含千分位分隔符） */
	integer : string
	/** 小数部分（不含小数点，decimals 为 0 时为空串） */
	decimal : string
	/** 小数点符号（存在小数部分时有效，否则为空串） */
	decimalSymbol : string
}

/** 组件尺寸度量结果（纯 px 像素值，供滚轮视口与自定义字号联动） */
export type CountToMetrics = {
	fontSizePx : number
	lineHeightPx : number
	affixFontSizePx : number
	affixLineHeightPx : number
	blockWidthPx : number
	blockHeightPx : number
	wheelWidthPx : number
	wheelHeightPx : number
	hasCustomFontSize : boolean
}

/** 组件实例方法（通过 ref 调用） */
export type CountToInstance = {
	/** 开始滚动；暂停中则继续；已到达终点时自动从 startVal 重新开始 */
	start : () => void
	/** 暂停滚动，保留当前中间值与进度 */
	pause : () => void
	/** 从暂停态恢复滚动 */
	resume : () => void
	/** 重置回 startVal；autoStart 为 true 时自动重新开始 */
	reset : () => void
	/** 强制从 startVal 重新开始滚动（忽略 autoStart） */
	restart : () => void
	/** 获取当前实时数值 */
	getCurrent : () => number
}
