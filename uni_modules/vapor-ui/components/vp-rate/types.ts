/**
 * vp-rate 评分组件类型定义
 */

/** 评分预设尺寸档位 */
export type RateSizePreset = 'mini' | 'small' | 'medium' | 'large'

/** 评分尺寸（预设档位或自定义数值/长度串） */
export type RateSize = RateSizePreset | number | string

/** 分级颜色映射：按区间数组或阈值对象 */
export type RateColors = string[] | Record<number, string>

/** 单颗星渲染描述符 */
export type RateStarItem = {
	/** 1-based 序号（1..count） */
	index : number
	/** 激活填充比例（0 ~ 100） */
	fillPercent : number
	/** 是否处于完整或部分激活态 */
	active : boolean
}
