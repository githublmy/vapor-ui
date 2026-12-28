/**
 * vp-number-box 数字输入框纯逻辑模块（零框架依赖）
 *
 * 抽离十进制小数位推算、整数域步进防 IEEE-754 浮点尾差、
 * 严格数字文本解析、边界裁剪与显示精度格式化，供组件本体与回归测试共用。
 */

const STRICT_NUMBER_RE = /^[+-]?(?:\d+\.?\d*|\.\d+)$/

/** 是否设置了有效上限：max 不传（undefined / null）或非有限数时为无上限 */
export function hasNumberBoxMax(max : number | null | undefined) : boolean {
	return max != null && isFinite(max)
}

/** 计算任意有限数值的十进制小数位数，兼容科学计数法（如 1e-7 -> 7），上限 10 位 */
export function decimalPlacesOf(num : number) : number {
	if (!isFinite(num)) {
		return 0
	}
	const text = num.toString().toLowerCase()
	const expIndex = text.indexOf('e')
	if (expIndex >= 0) {
		const mantissa = text.substring(0, expIndex)
		const exponent = parseInt(text.substring(expIndex + 1), 10)
		const dot = mantissa.indexOf('.')
		const mantissaDecimals = dot >= 0 ? mantissa.length - dot - 1 : 0
		const total = mantissaDecimals - exponent
		return total > 0 ? Math.min(total, 10) : 0
	}
	const dotIndex = text.indexOf('.')
	if (dotIndex == -1) {
		return 0
	}
	return Math.min(text.length - dotIndex - 1, 10)
}

/** 计算运算缩放倍率：覆盖 current / step / min / max 最大小数位，在整数域计算避免浮点尾差 */
export function getNumberBoxOperationScale(
	current : number,
	step : number,
	min : number,
	max : number | null | undefined
) : number {
	let places = Math.max(decimalPlacesOf(step), decimalPlacesOf(current), decimalPlacesOf(min))
	if (hasNumberBoxMax(max)) {
		places = Math.max(places, decimalPlacesOf(max as number))
	}
	return Math.pow(10, Math.min(places, 10)) as number
}

/**
 * 计算实际显示小数位：显式 precision 优先，但不能小于步长精度，
 * 且夹紧到 [stepPlaces, 100] 防止 toFixed 抛出 RangeError。
 */
export function getNumberBoxDisplayPrecision(step : number, precision : number) : number {
	const stepPlaces = decimalPlacesOf(step)
	if (typeof precision != 'number' || !isFinite(precision) || precision < 0) {
		return stepPlaces
	}
	return Math.min(Math.max(Math.floor(precision), stepPlaces), 100)
}

/** 按显示精度格式化数值；非法或非有限值回退 min（否则 0） */
export function formatNumberBoxValue(
	value : any,
	step : number,
	precision : number,
	min : number
) : string {
	let num = typeof value == 'number' ? value : Number(value)
	if (!isFinite(num)) {
		num = isFinite(min) ? min : 0
	}
	return num.toFixed(getNumberBoxDisplayPrecision(step, precision))
}

/** 解析外部绑定值（modelValue 优先于 value），非法值回退 min 或 0 */
export function resolveNumberBoxBoundValue(
	modelValue : any,
	value : any,
	min : number
) : number {
	const raw : any = modelValue != null ? modelValue : value
	const num = typeof raw == 'number' ? raw : Number(raw)
	if (!isFinite(num)) {
		return isFinite(min) ? min : 0
	}
	return num
}

/** 严格解析数字文本，拒绝 "12abc" / "1.2.3" 等脏字符 */
export function parseNumberBoxText(text : string) : number {
	const trimmed = text.trim()
	if (!STRICT_NUMBER_RE.test(trimmed)) {
		return NaN
	}
	const num = Number(trimmed)
	return isFinite(num) ? num : NaN
}

/** 统一边界裁剪（min > max 时以 min 为下限收敛） */
export function clampNumberBoxValue(
	val : number,
	min : number,
	max : number | null | undefined
) : number {
	let bounded = val
	if (hasNumberBoxMax(max) && bounded > (max as number)) {
		bounded = max as number
	}
	if (bounded < min) {
		bounded = min
	}
	return bounded
}

/** 在整数域完成一次步进加减并裁剪到 [min, max]，返回 null 表示不可步进 */
export function computeNumberBoxStep(
	current : number,
	direction : -1 | 1,
	step : number,
	min : number,
	max : number | null | undefined
) : number | null {
	if (typeof step != 'number' || !isFinite(step) || step <= 0) {
		return null
	}
	const scale = getNumberBoxOperationScale(current, step, min, max)
	const stepScaled = Math.round(step * scale)
	const minScaled = Math.round(min * scale)
	const nextScaled = Math.round(current * scale) + direction * stepScaled
	if (nextScaled < minScaled) {
		return min
	}
	if (hasNumberBoxMax(max) && nextScaled > Math.round((max as number) * scale)) {
		return max as number
	}
	return nextScaled / scale
}
