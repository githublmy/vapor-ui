/**
 * vp-watermark 水印纯逻辑与跨端 Canvas 2D / DOM 网格双引擎几何计算
 *
 * 与 Vue / uni 运行时完全解耦，保证 Web / App 蒸汽模式 / 微信小程序三端像素级几何一致，
 * 并便于单元测试全覆盖：
 *   - 单行 / 多行文本与图文混排排版计算；
 *   - 周期性平铺画布尺寸与 3×3 环绕绘制（任意角度、零间距亦无缝不裁字）；
 *   - 交错砖墙排列（奇偶行半步长错位）统一锚点公式；
 *   - 像素级灰度去色处理（支持图片水印 grayscale）；
 *   - DOM 网格瓦片坐标批量生成与节点上限保护（供 App 蒸汽模式 flatten 拍平渲染与小程序兜底）。
 */

import { clampInt, clampNumber, resolveEnum, roundPx } from '../../utils/style'
import type {
	WatermarkDomTile,
	WatermarkFontStyle,
	WatermarkFontWeight,
	WatermarkTextAlign,
	WatermarkTileMetrics
} from './types'

export const DEFAULT_WATERMARK_WIDTH = 120
export const DEFAULT_WATERMARK_HEIGHT = 64
export const DEFAULT_WATERMARK_GAP_X = 60
export const DEFAULT_WATERMARK_GAP_Y = 60
export const DEFAULT_WATERMARK_ROTATE = -22
export const DEFAULT_WATERMARK_FONT_SIZE = 14
export const DEFAULT_WATERMARK_FONT_FAMILY = 'sans-serif'
export const DEFAULT_WATERMARK_IMAGE_TEXT_GAP = 6
export const DEFAULT_WATERMARK_Z_INDEX = 880
export const DEFAULT_WATERMARK_COLOR_LIGHT = 'rgba(15, 23, 42, 0.12)'
export const DEFAULT_WATERMARK_COLOR_DARK = 'rgba(241, 245, 249, 0.14)'
export const MAX_WATERMARK_DOM_TILES = 240

const TEXT_ALIGNS : readonly WatermarkTextAlign[] = ['left', 'center', 'right']
const FONT_STYLES : readonly WatermarkFontStyle[] = ['normal', 'italic']

/** 归一化水印文字内容为非空行数组（支持字符串内 \n 换行与字符串数组） */
export function resolveWatermarkLines(content : string | string[] | null | undefined) : string[] {
	if (content == null) return []
	const lines : string[] = []
	const pushRaw = (raw : any) : void => {
		if (raw == null) return
		const str = String(raw)
		if (str == '') return
		const parts = str.split(/\r?\n/)
		for (let i = 0; i < parts.length; i++) {
			const line = parts[i].trim()
			if (line != '') {
				lines.push(line)
			}
		}
	}
	if (Array.isArray(content)) {
		for (let i = 0; i < content.length; i++) {
			pushRaw(content[i])
		}
	} else {
		pushRaw(content)
	}
	return lines
}

/** 归一化图片水印地址 */
export function resolveWatermarkImage(image : string | null | undefined) : string {
	return typeof image == 'string' ? image.trim() : ''
}

/** 归一化水印文字颜色（留空按深浅主题返回默认通透色；图文低 opacity 时自动补偿防止文字过淡） */
export function resolveWatermarkColor(
	color : string | null | undefined,
	isDark : boolean = false,
	opacity : number = 1
) : string {
	if (typeof color == 'string') {
		const trimmed = color.trim()
		if (trimmed != '') return trimmed
	}
	const baseAlpha = isDark ? 0.14 : 0.12
	const safeOpacity = typeof opacity == 'number' && isFinite(opacity) && opacity > 0 && opacity < 1 ? opacity : 1
	if (safeOpacity >= 0.99) {
		return isDark ? DEFAULT_WATERMARK_COLOR_DARK : DEFAULT_WATERMARK_COLOR_LIGHT
	}
	const compensated = Math.min(0.85, roundPx(baseAlpha / safeOpacity))
	return isDark ? `rgba(241, 245, 249, ${compensated})` : `rgba(15, 23, 42, ${compensated})`
}

/**
 * 解析 Web 端静态资源路径（适配子路径部署如 base: "/vapor-ui/demo/"）
 * 仅对站内根相对路径（如 "/static/logo.png"）补齐 base 前缀，保留网络地址、协议相对路径与 DataURL 原样。
 */
export function resolveWebImageUrl(src : string, baseUrl : string = '/') : string {
	const raw = typeof src == 'string' ? src.trim() : ''
	if (raw == '') return ''
	if (
		raw.startsWith('data:') ||
		raw.startsWith('blob:') ||
		raw.startsWith('//') ||
		/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(raw)
	) {
		return raw
	}
	if (!raw.startsWith('/')) {
		return raw
	}
	let base = typeof baseUrl == 'string' ? baseUrl.trim() : '/'
	if (base == '' || base == '/' || base == './') {
		return raw
	}
	if (!base.startsWith('/')) {
		base = '/' + base
	}
	if (!base.endsWith('/')) {
		base = base + '/'
	}
	if (raw.startsWith(base)) {
		return raw
	}
	return base + raw.slice(1)
}

/** 归一化不透明度（0 ~ 1） */
export function normalizeWatermarkOpacity(raw : number | null | undefined) : number {
	return roundPx(clampNumber(raw, 0, 1, 1))
}

/** 归一化旋转角度（-180 ~ 180 deg） */
export function normalizeWatermarkRotate(raw : number | null | undefined) : number {
	return roundPx(clampNumber(raw, -180, 180, DEFAULT_WATERMARK_ROTATE))
}

/** 归一化字号（10 ~ 48px） */
export function normalizeWatermarkFontSize(raw : number | null | undefined) : number {
	return roundPx(clampNumber(raw, 10, 48, DEFAULT_WATERMARK_FONT_SIZE))
}

/** 归一化行高（px；<= 0 时按 fontSize * 1.45 自动计算） */
export function resolveWatermarkLineHeight(raw : number | null | undefined, fontSize : number) : number {
	const fs = normalizeWatermarkFontSize(fontSize)
	if (typeof raw == 'number' && isFinite(raw) && raw > 0) {
		return roundPx(clampNumber(raw, fs, fs * 3, Math.round(fs * 1.45)))
	}
	return Math.round(fs * 1.45)
}

/** 归一化字重为标准 CSS/Canvas 字符串 */
export function resolveWatermarkFontWeight(raw : WatermarkFontWeight | null | undefined) : string {
	if (typeof raw == 'number' && isFinite(raw)) {
		return String(clampInt(raw, 100, 900, 400))
	}
	if (raw == 'bold') return '700'
	if (raw == 'medium') return '500'
	return '400'
}

/** 归一化字体风格 */
export function resolveWatermarkFontStyle(raw : any) : WatermarkFontStyle {
	return resolveEnum<WatermarkFontStyle>(raw, FONT_STYLES, 'normal')
}

/** 归一化字体族 */
export function resolveWatermarkFontFamily(raw : string | null | undefined) : string {
	if (typeof raw == 'string') {
		const trimmed = raw.trim()
		if (trimmed != '') return trimmed
	}
	return DEFAULT_WATERMARK_FONT_FAMILY
}

/** 归一化水平文字对齐方式 */
export function resolveWatermarkTextAlign(raw : any) : WatermarkTextAlign {
	return resolveEnum<WatermarkTextAlign>(raw, TEXT_ALIGNS, 'center')
}

/** 归一化图文垂直间距（0 ~ 40px） */
export function normalizeWatermarkImageTextGap(raw : number | null | undefined) : number {
	return roundPx(clampNumber(raw, 0, 40, DEFAULT_WATERMARK_IMAGE_TEXT_GAP))
}

/** 拼装 Canvas 2D font 字符串 */
export function buildWatermarkCanvasFont(
	fontStyle : WatermarkFontStyle,
	fontWeight : string,
	fontSize : number,
	fontFamily : string
) : string {
	return `${fontStyle} ${fontWeight} ${fontSize}px ${fontFamily}`
}

/** 估算单行字符串渲染宽度（用于 DOM 网格免测量的防折行盒宽估算，CJK 按 1em、ASCII 按 0.6em） */
export function estimateTextLineWidth(text : string, fontSize : number) : number {
	let units = 0
	for (let i = 0; i < text.length; i++) {
		const code = text.charCodeAt(i)
		if (code > 255) {
			units += 1.05
		} else if (code == 32) {
			units += 0.35
		} else {
			units += 0.62
		}
	}
	return roundPx(units * fontSize)
}

/** 计算单组水印文字的最大估算宽度与总高度 */
export function estimateLinesBox(lines : string[], fontSize : number, lineHeight : number) : { width : number; height : number } {
	if (lines.length == 0) {
		return { width: 0, height: 0 }
	}
	let maxW = 0
	for (let i = 0; i < lines.length; i++) {
		const w = estimateTextLineWidth(lines[i], fontSize)
		if (w > maxW) maxW = w
	}
	return {
		width: roundPx(maxW),
		height: roundPx(lines.length * lineHeight)
	}
}

/** 解析图片水印绘制尺寸（支持仅传宽、仅传高、双传或全自动按比例推导） */
export function resolveWatermarkImageDrawSize(
	imageWidthProp : number | null | undefined,
	imageHeightProp : number | null | undefined,
	tileWidth : number,
	tileHeight : number,
	naturalWidth : number = 0,
	naturalHeight : number = 0
) : { width : number; height : number } {
	const hasW = typeof imageWidthProp == 'number' && isFinite(imageWidthProp) && imageWidthProp > 0
	const hasH = typeof imageHeightProp == 'number' && isFinite(imageHeightProp) && imageHeightProp > 0
	const ratio =
		typeof naturalWidth == 'number' &&
		typeof naturalHeight == 'number' &&
		isFinite(naturalWidth) &&
		isFinite(naturalHeight) &&
		naturalWidth > 0 &&
		naturalHeight > 0
			? naturalWidth / naturalHeight
			: 0

	if (hasW && hasH) {
		return {
			width: roundPx(clampNumber(imageWidthProp, 8, 600, 48)),
			height: roundPx(clampNumber(imageHeightProp, 8, 600, 48))
		}
	}
	if (hasW) {
		const w = roundPx(clampNumber(imageWidthProp, 8, 600, 48))
		const h = ratio > 0 ? roundPx(w / ratio) : w
		return { width: w, height: Math.max(8, h) }
	}
	if (hasH) {
		const h = roundPx(clampNumber(imageHeightProp, 8, 600, 48))
		const w = ratio > 0 ? roundPx(h * ratio) : h
		return { width: Math.max(8, w), height: h }
	}

	const fallbackMax = Math.max(24, Math.min(64, tileWidth, tileHeight))
	if (ratio > 0) {
		if (ratio >= 1) {
			return { width: roundPx(fallbackMax), height: Math.max(8, roundPx(fallbackMax / ratio)) }
		}
		return { width: Math.max(8, roundPx(fallbackMax * ratio)), height: roundPx(fallbackMax) }
	}
	return { width: roundPx(fallbackMax), height: roundPx(fallbackMax) }
}

/** 计算周期瓦片几何（Canvas 引擎与 DOM 网格引擎共享唯一数据源） */
export function computeWatermarkTileMetrics(options : {
	width? : number | null
	height? : number | null
	gapX? : number | null
	gapY? : number | null
	offsetX? : number | null
	offsetY? : number | null
	rotate? : number | null
	stagger? : boolean
}) : WatermarkTileMetrics {
	const width = roundPx(clampNumber(options.width, 24, 600, DEFAULT_WATERMARK_WIDTH))
	const height = roundPx(clampNumber(options.height, 20, 600, DEFAULT_WATERMARK_HEIGHT))
	const gapX = roundPx(clampNumber(options.gapX, 0, 400, DEFAULT_WATERMARK_GAP_X))
	const gapY = roundPx(clampNumber(options.gapY, 0, 400, DEFAULT_WATERMARK_GAP_Y))
	const offsetX = typeof options.offsetX == 'number' && isFinite(options.offsetX) ? roundPx(options.offsetX) : 0
	const offsetY = typeof options.offsetY == 'number' && isFinite(options.offsetY) ? roundPx(options.offsetY) : 0
	const rotate = normalizeWatermarkRotate(options.rotate)
	const stagger = options.stagger !== false

	const stepX = roundPx(width + gapX)
	const stepY = roundPx(height + gapY)
	// 交错砖墙模式仅需将周期高度翻倍（periodH = 2 * stepY），比宽高双倍省 50% 显存与 Base64 体积
	const periodW = stepX
	const periodH = stagger ? roundPx(stepY * 2) : stepY

	return {
		width,
		height,
		gapX,
		gapY,
		stepX,
		stepY,
		periodW,
		periodH,
		rotate,
		stagger,
		offsetX,
		offsetY
	}
}

export type WatermarkCanvasDrawOptions = {
	metrics : WatermarkTileMetrics
	lines : string[]
	color : string
	opacity : number
	fontSize : number
	fontWeight : string
	fontStyle : WatermarkFontStyle
	fontFamily : string
	lineHeight : number
	textAlign : WatermarkTextAlign
	imageEl? : any
	imageDrawWidth? : number
	imageDrawHeight? : number
	imageTextGap : number
	grayscale : boolean
}

/** 计算旋转后单元包围盒半宽/半高，用于裁剪环绕副本数量 */
export function computeRotatedHalfExtents(contentW : number, contentH : number, rotateDeg : number) : { halfW : number; halfH : number } {
	const rad = (rotateDeg * Math.PI) / 180
	const cos = Math.abs(Math.cos(rad))
	const sin = Math.abs(Math.sin(rad))
	return {
		halfW: roundPx((contentW * cos + contentH * sin) * 0.5 + 4),
		halfH: roundPx((contentW * sin + contentH * cos) * 0.5 + 4)
	}
}

/** 在指定锚点绘制单个水印单元（支持纯文字、纯图片、图文上下混排） */
function drawWatermarkUnitAt(
	ctx : any,
	cx : number,
	cy : number,
	opts : WatermarkCanvasDrawOptions,
	textBlockW : number,
	textBlockH : number,
	imgW : number,
	imgH : number
) : void {
	const hasImage = opts.imageEl != null && imgW > 0 && imgH > 0
	const hasText = opts.lines.length > 0
	if (!hasImage && !hasText) return

	const gap = hasImage && hasText ? opts.imageTextGap : 0
	const totalH = (hasImage ? imgH : 0) + gap + (hasText ? textBlockH : 0)
	const startY = -totalH * 0.5

	ctx.save()
	ctx.translate(cx, cy)
	if (opts.metrics.rotate != 0) {
		ctx.rotate((opts.metrics.rotate * Math.PI) / 180)
	}
	ctx.globalAlpha = opts.opacity

	if (hasImage) {
		const ix = -imgW * 0.5
		const iy = startY
		try {
			ctx.drawImage(opts.imageEl, ix, iy, imgW, imgH)
		} catch {}
	}

	if (hasText) {
		ctx.fillStyle = opts.color
		ctx.font = buildWatermarkCanvasFont(opts.fontStyle, opts.fontWeight, opts.fontSize, opts.fontFamily)
		ctx.textAlign = opts.textAlign
		ctx.textBaseline = 'middle'

		const textStartY = startY + (hasImage ? imgH + gap : 0)
		let drawX = 0
		if (opts.textAlign == 'left') {
			drawX = -textBlockW * 0.5
		} else if (opts.textAlign == 'right') {
			drawX = textBlockW * 0.5
		}

		for (let i = 0; i < opts.lines.length; i++) {
			const ly = textStartY + opts.lineHeight * (i + 0.5)
			ctx.fillText(opts.lines[i], drawX, ly)
		}
	}

	ctx.restore()
}

/**
 * 将整个无缝平铺周期瓦片绘制到 Canvas 2D 上下文（Web / 微信小程序共用）
 *
 * 采用 3×3 周期环绕绘制，保证旋转后的文字/图片即使跨过瓦片边缘也能在相邻重复块中无缝拼接，
 * 彻底杜绝传统水印在较小 gap 或大角度旋转时的半字截断问题。
 */
export function renderWatermarkTileToCanvas(ctx : any, opts : WatermarkCanvasDrawOptions) : void {
	const { periodW, periodH, stepX, stepY, stagger, rotate } = opts.metrics
	ctx.clearRect(0, 0, periodW, periodH)

	const hasImage = opts.imageEl != null && (opts.imageDrawWidth || 0) > 0 && (opts.imageDrawHeight || 0) > 0
	const imgW = hasImage ? (opts.imageDrawWidth as number) : 0
	const imgH = hasImage ? (opts.imageDrawHeight as number) : 0
	const hasText = opts.lines.length > 0
	if (!hasImage && !hasText) return

	// 精确测量文本块宽度（支持 measureText 时优先用实测值）
	let textBlockW = 0
	if (hasText) {
		ctx.save()
		ctx.font = buildWatermarkCanvasFont(opts.fontStyle, opts.fontWeight, opts.fontSize, opts.fontFamily)
		for (let i = 0; i < opts.lines.length; i++) {
			let w = 0
			if (typeof ctx.measureText == 'function') {
				try {
					const m = ctx.measureText(opts.lines[i])
					if (m != null && typeof m.width == 'number' && isFinite(m.width)) {
						w = m.width
					}
				} catch {}
			}
			if (w <= 0) {
				w = estimateTextLineWidth(opts.lines[i], opts.fontSize)
			}
			if (w > textBlockW) textBlockW = w
		}
		ctx.restore()
	}

	const textBlockH = hasText ? opts.lines.length * opts.lineHeight : 0
	const contentW = Math.max(opts.metrics.width, textBlockW, imgW)
	const contentH = Math.max(opts.metrics.height, (hasImage ? imgH : 0) + (hasImage && hasText ? opts.imageTextGap : 0) + textBlockH)
	const extents = computeRotatedHalfExtents(contentW, contentH, rotate)

	const anchors : Array<{ x : number; y : number }> = [{ x: stepX * 0.5, y: stepY * 0.5 }]
	if (stagger) {
		anchors.push({ x: stepX, y: stepY * 1.5 })
	}

	for (let a = 0; a < anchors.length; a++) {
		const base = anchors[a]
		for (let dy = -1; dy <= 1; dy++) {
			for (let dx = -1; dx <= 1; dx++) {
				const cx = base.x + dx * periodW
				const cy = base.y + dy * periodH
				// 仅绘制包围盒与周期画布 [0, periodW] × [0, periodH] 相交的副本
				if (
					cx + extents.halfW < 0 ||
					cx - extents.halfW > periodW ||
					cy + extents.halfH < 0 ||
					cy - extents.halfH > periodH
				) {
					continue
				}
				drawWatermarkUnitAt(ctx, cx, cy, opts, textBlockW, textBlockH, imgW, imgH)
			}
		}
	}
}

/**
 * 像素级图像灰度去色（用于 Canvas 图片水印 grayscale 模式，不依赖 ctx.filter 兼容性）
 */
export function applyGrayscaleToCanvas(ctx : any, physWidth : number, physHeight : number) : boolean {
	if (
		ctx == null ||
		typeof ctx.getImageData != 'function' ||
		typeof ctx.putImageData != 'function' ||
		physWidth <= 0 ||
		physHeight <= 0
	) {
		return false
	}
	try {
		const imgData = ctx.getImageData(0, 0, Math.round(physWidth), Math.round(physHeight))
		if (imgData == null || imgData.data == null) return false
		const data = imgData.data
		for (let i = 0; i < data.length; i += 4) {
			if (data[i + 3] == 0) continue
			const gray = Math.round(data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114)
			data[i] = gray
			data[i + 1] = gray
			data[i + 2] = gray
		}
		ctx.putImageData(imgData, 0, 0)
		return true
	} catch {
		return false
	}
}

/**
 * 生成轻量 DOM 网格瓦片列表（App 蒸汽模式 flatten 拍平渲染 & 小程序降级兜底）
 *
 * 每个瓦片中心点 (cx, cy) 与 Canvas 周期引擎完全重合；四周自动外扩 1 圈缓冲以覆盖旋转后的边角，
 * 并内置总瓦片上限保护防止超高容器产生过多节点。
 */
export function buildWatermarkDomTiles(options : {
	areaWidth : number
	areaHeight : number
	metrics : WatermarkTileMetrics
	lines : string[]
	fontSize : number
	lineHeight : number
	hasImage : boolean
	imageDrawWidth : number
	imageDrawHeight : number
	imageTextGap : number
	opacity : number
	maxTiles? : number
}) : WatermarkDomTile[] {
	const areaW = typeof options.areaWidth == 'number' && isFinite(options.areaWidth) && options.areaWidth > 0
		? options.areaWidth
		: 375
	const areaH = typeof options.areaHeight == 'number' && isFinite(options.areaHeight) && options.areaHeight > 0
		? options.areaHeight
		: 260
	if (!options.hasImage && options.lines.length == 0) {
		return []
	}

	const { width, height, stepX, stepY, rotate, stagger, offsetX, offsetY } = options.metrics
	const textBox = estimateLinesBox(options.lines, options.fontSize, options.lineHeight)
	const imgW = options.hasImage ? options.imageDrawWidth : 0
	const imgH = options.hasImage ? options.imageDrawHeight : 0
	const gap = options.hasImage && options.lines.length > 0 ? options.imageTextGap : 0
	const boxW = roundPx(Math.max(width, textBox.width + 24, imgW + 8))
	const boxH = roundPx(Math.max(height, imgH + gap + textBox.height + 10))

	// 将偏移归一化到单个周期内，保证任意大偏移也能紧贴可视区域起始渲染
	const normOffsetX = ((offsetX % stepX) + stepX) % stepX
	const periodY = stagger ? stepY * 2 : stepY
	const normOffsetY = ((offsetY % periodY) + periodY) % periodY

	// 四周各扩 1 圈缓冲防止旋转倾斜时四角露白
	const startCol = -1
	const endCol = Math.ceil((areaW - normOffsetX) / stepX) + 1
	const startRow = -1
	const endRow = Math.ceil((areaH - normOffsetY) / stepY) + 1

	const colCount = Math.max(1, endCol - startCol + 1)
	const rowCount = Math.max(1, endRow - startRow + 1)
	const limit = clampInt(options.maxTiles, 16, 480, MAX_WATERMARK_DOM_TILES)

	// 极端超高/极小步长场景下，按行步进保护总节点上限，同时依然保持视觉均匀
	let rowStride = 1
	if (colCount * rowCount > limit) {
		rowStride = Math.max(1, Math.ceil((colCount * rowCount) / limit))
	}

	const tiles : WatermarkDomTile[] = []
	const rotateCss = rotate != 0 ? `transform:rotate(${rotate}deg);` : ''
	const opacityCss = options.opacity < 1 ? `opacity:${options.opacity};` : ''

	for (let r = startRow; r <= endRow; r += rowStride) {
		const isOddRow = stagger && (((r % 2) + 2) % 2 == 1)
		const rowShiftX = isOddRow ? stepX * 0.5 : 0
		const cy = roundPx(normOffsetY + r * stepY + stepY * 0.5)
		const top = roundPx(cy - boxH * 0.5)

		for (let c = startCol; c <= endCol; c++) {
			const cx = roundPx(normOffsetX + c * stepX + stepX * 0.5 + rowShiftX)
			const left = roundPx(cx - boxW * 0.5)
			const style = `left:${left}px;top:${top}px;width:${boxW}px;height:${boxH}px;${rotateCss}${opacityCss}`
			tiles.push({
				key: `${r}_${c}`,
				cx,
				cy,
				left,
				top,
				boxW,
				boxH,
				style
			})
			if (tiles.length >= limit) {
				return tiles
			}
		}
	}

	return tiles
}

/** 构造 CSS background-image 平铺样式（Web / 微信小程序） */
export function buildWatermarkCanvasBgStyle(
	dataUrl : string,
	metrics : WatermarkTileMetrics
) : string {
	if (dataUrl == '') return ''
	return (
		`background-image:url(${dataUrl});` +
		'background-repeat:repeat;' +
		`background-size:${metrics.periodW}px ${metrics.periodH}px;` +
		`background-position:${metrics.offsetX}px ${metrics.offsetY}px;`
	)
}
