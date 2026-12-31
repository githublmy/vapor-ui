/**
 * vp-image-cropper 纯几何与 Canvas 裁剪渲染引擎
 *
 * 与运行平台与 DOM/uni 解耦，便于直接通过 Node 单元测试覆盖：
 *   - 初始舞台与裁剪框居中布局；
 *   - 任意旋转角度（含 90° 步进 + -45°~+45° 微调）下的最小无黑边覆盖缩放比与精确局部轴平移钳制；
 *   - 8 向手柄（四角 + 四边）自由比例与锁定比例缩放计算；
 *   - 松手等比放大居中回弹（保持裁剪内容 100% 不变）；
 *   - 双指/滚轮定点焦点缩放；
 *   - 屏幕预览变换与高清 Canvas 导出绘制计划 100% 同构映射。
 */

import { VP_Z_INDEX, clampNumber, normalizeLength, resolveEnum, resolveZIndex, roundPx } from '../../utils/style'
import type {
	CropperAspectPresetInput,
	CropperExportType,
	CropperGridMode,
	CropperRect,
	CropperResizeHandle,
	CropperShape,
	NormalizedCropperAspectPreset
} from './types'

export const DEFAULT_CROPPER_Z_INDEX = VP_Z_INDEX.imageCropper
export const DEFAULT_CROPPER_MIN_SCALE = 1
export const DEFAULT_CROPPER_MAX_SCALE = 5
export const DEFAULT_CROPPER_DOUBLE_TAP_SCALE = 2
export const DEFAULT_CROPPER_MIN_CROP_SIZE = 80
export const DEFAULT_CROPPER_PADDING = 24
export const DEFAULT_CROPPER_MAX_OUTPUT_SIZE = 2048
export const DEFAULT_CROPPER_QUALITY = 0.92
export const DEFAULT_CROPPER_MASK_COLOR = 'rgba(0, 0, 0, 0.62)'
export const DEFAULT_CROPPER_INLINE_HEIGHT = '460px'
export const MAX_FINE_ROTATE_DEG = 45

/** 角度微调刻尺：每 3° 一条刻度（-45° ~ +45°，共 31 条），每 15° 加长 */
export const CROPPER_RULER_STEP_DEG = 3
/** 每条刻度占位宽度（px）：2px 刻度 + 10px 间距 */
export const CROPPER_RULER_TICK_SPACING = 12

export type CropperRulerTick = {
	deg : number
	cls : string
}

/** 静态刻度表：模块级常量，全部件实例共享，避免每实例重复构建 */
export const CROPPER_RULER_TICKS : CropperRulerTick[] = buildCropperRulerTicks()

function buildCropperRulerTicks() : CropperRulerTick[] {
	const list : CropperRulerTick[] = []
	for (let d = -MAX_FINE_ROTATE_DEG; d <= MAX_FINE_ROTATE_DEG; d += CROPPER_RULER_STEP_DEG) {
		let cls = ''
		if (d == 0) {
			cls = 'vp-image-cropper__ruler-tick--zero'
		} else if (d % 15 == 0) {
			cls = 'vp-image-cropper__ruler-tick--major'
		}
		list.push({ deg: d, cls })
	}
	return list
}

const SHAPES : readonly CropperShape[] = ['rect', 'circle']
const EXPORT_TYPES : readonly CropperExportType[] = ['png', 'jpeg']
const GRID_MODES : readonly CropperGridMode[] = ['always', 'dragging', 'none']

export function resolveCropperShape(raw : any) : CropperShape {
	return resolveEnum<CropperShape>(raw, SHAPES, 'rect')
}

export function resolveCropperExportType(raw : any) : CropperExportType {
	return resolveEnum<CropperExportType>(raw, EXPORT_TYPES, 'png')
}

export function resolveCropperMimeType(type : CropperExportType) : string {
	return type == 'jpeg' ? 'image/jpeg' : 'image/png'
}

/** 根据实际导出的 DataURL MIME 头部推断真实图片格式，避免回退输出 PNG 时后缀与类型字段失配 */
export function resolveCropperExportTypeFromDataUrl(
	dataUrl : string,
	fallback : CropperExportType = 'png'
) : CropperExportType {
	if (typeof dataUrl != 'string') {
		return fallback
	}
	if (/^data:image\/jpe?g;/i.test(dataUrl)) {
		return 'jpeg'
	}
	if (/^data:image\/png;/i.test(dataUrl)) {
		return 'png'
	}
	return fallback
}

/**
 * 计算屏幕坐标系水平/垂直镜像后的等价局部变换参数（严格同构于 translate -> rotate -> scale(flip) 管线）：
 * 依据矩阵恒等式 S(-1, 1) * R(θ) * S(fx, fy) = R(-θ) * S(-fx, fy) 及偏心坐标镜像。
 */
export function computeScreenFlipTransform(params : {
	axis : 'x' | 'y'
	baseRotate : number
	fineRotate : number
	flipX : boolean
	flipY : boolean
	imgCx : number
	imgCy : number
	cropRect : CropperRect
}) : {
	baseRotate : number
	fineRotate : number
	flipX : boolean
	flipY : boolean
	imgCx : number
	imgCy : number
	rotateChanged : boolean
} {
	const curBase = ((params.baseRotate % 360) + 360) % 360
	const nextBase = ((360 - curBase) % 360 + 360) % 360
	const rawFine = normalizeFineRotate(-params.fineRotate)
	const nextFine = rawFine == 0 ? 0 : rawFine
	const cropCx = params.cropRect.x + params.cropRect.width / 2
	const cropCy = params.cropRect.y + params.cropRect.height / 2

	const flipX = params.axis == 'x' ? !params.flipX : params.flipX
	const flipY = params.axis == 'y' ? !params.flipY : params.flipY
	const imgCx = params.axis == 'x' ? roundPx(cropCx * 2 - params.imgCx) : params.imgCx
	const imgCy = params.axis == 'y' ? roundPx(cropCy * 2 - params.imgCy) : params.imgCy

	return {
		baseRotate: nextBase,
		fineRotate: nextFine,
		flipX,
		flipY,
		imgCx,
		imgCy,
		rotateChanged: nextBase != curBase || nextFine != params.fineRotate
	}
}

export function resolveCropperGridMode(raw : any) : CropperGridMode {
	return resolveEnum<CropperGridMode>(raw, GRID_MODES, 'always')
}

export function resolveCropperZIndex(raw : any) : number {
	return resolveZIndex(raw, DEFAULT_CROPPER_Z_INDEX)
}

export function normalizeCropperQuality(raw : any) : number {
	return roundPx(clampNumber(raw, 0.1, 1, DEFAULT_CROPPER_QUALITY))
}

export function normalizeCropperPadding(raw : any) : number {
	return roundPx(clampNumber(raw, 8, 120, DEFAULT_CROPPER_PADDING))
}

export function normalizeCropperMinCropSize(raw : any) : number {
	return roundPx(clampNumber(raw, 40, 320, DEFAULT_CROPPER_MIN_CROP_SIZE))
}

export function normalizeCropperMaxOutputSize(raw : any) : number {
	return Math.round(clampNumber(raw, 64, 4096, DEFAULT_CROPPER_MAX_OUTPUT_SIZE))
}

export function normalizeCropperScaleBounds(minRaw : any, maxRaw : any) : { minScale : number; maxScale : number } {
	const minScale = roundPx(clampNumber(minRaw, 0.25, 4, DEFAULT_CROPPER_MIN_SCALE))
	const maxScale = roundPx(Math.max(minScale + 0.5, clampNumber(maxRaw, 1, 12, DEFAULT_CROPPER_MAX_SCALE)))
	return { minScale, maxScale }
}

export function normalizeCropperInlineHeight(raw : any) : string {
	const css = normalizeLength(raw, {
		allowZero: false,
		allowPercent: true,
		units: 'cross-platform'
	})
	return css != '' ? css : DEFAULT_CROPPER_INLINE_HEIGHT
}

export function normalizeFineRotate(deg : any) : number {
	const val = clampNumber(deg, -MAX_FINE_ROTATE_DEG, MAX_FINE_ROTATE_DEG, 0)
	return Math.round(val * 10) / 10
}

export function isTransparentCropperColor(raw : any) : boolean {
	if (typeof raw != 'string') return true
	const s = raw.trim().toLowerCase()
	return s == '' || s == 'transparent' || s == 'none'
}

export function resolveCropperBackground(raw : any, exportType : CropperExportType) : string {
	const text = typeof raw == 'string' ? raw.trim() : ''
	if (exportType == 'jpeg' && isTransparentCropperColor(text)) {
		return '#ffffff'
	}
	return text != '' ? text : 'transparent'
}

export function resolveEffectiveAspectRatio(rawRatio : any, shape : CropperShape) : number {
	if (shape == 'circle') {
		return 1
	}
	if (typeof rawRatio == 'number' && isFinite(rawRatio) && rawRatio > 0) {
		return Math.max(0.1, Math.min(10, rawRatio))
	}
	return 0
}

/** 归一化快捷比例预设列表 */
export function resolveCropperAspectPresets(
	rawList : CropperAspectPresetInput[] | null | undefined,
	freeLabel : string = '自由',
	circleLabel : string = '圆形'
) : NormalizedCropperAspectPreset[] {
	if (!Array.isArray(rawList) || rawList.length == 0) {
		return []
	}
	const builtIn : Record<string, { label : string; ratio : number; shape : CropperShape }> = {
		free: { label: freeLabel, ratio: 0, shape: 'rect' },
		'1:1': { label: '1:1', ratio: 1, shape: 'rect' },
		'4:3': { label: '4:3', ratio: 4 / 3, shape: 'rect' },
		'3:4': { label: '3:4', ratio: 3 / 4, shape: 'rect' },
		'16:9': { label: '16:9', ratio: 16 / 9, shape: 'rect' },
		'9:16': { label: '9:16', ratio: 9 / 16, shape: 'rect' },
		'3:2': { label: '3:2', ratio: 3 / 2, shape: 'rect' },
		'2:3': { label: '2:3', ratio: 2 / 3, shape: 'rect' },
		circle: { label: circleLabel, ratio: 1, shape: 'circle' }
	}
	const result : NormalizedCropperAspectPreset[] = []
	const seen = new Set<string>()

	for (let i = 0; i < rawList.length; i++) {
		const item = rawList[i]
		if (typeof item == 'string') {
			const key = item.trim()
			const def = builtIn[key]
			if (def != null && !seen.has(key)) {
				seen.add(key)
				result.push({
					key,
					label: def.label,
					ratio: def.ratio,
					shape: def.shape
				})
			}
		} else if (item != null && typeof item == 'object') {
			const shape = resolveCropperShape(item.shape)
			const ratio = resolveEffectiveAspectRatio(item.ratio, shape)
			const label = typeof item.label == 'string' && item.label.trim() != ''
				? item.label.trim()
				: (shape == 'circle' ? circleLabel : (ratio > 0 ? `${roundPx(ratio)}` : freeLabel))
			const key = typeof item.key == 'string' && item.key.trim() != ''
				? item.key.trim()
				: `${shape}-${ratio}-${label}`
			if (!seen.has(key)) {
				seen.add(key)
				result.push({ key, label, ratio, shape })
			}
		}
	}
	return result
}

/** 计算适应舞台可用区域的最大居中裁剪框 */
export function fitCropRectToStage(
	stageW : number,
	stageH : number,
	targetRatio : number,
	padding : number,
	minCropSize : number,
	fillFactor : number = 1
) : CropperRect {
	const safeW = Math.max(60, stageW)
	const safeH = Math.max(60, stageH)
	const maxPadX = Math.max(0, (safeW - minCropSize) / 2)
	const maxPadY = Math.max(0, (safeH - minCropSize) / 2)
	const effPadX = Math.min(padding, maxPadX)
	const effPadY = Math.min(padding, maxPadY)
	const availW = Math.max(minCropSize, (safeW - effPadX * 2) * fillFactor)
	const availH = Math.max(minCropSize, (safeH - effPadY * 2) * fillFactor)
	const ratio = targetRatio > 0 && isFinite(targetRatio) ? targetRatio : 1

	let w = availW
	let h = w / ratio
	if (h > availH) {
		h = availH
		w = h * ratio
	}
	w = Math.min(safeW, Math.max(1, roundPx(w)))
	h = Math.min(safeH, Math.max(1, roundPx(h)))
	return {
		x: roundPx((safeW - w) / 2),
		y: roundPx((safeH - h) / 2),
		width: w,
		height: h
	}
}

export type InitialCropLayout = {
	cropRect : CropperRect
	baseW : number
	baseH : number
	imgCx : number
	imgCy : number
	scale : number
}

/** 根据舞台尺寸、原图固有尺寸与目标比例/形状计算初始居中布局 */
export function computeInitialCropLayout(params : {
	stageW : number
	stageH : number
	natW : number
	natH : number
	aspectRatio : number
	shape : CropperShape
	padding : number
	minCropSize : number
}) : InitialCropLayout {
	const safeNatW = Math.max(1, params.natW)
	const safeNatH = Math.max(1, params.natH)
	const lockedRatio = resolveEffectiveAspectRatio(params.aspectRatio, params.shape)
	const initRatio = lockedRatio > 0 ? lockedRatio : safeNatW / safeNatH
	// 自由比例略留微距便于直接拖拽外框；锁定比例铺满安全区
	const fillFactor = lockedRatio > 0 ? 0.94 : 0.88
	const cropRect = fitCropRectToStage(
		params.stageW,
		params.stageH,
		initRatio,
		params.padding,
		params.minCropSize,
		fillFactor
	)

	// scale=1 时图片恰好无黑边覆盖初始裁剪框
	const baseRatio = Math.max(cropRect.width / safeNatW, cropRect.height / safeNatH)
	const baseW = roundPx(safeNatW * baseRatio)
	const baseH = roundPx(safeNatH * baseRatio)

	return {
		cropRect,
		baseW,
		baseH,
		imgCx: roundPx(cropRect.x + cropRect.width / 2),
		imgCy: roundPx(cropRect.y + cropRect.height / 2),
		scale: 1
	}
}

/**
 * 计算任意旋转角度下图片完整覆盖裁剪框（无黑边/白角）所需的最小缩放倍率
 */
export function computeCoverMinScale(
	cropW : number,
	cropH : number,
	baseW : number,
	baseH : number,
	totalRotateDeg : number
) : number {
	if (baseW <= 0 || baseH <= 0 || cropW <= 0 || cropH <= 0) {
		return 1
	}
	const rad = (totalRotateDeg * Math.PI) / 180
	const absCos = Math.abs(Math.cos(rad))
	const absSin = Math.abs(Math.sin(rad))
	const uMax = (cropW / 2) * absCos + (cropH / 2) * absSin
	const wMax = (cropW / 2) * absSin + (cropH / 2) * absCos
	const minScale = Math.max((2 * uMax) / baseW, (2 * wMax) / baseH)
	// 加极微冗余消除浮点舍入露 0.5px 缝隙
	return Math.ceil(minScale * 1000) / 1000
}

/**
 * 在图片自身旋转后的局部轴坐标系中精确钳制图片中心，确保裁剪框 4 个顶点均落在图片矩形内
 */
export function clampImageCenterToCover(params : {
	imgCx : number
	imgCy : number
	scale : number
	totalRotateDeg : number
	baseW : number
	baseH : number
	cropRect : CropperRect
}) : { imgCx : number; imgCy : number; maxU : number; maxW : number } {
	const { imgCx, imgCy, scale, totalRotateDeg, baseW, baseH, cropRect } = params
	const cropCx = cropRect.x + cropRect.width / 2
	const cropCy = cropRect.y + cropRect.height / 2
	const rad = (totalRotateDeg * Math.PI) / 180
	const c = Math.cos(rad)
	const s = Math.sin(rad)
	const absC = Math.abs(c)
	const absS = Math.abs(s)

	const uMax = (cropRect.width / 2) * absC + (cropRect.height / 2) * absS
	const wMax = (cropRect.width / 2) * absS + (cropRect.height / 2) * absC
	const maxU = Math.max(0, (baseW * scale) / 2 - uMax)
	const maxW = Math.max(0, (baseH * scale) / 2 - wMax)

	const dx = imgCx - cropCx
	const dy = imgCy - cropCy
	// 舞台向量投影到图片局部轴（逆旋转 -rad）
	const du = dx * c + dy * s
	const dw = -dx * s + dy * c

	const clampedU = Math.max(-maxU, Math.min(maxU, du))
	const clampedW = Math.max(-maxW, Math.min(maxW, dw))

	// 局部轴还原回舞台坐标（顺旋转 +rad）
	const nextDx = clampedU * c - clampedW * s
	const nextDy = clampedU * s + clampedW * c

	return {
		imgCx: roundPx(cropCx + nextDx),
		imgCy: roundPx(cropCy + nextDy),
		maxU: roundPx(maxU),
		maxW: roundPx(maxW)
	}
}

/**
 * 自由模式（autoCover=false）下的宽松边界钳制：保证图片与裁剪框始终至少有交集，防止拖飞找不到图
 */
export function clampImageCenterLoose(params : {
	imgCx : number
	imgCy : number
	scale : number
	totalRotateDeg : number
	baseW : number
	baseH : number
	cropRect : CropperRect
}) : { imgCx : number; imgCy : number } {
	const { imgCx, imgCy, scale, totalRotateDeg, baseW, baseH, cropRect } = params
	const cropCx = cropRect.x + cropRect.width / 2
	const cropCy = cropRect.y + cropRect.height / 2
	const rad = (totalRotateDeg * Math.PI) / 180
	const absC = Math.abs(Math.cos(rad))
	const absS = Math.abs(Math.sin(rad))
	const imgBoundW = baseW * scale * absC + baseH * scale * absS
	const imgBoundH = baseW * scale * absS + baseH * scale * absC
	const maxX = Math.max(cropRect.width * 0.4, (cropRect.width + imgBoundW) / 2 - 24)
	const maxY = Math.max(cropRect.height * 0.4, (cropRect.height + imgBoundH) / 2 - 24)
	return {
		imgCx: roundPx(Math.max(cropCx - maxX, Math.min(cropCx + maxX, imgCx))),
		imgCy: roundPx(Math.max(cropCy - maxY, Math.min(cropCy + maxY, imgCy)))
	}
}

/**
 * 拖拽平移时的阻尼拉伸（超出边界后给予 0.28 倍柔顺阻力）
 */
export function applyCropperRubberBand(
	imgCx : number,
	imgCy : number,
	scale : number,
	totalRotateDeg : number,
	baseW : number,
	baseH : number,
	cropRect : CropperRect,
	resistance : number = 0.28
) : { imgCx : number; imgCy : number } {
	const clamped = clampImageCenterToCover({
		imgCx,
		imgCy,
		scale,
		totalRotateDeg,
		baseW,
		baseH,
		cropRect
	})
	const overX = imgCx - clamped.imgCx
	const overY = imgCy - clamped.imgCy
	return {
		imgCx: roundPx(clamped.imgCx + overX * resistance),
		imgCy: roundPx(clamped.imgCy + overY * resistance)
	}
}

/**
 * 定点焦点缩放（双指中点 / 鼠标滚轮位置在缩放前后保持对齐同一像素点）
 */
export function computeCropperFocalZoom(params : {
	currentScale : number
	targetScale : number
	imgCx : number
	imgCy : number
	focalX : number
	focalY : number
}) : { scale : number; imgCx : number; imgCy : number } {
	const curScale = Math.max(0.01, params.currentScale)
	const nextScale = Math.max(0.01, params.targetScale)
	const ratio = nextScale / curScale
	return {
		scale: Math.round(nextScale * 1000) / 1000,
		imgCx: roundPx(params.focalX + (params.imgCx - params.focalX) * ratio),
		imgCy: roundPx(params.focalY + (params.imgCy - params.focalY) * ratio)
	}
}

/**
 * 计算 8 向手柄拖拽后的新裁剪框矩形（支持自由比例与锁定比例）
 */
export function computeResizedCropRect(params : {
	startRect : CropperRect
	handle : CropperResizeHandle
	dx : number
	dy : number
	stageW : number
	stageH : number
	padding : number
	minCropSize : number
	aspectRatio : number
}) : CropperRect {
	const { startRect, handle, dx, dy, stageW, stageH, padding, minCropSize, aspectRatio } = params
	const minBoundX = Math.min(padding, Math.max(0, (stageW - minCropSize) / 2))
	const maxBoundX = stageW - minBoundX
	const minBoundY = Math.min(padding, Math.max(0, (stageH - minCropSize) / 2))
	const maxBoundY = stageH - minBoundY

	const sL = startRect.x
	const sT = startRect.y
	const sR = startRect.x + startRect.width
	const sB = startRect.y + startRect.height

	// 1. 自由比例：独立移动受拖拽的边并各自钳制
	if (aspectRatio <= 0 || !isFinite(aspectRatio)) {
		let l = sL
		let t = sT
		let r = sR
		let b = sB

		if (handle == 'tl' || handle == 'bl' || handle == 'l') {
			l = Math.max(minBoundX, Math.min(sR - minCropSize, sL + dx))
		}
		if (handle == 'tr' || handle == 'br' || handle == 'r') {
			r = Math.min(maxBoundX, Math.max(sL + minCropSize, sR + dx))
		}
		if (handle == 'tl' || handle == 'tr' || handle == 't') {
			t = Math.max(minBoundY, Math.min(sB - minCropSize, sT + dy))
		}
		if (handle == 'bl' || handle == 'br' || handle == 'b') {
			b = Math.min(maxBoundY, Math.max(sT + minCropSize, sB + dy))
		}

		return {
			x: roundPx(l),
			y: roundPx(t),
			width: roundPx(Math.max(minCropSize, r - l)),
			height: roundPx(Math.max(minCropSize, b - t))
		}
	}

	// 2. 锁定比例：严格维持 width / height === aspectRatio
	const minW = Math.max(minCropSize, minCropSize * aspectRatio)
	const minH = minW / aspectRatio

	// 2a. 四角手柄：固定对角点作为锚点
	if (handle == 'tl' || handle == 'tr' || handle == 'bl' || handle == 'br') {
		const anchorX = handle == 'tl' || handle == 'bl' ? sR : sL
		const anchorY = handle == 'tl' || handle == 'tr' ? sB : sT
		const signX = handle == 'tl' || handle == 'bl' ? -1 : 1
		const signY = handle == 'tl' || handle == 'tr' ? -1 : 1

		const rawW = startRect.width + signX * dx
		const rawH = startRect.height + signY * dy
		// 取相对变化幅度更大的轴作为主驱动轴
		const deltaW = Math.abs(rawW - startRect.width)
		const deltaH = Math.abs(rawH - startRect.height) * aspectRatio
		let targetW = deltaW >= deltaH ? rawW : rawH * aspectRatio

		const maxAvailW = Math.max(1, signX < 0 ? anchorX - minBoundX : maxBoundX - anchorX)
		const maxAvailH = Math.max(1, signY < 0 ? anchorY - minBoundY : maxBoundY - anchorY)
		const maxW = Math.max(1, Math.min(maxAvailW, maxAvailH * aspectRatio))
		const effMinW = Math.min(minW, maxW)
		targetW = Math.max(effMinW, Math.min(maxW, targetW))
		const targetH = targetW / aspectRatio

		const x = signX < 0 ? anchorX - targetW : anchorX
		const y = signY < 0 ? anchorY - targetH : anchorY
		return {
			x: roundPx(x),
			y: roundPx(y),
			width: roundPx(targetW),
			height: roundPx(targetH)
		}
	}

	// 2b. 左右边中点手柄：固定对边与垂直中心
	if (handle == 'l' || handle == 'r') {
		const anchorX = handle == 'l' ? sR : sL
		const signX = handle == 'l' ? -1 : 1
		const cy = (sT + sB) / 2
		const maxAvailW = Math.max(1, signX < 0 ? anchorX - minBoundX : maxBoundX - anchorX)
		const maxAvailHalfH = Math.max(0.5, Math.min(cy - minBoundY, maxBoundY - cy))
		const maxW = Math.max(1, Math.min(maxAvailW, maxAvailHalfH * 2 * aspectRatio))
		const effMinW = Math.min(minW, maxW)
		const targetW = Math.max(effMinW, Math.min(maxW, startRect.width + signX * dx))
		const targetH = targetW / aspectRatio
		const x = signX < 0 ? anchorX - targetW : anchorX
		return {
			x: roundPx(x),
			y: roundPx(cy - targetH / 2),
			width: roundPx(targetW),
			height: roundPx(targetH)
		}
	}

	// 2c. 上下边中点手柄：固定对边与水平中心
	const anchorY = handle == 't' ? sB : sT
	const signY = handle == 't' ? -1 : 1
	const cx = (sL + sR) / 2
	const maxAvailH = Math.max(1, signY < 0 ? anchorY - minBoundY : maxBoundY - anchorY)
	const maxAvailHalfW = Math.max(0.5, Math.min(cx - minBoundX, maxBoundX - cx))
	const maxH = Math.max(1, Math.min(maxAvailH, (maxAvailHalfW * 2) / aspectRatio))
	const effMinH = Math.min(minH, maxH)
	const targetH = Math.max(effMinH, Math.min(maxH, startRect.height + signY * dy))
	const targetW = targetH * aspectRatio
	const y = signY < 0 ? anchorY - targetH : anchorY
	return {
		x: roundPx(cx - targetW / 2),
		y: roundPx(y),
		width: roundPx(targetW),
		height: roundPx(targetH)
	}
}

/**
 * 裁剪框拖拽松手后，将当前裁剪框按原比例等比放大并居中回舞台最佳视区，
 * 同步变换图片中心与缩放倍率，保证框内画面内容 100% 不变。
 */
export function computeCenteredCropAndImage(params : {
	cropRect : CropperRect
	imgCx : number
	imgCy : number
	scale : number
	minScale? : number
	maxScale : number
	stageW : number
	stageH : number
	padding : number
	minCropSize : number
}) : { cropRect : CropperRect; imgCx : number; imgCy : number; scale : number } {
	const { cropRect, imgCx, imgCy, scale, maxScale, stageW, stageH, padding, minCropSize } = params
	const ratio = cropRect.width / Math.max(1, cropRect.height)
	const idealRect = fitCropRectToStage(stageW, stageH, ratio, padding, minCropSize, 0.94)
	const rawFactor = idealRect.width / Math.max(1, cropRect.width)
	const safeScale = Math.max(0.01, scale)
	const reqMinScale = typeof params.minScale == 'number' && isFinite(params.minScale) && params.minScale > 0
		? params.minScale
		: 0
	// 放大时不超过 maxScale；自由框拖满 100% 后回中微缩时也不跌破 minScale，防止紧随的边界钳制造成裁切偏移
	let allowedFactor = Math.min(rawFactor, Math.max(1, maxScale / safeScale))
	if (rawFactor < 1 && reqMinScale > 0) {
		const minAllowedFactor = Math.min(1, reqMinScale / safeScale)
		if (allowedFactor < minAllowedFactor) {
			allowedFactor = minAllowedFactor
		}
	}
	const nextW = Math.min(stageW, roundPx(cropRect.width * allowedFactor))
	const nextH = Math.min(stageH, roundPx(cropRect.height * allowedFactor))
	const nextRect : CropperRect = {
		x: roundPx((stageW - nextW) / 2),
		y: roundPx((stageH - nextH) / 2),
		width: nextW,
		height: nextH
	}

	const oldCx = cropRect.x + cropRect.width / 2
	const oldCy = cropRect.y + cropRect.height / 2
	const newCx = nextRect.x + nextRect.width / 2
	const newCy = nextRect.y + nextRect.height / 2

	return {
		cropRect: nextRect,
		imgCx: roundPx(newCx + (imgCx - oldCx) * allowedFactor),
		imgCy: roundPx(newCy + (imgCy - oldCy) * allowedFactor),
		scale: Math.round(scale * allowedFactor * 1000) / 1000
	}
}

export type CropperDrawPlan = {
	outW : number
	outH : number
	drawCx : number
	drawCy : number
	drawW : number
	drawH : number
	rotateRad : number
	flipX : number
	flipY : number
	clipCircle : boolean
	backgroundColor : string
	exportType : CropperExportType
	mime : string
	quality : number
}

/**
 * 计算当前裁剪框的导出像素尺寸与 Canvas 2D 绘制计划（与屏幕 CSS 变换 100% 同构）
 */
export function computeCropExportPlan(params : {
	cropRect : CropperRect
	imgCx : number
	imgCy : number
	baseW : number
	baseH : number
	natW : number
	natH : number
	scale : number
	totalRotateDeg : number
	flipX : boolean
	flipY : boolean
	shape : CropperShape
	roundOutput : boolean
	exportType : CropperExportType
	quality : number
	backgroundColor : string
	outputWidth? : number
	outputHeight? : number
	maxOutputSize? : number
}) : CropperDrawPlan {
	const safeCropW = Math.max(1, params.cropRect.width)
	const safeCropH = Math.max(1, params.cropRect.height)
	const cropRatio = safeCropW / safeCropH
	const safeBaseW = Math.max(1, params.baseW)
	const safeScale = Math.max(0.01, params.scale)
	const safeNatW = Math.max(1, params.natW)
	const maxOut = normalizeCropperMaxOutputSize(params.maxOutputSize)

	// 1px 舞台逻辑尺寸对应的原图真实像素数
	const natPxPerStagePx = safeNatW / (safeBaseW * safeScale)
	let outW = 0
	let outH = 0

	const reqW = typeof params.outputWidth == 'number' && isFinite(params.outputWidth) && params.outputWidth > 0
		? Math.round(params.outputWidth)
		: 0
	const reqH = typeof params.outputHeight == 'number' && isFinite(params.outputHeight) && params.outputHeight > 0
		? Math.round(params.outputHeight)
		: 0

	if (reqW > 0 && reqH > 0) {
		outW = reqW
		outH = reqH
	} else if (reqW > 0) {
		outW = reqW
		outH = Math.max(1, Math.round(outW / cropRatio))
	} else if (reqH > 0) {
		outH = reqH
		outW = Math.max(1, Math.round(outH * cropRatio))
	} else {
		let natCropW = safeCropW * natPxPerStagePx
		let natCropH = safeCropH * natPxPerStagePx
		const maxDim = Math.max(natCropW, natCropH)
		if (maxDim > maxOut) {
			const down = maxOut / maxDim
			natCropW *= down
			natCropH *= down
		}
		outW = Math.max(1, Math.round(natCropW))
		outH = Math.max(1, Math.round(natCropH))
	}

	const exportType = resolveCropperExportType(params.exportType)
	const mime = resolveCropperMimeType(exportType)
	const quality = normalizeCropperQuality(params.quality)
	const bg = resolveCropperBackground(params.backgroundColor, exportType)
	const clipCircle = params.shape == 'circle' && params.roundOutput === true && exportType == 'png'

	// 等比时 outW / safeCropW === outH / safeCropH；非等比指定输出宽高时取较大比例居中填满
	const drawFactor = Math.max(outW / safeCropW, outH / safeCropH)
	const cropCx = params.cropRect.x + safeCropW / 2
	const cropCy = params.cropRect.y + safeCropH / 2
	const drawCx = outW / 2 + (params.imgCx - cropCx) * drawFactor
	const drawCy = outH / 2 + (params.imgCy - cropCy) * drawFactor
	const drawW = params.baseW * safeScale * drawFactor
	const drawH = params.baseH * safeScale * drawFactor

	return {
		outW,
		outH,
		drawCx: roundPx(drawCx),
		drawCy: roundPx(drawCy),
		drawW: roundPx(drawW),
		drawH: roundPx(drawH),
		rotateRad: (params.totalRotateDeg * Math.PI) / 180,
		flipX: params.flipX ? -1 : 1,
		flipY: params.flipY ? -1 : 1,
		clipCircle,
		backgroundColor: bg,
		exportType,
		mime,
		quality
	}
}

/**
 * 在目标 Canvas 2D 上下文上执行最终裁剪绘制（全端共享同一套绘制管线）
 */
export function renderCroppedImageToCanvas(ctx : any, imageObj : any, plan : CropperDrawPlan) : void {
	ctx.clearRect(0, 0, plan.outW, plan.outH)
	ctx.save()

	if (plan.clipCircle) {
		const r = Math.min(plan.outW, plan.outH) / 2
		ctx.beginPath()
		ctx.arc(plan.outW / 2, plan.outH / 2, r, 0, Math.PI * 2, false)
		ctx.closePath()
		ctx.clip()
	}

	if (!isTransparentCropperColor(plan.backgroundColor)) {
		ctx.fillStyle = plan.backgroundColor
		ctx.fillRect(0, 0, plan.outW, plan.outH)
	}

	ctx.translate(plan.drawCx, plan.drawCy)
	if (Math.abs(plan.rotateRad) > 1e-6) {
		ctx.rotate(plan.rotateRad)
	}
	if (plan.flipX != 1 || plan.flipY != 1) {
		ctx.scale(plan.flipX, plan.flipY)
	}
	ctx.drawImage(imageObj, -plan.drawW / 2, -plan.drawH / 2, plan.drawW, plan.drawH)
	ctx.restore()
}

/**
 * Web 端相对站点根路径（如 /static/logo.png）在子路径部署下自动补齐 BASE_URL
 */
export function resolveCropperWebImageUrl(src : string, baseUrl : string = '/') : string {
	const raw = typeof src == 'string' ? src.trim() : ''
	if (raw == '') return ''
	if (/^(https?:|data:|blob:|file:|wxfile:|\/\/)/i.test(raw)) {
		return raw
	}
	const cleanBase = typeof baseUrl == 'string' ? baseUrl.trim() : '/'
	if (cleanBase == '' || cleanBase == '/' || cleanBase == './') {
		return raw
	}
	const normalizedBase = cleanBase.endsWith('/') ? cleanBase : cleanBase + '/'
	if (raw.startsWith('/')) {
		if (raw.startsWith(normalizedBase)) {
			return raw
		}
		return normalizedBase + raw.slice(1)
	}
	return normalizedBase + raw
}
