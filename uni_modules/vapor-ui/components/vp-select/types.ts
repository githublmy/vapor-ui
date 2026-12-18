/**
 * vp-select 下拉选择器类型定义
 */

/** 单个选项的业务值类型：支持字符串与有限数字（0 与 '0' 严格区分） */
export type SelectValue = string | number

/** v-model 绑定值类型：单选为单值或 null，多选为值数组 */
export type SelectModelValue = SelectValue | SelectValue[] | null

/** 筛选模式：none 关闭搜索 / local 本地筛选 / remote 远程搜索与分页 */
export type SelectFilterMode = 'none' | 'local' | 'remote'

/** 尺寸档位，与 vp-input 保持一致 */
export type SelectSize = 'mini' | 'small' | 'medium' | 'large'

/** 外观样式，与 vp-input 保持一致 */
export type SelectVariant = 'outlined' | 'filled' | 'underline' | 'none'

/** 触发框内容水平对齐方式，与 vp-input 保持一致 */
export type SelectAlign = 'left' | 'center' | 'right'

/** 原始选项项（支持对象或字符串/数字简写） */
export type SelectOption = Record<string, any> | SelectValue

/** 归一化后的选项对象 */
export type SelectNormalizedOption = {
	label : string
	value : SelectValue
	disabled : boolean
	raw : any
}

/** 渲染列表行对象 */
export type SelectOptionRow = SelectNormalizedOption & {
	id : string
	selected : boolean
}

/** 多选触发框内展示的已选标签项 */
export type SelectTagItem = {
	id : string
	value : SelectValue
	label : string
	disabled : boolean
}

/** 选项禁用判定：字段名字符串，或返回布尔值的函数 (item, index) => boolean */
export type SelectDisabledResolver = string | ((item : any, index : number) => boolean)

/** 字段键名映射 */
export type SelectFieldKeys = {
	labelKey : string
	valueKey : string
	disabledKey : SelectDisabledResolver
}

/** 触发框矩形区域（相对视口，单位 px） */
export type SelectAnchorRect = {
	left : number
	top : number
	width : number
	height : number
}

/** 视口尺寸与安全留白（单位 px） */
export type SelectViewportInfo = {
	width : number
	height : number
	safeTop : number
	safeBottom : number
}

/** 下拉面板与遮罩几何信息 */
export type SelectLayerGeometry = {
	/** 是否向上展开 */
	above : boolean
	/** 列表区最大可用高度（px） */
	limit : number
	/** 全屏遮罩层级 */
	maskZIndex : number
	/** 面板样式对象 */
	panel : {
		left : string
		width : string
		top? : string
		bottom? : string
		zIndex : number
	}
}
