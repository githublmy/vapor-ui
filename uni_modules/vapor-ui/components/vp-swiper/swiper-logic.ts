/**
 * vp-swiper 轮播图纯逻辑（跨端一致，可独立回归测试）
 */

import {
	buildBackgroundStyle,
	clampInt,
	clampNumber,
	normalizeLength,
	parseLengthToPx,
	resolveEnum,
	roundPx
} from '../../utils/style'
import type {
	NormalizedSwiperItem,
	SwiperEasingFunction,
	SwiperImageMode,
	SwiperIndicatorPosition,
	SwiperIndicatorType,
	SwiperItemInput,
	SwiperRadius
} from './types'

export const DEFAULT_SWIPER_HEIGHT = '180px'
export const DEFAULT_SWIPER_INTERVAL = 3500
export const MIN_SWIPER_INTERVAL = 500
export const MAX_SWIPER_INTERVAL = 60000
export const DEFAULT_SWIPER_DURATION = 400
export const MAX_SWIPER_DURATION = 3000
export const DEFAULT_SWIPER_CARD_SCALE = 0.9
export const MIN_SWIPER_CARD_SCALE = 0.7
export const MAX_SWIPER_CARD_SCALE = 0.99

const ALLOWED_INDICATOR_TYPES : readonly SwiperIndicatorType[] = ['dot', 'pill', 'line', 'number']
const ALLOWED_INDICATOR_POSITIONS : readonly SwiperIndicatorPosition[] = [
	'bottom',
	'bottom-left',
	'bottom-right',
	'top',
	'top-left',
	'top-right',
	'left',
	'right',
	'outside'
]
const ALLOWED_EASINGS : readonly SwiperEasingFunction[] = [
	'default',
	'linear',
	'easeInCubic',
	'easeOutCubic',
	'easeInOutCubic'
]
const ALLOWED_IMAGE_MODES : readonly SwiperImageMode[] = [
	'scaleToFill',
	'aspectFit',
	'aspectFill',
	'widthFix',
	'heightFix',
	'top',
	'bottom',
	'center',
	'left',
	'right',
	'top left',
	'top right',
	'bottom left',
	'bottom right'
]

const PRESET_RADIUS_MAP : Record<string, string> = {
	none: '0px',
	small: '6px',
	medium: '8px',
	large: '12px'
}

function readStringField(record : Record<string, any>, field : string) : string {
	if (field == '') return ''
	const val = record[field]
	if (typeof val == 'string') {
		return val.trim()
	}
	return ''
}

/** 归一化轮播数据源（兼容字符串数组与结构化对象数组，支持自定义字段名） */
export function normalizeSwiperList(
	list : any,
	keyName : string = 'url',
	titleKey : string = 'title'
) : NormalizedSwiperItem[] {
	if (!Array.isArray(list) || list.length == 0) {
		return []
	}
	const safeKeyName = typeof keyName == 'string' ? keyName.trim() : 'url'
	const safeTitleKey = typeof titleKey == 'string' ? titleKey.trim() : 'title'
	const result : NormalizedSwiperItem[] = []
	const usedKeys = new Set<string>()

	for (let i = 0; i < list.length; i++) {
		const raw : any = list[i]
		if (raw == null) {
			continue
		}
		const idx = result.length
		if (typeof raw == 'string') {
			const url = raw.trim()
			const key = `slide-${idx}`
			usedKeys.add(key)
			result.push({
				key,
				url,
				title: '',
				alt: '',
				badge: '',
				background: '',
				index: idx,
				raw
			})
			continue
		}
		if (typeof raw == 'object') {
			const url =
				readStringField(raw, safeKeyName) ||
				readStringField(raw, 'url') ||
				readStringField(raw, 'image') ||
				readStringField(raw, 'src')
			const title =
				readStringField(raw, safeTitleKey) ||
				readStringField(raw, 'title')
			const alt = readStringField(raw, 'alt') || title
			const badge = readStringField(raw, 'badge')
			const background = readStringField(raw, 'background')

			let baseKey = ''
			if (raw.key != null && String(raw.key).trim() != '') {
				baseKey = String(raw.key).trim()
			} else if (raw.id != null && String(raw.id).trim() != '') {
				baseKey = String(raw.id).trim()
			} else {
				baseKey = `slide-${idx}`
			}
			let key = baseKey
			if (usedKeys.has(key)) {
				key = `${baseKey}-${idx}`
			}
			usedKeys.add(key)

			result.push({
				key,
				url,
				title,
				alt,
				badge,
				background,
				index: idx,
				raw: raw as SwiperItemInput
			})
		}
	}
	return result
}

/** 将索引钳制到合法区间 [0, total - 1]（空列表返回 0） */
export function clampSwiperIndex(raw : any, total : number) : number {
	const safeTotal = typeof total == 'number' && isFinite(total) && total > 0 ? Math.floor(total) : 0
	if (safeTotal <= 1) {
		return 0
	}
	return clampInt(raw, 0, safeTotal - 1, 0, 'floor')
}

/** 计算上一张 / 下一张目标索引，支持 circular 衔接循环与非循环边界夹紧 */
export function stepSwiperIndex(
	current : number,
	delta : number,
	total : number,
	circular : boolean
) : number {
	const safeTotal = typeof total == 'number' && isFinite(total) && total > 0 ? Math.floor(total) : 0
	if (safeTotal <= 1) {
		return 0
	}
	const cur = clampSwiperIndex(current, safeTotal)
	const step = typeof delta == 'number' && isFinite(delta) ? Math.trunc(delta) : 0
	if (step == 0) {
		return cur
	}
	if (circular) {
		return ((cur + step) % safeTotal + safeTotal) % safeTotal
	}
	return clampSwiperIndex(cur + step, safeTotal)
}

/** 归一化轮播容器高度（默认 180px） */
export function resolveSwiperHeight(raw : number | string | null | undefined) : string {
	const len = normalizeLength(raw, {
		allowZero: false,
		allowPercent: true,
		units: 'cross-platform'
	})
	return len != '' ? len : DEFAULT_SWIPER_HEIGHT
}

/** 归一化圆角（预设 none/small/medium/large 或数值/带单位字符串） */
export function resolveSwiperRadius(raw : SwiperRadius | null | undefined) : string {
	if (typeof raw == 'string') {
		const trimmed = raw.trim()
		if (Object.prototype.hasOwnProperty.call(PRESET_RADIUS_MAP, trimmed)) {
			return PRESET_RADIUS_MAP[trimmed]
		}
	}
	const len = normalizeLength(raw as any, {
		allowZero: true,
		allowPercent: true,
		clampNegativeToZero: true,
		units: 'cross-platform'
	})
	return len != '' ? len : PRESET_RADIUS_MAP.medium
}

/** 归一化前后露边距离（原生 swiper 仅接受 px / rpx） */
export function resolveSwiperMargin(raw : number | string | null | undefined) : string {
	const len = normalizeLength(raw, {
		allowZero: true,
		allowPercent: false,
		clampNegativeToZero: true,
		units: 'cross-platform'
	})
	return len != '' ? len : '0px'
}

/** 判断是否启用了前后露边（卡片式轮播） */
export function hasSwiperPeekMargin(previousMargin : string, nextMargin : string) : boolean {
	const prevPx = parseLengthToPx(previousMargin, 375, false, true)
	const nextPx = parseLengthToPx(nextMargin, 375, false, true)
	return (prevPx != null && prevPx > 0) || (nextPx != null && nextPx > 0)
}

/** 归一化滑块间距（px 数值，用于左右/上下卡片留白） */
export function resolveSwiperSpacingPx(
	raw : number | string | null | undefined,
	screenWidth : number = 375
) : number {
	const px = parseLengthToPx(raw, screenWidth, false, true)
	if (px == null || px <= 0) {
		return 0
	}
	return roundPx(px)
}

/** 归一化非激活卡片缩放比例（false / >=1 表示不缩放返回 1；true 返回 0.9；数值钳制到 [0.7, 0.99]） */
export function resolveSwiperCardScale(raw : boolean | number | null | undefined) : number {
	if (raw === true) {
		return DEFAULT_SWIPER_CARD_SCALE
	}
	if (typeof raw == 'number' && isFinite(raw)) {
		if (raw >= 1) {
			return 1
		}
		return roundPx(clampNumber(raw, MIN_SWIPER_CARD_SCALE, MAX_SWIPER_CARD_SCALE, DEFAULT_SWIPER_CARD_SCALE))
	}
	return 1
}

/** 归一化自动播放间隔（500 ~ 60000 ms，默认 3500ms） */
export function resolveSwiperInterval(raw : any) : number {
	return clampInt(raw, MIN_SWIPER_INTERVAL, MAX_SWIPER_INTERVAL, DEFAULT_SWIPER_INTERVAL)
}

/** 归一化切换动画时长（0 ~ 3000 ms，默认 400ms） */
export function resolveSwiperDuration(raw : any) : number {
	return clampInt(raw, 0, MAX_SWIPER_DURATION, DEFAULT_SWIPER_DURATION)
}

/** 归一化指示器类型（默认 pill） */
export function resolveSwiperIndicatorType(raw : any) : SwiperIndicatorType {
	return resolveEnum<SwiperIndicatorType>(raw, ALLOWED_INDICATOR_TYPES, 'pill')
}

/** 归一化指示器位置（横向默认 bottom，纵向未传或传入非法值默认 right） */
export function resolveSwiperIndicatorPosition(
	raw : any,
	vertical : boolean = false
) : SwiperIndicatorPosition {
	if (raw == null || raw === '') {
		return vertical ? 'right' : 'bottom'
	}
	return resolveEnum<SwiperIndicatorPosition>(raw, ALLOWED_INDICATOR_POSITIONS, vertical ? 'right' : 'bottom')
}

/** 归一化缓动曲线 */
export function resolveSwiperEasing(raw : any) : SwiperEasingFunction {
	return resolveEnum<SwiperEasingFunction>(raw, ALLOWED_EASINGS, 'default')
}

/** 归一化图片裁剪模式（默认 aspectFill） */
export function resolveSwiperImageMode(raw : any) : SwiperImageMode {
	return resolveEnum<SwiperImageMode>(raw, ALLOWED_IMAGE_MODES, 'aspectFill')
}

/** 是否展示指示器 */
export function shouldShowSwiperIndicator(
	indicator : boolean,
	total : number,
	hideOnSingle : boolean
) : boolean {
	if (!indicator || total <= 0) {
		return false
	}
	if (hideOnSingle && total <= 1) {
		return false
	}
	return true
}

/** 是否允许衔接循环（至少 2 张时才开启，避免单图异常滚动） */
export function shouldEnableSwiperCircular(circular : boolean, total : number) : boolean {
	return circular === true && total > 1
}

/** 是否允许自动播放（至少 2 张时才开启） */
export function shouldEnableSwiperAutoplay(autoplay : boolean, total : number) : boolean {
	return autoplay === true && total > 1
}

/** 计算左右切换箭头是否处于首尾禁用态 */
export function buildSwiperArrowDisabled(
	current : number,
	total : number,
	circular : boolean
) : { prevDisabled : boolean; nextDisabled : boolean } {
	if (total <= 1) {
		return { prevDisabled: true, nextDisabled: true }
	}
	if (circular) {
		return { prevDisabled: false, nextDisabled: false }
	}
	const cur = clampSwiperIndex(current, total)
	return {
		prevDisabled: cur <= 0,
		nextDisabled: cur >= total - 1
	}
}

/** 构建外层视口样式（包含高度、圆角与背景） */
export function buildSwiperViewportStyle(opts : {
	height : string
	radius : string
	peekMode : boolean
	background : string
}) : string {
	const parts : string[] = [`height:${opts.height};`]
	if (!opts.peekMode && opts.radius != '') {
		parts.push(`border-radius:${opts.radius};`)
	}
	const bgStyle = buildBackgroundStyle(opts.background)
	if (bgStyle != '') {
		parts.push(bgStyle)
	}
	return parts.join('')
}

/** 构建单个滑块内层卡片样式（间距、圆角、背景与 3D 卡片缩放） */
export function buildSwiperSlideStyle(opts : {
	spacingPx : number
	vertical : boolean
}) : string {
	if (opts.spacingPx <= 0) {
		return ''
	}
	const half = roundPx(opts.spacingPx / 2)
	if (opts.vertical) {
		return `padding-top:${half}px;padding-bottom:${half}px;`
	}
	return `padding-left:${half}px;padding-right:${half}px;`
}

export function buildSwiperCardStyle(opts : {
	radius : string
	peekMode : boolean
	spacingPx : number
	cardScale : number
	active : boolean
	itemBackground : string
}) : string {
	const parts : string[] = []
	if ((opts.peekMode || opts.spacingPx > 0 || opts.cardScale < 1) && opts.radius != '') {
		parts.push(`border-radius:${opts.radius};`)
	}
	if (opts.cardScale < 1) {
		const s = opts.active ? 1 : opts.cardScale
		const o = opts.active ? 1 : 0.86
		parts.push(`transform:scale(${s});opacity:${o};`)
	}
	const bg = buildBackgroundStyle(opts.itemBackground)
	if (bg != '') {
		parts.push(bg)
	}
	return parts.join('')
}
