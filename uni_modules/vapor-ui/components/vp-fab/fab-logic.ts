/**
 * vp-fab 悬浮按钮纯逻辑工具（无 DOM / uni 依赖，便于跨端与 Node 单元测试复用）
 *
 * 集中处理：
 *   1. 属性枚举与尺寸 / 层级 / 徽标归一化；
 *   2. 视口安全边界与初始停靠坐标计算；
 *   3. 拖拽位移约束、轴向过滤与磁吸贴边落点推导；
 *   4. 操作菜单智能象限展开方向、子项标签内侧方位与平级 fixed 定位样式拼装；
 *   5. 背景纯色 / 三参数渐变识别与内联样式构建。
 */

import {
	formatBadgeText,
	isGradientBackground,
	parseLengthToPx,
	resolveEnum,
	resolveZIndex,
	roundPx,
	VP_Z_INDEX
} from '../../utils/style'
import type {
	FabAction,
	FabBounds,
	FabDirection,
	FabDragAxis,
	FabMagnetic,
	FabPosition,
	FabPositionState,
	FabResolvedDirection,
	FabShape,
	FabSide,
	FabSize,
	FabType,
	FabVariant,
	FabViewport
} from './types'

export { roundPx }

export const DEFAULT_FAB_Z_INDEX = VP_Z_INDEX.floating
export const DEFAULT_FAB_OFFSET_X = 16
export const DEFAULT_FAB_OFFSET_Y = 24
export const DEFAULT_FAB_GAP = 16
export const DEFAULT_FAB_BADGE_MAX = 99
export const DEFAULT_FAB_MENU_GAP = 12
export const DEFAULT_FAB_MENU_PADDING = 12
export const DEFAULT_FAB_ACTION_BTN_SIZE = 42
export const FAB_DRAG_THRESHOLD = 6

const VALID_TYPES : FabType[] = ['primary', 'success', 'warning', 'danger', 'info', 'default']
const VALID_VARIANTS : FabVariant[] = ['solid', 'soft', 'plain']
const VALID_SIZES : FabSize[] = ['small', 'medium', 'large']
const VALID_SHAPES : FabShape[] = ['circle', 'square']
const VALID_POSITIONS : FabPosition[] = ['right-bottom', 'left-bottom', 'right-top', 'left-top']
const VALID_DRAG_AXES : FabDragAxis[] = ['all', 'x', 'y']
const VALID_MAGNETICS : FabMagnetic[] = ['x', 'y', 'none']
const VALID_DIRECTIONS : FabDirection[] = ['auto', 'top', 'bottom', 'left', 'right']

/** 各尺寸档位对应主按钮高度（正圆形态同宽高，单位 px） */
export const FAB_SIZE_PX : Record<FabSize, number> = {
	small: 44,
	medium: 52,
	large: 60
}

/** 各尺寸档位默认图标字号（px） */
export const FAB_ICON_SIZE_PX : Record<FabSize, number> = {
	small: 20,
	medium: 22,
	large: 26
}

/** 归一化语义配色 */
export function resolveFabType(type : unknown) : FabType {
	return resolveEnum<FabType>(type, VALID_TYPES, 'primary')
}

/** 归一化外观变体 */
export function resolveFabVariant(variant : unknown) : FabVariant {
	return resolveEnum<FabVariant>(variant, VALID_VARIANTS, 'solid')
}

/** 归一化尺寸档位 */
export function resolveFabSize(size : unknown) : FabSize {
	return resolveEnum<FabSize>(size, VALID_SIZES, 'medium')
}

/** 归一化按钮形状 */
export function resolveFabShape(shape : unknown) : FabShape {
	return resolveEnum<FabShape>(shape, VALID_SHAPES, 'circle')
}

/** 归一化预设停靠角 */
export function resolveFabPosition(position : unknown) : FabPosition {
	return resolveEnum<FabPosition>(position, VALID_POSITIONS, 'right-bottom')
}

/** 归一化拖拽轴向 */
export function resolveFabDragAxis(axis : unknown) : FabDragAxis {
	return resolveEnum<FabDragAxis>(axis, VALID_DRAG_AXES, 'all')
}

/** 归一化磁吸方向 */
export function resolveFabMagnetic(magnetic : unknown) : FabMagnetic {
	return resolveEnum<FabMagnetic>(magnetic, VALID_MAGNETICS, 'x')
}

/** 归一化菜单展开方向 */
export function resolveFabDirection(direction : unknown) : FabDirection {
	return resolveEnum<FabDirection>(direction, VALID_DIRECTIONS, 'auto')
}

/** 归一化层级 z-index */
export function resolveFabZIndex(zIndex : unknown, fallback : number = DEFAULT_FAB_Z_INDEX) : number {
	return resolveZIndex(zIndex as any, fallback, 'round')
}

/** 解析长度到 px（支持数字、px 与 rpx，非法值回退 fallback） */
export function parseFabPx(raw : unknown, fallback : number = 0, windowWidth : number = 375) : number {
	if (typeof raw == 'string' && /upx$/i.test(raw.trim())) {
		return fallback
	}
	const px = parseLengthToPx(raw as any, windowWidth, false, true)
	return px != null ? px : fallback
}

/** 规范化视口快照，避免极端或缺失数据导致除零或负边界 */
export function normalizeFabViewport(raw : Partial<FabViewport> | null | undefined) : FabViewport {
	const w = raw != null && typeof raw.windowWidth == 'number' && isFinite(raw.windowWidth) && raw.windowWidth > 0
		? roundPx(raw.windowWidth)
		: 375
	const h = raw != null && typeof raw.windowHeight == 'number' && isFinite(raw.windowHeight) && raw.windowHeight > 0
		? roundPx(raw.windowHeight)
		: 667
	const safeTop = raw != null && typeof raw.safeTop == 'number' && isFinite(raw.safeTop) && raw.safeTop > 0
		? roundPx(raw.safeTop)
		: 0
	const safeBottom = raw != null && typeof raw.safeBottom == 'number' && isFinite(raw.safeBottom) && raw.safeBottom > 0
		? roundPx(raw.safeBottom)
		: 0
	return {
		windowWidth: w,
		windowHeight: h,
		safeTop,
		safeBottom
	}
}

/** 判断背景字符串是否为渐变 */
export function isFabGradientBg(bg : string) : boolean {
	return isGradientBackground(bg)
}

/** 格式化徽标内容（数字超过 max 截断为 max+，0 或负数默认隐藏） */
export function formatFabBadge(raw : string | number | null | undefined, max : number = DEFAULT_FAB_BADGE_MAX) : string {
	return formatBadgeText(raw, max, false)
}

/** 判断是否应展示纯小红点（存在有效徽标文案时优先显示徽标） */
export function shouldShowFabDot(dot : boolean | undefined, badgeText : string) : boolean {
	return badgeText == '' && dot === true
}

/** 计算按钮左上角可落点的安全边界矩形 */
export function computeFabBounds(options : {
	viewport : FabViewport
	buttonWidth : number
	buttonHeight : number
	gap : number
	safeAreaInsetTop : boolean
	safeAreaInsetBottom : boolean
	topInset : number
	bottomInset : number
}) : FabBounds {
	const vp = normalizeFabViewport(options.viewport)
	const btnW = Math.max(1, isFinite(options.buttonWidth) && options.buttonWidth > 0 ? options.buttonWidth : FAB_SIZE_PX.medium)
	const btnH = Math.max(1, isFinite(options.buttonHeight) && options.buttonHeight > 0 ? options.buttonHeight : FAB_SIZE_PX.medium)
	const gap = Math.max(0, isFinite(options.gap) ? options.gap : DEFAULT_FAB_GAP)
	const extraTop = Math.max(0, isFinite(options.topInset) ? options.topInset : 0)
	const extraBottom = Math.max(0, isFinite(options.bottomInset) ? options.bottomInset : 0)
	const safeTop = options.safeAreaInsetTop ? vp.safeTop : 0
	const safeBottom = options.safeAreaInsetBottom ? vp.safeBottom : 0

	const minX = roundPx(gap)
	const rawMaxX = roundPx(vp.windowWidth - btnW - gap)
	const maxX = rawMaxX >= minX ? rawMaxX : roundPx(Math.max(0, (vp.windowWidth - btnW) / 2))

	const minY = roundPx(safeTop + extraTop + gap)
	const rawMaxY = roundPx(vp.windowHeight - btnH - safeBottom - extraBottom - gap)
	const maxY = rawMaxY >= minY ? rawMaxY : roundPx(Math.max(0, (vp.windowHeight - btnH) / 2))

	return {
		minX: rawMaxX >= minX ? minX : maxX,
		maxX,
		minY: rawMaxY >= minY ? minY : maxY,
		maxY
	}
}

/** 将坐标钳制在安全边界内 */
export function clampFabPoint(x : number, y : number, bounds : FabBounds) : { x : number; y : number } {
	const safeX = isFinite(x) ? x : bounds.minX
	const safeY = isFinite(y) ? y : bounds.minY
	const clampedX = Math.min(bounds.maxX, Math.max(bounds.minX, safeX))
	const clampedY = Math.min(bounds.maxY, Math.max(bounds.minY, safeY))
	return {
		x: roundPx(clampedX),
		y: roundPx(clampedY)
	}
}

/** 根据预设停靠角与偏移量推导按钮初始坐标（供静态锚定转自由拖拽及 getPosition 使用） */
export function computeInitialFabPosition(options : {
	position : FabPosition
	viewport : FabViewport
	buttonWidth : number
	buttonHeight : number
	offsetX : number
	offsetY : number
	safeAreaInsetTop : boolean
	safeAreaInsetBottom : boolean
	topInset : number
	bottomInset : number
}) : FabPositionState {
	const vp = normalizeFabViewport(options.viewport)
	const pos = resolveFabPosition(options.position)
	const btnW = Math.max(1, isFinite(options.buttonWidth) && options.buttonWidth > 0 ? options.buttonWidth : FAB_SIZE_PX.medium)
	const btnH = Math.max(1, isFinite(options.buttonHeight) && options.buttonHeight > 0 ? options.buttonHeight : FAB_SIZE_PX.medium)
	const ox = Math.max(0, isFinite(options.offsetX) ? options.offsetX : DEFAULT_FAB_OFFSET_X)
	const oy = Math.max(0, isFinite(options.offsetY) ? options.offsetY : DEFAULT_FAB_OFFSET_Y)
	const safeTop = options.safeAreaInsetTop ? vp.safeTop : 0
	const safeBottom = options.safeAreaInsetBottom ? vp.safeBottom : 0
	const extraTop = Math.max(0, isFinite(options.topInset) ? options.topInset : 0)
	const extraBottom = Math.max(0, isFinite(options.bottomInset) ? options.bottomInset : 0)

	const isLeft = pos == 'left-bottom' || pos == 'left-top'
	const isTop = pos == 'left-top' || pos == 'right-top'

	const rawX = isLeft ? ox : vp.windowWidth - btnW - ox
	const rawY = isTop ? safeTop + extraTop + oy : vp.windowHeight - btnH - safeBottom - extraBottom - oy

	const x = roundPx(Math.min(Math.max(0, vp.windowWidth - btnW), Math.max(0, rawX)))
	const y = roundPx(Math.min(Math.max(0, vp.windowHeight - btnH), Math.max(0, rawY)))

	return {
		x,
		y,
		side: isLeft ? 'left' : 'right'
	}
}

/** 根据坐标与视口推导按钮所处水平侧（用于磁吸与菜单标签方向） */
export function resolveFabHorizontalSide(
	x : number,
	buttonWidth : number,
	viewport : FabViewport
) : 'left' | 'right' {
	const vp = normalizeFabViewport(viewport)
	const centerX = x + buttonWidth / 2
	return centerX < vp.windowWidth / 2 ? 'left' : 'right'
}

/** 计算拖拽中的新坐标（按 dragAxis 过滤轴向并钳制在边界内） */
export function applyFabDragDelta(options : {
	startX : number
	startY : number
	deltaX : number
	deltaY : number
	dragAxis : FabDragAxis
	bounds : FabBounds
	buttonWidth : number
	viewport : FabViewport
}) : FabPositionState {
	const axis = resolveFabDragAxis(options.dragAxis)
	const targetX = axis == 'y' ? options.startX : options.startX + options.deltaX
	const targetY = axis == 'x' ? options.startY : options.startY + options.deltaY
	const clamped = clampFabPoint(targetX, targetY, options.bounds)
	return {
		x: clamped.x,
		y: clamped.y,
		side: resolveFabHorizontalSide(clamped.x, options.buttonWidth, options.viewport)
	}
}

/** 计算松手后的磁吸落点 */
export function snapFabPosition(options : {
	x : number
	y : number
	magnetic : FabMagnetic
	bounds : FabBounds
	buttonWidth : number
	buttonHeight : number
	viewport : FabViewport
}) : FabPositionState {
	const vp = normalizeFabViewport(options.viewport)
	const mag = resolveFabMagnetic(options.magnetic)
	const clamped = clampFabPoint(options.x, options.y, options.bounds)

	if (mag == 'x') {
		const centerX = clamped.x + options.buttonWidth / 2
		const toLeft = centerX < vp.windowWidth / 2
		return {
			x: toLeft ? options.bounds.minX : options.bounds.maxX,
			y: clamped.y,
			side: toLeft ? 'left' : 'right'
		}
	}

	if (mag == 'y') {
		const centerY = clamped.y + options.buttonHeight / 2
		const toTop = centerY < vp.windowHeight / 2
		return {
			x: clamped.x,
			y: toTop ? options.bounds.minY : options.bounds.maxY,
			side: toTop ? 'top' : 'bottom'
		}
	}

	return {
		x: clamped.x,
		y: clamped.y,
		side: resolveFabHorizontalSide(clamped.x, options.buttonWidth, vp)
	}
}

/** 根据用户指定方向或按钮当前象限，解析菜单最终展开方向 */
export function resolveFabMenuDirection(options : {
	direction : FabDirection
	position : FabPosition
	freeCoords : { x : number; y : number } | null
	buttonWidth : number
	buttonHeight : number
	viewport : FabViewport
}) : FabResolvedDirection {
	const dir = resolveFabDirection(options.direction)
	if (dir != 'auto') {
		return dir
	}
	if (options.freeCoords != null) {
		const vp = normalizeFabViewport(options.viewport)
		const centerY = options.freeCoords.y + options.buttonHeight / 2
		return centerY < vp.windowHeight / 2 ? 'bottom' : 'top'
	}
	const pos = resolveFabPosition(options.position)
	return pos == 'left-top' || pos == 'right-top' ? 'bottom' : 'top'
}

/** 推导纵向展开时子项标签应摆放在按钮图标的哪一侧（永远偏向屏幕内侧防裁切） */
export function resolveFabMenuLabelSide(options : {
	position : FabPosition
	freeCoords : { x : number; y : number } | null
	buttonWidth : number
	viewport : FabViewport
}) : 'left' | 'right' {
	if (options.freeCoords != null) {
		const side = resolveFabHorizontalSide(options.freeCoords.x, options.buttonWidth, options.viewport)
		return side == 'left' ? 'right' : 'left'
	}
	const pos = resolveFabPosition(options.position)
	return pos == 'left-bottom' || pos == 'left-top' ? 'right' : 'left'
}

function resolveFabStaticInsets(options : {
	position : FabPosition
	offsetX : number
	offsetY : number
	safeTop : number
	safeBottom : number
	safeAreaInsetTop : boolean
	safeAreaInsetBottom : boolean
	topInset : number
	bottomInset : number
}) {
	const pos = resolveFabPosition(options.position)
	const ox = roundPx(Math.max(0, options.offsetX))
	const oy = roundPx(Math.max(0, options.offsetY))
	const topExtra = roundPx((options.safeAreaInsetTop ? Math.max(0, options.safeTop) : 0) + Math.max(0, options.topInset))
	const bottomExtra = roundPx((options.safeAreaInsetBottom ? Math.max(0, options.safeBottom) : 0) + Math.max(0, options.bottomInset))
	return {
		pos,
		isLeft: pos == 'left-bottom' || pos == 'left-top',
		isTop: pos == 'left-top' || pos == 'right-top',
		ox,
		yDist: roundPx(oy + (pos == 'left-top' || pos == 'right-top' ? topExtra : bottomExtra))
	}
}

/** 拼装固定模式下锚点容器定位样式（静态角停靠用 left/right + top/bottom；自由坐标用 transform） */
export function buildFabAnchorStyle(options : {
	fixed : boolean
	zIndex : number
	position : FabPosition
	offsetX : number
	offsetY : number
	safeTop : number
	safeBottom : number
	safeAreaInsetTop : boolean
	safeAreaInsetBottom : boolean
	topInset : number
	bottomInset : number
	freeCoords : { x : number; y : number } | null
	dragging : boolean
	animatingSnap : boolean
}) : string {
	if (!options.fixed) {
		return ''
	}
	const parts : string[] = [`z-index: ${resolveFabZIndex(options.zIndex)};`]

	if (options.freeCoords != null) {
		parts.push('left: 0px;', 'top: 0px;', `transform: translate(${roundPx(options.freeCoords.x)}px, ${roundPx(options.freeCoords.y)}px);`)
		if (options.dragging) {
			parts.push('transition-duration: 0ms;')
		} else if (options.animatingSnap) {
			parts.push('transition-duration: 240ms;')
		}
		return parts.join(' ')
	}

	const s = resolveFabStaticInsets(options)
	parts.push(s.isLeft ? `left: ${s.ox}px;` : `right: ${s.ox}px;`)
	parts.push(s.isTop ? `top: ${s.yDist}px;` : `bottom: ${s.yDist}px;`)
	return parts.join(' ')
}

/** 拼装固定模式下平级菜单容器（position: fixed）的精准对齐样式 */
export function buildFabMenuFixedStyle(options : {
	zIndex : number
	direction : FabResolvedDirection
	position : FabPosition
	offsetX : number
	offsetY : number
	safeTop : number
	safeBottom : number
	safeAreaInsetTop : boolean
	safeAreaInsetBottom : boolean
	topInset : number
	bottomInset : number
	freeCoords : { x : number; y : number } | null
	buttonWidth : number
	buttonHeight : number
	viewport : FabViewport
	menuGap? : number
}) : string {
	const vp = normalizeFabViewport(options.viewport)
	const gap = options.menuGap != null && isFinite(options.menuGap) ? options.menuGap : DEFAULT_FAB_MENU_GAP
	const pad = DEFAULT_FAB_MENU_PADDING
	const btnW = Math.max(1, isFinite(options.buttonWidth) && options.buttonWidth > 0 ? options.buttonWidth : FAB_SIZE_PX.medium)
	const btnH = Math.max(1, isFinite(options.buttonHeight) && options.buttonHeight > 0 ? options.buttonHeight : FAB_SIZE_PX.medium)
	const parts : string[] = [`z-index: ${resolveFabZIndex(options.zIndex)};`]

	let leftDist = 0
	let rightDist = 0
	let topDist = 0
	let bottomDist = 0

	if (options.freeCoords != null) {
		leftDist = roundPx(options.freeCoords.x)
		rightDist = roundPx(Math.max(0, vp.windowWidth - options.freeCoords.x - btnW))
		topDist = roundPx(options.freeCoords.y)
		bottomDist = roundPx(Math.max(0, vp.windowHeight - options.freeCoords.y - btnH))
	} else {
		const s = resolveFabStaticInsets(options)
		leftDist = s.isLeft ? s.ox : roundPx(Math.max(0, vp.windowWidth - s.ox - btnW))
		rightDist = s.isLeft ? roundPx(Math.max(0, vp.windowWidth - s.ox - btnW)) : s.ox
		topDist = s.isTop ? s.yDist : roundPx(Math.max(0, vp.windowHeight - s.yDist - btnH))
		bottomDist = s.isTop ? roundPx(Math.max(0, vp.windowHeight - s.yDist - btnH)) : s.yDist
	}

	const alignRight = resolveFabMenuLabelSide({
		position: options.position,
		freeCoords: options.freeCoords,
		buttonWidth: btnW,
		viewport: vp
	}) == 'left'

	// 当按钮是圆形且尺寸大于菜单子按钮（42px）时，微调水平边距让子按钮中心与主按钮中心严格对齐
	const centerInset = btnW > DEFAULT_FAB_ACTION_BTN_SIZE && btnW <= btnH + 2
		? roundPx((btnW - DEFAULT_FAB_ACTION_BTN_SIZE) / 2)
		: 0

	if (options.direction == 'top') {
		parts.push(`bottom: ${roundPx(bottomDist + btnH + gap - pad)}px;`)
		if (alignRight) {
			parts.push(`right: ${roundPx(rightDist + centerInset - pad)}px;`)
		} else {
			parts.push(`left: ${roundPx(leftDist + centerInset - pad)}px;`)
		}
	} else if (options.direction == 'bottom') {
		parts.push(`top: ${roundPx(topDist + btnH + gap - pad)}px;`)
		if (alignRight) {
			parts.push(`right: ${roundPx(rightDist + centerInset - pad)}px;`)
		} else {
			parts.push(`left: ${roundPx(leftDist + centerInset - pad)}px;`)
		}
	} else if (options.direction == 'left') {
		const rowTop = roundPx(topDist + (btnH - DEFAULT_FAB_ACTION_BTN_SIZE) / 2 - pad)
		parts.push(`right: ${roundPx(rightDist + btnW + gap - pad)}px;`)
		parts.push(`top: ${rowTop}px;`)
	} else {
		const rowTop = roundPx(topDist + (btnH - DEFAULT_FAB_ACTION_BTN_SIZE) / 2 - pad)
		parts.push(`left: ${roundPx(leftDist + btnW + gap - pad)}px;`)
		parts.push(`top: ${rowTop}px;`)
	}

	return parts.join(' ')
}

/** 拼装自定义背景样式（兼容纯色与 linear-gradient，禁用态不覆盖置灰规则） */
export function buildFabCustomBgStyle(background : string, disabled : boolean = false) : string {
	if (disabled) {
		return ''
	}
	const bg = typeof background == 'string' ? background.trim() : ''
	if (bg == '') {
		return ''
	}
	if (isFabGradientBg(bg)) {
		return `background-image: ${bg}; border-color: transparent;`
	}
	return `background-color: ${bg}; border-color: ${bg};`
}

/** 判断操作菜单子项列表是否非空 */
export function hasFabActions(actions : FabAction[] | null | undefined) : boolean {
	return Array.isArray(actions) && actions.length > 0
}

/** 克隆坐标快照，防止外部修改污染内部状态 */
export function cloneFabPositionState(state : FabPositionState) : FabPositionState {
	return {
		x: roundPx(state.x),
		y: roundPx(state.y),
		side: state.side
	}
}
