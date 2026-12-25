/** 分段控制器尺寸档位 */
export type SegmentedSize = 'small' | 'medium' | 'large'

/** 分段选项原始定义 */
export type SegmentedOption = {
	label? : string
	value : string | number
	icon? : string
	disabled? : boolean
	badge? : string | number
	dot? : boolean
}

/** 支持简写 string / number 或完整对象 */
export type SegmentedOptionInput = string | number | SegmentedOption

/** 归一化后的分段选项 */
export type NormalizedSegmentedOption = {
	label : string
	value : string | number
	icon : string
	disabled : boolean
	badge : string | number
	dot : boolean
}

/** 切换前拦截钩子：返回 false 或 Promise<false>（或 reject）时阻止切换 */
export type SegmentedBeforeChange = (
	value : string | number,
	option : NormalizedSegmentedOption
) => boolean | Promise<boolean>
