/**
 * vp-popover 气泡弹出框纯函数核心逻辑与全局互斥协调
 *
 * 与视图层解耦，便于独立单测（tools/verify-popover.mjs）。
 */

import {
	VP_Z_INDEX,
	clampNumber,
	formatBadgeText,
	normalizeLength,
	resolveEnum,
	resolveZIndex,
	roundPx,
	shouldShowBadgeDot
} from '../../utils/style'
import type {
	PopoverAction,
	PopoverAlign,
	PopoverGeometry,
	PopoverNormalizedAction,
	PopoverPlacement,
	PopoverRect,
	PopoverSide,
	PopoverSize,
	PopoverTheme,
	PopoverTrigger,
	PopoverViewport
} from './types'

export const DEFAULT_POPOVER_Z_INDEX = VP_Z_INDEX.dropdown
export const DEFAULT_POPOVER_OFFSET = 10
export const DEFAULT_POPOVER_ARROW_SIZE = 10

const POPOVER_PLACEMENTS : readonly PopoverPlacement[] = [
	'top',
	'top-start',
	'top-end',
	'bottom',
	'bottom-start',
	'bottom-end',
	'left',
	'left-start',
	'left-end',
	'right',
	'right-start',
	'right-end'
]

const POPOVER_THEMES : readonly PopoverTheme[] = ['light', 'dark']
const POPOVER_TRIGGERS : readonly PopoverTrigger[] = ['click', 'manual']

export function resolvePopoverPlacement(raw : any) : PopoverPlacement {
	return resolveEnum<PopoverPlacement>(raw, POPOVER_PLACEMENTS, 'bottom')
}

export function resolvePopoverTheme(raw : any) : PopoverTheme {
	return resolveEnum<PopoverTheme>(raw, POPOVER_THEMES, 'light')
}

export function resolvePopoverTrigger(raw : any) : PopoverTrigger {
	return resolveEnum<PopoverTrigger>(raw, POPOVER_TRIGGERS, 'click')
}

export function resolvePopoverZIndex(raw : number | null | undefined) : number {
	return resolveZIndex(raw, DEFAULT_POPOVER_Z_INDEX, 'floor')
}

export function resolvePopoverOffset(raw : number | null | undefined) : number {
	return roundPx(clampNumber(raw, 0, 64, DEFAULT_POPOVER_OFFSET))
}

export function resolvePopoverMaxWidthCss(raw : number | string | null | undefined) : string {
	return normalizeLength(raw, { allowZero: false, allowPercent: false, units: 'cross-platform' })
}

/** 拆解 placement 为主方位（side）与对齐方式（align） */
export function parsePopoverPlacement(placement : PopoverPlacement) : {
	side : PopoverSide
	align : PopoverAlign
} {
	const parts = placement.split('-')
	const side = parts[0] as PopoverSide
	const align = parts.length > 1 ? (parts[1] as PopoverAlign) : 'center'
	return { side, align }
}

/** 构造对侧翻转方位（保留 start / end 对齐） */
export function flipPopoverPlacement(placement : PopoverPlacement) : PopoverPlacement {
	const { side, align } = parsePopoverPlacement(placement)
	let opposite : PopoverSide = 'bottom'
	if (side == 'top') opposite = 'bottom'
	else if (side == 'bottom') opposite = 'top'
	else if (side == 'left') opposite = 'right'
	else opposite = 'left'
	return (align == 'center' ? opposite : `${opposite}-${align}`) as PopoverPlacement
}

/** 归一化操作菜单列表 */
export function normalizePopoverActions(actions : PopoverAction[] | null | undefined) : PopoverNormalizedAction[] {
	if (!Array.isArray(actions) || actions.length == 0) {
		return []
	}
	const result : PopoverNormalizedAction[] = []
	for (let i = 0; i < actions.length; i++) {
		const raw = actions[i]
		if (raw == null || typeof raw != 'object') {
			continue
		}
		const text = raw.text != null ? String(raw.text).trim() : ''
		if (text == '') {
			continue
		}
		const value = raw.value !== undefined && raw.value !== null ? raw.value : i
		const icon = typeof raw.icon == 'string' ? raw.icon.trim() : ''
		const color = typeof raw.color == 'string' ? raw.color.trim() : ''
		const badgeText = formatBadgeText(raw.badge, 99, false)
		const showDot = shouldShowBadgeDot(raw.badge, raw.dot, 99)
		result.push({
			text,
			value,
			icon,
			color,
			disabled: raw.disabled === true,
			badgeText,
			showDot,
			divided: raw.divided === true,
			raw
		})
	}
	return result
}

function calcPrimaryCoord(
	side : PopoverSide,
	align : PopoverAlign,
	anchor : PopoverRect,
	popper : PopoverSize,
	offset : number
) : { left : number; top : number } {
	let left = 0
	let top = 0

	if (side == 'top' || side == 'bottom') {
		top = side == 'top'
			? anchor.top - offset - popper.height
			: anchor.top + anchor.height + offset
		if (align == 'start') {
			left = anchor.left
		} else if (align == 'end') {
			left = anchor.left + anchor.width - popper.width
		} else {
			left = anchor.left + (anchor.width - popper.width) / 2
		}
	} else {
		left = side == 'left'
			? anchor.left - offset - popper.width
			: anchor.left + anchor.width + offset
		if (align == 'start') {
			top = anchor.top
		} else if (align == 'end') {
			top = anchor.top + anchor.height - popper.height
		} else {
			top = anchor.top + (anchor.height - popper.height) / 2
		}
	}

	return { left, top }
}

/**
 * 计算气泡浮层 12 方位精确视口坐标：
 * - 首选方向空间不足且对侧更充裕时自动翻转（autoFlip）；
 * - 气泡坐标自动向视口安全边距内夹紧，防止裁出屏幕；
 * - 小三角箭头按锚点中心相对气泡左上角反算并钳制，保证始终精准指向触发元素。
 */
export function computePopoverGeometry(
	anchor : PopoverRect | null,
	popper : PopoverSize | null,
	viewport : PopoverViewport,
	options : {
		placement? : PopoverPlacement
		offset? : number
		edgeMargin? : number
		arrowSize? : number
		arrowPadding? : number
		autoFlip? : boolean
		zIndex? : number
	} = {}
) : PopoverGeometry | null {
	if (
		anchor == null ||
		popper == null ||
		anchor.width <= 0 ||
		anchor.height <= 0 ||
		popper.width <= 0 ||
		popper.height <= 0 ||
		viewport.width <= 0 ||
		viewport.height <= 0
	) {
		return null
	}

	const safeTop = Math.max(0, viewport.safeTop)
	const safeBottom = Math.max(0, viewport.safeBottom)
	const minTopBound = safeTop
	const maxBottomBound = Math.max(minTopBound, viewport.height - safeBottom)

	// 锚点完全滚出可见视口时收起
	if (
		anchor.top >= maxBottomBound ||
		anchor.top + anchor.height <= minTopBound ||
		anchor.left >= viewport.width ||
		anchor.left + anchor.width <= 0
	) {
		return null
	}

	const placement = resolvePopoverPlacement(options.placement)
	const offset = resolvePopoverOffset(options.offset)
	const edgeMargin = options.edgeMargin != null && options.edgeMargin >= 0 ? options.edgeMargin : 8
	const arrowSize = options.arrowSize != null && options.arrowSize > 0 ? options.arrowSize : DEFAULT_POPOVER_ARROW_SIZE
	const arrowPadding = options.arrowPadding != null && options.arrowPadding >= 0 ? options.arrowPadding : 12
	const autoFlip = options.autoFlip !== false

	let activePlacement = placement
	let parsed = parsePopoverPlacement(activePlacement)

	const spaceTop = Math.max(0, anchor.top - minTopBound - edgeMargin)
	const spaceBottom = Math.max(0, maxBottomBound - (anchor.top + anchor.height) - edgeMargin)
	const spaceLeft = Math.max(0, anchor.left - edgeMargin)
	const spaceRight = Math.max(0, viewport.width - (anchor.left + anchor.width) - edgeMargin)

	if (autoFlip) {
		const needVertical = popper.height + offset
		const needHorizontal = popper.width + offset
		if (parsed.side == 'top' && spaceTop < needVertical && spaceBottom > spaceTop) {
			activePlacement = flipPopoverPlacement(activePlacement)
			parsed = parsePopoverPlacement(activePlacement)
		} else if (parsed.side == 'bottom' && spaceBottom < needVertical && spaceTop > spaceBottom) {
			activePlacement = flipPopoverPlacement(activePlacement)
			parsed = parsePopoverPlacement(activePlacement)
		} else if (parsed.side == 'left' && spaceLeft < needHorizontal && spaceRight > spaceLeft) {
			activePlacement = flipPopoverPlacement(activePlacement)
			parsed = parsePopoverPlacement(activePlacement)
		} else if (parsed.side == 'right' && spaceRight < needHorizontal && spaceLeft > spaceRight) {
			activePlacement = flipPopoverPlacement(activePlacement)
			parsed = parsePopoverPlacement(activePlacement)
		}
	}

	const rawPos = calcPrimaryCoord(parsed.side, parsed.align, anchor, popper, offset)

	const maxLeft = Math.max(edgeMargin, viewport.width - edgeMargin - popper.width)
	const maxTop = Math.max(minTopBound + edgeMargin, maxBottomBound - edgeMargin - popper.height)

	const left = roundPx(Math.max(edgeMargin, Math.min(rawPos.left, maxLeft)))
	const top = roundPx(Math.max(minTopBound + edgeMargin, Math.min(rawPos.top, maxTop)))

	let arrowLeft : number | null = null
	let arrowTop : number | null = null

	if (parsed.side == 'top' || parsed.side == 'bottom') {
		const anchorCenterX = anchor.left + anchor.width / 2
		const minArrowX = Math.min(arrowPadding, Math.max(0, (popper.width - arrowSize) / 2))
		const maxArrowX = Math.max(minArrowX, popper.width - arrowPadding - arrowSize)
		arrowLeft = roundPx(Math.max(minArrowX, Math.min(anchorCenterX - left - arrowSize / 2, maxArrowX)))
	} else {
		const anchorCenterY = anchor.top + anchor.height / 2
		const minArrowY = Math.min(arrowPadding, Math.max(0, (popper.height - arrowSize) / 2))
		const maxArrowY = Math.max(minArrowY, popper.height - arrowPadding - arrowSize)
		arrowTop = roundPx(Math.max(minArrowY, Math.min(anchorCenterY - top - arrowSize / 2, maxArrowY)))
	}

	let origin = '50% 0%'
	if (parsed.side == 'top') origin = '50% 100%'
	else if (parsed.side == 'bottom') origin = '50% 0%'
	else if (parsed.side == 'left') origin = '100% 50%'
	else origin = '0% 50%'

	const baseZ = resolvePopoverZIndex(options.zIndex)

	return {
		placement: activePlacement,
		side: parsed.side,
		left,
		top,
		arrowLeft,
		arrowTop,
		origin,
		maskZIndex: baseZ,
		zIndex: baseZ + 1
	}
}

/* ------------------------------------------------------------------ */
/* 全局气泡互斥协调：同页同一时刻只保持一个 vp-popover 展开              */
/* ------------------------------------------------------------------ */

type ActivePopoverEntry = {
	id : number
	close : () => void
}

let popoverLayerSeq = 0
let activePopoverEntry : ActivePopoverEntry | null = null

export function registerActivePopover(close : () => void) : number {
	if (activePopoverEntry != null) {
		const prev = activePopoverEntry
		activePopoverEntry = null
		prev.close()
	}
	const id = ++popoverLayerSeq
	activePopoverEntry = { id, close }
	return id
}

export function unregisterActivePopover(id : number) : void {
	if (activePopoverEntry != null && activePopoverEntry.id == id) {
		activePopoverEntry = null
	}
}

export function isActivePopover(id : number) : boolean {
	return activePopoverEntry != null && activePopoverEntry.id == id
}
