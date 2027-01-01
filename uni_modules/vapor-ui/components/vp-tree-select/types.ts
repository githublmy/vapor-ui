/**
 * vp-tree-select 树形选择器公共类型定义
 */

/** 节点唯一标识（支持字符串与数字，严格保留原始类型） */
export type TreeSelectKey = string | number

/** v-model 绑定值：单选为节点 key 或 null，多选为 key 数组 */
export type TreeSelectModelValue = TreeSelectKey | TreeSelectKey[] | null

/** 树节点原始对象（结构由业务方定义，默认 { id, label, children, disabled }） */
export type TreeSelectNode = any

/** 节点字段映射：字符串为属性名，函数为取值逻辑（与 vp-tree 的 treeProps 完全对齐） */
export type TreeSelectPropsConfig = {
	key? : string | ((node : TreeSelectNode) => any)
	label? : string | ((node : TreeSelectNode) => string)
	children? : string | ((node : TreeSelectNode) => any[])
	disabled? : string | ((node : TreeSelectNode) => boolean)
}

/** 可选节点策略：all 全部节点可选 / leaf 仅叶子节点可选 */
export type TreeSelectSelectableType = 'all' | 'leaf'

/** 多选回显策略：all 展示全部已选节点 / parent 父节点全选时合并仅展示父节点 / leaf 仅展示叶子节点 */
export type TreeSelectCheckedStrategy = 'all' | 'parent' | 'leaf'

/** 触发框尺寸档位（对齐 vp-input / vp-select） */
export type TreeSelectSize = 'mini' | 'small' | 'medium' | 'large'

/** 触发框外观变体（对齐 vp-input / vp-select） */
export type TreeSelectVariant = 'outlined' | 'filled' | 'underline' | 'none'

/** 触发框文本对齐方式 */
export type TreeSelectAlign = 'left' | 'center' | 'right'

/** 弹层弹出方向 */
export type TreeSelectPopupPosition = 'bottom' | 'right' | 'left' | 'center'

/** 单个节点的完整上下文信息（与 vp-tree 的 TreeNodeInfo 保持一致） */
export type TreeSelectNodeInfo = {
	key : string
	rawKey : any
	label : string
	node : TreeSelectNode
	level : number
	path : string
	pathLabels : string[]
	pathKeys : string[]
	parentKey : string
	parentKeys : string[]
	parentLabel : string
	parentPath : string
	parentNode : TreeSelectNode
}

/** 多选触发框中单个已选标签数据 */
export type TreeSelectTagItem = {
	key : string
	rawKey : TreeSelectKey
	label : string
	fullLabel : string
	disabled : boolean
	nodeInfo : TreeSelectNodeInfo | null
}

/** 选择结果完整载荷（用于 confirm / change 事件） */
export type TreeSelectPayload = {
	/** 绑定值：单选为原始 key 或 null，多选为原始 key 数组 */
	value : TreeSelectModelValue
	/** 已选节点原始 key 数组（按树序排列） */
	keys : TreeSelectKey[]
	/** 已选节点名称数组 */
	labels : string[]
	/** 已选节点完整路径数组（按 pathSeparator 拼接） */
	paths : string[]
	/** 已选节点完整信息数组 */
	nodes : TreeSelectNodeInfo[]
	/** 半选节点原始 key 数组（仅多选联动模式下有值） */
	indeterminateKeys : TreeSelectKey[]
	/** 半选节点完整信息数组 */
	indeterminateNodes : TreeSelectNodeInfo[]
}

/** 透传自 vp-tree 的勾选事件载荷 */
export type TreeSelectCheckEvent = TreeSelectNodeInfo & {
	checked : boolean
	checkedKeys : any[]
}

/** 透传自 vp-tree 的展开事件载荷 */
export type TreeSelectExpandEvent = {
	key : string
	expanded : boolean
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
	parentNode? : TreeSelectNode
}

/** vp-tree-select 实例对外暴露方法 */
export type TreeSelectInstance = {
	open : () => void
	close : () => void
	clear : () => void
	expandAll : () => void
	collapseAll : () => void
	getSelectedNode : () => TreeSelectNodeInfo | null
	getSelectedNodes : () => TreeSelectNodeInfo[]
	getIndeterminateKeys : () => TreeSelectKey[]
	getIndeterminateNodes : () => TreeSelectNodeInfo[]
}
