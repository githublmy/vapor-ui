/**
 * vp-index-bar 索引栏纯函数核心逻辑
 *
 * 与视图层解耦，统一处理索引列表归一化、滚动激活锚点判定、
 * 吸顶标题平滑顶推偏移、侧边栏触摸坐标反算、紧凑行高自适应与侧边气泡定位，
 * 跨端 100% 一致且可独立回归单测（tools/verify-index-bar.mjs）。
 */

import {
	VP_Z_INDEX,
	clampInt,
	clampNumber,
	normalizeLength,
	parseLengthToPx,
	resolveEnum,
	resolveZIndex,
	roundPx
} from '../../utils/style'
import type {
	IndexBarKey,
	IndexBarMeasuredAnchor,
	IndexBarTipPosition
} from './types'

export const DEFAULT_INDEX_BAR_Z_INDEX = VP_Z_INDEX.sticky
export const DEFAULT_INDEX_LIST : readonly string[] = [
	'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M',
	'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z'
]
export const DEFAULT_ANCHOR_HEIGHT = 32
export const DEFAULT_SIDEBAR_ITEM_HEIGHT = 18
export const MIN_SIDEBAR_ITEM_HEIGHT = 12

const ALLOWED_TIP_POSITIONS : readonly IndexBarTipPosition[] = ['center', 'side']

/** 将索引值归一化为字符串键用于严格匹配（兼容数字与字符串索引） */
export function indexKeyToStr(key : IndexBarKey | null | undefined) : string {
	if (key == null) return ''
	return String(key)
}

/** 归一化容器高度（留空表示页面级滚动模式） */
export function resolveIndexBarHeight(raw : number | string | null | undefined) : string {
	return normalizeLength(raw, {
		allowZero: false,
		allowPercent: true,
		units: 'cross-platform'
	})
}

/** 归一化吸顶偏移量（px 数值，非负） */
export function resolveIndexBarOffsetPx(
	raw : number | string | null | undefined,
	screenWidth : number = 375
) : number {
	const px = parseLengthToPx(raw, screenWidth, false, true)
	return px != null ? px : 0
}

/** 归一化层级（默认 850，低于导航栏 900 与弹层 9100+） */
export function resolveIndexBarZIndex(raw : number | null | undefined) : number {
	return resolveZIndex(raw, DEFAULT_INDEX_BAR_Z_INDEX, 'floor')
}

/** 归一化大字母提示气泡位置 */
export function resolveIndexBarTipPosition(raw : any) : IndexBarTipPosition {
	return resolveEnum<IndexBarTipPosition>(raw, ALLOWED_TIP_POSITIONS, 'center')
}

/**
 * 归一化右侧索引列表：
 * - 若显式传入数组（非 null），保留其中去重后的有效字符串/数字项；
 * - 若未传入（null），自动从已注册锚点按偏移顺序提取。
 */
export function resolveIndexBarList(
	customList : IndexBarKey[] | null | undefined,
	anchors : readonly { index : IndexBarKey }[]
) : IndexBarKey[] {
	const source : readonly IndexBarKey[] = Array.isArray(customList)
		? customList
		: anchors.map((a) => a.index)
	const result : IndexBarKey[] = []
	const seen = new Set<string>()

	for (let i = 0; i < source.length; i++) {
		const raw = source[i]
		if (raw == null) continue
		if (typeof raw == 'number' && !isFinite(raw)) continue
		const text = typeof raw == 'string' ? raw.trim() : String(raw)
		if (text == '') continue
		if (seen.has(text)) continue
		seen.add(text)
		result.push(typeof raw == 'string' ? text : raw)
	}
	return result
}

/**
 * 根据可用容器高度自适应计算右侧索引栏每项高度与字号，
 * 避免 26+ 字母在较矮的局部容器中上下溢出裁切。
 */
export function computeSidebarMetrics(
	itemCount : number,
	availableHeight : number
) : { itemHeight : number; fontSize : number; badgeSize : number } {
	if (itemCount <= 0) {
		return {
			itemHeight: DEFAULT_SIDEBAR_ITEM_HEIGHT,
			fontSize: 11,
			badgeSize: 16
		}
	}
	const safeAvail = typeof availableHeight == 'number' && isFinite(availableHeight) && availableHeight > 0
		? availableHeight - 24
		: 0
	let itemHeight = DEFAULT_SIDEBAR_ITEM_HEIGHT
	if (safeAvail > 0 && itemCount * itemHeight > safeAvail) {
		itemHeight = Math.max(MIN_SIDEBAR_ITEM_HEIGHT, Math.floor(safeAvail / itemCount))
	}
	const fontSize = itemHeight <= 13 ? 9 : (itemHeight <= 15 ? 10 : 11)
	const badgeSize = Math.max(12, Math.min(16, itemHeight - 1))
	return { itemHeight, fontSize, badgeSize }
}

/**
 * 根据触摸点 clientY 与索引栏矩形区域反算命中的索引项下标（越界自动钳制到首尾）
 */
export function hitTestSidebarIndex(
	clientY : number,
	rectTop : number,
	rectHeight : number,
	itemCount : number,
	paddingVertical : number = 4
) : number {
	if (itemCount <= 0) return -1
	if (!isFinite(clientY) || !isFinite(rectTop) || !isFinite(rectHeight) || rectHeight <= 0) {
		return 0
	}
	const pad = Math.max(0, Math.min(paddingVertical, rectHeight / 4))
	const innerHeight = Math.max(1, rectHeight - pad * 2)
	const relY = clientY - (rectTop + pad)
	const ratio = relY / innerHeight
	const rawIndex = Math.floor(ratio * itemCount)
	return clampInt(rawIndex, 0, itemCount - 1, 0, 'floor')
}

/**
 * 计算当前滚动位置下的激活锚点与吸顶标题栏状态（含下一分组平滑顶推位移）：
 *
 * - `anchors` 需已按 `offsetTop` 升序排列；
 * - `scrollOffset`：内部滚动模式为 `scrollTop`，页面滚动模式为 `pageScrollTop + stickyOffsetTop`；
 * - 当 `scrollOffset` 未越过首个锚点（且未强制显示）时，激活首个锚点且 `stickyVisible = false`；
 * - 当下一个锚点进入当前吸顶头底部范围时，输出负向 `stickyTranslateY` 将当前吸顶头平滑向上推出。
 */
export function computeIndexBarStickyState(params : {
	anchors : readonly IndexBarMeasuredAnchor[]
	scrollOffset : number
	sticky : boolean
	/** 底部推出边界（仅页面滚动模式，等于容器底边在文档坐标中的 Y；内部滚动传 null） */
	containerBottomOffset? : number | null
	/** 激活判定容差（px），默认 1px 消除子像素抖动 */
	tolerance? : number
}) : {
	activePos : number
	activeIndex : IndexBarKey | null
	activeTitle : string
	stickyVisible : boolean
	stickyTranslateY : number
	stickyHeight : number
} {
	const list = params.anchors
	if (list.length == 0) {
		return {
			activePos: -1,
			activeIndex: null,
			activeTitle: '',
			stickyVisible: false,
			stickyTranslateY: 0,
			stickyHeight: DEFAULT_ANCHOR_HEIGHT
		}
	}

	const offset = typeof params.scrollOffset == 'number' && isFinite(params.scrollOffset)
		? params.scrollOffset
		: 0
	const tol = typeof params.tolerance == 'number' && isFinite(params.tolerance) ? params.tolerance : 1

	let activePos = -1
	for (let i = 0; i < list.length; i++) {
		if (list[i].offsetTop <= offset + tol) {
			activePos = i
		} else {
			break
		}
	}

	// 尚未滚到第一个锚点位置
	if (activePos < 0) {
		return {
			activePos: 0,
			activeIndex: list[0].index,
			activeTitle: list[0].title,
			stickyVisible: false,
			stickyTranslateY: 0,
			stickyHeight: list[0].height > 0 ? list[0].height : DEFAULT_ANCHOR_HEIGHT
		}
	}

	const current = list[activePos]
	const headerHeight = current.height > 0 ? current.height : DEFAULT_ANCHOR_HEIGHT

	// 校验是否已经完全滚出容器底部（页面滚动模式下防止吸顶头悬停在后续无关内容上）
	const cBottom = params.containerBottomOffset
	if (typeof cBottom == 'number' && isFinite(cBottom)) {
		if (offset >= cBottom) {
			return {
				activePos,
				activeIndex: current.index,
				activeTitle: current.title,
				stickyVisible: false,
				stickyTranslateY: 0,
				stickyHeight: headerHeight
			}
		}
	}

	if (!params.sticky) {
		return {
			activePos,
			activeIndex: current.index,
			activeTitle: current.title,
			stickyVisible: false,
			stickyTranslateY: 0,
			stickyHeight: headerHeight
		}
	}

	// 计算平滑顶推位移：取下一分组顶边与容器底边中更靠近当前视口顶部者
	let pushBoundary : number | null = null
	if (activePos + 1 < list.length) {
		pushBoundary = list[activePos + 1].offsetTop
	}
	if (typeof cBottom == 'number' && isFinite(cBottom)) {
		pushBoundary = pushBoundary == null ? cBottom : Math.min(pushBoundary, cBottom)
	}

	let translateY = 0
	if (pushBoundary != null) {
		const remaining = pushBoundary - offset
		if (remaining < headerHeight) {
			translateY = roundPx(clampNumber(remaining - headerHeight, -headerHeight, 0, 0))
		}
	}

	return {
		activePos,
		activeIndex: current.index,
		activeTitle: current.title,
		stickyVisible: true,
		stickyTranslateY: translateY,
		stickyHeight: headerHeight
	}
}

/** 计算侧边跟随气泡（tipPosition="side"）的纵向中心偏移量（px） */
export function computeSideTipOffsetY(
	activePosInList : number,
	itemHeight : number,
	sidebarPaddingTop : number = 4
) : number {
	if (activePosInList < 0) return 0
	return roundPx(sidebarPaddingTop + activePosInList * itemHeight + itemHeight / 2)
}

/** 根据自定义高亮背景色（支持 #RGB / #RRGGBB / rgb()）自动选择高对比度前景文字色 */
export function resolveOnHighlightColor(bgColor : string) : string {
	const raw = typeof bgColor == 'string' ? bgColor.trim() : ''
	if (raw == '') return ''
	let r = -1
	let g = -1
	let b = -1
	const hex6 = /^#([0-9a-fA-F]{6})$/.exec(raw)
	if (hex6 != null) {
		r = parseInt(hex6[1].slice(0, 2), 16)
		g = parseInt(hex6[1].slice(2, 4), 16)
		b = parseInt(hex6[1].slice(4, 6), 16)
	} else {
		const hex3 = /^#([0-9a-fA-F]{3})$/.exec(raw)
		if (hex3 != null) {
			r = parseInt(hex3[1][0] + hex3[1][0], 16)
			g = parseInt(hex3[1][1] + hex3[1][1], 16)
			b = parseInt(hex3[1][2] + hex3[1][2], 16)
		} else {
			const rgbMatch = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i.exec(raw)
			if (rgbMatch != null) {
				r = parseInt(rgbMatch[1], 10)
				g = parseInt(rgbMatch[2], 10)
				b = parseInt(rgbMatch[3], 10)
			}
		}
	}
	if (r < 0 || g < 0 || b < 0) {
		return '#ffffff'
	}
	// 按 WCAG 2.1 对比度公式直接比较白字 #ffffff 与深字 #0f1216 的对比度，取较高者
	const toLinear = (c : number) : number => {
		const s = Math.max(0, Math.min(255, c)) / 255
		return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
	}
	const lum = 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b)
	const contrastWhite = 1.05 / (lum + 0.05)
	const contrastDark = (lum + 0.05) / 0.056
	return contrastDark > contrastWhite ? '#0f1216' : '#ffffff'
}

/** 根据索引值查找对应锚点记录 */
export function findAnchorByIndex<T extends { index : IndexBarKey }>(
	anchors : readonly T[],
	target : IndexBarKey
) : T | null {
	const key = indexKeyToStr(target)
	if (key == '') return null
	for (let i = 0; i < anchors.length; i++) {
		if (indexKeyToStr(anchors[i].index) == key) {
			return anchors[i]
		}
	}
	return null
}
