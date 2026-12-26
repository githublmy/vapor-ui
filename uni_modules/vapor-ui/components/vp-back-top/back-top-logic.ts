/**
 * vp-back-top 回到顶部纯逻辑模块（无 DOM / uni 依赖，便于跨端与 Node 回归测试复用）
 *
 * 集中处理：
 *   1. 属性枚举、阈值、目标位置、滚动时长与层级归一化；
 *   2. 偏移量（px / rpx）解析与视口快照归一化；
 *   3. 自动 / 受控 / 内联模式下的按钮显隐判定；
 *   4. 固定悬浮外壳定位样式（含底部安全区避让与 Android 阴影留边补偿）；
 *   5. 自定义背景色 / 三参数渐变内联样式拼装。
 */

import {
	buildBackgroundStyle,
	clampInt,
	isGradientBackground,
	parseLengthToPx,
	resolveEnum,
	resolveZIndex,
	roundPx,
	VP_Z_INDEX
} from '../../utils/style'
import type {
	BackTopShape,
	BackTopSize,
	BackTopType,
	BackTopViewport
} from './types'

export { roundPx }

export const DEFAULT_BACK_TOP_OFFSET = 400
export const DEFAULT_BACK_TOP_TARGET_TOP = 0
export const DEFAULT_BACK_TOP_DURATION = 300
export const MAX_BACK_TOP_DURATION = 3000
export const DEFAULT_BACK_TOP_RIGHT = 16
export const DEFAULT_BACK_TOP_BOTTOM = 24
export const DEFAULT_BACK_TOP_Z_INDEX = VP_Z_INDEX.floating
/** 固定外层透明壳留边（px），用于完整包裹 box-shadow 避免 Android 透明过渡期裁切阴影 */
export const BACK_TOP_SHELL_PADDING = 16

const VALID_TYPES : readonly BackTopType[] = ['default', 'primary', 'dark']
const VALID_SIZES : readonly BackTopSize[] = ['small', 'medium', 'large']
const VALID_SHAPES : readonly BackTopShape[] = ['circle', 'square']

/** 纯图标形态各尺寸档位对应的图标字号（px） */
export const BACK_TOP_ICON_SIZE_PX : Record<BackTopSize, number> = {
	small: 18,
	medium: 20,
	large: 24
}

/** 含文案形态各尺寸档位对应的图标字号（px） */
export const BACK_TOP_COMPACT_ICON_SIZE_PX : Record<BackTopSize, number> = {
	small: 14,
	medium: 16,
	large: 18
}

/** 归一化主题风格 */
export function resolveBackTopType(raw : any) : BackTopType {
	return resolveEnum<BackTopType>(raw, VALID_TYPES, 'default')
}

/** 归一化尺寸档位 */
export function resolveBackTopSize(raw : any) : BackTopSize {
	return resolveEnum<BackTopSize>(raw, VALID_SIZES, 'medium')
}

/** 归一化形状 */
export function resolveBackTopShape(raw : any) : BackTopShape {
	return resolveEnum<BackTopShape>(raw, VALID_SHAPES, 'circle')
}

/** 归一化触发显示的滚动距离阈值（px，允许 0 表示始终显示，负数钳制为 0，非法值回退 400） */
export function resolveBackTopOffset(raw : any) : number {
	if (typeof raw != 'number' || !isFinite(raw)) {
		return DEFAULT_BACK_TOP_OFFSET
	}
	return raw <= 0 ? 0 : roundPx(raw)
}

/** 归一化回顶目标滚动位置（px，负数或非法值回退 0） */
export function resolveBackTopTargetTop(raw : any) : number {
	if (typeof raw != 'number' || !isFinite(raw) || raw <= 0) {
		return DEFAULT_BACK_TOP_TARGET_TOP
	}
	return roundPx(raw)
}

/** 归一化滚动动画时长（ms，0 表示立即跳转，上限 3000ms） */
export function resolveBackTopDuration(raw : any, fallback : number = DEFAULT_BACK_TOP_DURATION) : number {
	return clampInt(raw, 0, MAX_BACK_TOP_DURATION, fallback, 'round')
}

/** 归一化悬浮层级 z-index */
export function resolveBackTopZIndex(raw : any, fallback : number = DEFAULT_BACK_TOP_Z_INDEX) : number {
	return resolveZIndex(raw, fallback, 'round')
}

/** 归一化当前滚动距离（处理 iOS 下拉回弹负值与非法值） */
export function normalizeBackTopScrollTop(raw : any) : number {
	if (typeof raw != 'number' || !isFinite(raw) || raw <= 0) {
		return 0
	}
	return roundPx(raw)
}

/** 解析偏移长度到 px（支持数字、px 与 rpx，非法值回退 fallback） */
export function parseBackTopPx(raw : any, fallback : number, windowWidth : number = 375) : number {
	const px = parseLengthToPx(raw, windowWidth, false, true)
	return px != null ? px : fallback
}

/** 解析可选偏移长度（如 left），空串或非法值返回 null 表示未启用 */
export function parseOptionalBackTopPx(raw : any, windowWidth : number = 375) : number | null {
	return parseLengthToPx(raw, windowWidth, false, true)
}

/** 规范化视口快照 */
export function normalizeBackTopViewport(raw : Partial<BackTopViewport> | null | undefined) : BackTopViewport {
	const windowWidth =
		raw != null && typeof raw.windowWidth == 'number' && isFinite(raw.windowWidth) && raw.windowWidth > 0
			? roundPx(raw.windowWidth)
			: 375
	const safeBottom =
		raw != null && typeof raw.safeBottom == 'number' && isFinite(raw.safeBottom) && raw.safeBottom > 0
			? roundPx(raw.safeBottom)
			: 0
	return {
		windowWidth,
		safeBottom
	}
}

/**
 * 计算按钮当前是否应当展示：
 *   1. 外部显式传入布尔值 visible 时完全由外部受控；
 *   2. 内联模式（fixed=false）且未绑定外部 scrollTop 时默认始终可见；
 *   3. 固定模式或绑定外部 scrollTop 时，回顶动画锁定期间先隐藏防闪现，其余按 scrollTop >= offset 判定。
 */
export function computeBackTopVisible(options : {
	visibleOverride : boolean | null | undefined
	fixed : boolean
	hasExternalScrollTop : boolean
	scrollTop : number
	offset : number
	scrollBackLocked : boolean
}) : boolean {
	if (typeof options.visibleOverride == 'boolean') {
		return options.visibleOverride
	}
	if (!options.fixed && !options.hasExternalScrollTop) {
		return true
	}
	if (options.scrollBackLocked) {
		return false
	}
	const safeScroll = normalizeBackTopScrollTop(options.scrollTop)
	const safeOffset = resolveBackTopOffset(options.offset)
	return safeScroll >= safeOffset
}

/** 拼装固定悬浮外壳定位样式（自动叠加底部安全区并扣除阴影留边补偿） */
export function buildBackTopWrapStyle(options : {
	fixed : boolean
	zIndex : number
	rightPx : number
	leftPx : number | null
	bottomPx : number
	safeBottom : number
	safeAreaInsetBottom : boolean
	shellPadding? : number
}) : string {
	if (!options.fixed) {
		return ''
	}
	const pad = options.shellPadding != null && isFinite(options.shellPadding) && options.shellPadding >= 0
		? roundPx(options.shellPadding)
		: BACK_TOP_SHELL_PADDING
	const safeExtra = options.safeAreaInsetBottom && isFinite(options.safeBottom) && options.safeBottom > 0
		? roundPx(options.safeBottom)
		: 0
	const bottomVal = roundPx(Math.max(0, options.bottomPx) + safeExtra - pad)
	const parts : string[] = [
		`z-index: ${resolveBackTopZIndex(options.zIndex)};`,
		`bottom: ${bottomVal}px;`
	]
	if (options.leftPx != null && isFinite(options.leftPx) && options.leftPx >= 0) {
		parts.push(`left: ${roundPx(options.leftPx - pad)}px;`)
	} else {
		parts.push(`right: ${roundPx(Math.max(0, options.rightPx) - pad)}px;`)
	}
	return parts.join(' ')
}

/** 拼装按钮自定义背景内联样式（兼容纯色与三参数 linear-gradient） */
export function buildBackTopBtnStyle(background : string) : string {
	const bg = typeof background == 'string' ? background.trim() : ''
	if (bg == '') {
		return ''
	}
	if (isGradientBackground(bg)) {
		return `${buildBackgroundStyle(bg)} border-color: transparent;`
	}
	return `${buildBackgroundStyle(bg)} border-color: ${bg};`
}
