/**
 * vp-slider 滑块组件类型定义
 */

/** 滑块尺寸档位 */
export type SliderSize = 'mini' | 'small' | 'medium' | 'large'

/** 区间模式值：[起点值, 终点值] */
export type SliderRangeValue = [number, number]

/** 绑定值：单滑块为 number，区间模式为 [number, number] */
export type SliderValue = number | SliderRangeValue

/** 气泡提示展示策略：boolean（true=dragging, false=never）或显式枚举 */
export type SliderTooltipMode = boolean | 'dragging' | 'always' | 'never'

/** 单个刻度标注配置对象 */
export type SliderMarkConfig = {
	/** 展示文案 */
	label : string
	/** 自定义文字颜色，留空跟随默认 / 激活色 */
	color? : string
}

/** 刻度标注表：键为数值，值为文案或配置对象 */
export type SliderMarks = Record<string, string | SliderMarkConfig>

/** 归一化后的刻度标注点 */
export type SliderMarkPoint = {
	/** 刻度数值 */
	value : number
	/** 展示文案 */
	label : string
	/** 自定义文字颜色，空串表示跟随默认色 */
	color : string
	/** 在轨道上的位置比例（0~1） */
	ratio : number
	/** 是否落在当前选中范围内 */
	active : boolean
}

/** 归一化后的步长间断点 */
export type SliderStopPoint = {
	/** 间断点数值 */
	value : number
	/** 在轨道上的位置比例（0~1） */
	ratio : number
	/** 是否落在当前选中范围内 */
	active : boolean
}

/** 归一化后的范围与步长边界 */
export type SliderBounds = {
	min : number
	max : number
	step : number
	/** 有效计算精度（覆盖 min / max / step 的最大小数位，最多 10 位） */
	precision : number
}

/** 自定义气泡与末端数值格式化函数 */
export type SliderFormatTooltip = (value : number) => string

/** 轨道测量矩形 */
export type SliderRailRect = {
	left : number
	top : number
	width : number
	height : number
}

/** vp-slider 实例对外暴露方法 */
export type SliderInstance = {
	/** 手动重新测量轨道几何尺寸 */
	measure : () => Promise<SliderRailRect | null>
}
