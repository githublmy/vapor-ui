/**
 * vp-datetime-picker 日期时间选择器类型定义
 */

import type { DateInput } from '../../utils/date'

/** 选择器模式 */
export type DatetimePickerMode = 'date' | 'time' | 'datetime' | 'year-month' | 'year'

/** 列类型 */
export type DatetimeColumnType = 'year' | 'month' | 'day' | 'hour' | 'minute' | 'second'

/** 自定义列文案格式化函数 */
export type DatetimeFormatter = (type : DatetimeColumnType, value : number) => string

/** 日期时间拆解字段 */
export type DatetimeParts = {
	year : number
	month : number
	day : number
	hour : number
	minute : number
	second : number
}

/** 确认或变更事件载荷 */
export type DatetimePickerPayload = {
	/** 按 valueFormat 格式化后的值（或 timestamp 模式下的毫秒时间戳） */
	value : string | number
	/** 对应的毫秒时间戳（time 模式下为基准日期当天的该时刻） */
	timestamp : number
	/** 对应的 Date 实例 */
	date : Date
	/** 年/月/日/时/分/秒数值拆解（未启用秒列时 second 恒为 0） */
	parts : DatetimeParts
}

/** 日期边界输入类型 */
export type DatetimeBoundInput = DateInput | '' | null | undefined
