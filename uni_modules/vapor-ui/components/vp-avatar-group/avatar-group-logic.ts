/**
 * vp-avatar-group 头像组纯逻辑工具（无 DOM / uni 依赖，便于跨端与 Node 单元测试复用）
 */

import { resolveEnum, roundPx } from '../../utils/style'
import type { AvatarGroupCascade } from './types'

export const AVATAR_GROUP_CASCADES : readonly AvatarGroupCascade[] = ['right-up', 'left-up']

/** 归一化层叠方向 */
export function resolveAvatarGroupCascade(raw : any) : AvatarGroupCascade {
	return resolveEnum<AvatarGroupCascade>(raw, AVATAR_GROUP_CASCADES, 'right-up')
}

/** 归一化最大展示数量（<= 0 或非有限数返回 0 表示不限制） */
export function resolveAvatarGroupMaxCount(raw : number | null | undefined) : number {
	if (typeof raw != 'number' || !isFinite(raw) || raw <= 0) {
		return 0
	}
	return Math.floor(raw)
}

/** 归一化外部总人数覆盖值（<= 0 或非有限数返回 null） */
export function resolveAvatarGroupTotal(raw : number | null | undefined) : number | null {
	if (typeof raw != 'number' || !isFinite(raw) || raw <= 0) {
		return null
	}
	return Math.floor(raw)
}

/**
 * 解析支持正数、负数与 0 的跨端间距值（支持数字 / px / rpx / upx；拒绝百分比与非法串）。
 * 返回空串表示未传或非法，调用方回退默认叠放负间距。
 */
export function normalizeAvatarGroupGap(raw : number | string | null | undefined) : string {
	if (raw == null) {
		return ''
	}
	if (typeof raw == 'number') {
		if (!isFinite(raw)) return ''
		return `${roundPx(raw)}px`
	}
	if (typeof raw != 'string') {
		return ''
	}
	const text = raw.trim()
	if (text == '') {
		return ''
	}
	if (/^[+-]?(\d+(\.\d+)?|\.\d+)$/.test(text)) {
		const num = parseFloat(text)
		return isFinite(num) ? `${roundPx(num)}px` : ''
	}
	const matched = /^([+-]?(?:\d+(?:\.\d+)?|\.\d+))(px|rpx|upx)$/i.exec(text)
	if (matched == null) {
		return ''
	}
	const num = parseFloat(matched[1])
	if (!isFinite(num)) {
		return ''
	}
	return `${roundPx(num)}${matched[2].toLowerCase()}`
}

/** 按头像像素直径推导默认叠放负间距（约 -25%，mini:-6px / small:-8px / medium:-10px / large:-14px） */
export function resolveAvatarGroupGapCss(
	rawGap : number | string | null | undefined,
	approxSizePx : number
) : string {
	const explicit = normalizeAvatarGroupGap(rawGap)
	if (explicit != '') {
		return explicit
	}
	const safePx = typeof approxSizePx == 'number' && isFinite(approxSizePx) && approxSizePx > 0 ? approxSizePx : 40
	const overlap = Math.max(6, Math.round(safePx * 0.25))
	return `-${overlap}px`
}

/**
 * 计算可见头像数、总头像数与溢出折叠数
 */
export function computeAvatarGroupCounts(
	actualCount : number,
	maxCount : number,
	totalOverride : number | null = null
) : {
	total : number
	visibleCount : number
	overflowCount : number
} {
	const safeActual = typeof actualCount == 'number' && isFinite(actualCount) && actualCount > 0 ? Math.floor(actualCount) : 0
	const safeMax = resolveAvatarGroupMaxCount(maxCount)
	const safeTotal = resolveAvatarGroupTotal(totalOverride)
	const effectiveTotal = safeTotal != null ? Math.max(safeActual, safeTotal) : safeActual
	const visibleCount = safeMax > 0 ? Math.min(safeActual, safeMax) : safeActual
	const overflowCount = Math.max(0, effectiveTotal - visibleCount)
	return {
		total: effectiveTotal,
		visibleCount,
		overflowCount
	}
}

/** 格式化尾部溢出计数文本（默认 +N，超过 moreMax 时显示 +{moreMax}） */
export function formatAvatarGroupMoreText(
	overflowCount : number,
	customMoreText : string = '',
	moreMax : number = 99
) : string {
	if (overflowCount <= 0) {
		return ''
	}
	const trimmed = typeof customMoreText == 'string' ? customMoreText.trim() : ''
	if (trimmed != '') {
		return trimmed
	}
	const safeMax = typeof moreMax == 'number' && isFinite(moreMax) && moreMax > 0 ? Math.floor(moreMax) : 0
	if (safeMax > 0 && overflowCount > safeMax) {
		return `+${safeMax}`
	}
	return `+${overflowCount}`
}

/** 计算组内单个头像或尾部 +N 计数块的层叠 z-index */
export function computeAvatarGroupZIndex(options : {
	index : number
	visibleCount : number
	cascade : AvatarGroupCascade
	hasMore : boolean
	isMoreNode? : boolean
}) : number {
	const count = Math.max(0, options.visibleCount)
	if (options.cascade == 'left-up') {
		if (options.isMoreNode === true) {
			return 1
		}
		return Math.max(1, count - options.index + (options.hasMore ? 1 : 0))
	}
	if (options.isMoreNode === true) {
		return count + 1
	}
	return Math.max(1, options.index + 1)
}
