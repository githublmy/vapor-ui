/**
 * vp-sticky 粘性吸顶纯函数核心逻辑
 *
 * 与视图层解耦，便于独立回归单测（tools/verify-sticky.mjs）。
 */

import {
	VP_Z_INDEX,
	buildBackgroundStyle,
	parseLengthToPx,
	resolveEnum,
	resolveZIndex,
	roundPx
} from '../../utils/style'
import type { StickyGeometryResult, StickyPosition } from './types'

export const DEFAULT_STICKY_Z_INDEX = VP_Z_INDEX.sticky

const STICKY_POSITIONS : readonly StickyPosition[] = ['top', 'bottom']

/** 归一化吸附位置，非法值回退 top */
export function resolveStickyPosition(raw : any) : StickyPosition {
	return resolveEnum<StickyPosition>(raw, STICKY_POSITIONS, 'top')
}

/** 归一化层级，非法值回退 850（低于 vp-navbar 900 与弹层 9100+） */
export function resolveStickyZIndex(raw : number | null | undefined) : number {
	return resolveZIndex(raw, DEFAULT_STICKY_Z_INDEX, 'floor')
}

/** 将偏移量（数字 / px / rpx）解析为非负像素值 */
export function resolveStickyOffsetPx(
	raw : number | string | null | undefined,
	screenWidth : number = 375
) : number {
	const parsed = parseLengthToPx(raw, screenWidth, false, true)
	return parsed != null ? parsed : 0
}

/** 将可选容器高度解析为正像素值（无效或 <=0 返回 0 表示不限制） */
export function resolveStickyContainerHeightPx(
	raw : number | string | null | undefined,
	screenWidth : number = 375
) : number {
	const parsed = parseLengthToPx(raw, screenWidth, false, true)
	return parsed != null && parsed > 0 ? parsed : 0
}

/**
 * 计算顶部吸顶状态与容器推出偏移：
 * - rootTop <= offsetTop 时触发吸顶；
 * - 若提供了限位容器底边 containerBottom（相对视口顶部），当容器底边上移超过吸顶块底边时，
 *   计算平滑向上推出偏移 translateY（负值，最大不超过 -rootHeight 以防回弹闪现）。
 */
export function computeTopStickyState(params : {
	rootTop : number
	rootHeight : number
	offsetTop : number
	containerBottom? : number | null
	disabled? : boolean
}) : StickyGeometryResult {
	if (params.disabled === true || !isFinite(params.rootTop) || !isFinite(params.offsetTop)) {
		return { fixed: false, translateY: 0 }
	}
	const height = isFinite(params.rootHeight) && params.rootHeight > 0 ? params.rootHeight : 0
	if (params.rootTop > params.offsetTop) {
		return { fixed: false, translateY: 0 }
	}
	const cBottom = params.containerBottom
	if (typeof cBottom == 'number' && isFinite(cBottom) && height > 0) {
		// 容器底边已完全滚出视口顶部时释放固定态，避免吸顶块悬停残留
		if (cBottom <= 0) {
			return { fixed: false, translateY: 0 }
		}
		const stickyBottom = params.offsetTop + height
		if (cBottom < stickyBottom) {
			const diff = roundPx(cBottom - stickyBottom)
			return { fixed: true, translateY: diff }
		}
	}
	return { fixed: true, translateY: 0 }
}

/**
 * 计算底部吸底状态与容器推出偏移：
 * - rootBottom >= viewportHeight - offsetBottom 时触发吸底；
 * - 若提供了限位容器顶边 containerTop（相对视口顶部），当容器顶边下移越过吸底块顶边时，
 *   计算平滑向下推出偏移 translateY（正值），待容器顶边完全移出视口底部后释放固定态。
 */
export function computeBottomStickyState(params : {
	rootBottom : number
	rootHeight : number
	offsetBottom : number
	viewportHeight : number
	containerTop? : number | null
	disabled? : boolean
}) : StickyGeometryResult {
	if (
		params.disabled === true ||
		!isFinite(params.rootBottom) ||
		!isFinite(params.offsetBottom) ||
		!isFinite(params.viewportHeight) ||
		params.viewportHeight <= 0
	) {
		return { fixed: false, translateY: 0 }
	}
	const height = isFinite(params.rootHeight) && params.rootHeight > 0 ? params.rootHeight : 0
	const limitBottom = params.viewportHeight - params.offsetBottom
	if (params.rootBottom < limitBottom) {
		return { fixed: false, translateY: 0 }
	}
	const cTop = params.containerTop
	if (typeof cTop == 'number' && isFinite(cTop) && height > 0) {
		if (cTop >= params.viewportHeight) {
			return { fixed: false, translateY: 0 }
		}
		const stickyTop = limitBottom - height
		if (cTop > stickyTop) {
			const diff = roundPx(cTop - stickyTop)
			return { fixed: true, translateY: diff }
		}
	}
	return { fixed: true, translateY: 0 }
}

/**
 * 依据锚点基准位置与 containerHeight 推导虚拟限位边界（未指定 containerSelector 时的快捷方案）。
 */
export function resolveContainerBoundary(
	measuredBoundary : number | null,
	anchorEdge : number,
	containerHeightPx : number,
	position : StickyPosition
) : number | null {
	if (typeof measuredBoundary == 'number' && isFinite(measuredBoundary)) {
		return measuredBoundary
	}
	if (containerHeightPx > 0 && isFinite(anchorEdge)) {
		return position == 'top'
			? roundPx(anchorEdge + containerHeightPx)
			: roundPx(anchorEdge - containerHeightPx)
	}
	return null
}

/** 构造文档流占位容器样式（吸顶/吸底时锁定高度防止下方内容跳动） */
export function buildStickyPlaceholderStyle(
	fixed : boolean,
	measuredHeight : number,
	useCssSticky : boolean = false,
	offsetTopPx : number = 0,
	zIndex : number = DEFAULT_STICKY_Z_INDEX
) : string {
	if (useCssSticky) {
		return `position:sticky;top:${roundPx(offsetTopPx)}px;z-index:${zIndex};`
	}
	if (fixed && isFinite(measuredHeight) && measuredHeight > 0) {
		return `height:${roundPx(measuredHeight)}px;`
	}
	return ''
}

/** 构造吸顶内容层样式 */
export function buildStickyInnerStyle(params : {
	fixed : boolean
	useCssSticky : boolean
	position : StickyPosition
	offsetTopPx : number
	offsetBottomPx : number
	zIndex : number
	leftPx : number
	widthPx : number
	translateY : number
	background : string
}) : string {
	const parts : string[] = []
	const bgStyle = buildBackgroundStyle(params.background)
	if (bgStyle != '') {
		parts.push(bgStyle)
	}
	if (params.useCssSticky || !params.fixed) {
		return parts.join('')
	}
	parts.push('position:fixed;')
	if (params.widthPx > 0) {
		parts.push(`left:${roundPx(params.leftPx)}px;`)
		parts.push(`width:${roundPx(params.widthPx)}px;`)
	} else {
		parts.push('left:0px;right:0px;')
	}
	if (params.position == 'bottom') {
		parts.push(`bottom:${roundPx(params.offsetBottomPx)}px;`)
	} else {
		parts.push(`top:${roundPx(params.offsetTopPx)}px;`)
	}
	parts.push(`z-index:${params.zIndex};`)
	if (isFinite(params.translateY) && params.translateY != 0) {
		parts.push(`transform:translateY(${roundPx(params.translateY)}px);`)
	}
	return parts.join('')
}
