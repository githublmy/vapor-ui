/**
 * vp-overlay 遮罩层纯逻辑工具
 *
 * 抽离层级、时长、背景色、透明度、高斯模糊与内联样式构建逻辑，
 * 既让组件主文件保持精简，也便于独立回归测试。
 */

import { normalizeSize } from '../../utils/style'

export const DEFAULT_OVERLAY_Z_INDEX : number = 9995
export const DEFAULT_OVERLAY_DURATION : number = 220

export type OverlayPosition = '' | 'center' | 'bottom' | 'top' | 'left' | 'right'

/**
 * 归一化内容定位：显式传入合法 position 时优先生效，否则回退 center 布尔配置
 */
export function resolveOverlayPosition(
	position : string | null | undefined,
	center : boolean
) : OverlayPosition {
	if (
		position == 'bottom' ||
		position == 'top' ||
		position == 'left' ||
		position == 'right' ||
		position == 'center'
	) {
		return position
	}
	return center ? 'center' : ''
}

/**
 * 归一化遮罩层 z-index：仅接受有限数字并向下取整，其余回退默认值 9995
 */
export function resolveOverlayZIndex(raw : number | null | undefined, fallback : number = DEFAULT_OVERLAY_Z_INDEX) : number {
	if (typeof raw == 'number' && Number.isFinite(raw)) {
		return Math.floor(raw)
	}
	return fallback
}

/**
 * 归一化过渡时长（ms）：允许 0（无动画），负数 / NaN / Infinity / 非数字回退默认值 220
 */
export function resolveOverlayDuration(raw : number | null | undefined, fallback : number = DEFAULT_OVERLAY_DURATION) : number {
	if (typeof raw == 'number' && Number.isFinite(raw) && raw >= 0) {
		return Math.floor(raw)
	}
	return fallback
}

/**
 * 归一化不透明度（0 ~ 1）：有限数字钳制到 [0, 1]，非数字 / null / undefined 返回 null
 */
export function resolveOverlayOpacity(raw : number | null | undefined) : number | null {
	if (typeof raw != 'number' || !Number.isFinite(raw)) {
		return null
	}
	const clamped = Math.max(0, Math.min(1, raw))
	return Number(clamped.toFixed(4))
}

/**
 * 推导遮罩背景色：
 *   1. background 非空串时最高优先，原样使用（例如 rgba(...) / transparent / #000000cc）；
 *   2. 否则若传入合法 opacity（含 0），转为 rgba(0, 0, 0, opacity)；
 *   3. 两者均未指定时返回空串，交由 CSS 变量与深浅色模式样式接管。
 */
export function resolveOverlayBackground(background : string | null | undefined, opacity : number | null | undefined) : string {
	if (typeof background == 'string') {
		const trimmed = background.trim()
		if (trimmed != '') {
			return trimmed
		}
	}
	const resolvedOpacity = resolveOverlayOpacity(opacity)
	if (resolvedOpacity != null) {
		return `rgba(0, 0, 0, ${resolvedOpacity})`
	}
	return ''
}

/**
 * 归一化背景模糊半径（用于 backdrop-filter: blur(...)）：
 *   - 复用 normalizeSize 支持正数（按 px）或带单位长度字符串（如 8px / 12rpx）；
 *   - 过滤百分比（CSS blur() 不支持 %）及 0 / 负数 / 非法值，返回空串表示不启用模糊。
 */
export function resolveOverlayBlur(raw : number | string | null | undefined) : string {
	const size = normalizeSize(raw)
	if (size == '' || size.endsWith('%')) {
		return ''
	}
	return size
}

export type OverlayMaskStyleOptions = {
	active : boolean
	duration : number
	background? : string
	opacity? : number | null
	blur? : number | string
	resetBlur? : boolean
	includeWebkitBlur? : boolean
}

/**
 * 构建遮罩背景节点内联样式
 */
export function buildOverlayMaskStyle(options : OverlayMaskStyleOptions) : string {
	const parts : string[] = []
	const dur = resolveOverlayDuration(options.duration)
	parts.push(`opacity:${options.active ? 1 : 0};`)
	parts.push(`transition-duration:${dur}ms;`)

	const bg = resolveOverlayBackground(options.background, options.opacity)
	if (bg != '') {
		parts.push(`background-color:${bg};`)
	}

	const blur = resolveOverlayBlur(options.blur)
	if (blur != '') {
		if (options.includeWebkitBlur === true) {
			parts.push(`-webkit-backdrop-filter:blur(${blur});`)
		}
		parts.push(`backdrop-filter:blur(${blur});`)
	} else if (options.resetBlur === true) {
		if (options.includeWebkitBlur === true) {
			parts.push('-webkit-backdrop-filter:none;')
		}
		parts.push('backdrop-filter:none;')
	}

	return parts.join('')
}

export type OverlayContentStyleOptions = {
	fade? : boolean
	position? : OverlayPosition
	width? : number | string
	height? : number | string
	resetSize? : boolean
}

/**
 * 构建遮罩内容容器内联样式：
 *   - 默认（fade !== false）与遮罩背景同步淡入淡出；
 *   - 关闭 fade 时保持 opacity:1 且 transition-duration:0ms，由子面板独立执行位移动效；
 *   - 按显式 width/height 与 position 推导宽高并显式输出 auto 复位，
 *     既使百分比尺寸相对全屏视口生效，又避免 App 端动态切换 position 时残留旧的 100% 尺寸。
 */
export function buildOverlayContentStyle(
	active : boolean,
	duration : number,
	options? : OverlayContentStyleOptions
) : string {
	const fade = options == null || options.fade !== false
	const dur = fade ? resolveOverlayDuration(duration) : 0
	const opacity = fade ? (active ? 1 : 0) : 1
	const parts : string[] = [
		`opacity:${opacity};`,
		`transition-duration:${dur}ms;`
	]
	if (options != null) {
		const pos = options.position ?? ''
		const w = normalizeSize(options.width)
		const h = normalizeSize(options.height)
		const resolvedW = w != '' ? w : (pos == 'bottom' || pos == 'top' ? '100%' : (options.resetSize === true ? 'auto' : ''))
		const resolvedH = h != '' ? h : (pos == 'left' || pos == 'right' ? '100%' : (options.resetSize === true ? 'auto' : ''))
		if (resolvedW != '') {
			parts.push(`width:${resolvedW};`)
		}
		if (resolvedH != '') {
			parts.push(`height:${resolvedH};`)
		}
	}
	return parts.join('')
}
