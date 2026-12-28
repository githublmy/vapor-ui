/**
 * vp-sidebar 侧边导航纯逻辑
 *
 * 抽离：
 *   1. 子项有效值解析与激活项索引精确匹配（区分数字 0 与字符串 '0'，未传 name 回退索引）；
 *   2. 反弧邻接位置计算（前一项、后一项与尾部占位圆角标记）；
 *   3. 定高滚动模式下居中目标 scrollTop 计算；
 *   4. 尺寸与指示条样式归一化。
 */

import { normalizeLength, roundPx } from '../../utils/style'
import type { SidebarItemRecord, SidebarValue } from './types'

export const DEFAULT_SIDEBAR_WIDTH = '88px'
export const DEFAULT_SIDEBAR_LINE_WIDTH = '3px'
export const DEFAULT_SIDEBAR_LINE_HEIGHT = '16px'
export const ESTIMATED_SIDEBAR_ITEM_HEIGHT = 44

/** 归一化侧栏宽度，未传或非法回退 88px */
export function resolveSidebarWidth(raw : number | string | null | undefined) : string {
	const val = normalizeLength(raw, { allowZero: false, allowPercent: true })
	return val != '' ? val : DEFAULT_SIDEBAR_WIDTH
}

/** 归一化定高滚动高度，空值表示流式自然撑开 */
export function resolveSidebarHeight(raw : number | string | null | undefined) : string {
	return normalizeLength(raw, { allowZero: false, allowPercent: true })
}

/** 归一化左侧指示条宽高 */
export function resolveSidebarLineSize(
	raw : number | string | null | undefined,
	fallback : string
) : string {
	const val = normalizeLength(raw, { allowZero: false, allowPercent: false })
	return val != '' ? val : fallback
}

/** 获取指定项的最终标识值（显式 name 优先，否则回退顺序索引） */
export function resolveSidebarItemValue(record : SidebarItemRecord, index : number) : SidebarValue {
	if (record.name != null && record.name !== '') {
		return record.name
	}
	return index
}

/**
 * 严格比较两个 SidebarValue 是否相等（区分 0 与 '0'）
 */
export function isSidebarValueEqual(a : SidebarValue | null | undefined, b : SidebarValue | null | undefined) : boolean {
	if (a == null || b == null) {
		return false
	}
	return typeof a == typeof b && a === b
}

/** 按 items 模式透传的 order 稳定重排注册记录（插槽模式无 order 时保持原登记顺序） */
export function sortSidebarRecords(records : SidebarItemRecord[]) : SidebarItemRecord[] {
	let hasOrder = false
	for (let i = 0; i < records.length; i++) {
		if (typeof records[i].order == 'number' && records[i].order! >= 0) {
			hasOrder = true
			break
		}
	}
	if (!hasOrder) {
		return records
	}
	return records
		.map((record, originalIndex) => ({ record, originalIndex }))
		.sort((a, b) => {
			const oa = typeof a.record.order == 'number' && a.record.order >= 0 ? a.record.order : Number.MAX_SAFE_INTEGER
			const ob = typeof b.record.order == 'number' && b.record.order >= 0 ? b.record.order : Number.MAX_SAFE_INTEGER
			if (oa != ob) {
				return oa - ob
			}
			return a.originalIndex - b.originalIndex
		})
		.map((entry) => entry.record)
}

/**
 * 在已注册项列表中查找当前激活项索引：
 *   1. 先按严格类型与值匹配（区分 0 与 '0'）；
 *   2. 找不到时，若 current 为非负整数且在合法索引范围内，按索引回退匹配；
 *   3. 仍未匹配则返回 -1。
 */
export function resolveSidebarActiveIndex(
	records : SidebarItemRecord[],
	current : SidebarValue | null | undefined
) : number {
	if (records.length == 0 || current == null) {
		return -1
	}
	for (let i = 0; i < records.length; i++) {
		const val = resolveSidebarItemValue(records[i], i)
		if (isSidebarValueEqual(val, current)) {
			return i
		}
	}
	if (typeof current == 'number' && isFinite(current) && Math.floor(current) == current) {
		if (current >= 0 && current < records.length) {
			return current
		}
	}
	return -1
}

export type SidebarNeighborRole = 'active' | 'prev' | 'next' | 'normal'

/**
 * 判断某一项相对于当前激活项的视觉邻接角色（供无伪元素反弧过渡使用）
 */
export function resolveSidebarNeighborRole(index : number, activeIndex : number) : SidebarNeighborRole {
	if (index < 0 || activeIndex < 0) {
		return 'normal'
	}
	if (index == activeIndex) {
		return 'active'
	}
	if (index == activeIndex - 1) {
		return 'prev'
	}
	if (index == activeIndex + 1) {
		return 'next'
	}
	return 'normal'
}

/**
 * 判断底部留白占位区是否需要顶右圆角（当最后一项为激活态时衔接反弧）
 */
export function shouldRoundSidebarTail(activeIndex : number, totalCount : number, roundedCorner : boolean) : boolean {
	return roundedCorner && totalCount > 0 && activeIndex == totalCount - 1
}

/**
 * 计算将激活项居中展示所需的滚动位置 scrollTop（非负且不超过最大滚动距离）
 */
export function computeSidebarCenterScrollTop(
	activeIndex : number,
	totalCount : number,
	containerHeightPx : number,
	itemHeightPx : number = ESTIMATED_SIDEBAR_ITEM_HEIGHT
) : number {
	if (activeIndex < 0 || totalCount <= 0 || !isFinite(containerHeightPx) || containerHeightPx <= 0) {
		return 0
	}
	const safeItemH = isFinite(itemHeightPx) && itemHeightPx > 0 ? itemHeightPx : ESTIMATED_SIDEBAR_ITEM_HEIGHT
	const totalHeight = totalCount * safeItemH
	const maxScroll = Math.max(0, totalHeight - containerHeightPx)
	if (maxScroll == 0) {
		return 0
	}
	const itemCenter = activeIndex * safeItemH + safeItemH / 2
	const target = itemCenter - containerHeightPx / 2
	if (target <= 0) {
		return 0
	}
	if (target >= maxScroll) {
		return roundPx(maxScroll)
	}
	return roundPx(target)
}
