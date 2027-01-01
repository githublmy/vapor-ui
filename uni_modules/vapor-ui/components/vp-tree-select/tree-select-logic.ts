/**
 * vp-tree-select 树形选择器纯逻辑工具
 *
 * 纯数据转换与树选择计算模块，不依赖 Vue 响应式与视图层，可独立运行回归测试；
 * 复用 vp-tree/tree-utils.ts 的树规范化、路径推导与勾选状态机，保证触发框回显、
 * 标签联动移除、自动展开祖先链与底层 vp-tree 行为 100% 一致。
 */

import {
	TreeItem,
	TreeParentCtx,
	buildCheckStateMap,
	buildPathInfo,
	collectSelfAndDescendantKeys,
	toItems
} from '../vp-tree/tree-utils'
import {
	VP_Z_INDEX,
	normalizeLength,
	resolveEnum,
	resolveZIndex
} from '../../utils/style'
import type {
	TreeSelectAlign,
	TreeSelectCheckedStrategy,
	TreeSelectKey,
	TreeSelectModelValue,
	TreeSelectNode,
	TreeSelectNodeInfo,
	TreeSelectPayload,
	TreeSelectPopupPosition,
	TreeSelectPropsConfig,
	TreeSelectSelectableType,
	TreeSelectSize,
	TreeSelectTagItem,
	TreeSelectVariant
} from './types'

export const DEFAULT_TREE_SELECT_HEIGHT = 360
export const DEFAULT_TREE_SELECT_PATH_SEPARATOR = ' / '
export const DEFAULT_TREE_SELECT_Z_INDEX = VP_Z_INDEX.popup

const ALLOWED_SIZES : readonly TreeSelectSize[] = ['mini', 'small', 'medium', 'large']
const ALLOWED_VARIANTS : readonly TreeSelectVariant[] = ['outlined', 'filled', 'underline', 'none']
const ALLOWED_ALIGNS : readonly TreeSelectAlign[] = ['left', 'center', 'right']
const ALLOWED_POSITIONS : readonly TreeSelectPopupPosition[] = ['bottom', 'right', 'left', 'center']
const ALLOWED_SELECTABLE_TYPES : readonly TreeSelectSelectableType[] = ['all', 'leaf']
const ALLOWED_STRATEGIES : readonly TreeSelectCheckedStrategy[] = ['all', 'parent', 'leaf']

/** 解析后的节点字段访问器 */
export type TreeSelectFieldAccessors = {
	getNodeKey : (node : TreeSelectNode) => string
	getRawKey : (node : TreeSelectNode) => any
	getLabel : (node : TreeSelectNode) => string
	getChildren : (node : TreeSelectNode) => TreeSelectNode[]
	isDisabled : (node : TreeSelectNode) => boolean
}

/** 整棵树的全量静态索引（不含勾选态，数据不变不重建） */
export type TreeSelectIndex = {
	items : TreeItem[]
	infoMap : Map<string, TreeSelectNodeInfo>
	itemMap : Map<string, TreeItem>
	disabledMap : Map<string, boolean>
	selfDisabledMap : Map<string, boolean>
	hasChildrenMap : Map<string, boolean>
	orderedKeys : string[]
	accessors : TreeSelectFieldAccessors
}

/** 触发框与摘要栏展示派生结果 */
export type TreeSelectDisplayResult = {
	singleLabel : string
	tags : TreeSelectTagItem[]
	collapsed : number
	displayCount : number
	totalCheckedCount : number
}

/** 标签移除操作结果 */
export type TreeSelectRemoveResult = {
	changed : boolean
	keys : string[]
	rawKeys : TreeSelectKey[]
}

export function resolveTreeSelectSize(raw : any) : TreeSelectSize {
	return resolveEnum<TreeSelectSize>(raw, ALLOWED_SIZES, 'medium')
}

export function resolveTreeSelectVariant(raw : any) : TreeSelectVariant {
	return resolveEnum<TreeSelectVariant>(raw, ALLOWED_VARIANTS, 'outlined')
}

export function resolveTreeSelectAlign(raw : any) : TreeSelectAlign {
	return resolveEnum<TreeSelectAlign>(raw, ALLOWED_ALIGNS, 'left')
}

export function resolveTreeSelectPosition(raw : any) : TreeSelectPopupPosition {
	return resolveEnum<TreeSelectPopupPosition>(raw, ALLOWED_POSITIONS, 'bottom')
}

export function resolveTreeSelectSelectableType(raw : any) : TreeSelectSelectableType {
	return resolveEnum<TreeSelectSelectableType>(raw, ALLOWED_SELECTABLE_TYPES, 'all')
}

export function resolveTreeSelectCheckedStrategy(raw : any) : TreeSelectCheckedStrategy {
	return resolveEnum<TreeSelectCheckedStrategy>(raw, ALLOWED_STRATEGIES, 'all')
}

export function resolveTreeSelectZIndex(raw : number | null | undefined) : number {
	return resolveZIndex(raw, DEFAULT_TREE_SELECT_Z_INDEX)
}

/**
 * 归一化树视图容器高度（数字按 px 处理，支持 px/rpx；禁止 % 防止弹窗内高度塌陷）
 */
export function resolveTreeSelectHeight(raw : number | string | null | undefined) : string {
	const normalized = normalizeLength(raw, {
		allowZero: false,
		allowPercent: false,
		units: 'cross-platform'
	})
	return normalized != '' ? normalized : `${DEFAULT_TREE_SELECT_HEIGHT}px`
}

/** 归一化路径分隔符 */
export function resolvePathSeparator(raw : string | null | undefined) : string {
	if (typeof raw == 'string' && raw.length > 0) {
		return raw
	}
	return DEFAULT_TREE_SELECT_PATH_SEPARATOR
}

/** 构建节点字段访问器（兼容字段名字符串与自定义函数） */
export function createTreeSelectAccessors(treeProps? : TreeSelectPropsConfig | null) : TreeSelectFieldAccessors {
	const cfg = treeProps || {}
	const keyProp = cfg.key != null ? cfg.key : 'id'
	const labelProp = cfg.label != null ? cfg.label : 'label'
	const childrenProp = cfg.children != null ? cfg.children : 'children'
	const disabledProp = cfg.disabled != null ? cfg.disabled : 'disabled'

	const fallbackKeyMap = new WeakMap<object, string>()
	let fallbackSeq = 1

	const getRawKey = (node : TreeSelectNode) : any => {
		if (node == null) return null
		return typeof keyProp == 'function' ? keyProp(node) : node[keyProp]
	}

	const getNodeKey = (node : TreeSelectNode) : string => {
		const raw = getRawKey(node)
		if (raw != null && raw !== '') {
			return String(raw)
		}
		if (node != null && typeof node == 'object') {
			let cached = fallbackKeyMap.get(node)
			if (cached == null) {
				cached = '__vp_tree_select_auto_' + (fallbackSeq++)
				fallbackKeyMap.set(node, cached)
			}
			return cached
		}
		return ''
	}

	const getLabel = (node : TreeSelectNode) : string => {
		if (node == null) return ''
		const raw = typeof labelProp == 'function' ? labelProp(node) : node[labelProp]
		return raw == null ? '' : String(raw)
	}

	const getChildren = (node : TreeSelectNode) : TreeSelectNode[] => {
		if (node == null) return []
		const raw = typeof childrenProp == 'function' ? childrenProp(node) : node[childrenProp]
		return Array.isArray(raw) ? raw : []
	}

	const isDisabled = (node : TreeSelectNode) : boolean => {
		if (node == null) return false
		if (typeof disabledProp == 'function') {
			return disabledProp(node) === true
		}
		return node[disabledProp] === true
	}

	return {
		getNodeKey,
		getRawKey,
		getLabel,
		getChildren,
		isDisabled
	}
}

/** 遍历整棵树，构建全量静态索引 */
export function buildTreeSelectIndex(
	data : TreeSelectNode[] | null | undefined,
	treeProps? : TreeSelectPropsConfig | null
) : TreeSelectIndex {
	const accessors = createTreeSelectAccessors(treeProps)
	const safeData = Array.isArray(data) ? data : []
	const items = toItems(safeData, accessors.getChildren)

	const infoMap = new Map<string, TreeSelectNodeInfo>()
	const itemMap = new Map<string, TreeItem>()
	const disabledMap = new Map<string, boolean>()
	const selfDisabledMap = new Map<string, boolean>()
	const hasChildrenMap = new Map<string, boolean>()
	const orderedKeys : string[] = []

	function walk(nodes : TreeItem[], parentCtx : TreeParentCtx, ancestorDisabled : boolean, level : number) : void {
		for (let i = 0; i < nodes.length; i++) {
			const item = nodes[i]
			const node = item.node
			const key = accessors.getNodeKey(node)
			const label = accessors.getLabel(node)
			const selfDisabled = accessors.isDisabled(node)
			const disabled = ancestorDisabled || selfDisabled
			const hasChildren = item.children.length > 0
			const pathInfo = buildPathInfo(parentCtx, key, label)

			if (!infoMap.has(key)) {
				orderedKeys.push(key)
			}
			itemMap.set(key, item)
			disabledMap.set(key, disabled)
			selfDisabledMap.set(key, selfDisabled)
			hasChildrenMap.set(key, hasChildren)
			infoMap.set(key, {
				key,
				rawKey: accessors.getRawKey(node),
				label,
				node,
				level,
				path: pathInfo.path,
				pathLabels: pathInfo.pathLabels,
				pathKeys: pathInfo.pathKeys,
				parentKey: pathInfo.parentKey,
				parentKeys: pathInfo.parentKeys,
				parentLabel: pathInfo.parentLabel,
				parentPath: pathInfo.parentPath,
				parentNode: parentCtx.node
			})

			if (hasChildren) {
				walk(
					item.children,
					{
						labels: pathInfo.pathLabels,
						keys: pathInfo.pathKeys,
						node
					},
					disabled,
					level + 1
				)
			}
		}
	}

	walk(items, { labels: [], keys: [], node: null }, false, 1)

	return {
		items,
		infoMap,
		itemMap,
		disabledMap,
		selfDisabledMap,
		hasChildrenMap,
		orderedKeys,
		accessors
	}
}

/** 判断节点在给定联动策略下是否处于禁用态 */
export function isTreeSelectKeyDisabled(
	key : string,
	index : TreeSelectIndex,
	multiple : boolean,
	checkStrictly : boolean
) : boolean {
	if (multiple && checkStrictly) {
		return index.selfDisabledMap.get(key) === true
	}
	return index.disabledMap.get(key) === true
}

/** 判断节点是否可选（存在、非禁用、满足 selectableType 约束） */
export function isTreeSelectKeySelectable(
	key : string,
	index : TreeSelectIndex,
	multiple : boolean,
	selectableType : TreeSelectSelectableType,
	checkStrictly : boolean
) : boolean {
	if (!index.infoMap.has(key)) {
		return false
	}
	if (isTreeSelectKeyDisabled(key, index, multiple, checkStrictly)) {
		return false
	}
	if (selectableType == 'leaf' && index.hasChildrenMap.get(key) === true) {
		return false
	}
	return true
}

/** 将内部字符串 key 还原为节点原始 key（保留数字等原始类型） */
export function toTreeSelectRawKey(key : string, index : TreeSelectIndex, fallbackRawMap? : Map<string, TreeSelectKey>) : TreeSelectKey {
	const info = index.infoMap.get(key)
	if (info != null && info.rawKey != null && info.rawKey !== '') {
		return info.rawKey as TreeSelectKey
	}
	if (fallbackRawMap != null && fallbackRawMap.has(key)) {
		return fallbackRawMap.get(key) as TreeSelectKey
	}
	return key
}

/** 按树序收集完全勾选的节点 key 列表（与 vp-tree.getFullyCheckedKeys 完全同构） */
export function collectFullyCheckedKeys(
	index : TreeSelectIndex,
	checkedKeys : string[],
	selectableType : TreeSelectSelectableType,
	checkStrictly : boolean
) : string[] {
	if (index.items.length == 0) {
		return checkedKeys.slice()
	}
	const stateMap = buildCheckStateMap(
		index.items,
		index.accessors.getNodeKey,
		index.accessors.isDisabled,
		checkedKeys,
		checkStrictly
	)
	const leafOnly = selectableType == 'leaf'
	const result : string[] = []
	for (let i = 0; i < index.orderedKeys.length; i++) {
		const key = index.orderedKeys[i]
		const state = stateMap.get(key)
		if (state != null && state.checked && (!leafOnly || index.hasChildrenMap.get(key) !== true)) {
			result.push(key)
		}
	}
	return result
}

/** 收集半选节点 key 列表（仅多选联动且非 leaf 模式存在半选态） */
export function collectIndeterminateKeys(
	index : TreeSelectIndex,
	checkedKeys : string[],
	selectableType : TreeSelectSelectableType,
	checkStrictly : boolean
) : string[] {
	if (index.items.length == 0 || selectableType == 'leaf' || checkStrictly) {
		return []
	}
	const stateMap = buildCheckStateMap(
		index.items,
		index.accessors.getNodeKey,
		index.accessors.isDisabled,
		checkedKeys,
		false
	)
	const result : string[] = []
	for (let i = 0; i < index.orderedKeys.length; i++) {
		const key = index.orderedKeys[i]
		const state = stateMap.get(key)
		if (state != null && state.indeterminate) {
			result.push(key)
		}
	}
	return result
}

/**
 * 规范化外部传入的 modelValue 为内部字符串 key 列表：
 * - 单选：空值/数组返回 []；有树数据时校验存在性、禁用态与 selectableType
 * - 多选：有树数据时过滤失效/禁用/不可选节点，在联动非 leaf 模式下展开父节点后经勾选状态机归算完全勾选集合
 * - 树数据为空时先暂存合法 key（便于异步数据加载完成后无缝回显）
 */
export function normalizeTreeSelectKeys(
	modelValue : TreeSelectModelValue,
	index : TreeSelectIndex,
	multiple : boolean,
	selectableType : TreeSelectSelectableType = 'all',
	checkStrictly : boolean = false
) : string[] {
	const hasData = index.items.length > 0
	if (!multiple) {
		if (modelValue == null || modelValue === '' || Array.isArray(modelValue)) {
			return []
		}
		const key = String(modelValue)
		if (!hasData) {
			return [key]
		}
		return isTreeSelectKeySelectable(key, index, false, selectableType, false) ? [key] : []
	}

	if (!Array.isArray(modelValue)) {
		return []
	}

	const rawSet = new Set<string>()
	for (let i = 0; i < modelValue.length; i++) {
		const raw = modelValue[i]
		if (raw == null || raw === '') continue
		const key = String(raw)
		if (rawSet.has(key)) continue
		if (!hasData) {
			rawSet.add(key)
			continue
		}
		const item = index.itemMap.get(key)
		if (item == null) continue
		if (isTreeSelectKeyDisabled(key, index, true, checkStrictly)) continue

		if (item.children.length > 0) {
			if (selectableType == 'leaf') continue
			if (checkStrictly) {
				rawSet.add(key)
			} else {
				const expanded : string[] = []
				collectSelfAndDescendantKeys(
					item.node,
					index.accessors.getNodeKey,
					index.accessors.getChildren,
					index.accessors.isDisabled,
					expanded
				)
				for (let j = 0; j < expanded.length; j++) {
					rawSet.add(expanded[j])
				}
			}
		} else {
			rawSet.add(key)
		}
	}

	const list = Array.from(rawSet)
	if (!hasData) {
		return list
	}
	return collectFullyCheckedKeys(index, list, selectableType, checkStrictly)
}

/** 从原始 modelValue 提取 stringKey -> rawKey 兜底映射（树数据尚未到达时保持原始类型） */
export function buildRawKeyFallbackMap(modelValue : TreeSelectModelValue) : Map<string, TreeSelectKey> {
	const map = new Map<string, TreeSelectKey>()
	if (Array.isArray(modelValue)) {
		for (let i = 0; i < modelValue.length; i++) {
			const item = modelValue[i]
			if (item != null && item !== '') {
				map.set(String(item), item)
			}
		}
	} else if (modelValue != null && modelValue !== '') {
		map.set(String(modelValue), modelValue)
	}
	return map
}

/** 格式化节点展示文本（按 showPath + pathSeparator） */
export function formatNodeDisplayText(
	info : TreeSelectNodeInfo | null,
	fallbackKey : string,
	showPath : boolean,
	pathSeparator : string,
	rememberedLabels? : Map<string, string>
) : string {
	if (info != null) {
		if (showPath) {
			return info.pathLabels.join(pathSeparator)
		}
		return info.label
	}
	if (rememberedLabels != null && rememberedLabels.has(fallbackKey)) {
		return rememberedLabels.get(fallbackKey) as string
	}
	return fallbackKey
}

/** 更新已选节点展示名记忆表（当树数据临时刷新或异步更新时仍保留已选展示名） */
export function mergeTreeSelectRememberedLabels(
	selectedKeys : string[],
	index : TreeSelectIndex,
	prev : Map<string, string>,
	showPath : boolean,
	pathSeparator : string
) : Map<string, string> {
	const next = new Map<string, string>()
	for (let i = 0; i < selectedKeys.length; i++) {
		const key = selectedKeys[i]
		const info = index.infoMap.get(key)
		if (info != null) {
			next.set(key, showPath ? info.pathLabels.join(pathSeparator) : info.label)
		} else if (prev.has(key)) {
			next.set(key, prev.get(key) as string)
		}
	}
	return next
}

/**
 * 按多选回显策略筛选需要展示的已选 key 列表：
 * - all：全部已选节点
 * - parent：若祖先也在已选集合中则合并隐藏后代，仅展示最顶层全选父节点
 * - leaf：仅展示叶子节点
 * 注意：checkStrictly 为 true 或树数据为空时不做合并裁剪，全部按原样展示。
 */
export function filterDisplayCheckedKeys(
	selectedKeys : string[],
	index : TreeSelectIndex,
	strategy : TreeSelectCheckedStrategy,
	checkStrictly : boolean
) : string[] {
	if (selectedKeys.length == 0 || checkStrictly || index.items.length == 0 || strategy == 'all') {
		return selectedKeys.slice()
	}

	if (strategy == 'leaf') {
		return selectedKeys.filter((key) => index.hasChildrenMap.get(key) !== true)
	}

	// strategy === 'parent'
	const selectedSet = new Set<string>(selectedKeys)
	const result : string[] = []
	for (let i = 0; i < selectedKeys.length; i++) {
		const key = selectedKeys[i]
		const info = index.infoMap.get(key)
		if (info == null) {
			result.push(key)
			continue
		}
		let ancestorSelected = false
		for (let j = 0; j < info.parentKeys.length; j++) {
			if (selectedSet.has(info.parentKeys[j])) {
				ancestorSelected = true
				break
			}
		}
		if (!ancestorSelected) {
			result.push(key)
		}
	}
	return result
}

/** 计算触发框与摘要栏的展示内容（单选文本、多选标签数组、折叠计数） */
export function resolveTreeSelectDisplay(
	selectedKeys : string[],
	index : TreeSelectIndex,
	options : {
		multiple : boolean
		checkStrictly : boolean
		strategy : TreeSelectCheckedStrategy
		showPath : boolean
		pathSeparator : string
		collapseCount : number
		rememberedLabels? : Map<string, string>
		fallbackRawMap? : Map<string, TreeSelectKey>
	}
) : TreeSelectDisplayResult {
	const sep = resolvePathSeparator(options.pathSeparator)
	if (!options.multiple) {
		if (selectedKeys.length == 0) {
			return {
				singleLabel: '',
				tags: [],
				collapsed: 0,
				displayCount: 0,
				totalCheckedCount: 0
			}
		}
		const key = selectedKeys[0]
		const info = index.infoMap.get(key) || null
		const label = formatNodeDisplayText(info, key, options.showPath, sep, options.rememberedLabels)
		return {
			singleLabel: label,
			tags: [],
			collapsed: 0,
			displayCount: 1,
			totalCheckedCount: 1
		}
	}

	const displayKeys = filterDisplayCheckedKeys(
		selectedKeys,
		index,
		options.strategy,
		options.checkStrictly
	)
	const limit = typeof options.collapseCount == 'number' && isFinite(options.collapseCount) && options.collapseCount > 0
		? Math.floor(options.collapseCount)
		: 0
	const visibleCount = limit > 0 ? Math.min(displayKeys.length, limit) : displayKeys.length
	const tags : TreeSelectTagItem[] = []

	for (let i = 0; i < visibleCount; i++) {
		const key = displayKeys[i]
		const info = index.infoMap.get(key) || null
		const label = formatNodeDisplayText(info, key, options.showPath, sep, options.rememberedLabels)
		const fullLabel = info != null ? info.pathLabels.join(sep) : label
		const disabled = isTreeSelectKeyDisabled(key, index, true, options.checkStrictly)
		tags.push({
			key,
			rawKey: toTreeSelectRawKey(key, index, options.fallbackRawMap),
			label,
			fullLabel,
			disabled,
			nodeInfo: info
		})
	}

	return {
		singleLabel: '',
		tags,
		collapsed: Math.max(0, displayKeys.length - visibleCount),
		displayCount: displayKeys.length,
		totalCheckedCount: selectedKeys.length
	}
}

/**
 * 多选触发框移除单个标签：
 * - checkStrictly 为 true：仅移除目标节点自身
 * - checkStrictly 为 false（联动）：移除目标节点、其所有未禁用后代及祖先残留 key，
 *   再经 buildCheckStateMap 重算完全勾选集合，确保不残留脏父 key
 */
export function removeTreeSelectTag(
	currentKeys : string[],
	targetKey : string,
	index : TreeSelectIndex,
	selectableType : TreeSelectSelectableType = 'all',
	checkStrictly : boolean = false,
	fallbackRawMap? : Map<string, TreeSelectKey>
) : TreeSelectRemoveResult {
	if (currentKeys.length == 0) {
		return { changed: false, keys: [], rawKeys: [] }
	}

	const hasData = index.items.length > 0
	if (!hasData) {
		const filtered = currentKeys.filter((k) => k !== targetKey)
		if (filtered.length == currentKeys.length) {
			return {
				changed: false,
				keys: currentKeys.slice(),
				rawKeys: currentKeys.map((k) => toTreeSelectRawKey(k, index, fallbackRawMap))
			}
		}
		return {
			changed: true,
			keys: filtered,
			rawKeys: filtered.map((k) => toTreeSelectRawKey(k, index, fallbackRawMap))
		}
	}

	if (isTreeSelectKeyDisabled(targetKey, index, true, checkStrictly)) {
		return {
			changed: false,
			keys: currentKeys.slice(),
			rawKeys: currentKeys.map((k) => toTreeSelectRawKey(k, index, fallbackRawMap))
		}
	}

	const set = new Set<string>(currentKeys)
	if (checkStrictly) {
		if (!set.has(targetKey)) {
			return {
				changed: false,
				keys: currentKeys.slice(),
				rawKeys: currentKeys.map((k) => toTreeSelectRawKey(k, index, fallbackRawMap))
			}
		}
		set.delete(targetKey)
	} else {
		const targetItem = index.itemMap.get(targetKey)
		const targetInfo = index.infoMap.get(targetKey)
		if (targetItem != null) {
			const toRemove : string[] = []
			collectSelfAndDescendantKeys(
				targetItem.node,
				index.accessors.getNodeKey,
				index.accessors.getChildren,
				index.accessors.isDisabled,
				toRemove
			)
			for (let i = 0; i < toRemove.length; i++) {
				set.delete(toRemove[i])
			}
		} else {
			set.delete(targetKey)
		}
		if (targetInfo != null) {
			for (let i = 0; i < targetInfo.parentKeys.length; i++) {
				set.delete(targetInfo.parentKeys[i])
			}
		}
	}

	const nextKeys = collectFullyCheckedKeys(index, Array.from(set), selectableType, checkStrictly)
	const changed = nextKeys.length != currentKeys.length || nextKeys.some((k, idx) => k !== currentKeys[idx])
	return {
		changed,
		keys: nextKeys,
		rawKeys: nextKeys.map((k) => toTreeSelectRawKey(k, index, fallbackRawMap))
	}
}

/** 构造对外事件与查询使用的完整 TreeSelectPayload */
export function buildTreeSelectPayload(
	selectedKeys : string[],
	index : TreeSelectIndex,
	options : {
		multiple : boolean
		selectableType : TreeSelectSelectableType
		checkStrictly : boolean
		pathSeparator : string
		fallbackRawMap? : Map<string, TreeSelectKey>
	}
) : TreeSelectPayload {
	const sep = resolvePathSeparator(options.pathSeparator)
	const keys : TreeSelectKey[] = []
	const labels : string[] = []
	const paths : string[] = []
	const nodes : TreeSelectNodeInfo[] = []

	for (let i = 0; i < selectedKeys.length; i++) {
		const key = selectedKeys[i]
		const rawKey = toTreeSelectRawKey(key, index, options.fallbackRawMap)
		const info = index.infoMap.get(key)
		keys.push(rawKey)
		if (info != null) {
			labels.push(info.label)
			paths.push(info.pathLabels.join(sep))
			nodes.push(info)
		} else {
			labels.push(String(rawKey))
			paths.push(String(rawKey))
		}
	}

	const indeterminateStrKeys = options.multiple
		? collectIndeterminateKeys(index, selectedKeys, options.selectableType, options.checkStrictly)
		: []
	const indeterminateKeys : TreeSelectKey[] = []
	const indeterminateNodes : TreeSelectNodeInfo[] = []
	for (let i = 0; i < indeterminateStrKeys.length; i++) {
		const key = indeterminateStrKeys[i]
		indeterminateKeys.push(toTreeSelectRawKey(key, index, options.fallbackRawMap))
		const info = index.infoMap.get(key)
		if (info != null) {
			indeterminateNodes.push(info)
		}
	}

	const value : TreeSelectModelValue = options.multiple
		? keys.slice()
		: (keys.length > 0 ? keys[0] : null)

	return {
		value,
		keys,
		labels,
		paths,
		nodes,
		indeterminateKeys,
		indeterminateNodes
	}
}

/** 合并已选节点的所有祖先 key，供弹窗打开时自动展开至已选分支 */
export function computeAutoExpandKeys(
	selectedKeys : string[],
	index : TreeSelectIndex,
	baseExpandedKeys : (string | number)[] = []
) : TreeSelectKey[] {
	const seen = new Set<string>()
	const result : TreeSelectKey[] = []

	for (let i = 0; i < baseExpandedKeys.length; i++) {
		const raw = baseExpandedKeys[i]
		if (raw == null || raw === '') continue
		const str = String(raw)
		if (seen.has(str)) continue
		seen.add(str)
		result.push(toTreeSelectRawKey(str, index))
	}

	for (let i = 0; i < selectedKeys.length; i++) {
		const info = index.infoMap.get(selectedKeys[i])
		if (info == null) continue
		for (let j = 0; j < info.parentKeys.length; j++) {
			const parentKey = info.parentKeys[j]
			if (seen.has(parentKey)) continue
			seen.add(parentKey)
			result.push(toTreeSelectRawKey(parentKey, index))
		}
	}

	return result
}

/** 构建 modelValue 内容签名，用于精准判断值变更与自回流过滤 */
export function buildTreeSelectValueSignature(value : TreeSelectModelValue, multiple : boolean) : string {
	if (multiple) {
		if (!Array.isArray(value)) return 'M:'
		return 'M:' + value.map((item) => `${typeof item}:${String(item)}`).join('\u0001')
	}
	if (value == null || value === '' || Array.isArray(value)) {
		return 'S:'
	}
	return `S:${typeof value}:${String(value)}`
}
