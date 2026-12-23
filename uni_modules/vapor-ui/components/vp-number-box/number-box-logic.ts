/**
 * vp-number-box 数字步进器纯函数核心逻辑
 *
 * 与组件视图解耦，便于独立单元测试：
 *   - 十进制小数位统计（兼容科学计数法，如 1e-7）；
 *   - 整数缩放步进计算，规避 IEEE-754 浮点尾差；
 *   - 严格数字文本解析、精度格式化与边界钳制；
 *   - 尺寸档位到图标像素尺寸映射。
 */

export type NumberBoxSize = 'mini' | 'small' | 'medium' | 'large'

const STRICT_NUMBER_RE = /^[+-]?(?:\d+\.?\d*|\.\d+)$/

/** 是否设置了有限上限：max 不传（undefined / null）或非有限值时视为无上限 */
export function hasNumberBoxMax(max : number | null | undefined) : boolean {
	return max != null && Number.isFinite(max)
}

/** 计算任意有限数值的十进制小数位数，兼容科学计数法（如 1e-7 → 7） */
export function decimalPlacesOf(num : number) : number {
	if (!Number.isFinite(num)) {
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

/** 计算运算缩放倍率：覆盖 current / step / min / max 的最大小数位，在整数域计算避免浮点误差 */
export function resolveNumberBoxScale(
	current : number,
	step : number,
	min : number,
	max : number | null | undefined
) : number {
	let places = Math.max(decimalPlacesOf(step), decimalPlacesOf(current), decimalPlacesOf(min))
	if (hasNumberBoxMax(max)) {
		places = Math.max(places, decimalPlacesOf(max as number))
	}
	return Math.pow(10, Math.min(places, 10))
}

/** 实际显示小数位：显式 precision 优先，但不得低于步长精度，并钳制在 [stepPlaces, 100] */
export function resolveNumberBoxPrecision(step : number, precision : number) : number {
	const stepPlaces = decimalPlacesOf(step)
	if (precision < 0) {
		return stepPlaces
	}
	return Math.min(Math.max(Math.floor(precision), stepPlaces), 100)
}

/** 按显示精度格式化数值：非有限值回退到 min（或 0） */
export function formatNumberBoxValue(value : any, min : number, displayPrecision : number) : string {
	let num = typeof value == 'number' ? value : Number(value)
	if (!Number.isFinite(num)) {
		num = Number.isFinite(min) ? min : 0
	}
	return num.toFixed(displayPrecision)
}

/** 解析绑定的初始/受控数值：modelValue 优先，留空回退 value，非法回退 min/0 */
export function resolveBoundNumberValue(
	modelValue : number | null | undefined,
	value : number | null | undefined,
	min : number
) : number {
	const raw : any = modelValue != null ? modelValue : value
	const num = typeof raw == 'number' ? raw : Number(raw)
	if (!Number.isFinite(num)) {
		return Number.isFinite(min) ? min : 0
	}
	return num
}

/** 严格解析数字文本，拒绝 "12abc" / "1.2.3" 等尾随脏字符 */
export function parseNumericText(text : string) : number {
	const trimmed = text.trim()
	if (!STRICT_NUMBER_RE.test(trimmed)) {
		return NaN
	}
	const num = Number(trimmed)
	return Number.isFinite(num) ? num : NaN
}

/** 统一边界裁剪（min > max 时以 min 为下限收敛，避免输入与失焦策略不一致） */
export function clampNumberBoxValue(val : number, min : number, max : number | null | undefined) : number {
	let bounded = val
	if (hasNumberBoxMax(max) && bounded > (max as number)) {
		bounded = max as number
	}
	if (bounded < min) {
		bounded = min
	}
	return bounded
}

/** 执行一次整数缩放后的步进运算（direction = -1 减步长，+1 加步长） */
export function stepNumberBoxValue(
	current : number,
	step : number,
	direction : -1 | 1,
	min : number,
	max : number | null | undefined
) : number | null {
	if (typeof step != 'number' || !Number.isFinite(step) || step <= 0) {
		return null
	}
	const scale = resolveNumberBoxScale(current, step, min, max)
	const stepScaled = Math.round(step * scale)
	const minScaled = Math.round(min * scale)
	const nextScaled = Math.round(current * scale) + direction * stepScaled
	const maxEnabled = hasNumberBoxMax(max)
	const maxScaled = maxEnabled ? Math.round((max as number) * scale) : 0

	if (direction < 0) {
		if (nextScaled < minScaled) {
			return min
		}
		if (maxEnabled && nextScaled > maxScaled) {
			return max as number
		}
	} else {
		if (maxEnabled && nextScaled > maxScaled) {
			return max as number
		}
		if (nextScaled < minScaled) {
			return min
		}
	}
	return nextScaled / scale
}

/** 尺寸档对应的图标像素尺寸（补偿字体图标墨迹只占 em 框的一部分） */
export function resolveNumberBoxIconSize(size : NumberBoxSize) : number {
	if (size == 'mini') {
		return 13
	}
	if (size == 'small') {
		return 14
	}
	if (size == 'large') {
		return 21
	}
	return 18
}
