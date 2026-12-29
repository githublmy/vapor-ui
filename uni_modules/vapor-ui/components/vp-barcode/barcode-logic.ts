/**
 * vp-barcode 纯逻辑与 Canvas 2D 绘制几何计算模块（不依赖 DOM / uni API）
 */

import { clampInt, clampNumber, normalizeLength, parseLengthToPx, resolveEnum, roundPx } from '../../utils/style'
import type {
	BarcodeEncodingResult,
	BarcodeFontWeight,
	BarcodeFormat,
	BarcodeTextAlign,
	BarcodeTextPosition
} from './types'

export const DEFAULT_BARCODE_HEIGHT = 80
export const MIN_BARCODE_HEIGHT = 24
export const MAX_BARCODE_HEIGHT = 400
export const DEFAULT_BAR_WIDTH = 2
export const DEFAULT_BARCODE_MARGIN = 10
export const DEFAULT_BARCODE_FONT_SIZE = 14
export const DEFAULT_BARCODE_TEXT_MARGIN = 6
export const DEFAULT_BARCODE_LINE_COLOR = '#111827'
export const DEFAULT_BARCODE_BG = '#ffffff'

const FORMAT_LIST : readonly BarcodeFormat[] = [
	'CODE128', 'CODE128A', 'CODE128B', 'CODE128C',
	'EAN13', 'EAN8', 'UPCA',
	'CODE39', 'ITF14', 'ITF', 'CODABAR'
]
const TEXT_ALIGNS : readonly BarcodeTextAlign[] = ['left', 'center', 'right']
const TEXT_POSITIONS : readonly BarcodeTextPosition[] = ['bottom', 'top']
const FONT_WEIGHTS : readonly BarcodeFontWeight[] = ['normal', 'bold']

export function resolveBarcodeFormat(raw : any) : BarcodeFormat {
	if (typeof raw == 'string') {
		const cleaned = raw.trim().toUpperCase().replace(/[\s_-]+/g, '')
		if (cleaned == 'UPC') return 'UPCA'
		return resolveEnum<BarcodeFormat>(cleaned, FORMAT_LIST, 'CODE128')
	}
	return 'CODE128'
}

export function resolveBarcodeTextAlign(raw : any) : BarcodeTextAlign {
	return resolveEnum<BarcodeTextAlign>(raw, TEXT_ALIGNS, 'center')
}

export function resolveBarcodeTextPosition(raw : any) : BarcodeTextPosition {
	return resolveEnum<BarcodeTextPosition>(raw, TEXT_POSITIONS, 'bottom')
}

export function resolveBarcodeFontWeight(raw : any) : BarcodeFontWeight {
	return resolveEnum<BarcodeFontWeight>(raw, FONT_WEIGHTS, 'normal')
}

export function normalizeBarWidth(raw : any) : number {
	return roundPx(clampNumber(raw, 1, 6, DEFAULT_BAR_WIDTH))
}

export function normalizeBarcodeMargin(raw : any) : number {
	return clampInt(raw, 0, 48, DEFAULT_BARCODE_MARGIN)
}

export function normalizeBarcodeFontSize(raw : any) : number {
	return clampInt(raw, 10, 28, DEFAULT_BARCODE_FONT_SIZE)
}

export function normalizeBarcodeTextMargin(raw : any) : number {
	return clampInt(raw, 0, 24, DEFAULT_BARCODE_TEXT_MARGIN)
}

export function resolveBarcodeHeightPx(raw : number | string | null | undefined, screenWidth : number = 375) : number {
	const parsed = parseLengthToPx(raw, screenWidth, false, true)
	if (parsed == null) return DEFAULT_BARCODE_HEIGHT
	return roundPx(Math.min(MAX_BARCODE_HEIGHT, Math.max(MIN_BARCODE_HEIGHT, parsed)))
}

export function resolveBarcodeColor(raw : string | null | undefined, fallback : string) : string {
	const val = typeof raw == 'string' ? raw.trim() : ''
	return val != '' ? val : fallback
}

/** 解析用户传入的宽度规格：支持空（自适应自然宽）、百分比（如 "100%"）或固定 px/rpx */
export function resolveBarcodeWidthSpec(
	raw : number | string | null | undefined,
	screenWidth : number = 375
) : { mode : 'auto' | 'percent' | 'fixed'; css : string; px : number } {
	if (raw == null || (typeof raw == 'string' && raw.trim() == '')) {
		return { mode: 'auto', css: '', px: 0 }
	}
	const css = normalizeLength(raw, {
		allowZero: false,
		allowPercent: true,
		units: 'cross-platform'
	})
	if (css == '') {
		return { mode: 'auto', css: '', px: 0 }
	}
	if (css.endsWith('%')) {
		return { mode: 'percent', css, px: 0 }
	}
	const px = parseLengthToPx(css, screenWidth, false, true)
	if (px == null || px <= 0) {
		return { mode: 'auto', css: '', px: 0 }
	}
	const clamped = roundPx(Math.min(1200, Math.max(80, px)))
	return { mode: 'fixed', css: `${clamped}px`, px: clamped }
}

export type BarcodeLayoutMetrics = {
	canvasWidth : number
	canvasHeight : number
	barStartX : number
	barTopY : number
	barHeight : number
	guardBarHeight : number
	moduleWidth : number
	barsTotalWidth : number
	textY : number
	textAreaHeight : number
	useGroupedGuardText : boolean
}

/**
 * 计算条形码画布与条纹、明文的精确逻辑坐标
 * 保证左右静区充足、窄屏下自动等比收缩不裁切任何条纹。
 */
export function computeBarcodeLayout(params : {
	encoded : BarcodeEncodingResult
	barWidth : number
	barHeight : number
	margin : number
	displayValue : boolean
	customText : string
	textPosition : BarcodeTextPosition
	textMargin : number
	fontSize : number
	flat : boolean
	targetWidth : number
}) : BarcodeLayoutMetrics {
	const {
		encoded,
		barWidth,
		barHeight,
		margin,
		displayValue,
		customText,
		textPosition,
		textMargin,
		fontSize,
		flat,
		targetWidth
	} = params

	const totalModules = Math.max(1, encoded.totalModules)
	const hasCustomText = customText.trim() != ''
	const useGroupedGuardText =
		displayValue &&
		!hasCustomText &&
		!flat &&
		textPosition == 'bottom' &&
		encoded.hasGuardBars &&
		encoded.textGroups.length > 0

	// 保护条下探高度（仅 EAN/UPC 非 flat 且开启分组底部明文时启用）
	const guardExtra = useGroupedGuardText ? Math.min(roundPx(fontSize * 0.55), 10) : 0
	const textLineHeight = displayValue ? Math.ceil(fontSize * 1.25) : 0
	const textAreaHeight = displayValue
		? (useGroupedGuardText ? Math.max(textLineHeight, guardExtra + Math.ceil(fontSize * 0.7)) : textMargin + textLineHeight)
		: 0

	// EAN-13 / UPC-A 两侧有外置首位/末位数字，预留至少 10 模块静区宽度；其余码制预留至少 8 模块或 margin
	const extraLeftModules = useGroupedGuardText && encoded.textGroups[0].startModule < 0 ? 11 : 8
	const extraRightModules = useGroupedGuardText && encoded.textGroups[encoded.textGroups.length - 1].endModule > totalModules ? 11 : 8

	const naturalPadLeft = Math.max(margin, Math.ceil(extraLeftModules * barWidth))
	const naturalPadRight = Math.max(margin, Math.ceil(extraRightModules * barWidth))
	const naturalWidth = Math.ceil(totalModules * barWidth + naturalPadLeft + naturalPadRight)

	let canvasWidth = targetWidth > 0 ? Math.round(targetWidth) : naturalWidth
	canvasWidth = Math.max(80, canvasWidth)

	// 根据最终画布宽度反算单模块宽度：放得下时优先保持 barWidth 居中，超出时自动等比压缩确保条码完整可扫
	const minPadFactor = (extraLeftModules + extraRightModules)
	const maxDesiredModulesSpan = totalModules + minPadFactor
	let moduleWidth = barWidth
	if (canvasWidth < naturalWidth) {
		const avail = Math.max(40, canvasWidth - Math.min(margin * 2, 16))
		const fitBySpan = canvasWidth / maxDesiredModulesSpan
		const fitByMargin = avail / totalModules
		moduleWidth = Math.max(0.5, Math.min(barWidth, fitBySpan, fitByMargin))
	}

	const barsTotalWidth = roundPx(totalModules * moduleWidth)
	const leftQuietNeeded = useGroupedGuardText && encoded.textGroups[0].startModule < 0
		? roundPx(extraLeftModules * moduleWidth)
		: 0
	const rightQuietNeeded = useGroupedGuardText && encoded.textGroups[encoded.textGroups.length - 1].endModule > totalModules
		? roundPx(extraRightModules * moduleWidth)
		: 0

	// 默认水平居中；若左侧有 EAN-13 外置数字而右侧无，则微调偏右保证视觉重心均衡且不截断首位数字
	let barStartX = roundPx((canvasWidth - barsTotalWidth) / 2)
	if (leftQuietNeeded > 0 && rightQuietNeeded == 0) {
		const shift = roundPx((leftQuietNeeded - Math.min(margin, leftQuietNeeded * 0.4)) / 2)
		barStartX = roundPx(Math.max(leftQuietNeeded * 0.85, Math.min(canvasWidth - barsTotalWidth - margin, barStartX + shift)))
	}

	const canvasHeight = Math.ceil(margin * 2 + barHeight + textAreaHeight)
	const barTopY = displayValue && textPosition == 'top'
		? roundPx(margin + textLineHeight + textMargin)
		: margin

	const textY = textPosition == 'top'
		? roundPx(margin + textLineHeight * 0.5)
		: (useGroupedGuardText
			? roundPx(barTopY + barHeight + textLineHeight * 0.52)
			: roundPx(barTopY + barHeight + textMargin + textLineHeight * 0.5))

	return {
		canvasWidth,
		canvasHeight,
		barStartX,
		barTopY,
		barHeight,
		guardBarHeight: roundPx(barHeight + guardExtra),
		moduleWidth,
		barsTotalWidth,
		textY,
		textAreaHeight,
		useGroupedGuardText
	}
}

export type BarcodeDrawOptions = {
	encoded : BarcodeEncodingResult
	layout : BarcodeLayoutMetrics
	lineColor : string
	backgroundColor : string
	displayValue : boolean
	customText : string
	textAlign : BarcodeTextAlign
	fontSize : number
	fontWeight : BarcodeFontWeight
	textColor : string
}

/** 将条形码条纹与明文绘制到 Canvas 2D 上下文 */
export function renderBarcodeToCanvas(ctx : any, opts : BarcodeDrawOptions) : void {
	const {
		encoded,
		layout,
		lineColor,
		backgroundColor,
		displayValue,
		customText,
		textAlign,
		fontSize,
		fontWeight,
		textColor
	} = opts

	// 1. 背景与安全静区底色
	ctx.clearRect(0, 0, layout.canvasWidth, layout.canvasHeight)
	ctx.fillStyle = backgroundColor
	ctx.fillRect(0, 0, layout.canvasWidth, layout.canvasHeight)

	// 2. 绘制所有深色竖条（按边缘坐标差计算宽度，避免累积浮点误差）
	ctx.fillStyle = lineColor
	const bars = encoded.bars
	const startX = layout.barStartX
	const topY = layout.barTopY
	const modW = layout.moduleWidth

	for (let i = 0; i < bars.length; i++) {
		const bar = bars[i]
		const x1 = startX + bar.x * modW
		const x2 = startX + (bar.x + bar.width) * modW
		const h = bar.guard && layout.useGroupedGuardText ? layout.guardBarHeight : layout.barHeight
		ctx.fillRect(x1, topY, Math.max(0.5, x2 - x1), h)
	}

	// 3. 绘制明文数字 / 自定义文本
	if (!displayValue) return
	const label = customText.trim() != '' ? customText.trim() : encoded.displayText
	if (label == '') return

	const effectiveFontSize = layout.useGroupedGuardText
		? Math.max(10, Math.min(fontSize, Math.round(modW * 7.5)))
		: fontSize

	ctx.fillStyle = textColor != '' ? textColor : lineColor
	ctx.font = `${fontWeight == 'bold' ? 'bold ' : ''}${effectiveFontSize}px sans-serif`
	ctx.textBaseline = 'middle'

	if (layout.useGroupedGuardText) {
		ctx.textAlign = 'center'
		const groups = encoded.textGroups
		for (let i = 0; i < groups.length; i++) {
			const g = groups[i]
			const gx1 = startX + g.startModule * modW
			const gx2 = startX + g.endModule * modW
			const chars = g.text
			if (chars.length <= 1) {
				ctx.fillText(chars, (gx1 + gx2) / 2, layout.textY)
			} else {
				// 逐字符均匀分布于对应数据段内，贴合国际商品条码视觉规范且不依赖 App 未支持的 letterSpacing
				const step = (gx2 - gx1) / chars.length
				for (let k = 0; k < chars.length; k++) {
					ctx.fillText(chars.charAt(k), gx1 + step * (k + 0.5), layout.textY)
				}
			}
		}
		return
	}

	if (textAlign == 'left') {
		ctx.textAlign = 'left'
		ctx.fillText(label, startX, layout.textY)
	} else if (textAlign == 'right') {
		ctx.textAlign = 'right'
		ctx.fillText(label, startX + layout.barsTotalWidth, layout.textY)
	} else {
		ctx.textAlign = 'center'
		ctx.fillText(label, startX + layout.barsTotalWidth / 2, layout.textY)
	}
}
