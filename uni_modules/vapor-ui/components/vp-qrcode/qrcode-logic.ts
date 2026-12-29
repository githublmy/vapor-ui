/**
 * vp-qrcode 纯逻辑与绘制几何计算模块（不依赖 DOM / uni API，便于单元测试）
 */

import { clampInt, normalizeLength, parseLengthToPx, resolveEnum, roundPx } from '../../utils/style'
import { traceRoundedRectPath } from '../../utils/canvas-export'
import type {
	QrcodeDotStyle,
	QrcodeErrorLevel,
	QrcodeEyeStyle,
	QrcodeLogoLayout,
	QrcodeMatrix,
	QrcodeStatus
} from './types'

export const DEFAULT_QRCODE_SIZE = 180
export const MIN_QRCODE_SIZE = 64
export const MAX_QRCODE_SIZE = 1024
export const DEFAULT_QRCODE_MARGIN = 2
export const DEFAULT_QRCODE_COLOR = '#111827'
export const DEFAULT_QRCODE_BG = '#ffffff'

const ERROR_LEVELS : readonly QrcodeErrorLevel[] = ['L', 'M', 'Q', 'H']
const STATUS_LIST : readonly QrcodeStatus[] = ['active', 'loading', 'expired', 'scanned']
const DOT_STYLES : readonly QrcodeDotStyle[] = ['square', 'rounded', 'dots']
const EYE_STYLES : readonly QrcodeEyeStyle[] = ['square', 'rounded', 'circle']

export function resolveQrcodeErrorLevel(raw : any) : QrcodeErrorLevel {
	if (typeof raw == 'string') {
		const upper = raw.trim().toUpperCase()
		return resolveEnum<QrcodeErrorLevel>(upper, ERROR_LEVELS, 'M')
	}
	return 'M'
}

export function resolveQrcodeStatus(raw : any) : QrcodeStatus {
	return resolveEnum<QrcodeStatus>(raw, STATUS_LIST, 'active')
}

export function resolveQrcodeDotStyle(raw : any) : QrcodeDotStyle {
	return resolveEnum<QrcodeDotStyle>(raw, DOT_STYLES, 'square')
}

export function resolveQrcodeEyeStyle(raw : any) : QrcodeEyeStyle {
	return resolveEnum<QrcodeEyeStyle>(raw, EYE_STYLES, 'square')
}

export function normalizeQrcodeMargin(raw : any) : number {
	return clampInt(raw, 0, 10, DEFAULT_QRCODE_MARGIN)
}

/** 归一化二维码 CSS 边长字符串 */
export function normalizeQrcodeSizeCss(raw : number | string | null | undefined) : string {
	const css = normalizeLength(raw, {
		allowZero: false,
		allowPercent: false,
		units: 'cross-platform'
	})
	return css != '' ? css : `${DEFAULT_QRCODE_SIZE}px`
}

/** 解析二维码逻辑像素边长（优先按精确 px/rpx 解析避免动态改 size 时读取滞后 offsetWidth，无法解析时回退 layoutSize） */
export function resolveQrcodeSizePx(
	raw : number | string | null | undefined,
	screenWidth : number = 375,
	layoutSize : number = 0
) : number {
	const parsed = parseLengthToPx(raw, screenWidth, false, true)
	if (parsed != null) {
		return roundPx(Math.min(MAX_QRCODE_SIZE, Math.max(MIN_QRCODE_SIZE, parsed)))
	}
	if (typeof layoutSize == 'number' && isFinite(layoutSize) && layoutSize >= MIN_QRCODE_SIZE) {
		return roundPx(Math.min(MAX_QRCODE_SIZE, layoutSize))
	}
	return DEFAULT_QRCODE_SIZE
}

/** 归一化前景配色：返回合法颜色列表（1 个为纯色，2~5 个为线性渐变色标） */
export function resolveQrcodeColors(raw : string | string[] | null | undefined) : string[] {
	if (Array.isArray(raw)) {
		const list : string[] = []
		for (let i = 0; i < raw.length && list.length < 5; i++) {
			const c = typeof raw[i] == 'string' ? raw[i].trim() : ''
			if (c != '') list.push(c)
		}
		if (list.length > 0) return list
	} else if (typeof raw == 'string') {
		const c = raw.trim()
		if (c != '') return [c]
	}
	return [DEFAULT_QRCODE_COLOR]
}

export function resolveQrcodeBackground(raw : string | null | undefined) : string {
	const bg = typeof raw == 'string' ? raw.trim() : ''
	return bg != '' ? bg : DEFAULT_QRCODE_BG
}

/**
 * 计算中心 Logo 与留白底衬的精确像素布局
 * 限制图片边长不超过画布 26%、含底衬总遮挡边长不超过 30%，防止过度遮挡导致无法扫码。
 */
export function resolveQrcodeLogoLayout(
	canvasSize : number,
	iconSizeRaw : number | string | null | undefined,
	iconPaddingRaw : number | null | undefined,
	iconBorderRadiusRaw : number | null | undefined,
	screenWidth : number = 375
) : QrcodeLogoLayout {
	const defaultImgSize = roundPx(canvasSize * 0.21)
	const parsed = parseLengthToPx(iconSizeRaw, screenWidth, false, true)
	const maxImgSize = roundPx(canvasSize * 0.26)
	const minImgSize = 16
	const rawImgSize = parsed != null && parsed > 0 ? parsed : defaultImgSize
	const imgSize = roundPx(Math.min(maxImgSize, Math.max(minImgSize, rawImgSize)))

	const padding = clampInt(iconPaddingRaw, 0, Math.max(2, Math.floor(canvasSize * 0.05)), 4)
	const maxBoxSize = roundPx(canvasSize * 0.30)
	const boxSize = roundPx(Math.min(maxBoxSize, imgSize + padding * 2))
	const actualImgSize = roundPx(Math.max(12, boxSize - padding * 2))

	const rawRadius = typeof iconBorderRadiusRaw == 'number' && isFinite(iconBorderRadiusRaw) && iconBorderRadiusRaw >= 0
		? iconBorderRadiusRaw
		: 6
	const boxRadius = roundPx(Math.min(boxSize / 2, rawRadius))
	const imgRadius = roundPx(Math.max(0, Math.min(actualImgSize / 2, boxRadius - padding * 0.5)))

	const boxX = roundPx((canvasSize - boxSize) / 2)
	const boxY = roundPx((canvasSize - boxSize) / 2)
	const imgX = roundPx((canvasSize - actualImgSize) / 2)
	const imgY = roundPx((canvasSize - actualImgSize) / 2)

	return {
		boxX,
		boxY,
		boxSize,
		boxRadius,
		imgX,
		imgY,
		imgSize: actualImgSize,
		imgRadius
	}
}

export type QrcodeDrawOptions = {
	matrix : QrcodeMatrix
	canvasSize : number
	margin : number
	colors : string[]
	backgroundColor : string
	dotStyle : QrcodeDotStyle
	eyeStyle : QrcodeEyeStyle
	eyeColor : string
	hasLogo : boolean
	logoLayout : QrcodeLogoLayout | null
	logoBgColor : string
}

/**
 * 构建前景填充样式（单色或对角线线性渐变，最多 5 色标兼容全端 Canvas2D）
 */
function buildFillStyle(ctx : any, colors : string[], size : number) : any {
	if (colors.length <= 1 || typeof ctx.createLinearGradient != 'function') {
		return colors[0] || DEFAULT_QRCODE_COLOR
	}
	const grad = ctx.createLinearGradient(0, 0, size, size)
	const lastIdx = colors.length - 1
	for (let i = 0; i < colors.length; i++) {
		grad.addColorStop(i / lastIdx, colors[i])
	}
	return grad
}

/** 绘制单个 7x7 定位码眼（支持 square / rounded / circle 三种形态） */
function drawFinderEye(
	ctx : any,
	x : number,
	y : number,
	cell : number,
	eyeStyle : QrcodeEyeStyle,
	fgFill : any,
	bgColor : string
) : void {
	const outerSize = cell * 7
	const midOffset = cell
	const midSize = cell * 5
	const innerOffset = cell * 2
	const innerSize = cell * 3

	if (eyeStyle == 'circle') {
		const cx = x + outerSize / 2
		const cy = y + outerSize / 2
		ctx.fillStyle = fgFill
		ctx.beginPath()
		ctx.arc(cx, cy, outerSize / 2, 0, Math.PI * 2, false)
		ctx.fill()

		ctx.fillStyle = bgColor
		ctx.beginPath()
		ctx.arc(cx, cy, midSize / 2, 0, Math.PI * 2, false)
		ctx.fill()

		ctx.fillStyle = fgFill
		ctx.beginPath()
		ctx.arc(cx, cy, innerSize / 2, 0, Math.PI * 2, false)
		ctx.fill()
		return
	}

	if (eyeStyle == 'rounded') {
		ctx.fillStyle = fgFill
		traceRoundedRectPath(ctx, x, y, outerSize, outerSize, cell * 1.6)
		ctx.fill()

		ctx.fillStyle = bgColor
		traceRoundedRectPath(ctx, x + midOffset, y + midOffset, midSize, midSize, cell * 1.1)
		ctx.fill()

		ctx.fillStyle = fgFill
		traceRoundedRectPath(ctx, x + innerOffset, y + innerOffset, innerSize, innerSize, cell * 0.75)
		ctx.fill()
		return
	}

	// 默认 square：标准锐利方框
	ctx.fillStyle = fgFill
	ctx.fillRect(x, y, outerSize, outerSize)
	ctx.fillStyle = bgColor
	ctx.fillRect(x + midOffset, y + midOffset, midSize, midSize)
	ctx.fillStyle = fgFill
	ctx.fillRect(x + innerOffset, y + innerOffset, innerSize, innerSize)
}

/**
 * 在 Canvas 2D 上下文中绘制完整二维码（不含外部图片，图片由组件加载后叠绘）
 */
export function renderQrcodeToCanvas(ctx : any, opts : QrcodeDrawOptions) : void {
	const { matrix, canvasSize, margin, colors, backgroundColor, dotStyle, eyeStyle, eyeColor } = opts
	const totalModules = matrix.size + margin * 2
	const cell = canvasSize / totalModules

	// 1. 填充背景色（含安全静区）
	ctx.clearRect(0, 0, canvasSize, canvasSize)
	ctx.fillStyle = backgroundColor
	ctx.fillRect(0, 0, canvasSize, canvasSize)

	const fgFill = buildFillStyle(ctx, colors, canvasSize)
	const eyeFill = eyeColor != '' ? eyeColor : fgFill

	// 2. 绘制非定位码眼的数据与功能模块
	ctx.fillStyle = fgFill
	// 对 square 形态做微量浮点边界对齐，避免不同 DPR 缩放下模块间出现 0.5px 浅色发丝缝
	const seamOverlap = dotStyle == 'square' ? 0.35 : 0
	const dotRadius = cell * 0.32
	const circleRadius = cell * 0.44

	for (let r = 0; r < matrix.size; r++) {
		const row = matrix.modules[r]
		const finderRow = matrix.isFinder[r]
		const y = (r + margin) * cell

		if (dotStyle == 'square') {
			// 横向合并连续深色方块为单次 fillRect，既减少绘制指令数又彻底消除水平接缝
			let runStart = -1
			for (let c = 0; c <= matrix.size; c++) {
				const isDark = c < matrix.size && row[c] && !finderRow[c]
				if (isDark) {
					if (runStart < 0) runStart = c
				} else if (runStart >= 0) {
					const rx = (runStart + margin) * cell
					const rw = (c - runStart) * cell + seamOverlap
					ctx.fillRect(rx, y, rw, cell + seamOverlap)
					runStart = -1
				}
			}
			continue
		}

		for (let c = 0; c < matrix.size; c++) {
			if (!row[c] || finderRow[c]) continue
			const x = (c + margin) * cell
			if (dotStyle == 'dots') {
				ctx.beginPath()
				ctx.arc(x + cell / 2, y + cell / 2, circleRadius, 0, Math.PI * 2, false)
				ctx.fill()
			} else {
				const inset = cell * 0.06
				traceRoundedRectPath(ctx, x + inset, y + inset, cell - inset * 2, cell - inset * 2, dotRadius)
				ctx.fill()
			}
		}
	}

	// 3. 绘制三个 7x7 定位码眼
	const eyePositions = [
		[0, 0],
		[0, matrix.size - 7],
		[matrix.size - 7, 0]
	]
	for (let i = 0; i < eyePositions.length; i++) {
		const er = eyePositions[i][0]
		const ec = eyePositions[i][1]
		drawFinderEye(ctx, (ec + margin) * cell, (er + margin) * cell, cell, eyeStyle, eyeFill, backgroundColor)
	}

	// 4. 如有中心 Logo，先绘制圆角白底衬托（即便图片加载中也能预先留出干净区域）
	if (opts.hasLogo && opts.logoLayout != null) {
		const l = opts.logoLayout
		ctx.fillStyle = opts.logoBgColor != '' ? opts.logoBgColor : backgroundColor
		traceRoundedRectPath(ctx, l.boxX, l.boxY, l.boxSize, l.boxSize, l.boxRadius)
		ctx.fill()
	}
}

/** 将已加载完成的 Logo 图片圆角裁剪叠绘到二维码中心 */
export function drawQrcodeLogoImage(
	ctx : any,
	image : any,
	layout : QrcodeLogoLayout,
	logoBgColor : string
) : void {
	if (ctx == null || image == null) return
	ctx.save()
	ctx.fillStyle = logoBgColor
	traceRoundedRectPath(ctx, layout.boxX, layout.boxY, layout.boxSize, layout.boxSize, layout.boxRadius)
	ctx.fill()
	traceRoundedRectPath(ctx, layout.imgX, layout.imgY, layout.imgSize, layout.imgSize, layout.imgRadius)
	ctx.clip()
	ctx.drawImage(image, layout.imgX, layout.imgY, layout.imgSize, layout.imgSize)
	ctx.restore()
}
