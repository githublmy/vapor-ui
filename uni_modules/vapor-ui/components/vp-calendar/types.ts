/**
 * vp-calendar 日历组件类型定义
 */

import type { DateInput } from '../../utils/date'
import type { LunarDate } from '../../utils/lunar'

export type { LunarDate }

/** 日历选择模式：单选 / 日期区间 / 多选 */
export type CalendarMode = 'single' | 'range' | 'multiple'

/** v-model 双向绑定值类型 */
export type CalendarModelValue = string | number | Array<string | number> | null

/** 星期起始日：0 为周日，1 为周一 */
export type CalendarFirstDayOfWeek = 0 | 1

/** 可选日期边界输入类型 */
export type CalendarDateInput = DateInput | '' | null | undefined

/** 年 / 月 / 日数值拆解 */
export type CalendarDateParts = {
	year : number
	month : number
	day : number
}

/** 快捷选择项取值：单日、日期数组或动态工厂函数 */
export type CalendarShortcutValue = DateInput | DateInput[] | (() => DateInput | DateInput[])

/** 快捷选择项配置 */
export type CalendarShortcut = {
	/** 按钮展示文案，如「今天」「近7天」「本周」 */
	label : string
	/** 目标日期或日期数组（支持日期字符串 / 时间戳 / Date / 返回日期或数组的函数） */
	value : CalendarShortcutValue
	/** 是否强制禁用该快捷项 */
	disabled? : boolean
}

/** 解析后的快捷选择项（供渲染与交互使用） */
export type CalendarResolvedShortcut = {
	label : string
	/** 单选时的日期键（区间/多选时取首个日期键） */
	dateKey : string
	/** 完整标准化日期键数组（单选长度 1、区间长度 2、多选长度 >= 1） */
	dateKeys : string[]
	disabled : boolean
	active : boolean
}

/** 日期单元格当前选中角色（用于细粒度绑定样式类，与静态网格解耦） */
export type CalendarDaySelectRole =
	| 'none'
	| 'selected'
	| 'range-start'
	| 'range-end'
	| 'range-single'
	| 'in-range'

/** 日期单元格数据模型 */
export type CalendarDay = {
	/** 标准化日期键（YYYY-MM-DD） */
	dateKey : string
	/** 年份 */
	year : number
	/** 月份（1-12） */
	month : number
	/** 日（1-31） */
	day : number
	/** 星期（0=周日 .. 6=周六） */
	weekday : number
	/** 是否属于当前展示月份 */
	inCurrentMonth : boolean
	/** 是否为今天 */
	isToday : boolean
	/** 是否为周末（周六/周日） */
	isWeekend : boolean
	/** 是否禁用 */
	disabled : boolean
	/** 是否选中 */
	selected : boolean
	/** 顶部自定义短文案 */
	topText : string
	/** 底部自定义短文案（如农历或业务标签） */
	bottomText : string
	/** 底部文案是否来自 markers 或 formatter 的显式业务自定义（优先于区间默认起止文案） */
	hasCustomBottom? : boolean
	/** 是否展示底部标记圆点（默认在今天无底部文案时自动开启） */
	dot : boolean
	/** 农历信息（仅开启 showLunar 且公历年份在 1900 - 2100 内时填充） */
	lunar : LunarDate | null
	/** 底部文案是否为高亮的节日或二十四节气 */
	isFestival : boolean
}

/** 单元格禁用判定回调 */
export type CalendarDisabledDate = (date : Date, dateKey : string) => boolean

/** 单元格自定义格式化钩子（返回要覆写的字段） */
export type CalendarDayFormatter = (day : CalendarDay) => Partial<CalendarDay> | null | undefined

/** 静态日期标记配置 */
export type CalendarDayMarker = {
	topText? : string
	bottomText? : string
	dot? : boolean
	disabled? : boolean
}

/** 静态日期标记映射表，键为 YYYY-MM-DD */
export type CalendarMarkers = Record<string, CalendarDayMarker>

/** 单日选中 / 确认事件载荷 */
export type CalendarPayload = {
	/** 按 valueFormat 格式化后的值（或 timestamp 模式下的当天 00:00:00 毫秒时间戳） */
	value : string | number
	/** 标准化日期键 YYYY-MM-DD */
	dateKey : string
	/** 当天 00:00:00 对应的毫秒时间戳 */
	timestamp : number
	/** 对应的 Date 实例 */
	date : Date
	/** 年 / 月 / 日数值拆解 */
	parts : CalendarDateParts
	/** 农历信息（仅开启 showLunar 且公历年份在 1900 - 2100 内时填充） */
	lunar? : LunarDate | null
}

/** 区间模式事件载荷 */
export type CalendarRangePayload = {
	mode : 'range'
	/** 按 valueFormat 格式化后的起止值数组（未完成时长度 0 或 1，完成时长度 2） */
	value : Array<string | number>
	/** 标准化日期键数组 */
	dateKeys : string[]
	/** 起始日期详情 */
	start : CalendarPayload | null
	/** 结束日期详情（仅选完区间时非空） */
	end : CalendarPayload | null
	/** 区间包含天数（含起止两天；未完成为 0） */
	days : number
	/** 是否已选齐完整起止区间 */
	complete : boolean
	/** 本次触发点击的日期详情（快捷项或 getSelected 时为 null） */
	clicked? : CalendarPayload | null
}

/** 多选模式事件载荷 */
export type CalendarMultiplePayload = {
	mode : 'multiple'
	/** 按 valueFormat 格式化后的已选值数组（升序去重） */
	value : Array<string | number>
	/** 标准化日期键数组（升序去重） */
	dateKeys : string[]
	/** 各已选日期详情数组 */
	items : CalendarPayload[]
	/** 已选日期数量 */
	count : number
	/** 本次点击切换的日期详情 */
	clicked? : CalendarPayload | null
}

/** 通用事件载荷联合类型 */
export type CalendarEventPayload = CalendarPayload | CalendarRangePayload | CalendarMultiplePayload

/** 快捷选择点击事件载荷 */
export type CalendarShortcutPayload = CalendarEventPayload & {
	/** 命中的快捷选项文案 */
	label : string
	/** 命中的快捷选项下标 */
	index : number
}

/** 超出区间天数上限（maxRange）或多选数量上限（maxCount）时派发 */
export type CalendarOverRangePayload = {
	mode : 'range' | 'multiple'
	max : number
	count : number
}

/** 区间跨度包含禁用日期被拦截时派发 */
export type CalendarRangeDisabledPayload = {
	start : string
	end : string
	disabledKey : string
}

/** 月份切换事件载荷 */
export type CalendarMonthPayload = {
	year : number
	month : number
}

/** 面板当前视图模式 */
export type CalendarViewMode = 'day' | 'month' | 'year'

/** 月份速选单元格 */
export type CalendarMonthCell = {
	year : number
	month : number
	label : string
	isCurrent : boolean
	isSelected : boolean
	disabled : boolean
}

/** 年份速选单元格 */
export type CalendarYearCell = {
	year : number
	label : string
	isCurrent : boolean
	isSelected : boolean
	disabled : boolean
}
