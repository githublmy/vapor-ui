/**
 * vp-image-preview 图片预览纯逻辑与手势几何引擎
 *
 * 涵盖数据源归一化、虚拟 3 槽窗口计算、焦点缩放变换、旋转后边界夹紧、
 * 橡皮筋阻尼、纵向拖拽关闭联动与命令式选项归一化，跨端 100% 一致且可独立单测。
 */

import { clampInt, clampNumber, resolveZIndex, roundPx, VP_Z_INDEX } from '../../utils/style'
import type {
	ImagePreviewItemInput,
	ImagePreviewOptions,
	NormalizedImagePreviewItem,
	NormalizedImagePreviewOptions
} from './types'

export const DEFAULT_IMAGE_PREVIEW_Z_INDEX = VP_Z_INDEX.imagePreview
export const DEFAULT_IMAGE_PREVIEW_DURATION = 220
export const DEFAULT_IMAGE_PREVIEW_MIN_ZOOM = 1
export const DEFAULT_IMAGE_PREVIEW_MAX_ZOOM = 3
export const DEFAULT_IMAGE_PREVIEW_DOUBLE_TAP_SCALE = 2
export const DEFAULT_IMAGE_PREVIEW_BG = '#000000'
export const PREVIEW_SLIDE_GAP = 16
export const PREVIEW_DISMISS_THRESHOLD = 100

export type PreviewSlotEntry = {
	/** 槽位相对当前页偏移：-1 上一张 / 0 当前张 / 1 下一张 */
	slot : -1 | 0 | 1
	/** 对应归一化列表中的索引 */
	index : number
	/** 保证即使仅 2 张循环时三槽 key 也唯一 */
	slotKey : string
}

export type PreviewSize = {
	width : number
	height : number
}

export type PreviewPanBounds = {
	maxX : number
	maxY : number
}

export type PreviewPoint = {
	x : number
	y : number
}

export type PreviewZoomTransform = {
	scale : number
	x : number
	y : number
}

export type PreviewDismissState = {
	progress : number
	scale : number
	backdropOpacity : number
}

function readStr(record : Record<string, any>, key : string) : string {
	const v = record[key]
	return typeof v == 'string' ? v.trim() : ''
}

/** 归一化图片列表，支持 string[] 与结构化对象数组 */
export function normalizePreviewImages(list : any) : NormalizedImagePreviewItem[] {
	if (!Array.isArray(list) || list.length == 0) {
		return []
	}
	const result : NormalizedImagePreviewItem[] = []
	const usedKeys = new Set<string>()

	for (let i = 0; i < list.length; i++) {
		const raw : any = list[i]
		if (raw == null) continue
		const idx = result.length
		if (typeof raw == 'string') {
			const url = raw.trim()
			if (url == '') continue
			const key = `img-${idx}`
			usedKeys.add(key)
			result.push({
				key,
				url,
				thumb: '',
				title: '',
				description: '',
				alt: '',
				index: idx,
				raw
			})
			continue
		}
		if (typeof raw == 'object') {
			const url = readStr(raw, 'url') || readStr(raw, 'src') || readStr(raw, 'image')
			if (url == '') continue
			const thumb = readStr(raw, 'thumb')
			const title = readStr(raw, 'title')
			const description = readStr(raw, 'description')
			const alt = readStr(raw, 'alt') || title
			let baseKey = ''
			if (raw.key != null && String(raw.key).trim() != '') {
				baseKey = String(raw.key).trim()
			} else if (raw.id != null && String(raw.id).trim() != '') {
				baseKey = String(raw.id).trim()
			} else {
				baseKey = `img-${idx}`
			}
			let key = baseKey
			if (usedKeys.has(key)) {
				key = `${baseKey}-${idx}`
			}
			usedKeys.add(key)
			result.push({
				key,
				url,
				thumb,
				title,
				description,
				alt,
				index: idx,
				raw: raw as ImagePreviewItemInput
			})
		}
	}
	return result
}

/** 钳制预览索引到合法区间 [0, total - 1] */
export function clampPreviewIndex(raw : any, total : number) : number {
	const safeTotal = typeof total == 'number' && isFinite(total) && total > 0 ? Math.floor(total) : 0
	if (safeTotal <= 1) return 0
	return clampInt(raw, 0, safeTotal - 1, 0, 'floor')
}

/** 计算步进切换后的目标索引 */
export function stepPreviewIndex(
	current : number,
	delta : number,
	total : number,
	loop : boolean
) : number {
	const safeTotal = typeof total == 'number' && isFinite(total) && total > 0 ? Math.floor(total) : 0
	if (safeTotal <= 1) return 0
	const cur = clampPreviewIndex(current, safeTotal)
	const step = typeof delta == 'number' && isFinite(delta) ? Math.trunc(delta) : 0
	if (step == 0) return cur
	if (loop) {
		return ((cur + step) % safeTotal + safeTotal) % safeTotal
	}
	return clampPreviewIndex(cur + step, safeTotal)
}

/** 判断是否存在上一张 / 下一张 */
export function resolvePreviewNavAvailability(
	current : number,
	total : number,
	loop : boolean
) : { hasPrev : boolean; hasNext : boolean } {
	if (total <= 1) {
		return { hasPrev: false, hasNext: false }
	}
	if (loop) {
		return { hasPrev: true, hasNext: true }
	}
	const cur = clampPreviewIndex(current, total)
	return {
		hasPrev: cur > 0,
		hasNext: cur < total - 1
	}
}

/** 计算最多 3 个虚拟渲染槽位（prev / current / next）
 *  优先以稳定索引作为 slotKey，确保切页时目标槽位节点被原地复用零闪烁；
 *  仅当 total===2 且 loop===true 时（prevIdx === nextIdx），为前槽加独立前缀避免 v-for key 冲突。
 */
export function resolvePreviewSwipeSlots(
	current : number,
	total : number,
	loop : boolean
) : PreviewSlotEntry[] {
	const safeTotal = typeof total == 'number' && isFinite(total) && total > 0 ? Math.floor(total) : 0
	if (safeTotal == 0) {
		return []
	}
	const cur = clampPreviewIndex(current, safeTotal)
	const slots : PreviewSlotEntry[] = []
	const nav = resolvePreviewNavAvailability(cur, safeTotal, loop)
	const prevIdx = nav.hasPrev ? stepPreviewIndex(cur, -1, safeTotal, loop) : -1
	const nextIdx = nav.hasNext ? stepPreviewIndex(cur, 1, safeTotal, loop) : -1
	const duplicateNeighbor = nav.hasPrev && nav.hasNext && prevIdx == nextIdx

	if (nav.hasPrev) {
		slots.push({
			slot: -1,
			index: prevIdx,
			slotKey: duplicateNeighbor ? `slot-dup-prev-${prevIdx}` : `slot-item-${prevIdx}`
		})
	}
	slots.push({ slot: 0, index: cur, slotKey: `slot-item-${cur}` })
	if (nav.hasNext) {
		slots.push({ slot: 1, index: nextIdx, slotKey: `slot-item-${nextIdx}` })
	}
	return slots
}

/** 规范化缩放边界与双击目标倍率 */
export function resolvePreviewZoomBounds(
	minZoom : any,
	maxZoom : any,
	doubleTapScale : any
) : { minZoom : number; maxZoom : number; doubleTapScale : number } {
	const min = roundPx(clampNumber(minZoom, 0.5, 2, DEFAULT_IMAGE_PREVIEW_MIN_ZOOM))
	const rawMax = roundPx(clampNumber(maxZoom, 1, 10, DEFAULT_IMAGE_PREVIEW_MAX_ZOOM))
	const max = rawMax < min ? min : rawMax
	const dt = roundPx(clampNumber(doubleTapScale, min, max, Math.min(DEFAULT_IMAGE_PREVIEW_DOUBLE_TAP_SCALE, max)))
	return { minZoom: min, maxZoom: max, doubleTapScale: dt }
}

/** 规范化层叠顺序 */
export function resolvePreviewZIndex(raw : any) : number {
	return resolveZIndex(raw, DEFAULT_IMAGE_PREVIEW_Z_INDEX)
}

/** 规范化过渡动画时长（0 ~ 1000 ms） */
export function resolvePreviewDuration(raw : any) : number {
	return clampInt(raw, 0, 1000, DEFAULT_IMAGE_PREVIEW_DURATION)
}

/** 规范化旋转角度为 90° 整数步进（保留累积度数以保证旋转动画方向自然） */
export function stepPreviewRotate(currentDeg : number, deltaDeg : number) : number {
	const cur = typeof currentDeg == 'number' && isFinite(currentDeg) ? Math.round(currentDeg / 90) * 90 : 0
	const step = typeof deltaDeg == 'number' && isFinite(deltaDeg) ? Math.round(deltaDeg / 90) * 90 : 0
	return cur + step
}

/** 判断旋转角度是否处于 90° / 270°（宽高视觉互换态） */
export function isQuarterTurn(rotateDeg : number) : boolean {
	const norm = ((Math.round(rotateDeg) % 360) + 360) % 360
	return norm == 90 || norm == 270
}

/** 计算图片在 aspectFit 下实际铺满视口的逻辑渲染尺寸 */
export function computeDisplayedImageSize(
	naturalW : number,
	naturalH : number,
	viewW : number,
	viewH : number
) : PreviewSize {
	const vw = typeof viewW == 'number' && isFinite(viewW) && viewW > 0 ? viewW : 375
	const vh = typeof viewH == 'number' && isFinite(viewH) && viewH > 0 ? viewH : 667
	if (
		typeof naturalW != 'number' ||
		typeof naturalH != 'number' ||
		!isFinite(naturalW) ||
		!isFinite(naturalH) ||
		naturalW <= 0 ||
		naturalH <= 0
	) {
		return { width: roundPx(vw), height: roundPx(vh) }
	}
	const ratio = naturalW / naturalH
	const viewRatio = vw / vh
	if (ratio >= viewRatio) {
		return { width: roundPx(vw), height: roundPx(vw / ratio) }
	}
	return { width: roundPx(vh * ratio), height: roundPx(vh) }
}

/** 计算当前缩放倍率与旋转角下的最大可平移边界（px） */
export function computePanBounds(
	displayW : number,
	displayH : number,
	viewW : number,
	viewH : number,
	scale : number,
	rotateDeg : number = 0
) : PreviewPanBounds {
	const s = typeof scale == 'number' && isFinite(scale) && scale > 0 ? scale : 1
	const rotated = isQuarterTurn(rotateDeg)
	const effW = (rotated ? displayH : displayW) * s
	const effH = (rotated ? displayW : displayH) * s
	const maxX = effW > viewW ? roundPx((effW - viewW) / 2) : 0
	const maxY = effH > viewH ? roundPx((effH - viewH) / 2) : 0
	return { maxX, maxY }
}

/** 将平移坐标严格钳制到允许的边界内 */
export function clampPanOffset(x : number, y : number, bounds : PreviewPanBounds) : PreviewPoint {
	const cx = clampNumber(x, -bounds.maxX, bounds.maxX, 0)
	const cy = clampNumber(y, -bounds.maxY, bounds.maxY, 0)
	return { x: roundPx(cx), y: roundPx(cy) }
}

/** 围绕给定屏幕焦点 (focalX, focalY) 执行缩放变换，保持焦点下图像位置不变 */
export function computeFocalZoomTransform(opts : {
	currentScale : number
	targetScale : number
	currentX : number
	currentY : number
	focalX : number
	focalY : number
	viewW : number
	viewH : number
	displayW : number
	displayH : number
	rotateDeg? : number
	clamp? : boolean
}) : PreviewZoomTransform {
	const curScale = opts.currentScale > 0 ? opts.currentScale : 1
	const nextScale = roundPx(opts.targetScale > 0 ? opts.targetScale : 1)
	if (nextScale <= 1.001 && opts.clamp !== false) {
		return { scale: nextScale, x: 0, y: 0 }
	}
	const cx = opts.viewW / 2
	const cy = opts.viewH / 2
	const fx = opts.focalX - cx
	const fy = opts.focalY - cy
	const ratio = nextScale / curScale
	let nextX = fx - (fx - opts.currentX) * ratio
	let nextY = fy - (fy - opts.currentY) * ratio

	if (opts.clamp !== false) {
		const bounds = computePanBounds(
			opts.displayW,
			opts.displayH,
			opts.viewW,
			opts.viewH,
			nextScale,
			opts.rotateDeg || 0
		)
		const clamped = clampPanOffset(nextX, nextY, bounds)
		nextX = clamped.x
		nextY = clamped.y
	}
	return {
		scale: nextScale,
		x: roundPx(nextX),
		y: roundPx(nextY)
	}
}

/** 计算双指触点的欧氏距离与中点坐标 */
export function computePinchMetrics(p1 : PreviewPoint, p2 : PreviewPoint) : {
	distance : number
	midX : number
	midY : number
} {
	const dx = p2.x - p1.x
	const dy = p2.y - p1.y
	return {
		distance: Math.sqrt(dx * dx + dy * dy),
		midX: (p1.x + p2.x) / 2,
		midY: (p1.y + p2.y) / 2
	}
}

/** 橡皮筋阻尼（超出边界后按系数衰减） */
export function applyRubberBand(value : number, limit : number, factor : number = 0.32) : number {
	const lim = Math.max(0, limit)
	if (value > lim) {
		return roundPx(lim + (value - lim) * factor)
	}
	if (value < -lim) {
		return roundPx(-lim + (value + lim) * factor)
	}
	return roundPx(value)
}

/** 计算纵向拖拽关闭过程中的进度、画布缩放与背景不透明度联动 */
export function computeSwipeDismissState(deltaY : number, viewH : number) : PreviewDismissState {
	const safeH = typeof viewH == 'number' && isFinite(viewH) && viewH > 0 ? viewH : 667
	const denom = Math.max(220, safeH * 0.45)
	const progress = clampNumber(Math.abs(deltaY) / denom, 0, 1, 0)
	return {
		progress: roundPx(progress),
		scale: roundPx(1 - progress * 0.36),
		backdropOpacity: roundPx(1 - progress * 0.78)
	}
}

/** 判定纵向拖拽松手时是否触发关闭 */
export function shouldCommitSwipeDismiss(
	deltaY : number,
	velocityY : number,
	threshold : number = PREVIEW_DISMISS_THRESHOLD
) : boolean {
	const absY = Math.abs(deltaY)
	if (absY >= threshold) return true
	return Math.abs(velocityY) >= 0.55 && absY >= 36
}

/** 判定横向滑动松手时是否切换上一张（-1）、下一张（1）或回弹（0） */
export function shouldCommitSlideChange(
	trackOffsetX : number,
	velocityX : number,
	viewW : number,
	hasPrev : boolean,
	hasNext : boolean
) : -1 | 0 | 1 {
	const safeW = typeof viewW == 'number' && isFinite(viewW) && viewW > 0 ? viewW : 375
	const distThreshold = Math.min(120, safeW * 0.24)
	const fastSwipe = Math.abs(velocityX) >= 0.35 && Math.abs(trackOffsetX) >= 24

	if ((trackOffsetX > distThreshold || (fastSwipe && trackOffsetX > 0)) && hasPrev) {
		return -1
	}
	if ((trackOffsetX < -distThreshold || (fastSwipe && trackOffsetX < 0)) && hasNext) {
		return 1
	}
	return 0
}

/** 构建默认命令式预览配置 */
export function createDefaultImagePreviewOptions() : NormalizedImagePreviewOptions {
	return {
		images: [],
		startPosition: 0,
		loop: true,
		minZoom: DEFAULT_IMAGE_PREVIEW_MIN_ZOOM,
		maxZoom: DEFAULT_IMAGE_PREVIEW_MAX_ZOOM,
		doubleTapScale: DEFAULT_IMAGE_PREVIEW_DOUBLE_TAP_SCALE,
		doubleTapZoom: true,
		swipeToClose: true,
		closeOnClickImage: true,
		showIndex: true,
		showIndicators: false,
		closeable: true,
		showToolbar: true,
		rotatable: true,
		downloadable: false,
		autoDownload: true,
		showArrows: false,
		background: DEFAULT_IMAGE_PREVIEW_BG,
		zIndex: DEFAULT_IMAGE_PREVIEW_Z_INDEX,
		duration: DEFAULT_IMAGE_PREVIEW_DURATION,
		onChange: null,
		onScale: null,
		onRotate: null,
		onClose: null,
		onLongpress: null,
		onDownload: null
	}
}

/** 归一化命令式入参（兼容直接传图片数组或配置对象） */
export function normalizeImagePreviewOptions(
	input : ImagePreviewOptions | ImagePreviewItemInput[]
) : NormalizedImagePreviewOptions {
	const base = createDefaultImagePreviewOptions()
	if (Array.isArray(input)) {
		base.images = input
		return base
	}
	if (input == null || typeof input != 'object') {
		return base
	}
	const imgs = Array.isArray(input.images) ? input.images : []
	const validCount = normalizePreviewImages(imgs).length
	const zoom = resolvePreviewZoomBounds(input.minZoom, input.maxZoom, input.doubleTapScale)
	return {
		images: imgs,
		startPosition: clampPreviewIndex(input.startPosition, validCount),
		loop: input.loop !== false,
		minZoom: zoom.minZoom,
		maxZoom: zoom.maxZoom,
		doubleTapScale: zoom.doubleTapScale,
		doubleTapZoom: input.doubleTapZoom !== false,
		swipeToClose: input.swipeToClose !== false,
		closeOnClickImage: input.closeOnClickImage !== false,
		showIndex: input.showIndex !== false,
		showIndicators: input.showIndicators === true,
		closeable: input.closeable !== false,
		showToolbar: input.showToolbar !== false,
		rotatable: input.rotatable !== false,
		downloadable: input.downloadable === true,
		autoDownload: input.autoDownload !== false,
		showArrows: input.showArrows === true,
		background:
			typeof input.background == 'string' && input.background.trim() != ''
				? input.background.trim()
				: DEFAULT_IMAGE_PREVIEW_BG,
		zIndex: resolvePreviewZIndex(input.zIndex),
		duration: resolvePreviewDuration(input.duration),
		onChange: typeof input.onChange == 'function' ? input.onChange : null,
		onScale: typeof input.onScale == 'function' ? input.onScale : null,
		onRotate: typeof input.onRotate == 'function' ? input.onRotate : null,
		onClose: typeof input.onClose == 'function' ? input.onClose : null,
		onLongpress: typeof input.onLongpress == 'function' ? input.onLongpress : null,
		onDownload: typeof input.onDownload == 'function' ? input.onDownload : null
	}
}
