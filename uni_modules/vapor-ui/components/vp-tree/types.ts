/**
 * vp-tree 树形视图类型定义
 * 供组件自身、纯逻辑模块（tree-utils.ts）与业务页面复用
 */

/** 树节点原始对象，节点结构由使用方决定（默认 { id, label, children, disabled }） */
export type TreeNode = any

/** 节点字段映射：字符串为属性名，函数为取值逻辑 */
export type TreePropsConfig = {
	key? : string | ((node : TreeNode) => any)
	label? : string | ((node : TreeNode) => string)
	children? : string | ((node : TreeNode) => any[])
	disabled? : string | ((node : TreeNode) => boolean)
}

/** { node, children } 结构的中间形态 */
export type TreeItem = {
	node : TreeNode
	children : TreeItem[]
}

/** 递归拍平时的父级上下文 */
export type TreeParentCtx = {
	labels : string[]
	keys : string[]
	node : TreeNode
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

/** 节点完整信息：事件参数与查询方法返回结构一致 */
export type TreeNodeInfo = {
	key : string
	rawKey? : any
	label : string
	node : TreeNode
	level : number
	path : string
	pathLabels : string[]
	pathKeys : string[]
	parentKey : string
	parentKeys : string[]
	parentLabel : string
	parentPath : string
	parentNode : TreeNode
}

/** 全树预构建索引（与勾选态解耦） */
export type TreeIndex = {
	infoMap : Map<string, TreeNodeInfo>
	itemMap : Map<string, TreeItem>
	disabledMap : Map<string, boolean>
	selfDisabledMap : Map<string, boolean>
	hasChildrenMap : Map<string, boolean>
}

/** 勾选事件参数；checkedKeys 为对外输出的 key 列表（还原节点原始 key 类型，与 v-model 一致） */
export type TreeCheckEvent = TreeNodeInfo & {
	checked : boolean
	checkedKeys : any[]
}

/** 展开事件参数（expandAll / collapseAll 时仅包含 key、expanded、expandedKeys） */
export type TreeExpandEvent = {
	key : string
	expanded : boolean
	/** 对外输出的已展开 key 列表（还原节点原始 key 类型） */
	expandedKeys : any[]
	label? : string
	level? : number
	path? : string
	pathLabels? : string[]
	pathKeys? : string[]
	parentKey? : string
	parentKeys? : string[]
	parentLabel? : string
	parentPath? : string
	parentNode? : TreeNode
}

/** v-model 绑定值：单选为节点 key，多选为 key 数组 */
export type TreeModelValue = string | number | (string | number)[] | null

/** 节点可选策略：全部节点可选 / 只可选叶子节点 */
export type VpTreeSelectableType = 'all' | 'leaf'

/** 拍平后的可见行 */
export type TreeRow = {
	key : string
	label : string
	node : TreeNode
	level : number
	hasChildren : boolean
	expanded : boolean
	checked : boolean
	indeterminate : boolean
	selected : boolean
	disabled : boolean
	selectable : boolean
	path : string
	pathLabels : string[]
	pathKeys : string[]
	parentKey : string
	parentKeys : string[]
	parentLabel : string
	parentPath : string
	parentNode : TreeNode
	hasMatch : boolean
	segments : TreeLabelSegment[]
	rowStyle : any
}
