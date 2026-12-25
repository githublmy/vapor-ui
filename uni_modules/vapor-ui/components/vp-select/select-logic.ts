/**
 * vp-select 纯函数核心逻辑与浮层协调
 *
 * 与组件视图解耦，便于独立单测（见 tools/verify-select.mjs）。
 */

import { VP_Z_INDEX } from '../../utils/style'
import type {
	SelectAnchorRect,
	SelectFieldKeys,
	SelectLayerGeometry,
	SelectModelValue,
	SelectNormalizedOption,
	SelectOption,
	SelectTagItem,
	SelectValue,
	SelectViewportInfo
} from './types'

/** 判断值是否为合法的选项业务值（字符串或有限数字，数字 0 合法） */
export function isValidSelectValue(value : any) : value is SelectValue {
	return typeof value == 'string' || (typeof value == 'number' && Number.isFinite(value))
}

/** 稳定选项键，严格区分数字 0 与字符串 '0' */
export function selectValueKey(value : SelectValue) : string {
	return `${typeof value}:${String(value)}`
}

/**
 * 归一化 options 列表：
 * - 支持字符串/数字简写数组与对象数组；
 * - 同一列表内按 value 严格判等去重，保留首条出现项；
 * - label 缺失时回退为 String(value)。
 */
export function normalizeSelectOptions(
	options : SelectOption[] | null | undefined,
	keys : SelectFieldKeys
) : SelectNormalizedOption[] {
	if (!Array.isArray(options) || options.length == 0) {
		return []
	}
	const result : SelectNormalizedOption[] = []
	const seen = new Set<string>()
	const labelKey = keys.labelKey != '' ? keys.labelKey : 'label'
	const valueKey = keys.valueKey != '' ? keys.valueKey : 'value'
	const disabledFn = typeof keys.disabledKey == 'function' ? keys.disabledKey : null
	const disabledProp = typeof keys.disabledKey == 'string' && keys.disabledKey != '' ? keys.disabledKey : 'disabled'

	for (let i = 0; i < options.length; i++) {
		const raw : any = options[i]
		if (raw == null) {
			continue
		}
		let value : any
		let label : string
		let disabled = false

		if (typeof raw == 'object') {
			value = raw[valueKey]
			if (!isValidSelectValue(value)) {
				continue
			}
			const rawLabel = raw[labelKey]
			label = rawLabel != null ? String(rawLabel) : String(value)
			if (disabledFn != null) {
				try {
					disabled = Boolean(disabledFn(raw, i))
				} catch (_e) {
					disabled = false
				}
			} else {
				disabled = Boolean(raw[disabledProp])
			}
		} else if (isValidSelectValue(raw)) {
			value = raw
			label = String(raw)
			if (disabledFn != null) {
				try {
					disabled = Boolean(disabledFn(raw, i))
				} catch (_e) {
					disabled = false
				}
			}
		} else {
			continue
		}

		const key = selectValueKey(value)
		if (seen.has(key)) {
			continue
		}
		seen.add(key)
		result.push({
			label,
			value,
			disabled,
			raw
		})
	}
	return result
}

/**
 * 构建选项值索引映射（Map 保留严格类型判等，0 与 '0' 互不冲突）
 */
export function buildOptionMap(options : SelectNormalizedOption[]) : Map<SelectValue, SelectNormalizedOption> {
	const map = new Map<SelectValue, SelectNormalizedOption>()
	for (let i = 0; i < options.length; i++) {
		const item = options[i]
		if (!map.has(item.value)) {
			map.set(item.value, item)
		}
	}
	return map
}

/**
 * 解析当前已选中的值数组：
 * - 多选模式从数组中提取合法值并去重；
 * - 单选模式下，数字 0 始终有效；空串 '' 仅当选项中显式存在 value === '' 时视为已选，
 *   兼容表单模型常用空串初始化（如 form.city = ''）仍正常展示 placeholder。
 */
export function resolveSelectedValues(
	modelValue : SelectModelValue | undefined,
	multiple : boolean,
	optionMap : Map<SelectValue, SelectNormalizedOption>
) : SelectValue[] {
	if (multiple) {
		if (!Array.isArray(modelValue)) {
			return []
		}
		const list : SelectValue[] = []
		const seen = new Set<SelectValue>()
		for (let i = 0; i < modelValue.length; i++) {
			const val = modelValue[i]
			if (!isValidSelectValue(val) || seen.has(val)) {
				continue
			}
			seen.add(val)
			list.push(val)
		}
		return list
	}
	if (!isValidSelectValue(modelValue)) {
		return []
	}
	if (modelValue === '' && !optionMap.has('')) {
		return []
	}
	return [modelValue]
}

/**
 * 刷新选中项的展示名称记忆表：
 * 优先使用当前 options 中的 label → 刚刚点击的 option → 上一轮记住的 label → String(value)。
 * 只保留当前仍处于选中态的值，避免无限累积历史搜索结果。
 */
export function mergeRememberedLabels(
	selected : SelectValue[],
	optionMap : Map<SelectValue, SelectNormalizedOption>,
	previous : Map<SelectValue, string>,
	lastClicked? : SelectNormalizedOption | null
) : Map<SelectValue, string> {
	const next = new Map<SelectValue, string>()
	for (let i = 0; i < selected.length; i++) {
		const value = selected[i]
		const fromOptions = optionMap.get(value)
		if (fromOptions != null) {
			next.set(value, fromOptions.label)
			continue
		}
		if (lastClicked != null && lastClicked.value === value) {
			next.set(value, lastClicked.label)
			continue
		}
		const fromPrev = previous.get(value)
		if (fromPrev != null) {
			next.set(value, fromPrev)
			continue
		}
		next.set(value, String(value))
	}
	return next
}

/**
 * 计算单选在触发框内的展示文本
 */
export function buildSelectionLabel(
	selected : SelectValue[],
	remembered : Map<SelectValue, string>
) : string {
	if (selected.length == 0) {
		return ''
	}
	const first = selected[0]
	return remembered.get(first) ?? String(first)
}

/**
 * 计算多选在触发框内展示的标签列表与折叠余量：
 * - collapseCount > 0 时最多展示前 collapseCount 个标签，超出项返回 collapsed 计数；
 * - collapseCount <= 0 时展示全部已选标签；
 * - 标记来自 options 的禁用态，便于隐藏禁用项的单独移除按钮。
 */
export function buildSelectionTags(
	selected : SelectValue[],
	optionMap : Map<SelectValue, SelectNormalizedOption>,
	remembered : Map<SelectValue, string>,
	collapseCount : number
) : { tags : SelectTagItem[]; collapsed : number } {
	const limit = typeof collapseCount == 'number' && Number.isFinite(collapseCount)
		? Math.floor(collapseCount)
		: 0
	const visibleCount = limit > 0 ? Math.min(selected.length, limit) : selected.length
	const collapsed = Math.max(0, selected.length - visibleCount)
	const tags : SelectTagItem[] = []

	for (let i = 0; i < visibleCount; i++) {
		const val = selected[i]
		const opt = optionMap.get(val)
		tags.push({
			id: selectValueKey(val),
			value: val,
			label: remembered.get(val) ?? (opt != null ? opt.label : String(val)),
			disabled: opt != null ? opt.disabled : false
		})
	}
	return {
		tags,
		collapsed
	}
}

/**
 * 从多选数组中移除指定业务值（保持剩余项顺序）
 */
export function removeMultipleValue(selected : SelectValue[], target : SelectValue) : SelectValue[] {
	const next : SelectValue[] = []
	for (let i = 0; i < selected.length; i++) {
		if (selected[i] !== target) {
			next.push(selected[i])
		}
	}
	return next
}

/**
 * 本地关键词筛选：仅在 filterMode === 'local' 时按 label 不区分大小写包含匹配
 */
export function filterSelectOptions(
	options : SelectNormalizedOption[],
	filterMode : string,
	query : string
) : SelectNormalizedOption[] {
	if (filterMode != 'local') {
		return options
	}
	const keyword = query.trim().toLowerCase()
	if (keyword == '') {
		return options
	}
	const matched : SelectNormalizedOption[] = []
	for (let i = 0; i < options.length; i++) {
		const item = options[i]
		if (item.label.toLowerCase().indexOf(keyword) != -1) {
			matched.push(item)
		}
	}
	return matched
}

/**
 * 切换多选值：已选中则移除，未选中则追加（保持原有顺序）
 */
export function toggleMultipleValue(selected : SelectValue[], target : SelectValue) : SelectValue[] {
	const exists = selected.indexOf(target) != -1
	if (exists) {
		const next : SelectValue[] = []
		for (let i = 0; i < selected.length; i++) {
			if (selected[i] !== target) {
				next.push(selected[i])
			}
		}
		return next
	}
	return selected.concat([target])
}

/**
 * 键盘上下移动光标：循环查找下一个非禁用选项下标，全部禁用或空列表时返回 -1
 */
export function moveSelectCursor(
	options : Array<{ disabled : boolean }>,
	current : number,
	dir : number
) : number {
	const total = options.length
	if (total == 0) {
		return -1
	}
	const step = dir < 0 ? -1 : 1
	let idx = current
	if (idx < 0 && step < 0) {
		idx = total
	}
	for (let count = 0; count < total; count++) {
		idx = (idx + step + total) % total
		if (!options[idx].disabled) {
			return idx
		}
	}
	return -1
}

/**
 * 计算下拉打开时将已选中项定位到可视区中部的滚动目标（同时给出对齐锚点下标与精确像素偏移）：
 * - 已落在首屏可视范围内时保持顶部（0）不跳动；
 * - 超出首屏时，把选中项尽量居中展示，anchorIndex 与 scrollTop 严格对应同一位置，
 *   便于同时驱动 list-view / scroll-view 的 scroll-top 与 scroll-into-view 而不互相打架。
 */
export function computeInitialScrollAnchor(
	selectedIndex : number,
	totalCount : number,
	rowHeight : number,
	viewportHeight : number
) : { anchorIndex : number; scrollTop : number } {
	if (selectedIndex < 0 || totalCount <= 0 || rowHeight <= 0 || viewportHeight <= 0) {
		return { anchorIndex: 0, scrollTop: 0 }
	}
	const visibleCount = Math.max(1, Math.floor(viewportHeight / rowHeight))
	if (selectedIndex < visibleCount) {
		return { anchorIndex: 0, scrollTop: 0 }
	}
	const offsetRows = Math.floor((visibleCount - 1) / 2)
	const maxAnchor = Math.max(0, totalCount - visibleCount)
	const anchorIndex = Math.min(maxAnchor, Math.max(0, selectedIndex - offsetRows))
	return {
		anchorIndex,
		scrollTop: anchorIndex * rowHeight
	}
}

/**
 * 计算下拉面板与四片留空遮罩的视口定位几何：
 * - 当触发框完全滑出可视区时返回 null（调用方应关闭面板）；
 * - 默认向下展开，下方可用空间不足且上方更充裕时自动向上翻转；
 * - 面板与触发框等宽，超出视口时向内夹紧；
 * - 列表高度上限自动扣除搜索栏、间距与上下安全边距。
 */
export function computeSelectGeometry(
	rect : SelectAnchorRect | null,
	viewport : SelectViewportInfo,
	options : {
		maxHeight : number
		searchable : boolean
		zIndex : number
		gap? : number
		edgeMargin? : number
		searchHeight? : number
		minRowHeight? : number
	}
) : SelectLayerGeometry | null {
	if (rect == null || viewport.width <= 0 || viewport.height <= 0) {
		return null
	}
	if (rect.width <= 0 || rect.height <= 0) {
		return null
	}
	const safeTop = Math.max(0, viewport.safeTop)
	const safeBottom = Math.max(0, viewport.safeBottom)
	const visibleTopBound = safeTop
	const visibleBottomBound = Math.max(visibleTopBound, viewport.height - safeBottom)

	// 触发框已完全滑出可见视口时收起
	if (
		rect.top >= visibleBottomBound ||
		rect.top + rect.height <= visibleTopBound ||
		rect.left >= viewport.width ||
		rect.left + rect.width <= 0
	) {
		return null
	}

	const gap = options.gap != null ? options.gap : 6
	const edgeMargin = options.edgeMargin != null ? options.edgeMargin : 8
	const minRowHeight = options.minRowHeight != null && options.minRowHeight > 0 ? options.minRowHeight : 40
	const searchHeight = options.searchable ? (options.searchHeight != null ? options.searchHeight : 44) : 0
	const rawMax = typeof options.maxHeight == 'number' && Number.isFinite(options.maxHeight) ? options.maxHeight : 240
	const desiredLimit = Math.max(minRowHeight, rawMax)

	const spaceAbove = Math.max(0, rect.top - visibleTopBound)
	const spaceBelow = Math.max(0, visibleBottomBound - (rect.top + rect.height))

	// 下方不足以放下最小舒适高度（min(desiredLimit, 176) + 搜索栏 + 留白）且上方空间更大时向上展开
	const preferThreshold = Math.min(desiredLimit, 176) + searchHeight + gap + edgeMargin
	const above = spaceBelow < preferThreshold && spaceAbove > spaceBelow

	const availableSpace = (above ? spaceAbove : spaceBelow) - gap - edgeMargin
	const listLimit = Math.max(minRowHeight, Math.min(desiredLimit, Math.max(0, availableSpace - searchHeight - 2)))

	const panelWidth = Math.min(viewport.width, rect.width)
	const panelLeft = Math.max(0, Math.min(rect.left, viewport.width - panelWidth))

	const baseZ = typeof options.zIndex == 'number' && Number.isFinite(options.zIndex) && options.zIndex > 0
		? Math.floor(options.zIndex)
		: VP_Z_INDEX.dropdown

	const panel : SelectLayerGeometry['panel'] = above
		? {
			left: `${panelLeft}px`,
			width: `${panelWidth}px`,
			bottom: `${Math.max(0, viewport.height - rect.top) + gap}px`,
			zIndex: baseZ + 1
		}
		: {
			left: `${panelLeft}px`,
			width: `${panelWidth}px`,
			top: `${rect.top + rect.height + gap}px`,
			zIndex: baseZ + 1
		}

	return {
		above,
		limit: listLimit,
		maskZIndex: baseZ,
		panel
	}
}

/* ------------------------------------------------------------------ */
/* 全局下拉层互斥协调：同页同一时刻只保持一个 vp-select 展开             */
/* ------------------------------------------------------------------ */

type ActiveSelectEntry = {
	id : number
	close : () => void
}

let selectLayerSeq = 0
let activeSelectEntry : ActiveSelectEntry | null = null

/** 注册当前打开的下拉实例，若存在其他已展开实例则自动收起 */
export function registerActiveSelect(close : () => void) : number {
	if (activeSelectEntry != null) {
		const prev = activeSelectEntry
		activeSelectEntry = null
		prev.close()
	}
	const id = ++selectLayerSeq
	activeSelectEntry = { id, close }
	return id
}

/** 释放当前下拉实例的激活登记 */
export function unregisterActiveSelect(id : number) : void {
	if (activeSelectEntry != null && activeSelectEntry.id == id) {
		activeSelectEntry = null
	}
}

/** 判断指定实例是否为当前最顶层激活的下拉实例 */
export function isActiveSelect(id : number) : boolean {
	return activeSelectEntry != null && activeSelectEntry.id == id
}
