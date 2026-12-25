/**
 * vp-notice-bar 通告栏纯逻辑工具（无 DOM / uni 依赖，便于跨端与 Node 单元测试复用）
 *
 * 集中处理：
 *   1. 语义类型、方向、模式、滚动策略与文本/数组入参归一化；
 *   2. 跑马灯速度、首轮延迟、溢出判定、时长计算与原地暂停线性插值；
 *   3. 纵向轮播克隆轨道、步进高度与切换间隔归一化；
 *   4. 右侧图标推导与根节点/文字内联样式拼装。
 */

import {
	buildBackgroundStyle,
	clampNumber,
	normalizeLength,
	parseLengthToPx,
	resolveEnum,
	roundPx
} from '../../utils/style'
import type {
	NoticeBarDirection,
	NoticeBarMode,
	NoticeBarScrollable,
	NoticeBarType
} from './types'

export const NOTICE_BAR_TYPES : readonly NoticeBarType[] = [
	'warning',
	'primary',
	'success',
	'danger',
	'info'
]

export const NOTICE_BAR_DIRECTIONS : readonly NoticeBarDirection[] = ['horizontal', 'vertical']
export const NOTICE_BAR_MODES : readonly NoticeBarMode[] = ['', 'closeable', 'link']

export const DEFAULT_NOTICE_BAR_SPEED = 60
export const MIN_NOTICE_BAR_SPEED = 10
export const MAX_NOTICE_BAR_SPEED = 1000
export const DEFAULT_NOTICE_BAR_DELAY = 1000
export const DEFAULT_NOTICE_BAR_INTERVAL = 3000
export const MIN_NOTICE_BAR_INTERVAL = 500
export const DEFAULT_NOTICE_BAR_DURATION = 360
export const DEFAULT_NOTICE_BAR_LINE_HEIGHT = 20
export const DEFAULT_NOTICE_BAR_SEPARATOR = '   '
export const DEFAULT_MARQUEE_SEAMLESS_GAP = 48

/** 归一化语义类型（默认 warning） */
export function resolveNoticeBarType(raw : any) : NoticeBarType {
	return resolveEnum<NoticeBarType>(raw, NOTICE_BAR_TYPES, 'warning')
}

/** 归一化滚动方向（默认 horizontal） */
export function resolveNoticeBarDirection(raw : any) : NoticeBarDirection {
	return resolveEnum<NoticeBarDirection>(raw, NOTICE_BAR_DIRECTIONS, 'horizontal')
}

/** 归一化右侧模式（默认空串） */
export function resolveNoticeBarMode(raw : any) : NoticeBarMode {
	return resolveEnum<NoticeBarMode>(raw, NOTICE_BAR_MODES, '')
}

/** 归一化滚动策略：boolean 原样保留，'auto' 或未传均归为 'auto' */
export function resolveNoticeBarScrollable(raw : any) : NoticeBarScrollable {
	if (raw === true || raw === false) {
		return raw
	}
	if (typeof raw == 'string') {
		const trimmed = raw.trim().toLowerCase()
		if (trimmed == 'true') {
			return true
		}
		if (trimmed == 'false') {
			return false
		}
	}
	return 'auto'
}

/** 清洗通告文案为非空字符串数组（不生成任何占位符） */
export function normalizeNoticeBarItems(raw : string | string[] | null | undefined) : string[] {
	if (raw == null) {
		return []
	}
	if (Array.isArray(raw)) {
		const list : string[] = []
		for (let i = 0; i < raw.length; i++) {
			const item = raw[i]
			if (item != null) {
				const text = String(item).trim()
				if (text != '') {
					list.push(text)
				}
			}
		}
		return list
	}
	const single = String(raw).trim()
	return single != '' ? [single] : []
}

/** 横向模式下将单条或数组通告合并为展示字符串 */
export function joinNoticeBarHorizontalText(
	raw : string | string[] | null | undefined,
	separator : string = DEFAULT_NOTICE_BAR_SEPARATOR
) : string {
	const items = normalizeNoticeBarItems(raw)
	if (items.length == 0) {
		return ''
	}
	if (items.length == 1) {
		return items[0]
	}
	const sep = separator != null && separator != '' ? String(separator) : DEFAULT_NOTICE_BAR_SEPARATOR
	return items.join(sep)
}

/** 归一化横向滚动速率（px/s） */
export function normalizeNoticeBarSpeed(raw : any) : number {
	if (typeof raw != 'number' || !isFinite(raw) || raw <= 0) {
		return DEFAULT_NOTICE_BAR_SPEED
	}
	return clampNumber(raw, MIN_NOTICE_BAR_SPEED, MAX_NOTICE_BAR_SPEED, DEFAULT_NOTICE_BAR_SPEED)
}

/** 归一化横向首轮延迟（ms，允许 0） */
export function normalizeNoticeBarDelay(raw : any) : number {
	if (typeof raw != 'number' || !isFinite(raw)) {
		return DEFAULT_NOTICE_BAR_DELAY
	}
	return raw <= 0 ? 0 : Math.round(raw)
}

/** 归一化纵向轮播间隔（ms，最低 500ms 防止过快闪烁） */
export function normalizeNoticeBarInterval(raw : any) : number {
	if (typeof raw != 'number' || !isFinite(raw) || raw <= 0) {
		return DEFAULT_NOTICE_BAR_INTERVAL
	}
	const value = Math.round(raw)
	return value < MIN_NOTICE_BAR_INTERVAL ? MIN_NOTICE_BAR_INTERVAL : value
}

/** 归一化纵向切换动画时长（ms，不超过轮播间隔减 80ms 以留出停顿余量） */
export function normalizeNoticeBarDuration(raw : any, intervalMs : number = DEFAULT_NOTICE_BAR_INTERVAL) : number {
	const safeInterval = normalizeNoticeBarInterval(intervalMs)
	const maxDuration = Math.max(0, safeInterval - 80)
	if (typeof raw != 'number' || !isFinite(raw)) {
		return Math.min(DEFAULT_NOTICE_BAR_DURATION, maxDuration)
	}
	if (raw <= 0) {
		return 0
	}
	return Math.min(Math.round(raw), maxDuration)
}

/**
 * 判断横向模式下是否应处于多行换行形态：
 * 开启 wrapable 且未显式强制 scrollable=true 时生效。
 */
export function isNoticeBarWrapableMode(
	direction : NoticeBarDirection,
	wrapable : boolean,
	scrollable : NoticeBarScrollable
) : boolean {
	return direction == 'horizontal' && wrapable === true && scrollable !== true
}

/**
 * 判断横向跑马灯是否应启动滚动：
 *   - 折行或禁用滚动时返回 false；
 *   - 容器/内容任一宽度无效时返回 false；
 *   - scrollable === true 时强制滚动；
 *   - scrollable === 'auto' 时仅当内容宽度超出容器宽度 1px 以上才滚动。
 */
export function shouldStartMarquee(
	scrollable : NoticeBarScrollable,
	wrapWidth : number,
	contentWidth : number,
	wrapable : boolean = false
) : boolean {
	if (wrapable && scrollable !== true) {
		return false
	}
	if (scrollable === false) {
		return false
	}
	if (!isFinite(wrapWidth) || !isFinite(contentWidth) || wrapWidth <= 0 || contentWidth <= 0) {
		return false
	}
	if (scrollable === true) {
		return true
	}
	return contentWidth > wrapWidth + 1
}

/** 根据像素距离与速率（px/s）计算线性过渡时长（ms） */
export function computeMarqueeDurationMs(distancePx : number, speedPxPerSec : number) : number {
	if (!isFinite(distancePx) || distancePx <= 0) {
		return 0
	}
	const speed = normalizeNoticeBarSpeed(speedPxPerSec)
	const ms = Math.round((distancePx / speed) * 1000)
	return ms < 100 ? 100 : ms
}

/**
 * 计算双份无缝跑马灯两段文本之间的尾随间隔（px）：
 *   - 超长文本使用固定 48px 呼吸间距；
 *   - 短文本强制滚动时补足视口余量，避免两段文案同时挤在视口内。
 */
export function computeMarqueeSeamlessGap(wrapWidth : number, contentWidth : number) : number {
	if (!isFinite(wrapWidth) || !isFinite(contentWidth) || wrapWidth <= 0 || contentWidth <= 0) {
		return DEFAULT_MARQUEE_SEAMLESS_GAP
	}
	const extra = Math.round(wrapWidth - contentWidth) + DEFAULT_MARQUEE_SEAMLESS_GAP
	return extra > DEFAULT_MARQUEE_SEAMLESS_GAP ? extra : DEFAULT_MARQUEE_SEAMLESS_GAP
}

/** 计算单轮跑马灯总位移距离（px） */
export function computeMarqueeCycleDistance(
	wrapWidth : number,
	contentWidth : number,
	seamless : boolean
) : number {
	if (!isFinite(contentWidth) || contentWidth <= 0) {
		return 0
	}
	if (seamless) {
		return roundPx(contentWidth + computeMarqueeSeamlessGap(wrapWidth, contentWidth))
	}
	const safeWrap = isFinite(wrapWidth) && wrapWidth > 0 ? wrapWidth : 0
	return roundPx(safeWrap + contentWidth)
}

/**
 * 计算线性跑马灯原地暂停时的瞬时位移（px）：
 * 按已流逝时间比例在 [fromPx, toPx] 间线性插值，并夹紧到区间内。
 */
export function interpolateMarqueeOffset(
	fromPx : number,
	toPx : number,
	elapsedMs : number,
	durationMs : number
) : number {
	if (!isFinite(fromPx) || !isFinite(toPx)) {
		return 0
	}
	if (!isFinite(durationMs) || durationMs <= 0) {
		return roundPx(toPx)
	}
	const ratio = clampNumber(elapsedMs / durationMs, 0, 1, 0)
	return roundPx(fromPx + (toPx - fromPx) * ratio)
}

/**
 * 构造纵向轮播渲染轨道：
 * 仅在允许滚动且有效条目数 >= 2 时在末尾追加第 0 项副本，实现无缝向上循环。
 */
export function buildVerticalTrackItems(items : string[], allowScroll : boolean) : string[] {
	if (items.length == 0) {
		return []
	}
	if (allowScroll && items.length >= 2) {
		return items.concat([items[0]])
	}
	return items.slice()
}

/** 推导纵向单条高度（px），未指定字号时对齐默认 20px 行高 */
export function resolveVerticalItemHeightPx(
	fontSizeRaw : number | string | null | undefined,
	windowWidth : number = 375
) : number {
	if (fontSizeRaw == null || fontSizeRaw === '') {
		return DEFAULT_NOTICE_BAR_LINE_HEIGHT
	}
	const px = parseLengthToPx(fontSizeRaw, windowWidth)
	if (px == null || !isFinite(px) || px <= 0) {
		return DEFAULT_NOTICE_BAR_LINE_HEIGHT
	}
	return Math.max(DEFAULT_NOTICE_BAR_LINE_HEIGHT, Math.round(px * 1.5))
}

/** 推导右侧展示图标名称（显式 rightIcon 优先，其次按 mode 决定） */
export function resolveRightIconName(mode : NoticeBarMode, rightIcon : string) : string {
	const custom = rightIcon != null ? String(rightIcon).trim() : ''
	if (custom != '') {
		return custom
	}
	if (mode == 'closeable') {
		return 'close'
	}
	if (mode == 'link') {
		return 'right'
	}
	return ''
}

/** 拼装通告栏根节点内联样式（背景色/三参数渐变与自定义圆角） */
export function buildNoticeBarRootStyle(options : {
	bgColor : string
	radiusCss : string
}) : string {
	const parts : string[] = []
	const bg = options.bgColor.trim()
	if (bg != '') {
		parts.push(buildBackgroundStyle(bg))
	}
	if (options.radiusCss != '') {
		parts.push(`border-radius:${options.radiusCss};`)
	}
	return parts.join('')
}

/** 拼装通告栏文字节点内联样式 */
export function buildNoticeBarTextStyle(options : {
	color : string
	fontSizeCss : string
	lineHeightPx? : number
}) : string {
	const parts : string[] = []
	const color = options.color.trim()
	if (color != '') {
		parts.push(`color:${color};`)
	}
	if (options.fontSizeCss != '') {
		parts.push(`font-size:${options.fontSizeCss};`)
	}
	if (options.lineHeightPx != null && isFinite(options.lineHeightPx) && options.lineHeightPx > 0) {
		parts.push(`line-height:${Math.round(options.lineHeightPx)}px;`)
	}
	return parts.join('')
}

/** 归一化自定义圆角（允许 0，禁止百分比） */
export function resolveNoticeBarRadius(raw : number | string | null | undefined) : string {
	return normalizeLength(raw, { allowZero: true, allowPercent: false, clampNegativeToZero: true })
}
