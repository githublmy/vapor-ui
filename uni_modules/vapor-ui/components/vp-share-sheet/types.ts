/** 分享渠道预设图标键名 */
export type ShareSheetPresetIcon =
	| 'wechat'
	| 'moments'
	| 'qq'
	| 'weibo'
	| 'link'
	| 'poster'
	| 'qrcode'
	| 'download'
	| 'more'

/** 单个分享渠道选项 */
export type ShareSheetOption = {
	/** 渠道名称 */
	name : string
	/** 业务标识值 */
	value? : string | number
	/** 名称下方简短说明 */
	description? : string
	/** 内置预设键名（wechat / moments / qq / weibo / link / poster / qrcode / download / more）或任意 vp-icon 图标名 */
	icon? : ShareSheetPresetIcon | string
	/** 自定义图片地址，传入后优先替代图标 */
	image? : string
	/** 自定义图标颜色 */
	iconColor? : string
	/** 自定义圆形图标底块颜色（支持纯色或三参数线性渐变） */
	bgColor? : string
	/** 是否禁用 */
	disabled? : boolean
	/** 右上角徽标（如 "推荐" / "Hot" / 数字） */
	badge? : string | number
	/** 微信小程序端透传 button 的 open-type（如 "share" 直接唤起转发） */
	openType? : string
	/** 业务扩展字段 */
	[key : string] : any
}

/** 选项输入：支持一维单行或二维多行分组 */
export type ShareSheetOptionsInput = ShareSheetOption[] | ShareSheetOption[][]

/** 解析后的单渠道图标视觉配置 */
export type ResolvedShareSheetVisual = {
	image : string
	iconName : string
	iconColor : string
	bgColor : string
	isPreset : boolean
}
