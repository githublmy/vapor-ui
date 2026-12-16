/**
 * vp-picker 滚轮选择器类型定义
 */

/** 单个选项值类型 */
export type PickerValue = string | number

/** 选项对象形态（支持通过 labelKey / valueKey / childrenKey 自定义字段名） */
export type PickerOption = {
	label? : string
	value? : PickerValue
	disabled? : boolean
	children? : PickerColumnItem[]
	[key : string] : any
}

/** 单个列元素：可以是字符串、数字或选项对象 */
export type PickerColumnItem = string | number | PickerOption

/** 列模式：单列 / 多列 / 级联 */
export type PickerColumnsMode = 'single' | 'multi' | 'cascade'

/** 归一化后的内部选项结构 */
export type NormalizedPickerOption = {
	label : string
	value : PickerValue
	disabled : boolean
	children : PickerColumnItem[]
	raw : PickerColumnItem
}

/** 字段映射配置 */
export type PickerFieldKeys = {
	labelKey : string
	valueKey : string
	childrenKey : string
}

/** 确认或变更事件载荷 */
export type PickerPayload = {
	/** 单列模式为单个值，多列/级联模式为值数组 */
	value : PickerValue | PickerValue[] | null
	/** 各列选中值数组 */
	values : PickerValue[]
	/** 各列选中下标数组 */
	indexes : number[]
	/** 各列选中原始选项数组 */
	options : NormalizedPickerOption[]
}
