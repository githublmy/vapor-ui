/**
 * vp-calendar-datetime 日历日期时间选择器类型定义
 */

import type { DateInput } from '../../utils/date'
import type { LunarDate } from '../../utils/lunar'
import type {
	CalendarDayFormatter,
	CalendarDisabledDate,
	CalendarFirstDayOfWeek,
	CalendarMarkers,
	CalendarMonthPayload,
	CalendarShortcut
} from '../vp-calendar/types'

export type {
	CalendarDayFormatter,
	CalendarDisabledDate,
	CalendarFirstDayOfWeek,
	CalendarMarkers,
	CalendarMonthPayload,
	CalendarShortcut,
	LunarDate
}

/** 时间滚轮列类型 */
export type CalendarDatetimeColumnType = 'hour' | 'minute' | 'second'

/** 自定义时间列文案格式化函数 */
export type CalendarDatetimeTimeFormatter = (type : CalendarDatetimeColumnType, value : number) => string

/** 时间列显示控制配置 */
export type CalendarDatetimeVisibility = {
	/** 是否显示时间选择区 */
	showTime : boolean
	/** 是否显示「时」列 */
	showHour : boolean
	/** 是否显示「分」列 */
	showMinute : boolean
	/** 是否显示「秒」列 */
	showSecond : boolean
}

/** 年 / 月 / 日 / 时 / 分 / 秒数值拆解 */
export type CalendarDatetimeParts = {
	year : number
	month : number
	day : number
	hour : number
	minute : number
	second : number
}

/** 确认或变更事件载荷 */
export type CalendarDatetimePayload = {
	/** 按 valueFormat 格式化后的值（或 timestamp 模式下的毫秒时间戳） */
	value : string | number
	/** 标准化日期键 YYYY-MM-DD */
	dateKey : string
	/** 按当前可见列格式化的时间串（如 HH:mm:ss / HH:mm / HH，隐藏全部时间列时为空串） */
	timeText : string
	/** 对应的毫秒时间戳 */
	timestamp : number
	/** 对应的本地 Date 实例 */
	date : Date
	/** 年/月/日/时/分/秒数值拆解（隐藏的时间列统一归 0） */
	parts : CalendarDatetimeParts
	/** 农历信息（仅开启 showLunar 且公历年份在 1900 - 2100 内时填充） */
	lunar? : LunarDate | null
}

/** 日期时间边界输入类型 */
export type CalendarDatetimeBoundInput = DateInput | '' | null | undefined

/** v-model 双向绑定值类型 */
export type CalendarDatetimeModelValue = string | number | null
