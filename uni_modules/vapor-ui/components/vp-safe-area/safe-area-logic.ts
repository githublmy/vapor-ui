/**
 * vp-safe-area 纯逻辑辅助函数
 *
 * 集中处理方向/边集合归一化、固定定位停靠边推导、尺寸校验、系统安全区数据归一化
 * 与内联样式拼装，便于跨端一致复用与 Node 端脱离宿主直接回归测试。
 */

import { normalizeLength, resolveZIndex, VP_Z_INDEX } from '../../utils/style'
import {
	areSameSafeAreaInsets,
	cloneSafeAreaInsets,
	normalizeSafeAreaInsets,
	toNonNegativePx
} from '../../utils/viewport'
import type {
	SafeAreaActiveEdges,
	SafeAreaEdge,
	SafeAreaFixedAnchor,
	SafeAreaInsets,
	SafeAreaPosition
} from './types'

export { areSameSafeAreaInsets, cloneSafeAreaInsets, normalizeSafeAreaInsets }

/** 默认 fixed 层级：对齐统一常驻导航阶梯，低于 Web uni-tabbar (998) 与 vp-overlay (9100)，避免误盖弹层 */
export const DEFAULT_SAFE_AREA_Z_INDEX = VP_Z_INDEX.chrome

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
 * 归一化安全区长度属性（extra / minSize / inset），委托公共 normalizeLength。
 */
export function normalizeSafeAreaLength(
	raw : number | string | null | undefined,
	options : SafeAreaLengthOptions = {}
) : string {
	return normalizeLength(raw, {
		allowZero: options.allowZero === true,
		allowPercent: options.allowPercent !== false,
		clampNegativeToZero: options.clampNegativeToZero === true,
		units: 'cross-platform'
	})
}

/** 归一化固定定位 z-index，非法值回退默认值 */
export function resolveSafeAreaZIndex(
	raw : number | null | undefined,
	fallback : number = DEFAULT_SAFE_AREA_Z_INDEX
) : number {
	return resolveZIndex(raw, fallback, 'round')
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
