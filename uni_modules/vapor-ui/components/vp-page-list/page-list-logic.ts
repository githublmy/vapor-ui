/**
 * vp-page-list 分页列表纯逻辑模块（零框架依赖）
 *
 * 抽离列表项 key / 复用池 type 解析、阈值安全归一化、回到顶部迟滞区间、
 * 分页响应归一化与 hasMore 推导、Web 端下拉指数阻尼曲线计算，供组件与回归测试共用。
 */

import type { PageListItemKey, PageListItemType, PageListResult } from './types'

/** Web 端指数阻尼初始跟手斜率：起步轻快跟手，随距离无穷阶平滑增强阻力 */
export const WEB_PULL_SLOPE : number = 0.85
/** 紧极限（maxDrag 接近 threshold）时的有限到达归一化系数 */
export const WEB_PULL_TIGHT_REACH : number = 1 - Math.exp(-2.2)

/** 提取列表项唯一 key（供 list-item :key 使用；取不到时回退下标） */
export function resolvePageListItemKey(
	item : any,
	index : number,
	keyProp : PageListItemKey
) : string | number {
	if (typeof keyProp == 'function') {
		const val = keyProp(item, index)
		if ((typeof val == 'string' && val != '') || (typeof val == 'number' && Number.isFinite(val))) {
			return val
		}
		return index
	}
	if (typeof keyProp == 'string' && keyProp != '' && item != null && typeof item == 'object') {
		const val = (item as any)[keyProp]
		if ((typeof val == 'string' && val != '') || (typeof val == 'number' && Number.isFinite(val))) {
			return val as string | number
		}
	}
	return index
}

/** 提取列表项复用池 type（避开内部保留的 9001~9005 池编号，非法回退 0） */
export function resolvePageListItemType(
	item : any,
	index : number,
	typeProp : PageListItemType
) : number {
	if (typeProp == null || typeProp === '') {
		return 0
	}
	let raw : any = null
	if (typeof typeProp == 'function') {
		raw = typeProp(item, index)
	} else if (typeof typeProp == 'string' && item != null && typeof item == 'object') {
		raw = (item as any)[typeProp]
	}
	if (typeof raw == 'number' && Number.isFinite(raw)) {
		const normalized = Math.floor(raw)
		if (normalized >= 9001 && normalized <= 9005) {
			return normalized + 1000
		}
		return normalized
	}
	return 0
}

/** 合法每页条数：兜底防止 pageSize <= 0 或 NaN 导致无限翻页 */
export function resolveSafePageSize(raw : number) : number {
	return Number.isFinite(raw) && raw > 0 ? raw : 20
}

/** 合法下拉刷新阈值：默认 50px */
export function resolveSafeRefresherThreshold(raw : number) : number {
	return Number.isFinite(raw) && raw > 0 ? raw : 50
}

/** 合法最大下拉拖拽距离：未传默认取阈值 × 1.5，且不小于阈值 */
export function resolveSafeRefresherMaxDragDistance(raw : number, threshold : number) : number {
	const minDistance = resolveSafeRefresherThreshold(threshold)
	if (Number.isFinite(raw) && raw > 0) {
		return Math.max(minDistance, raw)
	}
	return Math.round(minDistance * 1.5)
}

/** 合法空态兜底高度：默认 320px */
export function resolveSafeEmptyHeight(raw : number) : number {
	return Number.isFinite(raw) && raw > 0 ? raw : 320
}

/** 计算回到顶部显示与隐藏迟滞阈值：保证 hide 严格小于 show，防止边界闪烁 */
export function resolveBackTopThresholds(
	rawShow : number,
	rawHide : number
) : { showDistance : number; hideDistance : number } {
	const showDistance =
		typeof rawShow == 'number' && Number.isFinite(rawShow) && rawShow > 0 ? rawShow : 0
	if (showDistance <= 0) {
		return { showDistance: 0, hideDistance: 0 }
	}
	const hideRaw =
		typeof rawHide == 'number' && Number.isFinite(rawHide) ? rawHide : showDistance
	const hideDistance =
		hideRaw >= showDistance ? Math.floor(showDistance * 0.75) : Math.max(0, hideRaw)
	return { showDistance, hideDistance }
}

/** 归一化请求返回值：数组或 { list, total?, hasMore? } */
export function normalizePageListResult(res : any) : PageListResult {
	if (Array.isArray(res)) {
		return { list: res as any[], total: -1, hasMore: null } as PageListResult
	}
	const obj = res as any
	const rows : any[] = obj != null && Array.isArray(obj.list) ? (obj.list as any[]) : []
	const totalValue : number =
		obj != null && typeof obj.total == 'number' && Number.isFinite(obj.total) && obj.total >= 0
			? (obj.total as number)
			: -1
	const hasMoreValue : boolean | null =
		obj != null && typeof obj.hasMore == 'boolean' ? (obj.hasMore as boolean) : null
	return { list: rows, total: totalValue, hasMore: hasMoreValue } as PageListResult
}

/** 推导本次分页响应后是否还有更多数据 */
export function resolvePageListHasMore(options : {
	listOnly : boolean
	page : number
	nextListLength : number
	result : PageListResult
	pageSize : number
}) : boolean {
	const { listOnly, page, nextListLength, result, pageSize } = options
	if (listOnly || (page == 1 && nextListLength == 0)) {
		return false
	}
	if (result.hasMore != null) {
		return result.hasMore as boolean
	}
	if (result.list.length == 0) {
		return false
	}
	if (result.total >= 0) {
		return nextListLength < result.total
	}
	return result.list.length >= resolveSafePageSize(pageSize)
}

/** 判定本次分页成功后是否应推进当前页码 pageNo */
export function shouldAdvancePageNo(page : number, returnedCount : number, hasMore : boolean) : boolean {
	return page == 1 || returnedCount > 0 || hasMore
}

/** Web 端指数阻尼下拉距离计算：单调递增且渐近上限 maxDrag */
export function calcWebPullDampedDistance(
	rawDy : number,
	threshold : number,
	maxDrag : number
) : number {
	if (!Number.isFinite(rawDy) || rawDy <= 0 || !Number.isFinite(maxDrag) || maxDrag <= 0) {
		return 0
	}
	if (maxDrag > threshold + 4) {
		return maxDrag * (1 - Math.exp(-(WEB_PULL_SLOPE * rawDy) / maxDrag))
	}
	const v = (maxDrag * (1 - Math.exp(-(WEB_PULL_SLOPE * rawDy) / maxDrag))) / WEB_PULL_TIGHT_REACH
	return v > maxDrag ? maxDrag : v
}
