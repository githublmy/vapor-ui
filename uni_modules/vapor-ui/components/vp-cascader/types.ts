/**
 * vp-cascader 级联选择器类型定义
 */

export type CascaderValue = string | number

export type CascaderModelValue = CascaderValue | CascaderValue[] | null

export type CascaderOption = Record<string, any>

export type CascaderFieldKeys = {
	labelKey : string
	valueKey : string
	childrenKey : string
	disabledKey : string
	leafKey : string
	descKey : string
}

export type CascaderNormalizedNode = {
	label : string
	value : CascaderValue
	desc : string
	disabled : boolean
	isLeaf : boolean
	hasLoadedChildren : boolean
	children : CascaderNormalizedNode[]
	raw : CascaderOption
}

export type CascaderTab = {
	level : number
	title : string
	isPlaceholder : boolean
	selected : CascaderNormalizedNode | null
	options : CascaderNormalizedNode[]
	loading : boolean
	error : boolean
}

export type CascaderChangeEvent = {
	value : CascaderValue
	tabIndex : number
	selectedOptions : CascaderOption[]
	values : CascaderValue[]
	labels : string[]
}

export type CascaderFinishEvent = {
	value : CascaderValue | CascaderValue[]
	values : CascaderValue[]
	selectedOptions : CascaderOption[]
	labels : string[]
}

export type CascaderLazyLoader = (
	node : CascaderOption,
	level : number
) => Promise<CascaderOption[]>

export type CascaderInstance = {
	/** 清空当前选中的临时路径并回到第一级 */
	reset : () => void
}
