/**
 * vp-waterfall 瀑布流纯逻辑引擎（零框架依赖）
 *
 * 抽离列数/列宽响应式计算、间距与内边距归一化、唯一键提取去重、
 * 媒体比例高度与总高度估算、最短列贪心分配、增量差异识别及骨架分布算法，
 * 供 vp-waterfall.uvue 与回归测试 tools/verify-waterfall.mjs 共用。
 */

import { clampInt, parseLengthToPx, resolveEnum, roundPx } from '../../utils/style'
import type {
	WaterfallEntry,
	WaterfallEstimateOptions,
	WaterfallEstimateResult,
	WaterfallImageMode,
	WaterfallItemKey,
	WaterfallListDiff,
	WaterfallLoadStatus,
	WaterfallMode,
	WaterfallPadding,
	WaterfallPaddingInput,
	WaterfallSkeletonItem
} from './types'

export const DEFAULT_WATERFALL_COLUMNS = 2
export const MIN_WATERFALL_COLUMNS = 1
export const MAX_WATERFALL_COLUMNS = 6
export const DEFAULT_WATERFALL_GAP = 10
export const DEFAULT_WATERFALL_ADD_TIME = 30
export const MAX_WATERFALL_ADD_TIME = 500
export const DEFAULT_WATERFALL_SKELETON_COUNT = 6
export const MAX_WATERFALL_SKELETON_COUNT = 20
/** 容器宽度尚未测量完成时用于高度比例相对排序的虚拟列宽（px） */
export const DEFAULT_VIRTUAL_COLUMN_WIDTH = 170

const VALID_MODES : readonly WaterfallMode[] = ['auto', 'measure', 'order']
const VALID_IMAGE_MODES : readonly WaterfallImageMode[] = ['', 'aspectFill', 'widthFix', 'aspectFit', 'scaleToFill']
const VALID_LOAD_STATUSES : readonly WaterfallLoadStatus[] = ['', 'loadmore', 'loading', 'nomore', 'error']

/** 骨架占位卡片的节奏高度表（px），营造自然的交错视觉层次 */
const SKELETON_MEDIA_HEIGHTS : readonly number[] = [156, 118, 184, 132, 168, 124, 146, 176]

/** 归一化排布模式 */
export function resolveWaterfallMode(raw : any) : WaterfallMode {
	return resolveEnum(raw, VALID_MODES, 'auto')
}

/** 归一化默认卡片图片裁剪模式 */
export function resolveWaterfallImageMode(raw : any) : WaterfallImageMode {
	return resolveEnum(raw, VALID_IMAGE_MODES, '')
}

/** 归一化底部加载状态条状态 */
export function resolveWaterfallLoadStatus(raw : any) : WaterfallLoadStatus {
	return resolveEnum(raw, VALID_LOAD_STATUSES, '')
}

/** 归一化基础列数（1 ~ 6，默认 2） */
export function resolveWaterfallColumns(raw : number | null | undefined) : number {
	return clampInt(raw, MIN_WATERFALL_COLUMNS, MAX_WATERFALL_COLUMNS, DEFAULT_WATERFALL_COLUMNS, 'floor')
}

/** 归一化响应式最大列数（1 ~ 6，默认 6） */
export function resolveWaterfallMaxColumns(raw : number | null | undefined) : number {
	return clampInt(raw, MIN_WATERFALL_COLUMNS, MAX_WATERFALL_COLUMNS, MAX_WATERFALL_COLUMNS, 'floor')
}

/** 归一化实测模式插入节流间隔（0 ~ 500ms，默认 30） */
export function resolveWaterfallAddTime(raw : number | null | undefined) : number {
	return clampInt(raw, 0, MAX_WATERFALL_ADD_TIME, DEFAULT_WATERFALL_ADD_TIME, 'round')
}

/** 归一化骨架屏卡片数量（1 ~ 20，默认 6） */
export function resolveWaterfallSkeletonCount(raw : number | null | undefined) : number {
	return clampInt(raw, 1, MAX_WATERFALL_SKELETON_COUNT, DEFAULT_WATERFALL_SKELETON_COUNT, 'floor')
}

/** 解析非负间距（支持数字 px / '12px' / '20rpx'；未传回退 fallback，明确传 0 返回 0） */
export function resolveWaterfallGapPx(
	raw : number | string | null | undefined,
	screenWidth : number = 375,
	fallback : number = DEFAULT_WATERFALL_GAP
) : number {
	if (raw == null || raw === '') {
		return fallback
	}
	const px = parseLengthToPx(raw, screenWidth, false, true)
	return px != null && px >= 0 ? px : fallback
}

/** 解析最小列宽（px，<= 0 或非法返回 0 表示不启用响应式列数） */
export function resolveWaterfallMinColumnWidthPx(
	raw : number | string | null | undefined,
	screenWidth : number = 375
) : number {
	const px = parseLengthToPx(raw, screenWidth, false, true)
	return px != null && px > 0 ? px : 0
}

/** 解析容器外边距：支持单值（四边统一）或 [上下, 左右] 二元组 */
export function resolveWaterfallPadding(
	raw : WaterfallPaddingInput | null | undefined,
	screenWidth : number = 375
) : WaterfallPadding {
	if (raw == null || raw === '') {
		return { top: 0, right: 0, bottom: 0, left: 0 }
	}
	if (Array.isArray(raw)) {
		const vPx = parseLengthToPx(raw[0], screenWidth, false, true)
		const hPx = raw.length > 1 ? parseLengthToPx(raw[1], screenWidth, false, true) : vPx
		const top = vPx != null && vPx > 0 ? vPx : 0
		const left = hPx != null && hPx > 0 ? hPx : 0
		return { top, right: left, bottom: top, left }
	}
	const allPx = parseLengthToPx(raw, screenWidth, false, true)
	const val = allPx != null && allPx > 0 ? allPx : 0
	return { top: val, right: val, bottom: val, left: val }
}

/** 计算有效列数：启用 minColumnWidth 且可用宽度已知时按容器宽自适应，否则使用固定 columns */
export function computeWaterfallColumnCount(
	columns : number,
	minColumnWidthPx : number,
	maxColumns : number,
	availableWidth : number,
	columnGapPx : number
) : number {
	const safeMax = resolveWaterfallMaxColumns(maxColumns)
	if (minColumnWidthPx > 0) {
		if (typeof availableWidth == 'number' && isFinite(availableWidth) && availableWidth > 0) {
			const safeGap = columnGapPx > 0 ? columnGapPx : 0
			const rawCols = Math.floor((availableWidth + safeGap) / (minColumnWidthPx + safeGap))
			return clampInt(rawCols, MIN_WATERFALL_COLUMNS, safeMax, MIN_WATERFALL_COLUMNS, 'floor')
		}
		return clampInt(columns, MIN_WATERFALL_COLUMNS, safeMax, DEFAULT_WATERFALL_COLUMNS, 'floor')
	}
	return resolveWaterfallColumns(columns)
}

/** 计算单列渲染宽度（px） */
export function computeWaterfallColumnWidth(
	availableWidth : number,
	columnCount : number,
	columnGapPx : number
) : number {
	if (typeof availableWidth != 'number' || !isFinite(availableWidth) || availableWidth <= 0) {
		return 0
	}
	const cols = resolveWaterfallColumns(columnCount)
	const safeGap = columnGapPx > 0 ? columnGapPx : 0
	const width = (availableWidth - safeGap * (cols - 1)) / cols
	return width > 0 ? roundPx(width) : 0
}

/** 按路径读取对象字段（支持 'id' 与 'meta.id' 点路径） */
export function readWaterfallField(obj : any, path : string) : any {
	if (obj == null || typeof obj != 'object' || typeof path != 'string') {
		return undefined
	}
	const trimmed = path.trim()
	if (trimmed == '') {
		return undefined
	}
	if (trimmed.indexOf('.') < 0) {
		return obj[trimmed]
	}
	const parts = trimmed.split('.')
	let current : any = obj
	for (let i = 0; i < parts.length; i++) {
		if (current == null || typeof current != 'object') {
			return undefined
		}
		current = current[parts[i]]
	}
	return current
}

/** 读取正有限数值（兼容数值与纯数字字符串） */
function readPositiveNumber(obj : any, key : string) : number {
	const raw = readWaterfallField(obj, key)
	if (typeof raw == 'number') {
		return isFinite(raw) && raw > 0 ? raw : 0
	}
	if (typeof raw == 'string') {
		const text = raw.trim()
		if (text != '' && /^\d+(\.\d+)?$/.test(text)) {
			const parsed = parseFloat(text)
			return isFinite(parsed) && parsed > 0 ? parsed : 0
		}
	}
	return 0
}

/** 提取单条数据唯一键（取不到有效值时回退下标占位键） */
export function resolveWaterfallItemKey(
	item : any,
	index : number,
	itemKey : WaterfallItemKey
) : string {
	let raw : any = undefined
	if (typeof itemKey == 'function') {
		try {
			raw = itemKey(item, index)
		} catch {
			raw = undefined
		}
	} else if (typeof itemKey == 'string' && itemKey.trim() != '') {
		raw = readWaterfallField(item, itemKey)
	}
	if (typeof raw == 'string' && raw.trim() != '') {
		return raw
	}
	if (typeof raw == 'number' && isFinite(raw)) {
		return String(raw)
	}
	return `__wf_idx_${index}`
}

/** 批量生成去重后的唯一键数组，避免重复 key 导致视图复用错乱 */
export function buildWaterfallKeys(list : any[], itemKey : WaterfallItemKey) : string[] {
	if (!Array.isArray(list) || list.length == 0) {
		return []
	}
	const keys : string[] = []
	const seen = new Map<string, number>()
	for (let i = 0; i < list.length; i++) {
		const base = resolveWaterfallItemKey(list[i], i, itemKey)
		const count = seen.get(base) ?? 0
		seen.set(base, count + 1)
		keys.push(count == 0 ? base : `${base}__dup_${count}`)
	}
	return keys
}

/** 钳制媒体高度到 [minImageHeight, maxImageHeight] */
export function clampWaterfallImageHeight(
	height : number,
	minImageHeight : number,
	maxImageHeight : number
) : number {
	if (!isFinite(height) || height <= 0) {
		return 0
	}
	const safeMin = typeof minImageHeight == 'number' && isFinite(minImageHeight) && minImageHeight > 0 ? minImageHeight : 0
	const safeMax = typeof maxImageHeight == 'number' && isFinite(maxImageHeight) && maxImageHeight > 0
		? Math.max(safeMin, maxImageHeight)
		: 0
	let result = height
	if (safeMin > 0 && result < safeMin) {
		result = safeMin
	}
	if (safeMax > 0 && result > safeMax) {
		result = safeMax
	}
	return roundPx(result)
}

/**
 * 计算单项媒体显示高度（px），透传至默认插槽 `imageHeight` 并供默认内置卡片使用：
 *   1. 同时提供 widthKey 与 heightKey（原图尺寸）：按 columnWidth * (h / w) 等比换算；
 *   2. 提供 aspectRatioKey（宽 / 高）：按 columnWidth / ratio 换算；
 *   3. 仅提供 heightKey：视为显式媒体高度（px）；
 *   4. 无有效尺寸信息或比例场景尚无有效列宽时返回 0。
 */
export function computeWaterfallImageHeight(
	item : any,
	columnWidth : number,
	options : {
		widthKey : string
		heightKey : string
		aspectRatioKey : string
		minImageHeight : number
		maxImageHeight : number
	}
) : number {
	if (item == null || typeof item != 'object') {
		return 0
	}
	const rawW = readPositiveNumber(item, options.widthKey)
	const rawH = readPositiveNumber(item, options.heightKey)
	const rawRatio = readPositiveNumber(item, options.aspectRatioKey)
	const hasColWidth = typeof columnWidth == 'number' && isFinite(columnWidth) && columnWidth > 0

	if (rawW > 0 && rawH > 0) {
		if (!hasColWidth) {
			return 0
		}
		return clampWaterfallImageHeight((columnWidth * rawH) / rawW, options.minImageHeight, options.maxImageHeight)
	}
	if (rawRatio > 0) {
		if (!hasColWidth) {
			return 0
		}
		return clampWaterfallImageHeight(columnWidth / rawRatio, options.minImageHeight, options.maxImageHeight)
	}
	if (rawH > 0) {
		return clampWaterfallImageHeight(rawH, options.minImageHeight, options.maxImageHeight)
	}
	return 0
}

/**
 * 估算单张卡片排布高度（供 auto 模式最短列贪心计算使用）：
 *   - mode='measure' 始终返回 hasHint=false（走实测列高队列）；
 *   - 优先调用用户自定义 estimateHeight(item, index, effectiveColWidth)；
 *   - 其次按 width+height / aspectRatio / height 字段 + extraHeight 估算；
 *   - 列宽暂未测量时采用虚拟基准列宽保持相对比例顺序准确。
 */
export function estimateWaterfallItemHeight(
	item : any,
	index : number,
	columnWidth : number,
	options : WaterfallEstimateOptions
) : WaterfallEstimateResult {
	if (options.mode == 'measure') {
		return { height: 0, hasHint: false }
	}
	const effectiveColWidth =
		typeof columnWidth == 'number' && isFinite(columnWidth) && columnWidth > 0
			? columnWidth
			: DEFAULT_VIRTUAL_COLUMN_WIDTH

	if (typeof options.estimateHeight == 'function') {
		try {
			const custom = options.estimateHeight(item, index, effectiveColWidth)
			if (typeof custom == 'number' && isFinite(custom) && custom > 0) {
				return { height: roundPx(custom), hasHint: true }
			}
		} catch {}
	}

	const safeExtra =
		typeof options.extraHeight == 'number' && isFinite(options.extraHeight) && options.extraHeight > 0
			? options.extraHeight
			: 0

	const mediaHeight = computeWaterfallImageHeight(item, effectiveColWidth, options)
	if (mediaHeight > 0) {
		return { height: roundPx(mediaHeight + safeExtra), hasHint: true }
	}
	return { height: 0, hasHint: false }
}

/** 返回当前高度最小的列下标（相同高度时优先左侧列） */
export function findShortestColumnIndex(heights : number[]) : number {
	if (!Array.isArray(heights) || heights.length == 0) {
		return 0
	}
	let bestIdx = 0
	let bestVal = typeof heights[0] == 'number' && isFinite(heights[0]) ? heights[0] : 0
	for (let i = 1; i < heights.length; i++) {
		const h = typeof heights[i] == 'number' && isFinite(heights[i]) ? heights[i] : 0
		if (h < bestVal) {
			bestVal = h
			bestIdx = i
		}
	}
	return bestIdx
}

/**
 * 对比旧键列表与新键列表，判定最优增量更新策略：
 *   - empty：新列表为空，直接清空；
 *   - noop：键序列完全一致，仅原地同步 item 对象引用；
 *   - append：前缀完全一致且长度增长，仅增量追加尾部新项；
 *   - remove：新键序列是旧键序列的严格保序子序列，仅原地移除被删项不重排其余卡片；
 *   - reset：首次加载、重排、切换分类或全新数据源，执行全量重排。
 */
export function diffWaterfallList(prevKeys : string[], nextKeys : string[]) : WaterfallListDiff {
	if (nextKeys.length == 0) {
		return { kind: 'empty' }
	}
	if (prevKeys.length == 0) {
		return { kind: 'reset' }
	}
	if (nextKeys.length == prevKeys.length) {
		let identical = true
		for (let i = 0; i < prevKeys.length; i++) {
			if (prevKeys[i] != nextKeys[i]) {
				identical = false
				break
			}
		}
		return identical ? { kind: 'noop' } : { kind: 'reset' }
	}
	if (nextKeys.length > prevKeys.length) {
		let prefixMatched = true
		for (let i = 0; i < prevKeys.length; i++) {
			if (prevKeys[i] != nextKeys[i]) {
				prefixMatched = false
				break
			}
		}
		return prefixMatched ? { kind: 'append', startIndex: prevKeys.length } : { kind: 'reset' }
	}

	// nextKeys.length < prevKeys.length：检查是否为严格保序子序列（单项/多项删除）
	let nextIdx = 0
	const removedKeys = new Set<string>()
	for (let i = 0; i < prevKeys.length; i++) {
		if (nextIdx < nextKeys.length && prevKeys[i] == nextKeys[nextIdx]) {
			nextIdx++
		} else {
			removedKeys.add(prevKeys[i])
		}
	}
	if (nextIdx == nextKeys.length) {
		return { kind: 'remove', removedKeys }
	}
	return { kind: 'reset' }
}

/** 创建指定数量的空列容器与零高度数组 */
export function createEmptyWaterfallState(columnCount : number) : {
	columns : WaterfallEntry[][]
	heights : number[]
} {
	const cols = resolveWaterfallColumns(columnCount)
	const columns : WaterfallEntry[][] = []
	const heights : number[] = []
	for (let i = 0; i < cols; i++) {
		columns.push([])
		heights.push(0)
	}
	return { columns, heights }
}

/**
 * 同步批量分配一批瀑布流条目：
 *   - order 模式：严格按 index % columnCount 轮询分配；
 *   - auto 模式：遇到拥有高度提示（estimateHeight / width+height / aspectRatio / height）的连续条目时
 *     直接按最短列贪心入列，遇到首个无高度提示条目时停止并把剩余下标交由实测列高队列处理。
 */
export function distributeWaterfallSync(params : {
	list : any[]
	keys : string[]
	startIndex : number
	columns : WaterfallEntry[][]
	heights : number[]
	columnWidth : number
	rowGapPx : number
	options : WaterfallEstimateOptions
}) : {
	nextIndex : number
	placedCount : number
} {
	const { list, keys, startIndex, columns, heights, columnWidth, rowGapPx, options } = params
	const colCount = columns.length
	if (colCount == 0 || startIndex >= list.length) {
		return { nextIndex: startIndex, placedCount: 0 }
	}

	const safeRowGap = rowGapPx > 0 ? rowGapPx : 0
	let cursor = startIndex
	let placedCount = 0

	while (cursor < list.length) {
		const item = list[cursor]
		const key = keys[cursor]
		const imageHeight = computeWaterfallImageHeight(item, columnWidth, options)

		if (options.mode == 'order') {
			const targetCol = cursor % colCount
			const colList = columns[targetCol]
			const entry : WaterfallEntry = {
				key,
				item,
				index: cursor,
				column: targetCol,
				columnIndex: colList.length,
				imageHeight,
				estimatedHeight: imageHeight
			}
			colList.push(entry)
			heights[targetCol] = roundPx(heights[targetCol] + imageHeight + (colList.length > 1 ? safeRowGap : 0))
			cursor++
			placedCount++
			continue
		}

		const est = estimateWaterfallItemHeight(item, cursor, columnWidth, options)
		if (!est.hasHint) {
			break
		}

		const targetCol = findShortestColumnIndex(heights)
		const colList = columns[targetCol]
		const entry : WaterfallEntry = {
			key,
			item,
			index: cursor,
			column: targetCol,
			columnIndex: colList.length,
			imageHeight,
			estimatedHeight: est.height
		}
		colList.push(entry)
		heights[targetCol] = roundPx(heights[targetCol] + est.height + (colList.length > 1 ? safeRowGap : 0))
		cursor++
		placedCount++
	}

	return { nextIndex: cursor, placedCount }
}

/** 生成多列交错骨架屏列数据（视觉上每列首卡高度错落、底部大致平衡） */
export function buildWaterfallSkeletonColumns(
	columnCount : number,
	skeletonCount : number
) : WaterfallSkeletonItem[][] {
	const cols = resolveWaterfallColumns(columnCount)
	const total = resolveWaterfallSkeletonCount(skeletonCount)
	const buckets : WaterfallSkeletonItem[][] = []
	const heights : number[] = []
	for (let i = 0; i < cols; i++) {
		buckets.push([])
		heights.push(0)
	}
	for (let i = 0; i < total; i++) {
		const targetCol = i < cols ? i : findShortestColumnIndex(heights)
		const mediaHeight = SKELETON_MEDIA_HEIGHTS[i % SKELETON_MEDIA_HEIGHTS.length]
		const showSecondLine = i % 3 != 1
		buckets[targetCol].push({
			id: `sk-${targetCol}-${buckets[targetCol].length}`,
			mediaHeight,
			showSecondLine
		})
		heights[targetCol] += mediaHeight + (showSecondLine ? 62 : 44)
	}
	return buckets
}
