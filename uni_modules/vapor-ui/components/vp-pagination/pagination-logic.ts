/**
 * vp-pagination 分页器纯逻辑模块
 *
 * 负责总页数推导、页码钳制、可见页码窗口（含两端省略号）计算。
 */

import { clampInt, resolveEnum } from '../../utils/style'
import type { PaginationItem, PaginationMode, PaginationSize } from './types'

const VALID_SIZES : readonly PaginationSize[] = ['small', 'medium', 'large']
const VALID_MODES : readonly PaginationMode[] = ['multi', 'simple']

/** 归一化尺寸档位 */
export function resolvePaginationSize(raw : any) : PaginationSize {
	return resolveEnum(raw, VALID_SIZES, 'medium')
}

/** 归一化形态 */
export function resolvePaginationMode(raw : any) : PaginationMode {
	return resolveEnum(raw, VALID_MODES, 'multi')
}

/**
 * 计算总页数：`pageCount > 0` 时优先使用；否则按 `total / pageSize` 向上取整。
 * 结果至少为 1，避免出现「第 1 / 0 页」。
 */
export function resolvePageCount(total : any, pageSize : any, pageCount : any) : number {
	const direct = clampInt(pageCount, 0, 1000000, 0, 'floor')
	if (direct > 0) {
		return direct
	}
	const size = typeof pageSize == 'number' && isFinite(pageSize) && pageSize >= 1
		? clampInt(pageSize, 1, 1000000, 10, 'floor')
		: 10
	const count = clampInt(total, 0, 100000000, 0, 'floor')
	return Math.max(1, Math.ceil(count / size))
}

/** 将页码钳制到 [1, pageCount]，非法值回退为 1 */
export function clampPage(page : any, pageCount : number) : number {
	return clampInt(page, 1, Math.max(1, pageCount), 1, 'floor')
}

/** 归一化最大可见按钮数：最小 5，偶数向上补成奇数以保证当前页居中对称 */
export function resolveMaxButtons(raw : any) : number {
	const n = clampInt(raw, 5, 15, 5, 'floor')
	return n % 2 == 0 ? n + 1 : n
}

function pushPage(items : PaginationItem[], page : number) : void {
	items.push({ type: 'page', page, key: `p-${page}` })
}

function pushEllipsis(items : PaginationItem[], tag : string) : void {
	items.push({ type: 'ellipsis', page: 0, key: `e-${tag}` })
}

/**
 * 生成可见页码条目。总页数不超过 maxButtons 时全部展示；
 * 否则始终保留首尾页，并在两端按需折叠为省略号，条目总数恒等于 maxButtons，避免翻页时宽度抖动。
 */
export function buildPaginationItems(current : number, pageCount : number, maxButtons : number) : PaginationItem[] {
	const items : PaginationItem[] = []
	const total = Math.max(1, pageCount)
	const max = resolveMaxButtons(maxButtons)
	const cur = clampPage(current, total)

	if (total <= max) {
		for (let p = 1; p <= total; p++) {
			pushPage(items, p)
		}
		return items
	}

	// 靠近首页：1 … max-2 页连续 + 省略号 + 末页
	if (cur <= max - 3) {
		for (let p = 1; p <= max - 2; p++) {
			pushPage(items, p)
		}
		pushEllipsis(items, 'end')
		pushPage(items, total)
		return items
	}

	// 靠近末页：首页 + 省略号 + 末尾 max-2 页连续
	if (cur >= total - (max - 4)) {
		pushPage(items, 1)
		pushEllipsis(items, 'start')
		for (let p = total - (max - 3); p <= total; p++) {
			pushPage(items, p)
		}
		return items
	}

	// 中间：首页 + 省略号 + 当前页两侧各 half 页 + 省略号 + 末页
	const half = Math.floor((max - 4) / 2)
	pushPage(items, 1)
	pushEllipsis(items, 'start')
	for (let p = cur - half; p <= cur + half; p++) {
		pushPage(items, p)
	}
	pushEllipsis(items, 'end')
	pushPage(items, total)
	return items
}
