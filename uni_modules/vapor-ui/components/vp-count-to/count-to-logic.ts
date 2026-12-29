/**
 * vp-count-to 纯函数逻辑：
 *   - 数值 / 精度 / 时长 / 枚举归一化
 *   - 缓动函数与区间插值（终点精确收敛，无浮点尾噪）
 *   - 千分位、小数、负号（含 -0 归零防护）、前后缀与自定义 formatter 格式化
 *   - 逐位纵向滚轮（mode="roll"）槽位对齐、多圈步距规划与 11 格无缝双向循环位移
 *   - 尺寸与自定义字号像素度量换算
 */

import { clampInt, parseLengthToPx, resolveEnum, roundPx } from '../../utils/style'
import type {
	CountToEasing,
	CountToFormatter,
	CountToMetrics,
	CountToMode,
	CountToParts,
	CountToRollSlot,
	CountToSegment,
	CountToSize,
	CountToType,
	CountToVariant
} from './types'

const ALLOWED_MODES : readonly CountToMode[] = ['count', 'roll']
const ALLOWED_VARIANTS : readonly CountToVariant[] = ['text', 'block']
const ALLOWED_TYPES : readonly CountToType[] = ['default', 'primary', 'success', 'warning', 'danger', 'info']
const ALLOWED_SIZES : readonly CountToSize[] = ['small', 'medium', 'large', 'xlarge']
const ALLOWED_EASINGS : readonly CountToEasing[] = ['easeOutExpo', 'easeOutCubic', 'easeOutQuad', 'linear']

/** 滚轮轨道 11 格序列（首尾均为 '0'，保证 9->0 与 0->9 双向跨越无缝衔接） */
export const ROLL_DIGITS : readonly string[] = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0']

/** 默认动画时长（ms） */
export const DEFAULT_DURATION = 1500

/** easeOutExpo 归一化分母（保证 t=1 时严格等于 1，消除末帧微跳） */
const EXPO_NORM = 1 - Math.pow(2, -10)

/** 尺寸档位像素表（与 index.scss 保持完全同源） */
const SIZE_METRICS_TABLE : Record<CountToSize, {
	fontSizePx : number
	lineHeightPx : number
	affixFontSizePx : number
	affixLineHeightPx : number
	blockWidthPx : number
	blockHeightPx : number
}> = {
	small: {
		fontSizePx: 14,
		lineHeightPx: 20,
		affixFontSizePx: 12,
		affixLineHeightPx: 18,
		blockWidthPx: 20,
		blockHeightPx: 26
	},
	medium: {
		fontSizePx: 20,
		lineHeightPx: 28,
		affixFontSizePx: 14,
		affixLineHeightPx: 20,
		blockWidthPx: 26,
		blockHeightPx: 34
	},
	large: {
		fontSizePx: 28,
		lineHeightPx: 36,
		affixFontSizePx: 16,
		affixLineHeightPx: 24,
		blockWidthPx: 34,
		blockHeightPx: 44
	},
	xlarge: {
		fontSizePx: 36,
		lineHeightPx: 44,
		affixFontSizePx: 18,
		affixLineHeightPx: 26,
		blockWidthPx: 42,
		blockHeightPx: 54
	}
}

export function resolveCountToMode(raw : any) : CountToMode {
	return resolveEnum<CountToMode>(raw, ALLOWED_MODES, 'count')
}

export function resolveCountToVariant(raw : any) : CountToVariant {
	return resolveEnum<CountToVariant>(raw, ALLOWED_VARIANTS, 'text')
}

export function resolveCountToType(raw : any) : CountToType {
	if (raw == 'error') {
		return 'danger'
	}
	return resolveEnum<CountToType>(raw, ALLOWED_TYPES, 'default')
}

export function resolveCountToSize(raw : any) : CountToSize {
	return resolveEnum<CountToSize>(raw, ALLOWED_SIZES, 'medium')
}

export function resolveCountToEasing(raw : any) : CountToEasing {
	return resolveEnum<CountToEasing>(raw, ALLOWED_EASINGS, 'easeOutExpo')
}

/** 归一化数值入参：兼容有限数字及纯数字字符串，-0 归正为 0，非法值回退 fallback */
export function normalizeCountNumber(raw : any, fallback : number = 0) : number {
	if (typeof raw == 'number') {
		if (!isFinite(raw)) {
			return fallback
		}
		return raw == 0 ? 0 : raw
	}
	if (typeof raw == 'string') {
		const text = raw.trim()
		if (text != '' && /^[+-]?(\d+(\.\d+)?|\.\d+)$/.test(text)) {
			const parsed = parseFloat(text)
			if (isFinite(parsed)) {
				return parsed == 0 ? 0 : parsed
			}
		}
	}
	return fallback
}

/** 归一化小数位数：钳制到 [0, 10] 整数 */
export function normalizeDecimals(raw : any) : number {
	return clampInt(raw, 0, 10, 0, 'floor')
}

/** 归一化动画时长：reducedMotion=true 强制为 0；0 或负数关闭动画；非数字回退默认 1500ms */
export function normalizeDuration(raw : any, reducedMotion : boolean = false) : number {
	if (reducedMotion) {
		return 0
	}
	if (typeof raw != 'number' || !isFinite(raw)) {
		return DEFAULT_DURATION
	}
	if (raw <= 0) {
		return 0
	}
	return Math.round(raw)
}

/** 缓动函数：严格满足 f(0) = 0, f(1) = 1，单调非减 */
export function applyEasing(progress : number, easing : CountToEasing = 'easeOutExpo') : number {
	if (typeof progress != 'number' || !isFinite(progress) || progress <= 0) {
		return 0
	}
	if (progress >= 1) {
		return 1
	}
	if (easing == 'linear') {
		return progress
	}
	if (easing == 'easeOutQuad') {
		const inv = 1 - progress
		return 1 - inv * inv
	}
	if (easing == 'easeOutCubic') {
		const inv = 1 - progress
		return 1 - inv * inv * inv
	}
	// 默认 easeOutExpo（归一化到 [0, 1] 闭区间）
	return (1 - Math.pow(2, -10 * progress)) / EXPO_NORM
}

/** 根据已耗时与缓动曲线计算当前插值，起点/终点精确返回原值 */
export function interpolateCountValue(
	startVal : number,
	endVal : number,
	elapsed : number,
	duration : number,
	easing : CountToEasing = 'easeOutExpo'
) : number {
	const from = normalizeCountNumber(startVal, 0)
	const to = normalizeCountNumber(endVal, 0)
	if (duration <= 0 || elapsed >= duration || from == to) {
		return to
	}
	if (elapsed <= 0) {
		return from
	}
	const eased = applyEasing(elapsed / duration, easing)
	const val = from + (to - from) * eased
	return val == 0 ? 0 : val
}

export type FormatCountOptions = {
	decimals? : number
	decimal? : string
	separator? : string
	prefix? : string
	suffix? : string
	formatter? : CountToFormatter | null
}

/**
 * 格式化数值并返回拆分后的各语义字段（供默认展示与作用域插槽共用）
 */
export function formatCountParts(value : number, options : FormatCountOptions = {}) : CountToParts {
	const safeVal = normalizeCountNumber(value, 0)
	const prefix = options.prefix != null ? String(options.prefix) : ''
	const suffix = options.suffix != null ? String(options.suffix) : ''
	const decimalChar = options.decimal != null && options.decimal != '' ? String(options.decimal) : '.'

	if (typeof options.formatter == 'function') {
		const rawText = options.formatter(safeVal)
		const text = rawText != null ? String(rawText) : ''
		const isNeg = text.startsWith('-')
		const body = isNeg ? text.slice(1) : text
		const dotIdx = decimalChar != '' ? body.indexOf(decimalChar) : -1
		const integer = dotIdx >= 0 ? body.slice(0, dotIdx) : body
		const decimal = dotIdx >= 0 ? body.slice(dotIdx + decimalChar.length) : ''
		return {
			value: safeVal,
			formatted: prefix + text + suffix,
			text: text,
			sign: isNeg ? '-' : '',
			integer: integer,
			decimal: decimal,
			decimalSymbol: dotIdx >= 0 ? decimalChar : ''
		}
	}

	const decimals = normalizeDecimals(options.decimals)
	const separator = options.separator != null ? String(options.separator) : ''
	const fixedAbs = Math.abs(safeVal).toFixed(decimals)
	const isZeroDisplay = parseFloat(fixedAbs) == 0
	const isNegative = !isZeroDisplay && safeVal < 0
	const dotIdx = fixedAbs.indexOf('.')
	const rawInt = dotIdx >= 0 ? fixedAbs.slice(0, dotIdx) : fixedAbs
	const decPart = dotIdx >= 0 ? fixedAbs.slice(dotIdx + 1) : ''
	const groupedInt = separator != ''
		? rawInt.replace(/\B(?=(\d{3})+(?!\d))/g, separator)
		: rawInt

	const sign = isNegative ? '-' : ''
	const decimalSymbol = decimals > 0 ? decimalChar : ''
	const text = sign + groupedInt + (decimals > 0 ? decimalChar + decPart : '')

	return {
		value: isZeroDisplay ? 0 : safeVal,
		formatted: prefix + text + suffix,
		text: text,
		sign: sign,
		integer: groupedInt,
		decimal: decPart,
		decimalSymbol: decimalSymbol
	}
}

/** 将数值本体文本拆分为数字位与非数字字符片段（逗号、小数点、负号等） */
export function tokenizeCountSegments(text : string) : CountToSegment[] {
	const result : CountToSegment[] = []
	if (typeof text != 'string' || text == '') {
		return result
	}
	for (let i = 0; i < text.length; i++) {
		const ch = text.charAt(i)
		const code = text.charCodeAt(i)
		if (code >= 48 && code <= 57) {
			result.push({ kind: 'digit', text: ch, digit: code - 48 })
		} else {
			result.push({ kind: 'symbol', text: ch, digit: -1 })
		}
	}
	return result
}

/**
 * 构建逐位纵向滚轮计划：
 * - 以目标字符串结构为准，将起始字符串中的数字按右对齐（小数与低位对齐）映射到各数字槽；
 * - 未变化的最高前导位保持静止（totalSteps = 0），从最高变化位起逐位自然递增附加圈数（最多额外 2 圈），
 *   兼顾真实里程表波浪节奏与视觉克制；
 * - 目标值 >= 起始值向上递增滚动（direction = 1），否则向下递减滚动（direction = -1）。
 */
export function buildRollPlan(
	fromText : string,
	toText : string,
	fromVal : number,
	toVal : number
) : CountToRollSlot[] {
	const toSegments = tokenizeCountSegments(toText)
	const fromDigits : number[] = []
	const fromSegments = tokenizeCountSegments(fromText)
	for (let i = 0; i < fromSegments.length; i++) {
		if (fromSegments[i].kind == 'digit') {
			fromDigits.push(fromSegments[i].digit)
		}
	}

	const toDigitSlotIndices : number[] = []
	for (let i = 0; i < toSegments.length; i++) {
		if (toSegments[i].kind == 'digit') {
			toDigitSlotIndices.push(i)
		}
	}

	const digitCount = toDigitSlotIndices.length
	const alignedFrom : number[] = []
	const alignedTo : number[] = []
	for (let k = 0; k < digitCount; k++) {
		const fromIdx = fromDigits.length - (digitCount - k)
		alignedFrom.push(fromIdx >= 0 ? fromDigits[fromIdx] : 0)
		alignedTo.push(toSegments[toDigitSlotIndices[k]].digit)
	}

	const direction : 1 | -1 = toVal >= fromVal ? 1 : -1

	let firstDiff = -1
	for (let k = 0; k < digitCount; k++) {
		if (alignedFrom[k] != alignedTo[k]) {
			firstDiff = k
			break
		}
	}

	const slots : CountToRollSlot[] = []
	let digitCursor = 0
	for (let i = 0; i < toSegments.length; i++) {
		const seg = toSegments[i]
		if (seg.kind != 'digit') {
			slots.push({
				kind: 'symbol',
				text: seg.text,
				fromDigit: -1,
				toDigit: -1,
				totalSteps: 0,
				direction: direction
			})
			continue
		}

		const k = digitCursor++
		const fDigit = alignedFrom[k]
		const tDigit = alignedTo[k]
		let totalSteps = 0

		if (firstDiff >= 0 && k >= firstDiff) {
			const baseDelta = direction == 1
				? (tDigit - fDigit + 10) % 10
				: (fDigit - tDigit + 10) % 10
			const depth = k - firstDiff
			const extraLoops = depth == 0 ? 0 : Math.min(depth, 2)
			totalSteps = baseDelta + extraLoops * 10
		}

		slots.push({
			kind: 'digit',
			text: seg.text,
			fromDigit: fDigit,
			toDigit: tDigit,
			totalSteps: totalSteps,
			direction: direction
		})
	}

	return slots
}

/**
 * 计算单个滚轮槽在缓动进度 eased ∈ [0, 1] 时的 11 格轨道位置 pos ∈ [0, 10)
 * 终点（eased >= 1）精确收敛至整数 toDigit，避免浮点尾噪。
 */
export function computeRollPosition(slot : CountToRollSlot, easedProgress : number) : number {
	if (slot.kind != 'digit') {
		return 0
	}
	if (slot.totalSteps <= 0 || easedProgress >= 1) {
		return slot.toDigit
	}
	if (easedProgress <= 0) {
		return slot.fromDigit
	}
	const raw = slot.fromDigit + slot.direction * slot.totalSteps * easedProgress
	const mod = ((raw % 10) + 10) % 10
	return mod == 10 ? 0 : mod
}

/** 根据轨道位置与单格高度（px）计算轨道纵向位移（<= 0） */
export function computeRollTranslateY(position : number, cellHeightPx : number) : number {
	if (cellHeightPx <= 0) {
		return 0
	}
	const offset = roundPx(position * cellHeightPx)
	return offset == 0 ? 0 : -offset
}

/** 根据尺寸档位与自定义 fontSize 计算各区域精确像素度量 */
export function resolveCountMetrics(
	size : CountToSize,
	fontSize : number | string | null | undefined,
	bold : boolean,
	screenWidth : number = 375
) : CountToMetrics {
	const safeSize = resolveCountToSize(size)
	const preset = SIZE_METRICS_TABLE[safeSize]
	const customPx = parseLengthToPx(fontSize, screenWidth, false, true)

	let fontSizePx = preset.fontSizePx
	let lineHeightPx = preset.lineHeightPx
	let affixFontSizePx = preset.affixFontSizePx
	let affixLineHeightPx = preset.affixLineHeightPx
	let blockWidthPx = preset.blockWidthPx
	let blockHeightPx = preset.blockHeightPx
	let hasCustomFontSize = false

	if (customPx != null && customPx > 0) {
		hasCustomFontSize = true
		fontSizePx = customPx
		lineHeightPx = Math.max(Math.round(customPx * 1.3), Math.ceil(customPx) + 4)
		affixFontSizePx = Math.max(12, Math.round(customPx * 0.65))
		affixLineHeightPx = Math.max(16, Math.round(affixFontSizePx * 1.35))
		blockWidthPx = Math.max(18, Math.round(customPx * 1.25))
		blockHeightPx = Math.max(lineHeightPx + 6, Math.round(customPx * 1.65))
	}

	const wheelWidthPx = Math.ceil(fontSizePx * (bold ? 0.7 : 0.66))
	const wheelHeightPx = lineHeightPx

	return {
		fontSizePx,
		lineHeightPx,
		affixFontSizePx,
		affixLineHeightPx,
		blockWidthPx,
		blockHeightPx,
		wheelWidthPx,
		wheelHeightPx,
		hasCustomFontSize
	}
}
