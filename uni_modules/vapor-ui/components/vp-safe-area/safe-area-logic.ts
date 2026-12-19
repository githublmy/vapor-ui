/**
 * vp-safe-area 纯逻辑辅助函数
 *
 * 集中处理方向/边集合归一化、固定定位停靠边推导、尺寸校验、系统安全区数据归一化
 * 与内联样式拼装，便于跨端一致复用与 Node 端脱离宿主直接回归测试。
 */

import type {
	SafeAreaActiveEdges,
	SafeAreaEdge,
	SafeAreaFixedAnchor,
	SafeAreaInsets,
	SafeAreaPosition
} from './types'

/** 默认 fixed 层级：低于 Web uni-tabbar (998) 与 vp-overlay (9995)，避免误盖弹层 */
export const DEFAULT_SAFE_AREA_Z_INDEX = 900

const VALID_EDGES : SafeAreaEdge[] = ['top', 'right', 'bottom', 'left']

export function isValidSafeAreaEdge(edge : any) : edge is SafeAreaEdge {
	return typeof edge == 'string' && VALID_EDGES.indexOf(edge as SafeAreaEdge) >= 0
}

/**
 * 推导四个方向的安全区启用状态。
 *
 * 优先级：
 *   1. disabled = true：四边全部关闭（包裹模式保留插槽内容，仅收起安全区留白）；
 *   2. 显式传入 edges 数组（即使为空数组 []）：严格按数组中的合法边启用；
 *   3. 未传 edges（null / undefined）：按 position 预设展开，未知值回退 'bottom'。
 */
export function resolveSafeAreaEdges(
	position : SafeAreaPosition | string | null | undefined,
	edges : SafeAreaEdge[] | null | undefined,
	disabled : boolean = false
) : SafeAreaActiveEdges {
	const result : SafeAreaActiveEdges = {
		top: false,
		right: false,
		bottom: false,
		left: false
	}

	if (disabled) {
		return result
	}

	if (Array.isArray(edges)) {
		for (let i = 0; i < edges.length; i++) {
			const edge = edges[i]
			if (edge == 'top') {
				result.top = true
			} else if (edge == 'right') {
				result.right = true
			} else if (edge == 'bottom') {
				result.bottom = true
			} else if (edge == 'left') {
				result.left = true
			}
		}
		return result
	}

	const pos = typeof position == 'string' ? position : 'bottom'
	if (pos == 'top') {
		result.top = true
	} else if (pos == 'right') {
		result.right = true
	} else if (pos == 'left') {
		result.left = true
	} else if (pos == 'vertical') {
		result.top = true
		result.bottom = true
	} else if (pos == 'horizontal') {
		result.left = true
		result.right = true
	} else if (pos == 'all') {
		result.top = true
		result.right = true
		result.bottom = true
		result.left = true
	} else {
		// 默认及兜底：bottom
		result.bottom = true
	}
	return result
}

/** 统计当前启用的边数量 */
export function countActiveEdges(active : SafeAreaActiveEdges) : number {
	let count = 0
	if (active.top) count++
	if (active.right) count++
	if (active.bottom) count++
	if (active.left) count++
	return count
}

/**
 * 推导 fixed 固定定位时的停靠边。
 *
 * - 未开启 fixed：返回 null；
 * - position 本身为单边（top / bottom / left / right）：始终锚定该边
 *   （支持如 position="bottom" + edges=['bottom','left','right'] 的横屏底栏，
 *    以及软键盘弹起时动态 disabled=true 但底栏仍保持贴底固定的场景）；
 * - 否则若 activeEdges 仅激活了一条单边，锚定该唯一激活边；
 * - 多组对边同时激活且无单边 position 指示时，无法同时固定到对立两边，返回 null。
 */
export function resolveFixedAnchor(
	position : SafeAreaPosition | string | null | undefined,
	activeEdges : SafeAreaActiveEdges,
	fixed : boolean
) : SafeAreaFixedAnchor | null {
	if (!fixed) {
		return null
	}
	if (isValidSafeAreaEdge(position)) {
		return position
	}
	if (countActiveEdges(activeEdges) == 1) {
		if (activeEdges.top) return 'top'
		if (activeEdges.right) return 'right'
		if (activeEdges.bottom) return 'bottom'
		if (activeEdges.left) return 'left'
	}
	return null
}

/** 判断是否为「仅水平边占位」模式（无默认插槽且只激活左/右安全区，不占满父容器 100% 宽度） */
export function isHorizontalOnlySpacer(
	activeEdges : SafeAreaActiveEdges,
	hasDefaultSlot : boolean,
	fixedAnchor : SafeAreaFixedAnchor | null
) : boolean {
	if (hasDefaultSlot) {
		return false
	}
	if (fixedAnchor == 'left' || fixedAnchor == 'right') {
		return true
	}
	if (fixedAnchor == 'top' || fixedAnchor == 'bottom') {
		return false
	}
	return !activeEdges.top && !activeEdges.bottom && (activeEdges.left || activeEdges.right)
}

export type SafeAreaLengthOptions = {
	/** 是否允许输出 "0px"（inset 手动覆盖允许显式归零，extra / minSize 为 0 时忽略不输出） */
	allowZero? : boolean
	/** 是否允许百分比单位（min-height / min-width 在 App 端严禁使用 %） */
	allowPercent? : boolean
	/** 负数是否钳制为 "0px"（仅 allowZero=true 时生效） */
	clampNegativeToZero? : boolean
}

/**
 * 归一化安全区长度属性（extra / minSize / inset）。
 *
 * 规则：
 *   - 遵循 vapor-ui 统一约定：数字与纯数字字符串按 px 处理；
 *   - 仅接受 App 蒸汽模式与 Web/小程序跨端安全单位（px / rpx / upx，按需开放 %）以及 var() / env()；
 *   - 拦截 NaN / Infinity / 畸形字符串，minSize 额外拦截 App 端编译报错的百分比值。
 */
export function normalizeSafeAreaLength(
	raw : number | string | null | undefined,
	options : SafeAreaLengthOptions = {}
) : string {
	const allowZero = options.allowZero === true
	const allowPercent = options.allowPercent !== false
	const clampNegativeToZero = options.clampNegativeToZero === true

	if (raw == null) {
		return ''
	}

	if (typeof raw == 'number') {
		if (!isFinite(raw)) {
			return ''
		}
		if (raw < 0) {
			return allowZero && clampNegativeToZero ? '0px' : ''
		}
		if (raw == 0) {
			return allowZero ? '0px' : ''
		}
		return `${raw}px`
	}

	if (typeof raw != 'string') {
		return ''
	}

	const text = raw.trim()
	if (text == '') {
		return ''
	}

	// 纯数字字符串按 px 处理
	if (/^[+-]?(\d+(\.\d+)?|\.\d+)$/.test(text)) {
		const num = parseFloat(text)
		if (!isFinite(num)) {
			return ''
		}
		if (num < 0) {
			return allowZero && clampNegativeToZero ? '0px' : ''
		}
		if (num == 0) {
			return allowZero ? '0px' : ''
		}
		return `${num}px`
	}

	// CSS var() / env() 直接透传（阻断 App 不支持的嵌套 var()）
	if (/^(var|env)\(.+\)$/i.test(text) && !/var\([^)]*var\(/i.test(text)) {
		return text
	}

	const unitPattern = allowPercent
		? /^([+-]?(?:\d+(?:\.\d+)?|\.\d+))(px|rpx|upx|%)$/i
		: /^([+-]?(?:\d+(?:\.\d+)?|\.\d+))(px|rpx|upx)$/i
	const matched = unitPattern.exec(text)
	if (matched == null) {
		return ''
	}

	const num = parseFloat(matched[1])
	const unit = matched[2].toLowerCase()
	if (!isFinite(num)) {
		return ''
	}
	if (num < 0) {
		return allowZero && clampNegativeToZero ? '0px' : ''
	}
	if (num == 0) {
		return allowZero ? `0${unit == '%' ? '%' : 'px'}` : ''
	}
	return `${num}${unit}`
}

/** 归一化固定定位 z-index，非法值回退默认值 */
export function resolveSafeAreaZIndex(
	raw : number | null | undefined,
	fallback : number = DEFAULT_SAFE_AREA_Z_INDEX
) : number {
	if (typeof raw == 'number' && isFinite(raw)) {
		return Math.round(raw)
	}
	return fallback
}

function toNonNegativePx(raw : any) : number {
	if (typeof raw != 'number' || !isFinite(raw) || raw <= 0) {
		return 0
	}
	return Math.round(raw * 100) / 100
}

/**
 * 归一化系统安全区数据，兼容 UniPage.safeAreaInsets、uni.getWindowInfo().safeAreaInsets
 * 及缺失 safeAreaInsets 时基于 safeArea + screenWidth/screenHeight 的兜底反推。
 */
export function normalizeSafeAreaInsets(
	rawInsets : any,
	rawSafeArea? : any,
	screenWidth? : number,
	screenHeight? : number,
	statusBarHeight? : number
) : SafeAreaInsets {
	const sb = toNonNegativePx(statusBarHeight)
	if (rawInsets != null && typeof rawInsets == 'object') {
		const hasAnyField =
			typeof rawInsets.top == 'number' ||
			typeof rawInsets.right == 'number' ||
			typeof rawInsets.bottom == 'number' ||
			typeof rawInsets.left == 'number'
		if (hasAnyField) {
			return {
				top: toNonNegativePx(rawInsets.top),
				right: toNonNegativePx(rawInsets.right),
				bottom: toNonNegativePx(rawInsets.bottom),
				left: toNonNegativePx(rawInsets.left),
				statusBarHeight: sb
			}
		}
	}

	if (rawSafeArea != null && typeof rawSafeArea == 'object') {
		const top = toNonNegativePx(rawSafeArea.top)
		const left = toNonNegativePx(rawSafeArea.left)
		const sw = toNonNegativePx(screenWidth)
		const sh = toNonNegativePx(screenHeight)
		const right =
			sw > 0 && typeof rawSafeArea.right == 'number' && isFinite(rawSafeArea.right)
				? toNonNegativePx(sw - rawSafeArea.right)
				: 0
		const bottom =
			sh > 0 && typeof rawSafeArea.bottom == 'number' && isFinite(rawSafeArea.bottom)
				? toNonNegativePx(sh - rawSafeArea.bottom)
				: 0
		return {
			top,
			right,
			bottom,
			left,
			statusBarHeight: sb
		}
	}

	return {
		top: 0,
		right: 0,
		bottom: 0,
		left: 0,
		statusBarHeight: sb
	}
}

export function cloneSafeAreaInsets(insets : SafeAreaInsets) : SafeAreaInsets {
	return {
		top: insets.top,
		right: insets.right,
		bottom: insets.bottom,
		left: insets.left,
		statusBarHeight: insets.statusBarHeight
	}
}

export function areSameSafeAreaInsets(a : SafeAreaInsets, b : SafeAreaInsets) : boolean {
	return (
		a.top == b.top &&
		a.right == b.right &&
		a.bottom == b.bottom &&
		a.left == b.left &&
		a.statusBarHeight == b.statusBarHeight
	)
}

/**
 * 拼装单条安全区边的内联样式。
 * 仅当传入了手动 inset 覆盖或 minSize 时才输出内联样式，默认完全交由 CSS env() / var() 驱动。
 */
export function buildSafeAreaEdgeStyle(
	axis : 'y' | 'x',
	insetValue : string,
	minSizeValue : string
) : string {
	const parts : string[] = []
	const dimProp = axis == 'y' ? 'height' : 'width'
	const minProp = axis == 'y' ? 'min-height' : 'min-width'
	if (insetValue != '') {
		parts.push(`${dimProp}:${insetValue};`)
	}
	if (minSizeValue != '') {
		parts.push(`${minProp}:${minSizeValue};`)
	}
	return parts.join('')
}

export type BuildPanelStyleOptions = {
	background : string
	zIndex : number
	fixedAnchor : SafeAreaFixedAnchor | null
	activeEdges : SafeAreaActiveEdges
	extraValue : string
}

/**
 * 拼装主容器内联样式（仅输出非默认值，避免压制 customClass 覆写能力）。
 * extra 作为激活边的外容器 padding 叠加在安全区边之外，无需依赖 CSS calc()。
 */
export function buildSafeAreaPanelStyle(options : BuildPanelStyleOptions) : string {
	const parts : string[] = []
	const bg = typeof options.background == 'string' ? options.background.trim() : ''
	if (bg != '') {
		parts.push(`background-color:${bg};`)
	}
	if (options.fixedAnchor != null && options.zIndex != DEFAULT_SAFE_AREA_Z_INDEX) {
		parts.push(`z-index:${options.zIndex};`)
	}
	if (options.extraValue != '') {
		if (options.activeEdges.top) {
			parts.push(`padding-top:${options.extraValue};`)
		}
		if (options.activeEdges.right) {
			parts.push(`padding-right:${options.extraValue};`)
		}
		if (options.activeEdges.bottom) {
			parts.push(`padding-bottom:${options.extraValue};`)
		}
		if (options.activeEdges.left) {
			parts.push(`padding-left:${options.extraValue};`)
		}
	}
	return parts.join('')
}

/**
 * 拼装 fixed + placeholder 模式下的文档流占位层样式：
 *   - 包裹模式（有插槽）：按实测固定层尺寸输出明确 height / width；
 *   - 纯占位模式（无插槽）：内含与固定层同源的安全区边节点，此处只需同步 extra 对应的 padding。
 */
export function buildSafeAreaPlaceholderStyle(
	fixedAnchor : SafeAreaFixedAnchor | null,
	hasDefaultSlot : boolean,
	measuredSize : number,
	activeEdges : SafeAreaActiveEdges,
	extraValue : string
) : string {
	if (fixedAnchor == null) {
		return ''
	}
	const isVertical = fixedAnchor == 'top' || fixedAnchor == 'bottom'
	if (hasDefaultSlot) {
		const size = toNonNegativePx(measuredSize)
		if (size <= 0) {
			return ''
		}
		return isVertical ? `height:${size}px;` : `width:${size}px;`
	}
	if (extraValue == '') {
		return ''
	}
	if (fixedAnchor == 'top' && activeEdges.top) {
		return `padding-top:${extraValue};`
	}
	if (fixedAnchor == 'bottom' && activeEdges.bottom) {
		return `padding-bottom:${extraValue};`
	}
	if (fixedAnchor == 'left' && activeEdges.left) {
		return `padding-left:${extraValue};`
	}
	if (fixedAnchor == 'right' && activeEdges.right) {
		return `padding-right:${extraValue};`
	}
	return ''
}
