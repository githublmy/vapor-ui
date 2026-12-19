/**
 * vp-navbar 导航栏纯逻辑与样式计算工具
 *
 * 与 Vue / uni 运行时完全解耦，便于单元测试并在 App / Web / 微信小程序三端保持一致行为。
 */

import { normalizeSize } from '../../utils/style'
import type {
	NavbarCapsuleRect,
	NavbarHomeOpenType,
	NavbarMetrics,
	NavbarTitleAlign
} from './types'

/** 默认导航主体高度（px） */
export const DEFAULT_NAVBAR_HEIGHT = 44

/** 默认固定定位层级（低于 Web tabBar 998 与 vp-overlay 9995，与 vp-safe-area 对齐） */
export const DEFAULT_NAVBAR_Z_INDEX = 900

/** 默认沉浸滚动阈值（px） */
export const DEFAULT_NAVBAR_SCROLL_THRESHOLD = 120

/** 默认毛玻璃模糊半径（px） */
export const DEFAULT_NAVBAR_BLUR_PX = 12

/** 小程序胶囊左侧额外呼吸间距（px） */
export const DEFAULT_CAPSULE_GAP = 8

/** 标题对齐方式归一化 */
export function resolveNavbarTitleAlign(raw : NavbarTitleAlign | string | null | undefined) : NavbarTitleAlign {
	return raw == 'left' ? 'left' : 'center'
}

/** 首页跳转方式归一化 */
export function resolveNavbarHomeOpenType(raw : NavbarHomeOpenType | string | null | undefined) : NavbarHomeOpenType {
	if (raw == 'switchTab' || raw == 'redirectTo') {
		return raw
	}
	return 'reLaunch'
}

/** zIndex 归一化 */
export function resolveNavbarZIndex(raw : number | null | undefined, fallback : number = DEFAULT_NAVBAR_Z_INDEX) : number {
	if (typeof raw == 'number' && isFinite(raw)) {
		return Math.round(raw)
	}
	return fallback
}

/** 返回层数 delta 归一化（至少 1） */
export function resolveNavbarBackDelta(raw : number | null | undefined) : number {
	if (typeof raw == 'number' && isFinite(raw) && raw >= 1) {
		return Math.floor(raw)
	}
	return 1
}

/**
 * 归一化非负长度属性：
 *   - 支持数字（按 px）、纯数字字符串、px / rpx / upx / var() / env()；
 *   - allowZero=true 时允许 0（输出 '0px'），负数钳制为 '0px'；
 *   - 拒绝非法百分比或嵌套 var()，保障 App 蒸汽模式零编译与运行时异常。
 */
export function normalizeNavbarLength(
	raw : number | string | null | undefined,
	options : { allowZero? : boolean; allowPercent? : boolean; clampNegativeToZero? : boolean } = {}
) : string {
	const allowZero = options.allowZero === true
	const allowPercent = options.allowPercent === true
	const clampNegativeToZero = options.clampNegativeToZero === true

	if (raw == null) {
		return ''
	}
	if (typeof raw == 'number') {
		if (!isFinite(raw)) return ''
		if (raw < 0) return clampNegativeToZero && allowZero ? '0px' : ''
		if (raw == 0) return allowZero ? '0px' : ''
		return `${Math.round(raw * 100) / 100}px`
	}
	if (typeof raw != 'string') {
		return ''
	}
	const text = raw.trim()
	if (text == '') {
		return ''
	}
	// 拒绝嵌套 var(...) / env(...) 及 calc(...)
	if (/calc\s*\(/i.test(text)) {
		return ''
	}
	if (/^(var|env)\(/i.test(text)) {
		const inner = text.slice(text.indexOf('(') + 1, -1)
		if (/\b(?:var|env)\s*\(/i.test(inner)) {
			return ''
		}
		return /^(var|env)\([^()]+\)$/i.test(text) ? text : ''
	}
	if (/^[+-]?(\d+(\.\d+)?|\.\d+)$/.test(text)) {
		const num = parseFloat(text)
		if (!isFinite(num)) return ''
		if (num < 0) return clampNegativeToZero && allowZero ? '0px' : ''
		if (num == 0) return allowZero ? '0px' : ''
		return `${Math.round(num * 100) / 100}px`
	}
	const matched = /^([+-]?(?:\d+(?:\.\d+)?|\.\d+))(px|rpx|upx|%)$/i.exec(text)
	if (matched == null) {
		return ''
	}
	const unit = matched[2].toLowerCase()
	if (unit == '%' && !allowPercent) {
		return ''
	}
	const num = parseFloat(matched[1])
	if (!isFinite(num)) return ''
	if (num < 0) return clampNegativeToZero && allowZero ? `0${unit == '%' ? 'px' : unit}` : ''
	if (num == 0) return allowZero ? `0${unit == '%' ? 'px' : unit}` : ''
	return `${Math.round(num * 100) / 100}${unit}`
}

/**
 * 解析纯 px 数值（供高度估算与 metrics 统计使用；非纯数字/px 单位时回退 fallback）
 */
export function parseNavbarPx(raw : number | string | null | undefined, fallback : number) : number {
	if (typeof raw == 'number' && isFinite(raw) && raw >= 0) {
		return Math.round(raw * 100) / 100
	}
	if (typeof raw == 'string') {
		const text = raw.trim()
		if (/^(\d+(\.\d+)?|\.\d+)(px)?$/i.test(text)) {
			const num = parseFloat(text)
			if (isFinite(num) && num >= 0) {
				return Math.round(num * 100) / 100
			}
		}
	}
	return fallback
}

/**
 * 解析导航主体高度 CSS 值（默认 44px）
 */
export function resolveNavbarBarHeightCss(raw : number | string | null | undefined) : string {
	const normalized = normalizeNavbarLength(raw, {
		allowZero: false,
		allowPercent: false
	})
	return normalized != '' ? normalized : `${DEFAULT_NAVBAR_HEIGHT}px`
}

/**
 * 归一化毛玻璃模糊半径：
 *   - false / 0 / '' -> ''（不启用）
 *   - true -> '12px'
 *   - 正数或合法长度字符串（不含 %）-> 对应长度
 */
export function resolveNavbarBlur(raw : boolean | number | string | null | undefined) : string {
	if (raw === true) {
		return `${DEFAULT_NAVBAR_BLUR_PX}px`
	}
	if (raw === false || raw == null) {
		return ''
	}
	const size = normalizeSize(raw)
	if (size == '' || size.endsWith('%')) {
		return ''
	}
	return size
}

/**
 * 判断自定义背景字符串是否为渐变色（App 蒸汽模式渐变必须走 background-image）
 */
export function isGradientBackground(raw : string | null | undefined) : boolean {
	if (typeof raw != 'string') {
		return false
	}
	const text = raw.trim().toLowerCase()
	return text.startsWith('linear-gradient(') || text.startsWith('radial-gradient(')
}

/**
 * 判断前景颜色是否为浅色（如 #fff / #ffffff / white / 高亮度 rgb）：
 *   用于在自定义深色/品牌色/渐变导航栏上，自动将返回+首页双键胶囊切为半透明深底玻璃态，
 *   避免浅色图标压在浅白胶囊底色上失去对比度。
 */
export function isLightForegroundColor(raw : string | null | undefined) : boolean {
	if (typeof raw != 'string') {
		return false
	}
	const text = raw.trim().toLowerCase()
	if (text == '') return false
	if (text == 'white') return true

	let r = -1
	let g = -1
	let b = -1

	const hex3 = /^#([0-9a-f]{3})$/.exec(text)
	if (hex3 != null) {
		r = parseInt(hex3[1][0] + hex3[1][0], 16)
		g = parseInt(hex3[1][1] + hex3[1][1], 16)
		b = parseInt(hex3[1][2] + hex3[1][2], 16)
	} else {
		const hex6 = /^#([0-9a-f]{6})([0-9a-f]{2})?$/.exec(text)
		if (hex6 != null) {
			r = parseInt(hex6[1].slice(0, 2), 16)
			g = parseInt(hex6[1].slice(2, 4), 16)
			b = parseInt(hex6[1].slice(4, 6), 16)
		} else {
			const rgb = /^rgba?\(\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)/.exec(text)
			if (rgb != null) {
				r = Math.min(255, Math.max(0, parseFloat(rgb[1])))
				g = Math.min(255, Math.max(0, parseFloat(rgb[2])))
				b = Math.min(255, Math.max(0, parseFloat(rgb[3])))
			}
		}
	}

	if (r < 0 || g < 0 || b < 0) {
		return false
	}
	const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255
	return luminance >= 0.72
}

/**
 * 计算沉浸滚动进度 [0, 1]：
 *   - 非沉浸模式恒为 1（普通不透明，transparent=true 时背景单独为 0）
 *   - 沉浸模式下按 scrollTop / threshold 线性归一化并钳制至 [0, 1]
 */
export function computeImmersiveProgress(
	immersive : boolean,
	scrollTop : number | null | undefined,
	threshold : number | null | undefined
) : number {
	if (!immersive) {
		return 1
	}
	const top = typeof scrollTop == 'number' && isFinite(scrollTop) && scrollTop > 0 ? scrollTop : 0
	const limit =
		typeof threshold == 'number' && isFinite(threshold) && threshold > 0
			? threshold
			: DEFAULT_NAVBAR_SCROLL_THRESHOLD
	const ratio = top / limit
	if (ratio <= 0) return 0
	if (ratio >= 1) return 1
	return Math.round(ratio * 1000) / 1000
}

/**
 * 计算背景层透明度：
 *   - immersive=true 时直接等于 immersiveProgress（从 0 平滑渐显到 1）
 *   - transparent=true（且非 immersive）时为 0
 *   - 其余常规模式为 1
 */
export function computeNavbarBgOpacity(
	transparent : boolean,
	immersive : boolean,
	immersiveProgress : number
) : number {
	if (immersive) {
		return immersiveProgress
	}
	return transparent ? 0 : 1
}

/**
 * 判断当前是否处于沉浸浅前景阶段（背景尚未完全显出，需使用 immersiveColor 保持与头图对比度）
 */
export function isImmersiveLightStage(
	immersive : boolean,
	immersiveProgress : number
) : boolean {
	return immersive && immersiveProgress < 0.5
}

/**
 * 判断是否应显示底部分割线
 */
export function shouldShowNavbarBorder(
	border : boolean,
	transparent : boolean,
	immersive : boolean,
	immersiveProgress : number
) : boolean {
	if (!border) return false
	if (immersive) return immersiveProgress >= 0.85
	return !transparent
}

/**
 * 解析前景颜色优先级：
 *   1. 沉浸前半段（progress < 0.5）且未显式指定局部色时，优先使用 immersiveColor（默认 #ffffff）
 *   2. 局部色（titleColor / leftColor / rightColor）
 *   3. 统一前景色（color）
 *   4. 空串（交给 CSS 变量与浅/深色主题类）
 */
export function resolveNavbarSlotColor(options : {
	specificColor? : string
	baseColor? : string
	immersiveLight? : boolean
	immersiveColor? : string
}) : string {
	const specific = typeof options.specificColor == 'string' ? options.specificColor.trim() : ''
	const base = typeof options.baseColor == 'string' ? options.baseColor.trim() : ''
	const immColor =
		typeof options.immersiveColor == 'string' && options.immersiveColor.trim() != ''
			? options.immersiveColor.trim()
			: '#ffffff'

	if (options.immersiveLight === true) {
		return specific != '' ? specific : immColor
	}
	if (specific != '') return specific
	if (base != '') return base
	return ''
}

/**
 * 计算微信小程序右上角胶囊避让右侧内边距（px）
 */
export function computeCapsuleRightInset(
	avoidCapsule : boolean,
	capsuleRect : NavbarCapsuleRect | null | undefined,
	windowWidth : number | null | undefined,
	gap : number = DEFAULT_CAPSULE_GAP
) : number {
	if (!avoidCapsule || capsuleRect == null) {
		return 0
	}
	const winW = typeof windowWidth == 'number' && isFinite(windowWidth) && windowWidth > 0 ? windowWidth : 0
	if (winW <= 0) {
		return 0
	}
	const left = typeof capsuleRect.left == 'number' && isFinite(capsuleRect.left) ? capsuleRect.left : 0
	const width = typeof capsuleRect.width == 'number' && isFinite(capsuleRect.width) ? capsuleRect.width : 0
	if (width <= 0 || left <= 0 || left >= winW) {
		return 0
	}
	const safeGap = typeof gap == 'number' && isFinite(gap) && gap >= 0 ? gap : DEFAULT_CAPSULE_GAP
	const inset = winW - left + safeGap
	// 防止极端异常窗口数据把整个导航栏挤爆，上限为窗口宽度的 45%
	const clamped = Math.min(inset, winW * 0.45)
	return Math.max(0, Math.round(clamped * 100) / 100)
}

/**
 * 估算居中标题两侧对称安全避让距离（px）：
 *   保证 titleAlign="center" 时标题在视觉上严格居中，同时不与左侧按钮、右侧按钮或小程序胶囊重叠。
 */
export function computeCenteredTitleInset(options : {
	hasLeft : boolean
	hasLeftCapsule : boolean
	hasLeftText : boolean
	hasRight : boolean
	hasRightText : boolean
	capsuleRightInset : number
	measuredLeftWidth? : number
	measuredRightWidth? : number
}) : number {
	const barSidePadding = 8
	const gap = 8

	let leftNeed = barSidePadding + gap
	if (options.hasLeft) {
		if (options.hasLeftCapsule) {
			leftNeed = 96
		} else if (options.hasLeftText) {
			leftNeed = 88
		} else {
			leftNeed = 52
		}
	}
	if (typeof options.measuredLeftWidth == 'number' && isFinite(options.measuredLeftWidth) && options.measuredLeftWidth > 0) {
		leftNeed = Math.max(leftNeed, barSidePadding + Math.ceil(options.measuredLeftWidth) + gap)
	}

	const rightEdgePad = options.capsuleRightInset > 0 ? Math.ceil(options.capsuleRightInset) : barSidePadding
	let rightContentWidth = 0
	if (typeof options.measuredRightWidth == 'number' && isFinite(options.measuredRightWidth) && options.measuredRightWidth > 0) {
		rightContentWidth = Math.ceil(options.measuredRightWidth)
	} else if (options.hasRight) {
		rightContentWidth = options.hasRightText ? 72 : 36
	}
	const rightNeed = rightEdgePad + rightContentWidth + gap

	return Math.max(leftNeed, rightNeed)
}

/**
 * 拼装背景层内联样式（底色/渐变、透明度与毛玻璃模糊）
 */
export function buildNavbarBgStyle(options : {
	background? : string
	opacity : number
	blur : string
	resetBlur? : boolean
	includeWebkitBlur? : boolean
}) : string {
	const parts : string[] = []
	const bg = typeof options.background == 'string' ? options.background.trim() : ''
	if (bg != '') {
		if (isGradientBackground(bg)) {
			parts.push(`background-image: ${bg};`)
			parts.push('background-color: transparent;')
		} else {
			parts.push(`background-color: ${bg};`)
		}
	}

	const clampedOpacity = Math.max(0, Math.min(1, isFinite(options.opacity) ? options.opacity : 1))
	if (clampedOpacity < 1) {
		parts.push(`opacity: ${Math.round(clampedOpacity * 1000) / 1000};`)
	}

	if (options.blur != '' && clampedOpacity > 0) {
		if (options.includeWebkitBlur === true) {
			parts.push(`-webkit-backdrop-filter: blur(${options.blur});`)
		}
		parts.push(`backdrop-filter: blur(${options.blur});`)
	} else if (options.resetBlur === true) {
		if (options.includeWebkitBlur === true) {
			parts.push('-webkit-backdrop-filter: none;')
		}
		parts.push('backdrop-filter: none;')
	}

	return parts.join(' ')
}

/**
 * 拼装外层固定容器内联样式（仅在 fixed 开启时写入 z-index）
 */
export function buildNavbarWrapperStyle(fixed : boolean, zIndex : number) : string {
	if (!fixed) {
		return ''
	}
	return `z-index: ${resolveNavbarZIndex(zIndex)};`
}

/**
 * 拼装状态栏占位内联样式（未覆盖时返回空串，由 CSS var(--status-bar-height, 0px) 驱动）
 */
export function buildNavbarStatusBarStyle(overrideHeight : string) : string {
	if (overrideHeight == '') {
		return ''
	}
	return `height: ${overrideHeight};`
}

/**
 * 拼装导航主体行内联样式（高度与小程序胶囊右侧避让内边距）
 */
export function buildNavbarBarStyle(barHeightCss : string, capsuleRightInset : number) : string {
	const parts : string[] = [`height: ${barHeightCss};`]
	if (capsuleRightInset > 0) {
		parts.push(`padding-right: ${Math.round(capsuleRightInset * 100) / 100}px;`)
	}
	return parts.join(' ')
}

/**
 * 拼装居中标题容器内联样式
 */
export function buildNavbarCenterStyle(titleAlign : NavbarTitleAlign, centeredInset : number) : string {
	if (titleAlign != 'center') {
		return ''
	}
	const inset = Math.max(12, Math.round(centeredInset))
	return `left: ${inset}px; right: ${inset}px;`
}

/**
 * 拼装文档流占位层内联样式（有测量总高度时用于含 #bottom 插槽的场景）
 */
export function buildNavbarPlaceholderStyle(hasBottomSlot : boolean, measuredTotalHeight : number) : string {
	if (!hasBottomSlot) {
		return ''
	}
	if (typeof measuredTotalHeight == 'number' && isFinite(measuredTotalHeight) && measuredTotalHeight > 0) {
		return `height: ${Math.round(measuredTotalHeight * 100) / 100}px;`
	}
	return ''
}

/** 构造归一化后的 NavbarMetrics */
export function createNavbarMetrics(
	statusBarHeight : number,
	barHeight : number,
	bottomHeight : number,
	capsuleWidth : number,
	capsuleRightInset : number
) : NavbarMetrics {
	const sb = isFinite(statusBarHeight) && statusBarHeight > 0 ? Math.round(statusBarHeight * 100) / 100 : 0
	const bh = isFinite(barHeight) && barHeight > 0 ? Math.round(barHeight * 100) / 100 : DEFAULT_NAVBAR_HEIGHT
	const btm = isFinite(bottomHeight) && bottomHeight > 0 ? Math.round(bottomHeight * 100) / 100 : 0
	const cw = isFinite(capsuleWidth) && capsuleWidth > 0 ? Math.round(capsuleWidth * 100) / 100 : 0
	const cr = isFinite(capsuleRightInset) && capsuleRightInset > 0 ? Math.round(capsuleRightInset * 100) / 100 : 0
	return {
		statusBarHeight: sb,
		barHeight: bh,
		bottomHeight: btm,
		totalHeight: Math.round((sb + bh + btm) * 100) / 100,
		capsuleWidth: cw,
		capsuleRightInset: cr
	}
}

/** 深拷贝 NavbarMetrics */
export function cloneNavbarMetrics(metrics : NavbarMetrics) : NavbarMetrics {
	return {
		statusBarHeight: metrics.statusBarHeight,
		barHeight: metrics.barHeight,
		bottomHeight: metrics.bottomHeight,
		totalHeight: metrics.totalHeight,
		capsuleWidth: metrics.capsuleWidth,
		capsuleRightInset: metrics.capsuleRightInset
	}
}

/** 判断两份 NavbarMetrics 是否完全一致 */
export function areSameNavbarMetrics(a : NavbarMetrics, b : NavbarMetrics) : boolean {
	return (
		a.statusBarHeight == b.statusBarHeight &&
		a.barHeight == b.barHeight &&
		a.bottomHeight == b.bottomHeight &&
		a.totalHeight == b.totalHeight &&
		a.capsuleWidth == b.capsuleWidth &&
		a.capsuleRightInset == b.capsuleRightInset
	)
}
