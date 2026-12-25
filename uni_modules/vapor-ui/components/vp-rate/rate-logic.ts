/**
 * vp-rate 纯逻辑模块（数值归一化、半星/小数填充计算、触点坐标反算、分级颜色与文案映射）
 */

import { clampInt, parseLengthToPx, roundPx } from '../../utils/style'
import type { RateColors, RateSize, RateSizePreset, RateStarItem } from './types'

export const RATE_MIN_COUNT = 1
export const RATE_MAX_COUNT = 20

let rateUidSeed = 0

/** 生成全局唯一实例编号（模块级递增，保证同页多实例小程序 DOM id 唯一） */
export function nextRateUid() : number {
	rateUidSeed += 1
	return rateUidSeed
}

export const RATE_SIZE_PX : Record<RateSizePreset, number> = {
	mini: 16,
	small: 20,
	medium: 24,
	large: 32
}

/** 归一化星星总数（1 ~ 20） */
export function resolveRateCount(raw : any, fallback : number = 5) : number {
	return clampInt(raw, RATE_MIN_COUNT, RATE_MAX_COUNT, fallback, 'floor')
}

/** 解析星星尺寸为像素值 */
export function resolveRateSizePx(raw : RateSize | null | undefined, screenWidth : number = 375) : number {
	if (typeof raw == 'string' && Object.prototype.hasOwnProperty.call(RATE_SIZE_PX, raw)) {
		return RATE_SIZE_PX[raw as RateSizePreset]
	}
	const px = parseLengthToPx(raw, screenWidth, false, true)
	if (px != null && px > 0) {
		return px
	}
	return RATE_SIZE_PX.medium
}

/** 解析星间距为像素值（允许 0） */
export function resolveRateGutterPx(raw : number | string | null | undefined, screenWidth : number = 375) : number {
	const px = parseLengthToPx(raw, screenWidth, false, true)
	if (px != null && px >= 0) {
		return px
	}
	return 6
}

/**
 * 归一化评分值：
 *   - 钳制到 [0, count]；
 *   - 交互态下按 allowHalf 规整为 0.5 或 1 的整数倍；
 *   - 只读态（preserveDecimal=true）保留最多两位小数，便于展示如 3.7、4.3 等平均分。
 */
export function normalizeRateValue(
	raw : any,
	count : number,
	allowHalf : boolean = false,
	preserveDecimal : boolean = false
) : number {
	const safeCount = resolveRateCount(count, 5)
	const num = typeof raw == 'number' ? raw : Number(raw)
	if (!isFinite(num) || num <= 0) {
		return 0
	}
	const clamped = Math.min(safeCount, Math.max(0, num))
	if (preserveDecimal) {
		return roundPx(clamped)
	}
	if (allowHalf) {
		return Math.round(clamped * 2) / 2
	}
	return Math.round(clamped)
}

/** 计算单颗星（1-based index）的激活填充百分比（0 ~ 100） */
export function resolveStarFillPercent(value : number, starIndex : number) : number {
	if (!isFinite(value) || value <= starIndex - 1) {
		return 0
	}
	if (value >= starIndex) {
		return 100
	}
	return roundPx((value - (starIndex - 1)) * 100)
}

/** 生成全部星星渲染描述符 */
export function buildRateStars(value : number, count : number) : RateStarItem[] {
	const safeCount = resolveRateCount(count, 5)
	const list : RateStarItem[] = []
	for (let i = 1; i <= safeCount; i++) {
		const fillPercent = resolveStarFillPercent(value, i)
		list.push({
			index: i,
			fillPercent,
			active: fillPercent > 0
		})
	}
	return list
}

/**
 * 根据触点相对整排星星容器左边缘的偏移量反算评分值：
 *   - 支持 allowHalf 精确区分左/右半星；
 *   - 开启 clearable 且拖出最左边缘一定距离时支持归 0；
 *   - 保证返回值严格在 [0, count] 且符合步进精度。
 */
export function computeRateFromOffset(options : {
	relX : number
	count : number
	sizePx : number
	gutterPx : number
	allowHalf : boolean
	clearable? : boolean
}) : number {
	const count = resolveRateCount(options.count, 5)
	const size = options.sizePx > 0 ? options.sizePx : RATE_SIZE_PX.medium
	const gutter = options.gutterPx >= 0 ? options.gutterPx : 6
	const stride = size + gutter
	const relX = isFinite(options.relX) ? options.relX : 0

	if (relX <= 0) {
		if (options.clearable === true && relX < -size * 0.25) {
			return 0
		}
		return options.allowHalf ? 0.5 : 1
	}

	const totalWidth = count * size + (count - 1) * gutter
	if (relX >= totalWidth) {
		return count
	}

	const idx = Math.min(count - 1, Math.max(0, Math.floor(relX / stride)))
	const localX = relX - idx * stride

	if (options.allowHalf) {
		if (localX <= size * 0.5) {
			return idx + 0.5
		}
		return idx + 1
	}
	return idx + 1
}

/** 处理点击选中与 clearable 二次点击清零逻辑 */
export function resolveRateClickValue(
	currentValue : number,
	targetValue : number,
	clearable : boolean
) : number {
	if (clearable && currentValue == targetValue) {
		return 0
	}
	return targetValue
}

/**
 * 根据当前分值从 colors 映射中解析激活颜色：
 *   - 支持 string[]：按 count 均分映射到数组索引（向上取整），空数组返回 fallbackColor；
 *   - 支持 Record<number, string>：升序匹配第一个 key >= value 的颜色，超出则取最大 key 的颜色。
 */
export function resolveRateActiveColor(
	value : number,
	count : number,
	colors : RateColors | null | undefined,
	fallbackColor : string = ''
) : string {
	const safeFallback = typeof fallbackColor == 'string' ? fallbackColor.trim() : ''
	if (colors == null || value <= 0) {
		return safeFallback
	}
	const safeCount = resolveRateCount(count, 5)

	if (Array.isArray(colors)) {
		const valid = colors.filter((c) => typeof c == 'string' && c.trim() != '')
		if (valid.length == 0) {
			return safeFallback
		}
		const ratio = Math.min(1, Math.max(0, value / safeCount))
		const idx = Math.min(valid.length - 1, Math.max(0, Math.ceil(ratio * valid.length) - 1))
		return valid[idx].trim()
	}

	if (typeof colors == 'object') {
		const entries : Array<{ threshold : number; color : string }> = []
		const keys = Object.keys(colors)
		for (let i = 0; i < keys.length; i++) {
			const k = Number(keys[i])
			const c = (colors as Record<string, any>)[keys[i]]
			if (isFinite(k) && typeof c == 'string' && c.trim() != '') {
				entries.push({ threshold: k, color: c.trim() })
			}
		}
		if (entries.length == 0) {
			return safeFallback
		}
		entries.sort((a, b) => a.threshold - b.threshold)
		for (let i = 0; i < entries.length; i++) {
			if (value <= entries[i].threshold) {
				return entries[i].color
			}
		}
		return entries[entries.length - 1].color
	}

	return safeFallback
}

/** 解析右侧辅助展示文案（texts 优先，其次 showScore + scoreTemplate） */
export function resolveRateDisplayText(options : {
	value : number
	texts? : string[] | null
	showScore? : boolean
	scoreTemplate? : string
}) : string {
	const val = isFinite(options.value) ? options.value : 0
	if (Array.isArray(options.texts) && options.texts.length > 0) {
		if (val <= 0) {
			return ''
		}
		const idx = Math.min(options.texts.length - 1, Math.max(0, Math.ceil(val) - 1))
		const label = options.texts[idx]
		return typeof label == 'string' ? label : ''
	}
	if (options.showScore === true) {
		const tpl =
			typeof options.scoreTemplate == 'string' && options.scoreTemplate != ''
				? options.scoreTemplate
				: '{value}'
		return tpl.replace(/\{value\}/g, String(val))
	}
	return ''
}
