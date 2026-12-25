/**
 * vp-swipe-action 纯逻辑模块（方向锁、橡皮筋阻尼、阈值/轻扫吸附、宽度估算）
 */

import { clampNumber, parseLengthToPx, resolveEnum, roundPx } from '../../utils/style'
import type {
	SwipeActionOption,
	SwipeActionSide,
	SwipeActionStatus,
	SwipeActionType
} from './types'

export const SWIPE_ACTION_TYPES : readonly SwipeActionType[] = [
	'primary',
	'success',
	'warning',
	'danger',
	'info'
]

/** 单个操作按钮默认宽度（px） */
export const DEFAULT_ACTION_WIDTH = 72
/** 默认方向锁定死区（px） */
export const SWIPE_LOCK_DISTANCE = 6
/** 默认展开阈值比例 */
export const DEFAULT_SWIPE_THRESHOLD = 0.35
/** 轻扫速度阈值（px/ms），超过即顺势展开或收起 */
export const SWIPE_FLICK_VELOCITY = 0.35
/** 橡皮筋超拉阻尼系数 */
export const SWIPE_RUBBER_FACTOR = 0.28

let swipeActionUidSeed = 0

/** 生成全局唯一实例编号（模块级递增，避免 <script setup> 每实例重置为 1） */
export function nextSwipeActionUid() : number {
	swipeActionUidSeed += 1
	return swipeActionUidSeed
}

/** 手势轴向锁定状态 */
export type SwipeLockAxis = 'none' | 'horizontal' | 'vertical'

/** 归一化按钮语义类型 */
export function resolveSwipeActionType(raw : any) : SwipeActionType {
	return resolveEnum<SwipeActionType>(raw, SWIPE_ACTION_TYPES, 'info')
}

/** 归一化展开阈值（0.1 ~ 0.9） */
export function resolveSwipeThreshold(raw : any) : number {
	return clampNumber(raw, 0.1, 0.9, DEFAULT_SWIPE_THRESHOLD)
}

/** 解析单个操作按钮像素宽度 */
export function resolveSingleActionWidthPx(
	raw : number | string | null | undefined,
	screenWidth : number = 375
) : number {
	const px = parseLengthToPx(raw, screenWidth, false, true)
	if (px != null && px > 0) {
		return px
	}
	return DEFAULT_ACTION_WIDTH
}

/** 估算操作按钮列表总宽度（px），作为尚未实测前的初始回退值 */
export function estimateActionsWidth(
	actions : SwipeActionOption[] | null | undefined,
	screenWidth : number = 375
) : number {
	if (!Array.isArray(actions) || actions.length == 0) {
		return 0
	}
	let total = 0
	for (let i = 0; i < actions.length; i++) {
		const item = actions[i]
		total += resolveSingleActionWidthPx(item != null ? item.width : null, screenWidth)
	}
	return roundPx(total)
}

/**
 * 判定滑动方向锁：
 * 位移小于死区返回 'none'；横向分量严格大于纵向分量返回 'horizontal'，否则返回 'vertical'（把滚动还给页面）。
 */
export function detectSwipeLockAxis(
	dx : number,
	dy : number,
	lockDistance : number = SWIPE_LOCK_DISTANCE
) : SwipeLockAxis {
	const absX = Math.abs(dx)
	const absY = Math.abs(dy)
	if (absX < lockDistance && absY < lockDistance) {
		return 'none'
	}
	return absX > absY ? 'horizontal' : 'vertical'
}

/**
 * 计算带橡皮筋阻尼的拖拽偏移量：
 *   - offset > 0 表示向右拉、展示左侧操作区（上限 leftWidth）；
 *   - offset < 0 表示向左拉、展示右侧操作区（下限 -rightWidth）；
 *   - 无对应侧操作区时禁止向该侧拉出（硬停在 0）；
 *   - 超过最大宽度时施加柔和橡皮筋阻尼（最多再超拉 36px）。
 */
export function applySwipeRubberBand(
	rawOffset : number,
	leftWidth : number,
	rightWidth : number,
	factor : number = SWIPE_RUBBER_FACTOR
) : number {
	const safeLeft = leftWidth > 0 ? leftWidth : 0
	const safeRight = rightWidth > 0 ? rightWidth : 0
	if (!isFinite(rawOffset)) {
		return 0
	}

	if (rawOffset > 0) {
		if (safeLeft <= 0) {
			return 0
		}
		if (rawOffset <= safeLeft) {
			return roundPx(rawOffset)
		}
		const over = rawOffset - safeLeft
		const damped = Math.min(36, over * factor)
		return roundPx(safeLeft + damped)
	}

	if (rawOffset < 0) {
		if (safeRight <= 0) {
			return 0
		}
		if (rawOffset >= -safeRight) {
			return roundPx(rawOffset)
		}
		const over = -rawOffset - safeRight
		const damped = Math.min(36, over * factor)
		return roundPx(-(safeRight + damped))
	}

	return 0
}

/**
 * 计算松手后的目标吸附状态：
 * 结合当前位置比例与瞬间速度，在关闭、左展开、右展开间做出自然决策。
 */
export function settleSwipeStatus(options : {
	offset : number
	startStatus : SwipeActionStatus
	leftWidth : number
	rightWidth : number
	threshold : number
	velocity : number
	flickVelocity? : number
}) : SwipeActionStatus {
	const leftW = options.leftWidth > 0 ? options.leftWidth : 0
	const rightW = options.rightWidth > 0 ? options.rightWidth : 0
	const ratio = resolveSwipeThreshold(options.threshold)
	const flick = options.flickVelocity != null ? options.flickVelocity : SWIPE_FLICK_VELOCITY
	const offset = isFinite(options.offset) ? options.offset : 0
	const velocity = isFinite(options.velocity) ? options.velocity : 0

	// 向右展开区域（offset > 0）
	if (offset > 0 && leftW > 0) {
		// 快速向左回甩直接关闭
		if (velocity <= -flick) {
			return 'close'
		}
		// 快速向右轻扫顺势打开
		if (velocity >= flick) {
			return 'left'
		}
		// 原本已展开左区：需要往回拉过 (1 - ratio) 才收起，否则保留打开
		if (options.startStatus == 'left') {
			return offset >= leftW * (1 - ratio) ? 'left' : 'close'
		}
		return offset >= leftW * ratio ? 'left' : 'close'
	}

	// 向左展开区域（offset < 0）
	if (offset < 0 && rightW > 0) {
		// 快速向右回甩直接关闭
		if (velocity >= flick) {
			return 'close'
		}
		// 快速向左轻扫顺势打开
		if (velocity <= -flick) {
			return 'right'
		}
		// 原本已展开右区：往回拉过 (1 - ratio) 才收起
		if (options.startStatus == 'right') {
			return -offset >= rightW * (1 - ratio) ? 'right' : 'close'
		}
		return -offset >= rightW * ratio ? 'right' : 'close'
	}

	return 'close'
}

/** 由状态反推静止时的目标像素偏移 */
export function targetOffsetForStatus(
	status : SwipeActionStatus,
	leftWidth : number,
	rightWidth : number
) : number {
	if (status == 'left' && leftWidth > 0) {
		return roundPx(leftWidth)
	}
	if (status == 'right' && rightWidth > 0) {
		return roundPx(-rightWidth)
	}
	return 0
}

/**
 * 计算底槽操作区跟手推入偏移：
 *   - 左侧按钮在 offset = 0 时位于 -leftWidth，完全展开（offset >= leftWidth）时位于 0；
 *   - 右侧按钮在 offset = 0 时位于 +rightWidth，完全展开（offset <= -rightWidth）时位于 0；
 *   - 完全展开后偏移归零，严格落在父容器布局框内，杜绝原生平台 hitTest 裁剪问题。
 */
export function resolveSideRevealOffset(
	side : SwipeActionSide,
	contentOffset : number,
	sideWidth : number
) : number {
	const w = sideWidth > 0 ? sideWidth : 0
	if (w <= 0) {
		return 0
	}
	if (side == 'left') {
		if (contentOffset <= 0) {
			return roundPx(-w)
		}
		return roundPx(Math.min(0, contentOffset - w))
	}
	if (contentOffset >= 0) {
		return roundPx(w)
	}
	return roundPx(Math.max(0, w + contentOffset))
}
