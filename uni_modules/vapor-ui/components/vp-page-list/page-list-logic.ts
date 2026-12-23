/**
 * vp-page-list 分页列表纯函数逻辑层
 *
 * 与组件视图与平台 DOM 解耦，便于独立单元测试：
 *   - 配置参数安全归一化（pageSize / refresherThreshold / maxDragDistance / emptyHeight / 回到顶部双阈值）；
 *   - 列表项复用键（itemKey）与缓存池类型（itemType）提取（自动避开 9001~9005 内部保留编号）；
 *   - 分页请求结果归一化、hasMore 判定、稳定态恢复与 setList 状态转移计算；
 *   - 回到顶部按钮的迟滞显示/隐藏与反向滚动打断状态机；
 *   - Web 端指数阻尼下拉距离与 GPU transform 坐标计算。
 */

import type {
	PageListItemKey,
	PageListItemType,
	PageListResult,
	PageListSetListOptions,
	PageListStatus
} from './types'

export const DEFAULT_PAGE_SIZE = 20
export const DEFAULT_REFRESHER_THRESHOLD = 50
export const DEFAULT_EMPTY_HEIGHT = 320
export const RESERVED_ITEM_TYPE_MIN = 9001
export const RESERVED_ITEM_TYPE_MAX = 9005

/** Web 端指数阻尼初始跟手斜率：起步轻快跟手，随距离无穷阶平滑增强阻力 */
export const WEB_PULL_SLOPE = 0.85
/** 紧极限（maxDrag 接近 threshold）时的有限到达归一化系数 */
export const WEB_PULL_TIGHT_REACH = 1 - Math.exp(-2.2)
export const WEB_TRANSITION_TIMING = '0.28s cubic-bezier(0.22, 1, 0.36, 1)'
export const WEB_COLLAPSE_DURATION = 300

/** 归一化正有限数值，非正数或 NaN/Infinity 时回退默认值 */
export function normalizePositiveNumber(raw : number | null | undefined, fallback : number) : number {
	return typeof raw == 'number' && Number.isFinite(raw) && raw > 0 ? raw : fallback
}

/** 合法最大下拉拖拽距离：默认刷新阈值的 1.5 倍（默认 75px），且不小于刷新阈值 */
export function resolveMaxDragDistance(raw : number | null | undefined, threshold : number) : number {
	const minDistance = normalizePositiveNumber(threshold, DEFAULT_REFRESHER_THRESHOLD)
	if (typeof raw == 'number' && Number.isFinite(raw) && raw > 0) {
		return Math.max(minDistance, raw)
	}
	return Math.round(minDistance * 1.5)
}

/** 实际生效的回到顶部显示阈值（兜底 NaN / Infinity / 非正数） */
export function resolveBackTopShowDistance(raw : number | null | undefined) : number {
	return typeof raw == 'number' && Number.isFinite(raw) && raw > 0 ? raw : 0
}

/** 实际生效的回到顶部隐藏阈值：保证严格小于显示阈值，避免在临界区间反复闪烁 */
export function resolveBackTopHideDistance(showDist : number, rawHide : number | null | undefined) : number {
	if (showDist <= 0) {
		return 0
	}
	const hideDist = typeof rawHide == 'number' && Number.isFinite(rawHide) ? rawHide : showDist
	if (hideDist >= showDist) {
		return Math.floor(showDist * 0.75)
	}
	return Math.max(0, hideDist)
}

/** 提取列表项唯一 key（供 list-item :key 使用；取不到合法值时回退下标） */
export function resolvePageListItemKey(item : any, index : number, keyProp : PageListItemKey) : string | number {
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

/** 提取列表项复用池 type（多结构卡片拆分缓存池，自动避开组件内部 9001~9005 保留编号，非法时回退 0） */
export function resolvePageListItemType(item : any, index : number, typeProp : PageListItemType) : number {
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
		if (normalized >= RESERVED_ITEM_TYPE_MIN && normalized <= RESERVED_ITEM_TYPE_MAX) {
			return normalized + 1000
		}
		return normalized
	}
	return 0
}

/** 归一化请求返回值：数组或 { list, total?, hasMore? } */
export function normalizePageListResult(res : any) : PageListResult {
	if (Array.isArray(res)) {
		return { list: res as any[], total: -1, hasMore: null } as PageListResult
	}
	const obj = res as any
	const rows : any[] = obj != null && Array.isArray(obj.list) ? obj.list as any[] : []
	const totalValue : number = obj != null && typeof obj.total == 'number' && Number.isFinite(obj.total) && obj.total >= 0
		? obj.total as number
		: -1
	const hasMoreValue : boolean | null = obj != null && typeof obj.hasMore == 'boolean' ? obj.hasMore as boolean : null
	return { list: rows, total: totalValue, hasMore: hasMoreValue } as PageListResult
}

/** 判定当前分页加载结果是否还有下一页 */
export function resolvePageListHasMore(
	listOnly : boolean,
	page : number,
	nextListLength : number,
	result : PageListResult,
	pageSize : number
) : boolean {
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
	return result.list.length >= pageSize
}

/** 从最近稳定态还原底部状态（用于打断 loading 或刷新失败后恢复，避免永久停留在 loading） */
export function resolveRestoredSettledStatus(lastSettledStatus : PageListStatus) : PageListStatus {
	return lastSettledStatus === 'noMore' || lastSettledStatus === 'error' ? lastSettledStatus : 'more'
}

export type SetListTransitionResult = {
	shouldAbort : boolean
	safeList : any[]
	nextTotal : number | null
	nextPageNo : number | null
	nextStatus : PageListStatus
	nextLastSettledStatus : PageListStatus
	clearedToEmpty : boolean
}

/** 计算 setList() 调用后的状态转移（纯函数，无副作用） */
export function computeSetListTransition(
	currentStatus : PageListStatus,
	lastSettledStatus : PageListStatus,
	nextList : any[],
	options? : PageListSetListOptions
) : SetListTransitionResult {
	const shouldAbort = options == null || options.abortPending !== false
	const safeList = Array.isArray(nextList) ? nextList.slice() : []
	const hasExplicitTotal = options != null && typeof options.total == 'number' && Number.isFinite(options.total) && options.total >= 0
	const hasExplicitPageNo = options != null && typeof options.pageNo == 'number' && Number.isFinite(options.pageNo) && options.pageNo >= 0
	const nextTotal : number | null = hasExplicitTotal ? (options!.total as number) : null
	let nextPageNo : number | null = hasExplicitPageNo ? Math.floor(options!.pageNo as number) : null
	let nextStatus : PageListStatus = currentStatus
	let nextLastSettledStatus : PageListStatus = lastSettledStatus

	if (safeList.length == 0) {
		if (options == null || typeof options.pageNo != 'number') {
			nextPageNo = 0
		}
		if (options != null && options.status != null) {
			nextStatus = options.status
			if (options.status !== 'loading') {
				nextLastSettledStatus = options.status
			}
		} else if (currentStatus === 'error' || currentStatus === 'more' || (shouldAbort && currentStatus === 'loading')) {
			nextStatus = 'noMore'
			nextLastSettledStatus = 'noMore'
		}
		return {
			shouldAbort,
			safeList,
			nextTotal,
			nextPageNo,
			nextStatus,
			nextLastSettledStatus,
			clearedToEmpty: true
		}
	}

	if (options != null && options.status != null) {
		nextStatus = options.status
		if (options.status !== 'loading') {
			nextLastSettledStatus = options.status
		}
	} else if (currentStatus === 'idle') {
		nextStatus = 'noMore'
		nextLastSettledStatus = 'noMore'
	} else if (shouldAbort && currentStatus === 'loading') {
		nextStatus = resolveRestoredSettledStatus(lastSettledStatus)
	}

	return {
		shouldAbort,
		safeList,
		nextTotal,
		nextPageNo,
		nextStatus,
		nextLastSettledStatus,
		clearedToEmpty: false
	}
}

export type BackTopScrollState = {
	locked : boolean
	lastTop : number
	visible : boolean
}

export type BackTopScrollEvaluation = {
	unlock : boolean
	visible : boolean
	lastTop : number
}

/** 根据滚动位置评估回到顶部按钮显隐与锁定态（支持迟滞阈值与用户反向滚动打断回顶动画） */
export function evaluateBackTopOnScroll(
	state : BackTopScrollState,
	top : number,
	showDistance : number,
	hideDistance : number
) : BackTopScrollEvaluation {
	if (state.locked) {
		if (top <= hideDistance) {
			return { unlock: true, visible: state.visible, lastTop: 0 }
		}
		if (state.lastTop > 0 && top > state.lastTop + 20) {
			return { unlock: true, visible: top > showDistance ? true : state.visible, lastTop: 0 }
		}
		return { unlock: false, visible: state.visible, lastTop: top }
	}
	if (state.visible) {
		return { unlock: false, visible: top <= hideDistance ? false : true, lastTop: state.lastTop }
	}
	return { unlock: false, visible: top > showDistance ? true : false, lastTop: state.lastTop }
}

export type BackTopScrollEndEvaluation = {
	ignore : boolean
	unlock : boolean
	visible : boolean
}

/** 滚动停止时评估回到顶部按钮状态与解锁行为 */
export function evaluateBackTopOnScrollEnd(
	state : BackTopScrollState,
	top : number,
	hasTop : boolean,
	scrollResetPending : boolean,
	showDistance : number,
	hideDistance : number
) : BackTopScrollEndEvaluation {
	if (state.locked) {
		if (scrollResetPending) {
			return { ignore: true, unlock: false, visible: state.visible }
		}
		return { ignore: false, unlock: true, visible: top > showDistance ? true : state.visible }
	}
	if (!hasTop) {
		return { ignore: true, unlock: false, visible: state.visible }
	}
	if (state.visible) {
		return { ignore: false, unlock: false, visible: top <= hideDistance ? false : true }
	}
	return { ignore: false, unlock: false, visible: top > showDistance ? true : false }
}

/**
 * 计算 Web 端指数阻尼后的下拉视觉高度：
 * - 常规区间（maxDrag > threshold + 4）：采用无穷阶光滑指数曲线 maxDrag * (1 - exp(-0.85 * dy / maxDrag))，
 *   初段轻快跟手，随距离无级变重，无折点、无硬撞墙、回推无空行程；
 * - 紧极限区间（maxDrag 接近或等于 threshold）：按有限到达系数平滑封顶至 maxDrag，确保始终可触发刷新。
 */
export function calcWebDampedDistance(rawDy : number, threshold : number, maxDrag : number) : number {
	if (rawDy <= 0) {
		return 0
	}
	if (maxDrag > threshold + 4) {
		return maxDrag * (1 - Math.exp(-(WEB_PULL_SLOPE * rawDy) / maxDrag))
	}
	const v = (maxDrag * (1 - Math.exp(-(WEB_PULL_SLOPE * rawDy) / maxDrag))) / WEB_PULL_TIGHT_REACH
	return v > maxDrag ? maxDrag : v
}

export type WebPullTransforms = {
	safeY : number
	wrapY : number
	innerY : number
}

/** 根据下拉视觉高度计算列表容器、刷新区外层及居中内层的 translate3d 纵坐标（保留两位小数） */
export function calcWebPullTransforms(y : number, threshold : number, maxDrag : number) : WebPullTransforms {
	const safeY = y > 0 ? Math.round(y * 100) / 100 : 0
	const wrapY = Math.round((safeY - maxDrag) * 100) / 100
	const over = safeY - threshold
	const innerY = over > 0 ? Math.round((-over * 0.5) * 100) / 100 : 0
	return { safeY, wrapY, innerY }
}
