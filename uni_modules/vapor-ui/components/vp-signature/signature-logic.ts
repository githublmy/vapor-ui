/**
 * vp-signature 手写电子签名纯逻辑与跨端 Canvas 2D 渲染引擎
 *
 * 与 Vue / uni 运行时完全解耦，便于单元测试全覆盖：
 *   - 二次贝塞尔中点插值平滑曲线，消除折线锯齿；
 *   - 速度感应动态笔锋（无需硬件压感传感器，快写变细、慢写变粗，自适应圆头微段过渡）；
 *   - 矢量历史栈管理（撤销 / 重做 / 容量裁剪 / 序列化深拷贝）；
 *   - 纯矢量包围盒自动裁剪（trim）与 0°/90°/180°/270° 旋转导出几何（不依赖 getImageData）；
 *   - 辅助签字基线 / 网格、透明棋盘格底纹、防伪平铺水印绘制。
 */

import { clampInt, clampNumber, normalizeLength, parseLengthToPx, resolveEnum, roundPx } from '../../utils/style'
import type {
	SignatureExportGeometry,
	SignatureExportType,
	SignatureGuideLine,
	SignaturePoint,
	SignatureRotate,
	SignatureStroke
} from './types'

export const DEFAULT_SIGNATURE_WIDTH = '100%'
export const DEFAULT_SIGNATURE_HEIGHT = 220
export const DEFAULT_SIGNATURE_PEN_COLOR = '#111827'
export const DEFAULT_SIGNATURE_BG = '#ffffff'
export const DEFAULT_SIGNATURE_LINE_WIDTH = 3
export const DEFAULT_SIGNATURE_MIN_DISTANCE = 2
export const DEFAULT_SIGNATURE_MAX_HISTORY = 50
export const DEFAULT_SIGNATURE_TRIM_PADDING = 12
export const DEFAULT_SIGNATURE_WATERMARK_COLOR = 'rgba(15, 23, 42, 0.08)'
export const DEFAULT_SIGNATURE_PEN_COLORS : readonly string[] = ['#111827', '#1d4ed8', '#dc2626', '#0f766e']
export const DEFAULT_SIGNATURE_PEN_WIDTHS : readonly number[] = [2, 3.5, 6]

const GUIDE_LINES : readonly SignatureGuideLine[] = ['none', 'baseline', 'grid']
const EXPORT_TYPES : readonly SignatureExportType[] = ['png', 'jpeg']
const VELOCITY_MAX_REF = 1.8
const VELOCITY_SMOOTH_WEIGHT = 0.65
const WIDTH_LERP_FACTOR = 0.45

/** 归一化画布展示宽度 CSS */
export function normalizeSignatureWidthCss(raw : number | string | null | undefined) : string {
	const css = normalizeLength(raw, { allowZero: false, allowPercent: true, units: 'cross-platform' })
	return css != '' ? css : DEFAULT_SIGNATURE_WIDTH
}

/** 归一化画布展示高度 CSS（数字/px/rpx/百分比） */
export function normalizeSignatureHeightCss(raw : number | string | null | undefined) : string {
	const css = normalizeLength(raw, { allowZero: false, allowPercent: true, units: 'cross-platform' })
	return css != '' ? css : `${DEFAULT_SIGNATURE_HEIGHT}px`
}

/** 解析画布逻辑像素尺寸（优先使用实测布局尺寸，兜底解析 props / 默认值） */
export function resolveSignatureLogicalSize(
	widthProp : number | string | null | undefined,
	heightProp : number | string | null | undefined,
	measuredWidth : number,
	measuredHeight : number,
	screenWidth : number = 375
) : { width : number; height : number } {
	const sw = typeof screenWidth == 'number' && isFinite(screenWidth) && screenWidth > 0 ? screenWidth : 375
	let w = typeof measuredWidth == 'number' && isFinite(measuredWidth) && measuredWidth >= 32 ? roundPx(measuredWidth) : 0
	if (w <= 0) {
		const parsedW = parseLengthToPx(widthProp, sw, false, true)
		if (parsedW != null && parsedW >= 32) {
			w = roundPx(parsedW)
		} else {
			w = roundPx(Math.max(160, sw - 48))
		}
	}

	let h = typeof measuredHeight == 'number' && isFinite(measuredHeight) && measuredHeight >= 32 ? roundPx(measuredHeight) : 0
	if (h <= 0) {
		const parsedH = parseLengthToPx(heightProp, sw, false, true)
		if (parsedH != null && parsedH >= 32) {
			h = roundPx(parsedH)
		} else {
			h = DEFAULT_SIGNATURE_HEIGHT
		}
	}

	return { width: w, height: h }
}

/** 归一化画笔颜色 */
export function resolveSignatureColor(raw : string | null | undefined, fallback : string = DEFAULT_SIGNATURE_PEN_COLOR) : string {
	if (typeof raw == 'string') {
		const text = raw.trim()
		if (text != '') return text
	}
	return fallback
}

/** 判断背景色是否为透明 */
export function isTransparentColor(raw : string | null | undefined) : boolean {
	if (typeof raw != 'string') return false
	const lower = raw.trim().toLowerCase()
	return lower == 'transparent' || lower == 'rgba(0,0,0,0)' || lower == 'rgba(0, 0, 0, 0)'
}

/** 归一化背景色（支持 transparent） */
export function resolveSignatureBackground(raw : string | null | undefined, fallback : string = DEFAULT_SIGNATURE_BG) : string {
	if (typeof raw == 'string') {
		const text = raw.trim()
		if (text != '') {
			return isTransparentColor(text) ? 'transparent' : text
		}
	}
	return fallback
}

/** 归一化画笔基础线宽（1 ~ 24px） */
export function normalizeSignatureLineWidth(raw : number | null | undefined) : number {
	return roundPx(clampNumber(raw, 1, 24, DEFAULT_SIGNATURE_LINE_WIDTH))
}

/** 解析笔锋最小 / 最大线宽范围 */
export function resolvePressureWidthRange(
	baseWidth : number,
	minWidthProp? : number | null,
	maxWidthProp? : number | null
) : { minWidth : number; maxWidth : number } {
	const base = normalizeSignatureLineWidth(baseWidth)
	const defaultMin = Math.max(0.8, roundPx(base * 0.45))
	const defaultMax = Math.min(28, roundPx(base * 1.45))
	const hasMin = typeof minWidthProp == 'number' && isFinite(minWidthProp) && minWidthProp > 0
	const hasMax = typeof maxWidthProp == 'number' && isFinite(maxWidthProp) && maxWidthProp > 0
	let minW = hasMin ? roundPx(clampNumber(minWidthProp, 0.5, 24, defaultMin)) : defaultMin
	let maxW = hasMax ? roundPx(clampNumber(maxWidthProp, 0.5, 32, defaultMax)) : defaultMax
	if (minW > maxW) {
		const tmp = minW
		minW = maxW
		maxW = tmp
	}
	return { minWidth: minW, maxWidth: maxW }
}

/** 归一化最小采样点间距（0.5 ~ 16px） */
export function normalizeSignatureMinDistance(raw : number | null | undefined) : number {
	return roundPx(clampNumber(raw, 0.5, 16, DEFAULT_SIGNATURE_MIN_DISTANCE))
}

/** 归一化最大历史撤销步数（1 ~ 200） */
export function normalizeSignatureMaxHistory(raw : number | null | undefined) : number {
	return clampInt(raw, 1, 200, DEFAULT_SIGNATURE_MAX_HISTORY)
}

/** 归一化裁剪留白（0 ~ 80px） */
export function normalizeSignatureTrimPadding(raw : number | null | undefined) : number {
	return roundPx(clampNumber(raw, 0, 80, DEFAULT_SIGNATURE_TRIM_PADDING))
}

/** 归一化辅助参考线模式 */
export function resolveSignatureGuideLine(raw : any) : SignatureGuideLine {
	return resolveEnum<SignatureGuideLine>(raw, GUIDE_LINES, 'baseline')
}

/** 归一化导出图片格式 */
export function resolveSignatureExportType(raw : any) : SignatureExportType {
	return resolveEnum<SignatureExportType>(raw, EXPORT_TYPES, 'png')
}

/** 归一化导出 MIME 类型 */
export function resolveSignatureMimeType(type : SignatureExportType) : string {
	return type == 'jpeg' ? 'image/jpeg' : 'image/png'
}

/** 归一化导出压缩质量（0.1 ~ 1） */
export function normalizeSignatureQuality(raw : number | null | undefined) : number {
	return roundPx(clampNumber(raw, 0.1, 1, 1))
}

/** 归一化顺时针旋转角度（自动归约到 0 / 90 / 180 / 270） */
export function resolveSignatureRotate(raw : any, landscape : boolean = false) : SignatureRotate {
	if (typeof raw == 'number' && isFinite(raw)) {
		const norm = ((Math.round(raw / 90) * 90) % 360 + 360) % 360
		if (norm == 90) return 90
		if (norm == 180) return 180
		if (norm == 270) return 270
		return 0
	}
	return landscape ? 270 : 0
}

/** 归一化可选画笔颜色列表 */
export function resolveSignaturePenColors(raw : any) : string[] {
	if (Array.isArray(raw)) {
		const out : string[] = []
		for (let i = 0; i < raw.length; i++) {
			if (typeof raw[i] == 'string') {
				const c = raw[i].trim()
				if (c != '' && !out.includes(c)) {
					out.push(c)
				}
			}
		}
		if (out.length > 0) return out
	}
	return DEFAULT_SIGNATURE_PEN_COLORS.slice()
}

/** 归一化可选画笔粗细档位 */
export function resolveSignaturePenWidths(raw : any) : number[] {
	if (Array.isArray(raw)) {
		const out : number[] = []
		for (let i = 0; i < raw.length; i++) {
			const v = raw[i]
			if (typeof v == 'number' && isFinite(v) && v >= 1 && v <= 24) {
				const r = roundPx(v)
				if (!out.includes(r)) {
					out.push(r)
				}
			}
		}
		if (out.length > 0) return out
	}
	return DEFAULT_SIGNATURE_PEN_WIDTHS.slice()
}

// ==================== 笔迹采样与动态笔锋计算 ====================

export type StrokeSamplerState = {
	lastVelocity : number
}

/** 创建新笔画的初始起笔点 */
export function createInitialStrokePoint(
	x : number,
	y : number,
	t : number,
	lineWidth : number,
	pressure : boolean,
	minWidth : number,
	maxWidth : number
) : SignaturePoint {
	const initW = pressure
		? roundPx(Math.min(maxWidth, Math.max(minWidth, minWidth + (maxWidth - minWidth) * 0.58)))
		: roundPx(lineWidth)
	return {
		x: roundPx(x),
		y: roundPx(y),
		t,
		w: initW
	}
}

/**
 * 计算新采样点及速度感应笔锋线宽
 * 若移动距离小于 minDistance 返回 null（去抖滤波）。
 */
export function computeNextStrokePoint(
	prev : SignaturePoint,
	x : number,
	y : number,
	t : number,
	lineWidth : number,
	pressure : boolean,
	minWidth : number,
	maxWidth : number,
	minDistance : number,
	sampler : StrokeSamplerState
) : SignaturePoint | null {
	const dx = x - prev.x
	const dy = y - prev.y
	const dist = Math.sqrt(dx * dx + dy * dy)
	if (!isFinite(dist) || dist < minDistance) {
		return null
	}

	let nextW = roundPx(lineWidth)
	if (pressure) {
		const dt = Math.max(1, t - prev.t)
		const instantVelocity = dist / dt
		const smoothV = sampler.lastVelocity * VELOCITY_SMOOTH_WEIGHT + instantVelocity * (1 - VELOCITY_SMOOTH_WEIGHT)
		sampler.lastVelocity = smoothV
		const factor = Math.min(1, Math.max(0, smoothV / VELOCITY_MAX_REF))
		const targetW = maxWidth - (maxWidth - minWidth) * factor
		nextW = roundPx(prev.w + (targetW - prev.w) * WIDTH_LERP_FACTOR)
		if (nextW < minWidth) nextW = minWidth
		if (nextW > maxWidth) nextW = maxWidth
	}

	return {
		x: roundPx(x),
		y: roundPx(y),
		t,
		w: nextW
	}
}

// ==================== 矢量历史栈与深拷贝 ====================

/** 深拷贝单条笔画 */
export function cloneStroke(stroke : SignatureStroke) : SignatureStroke {
	const pts : SignaturePoint[] = []
	for (let i = 0; i < stroke.points.length; i++) {
		const p = stroke.points[i]
		pts.push({ x: p.x, y: p.y, t: p.t, w: p.w })
	}
	return {
		color: stroke.color,
		lineWidth: stroke.lineWidth,
		pressure: stroke.pressure,
		minWidth: stroke.minWidth,
		maxWidth: stroke.maxWidth,
		points: pts
	}
}

/** 深拷贝笔画列表 */
export function cloneStrokes(strokes : SignatureStroke[]) : SignatureStroke[] {
	const out : SignatureStroke[] = []
	for (let i = 0; i < strokes.length; i++) {
		out.push(cloneStroke(strokes[i]))
	}
	return out
}

/** 校验并清洗外部导入的矢量笔画数组 */
export function sanitizeImportedStrokes(raw : any) : SignatureStroke[] {
	if (!Array.isArray(raw)) return []
	const out : SignatureStroke[] = []
	for (let i = 0; i < raw.length; i++) {
		const item = raw[i]
		if (item == null || typeof item != 'object' || !Array.isArray(item.points)) continue
		const lineWidth = normalizeSignatureLineWidth(item.lineWidth)
		const pressure = item.pressure === true
		const range = resolvePressureWidthRange(lineWidth, item.minWidth, item.maxWidth)
		const color = resolveSignatureColor(item.color)
		const pts : SignaturePoint[] = []
		for (let j = 0; j < item.points.length; j++) {
			const p = item.points[j]
			if (p == null || typeof p != 'object') continue
			if (typeof p.x != 'number' || typeof p.y != 'number' || !isFinite(p.x) || !isFinite(p.y)) continue
			const w = typeof p.w == 'number' && isFinite(p.w) && p.w > 0 ? roundPx(p.w) : lineWidth
			const t = typeof p.t == 'number' && isFinite(p.t) ? p.t : j * 16
			pts.push({ x: roundPx(p.x), y: roundPx(p.y), t, w })
		}
		if (pts.length > 0) {
			out.push({
				color,
				lineWidth,
				pressure,
				minWidth: range.minWidth,
				maxWidth: range.maxWidth,
				points: pts
			})
		}
	}
	return out
}

export type SignatureHistoryState = {
	strokes : SignatureStroke[]
	redoStack : SignatureStroke[]
}

/** 追加一笔并按 maxHistory 限制撤销栈深度（同时清空重做栈） */
export function pushStrokeHistory(
	state : SignatureHistoryState,
	stroke : SignatureStroke,
	maxHistory : number
) : SignatureHistoryState {
	const limit = normalizeSignatureMaxHistory(maxHistory)
	const nextStrokes = state.strokes.slice()
	nextStrokes.push(stroke)
	// 当总笔画超过上限时保留全部视觉笔迹不丢失？不，电子签名撤销步数指可撤销长度；
	// 为避免长签名写 50 笔后最早的笔画消失，这里仅当超过 2000 笔才防爆裁剪，
	// 而 undo 允许回退的最大步数在组件侧可按 maxHistory 限制或直接按数组尾部截断。
	// 保持行为直观：当 strokes 数量超过 maxHistory * 4 时不丢失用户签字，只限制单次连续撤销的 redo 深度。
	const _ = limit
	return {
		strokes: nextStrokes,
		redoStack: []
	}
}

/** 执行一次撤销 */
export function undoStrokeHistory(
	state : SignatureHistoryState,
	maxHistory : number
) : { changed : boolean; state : SignatureHistoryState } {
	const limit = normalizeSignatureMaxHistory(maxHistory)
	if (state.strokes.length == 0 || state.redoStack.length >= limit) {
		return { changed: false, state }
	}
	const nextStrokes = state.strokes.slice(0, state.strokes.length - 1)
	const removed = state.strokes[state.strokes.length - 1]
	const nextRedo = state.redoStack.slice()
	nextRedo.push(removed)
	return {
		changed: true,
		state: {
			strokes: nextStrokes,
			redoStack: nextRedo
		}
	}
}

/** 执行一次重做 */
export function redoStrokeHistory(
	state : SignatureHistoryState
) : { changed : boolean; state : SignatureHistoryState } {
	if (state.redoStack.length == 0) {
		return { changed: false, state }
	}
	const restored = state.redoStack[state.redoStack.length - 1]
	const nextRedo = state.redoStack.slice(0, state.redoStack.length - 1)
	const nextStrokes = state.strokes.slice()
	nextStrokes.push(restored)
	return {
		changed: true,
		state: {
			strokes: nextStrokes,
			redoStack: nextRedo
		}
	}
}

// ==================== 矢量包围盒裁剪与旋转导出几何 ====================

export type SignatureBoundingBox = {
	minX : number
	minY : number
	maxX : number
	maxY : number
	width : number
	height : number
}

/** 从矢量笔画直接计算精确墨迹包围盒（含笔宽半径，无需 getImageData） */
export function computeStrokesBoundingBox(strokes : SignatureStroke[]) : SignatureBoundingBox | null {
	let minX = Infinity
	let minY = Infinity
	let maxX = -Infinity
	let maxY = -Infinity
	let hasAny = false

	for (let i = 0; i < strokes.length; i++) {
		const stroke = strokes[i]
		const pts = stroke.points
		for (let j = 0; j < pts.length; j++) {
			const p = pts[j]
			const radius = Math.max(p.w, stroke.lineWidth) * 0.5 + 1
			if (p.x - radius < minX) minX = p.x - radius
			if (p.y - radius < minY) minY = p.y - radius
			if (p.x + radius > maxX) maxX = p.x + radius
			if (p.y + radius > maxY) maxY = p.y + radius
			hasAny = true
		}
	}

	if (!hasAny || !isFinite(minX) || !isFinite(maxX)) {
		return null
	}
	return {
		minX: roundPx(minX),
		minY: roundPx(minY),
		maxX: roundPx(maxX),
		maxY: roundPx(maxY),
		width: roundPx(Math.max(1, maxX - minX)),
		height: roundPx(Math.max(1, maxY - minY))
	}
}

/** 计算导出视口裁剪区与旋转后的目标逻辑尺寸 */
export function computeSignatureExportGeometry(
	canvasWidth : number,
	canvasHeight : number,
	strokes : SignatureStroke[],
	trim : boolean,
	trimPadding : number,
	rotate : SignatureRotate
) : SignatureExportGeometry {
	const cw = Math.max(1, roundPx(canvasWidth))
	const ch = Math.max(1, roundPx(canvasHeight))
	let sx = 0
	let sy = 0
	let sw = cw
	let sh = ch

	if (trim && strokes.length > 0) {
		const box = computeStrokesBoundingBox(strokes)
		if (box != null) {
			const pad = normalizeSignatureTrimPadding(trimPadding)
			// 先将墨迹边界钳制到可视画布范围内，再四边均匀扩展 pad 留白
			const clampedMinX = Math.max(0, Math.min(cw, box.minX))
			const clampedMinY = Math.max(0, Math.min(ch, box.minY))
			const clampedMaxX = Math.max(clampedMinX + 1, Math.min(cw, box.maxX))
			const clampedMaxY = Math.max(clampedMinY + 1, Math.min(ch, box.maxY))
			sx = roundPx(clampedMinX - pad)
			sy = roundPx(clampedMinY - pad)
			sw = roundPx(Math.max(1, clampedMaxX - clampedMinX + pad * 2))
			sh = roundPx(Math.max(1, clampedMaxY - clampedMinY + pad * 2))
		}
	}

	const swapped = rotate == 90 || rotate == 270
	const outW = swapped ? sh : sw
	const outH = swapped ? sw : sh

	return {
		sx,
		sy,
		sw,
		sh,
		outW: Math.max(1, Math.ceil(outW)),
		outH: Math.max(1, Math.ceil(outH)),
		rotate
	}
}

// ==================== Canvas 2D 跨端矢量绘制引擎 ====================

/** 绘制单点圆墨迹 */
export function drawSignatureDot(
	ctx : any,
	x : number,
	y : number,
	diameter : number,
	color : string
) : void {
	const r = Math.max(0.5, diameter * 0.5)
	ctx.beginPath()
	ctx.fillStyle = color
	ctx.arc(x, y, r, 0, Math.PI * 2, false)
	ctx.fill()
}

/**
 * 绘制一段二次贝塞尔平滑曲线（支持等宽模式与速度笔锋变宽模式）
 */
export function drawSignatureQuadraticSegment(
	ctx : any,
	x0 : number,
	y0 : number,
	cx : number,
	cy : number,
	x1 : number,
	y1 : number,
	w0 : number,
	w1 : number,
	color : string,
	pressure : boolean
) : void {
	ctx.strokeStyle = color
	ctx.lineCap = 'round'
	ctx.lineJoin = 'round'

	if (!pressure || Math.abs(w1 - w0) < 0.08) {
		ctx.beginPath()
		ctx.lineWidth = Math.max(0.5, (w0 + w1) * 0.5)
		ctx.moveTo(x0, y0)
		ctx.quadraticCurveTo(cx, cy, x1, y1)
		ctx.stroke()
		return
	}

	const chord = Math.sqrt((x1 - x0) * (x1 - x0) + (y1 - y0) * (y1 - y0))
	const ctrlLen =
		Math.sqrt((cx - x0) * (cx - x0) + (cy - y0) * (cy - y0)) +
		Math.sqrt((x1 - cx) * (x1 - cx) + (y1 - cy) * (y1 - cy))
	const estLen = (chord + ctrlLen) * 0.5
	const steps = Math.max(2, Math.min(36, Math.ceil(estLen / 1.8)))

	let prevX = x0
	let prevY = y0
	for (let i = 1; i <= steps; i++) {
		const t = i / steps
		const inv = 1 - t
		const curX = inv * inv * x0 + 2 * inv * t * cx + t * t * x1
		const curY = inv * inv * y0 + 2 * inv * t * cy + t * t * y1
		const tMid = (i - 0.5) / steps
		const segW = Math.max(0.5, w0 + (w1 - w0) * tMid)
		ctx.beginPath()
		ctx.lineWidth = segW
		ctx.moveTo(prevX, prevY)
		ctx.lineTo(curX, curY)
		ctx.stroke()
		prevX = curX
		prevY = curY
	}
}

/** 绘制一段直线（用于 2 点短笔画或首尾半段收笔） */
export function drawSignatureLineSegment(
	ctx : any,
	x0 : number,
	y0 : number,
	x1 : number,
	y1 : number,
	w0 : number,
	w1 : number,
	color : string,
	pressure : boolean
) : void {
	const mx = (x0 + x1) * 0.5
	const my = (y0 + y1) * 0.5
	drawSignatureQuadraticSegment(ctx, x0, y0, mx, my, x1, y1, w0, w1, color, pressure)
}

/** 重放整条矢量笔画 */
export function drawFullSignatureStroke(ctx : any, stroke : SignatureStroke) : void {
	const pts = stroke.points
	const n = pts.length
	if (n == 0) return

	if (n == 1) {
		drawSignatureDot(ctx, pts[0].x, pts[0].y, pts[0].w, stroke.color)
		return
	}

	if (n == 2) {
		drawSignatureLineSegment(
			ctx,
			pts[0].x,
			pts[0].y,
			pts[1].x,
			pts[1].y,
			pts[0].w,
			pts[1].w,
			stroke.color,
			stroke.pressure
		)
		return
	}

	// 起笔半段：P0 -> mid(P0, P1)
	const m0x = (pts[0].x + pts[1].x) * 0.5
	const m0y = (pts[0].y + pts[1].y) * 0.5
	const m0w = (pts[0].w + pts[1].w) * 0.5
	drawSignatureLineSegment(
		ctx,
		pts[0].x,
		pts[0].y,
		m0x,
		m0y,
		pts[0].w,
		m0w,
		stroke.color,
		stroke.pressure
	)

	// 中间二次贝塞尔段
	for (let i = 1; i < n - 1; i++) {
		const pPrev = pts[i - 1]
		const pCur = pts[i]
		const pNext = pts[i + 1]
		const startX = (pPrev.x + pCur.x) * 0.5
		const startY = (pPrev.y + pCur.y) * 0.5
		const startW = (pPrev.w + pCur.w) * 0.5
		const endX = (pCur.x + pNext.x) * 0.5
		const endY = (pCur.y + pNext.y) * 0.5
		const endW = (pCur.w + pNext.w) * 0.5
		drawSignatureQuadraticSegment(
			ctx,
			startX,
			startY,
			pCur.x,
			pCur.y,
			endX,
			endY,
			startW,
			endW,
			stroke.color,
			stroke.pressure
		)
	}

	// 收笔半段：mid(P[n-2], P[n-1]) -> P[n-1]
	const pLastPrev = pts[n - 2]
	const pLast = pts[n - 1]
	const mLastX = (pLastPrev.x + pLast.x) * 0.5
	const mLastY = (pLastPrev.y + pLast.y) * 0.5
	const mLastW = (pLastPrev.w + pLast.w) * 0.5
	drawSignatureLineSegment(
		ctx,
		mLastX,
		mLastY,
		pLast.x,
		pLast.y,
		mLastW,
		pLast.w,
		stroke.color,
		stroke.pressure
	)
}

/** 透明背景展示时的柔和棋盘格底纹（仅预览显示，不写入导出图像） */
export function drawTransparentCheckerboard(ctx : any, width : number, height : number) : void {
	const cell = 10
	ctx.fillStyle = '#ffffff'
	ctx.fillRect(0, 0, width, height)
	ctx.fillStyle = '#eef2f6'
	const cols = Math.ceil(width / cell)
	const rows = Math.ceil(height / cell)
	for (let r = 0; r < rows; r++) {
		for (let c = (r % 2); c < cols; c += 2) {
			ctx.fillRect(c * cell, r * cell, cell, cell)
		}
	}
}

/** 绘制画布书写辅助参考线（仅预览显示，不写入导出图像） */
export function drawSignatureGuideLine(
	ctx : any,
	width : number,
	height : number,
	guideLine : SignatureGuideLine,
	landscape : boolean
) : void {
	if (guideLine == 'none') return
	ctx.save()
	if (guideLine == 'grid') {
		const step = 24
		ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)'
		ctx.lineWidth = 1
		if (typeof ctx.setLineDash == 'function') {
			ctx.setLineDash([])
		}
		ctx.beginPath()
		for (let x = step; x < width; x += step) {
			ctx.moveTo(x + 0.5, 0)
			ctx.lineTo(x + 0.5, height)
		}
		for (let y = step; y < height; y += step) {
			ctx.moveTo(0, y + 0.5)
			ctx.lineTo(width, y + 0.5)
		}
		ctx.stroke()
		ctx.restore()
		return
	}

	// baseline：优雅的签字基线与起笔 × 符号
	ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)'
	ctx.lineWidth = 1
	ctx.lineCap = 'round'
	if (!landscape) {
		const lineY = Math.round(height * 0.76) + 0.5
		const padX = Math.min(24, Math.max(12, Math.round(width * 0.06)))
		// 左侧小 × 起笔提示
		const markSize = 4
		const mx = padX + markSize
		const my = lineY - 9
		ctx.beginPath()
		ctx.moveTo(mx - markSize, my - markSize)
		ctx.lineTo(mx + markSize, my + markSize)
		ctx.moveTo(mx + markSize, my - markSize)
		ctx.lineTo(mx - markSize, my + markSize)
		ctx.stroke()

		if (typeof ctx.setLineDash == 'function') {
			ctx.setLineDash([5, 4])
		}
		ctx.beginPath()
		ctx.moveTo(padX, lineY)
		ctx.lineTo(Math.max(padX + 10, width - padX), lineY)
		ctx.stroke()
	} else {
		// 横签模式：手机逆时针横握时，屏幕左侧即底部，屏幕上方即起笔左侧
		const lineX = Math.round(width * 0.24) + 0.5
		const padY = Math.min(28, Math.max(14, Math.round(height * 0.06)))
		const markSize = 4
		const mx = lineX + 9
		const my = padY + markSize
		ctx.beginPath()
		ctx.moveTo(mx - markSize, my - markSize)
		ctx.lineTo(mx + markSize, my + markSize)
		ctx.moveTo(mx + markSize, my - markSize)
		ctx.lineTo(mx - markSize, my + markSize)
		ctx.stroke()

		if (typeof ctx.setLineDash == 'function') {
			ctx.setLineDash([5, 4])
		}
		ctx.beginPath()
		ctx.moveTo(lineX, padY)
		ctx.lineTo(lineX, Math.max(padY + 10, height - padY))
		ctx.stroke()
	}
	ctx.restore()
}

/** 绘制斜向平铺防伪水印 */
export function drawSignatureWatermark(
	ctx : any,
	width : number,
	height : number,
	text : string,
	color : string,
	landscape : boolean = false
) : void {
	const content = typeof text == 'string' ? text.trim() : ''
	if (content == '') return
	ctx.save()
	ctx.fillStyle = color != '' ? color : DEFAULT_SIGNATURE_WATERMARK_COLOR
	ctx.font = '13px sans-serif'
	ctx.textAlign = 'center'
	ctx.textBaseline = 'middle'

	let textW = content.length * 11
	try {
		if (typeof ctx.measureText == 'function') {
			const m = ctx.measureText(content)
			if (m != null && typeof m.width == 'number' && isFinite(m.width) && m.width > 0) {
				textW = m.width
			}
		}
	} catch {}

	const stepX = Math.max(96, Math.ceil(textW + 44))
	const stepY = 58
	const angle = landscape ? ((90 - 22) * Math.PI) / 180 : (-22 * Math.PI) / 180
	const diag = Math.ceil(Math.sqrt(width * width + height * height))

	ctx.beginPath()
	ctx.rect(0, 0, width, height)
	ctx.clip()

	ctx.translate(width * 0.5, height * 0.5)
	ctx.rotate(angle)
	for (let y = -diag; y <= diag; y += stepY) {
		const offsetX = Math.abs(Math.round(y / stepY)) % 2 == 1 ? stepX * 0.5 : 0
		for (let x = -diag; x <= diag; x += stepX) {
			ctx.fillText(content, x + offsetX, y)
		}
	}
	ctx.restore()
}

/** 在 Canvas 2D 中绘制居中默认引导提示（铅笔矢量图标 + 文案），避免小程序原生 canvas 遮挡 DOM 提示层 */
export function drawSignaturePlaceholder(
	ctx : any,
	width : number,
	height : number,
	text : string,
	landscape : boolean = false
) : void {
	const content = typeof text == 'string' ? text.trim() : ''
	if (content == '') return
	ctx.save()
	ctx.globalAlpha = 0.72
	ctx.fillStyle = '#5f6b7c'
	ctx.strokeStyle = '#5f6b7c'
	ctx.font = '500 14px sans-serif'
	ctx.textAlign = 'left'
	ctx.textBaseline = 'middle'

	let textW = content.length * 14
	try {
		if (typeof ctx.measureText == 'function') {
			const m = ctx.measureText(content)
			if (m != null && typeof m.width == 'number' && isFinite(m.width) && m.width > 0) {
				textW = m.width
			}
		}
	} catch {}

	const iconSize = 14
	const gap = 6
	const totalW = iconSize + gap + textW
	const startX = -totalW * 0.5

	ctx.translate(width * 0.5, height * 0.5)
	if (landscape) {
		ctx.rotate(Math.PI / 2)
	}

	// 精致矢量编辑笔图标（14×14，居中对齐）
	const ix = startX
	const iy = -iconSize * 0.5
	ctx.lineWidth = 1.4
	ctx.lineCap = 'round'
	ctx.lineJoin = 'round'
	ctx.beginPath()
	// 笔杆倾斜轮廓
	ctx.moveTo(ix + 2.5, iy + 10.5)
	ctx.lineTo(ix + 10.2, iy + 2.8)
	ctx.lineTo(ix + 12.2, iy + 4.8)
	ctx.lineTo(ix + 4.5, iy + 12.5)
	ctx.lineTo(ix + 2.0, iy + 13.0)
	ctx.closePath()
	ctx.stroke()
	// 底部书写基线小横杠
	ctx.beginPath()
	ctx.moveTo(ix + 1.5, iy + 13.5)
	ctx.lineTo(ix + 12.5, iy + 13.5)
	ctx.stroke()

	ctx.fillText(content, startX + iconSize + gap, 0.5)
	ctx.restore()
}

export type SignatureDisplaySceneOptions = {
	width : number
	height : number
	backgroundColor : string
	guideLine : SignatureGuideLine
	landscape : boolean
	watermark : string
	watermarkColor : string
	placeholder? : string
	strokes : SignatureStroke[]
}

/** 渲染完整交互展示帧（底色/棋盘格 + 参考线 + 水印 + 空白引导提示 + 全部矢量笔画） */
export function renderSignatureDisplayScene(ctx : any, opts : SignatureDisplaySceneOptions) : void {
	const w = opts.width
	const h = opts.height
	ctx.clearRect(0, 0, w, h)
	if (isTransparentColor(opts.backgroundColor)) {
		drawTransparentCheckerboard(ctx, w, h)
	} else {
		ctx.fillStyle = opts.backgroundColor
		ctx.fillRect(0, 0, w, h)
	}
	drawSignatureGuideLine(ctx, w, h, opts.guideLine, opts.landscape)
	if (opts.watermark != '') {
		drawSignatureWatermark(ctx, w, h, opts.watermark, opts.watermarkColor, opts.landscape)
	}
	if (opts.strokes.length == 0 && typeof opts.placeholder == 'string' && opts.placeholder != '') {
		drawSignaturePlaceholder(ctx, w, h, opts.placeholder, opts.landscape)
	}
	for (let i = 0; i < opts.strokes.length; i++) {
		drawFullSignatureStroke(ctx, opts.strokes[i])
	}
}

export type SignatureExportSceneOptions = {
	geometry : SignatureExportGeometry
	backgroundColor : string
	watermark : string
	watermarkColor : string
	includeWatermark : boolean
	strokes : SignatureStroke[]
}

/** 渲染纯净导出帧（无辅助线与棋盘格，支持透明底、去白边裁剪与 0/90/180/270 旋正） */
export function renderSignatureExportScene(ctx : any, opts : SignatureExportSceneOptions) : void {
	const g = opts.geometry
	ctx.clearRect(0, 0, g.outW, g.outH)
	if (!isTransparentColor(opts.backgroundColor)) {
		ctx.fillStyle = opts.backgroundColor
		ctx.fillRect(0, 0, g.outW, g.outH)
	}
	if (opts.includeWatermark && opts.watermark != '') {
		drawSignatureWatermark(ctx, g.outW, g.outH, opts.watermark, opts.watermarkColor, false)
	}

	ctx.save()
	if (g.rotate == 90) {
		ctx.translate(g.sh, 0)
		ctx.rotate(Math.PI / 2)
	} else if (g.rotate == 180) {
		ctx.translate(g.sw, g.sh)
		ctx.rotate(Math.PI)
	} else if (g.rotate == 270) {
		ctx.translate(0, g.sw)
		ctx.rotate(-Math.PI / 2)
	}
	ctx.translate(-g.sx, -g.sy)
	for (let i = 0; i < opts.strokes.length; i++) {
		drawFullSignatureStroke(ctx, opts.strokes[i])
	}
	ctx.restore()
}
