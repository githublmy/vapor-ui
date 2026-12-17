/**
 * vapor-ui 布局工具（vp-row / vp-col 共用）
 *
 * 单一来源：12 分栏的百分比表、栏数归一化、gutter 折半、provide/inject 键
 * 都放这里。row 与 col 各写一份会导致分栏精度或 gutter 计算分叉。
 */

import { normalizeSize } from './style'

/** vp-row 向 vp-col 传递 gutter 一半宽度的 inject key（字符串而非 Symbol，跨插件模块身份一致） */
export const VAPOR_LAYOUT_GUTTER_KEY = 'vaporLayoutGutterHalf'

/** vp-row 向 vp-col 提供的上下文：用方法按需读取最新值，避免注入 Computed 类型 */
export type LayoutContext = {
	/** 读取当前 gutter 的一半，返回可直接写入 padding 的值 */
	gutterHalf() : string
	/** 子列被点击且自身绑定了点击监听时通知行容器跳过本次冒泡，避免 col 用 .stop 吞掉更外层容器（如 vp-card）的点击 */
	markColClicked?(event? : any) : void
}

/**
 * 12 分栏百分比表，索引即栏数。
 * 预置字符串而非运行时算 span/12*100：
 * 1) 避免浮点噪声（1/12 会得到 8.333333333333334%）；
 * 2) row 与 col 取值完全一致，不存在两条计算路径。
 */
const GRID_PERCENT : string[] = [
	'',
	'8.333333%',
	'16.666666%',
	'25%',
	'33.333333%',
	'41.666666%',
	'50%',
	'58.333333%',
	'66.666666%',
	'75%',
	'83.333333%',
	'91.666666%',
	'100%'
]

/**
 * 归一化栅格栏数：数字或纯数字字符串转整数，收敛到 0-12。
 * 0 表示不设置宽度（内容自适应）。
 */
export function toGridCount(raw : number | string | null | undefined) : number {
	if (raw == null) {
		return 0
	}
	let value : number
	if (typeof raw == 'number') {
		value = raw
	} else if (typeof raw == 'string') {
		const text = raw.trim()
		if (!/^[+-]?(\d+(\.\d+)?|\.\d+)$/.test(text)) {
			return 0
		}
		value = parseFloat(text)
	} else {
		return 0
	}
	if (!isFinite(value) || value <= 0) {
		return 0
	}
	const count = Math.floor(value)
	return count > 12 ? 12 : count
}

/** 取栏数对应的百分比；0 或越界返回空串（由调用方决定不写该样式） */
export function gridPercent(count : number) : string {
	if (count <= 0 || count > 12) {
		return ''
	}
	return GRID_PERCENT[count]
}

/**
 * 把 gutter 尺寸折半并保留单位，输出可直接写入 padding 的值。
 *
 * 先复用项目统一的 normalizeSize 归一化尺寸：数字与纯数字字符串按 px、
 * 带单位字符串（如 "16rpx" / "1.2rem" / "30%"）原样透传，与 vp-icon /
 * vp-input / vp-tabs 的尺寸约定完全一致，因此 gutter 支持静态写法
 * gutter="16rpx"（无需冒号），也支持 :gutter="16" 数字绑定。
 *
 * 归一化后拆出数值与单位、仅对数值折半：
 *   16 → "16px" → "8px"；"16" → "16px" → "8px"；
 *   "16rpx" → "8rpx"；"1.2rem" → "0.6rem"；"30%" → "15%"。
 * 无法解析或小于等于 0 的值回退 "0px"，保证 col 可单独使用。
 */
export function halfSize(raw : number | string | null | undefined) : string {
	const size = normalizeSize(raw)
	if (size == '') {
		return '0px'
	}
	const matched = /^\+?(\d+(?:\.\d+)?|\.\d+)([a-z%]*)$/i.exec(size)
	if (matched == null) {
		return '0px'
	}
	const value = parseFloat(matched[1]) / 2
	if (!isFinite(value) || value <= 0) {
		return '0px'
	}
	return value + (matched[2] == '' ? 'px' : matched[2])
}
