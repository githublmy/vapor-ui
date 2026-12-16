/**
 * vp-action-sheet 动作面板类型定义
 */

/** 选项语义色 */
export type ActionSheetItemType = 'default' | 'primary' | 'danger' | 'warning'

/** 单条动作项配置 */
export type ActionSheetItem = {
	/** 选项标题 */
	name : string
	/** 选项二级说明文字 */
	subname? : string
	/** 可选业务值 */
	value? : string | number
	/** 语义色类型 */
	type? : ActionSheetItemType
	/** 自定义文字颜色，优先级高于 type */
	color? : string
	/** 左侧图标名称，取自 vp-icon */
	icon? : string
	/** 是否禁用 */
	disabled? : boolean
	/** 是否加载中 */
	loading? : boolean
}
