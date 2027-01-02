/**
 * vp-slide-verify 滑动与拼图验证纯逻辑模块
 *
 * 抽离：
 *   1. 尺寸与参数归一化；
 *   2. 经典拼图缺口几何计算与 Canvas 2D 路径绘制（零 roundRect 依赖）；
 *   3. 6 套零依赖内置矢量渐变几何场景底图生成（离线开箱即用、高视觉质感）；
 *   4. 拖拽轨迹采样、Y 轴方差分析、本地误差判定与异步风控校验封装。
 */

import { clampInt, clampNumber, resolveEnum, roundPx } from '../../utils/style'
import type {
	PuzzleShapeSpec,
	PuzzleTabEdge,
	SlideVerifyHandler,
	SlideVerifyMode,
	SlideVerifyResultPayload,
	SlideVerifyTrailPoint
} from './types'

export const DEFAULT_STAGE_WIDTH = 300
export const DEFAULT_STAGE_HEIGHT = 156
export const DEFAULT_PIECE_SIZE = 44
export const DEFAULT_BAR_HEIGHT = 44
export const DEFAULT_TOLERANCE = 6
export const DEFAULT_MIN_DURATION = 120
export const MAX_TRAIL_POINTS = 160
export const BUILTIN_SCENE_COUNT = 6

const MODES : readonly SlideVerifyMode[] = ['puzzle', 'bar']

export function resolveSlideVerifyMode(raw : any) : SlideVerifyMode {
	return resolveEnum<SlideVerifyMode>(raw, MODES, 'puzzle')
}

export function normalizeTolerance(raw : any) : number {
	return clampNumber(raw, 1, 30, DEFAULT_TOLERANCE)
}

export function normalizeBarHeight(raw : any) : number {
	return clampInt(raw, 34, 64, DEFAULT_BAR_HEIGHT)
}

export function normalizeStageHeight(raw : any) : number {
	return clampInt(raw, 110, 300, DEFAULT_STAGE_HEIGHT)
}

export function normalizePieceSize(raw : any, stageWidth : number, stageHeight : number) : number {
	const maxByStage = Math.max(30, Math.floor(Math.min(stageWidth * 0.28, stageHeight * 0.45)))
	return clampInt(raw, 30, maxByStage, Math.min(DEFAULT_PIECE_SIZE, maxByStage))
}

/** 根据随机种子生成可复现的 [0, 1) 伪随机数（供单元测试确定性验证） */
export function createSeededRandom(seed? : number) : () => number {
	if (typeof seed != 'number' || !isFinite(seed)) {
		return () => Math.random()
	}
	let state = (Math.floor(seed) >>> 0) || 1
	return () => {
		state = (Math.imul(state, 1664525) + 1013904223) >>> 0
		return state / 4294967296
	}
}

/**
 * 生成随机拼图几何参数：
 *   - 缺口主体 X 落在画布右半区（避开左侧起始拼图区与右侧边界）；
 *   - 缺口主体 Y 避开上下边界与凸耳溢出；
 *   - 至少 2 条边带凸/凹造型（经典上 + 右造型，左与下保持干净清晰）。
 */
export function generatePuzzleSpec(
	stageWidth : number,
	stageHeight : number,
	pieceSizeRaw : number = DEFAULT_PIECE_SIZE,
	prevSceneIndex : number = -1,
	rng? : () => number
) : PuzzleShapeSpec {
	const rand = typeof rng == 'function' ? rng : Math.random
	const sw = Math.max(180, roundPx(stageWidth))
	const sh = Math.max(110, roundPx(stageHeight))
	const size = normalizePieceSize(pieceSizeRaw, sw, sh)
	const tabRadius = Math.max(6, Math.round(size * 0.19))

	const top : PuzzleTabEdge = rand() >= 0.5 ? 1 : -1
	const right : PuzzleTabEdge = rand() >= 0.5 ? 1 : -1
	const bottom : PuzzleTabEdge = 0
	const left : PuzzleTabEdge = 0

	const strokePad = 4
	const padTop = (top == 1 ? tabRadius * 2 : 0) + strokePad
	const padRight = (right == 1 ? tabRadius * 2 : 0) + strokePad
	const padBottom = (bottom == 1 ? tabRadius * 2 : 0) + strokePad
	const padLeft = (left == 1 ? tabRadius * 2 : 0) + strokePad

	const pieceCanvasWidth = size + padLeft + padRight
	const pieceCanvasHeight = size + padTop + padBottom

	const minX = Math.max(size + padLeft + 18, Math.round(sw * 0.36))
	const maxX = Math.max(minX + 4, Math.floor(sw - size - padRight - 14))
	const targetX = Math.round(minX + rand() * (maxX - minX))

	const minY = Math.max(padTop + 10, 14)
	const maxY = Math.max(minY + 2, Math.floor(sh - size - padBottom - 14))
	const targetY = Math.round(minY + rand() * (maxY - minY))

	let sceneIndex = Math.floor(rand() * BUILTIN_SCENE_COUNT) % BUILTIN_SCENE_COUNT
	if (BUILTIN_SCENE_COUNT > 1 && sceneIndex == prevSceneIndex) {
		sceneIndex = (sceneIndex + 1 + Math.floor(rand() * (BUILTIN_SCENE_COUNT - 1))) % BUILTIN_SCENE_COUNT
	}

	return {
		size,
		tabRadius,
		targetX,
		targetY,
		top,
		right,
		bottom,
		left,
		padLeft,
		padTop,
		padRight,
		padBottom,
		pieceCanvasWidth,
		pieceCanvasHeight,
		sceneIndex
	}
}

/**
 * 计算拼图块主体左上角的最大可移动行程（与轨道 0~100% 线性对应）：
 *   - 初始拼图主体左起点为 `pieceInitX = Math.max(8, spec.padLeft)`；
 *   - 最大主体 X 为 `stageWidth - spec.size - spec.padRight - 6`；
 *   - 保证 `targetX` 恒位于 `[pieceInitX, maxPieceX]` 区间内，拖到对应轨道比例即可精确对齐。
 */
export function computePuzzleTravel(stageWidth : number, spec : PuzzleShapeSpec) : {
	startX : number
	maxX : number
	travel : number
} {
	const startX = Math.max(8, spec.padLeft)
	const rawMaxX = Math.max(startX + 10, stageWidth - spec.size - spec.padRight - 6)
	const maxX = Math.max(rawMaxX, spec.targetX)
	return {
		startX: roundPx(startX),
		maxX: roundPx(maxX),
		travel: roundPx(Math.max(1, maxX - startX))
	}
}

/** 根据滑块轨道位移计算当前归一化进度与拼图块位移 */
export function computeDragProgress(dragX : number, maxTrackMove : number) : {
	clampedDragX : number
	ratio : number
} {
	const maxMove = Math.max(1, maxTrackMove)
	const clamped = Math.max(0, Math.min(maxMove, isFinite(dragX) ? dragX : 0))
	return {
		clampedDragX: roundPx(clamped),
		ratio: Math.round((clamped / maxMove) * 10000) / 10000
	}
}

/** 计算 Y 轴微抖动方差（衡量人手自然操作特征） */
export function computeTrailYVariance(trail : SlideVerifyTrailPoint[]) : number {
	if (!Array.isArray(trail) || trail.length < 2) {
		return 0
	}
	let sum = 0
	for (let i = 0; i < trail.length; i++) {
		sum += trail[i].y
	}
	const mean = sum / trail.length
	let sq = 0
	for (let i = 0; i < trail.length; i++) {
		const d = trail[i].y - mean
		sq += d * d
	}
	return Math.round((sq / trail.length) * 1000) / 1000
}

/** 采样追加轨迹点（控制点集上限防止长拖内存膨胀） */
export function appendTrailPoint(
	trail : SlideVerifyTrailPoint[],
	dx : number,
	dy : number,
	elapsedMs : number
) : void {
	const point : SlideVerifyTrailPoint = {
		x: roundPx(dx),
		y: roundPx(dy),
		t: Math.max(0, Math.round(elapsedMs))
	}
	if (trail.length < MAX_TRAIL_POINTS) {
		trail.push(point)
		return
	}
	// 满额后替换最后一个点，保证终点始终被记录
	trail[trail.length - 1] = point
}

export type LocalVerifyInput = {
	mode : SlideVerifyMode
	offsetX : number
	targetX : number
	maxTrackMove : number
	tolerance : number
	duration : number
	trail : SlideVerifyTrailPoint[]
	checkTrail : boolean
	minDuration : number
}

/**
 * 本地校验逻辑（未提供外部服务端 verify 回调时使用）：
 *   - bar 模式：滑块到达轨道终点误差 tolerance 内；
 *   - puzzle 模式：拼图块与目标缺口误差 tolerance 内；
 *   - 开启 checkTrail 时额外要求耗时 >= minDuration 且采样点数 >= 3。
 */
export function evaluateLocalVerify(input : LocalVerifyInput) : {
	pass : boolean
	diff : number
	reason : 'ok' | 'position' | 'duration' | 'trail'
} {
	const tol = normalizeTolerance(input.tolerance)
	const diff = roundPx(Math.abs(input.offsetX - input.targetX))

	if (input.mode == 'bar') {
		const distToEnd = roundPx(Math.abs(input.maxTrackMove - input.offsetX))
		if (distToEnd > tol) {
			return { pass: false, diff: distToEnd, reason: 'position' }
		}
	} else {
		if (diff > tol) {
			return { pass: false, diff, reason: 'position' }
		}
	}

	if (input.checkTrail) {
		const minDur = Math.max(0, isFinite(input.minDuration) ? input.minDuration : DEFAULT_MIN_DURATION)
		if (input.duration < minDur) {
			return { pass: false, diff, reason: 'duration' }
		}
		if (!Array.isArray(input.trail) || input.trail.length < 3) {
			return { pass: false, diff, reason: 'trail' }
		}
	}

	return { pass: true, diff, reason: 'ok' }
}

/** 安全执行外部同步/异步 verify 回调 */
export function runCustomVerify(
	handler : SlideVerifyHandler,
	payload : SlideVerifyResultPayload
) : Promise<{ pass : boolean; message : string }> {
	try {
		const ret = handler(payload)
		const normalize = (val : any) : { pass : boolean; message : string } => {
			if (typeof val == 'boolean') {
				return { pass: val, message: '' }
			}
			if (val != null && typeof val == 'object') {
				return {
					pass: val.pass === true,
					message: typeof val.message == 'string' ? val.message : ''
				}
			}
			return { pass: false, message: '' }
		}
		if (ret != null && typeof (ret as any).then == 'function') {
			return (ret as Promise<any>)
				.then((val) => normalize(val))
				.catch((err : any) => ({
					pass: false,
					message: err != null && typeof err.message == 'string' ? err.message : ''
				}))
		}
		return Promise.resolve(normalize(ret))
	} catch (err : any) {
		return Promise.resolve({
			pass: false,
			message: err != null && typeof err.message == 'string' ? err.message : ''
		})
	}
}

/** 格式化耗时秒数（保留 1 位小数，最低 0.1s） */
export function formatVerifySeconds(durationMs : number) : string {
	const safeMs = Math.max(100, isFinite(durationMs) ? durationMs : 100)
	return (safeMs / 1000).toFixed(1)
}

// ==================== Canvas 2D 拼图路径与零依赖矢量底图引擎 ====================

/**
 * 绘制经典拼图轮廓路径（仅用 moveTo / lineTo / arc，兼容全端 Canvas 2D）
 * (x, y) 为拼图主体正方形左上角坐标，size 为边长，r 为圆耳半径
 */
export function tracePuzzlePath(
	ctx : any,
	x : number,
	y : number,
	size : number,
	r : number,
	top : PuzzleTabEdge,
	right : PuzzleTabEdge,
	bottom : PuzzleTabEdge,
	left : PuzzleTabEdge
) : void {
	const PI = Math.PI
	const mid = size / 2
	const neck = r * 0.72

	ctx.beginPath()
	ctx.moveTo(x, y)

	// 顶边：左 -> 右
	if (top != 0) {
		ctx.lineTo(x + mid - neck, y)
		const cy = top == 1 ? y - r * 0.85 : y + r * 0.85
		if (top == 1) {
			ctx.arc(x + mid, cy, r, PI * 0.72, PI * 0.28, false)
		} else {
			ctx.arc(x + mid, cy, r, PI * 1.28, PI * 1.72, true)
		}
	}
	ctx.lineTo(x + size, y)

	// 右边：上 -> 下
	if (right != 0) {
		ctx.lineTo(x + size, y + mid - neck)
		const cx = right == 1 ? x + size + r * 0.85 : x + size - r * 0.85
		if (right == 1) {
			ctx.arc(cx, y + mid, r, PI * 1.22, PI * 0.78, false)
		} else {
			ctx.arc(cx, y + mid, r, PI * 1.78, PI * 0.22, true)
		}
	}
	ctx.lineTo(x + size, y + size)

	// 底边：右 -> 左
	if (bottom != 0) {
		ctx.lineTo(x + mid + neck, y + size)
		const cy = bottom == 1 ? y + size + r * 0.85 : y + size - r * 0.85
		if (bottom == 1) {
			ctx.arc(x + mid, cy, r, PI * 1.72, PI * 1.28, false)
		} else {
			ctx.arc(x + mid, cy, r, PI * 0.28, PI * 0.72, true)
		}
	}
	ctx.lineTo(x, y + size)

	// 左边：下 -> 上
	if (left != 0) {
		ctx.lineTo(x, y + mid + neck)
		const cx = left == 1 ? x - r * 0.85 : x + r * 0.85
		if (left == 1) {
			ctx.arc(cx, y + mid, r, PI * 0.22, PI * 1.78, false)
		} else {
			ctx.arc(cx, y + mid, r, PI * 0.78, PI * 1.22, true)
		}
	}
	ctx.lineTo(x, y)
	ctx.closePath()
}

type ScenePalette = {
	skyTop : string
	skyBottom : string
	sun : string
	farHill : string
	midHill : string
	nearHill : string
	accent : string
	grid : string
}

const SCENE_PALETTES : ScenePalette[] = [
	// 0: 晨雾蓝山（低饱和冷灰蓝）
	{
		skyTop: '#dbeafe',
		skyBottom: '#f0f7ff',
		sun: '#ffffff',
		farHill: '#93c5fd',
		midHill: '#60a5fa',
		nearHill: '#2563eb',
		accent: '#1d4ed8',
		grid: 'rgba(37, 99, 235, 0.12)'
	},
	// 1: 翠林薄雾（莫兰迪青绿）
	{
		skyTop: '#d1fae5',
		skyBottom: '#ecfdf5',
		sun: '#fef9c3',
		farHill: '#6ee7b7',
		midHill: '#34d399',
		nearHill: '#0f766e',
		accent: '#115e59',
		grid: 'rgba(15, 118, 110, 0.12)'
	},
	// 2: 暖阳沙丘（克制琥珀）
	{
		skyTop: '#ffedd5',
		skyBottom: '#fff7ed',
		sun: '#fde68a',
		farHill: '#fdba74',
		midHill: '#fb923c',
		nearHill: '#c2410c',
		accent: '#9a3412',
		grid: 'rgba(194, 65, 12, 0.12)'
	},
	// 3: 暮色海湾（靛青冷色调）
	{
		skyTop: '#1e293b',
		skyBottom: '#334155',
		sun: '#e2e8f0',
		farHill: '#475569',
		midHill: '#3b82f6',
		nearHill: '#1d4ed8',
		accent: '#93c5fd',
		grid: 'rgba(148, 163, 184, 0.16)'
	},
	// 4: 晴空建筑几何（明快石板青）
	{
		skyTop: '#e0f2fe',
		skyBottom: '#f8fafc',
		sun: '#bae6fd',
		farHill: '#7dd3fc',
		midHill: '#0284c7',
		nearHill: '#0369a1',
		accent: '#0c4a6e',
		grid: 'rgba(2, 132, 199, 0.13)'
	},
	// 5: 静夜极光（深岩灰绿）
	{
		skyTop: '#0f172a',
		skyBottom: '#1e3a5f',
		sun: '#cbd5e1',
		farHill: '#134e4a',
		midHill: '#0d9488',
		nearHill: '#0f766e',
		accent: '#5eead4',
		grid: 'rgba(94, 234, 212, 0.14)'
	}
]

/**
 * 绘制内置零依赖几何风光底图（提供丰富的纹理细节，便于肉眼精准对齐拼图缺口）
 */
export function drawBuiltinScene(
	ctx : any,
	width : number,
	height : number,
	sceneIndex : number
) : void {
	const idx = ((sceneIndex % SCENE_PALETTES.length) + SCENE_PALETTES.length) % SCENE_PALETTES.length
	const p = SCENE_PALETTES[idx]

	// 1. 天空渐变
	try {
		const grad = ctx.createLinearGradient(0, 0, 0, height)
		grad.addColorStop(0, p.skyTop)
		grad.addColorStop(1, p.skyBottom)
		ctx.fillStyle = grad
	} catch {
		ctx.fillStyle = p.skyTop
	}
	ctx.fillRect(0, 0, width, height)

	// 2. 细腻斜线纹理（增强拼图对齐特征点）
	ctx.save()
	ctx.strokeStyle = p.grid
	ctx.lineWidth = 1
	const step = 22
	for (let x = -height; x < width + height; x += step) {
		ctx.beginPath()
		ctx.moveTo(x, 0)
		ctx.lineTo(x + height * 0.6, height)
		ctx.stroke()
	}
	ctx.restore()

	// 3. 太阳 / 月亮与光环
	const sunX = width * (idx % 2 == 0 ? 0.78 : 0.24)
	const sunY = height * 0.28
	const sunR = Math.min(width, height) * 0.14
	ctx.beginPath()
	ctx.arc(sunX, sunY, sunR * 1.45, 0, Math.PI * 2)
	ctx.fillStyle = 'rgba(255, 255, 255, 0.22)'
	ctx.fill()
	ctx.beginPath()
	ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2)
	ctx.fillStyle = p.sun
	ctx.fill()

	// 4. 几何标志建筑/云朵与三层远近山峦（提供鲜明横向对齐参照线）
	ctx.fillStyle = p.farHill
	ctx.beginPath()
	ctx.moveTo(0, height)
	ctx.lineTo(0, height * 0.62)
	ctx.quadraticCurveTo(width * 0.22, height * (0.36 + (idx % 3) * 0.05), width * 0.48, height * 0.58)
	ctx.quadraticCurveTo(width * 0.74, height * 0.34, width, height * 0.54)
	ctx.lineTo(width, height)
	ctx.closePath()
	ctx.fill()

	// 几何建筑剪影块（提高局部垂直边缘特征，方便拼图肉眼卡位）
	ctx.fillStyle = p.midHill
	const bCount = 5
	for (let i = 0; i < bCount; i++) {
		const bw = width * (0.06 + ((i + idx) % 3) * 0.025)
		const bh = height * (0.18 + ((i * 2 + idx) % 4) * 0.07)
		const bx = width * (0.12 + i * 0.18)
		const by = height * 0.78 - bh
		ctx.fillRect(bx, by, bw, bh)
		// 窗户细节
		ctx.fillStyle = 'rgba(255, 255, 255, 0.32)'
		ctx.fillRect(bx + bw * 0.22, by + 8, bw * 0.56, 4)
		ctx.fillRect(bx + bw * 0.22, by + 18, bw * 0.56, 4)
		ctx.fillStyle = p.midHill
	}

	// 中景波浪山坡
	ctx.fillStyle = p.midHill
	ctx.beginPath()
	ctx.moveTo(0, height)
	ctx.lineTo(0, height * 0.74)
	ctx.quadraticCurveTo(width * 0.32, height * 0.54, width * 0.64, height * 0.72)
	ctx.quadraticCurveTo(width * 0.85, height * 0.60, width, height * 0.70)
	ctx.lineTo(width, height)
	ctx.closePath()
	ctx.fill()

	// 近景斜坡 + 装饰几何圆
	ctx.fillStyle = p.nearHill
	ctx.beginPath()
	ctx.moveTo(0, height)
	ctx.lineTo(0, height * 0.86)
	ctx.quadraticCurveTo(width * 0.45, height * 0.74, width, height * 0.88)
	ctx.lineTo(width, height)
	ctx.closePath()
	ctx.fill()

	// 顶部/中段几何标志圆环与菱形参照物
	ctx.save()
	ctx.strokeStyle = p.accent
	ctx.lineWidth = 2
	const ringX = width * (0.42 + (idx % 3) * 0.12)
	const ringY = height * 0.44
	ctx.beginPath()
	ctx.arc(ringX, ringY, 14, 0, Math.PI * 2)
	ctx.stroke()

	ctx.fillStyle = p.accent
	const dotBaseX = width * 0.15
	for (let i = 0; i < 4; i++) {
		ctx.beginPath()
		ctx.arc(dotBaseX + i * 16, height * 0.22, 2.5, 0, Math.PI * 2)
		ctx.fill()
	}
	ctx.restore()
}

/** 等比 Cover 绘制外部图片到画布 */
export function drawCoverImage(
	ctx : any,
	img : any,
	width : number,
	height : number
) : void {
	const iw = typeof img.width == 'number' && img.width > 0 ? img.width : width
	const ih = typeof img.height == 'number' && img.height > 0 ? img.height : height
	const scale = Math.max(width / iw, height / ih)
	const dw = iw * scale
	const dh = ih * scale
	const dx = (width - dw) / 2
	const dy = (height - dh) / 2
	ctx.drawImage(img, dx, dy, dw, dh)
}

/**
 * 绘制背景图 + 凹陷拼图缺口到主舞台 Canvas
 */
export function renderPuzzleBgToCanvas(
	ctx : any,
	width : number,
	height : number,
	spec : PuzzleShapeSpec,
	bgImage : any = null
) : void {
	ctx.clearRect(0, 0, width, height)
	if (bgImage != null) {
		try {
			drawCoverImage(ctx, bgImage, width, height)
		} catch {
			drawBuiltinScene(ctx, width, height, spec.sceneIndex)
		}
	} else {
		drawBuiltinScene(ctx, width, height, spec.sceneIndex)
	}

	// 绘制缺口暗影与清晰内描边
	ctx.save()
	tracePuzzlePath(ctx, spec.targetX, spec.targetY, spec.size, spec.tabRadius, spec.top, spec.right, spec.bottom, spec.left)
	ctx.fillStyle = 'rgba(15, 23, 42, 0.52)'
	ctx.fill()
	ctx.lineWidth = 1.5
	ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)'
	ctx.stroke()
	ctx.restore()
}

/**
 * 绘制可移动独立拼图块到透明底 Canvas（拖动时仅通过 CSS transform 平移，零重绘）
 */
export function renderPuzzlePieceToCanvas(
	ctx : any,
	stageWidth : number,
	stageHeight : number,
	spec : PuzzleShapeSpec,
	bgImage : any = null
) : void {
	const pw = spec.pieceCanvasWidth
	const ph = spec.pieceCanvasHeight
	ctx.clearRect(0, 0, pw, ph)

	// 1. 裁剪出拼图块像素内容
	ctx.save()
	tracePuzzlePath(ctx, spec.padLeft, spec.padTop, spec.size, spec.tabRadius, spec.top, spec.right, spec.bottom, spec.left)
	ctx.clip()
	ctx.translate(spec.padLeft - spec.targetX, spec.padTop - spec.targetY)
	if (bgImage != null) {
		try {
			drawCoverImage(ctx, bgImage, stageWidth, stageHeight)
		} catch {
			drawBuiltinScene(ctx, stageWidth, stageHeight, spec.sceneIndex)
		}
	} else {
		drawBuiltinScene(ctx, stageWidth, stageHeight, spec.sceneIndex)
	}
	ctx.restore()

	// 2. 绘制立体外暗边 + 内高光白边，让拼图块与背景清晰分离
	ctx.save()
	tracePuzzlePath(ctx, spec.padLeft, spec.padTop, spec.size, spec.tabRadius, spec.top, spec.right, spec.bottom, spec.left)
	ctx.lineWidth = 2.6
	ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)'
	ctx.stroke()
	ctx.lineWidth = 1.4
	ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)'
	ctx.stroke()
	ctx.restore()
}
