/**
 * vp-slider 纯函数核心逻辑
 *
 * 与平台 / DOM 完全解耦，负责边界归一化、小数精度与步长对齐、
 * 单值/区间归一化、坐标与比例互转、双滑块最近手柄选取与交叉排序、
 * 步长间断点生成及刻度标注解析，便于通过 tools/verify-slider.mjs 回归测试。
 */

import type {
	SliderBounds,
	SliderFormatTooltip,
	SliderMarkConfig,
	SliderMarkPoint,
	SliderMarks,
	SliderRangeValue,
	SliderStopPoint,
	SliderTooltipMode,
	SliderValue
} from './types'

/** 步长间断点最大渲染上限，避免大跨度小步长（如 0~10000 step=1）导致节点爆炸 */
export const MAX_SLIDER_STOPS = 100

/** 计算有限数值的十进制小数位（兼容科学计数法如 1e-5），上限 10 位 */
export function decimalPlacesOf(num : number) : number {
	if (typeof num != 'number' || !isFinite(num)) {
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

/** 按指定精度四舍五入并消除 -0 与浮点尾差 */
export function roundToPrecision(value : number, precision : number) : number {
	if (!isFinite(value)) {
		return 0
	}
	const digits = precision > 0 ? Math.min(Math.floor(precision), 10) : 0
	const rounded = Number(value.toFixed(digits))
	// 消除 JavaScript 中的 -0
	return rounded === 0 ? 0 : rounded
}

/**
 * 归一化滑块范围与步长边界：
 * - 非有限数回退到默认 min=0 / max=100 / step=1
 * - 若 min > max 自动交换，避免负跨度导致比例反转或除零
 * - 若 step <= 0 回退为 1
 */
export function normalizeSliderBounds(
	rawMin : any,
	rawMax : any,
	rawStep : any
) : SliderBounds {
	let min = typeof rawMin == 'number' && isFinite(rawMin) ? rawMin : Number(rawMin)
	if (!isFinite(min)) {
		min = 0
	}
	let max = typeof rawMax == 'number' && isFinite(rawMax) ? rawMax : Number(rawMax)
	if (!isFinite(max)) {
		max = 100
	}
	if (min > max) {
		const tmp = min
		min = max
		max = tmp
	}
	let step = typeof rawStep == 'number' && isFinite(rawStep) ? rawStep : Number(rawStep)
	if (!isFinite(step) || step <= 0) {
		step = 1
	}
	const precision = Math.min(
		Math.max(decimalPlacesOf(min), decimalPlacesOf(max), decimalPlacesOf(step)),
		10
	)
	return {
		min: roundToPrecision(min, precision),
		max: roundToPrecision(max, precision),
		step: roundToPrecision(step, precision),
		precision
	}
}

/**
 * 把任意数值收敛到 [min, max] 并对齐到最近的合法步长档位。
 * 当 (max - min) 不能被 step 整除时，靠近上限端会自动吸附到精确的 max，
 * 避免拖到最右端永远够不到最大值。
 */
export function snapSliderValue(raw : any, bounds : SliderBounds) : number {
	const num = typeof raw == 'number' ? raw : Number(raw)
	if (!isFinite(num)) {
		return bounds.min
	}
	if (bounds.max <= bounds.min) {
		return bounds.min
	}
	if (num <= bounds.min) {
		return bounds.min
	}
	if (num >= bounds.max) {
		return bounds.max
	}
	const stepCount = Math.round((num - bounds.min) / bounds.step)
	let candidate = roundToPrecision(bounds.min + stepCount * bounds.step, bounds.precision)
	if (candidate > bounds.max) {
		const prevStep = roundToPrecision(bounds.min + (stepCount - 1) * bounds.step, bounds.precision)
		const distToMax = Math.abs(bounds.max - num)
		const distToPrev = Math.abs(num - prevStep)
		candidate = distToMax <= distToPrev ? bounds.max : Math.max(bounds.min, prevStep)
	} else if (candidate < bounds.min) {
		candidate = bounds.min
	} else if (num > candidate && candidate + bounds.step > bounds.max) {
		// 非整除末段区间 [lastStep, max]：更靠近 max 时直接吸附到精确上限
		const distToMax = Math.abs(bounds.max - num)
		const distToCandidate = Math.abs(num - candidate)
		if (distToMax <= distToCandidate) {
			candidate = bounds.max
		}
	}
	return roundToPrecision(candidate, bounds.precision)
}

/** 归一化单滑块绑定值 */
export function normalizeSingleValue(raw : any, bounds : SliderBounds) : number {
	if (Array.isArray(raw)) {
		return raw.length > 0 ? snapSliderValue(raw[0], bounds) : bounds.min
	}
	return snapSliderValue(raw, bounds)
}

/** 归一化双滑块区间绑定值，始终返回升序 [low, high] */
export function normalizeRangeValue(raw : any, bounds : SliderBounds) : SliderRangeValue {
	if (Array.isArray(raw)) {
		const first = raw.length > 0 ? snapSliderValue(raw[0], bounds) : bounds.min
		const second = raw.length > 1 ? snapSliderValue(raw[1], bounds) : first
		return first <= second ? [first, second] : [second, first]
	}
	if (raw != null && raw !== '') {
		const num = typeof raw == 'number' ? raw : Number(raw)
		if (isFinite(num)) {
			const snapped = snapSliderValue(num, bounds)
			return [bounds.min, snapped]
		}
	}
	return [bounds.min, bounds.min]
}

/** 按模式统一归一化绑定值 */
export function normalizeSliderValue(
	raw : any,
	bounds : SliderBounds,
	range : boolean
) : SliderValue {
	if (range) {
		return normalizeRangeValue(raw, bounds)
	}
	return normalizeSingleValue(raw, bounds)
}

/** 将数值转为轨道位置比例 [0, 1] */
export function valueToRatio(value : number, bounds : SliderBounds) : number {
	const span = bounds.max - bounds.min
	if (span <= 0) {
		return 0
	}
	const ratio = (value - bounds.min) / span
	if (!isFinite(ratio) || ratio <= 0) {
		return 0
	}
	if (ratio >= 1) {
		return 1
	}
	return ratio
}

/** 将轨道比例 [0, 1] 转换为对齐步长后的数值 */
export function ratioToValue(ratio : number, bounds : SliderBounds) : number {
	const clamped = !isFinite(ratio) ? 0 : ratio < 0 ? 0 : ratio > 1 ? 1 : ratio
	const raw = bounds.min + clamped * (bounds.max - bounds.min)
	return snapSliderValue(raw, bounds)
}

/**
 * 将视口坐标转为轨道比例 [0, 1]。
 * - 水平模式：左端为 0，右端为 1
 * - 垂直模式：底端为 0，顶端为 1（向上拖动增大数值）
 */
export function coordToRatio(
	coord : number,
	railStart : number,
	railSize : number,
	vertical : boolean
) : number {
	if (!isFinite(coord) || !isFinite(railStart) || !isFinite(railSize) || railSize <= 0) {
		return 0
	}
	const ratio = vertical
		? (railStart + railSize - coord) / railSize
		: (coord - railStart) / railSize
	if (ratio <= 0) {
		return 0
	}
	if (ratio >= 1) {
		return 1
	}
	return ratio
}

/**
 * 区间模式下，按点击/落点比例决定应激活哪个滑块：
 * - 优先距离更近的滑块；
 * - 两滑块重叠（startRatio == endRatio）或等距时，落点在右侧选上手柄（1），否则选下手柄（0），
 *   彻底避免重叠时滑块卡死。
 */
export function pickActiveThumbIndex(
	targetRatio : number,
	startRatio : number,
	endRatio : number
) : number {
	const distStart = Math.abs(targetRatio - startRatio)
	const distEnd = Math.abs(targetRatio - endRatio)
	if (Math.abs(distStart - distEnd) < 1e-6) {
		return targetRatio >= endRatio ? 1 : 0
	}
	return distStart < distEnd ? 0 : 1
}

/**
 * 区间模式下，根据不动锚点值与当前拖拽手柄的新值计算有序区间与最新激活手柄下标。
 * 支持将一个手柄平滑拖过另一个手柄（自动翻转顺序并切换高亮手柄下标）。
 */
export function applyRangeThumbMove(
	anchorValue : number,
	draggedValue : number,
	preferredIndex : number
) : { range : SliderRangeValue; activeIndex : number } {
	if (draggedValue < anchorValue) {
		return {
			range: [draggedValue, anchorValue],
			activeIndex: 0
		}
	}
	if (draggedValue > anchorValue) {
		return {
			range: [anchorValue, draggedValue],
			activeIndex: 1
		}
	}
	return {
		range: [anchorValue, draggedValue],
		activeIndex: preferredIndex === 1 ? 1 : 0
	}
}

/** 判断数值是否位于当前激活区间内 */
export function isValueInSelection(
	value : number,
	selection : SliderRangeValue,
	isRange : boolean
) : boolean {
	if (isRange) {
		return value >= selection[0] && value <= selection[1]
	}
	return value <= selection[1]
}

/**
 * 生成步长间断点列表（不含两端 min / max 端点）。
 * 若间断点总数超过 MAX_SLIDER_STOPS，返回空数组防止渲染卡顿。
 */
export function buildSliderStops(
	bounds : SliderBounds,
	selection : SliderRangeValue,
	isRange : boolean
) : SliderStopPoint[] {
	const span = bounds.max - bounds.min
	if (span <= 0 || bounds.step <= 0) {
		return []
	}
	const rawCount = Math.floor(span / bounds.step)
	if (rawCount <= 1 || rawCount > MAX_SLIDER_STOPS) {
		return []
	}
	const stops : SliderStopPoint[] = []
	for (let i = 1; i < rawCount; i++) {
		const val = roundToPrecision(bounds.min + i * bounds.step, bounds.precision)
		// 若恰好等于或超过 max，不再作为中间点输出
		if (val >= bounds.max - 1e-9) {
			break
		}
		stops.push({
			value: val,
			ratio: valueToRatio(val, bounds),
			active: isValueInSelection(val, selection, isRange)
		})
	}
	return stops
}

/**
 * 解析并排序刻度标注表：过滤非有限键与越界刻度，按数值升序输出。
 */
export function buildSliderMarks(
	marks : SliderMarks | null | undefined,
	bounds : SliderBounds,
	selection : SliderRangeValue,
	isRange : boolean
) : SliderMarkPoint[] {
	if (marks == null || typeof marks != 'object') {
		return []
	}
	const points : SliderMarkPoint[] = []
	const keys = Object.keys(marks)
	for (let i = 0; i < keys.length; i++) {
		const rawKey = keys[i]
		const trimmed = rawKey.trim()
		if (trimmed == '') {
			continue
		}
		const num = Number(trimmed)
		if (!isFinite(num) || num < bounds.min || num > bounds.max) {
			continue
		}
		const entry = marks[rawKey]
		let label = ''
		let color = ''
		if (typeof entry == 'string') {
			label = entry
		} else if (entry != null && typeof entry == 'object') {
			const cfg = entry as SliderMarkConfig
			label = cfg.label != null ? String(cfg.label) : ''
			color = cfg.color != null ? String(cfg.color).trim() : ''
		}
		if (label == '') {
			continue
		}
		points.push({
			value: num,
			label,
			color,
			ratio: valueToRatio(num, bounds),
			active: isValueInSelection(num, selection, isRange)
		})
	}
	points.sort((a, b) => a.value - b.value)
	return points
}

/** 归一化气泡提示模式 */
export function resolveTooltipMode(mode : SliderTooltipMode | undefined) : 'dragging' | 'always' | 'never' {
	if (mode === false || mode === 'never') {
		return 'never'
	}
	if (mode === 'always') {
		return 'always'
	}
	return 'dragging'
}

/** 格式化单个数值用于气泡或末端显示 */
export function formatSliderSingleValue(
	value : number,
	precision : number,
	formatter? : SliderFormatTooltip | null
) : string {
	const safe = roundToPrecision(value, precision)
	if (typeof formatter == 'function') {
		try {
			const result = formatter(safe)
			return result != null ? String(result) : ''
		} catch (_e) {
			return String(safe)
		}
	}
	return String(safe)
}

/** 格式化滑块整体展示文案（单值或区间 "start - end"） */
export function formatSliderDisplayText(
	value : SliderValue,
	isRange : boolean,
	precision : number,
	formatter? : SliderFormatTooltip | null
) : string {
	if (isRange && Array.isArray(value)) {
		const startText = formatSliderSingleValue(value[0], precision, formatter)
		const endText = formatSliderSingleValue(value[1], precision, formatter)
		return `${startText} - ${endText}`
	}
	const single = Array.isArray(value) ? (value[0] ?? 0) : value
	return formatSliderSingleValue(single, precision, formatter)
}

/** 判断两个滑块值是否相等 */
export function isSameSliderValue(a : SliderValue | null | undefined, b : SliderValue | null | undefined) : boolean {
	if (a == null || b == null) {
		return a == b
	}
	if (Array.isArray(a) && Array.isArray(b)) {
		return a.length == 2 && b.length == 2 && a[0] === b[0] && a[1] === b[1]
	}
	if (!Array.isArray(a) && !Array.isArray(b)) {
		return a === b
	}
	return false
}

/** 浅拷贝区间数组，避免外部原地修改污染内部状态 */
export function cloneSliderValue(value : SliderValue) : SliderValue {
	if (Array.isArray(value)) {
		return [value[0], value[1]]
	}
	return value
}
