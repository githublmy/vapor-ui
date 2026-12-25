/**
 * vp-circle-progress 环形进度条纯逻辑计算模块
 *
 * 集中处理直径/线宽归一化、半径上限钳制、Canvas 绘制几何与 12 点钟弧度、
 * 视图降级双半圆旋转角度、easeOutCubic 逐帧插值及浅/深色默认配色决策，
 * 便于组件与 Node 回归测试复用同一份口径。
 */

import { clampNumber, normalizeLength, parseLengthToPx, roundPx } from '../../utils/style'

export type CircleLineCap = 'round' | 'butt'

/** 与 theme.scss 保持同源的浅/深色默认令牌 */
export const DEFAULT_CIRCLE_COLOR_LIGHT = '#2563eb'
export const DEFAULT_CIRCLE_TRACK_LIGHT = '#dce2ec'
export const DEFAULT_CIRCLE_COLOR_DARK = '#5b9bff'
export const DEFAULT_CIRCLE_TRACK_DARK = '#2b323b'

export const DEFAULT_CIRCLE_SIZE_PX = 120
export const DEFAULT_CIRCLE_STROKE_PX = 6
export const DEFAULT_CIRCLE_DURATION_MS = 300

export type CircleArcGeometry = {
	cx : number
	cy : number
	radius : number
	percent : number
	startAngle : number
	endAngle : number
	lineCap : CircleLineCap
}

/** 归一化进度百分比到 [0, 100]，非法值回退 0 */
export function normalizeCirclePercentage(raw : any) : number {
	return clampNumber(raw, 0, 100, 0)
}

/** 归一化端点样式，仅接受 'butt'，其余回退 'round' */
export function resolveCircleLineCap(raw : any) : CircleLineCap {
	return raw == 'butt' ? 'butt' : 'round'
}

/** 归一化直径 CSS 长度（禁用 0 与百分比），非法时回退 '120px' */
export function normalizeCircleDiameter(raw : number | string | null | undefined) : string {
	return normalizeLength(raw, { allowZero: false, allowPercent: false }) || `${DEFAULT_CIRCLE_SIZE_PX}px`
}

/** 归一化线宽 CSS 长度（禁用 0 与百分比），非法时回退 '6px' */
export function normalizeCircleStrokeCss(raw : number | string | null | undefined) : string {
	return normalizeLength(raw, { allowZero: false, allowPercent: false }) || `${DEFAULT_CIRCLE_STROKE_PX}px`
}

/**
 * 推导逻辑直径与钳制后的线宽（px）：
 * - 布局实测尺寸优先，未就绪时按 CSS 直径换算，兜底 120px；
 * - 线宽钳制不超过半径（logicalSize / 2），避免中心闭合畸变。
 */
export function resolveCircleMetrics(
	diameterCss : string,
	strokeCss : string,
	screenWidth : number,
	layoutSizePx : number = 0
) : { logicalSize : number; strokePx : number; fromLayout : boolean } {
	const sw = typeof screenWidth == 'number' && isFinite(screenWidth) && screenWidth > 0 ? screenWidth : 375
	const parsedDiameter = parseLengthToPx(diameterCss, sw)
	const fallbackSize = parsedDiameter != null && parsedDiameter > 0 ? parsedDiameter : DEFAULT_CIRCLE_SIZE_PX

	let logicalSize = fallbackSize
	let fromLayout = false
	if (typeof layoutSizePx == 'number' && isFinite(layoutSizePx) && layoutSizePx > 0) {
		logicalSize = layoutSizePx
		fromLayout = true
	}

	const parsedStroke = parseLengthToPx(strokeCss, sw)
	const rawStroke = parsedStroke != null && parsedStroke > 0 ? parsedStroke : DEFAULT_CIRCLE_STROKE_PX
	const strokePx = Math.min(rawStroke, roundPx(logicalSize / 2))

	return { logicalSize, strokePx, fromLayout }
}

/**
 * 计算 Canvas 2D 进度弧几何参数：
 * - 半径内收 0.5px 预留抗锯齿边缘，避免四极点被画布裁平；
 * - 从 12 点钟方向（-π/2）顺时针绘制；
 * - 满圆（100%）强制 butt 端点避免圆头叠加过冲。
 */
export function computeCircleArcGeometry(
	logicalSize : number,
	strokePx : number,
	percent : number,
	lineCap : CircleLineCap
) : CircleArcGeometry {
	const safePercent = normalizeCirclePercentage(percent)
	const cx = logicalSize / 2
	const cy = logicalSize / 2
	const radius = Math.max(0.5, (logicalSize - strokePx) / 2 - 0.5)
	const startAngle = -Math.PI / 2
	const endAngle = startAngle + (Math.PI * 2 * safePercent) / 100
	return {
		cx,
		cy,
		radius,
		percent: safePercent,
		startAngle,
		endAngle,
		lineCap: safePercent >= 100 ? 'butt' : lineCap
	}
}

/** 计算视图降级模式下左右两个半圆环的旋转角度（度） */
export function computeFallbackRingAngles(percent : number) : { rightDeg : number; leftDeg : number } {
	const p = normalizeCirclePercentage(percent)
	return {
		rightDeg: -135 + 3.6 * (p > 50 ? 50 : p),
		leftDeg: -135 + 3.6 * (p > 50 ? p - 50 : 0)
	}
}

/** 计算视图降级模式下的安全边框线宽 CSS 字符串（不超过直径的一半） */
export function resolveFallbackStrokeCss(diameterCss : string, strokeCss : string, screenWidth : number) : string {
	const sw = typeof screenWidth == 'number' && isFinite(screenWidth) && screenWidth > 0 ? screenWidth : 375
	const dPx = parseLengthToPx(diameterCss, sw)
	const sPx = parseLengthToPx(strokeCss, sw)
	if (dPx != null && sPx != null && sPx > dPx / 2) {
		return `${roundPx(dPx / 2)}px`
	}
	return strokeCss
}

/** 归一化动画时长（ms），支持 prefers-reduced-motion 归零 */
export function resolveCircleDuration(rawDuration : any, reducedMotion : boolean = false) : number {
	const raw = typeof rawDuration == 'number' && isFinite(rawDuration) ? rawDuration : DEFAULT_CIRCLE_DURATION_MS
	if (raw <= 0 || reducedMotion) {
		return 0
	}
	return raw
}

/** easeOutCubic 缓动曲线（t 收敛到 [0, 1]） */
export function easeOutCubic(t : number) : number {
	const clamped = Math.min(1, Math.max(0, isFinite(t) ? t : 0))
	return 1 - Math.pow(1 - clamped, 3)
}

/** 计算逐帧过渡进度值 */
export function interpolateCirclePercent(start : number, target : number, elapsedMs : number, durationMs : number) : number {
	if (durationMs <= 0 || elapsedMs >= durationMs) {
		return target
	}
	if (elapsedMs <= 0) {
		return start
	}
	const rawT = Math.min(1, Math.max(0, elapsedMs / durationMs))
	return start + (target - start) * easeOutCubic(rawT)
}

/** 决策最终绘制配色（外部 prop > Web CSS 变量 > 深浅色主题默认令牌） */
export function resolveCircleColors(options : {
	color : string
	trackColor : string
	cssColor : string
	cssTrackColor : string
	isDark : boolean
}) : { activeColor : string; trackColor : string } {
	const propColor = options.color.trim()
	const propTrack = options.trackColor.trim()
	const cssColor = options.cssColor.trim()
	const cssTrack = options.cssTrackColor.trim()

	const activeColor = propColor != ''
		? propColor
		: (cssColor != '' ? cssColor : (options.isDark ? DEFAULT_CIRCLE_COLOR_DARK : DEFAULT_CIRCLE_COLOR_LIGHT))

	const trackColor = propTrack != ''
		? propTrack
		: (cssTrack != '' ? cssTrack : (options.isDark ? DEFAULT_CIRCLE_TRACK_DARK : DEFAULT_CIRCLE_TRACK_LIGHT))

	return { activeColor, trackColor }
}
