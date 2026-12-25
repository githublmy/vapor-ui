/**
 * vp-cascader 级联选择器纯函数核心逻辑
 *
 * 与视图层解耦，便于独立回归单测（tools/verify-cascader.mjs）。
 */

import { VP_Z_INDEX, clampNumber, resolveZIndex, roundPx } from '../../utils/style'
import type {
	CascaderFieldKeys,
	CascaderModelValue,
	CascaderNormalizedNode,
	CascaderOption,
	CascaderTab,
	CascaderValue
} from './types'

export const DEFAULT_CASCADER_Z_INDEX = VP_Z_INDEX.popup
export const DEFAULT_CASCADER_LIST_HEIGHT = 320

export function isValidCascaderValue(value : any) : value is CascaderValue {
	return typeof value == 'string' || (typeof value == 'number' && Number.isFinite(value))
}

/** 稳定键值（严格区分 0 与 '0'） */
export function cascaderValueKey(value : CascaderValue) : string {
	return `${typeof value}:${String(value)}`
}

export function resolveCascaderZIndex(raw : number | null | undefined) : number {
	return resolveZIndex(raw, DEFAULT_CASCADER_Z_INDEX, 'floor')
}

export function resolveCascaderListHeight(raw : number | null | undefined) : number {
	return roundPx(clampNumber(raw, 180, 640, DEFAULT_CASCADER_LIST_HEIGHT))
}

export function resolveCascaderFieldKeys(partial? : Partial<CascaderFieldKeys>) : CascaderFieldKeys {
	return {
		labelKey: partial != null && typeof partial.labelKey == 'string' && partial.labelKey.trim() != '' ? partial.labelKey.trim() : 'label',
		valueKey: partial != null && typeof partial.valueKey == 'string' && partial.valueKey.trim() != '' ? partial.valueKey.trim() : 'value',
		childrenKey: partial != null && typeof partial.childrenKey == 'string' && partial.childrenKey.trim() != '' ? partial.childrenKey.trim() : 'children',
		disabledKey: partial != null && typeof partial.disabledKey == 'string' && partial.disabledKey.trim() != '' ? partial.disabledKey.trim() : 'disabled',
		leafKey: partial != null && typeof partial.leafKey == 'string' && partial.leafKey.trim() != '' ? partial.leafKey.trim() : 'isLeaf',
		descKey: partial != null && typeof partial.descKey == 'string' && partial.descKey.trim() != '' ? partial.descKey.trim() : 'desc'
	}
}

/** 生成路径缓存键，供懒加载缓存精确索引某个节点 */
export function buildCascaderPathKey(values : CascaderValue[]) : string {
	const parts : string[] = []
	for (let i = 0; i < values.length; i++) {
		parts.push(cascaderValueKey(values[i]))
	}
	return parts.join('/')
}

/**
 * 递归归一化级联树节点，同时合并懒加载缓存中的子节点。
 */
export function normalizeCascaderTree(
	options : CascaderOption[] | null | undefined,
	keys : CascaderFieldKeys,
	lazy : boolean = false,
	lazyCache : Map<string, CascaderOption[]> | null = null,
	parentValues : CascaderValue[] = []
) : CascaderNormalizedNode[] {
	if (!Array.isArray(options) || options.length == 0) {
		return []
	}
	const result : CascaderNormalizedNode[] = []
	const seen = new Set<string>()

	for (let i = 0; i < options.length; i++) {
		const raw = options[i]
		if (raw == null || typeof raw != 'object') {
			continue
		}
		const val = raw[keys.valueKey]
		if (!isValidCascaderValue(val)) {
			continue
		}
		const key = cascaderValueKey(val)
		if (seen.has(key)) {
			continue
		}
		seen.add(key)

		let label = ''
		if (raw[keys.labelKey] != null && String(raw[keys.labelKey]).trim() != '') {
			label = String(raw[keys.labelKey])
		} else if (keys.labelKey == 'label' && raw['text'] != null && String(raw['text']).trim() != '') {
			label = String(raw['text'])
		} else {
			label = String(val)
		}

		const desc = raw[keys.descKey] != null ? String(raw[keys.descKey]).trim() : ''
		const disabled = Boolean(raw[keys.disabledKey])
		const nextPathValues = parentValues.concat([val])
		const pathKey = buildCascaderPathKey(nextPathValues)

		const rawChildren = raw[keys.childrenKey]
		const cachedChildren = lazyCache != null ? lazyCache.get(pathKey) : undefined
		const effectiveRawChildren = Array.isArray(cachedChildren)
			? cachedChildren
			: (Array.isArray(rawChildren) ? rawChildren : null)

		const hasLoadedChildren = effectiveRawChildren != null
		const children = hasLoadedChildren
			? normalizeCascaderTree(effectiveRawChildren, keys, lazy, lazyCache, nextPathValues)
			: []

		const explicitLeaf = raw[keys.leafKey]
		let isLeaf = false
		if (lazy && cachedChildren !== undefined && children.length == 0) {
			// 懒加载已完成但返回空数组时，自动视为叶子节点以正常终结选择
			isLeaf = true
		} else if (typeof explicitLeaf == 'boolean') {
			isLeaf = explicitLeaf
		} else if (lazy) {
			// 懒加载模式下：已加载且为空数组视为叶子，未加载视为待展开父节点
			isLeaf = hasLoadedChildren && children.length == 0
		} else {
			isLeaf = children.length == 0
		}

		result.push({
			label,
			value: val,
			desc,
			disabled,
			isLeaf,
			hasLoadedChildren,
			children,
			raw
		})
	}
	return result
}

/** 按末级业务值深度优先查找完整节点路径 */
export function findCascaderPathByValue(
	nodes : CascaderNormalizedNode[],
	target : CascaderValue
) : CascaderNormalizedNode[] {
	for (let i = 0; i < nodes.length; i++) {
		const node = nodes[i]
		if (node.value === target) {
			return [node]
		}
		if (node.children.length > 0) {
			const sub = findCascaderPathByValue(node.children, target)
			if (sub.length > 0) {
				return [node].concat(sub)
			}
		}
	}
	return []
}

/** 按路径值数组逐层匹配节点路径 */
export function findCascaderPathByValues(
	nodes : CascaderNormalizedNode[],
	values : CascaderValue[]
) : CascaderNormalizedNode[] {
	const path : CascaderNormalizedNode[] = []
	let currentList = nodes
	for (let i = 0; i < values.length; i++) {
		const target = values[i]
		if (!isValidCascaderValue(target)) {
			break
		}
		let matched : CascaderNormalizedNode | null = null
		for (let j = 0; j < currentList.length; j++) {
			if (currentList[j].value === target) {
				matched = currentList[j]
				break
			}
		}
		if (matched == null) {
			break
		}
		path.push(matched)
		currentList = matched.children
	}
	return path
}

/** 根据外部 modelValue 与 emitPath 推导当前树上的已选路径 */
export function resolveCascaderPathFromModel(
	nodes : CascaderNormalizedNode[],
	modelValue : CascaderModelValue | undefined,
	emitPath : boolean
) : CascaderNormalizedNode[] {
	if (modelValue == null) {
		return []
	}
	if (Array.isArray(modelValue)) {
		if (modelValue.length == 0) {
			return []
		}
		return findCascaderPathByValues(nodes, modelValue)
	}
	if (!isValidCascaderValue(modelValue)) {
		return []
	}
	if (modelValue === '' && findCascaderPathByValue(nodes, '').length == 0) {
		return []
	}
	// 兼容外部即便 emitPath=true 也可能只传入单值的情况
	void emitPath
	return findCascaderPathByValue(nodes, modelValue)
}

/**
 * 构建顶部层级面包屑标签列表及每一级对应的候选选项列表。
 */
export function buildCascaderTabs(
	rootNodes : CascaderNormalizedNode[],
	selectedPath : CascaderNormalizedNode[],
	placeholder : string,
	lazyState : {
		loadingKey : string
		errorKey : string
	} = { loadingKey: '', errorKey: '' }
) : CascaderTab[] {
	const tabs : CascaderTab[] = []
	let currentOptions = rootNodes
	const pathValues : CascaderValue[] = []

	for (let i = 0; i < selectedPath.length; i++) {
		const sel = selectedPath[i]
		tabs.push({
			level: i,
			title: sel.label,
			isPlaceholder: false,
			selected: sel,
			options: currentOptions,
			loading: false,
			error: false
		})
		pathValues.push(sel.value)
		currentOptions = sel.children
	}

	// 若尚未选完（空路径，或末级节点不是叶子），追加下一级待选 Tab
	const lastSelected = selectedPath.length > 0 ? selectedPath[selectedPath.length - 1] : null
	const needNextTab =
		lastSelected == null ||
		!lastSelected.isLeaf ||
		lastSelected.children.length > 0

	if (needNextTab) {
		const parentKey = buildCascaderPathKey(pathValues)
		const isLoading = parentKey != '' && lazyState.loadingKey == parentKey
		const isError = parentKey != '' && lazyState.errorKey == parentKey
		tabs.push({
			level: tabs.length,
			title: placeholder,
			isPlaceholder: true,
			selected: null,
			options: currentOptions,
			loading: isLoading,
			error: isError
		})
	}

	return tabs
}

/**
 * 点击某一层级节点后的路径更新与状态判定：
 * - 返回截断后的新路径 nextPath；
 * - needLazyLoad: 当开启 lazy、节点非叶子且子节点尚未加载时为 true；
 * - finished: 非懒加载叶子或已确认为叶子节点时为 true。
 */
export function applyCascaderSelection(
	currentPath : CascaderNormalizedNode[],
	tabIndex : number,
	node : CascaderNormalizedNode,
	lazy : boolean
) : {
	nextPath : CascaderNormalizedNode[]
	nextTabIndex : number
	needLazyLoad : boolean
	finished : boolean
} {
	const prefix = currentPath.slice(0, Math.max(0, tabIndex))
	const nextPath = prefix.concat([node])

	if (node.isLeaf) {
		return {
			nextPath,
			nextTabIndex: tabIndex,
			needLazyLoad: false,
			finished: true
		}
	}

	if (node.children.length > 0) {
		return {
			nextPath,
			nextTabIndex: tabIndex + 1,
			needLazyLoad: false,
			finished: false
		}
	}

	if (lazy && !node.hasLoadedChildren) {
		return {
			nextPath,
			nextTabIndex: tabIndex + 1,
			needLazyLoad: true,
			finished: false
		}
	}

	return {
		nextPath,
		nextTabIndex: tabIndex,
		needLazyLoad: false,
		finished: true
	}
}

/** 按 emitPath 规范格式化 v-model 输出值 */
export function formatCascaderModelValue(
	selectedPath : CascaderNormalizedNode[],
	emitPath : boolean
) : CascaderValue | CascaderValue[] | null {
	if (selectedPath.length == 0) {
		return emitPath ? [] : null
	}
	if (emitPath) {
		return selectedPath.map((n) => n.value)
	}
	return selectedPath[selectedPath.length - 1].value
}

/** 提取已选路径的业务值、显示名称与原始节点数组 */
export function extractCascaderPayload(selectedPath : CascaderNormalizedNode[]) : {
	values : CascaderValue[]
	labels : string[]
	selectedOptions : CascaderOption[]
} {
	const values : CascaderValue[] = []
	const labels : string[] = []
	const selectedOptions : CascaderOption[] = []
	for (let i = 0; i < selectedPath.length; i++) {
		values.push(selectedPath[i].value)
		labels.push(selectedPath[i].label)
		selectedOptions.push(selectedPath[i].raw)
	}
	return { values, labels, selectedOptions }
}
