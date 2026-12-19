/**
 * vp-tree 纯逻辑工具
 *
 * 这里的函数只做「数据 -> 数据」的计算，不依赖 Vue 响应式、不碰视图层，
 * 因此可以单独做单元测试；组件文件只保留状态、事件与 list-view 渲染。
 *
 * 约定：
 *   - 节点字段解析由组件传入的 getNodeKey / getLabel / getChildren / isDisabled 决定，
 *     工具函数不关心用户数据的具体结构；
 *   - 内部统一用字符串 key 做索引，原始类型还原由组件负责。
 */

/** { node, children } 结构的中间形态 */
export type TreeItem = {
	node : any
	children : TreeItem[]
}

/** 递归拍平时的父级上下文 */
export type TreeParentCtx = {
	labels : string[]
	keys : string[]
	node : any
}

/** 由父级上下文 + 当前节点推导出的层级路径信息 */
export type TreePathInfo = {
	path : string
	pathLabels : string[]
	pathKeys : string[]
	parentKey : string
	parentKeys : string[]
	parentLabel : string
	parentPath : string
}

/** 单个节点的勾选状态 */
export type TreeCheckState = {
	checked : boolean
	indeterminate : boolean
}

/** 关键字命中后拆分的三段文本 */
export type TreeMatch = {
	before : string
	match : string
	after : string
}

/** 关键字多次命中拆分后的文本片段 */
export type TreeLabelSegment = {
	text : string
	match : boolean
}

/**
 * 把原始节点数组转成 { node, children } 结构的统一中间形态
 *
 * 只递归一次，后续的索引、拍平、勾选推导都复用同一份结构。
 */
export function toItems(nodes : any[], getChildren : (node : any) => any[], ancestors : Set<any> = new Set<any>()) : TreeItem[] {
	const items : TreeItem[] = []
	for (const node of nodes) {
		if (node == null || ancestors.has(node)) {
			continue
		}
		ancestors.add(node)
		const children = toItems(getChildren(node), getChildren, ancestors)
		ancestors.delete(node)
		items.push({
			node : node,
			children : children
		})
	}
	return items
}

function collectParentKeysInto(
	nodes : any[],
	getNodeKey : (node : any) => string,
	getChildren : (node : any) => any[],
	keys : string[],
	ancestors : Set<any>
) : void {
	for (const node of nodes) {
		if (node == null || ancestors.has(node)) {
			continue
		}
		const children = getChildren(node)
		if (children.length > 0) {
			keys.push(getNodeKey(node))
			ancestors.add(node)
			collectParentKeysInto(children, getNodeKey, getChildren, keys, ancestors)
			ancestors.delete(node)
		}
	}
}

/** 收集所有父节点（含有子节点的节点）的 key */
export function collectParentKeys(
	nodes : any[],
	getNodeKey : (node : any) => string,
	getChildren : (node : any) => any[]
) : string[] {
	const keys : string[] = []
	collectParentKeysInto(nodes, getNodeKey, getChildren, keys, new Set<any>())
	return keys
}

/**
 * 按层级上限收集需要展开的节点 key
 *
 * @param maxLevel 层级上限，0 表示不限制（展开全部）
 * @param currentLevel 当前层级，根节点为 1
 */
export function collectExpandKeysByLevel(
	nodes : any[],
	getNodeKey : (node : any) => string,
	getChildren : (node : any) => any[],
	maxLevel : number,
	currentLevel : number,
	keys : string[],
	ancestors : Set<any> = new Set<any>()
) : void {
	for (const node of nodes) {
		if (node == null || ancestors.has(node)) {
			continue
		}
		const children = getChildren(node)
		if (children.length === 0) {
			continue
		}
		// maxLevel <= 0 时不限制层级，展开全部
		if (maxLevel <= 0 || currentLevel <= maxLevel) {
			keys.push(getNodeKey(node))
			ancestors.add(node)
			collectExpandKeysByLevel(children, getNodeKey, getChildren, maxLevel, currentLevel + 1, keys, ancestors)
			ancestors.delete(node)
		}
	}
}

/** 计算默认展开的节点 key 列表（defaultExpandAll 为 true 时使用） */
export function computeDefaultExpandKeys(
	nodes : any[],
	getNodeKey : (node : any) => string,
	getChildren : (node : any) => any[],
	maxLevel : number
) : string[] {
	const keys : string[] = []
	collectExpandKeysByLevel(nodes, getNodeKey, getChildren, maxLevel, 1, keys, new Set<any>())
	return keys
}

/**
 * 收集节点自身及全部后代的 key
 *
 * 禁用的节点会被跳过：禁用节点不参与勾选，勾选父节点时不应把它一起勾上。
 */
export function collectSelfAndDescendantKeys(
	node : any,
	getNodeKey : (node : any) => string,
	getChildren : (node : any) => any[],
	isDisabled : (node : any) => boolean,
	keys : string[],
	ancestors : Set<any> = new Set<any>()
) : void {
	if (node == null || isDisabled(node) || ancestors.has(node)) {
		return
	}
	keys.push(getNodeKey(node))
	ancestors.add(node)
	const children = getChildren(node)
	for (const child of children) {
		collectSelfAndDescendantKeys(child, getNodeKey, getChildren, isDisabled, keys, ancestors)
	}
	ancestors.delete(node)
}

/**
 * 计算整棵树的勾选状态
 *
 * 联动模式（checkStrictly 为 false）：
 * 叶子节点直接看是否在 checkedKeys 中；父节点由所有「未被禁用」的子节点自底向上推导：
 * 全部勾选才算勾选，部分勾选为半选。禁用的子节点不参与推导，
 * 否则父节点会因为存在永远勾不上的禁用子节点而一直停在半选态；
 * 禁用父节点会向后代继承禁用态。
 *
 * 严格不联动模式（checkStrictly 为 true，与 Element Plus 一致）：
 * 父子节点互不关联，所有节点仅按自身是否禁用及是否在 checkedKeys 中判定，
 * 禁用仅作用于节点自身（不向子节点继承），indeterminate 恒为 false。
 */
export function buildCheckStateMap(
	items : TreeItem[],
	getNodeKey : (node : any) => string,
	isDisabled : (node : any) => boolean,
	checkedKeys : string[],
	checkStrictly : boolean = false
) : Map<string, TreeCheckState> {
	const map = new Map<string, TreeCheckState>()
	// 用 Set 做存在性查找，避免逐节点 indexOf 造成的 O(n²)
	const checked = new Set<string>(checkedKeys)

	if (checkStrictly) {
		function buildStrict(nodes : TreeItem[]) : void {
			for (const item of nodes) {
				const key = getNodeKey(item.node)
				const disabled = isDisabled(item.node)
				map.set(key, {
					checked : !disabled && checked.has(key),
					indeterminate : false
				})
				if (item.children.length > 0) {
					buildStrict(item.children)
				}
			}
		}
		buildStrict(items)
		return map
	}

	function build(nodes : TreeItem[], ancestorDisabled : boolean) : void {
		for (const item of nodes) {
			const key = getNodeKey(item.node)
			const disabled = ancestorDisabled || isDisabled(item.node)
			if (item.children.length === 0) {
				map.set(key, {
					checked : !disabled && checked.has(key),
					indeterminate : false
				})
				continue
			}
			build(item.children, disabled)
			if (disabled) {
				// 禁用父节点及其后代均不参与勾选推导，避免出现无法被父级取消的孤立勾选态
				map.set(key, {
					checked : false,
					indeterminate : false
				})
				continue
			}
			let enabledCount = 0
			let allChecked = true
			let anyChecked = false
			for (const child of item.children) {
				// 禁用的子节点不参与父节点勾选状态的推导
				if (isDisabled(child.node)) {
					continue
				}
				enabledCount++
				const state = map.get(getNodeKey(child.node))
				if (state == null || !state.checked) {
					allChecked = false
				}
				if (state != null && (state.checked || state.indeterminate)) {
					anyChecked = true
				}
			}
			if (enabledCount === 0) {
				// 所有子节点均禁用时，禁止空循环默认 allChecked = true，退回节点自身勾选状态
				map.set(key, {
					checked : checked.has(key),
					indeterminate : false
				})
				continue
			}
			map.set(key, {
				checked : allChecked,
				indeterminate : anyChecked && !allChecked
			})
		}
	}

	build(items, false)
	return map
}

/** 搜索裁剪：只保留命中节点及其祖先链 */
export function filterItems(
	items : TreeItem[],
	getLabel : (node : any) => string,
	keyword : string
) : TreeItem[] {
	const result : TreeItem[] = []
	for (const item of items) {
		const children = filterItems(item.children, getLabel, keyword)
		const hit = getLabel(item.node).toLowerCase().indexOf(keyword) >= 0
		if (hit || children.length > 0) {
			result.push({
				node : item.node,
				children : children
			})
		}
	}
	return result
}

/**
 * 根据父级上下文推导当前节点的完整路径与父级信息
 *
 * buildIndex（全树索引）与 walk（可见行拍平）共用，避免两处各写一遍。
 */
export function buildPathInfo(parentCtx : TreeParentCtx, key : string, label : string) : TreePathInfo {
	const pathLabels = parentCtx.labels.concat([label])
	const pathKeys = parentCtx.keys.concat([key])
	const parentKeys = parentCtx.keys.slice()
	const parentKey = parentKeys.length > 0 ? parentKeys[parentKeys.length - 1] : ''
	const parentLabel = parentCtx.labels.length > 0 ? parentCtx.labels[parentCtx.labels.length - 1] : ''
	return {
		path : pathLabels.join(' / '),
		pathLabels : pathLabels,
		pathKeys : pathKeys,
		parentKey : parentKey,
		parentKeys : parentKeys,
		parentLabel : parentLabel,
		parentPath : parentCtx.labels.length > 0 ? parentCtx.labels.join(' / ') : ''
	}
}

/** 把命中关键字前后的文本拆开，供高亮渲染；未命中时 match 为空串 */
export function splitLabelByKeyword(label : string, keyword : string) : TreeMatch {
	if (keyword === '') {
		return { before : label, match : '', after : '' }
	}
	const index = label.toLowerCase().indexOf(keyword)
	if (index < 0) {
		return { before : label, match : '', after : '' }
	}
	return {
		before : label.substring(0, index),
		match : label.substring(index, index + keyword.length),
		after : label.substring(index + keyword.length)
	}
}

/** 把节点文本按关键字所有命中位置拆成片段，支持同一节点多次高亮 */
export function splitLabelSegments(label : string, keyword : string) : TreeLabelSegment[] {
	if (keyword === '' || label === '') {
		return [{ text : label, match : false }]
	}
	const lowerLabel = label.toLowerCase()
	const lowerKeyword = keyword.toLowerCase()
	const keyLen = lowerKeyword.length
	if (keyLen === 0) {
		return [{ text : label, match : false }]
	}
	const segments : TreeLabelSegment[] = []
	let start = 0
	let index = lowerLabel.indexOf(lowerKeyword, start)
	if (index < 0) {
		return [{ text : label, match : false }]
	}
	while (index >= 0) {
		if (index > start) {
			segments.push({ text : label.substring(start, index), match : false })
		}
		segments.push({ text : label.substring(index, index + keyLen), match : true })
		start = index + keyLen
		index = lowerLabel.indexOf(lowerKeyword, start)
	}
	if (start < label.length) {
		segments.push({ text : label.substring(start), match : false })
	}
	return segments
}

/**
 * 十六进制颜色转 rgba，用于生成主题色的浅色背景
 *
 * 支持 #RGB / #RRGGBB；非法输入返回空串，调用方应跳过该样式，
 * 交给样式表里的默认值处理。
 */
export function withAlpha(color : string, alpha : number) : string {
	let hex = String(color).trim()
	if (hex.charAt(0) != '#') {
		return ''
	}
	hex = hex.substring(1)
	if (hex.length == 3) {
		hex = hex.charAt(0) + hex.charAt(0) + hex.charAt(1) + hex.charAt(1)
			+ hex.charAt(2) + hex.charAt(2)
	}
	if (hex.length != 6) {
		return ''
	}
	const r = parseInt(hex.substring(0, 2), 16)
	const g = parseInt(hex.substring(2, 4), 16)
	const b = parseInt(hex.substring(4, 6), 16)
	if (isNaN(r) || isNaN(g) || isNaN(b)) {
		return ''
	}
	return 'rgba(' + r + ', ' + g + ', ' + b + ', ' + alpha + ')'
}
