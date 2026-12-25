/**
 * vp-code-input 验证码 / 密码格输入框类型定义
 */

/** 外观模式：独立方框 / 底部横线 / 浅灰填充块 */
export type CodeInputMode = 'box' | 'underline' | 'filled'

/** 输入字符类型约束 */
export type CodeInputType = 'number' | 'text' | 'alphanumeric'

/** 尺寸档位 */
export type CodeInputSize = 'small' | 'medium' | 'large'

/** 单格渲染模型 */
export type CodeInputCell = {
	/** 0-based 序号 */
	index : number
	/** 实际字符（未输入为空串） */
	char : string
	/** 展示文本（开启 mask 且自定义 maskChar 时为 maskChar；默认圆点掩码时为空串并由 showDot 控制） */
	displayChar : string
	/** 是否渲染默认圆点掩码 */
	showDot : boolean
	/** 是否已填充 */
	filled : boolean
	/** 是否为当前激活格 */
	active : boolean
	/** 是否展示闪烁光标 */
	showCursor : boolean
	/** 是否为首格 / 末格（连体模式用于外侧圆角与边线去重） */
	isFirst : boolean
	isLast : boolean
}

/** 组件实例暴露方法 */
export type CodeInputInstance = {
	focus : () => void
	blur : () => void
	clear : () => void
}
