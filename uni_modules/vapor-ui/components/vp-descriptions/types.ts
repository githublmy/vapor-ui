import type { InjectionKey } from 'vue'

/** 标签与值的排布方向 */
export type DescriptionsDirection = 'horizontal' | 'vertical'

/** 尺寸密度档位 */
export type DescriptionsSize = 'small' | 'medium' | 'large'

/** 文本对齐方式 */
export type DescriptionsAlign = 'left' | 'center' | 'right'

/** 数据驱动模式的单条描述项配置 */
export type DescriptionsItemOption = {
	/** 唯一键（可选） */
	key? : string | number
	/** 标签名 */
	label : string
	/** 展示值（null / undefined / 空白串留空展示，0 / false 正常展示） */
	value? : string | number | boolean | null
	/** 占据列数（默认 1） */
	span? : number
	/** 水平模式下单项覆盖标签宽度 */
	labelWidth? : number | string
	/** 单项覆盖标签对齐 */
	labelAlign? : DescriptionsAlign | ''
	/** 单项覆盖内容对齐 */
	contentAlign? : DescriptionsAlign | ''
	/** 业务扩展字段 */
	[key : string] : any
}

/** 网格排布后的单项布局结果 */
export type DescriptionsCellLayout = {
	index : number
	rowIndex : number
	colStart : number
	effectiveSpan : number
	widthPercent : number
	isRowEnd : boolean
	isLastRow : boolean
}

/** 注册到父容器的子项跨度记录 */
export type DescriptionsItemRecord = {
	uid : number
	span : number
	order? : number
}

/** vp-descriptions 提供给 vp-descriptions-item 的上下文 */
export type DescriptionsContext = {
	createUid() : number
	registerItem(uid : number, span : number, order? : number) : void
	unregisterItem(uid : number) : void
	getItemLayout(uid : number) : DescriptionsCellLayout
	getColumn() : number
	getDirection() : DescriptionsDirection
	getBorder() : boolean
	getSize() : DescriptionsSize
	getColon() : boolean
	getLabelWidth() : string
	getLabelAlign() : DescriptionsAlign
	getContentAlign() : DescriptionsAlign
}

export const VAPOR_DESCRIPTIONS_KEY : InjectionKey<DescriptionsContext> = Symbol('vp-descriptions')
