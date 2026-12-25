/** 数字键盘主题布局：default（3 列经典）/ custom（4 列右侧删除+完成） */
export type NumberKeyboardTheme = 'default' | 'custom'

/** 数字键盘预设模式：number（纯数字）/ digit（小数金额）/ idcard（身份证） */
export type NumberKeyboardMode = 'number' | 'digit' | 'idcard'

/** 单个按键描述 */
export type NumberKeyboardKey = {
	/** 显示文案（图标类按键可为空） */
	text : string
	/** 按键类型 */
	type : 'digit' | 'extra' | 'delete' | 'hide' | 'empty'
	/** 值（输入型按键有效） */
	value : string
	/** 占宽权重（1 或 2 或 3，用于 custom 布局底行跨列） */
	span : number
}
