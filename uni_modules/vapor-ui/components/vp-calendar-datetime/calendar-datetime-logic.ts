/**
 * vp-calendar-datetime 纯函数核心逻辑
 *
 * 负责时间列显隐派生、默认格式模板推导、日期时间边界解析与单日时间范围交集计算、
 * 分/秒步长进位对齐、滚轮列选项构造、modelValue 解析与事件载荷格式化。
 */

import { createDate, getDaysInMonth, pad2, parseDateByFormat } from '../../utils/date'
import { solarToLunar } from '../../utils/lunar'
import { t } from '../../locale/core'
import { createLocalDate, dateToParts, partsToDateKey, partsToNumber } from '../vp-calendar/calendar-logic'
import type { PickerOption } from '../vp-picker/types'
import type {
	CalendarDatetimeBoundInput,
	CalendarDatetimeColumnType,
	CalendarDatetimeParts,
	CalendarDatetimePayload,
	CalendarDatetimeTimeFormatter,
	CalendarDatetimeVisibility
} from './types'

export type CalendarDatetimeBounds = {
	min : CalendarDatetimeParts | null
	max : CalendarDatetimeParts | null
	/** 传给 vp-calendar 的 YYYY-MM-DD 下界（无下界为空串） */
	calendarMinDate : string
	/** 传给 vp-calendar 的 YYYY-MM-DD 上界（无上界为空串） */
	calendarMaxDate : string
	dailyMinHour : number
	dailyMaxHour : number
	dailyMinMinute : number
	dailyMaxMinute : number
	dailyMinSecond : number
	dailyMaxSecond : number
}

export type DayTimeBounds = {
	minHour : number
	maxHour : number
	minMinute : number
	maxMinute : number
	minSecond : number
	maxSecond : number
}

export type CalendarDatetimeTimeColumnsResult = {
	types : CalendarDatetimeColumnType[]
	columns : PickerOption[][]
	values : number[]
	parts : CalendarDatetimeParts
}

function clamp(n : number, min : number, max : number) : number {
	if (n < min) return min
	if (n > max) return max
	return n
}

function partsToTimestamp(p : CalendarDatetimeParts) : number {
	const d = new Date(0)
	d.setFullYear(p.year, p.month - 1, p.day)
	d.setHours(p.hour, p.minute, p.second, 0)
	return d.getTime()
}

function dateToDatetimeParts(d : Date) : CalendarDatetimeParts {
	return {
		year: d.getFullYear(),
		month: d.getMonth() + 1,
		day: d.getDate(),
		hour: d.getHours(),
		minute: d.getMinutes(),
		second: d.getSeconds()
	}
}

/** 规范化时间列可见性配置 */
export function normalizeVisibility(v : Partial<CalendarDatetimeVisibility> = {}) : CalendarDatetimeVisibility {
	return {
		showTime: v.showTime !== false,
		showHour: v.showHour !== false,
		showMinute: v.showMinute !== false,
		showSecond: v.showSecond !== false
	}
}

/** 返回当前可见的时间滚轮列序列（顺序固定：hour → minute → second） */
export function getActiveTimeColumns(visibility : CalendarDatetimeVisibility) : CalendarDatetimeColumnType[] {
	if (!visibility.showTime) return []
	const list : CalendarDatetimeColumnType[] = []
	if (visibility.showHour) list.push('hour')
	if (visibility.showMinute) list.push('minute')
	if (visibility.showSecond) list.push('second')
	return list
}

/** 返回当前可见时间列对应的默认时间格式（无可见时间列时返回空串） */
export function getDefaultTimeFormat(visibility : CalendarDatetimeVisibility) : string {
	const cols = getActiveTimeColumns(visibility)
	if (cols.length == 0) return ''
	const tokens : string[] = []
	for (let i = 0; i < cols.length; i++) {
		const c = cols[i]
		if (c == 'hour') tokens.push('HH')
		else if (c == 'minute') tokens.push('mm')
		else tokens.push('ss')
	}
	return tokens.join(':')
}

/** 返回当前可见列对应的默认完整输出格式（如 YYYY-MM-DD HH:mm:ss / YYYY-MM-DD HH:mm / YYYY-MM-DD） */
export function getDefaultCalendarDatetimeFormat(visibility : CalendarDatetimeVisibility) : string {
	const timeFmt = getDefaultTimeFormat(visibility)
	return timeFmt != '' ? `YYYY-MM-DD ${timeFmt}` : 'YYYY-MM-DD'
}

/** 默认时间列选项文案（跟随当前语言包） */
export function defaultTimeColumnFormatter(type : CalendarDatetimeColumnType, value : number) : string {
	if (type == 'hour') return t('calendarDatetime.hour', { value: pad2(value) })
	if (type == 'minute') return t('calendarDatetime.minute', { value: pad2(value) })
	return t('calendarDatetime.second', { value: pad2(value) })
}

/** 规范化分钟/秒步长（限定在 1..30 的整数） */
export function normalizeTimeStep(step : number | undefined) : number {
	if (step == null || !isFinite(step)) return 1
	const n = Math.floor(step)
	if (n < 1) return 1
	if (n > 30) return 30
	return n
}

/** 解析时间字符串（HH / HH:mm / HH:mm:ss）为时分秒，常用于 defaultTime */
export function parseTimeString(raw : string | null | undefined) : { hour : number; minute : number; second : number } | null {
	if (typeof raw != 'string') return null
	const trimmed = raw.trim()
	if (trimmed == '') return null
	const m = /^(\d{1,2})(?::(\d{1,2})(?::(\d{1,2}))?)?$/.exec(trimmed)
	if (m == null) return null
	const hour = parseInt(m[1], 10)
	const minute = m[2] != null ? parseInt(m[2], 10) : 0
	const second = m[3] != null ? parseInt(m[3], 10) : 0
	if (hour < 0 || hour > 23 || minute < 0 || minute > 59 || second < 0 || second > 59) {
		return null
	}
	return { hour, minute, second }
}

/**
 * 解析日期时间边界入参，支持 YYYY / YYYY-MM / YYYY-MM-DD[ HH:mm[:ss]] / 时间戳 / Date。
 * 当 isEndOfRange 为 true（解析 maxDate 上界）时：
 * - YYYY 自动补齐至 12-31 23:59:59；
 * - YYYY-MM 自动补齐至月末 23:59:59；
 * - 不带时分的 YYYY-MM-DD 自动补齐至 23:59:59；
 * - 不带秒的 YYYY-MM-DD HH:mm 自动补齐至 :59。
 */
export function parseCalendarDatetimeBound(
	input : CalendarDatetimeBoundInput,
	isEndOfRange : boolean = false
) : CalendarDatetimeParts | null {
	if (input == null || input === '') return null
	if (typeof input == 'string') {
		const trimmed = input.trim()
		if (trimmed == '') return null
		const yOnly = /^(\d{4})$/.exec(trimmed)
		if (yOnly != null) {
			const year = parseInt(yOnly[1], 10)
			return isEndOfRange
				? { year, month: 12, day: 31, hour: 23, minute: 59, second: 59 }
				: { year, month: 1, day: 1, hour: 0, minute: 0, second: 0 }
		}
		const ym = /^(\d{4})[-/](\d{1,2})$/.exec(trimmed)
		if (ym != null) {
			const year = parseInt(ym[1], 10)
			const month = parseInt(ym[2], 10)
			if (month < 1 || month > 12) return null
			return isEndOfRange
				? { year, month, day: getDaysInMonth(year, month), hour: 23, minute: 59, second: 59 }
				: { year, month, day: 1, hour: 0, minute: 0, second: 0 }
		}
		const ymdOnly = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/.exec(trimmed)
		if (ymdOnly != null) {
			const dt = createDate(trimmed)
			const d = dt.toDate()
			if (d == null) return null
			return isEndOfRange
				? { year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate(), hour: 23, minute: 59, second: 59 }
				: { year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate(), hour: 0, minute: 0, second: 0 }
		}
		const ymdHmOnly = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})[ T](\d{1,2}):(\d{1,2})$/.exec(trimmed)
		if (ymdHmOnly != null) {
			const dt = createDate(trimmed)
			const d = dt.toDate()
			if (d == null) return null
			return {
				year: d.getFullYear(),
				month: d.getMonth() + 1,
				day: d.getDate(),
				hour: d.getHours(),
				minute: d.getMinutes(),
				second: isEndOfRange ? 59 : 0
			}
		}
	}
	const dt = createDate(input as any)
	const d = dt.toDate()
	return d != null ? dateToDatetimeParts(d) : null
}

/** 构造规范的日期时间上下界（支持日历边界 + 每日时间窗口） */
export function resolveCalendarDatetimeBounds(
	minDate : CalendarDatetimeBoundInput = '',
	maxDate : CalendarDatetimeBoundInput = '',
	minHour : number = 0,
	maxHour : number = 23,
	minMinute : number = 0,
	maxMinute : number = 59,
	minSecond : number = 0,
	maxSecond : number = 59
) : CalendarDatetimeBounds {
	let min = parseCalendarDatetimeBound(minDate, false)
	let max = parseCalendarDatetimeBound(maxDate, true)

	if (min != null && max != null && partsToTimestamp(min) > partsToTimestamp(max)) {
		const swappedMin = parseCalendarDatetimeBound(maxDate, false) || max
		const swappedMax = parseCalendarDatetimeBound(minDate, true) || min
		if (partsToTimestamp(swappedMin) <= partsToTimestamp(swappedMax)) {
			min = swappedMin
			max = swappedMax
		} else {
			const tmp = min
			min = max
			max = tmp
		}
	}

	let hMin = clamp(Math.floor(isFinite(minHour) ? minHour : 0), 0, 23)
	let hMax = clamp(Math.floor(isFinite(maxHour) ? maxHour : 23), 0, 23)
	let mMin = clamp(Math.floor(isFinite(minMinute) ? minMinute : 0), 0, 59)
	let mMax = clamp(Math.floor(isFinite(maxMinute) ? maxMinute : 59), 0, 59)
	let sMin = clamp(Math.floor(isFinite(minSecond) ? minSecond : 0), 0, 59)
	let sMax = clamp(Math.floor(isFinite(maxSecond) ? maxSecond : 59), 0, 59)

	const tMin = hMin * 3600 + mMin * 60 + sMin
	const tMax = hMax * 3600 + mMax * 60 + sMax
	if (tMin > tMax) {
		const th = hMin
		hMin = hMax
		hMax = th
		const tm = mMin
		mMin = mMax
		mMax = tm
		const ts = sMin
		sMin = sMax
		sMax = ts
	}

	return {
		min,
		max,
		calendarMinDate: min != null ? partsToDateKey(min) : '',
		calendarMaxDate: max != null ? partsToDateKey(max) : '',
		dailyMinHour: hMin,
		dailyMaxHour: hMax,
		dailyMinMinute: mMin,
		dailyMaxMinute: mMax,
		dailyMinSecond: sMin,
		dailyMaxSecond: sMax
	}
}

/** 计算给定范围内按 step 对齐后的列表（用于分钟/秒列） */
export function buildSteppedList(min : number, max : number, step : number) : number[] {
	const s = normalizeTimeStep(step)
	const lo = clamp(min, 0, 59)
	const hi = clamp(max, lo, 59)
	const list : number[] = []
	for (let v = 0; v <= 59; v += s) {
		if (v >= lo && v <= hi) {
			list.push(v)
		}
	}
	if (list.length == 0) {
		list.push(lo)
	}
	return list
}

function pickNearestNumber(list : number[], target : number) : number {
	if (list.length == 0) return target
	let best = list[0]
	let bestDist = Math.abs(best - target)
	for (let i = 1; i < list.length; i++) {
		const dist = Math.abs(list[i] - target)
		if (dist < bestDist) {
			best = list[i]
			bestDist = dist
		}
	}
	return best
}

/** 计算某一天在上下界、每日时间窗口和步长约束下的有效时间上下界 */
export function resolveDayTimeBounds(
	dateParts : { year : number; month : number; day : number },
	bounds : CalendarDatetimeBounds,
	visibility : CalendarDatetimeVisibility,
	minuteStep : number = 1,
	secondStep : number = 1
) : DayTimeBounds {
	const dateNum = partsToNumber(dateParts)
	const isMinDay = bounds.min != null && dateNum == partsToNumber(bounds.min)
	const isMaxDay = bounds.max != null && dateNum == partsToNumber(bounds.max)

	const dailyMinSec = bounds.dailyMinHour * 3600 + bounds.dailyMinMinute * 60 + bounds.dailyMinSecond
	const dailyMaxSec = bounds.dailyMaxHour * 3600 + bounds.dailyMaxMinute * 60 + bounds.dailyMaxSecond
	const boundMinSec = isMinDay && bounds.min != null
		? bounds.min.hour * 3600 + bounds.min.minute * 60 + bounds.min.second
		: 0
	const boundMaxSec = isMaxDay && bounds.max != null
		? bounds.max.hour * 3600 + bounds.max.minute * 60 + bounds.max.second
		: 86399

	let effMin = Math.max(dailyMinSec, boundMinSec)
	let effMax = Math.min(dailyMaxSec, boundMaxSec)

	if (effMin > effMax) {
		if (isMinDay && boundMinSec > dailyMaxSec) {
			effMax = effMin
		} else {
			effMin = effMax
		}
	}

	// 秒步长下界进位：若下界所在分钟无满足 v % secondStep == 0 && v >= minSec 的合法秒，进位到下一整分
	const sStep = normalizeTimeStep(secondStep)
	if (visibility.showTime && visibility.showSecond && sStep > 1) {
		const curS = effMin % 60
		const firstS = Math.ceil(curS / sStep) * sStep
		if (firstS > 59) {
			const nextMinuteStart = effMin - curS + 60
			if (nextMinuteStart <= effMax) {
				effMin = nextMinuteStart
			}
		}
	}

	// 分步长下界进位：若下界所在小时无满足 v % minuteStep == 0 && v >= minMin 的合法分钟，进位到下一整点
	const mStep = normalizeTimeStep(minuteStep)
	if (visibility.showTime && visibility.showMinute && mStep > 1) {
		const curM = Math.floor((effMin % 3600) / 60)
		const firstM = Math.ceil(curM / mStep) * mStep
		if (firstM > 59) {
			const nextHourStart = (Math.floor(effMin / 3600) + 1) * 3600
			if (nextHourStart <= effMax) {
				effMin = nextHourStart
			}
		}
	}

	return {
		minHour: Math.floor(effMin / 3600),
		maxHour: Math.floor(effMax / 3600),
		minMinute: Math.floor((effMin % 3600) / 60),
		maxMinute: Math.floor((effMax % 3600) / 60),
		minSecond: effMin % 60,
		maxSecond: effMax % 60
	}
}

/** 根据日期边界、每日窗口、列可见性与分/秒步长，钳制并修正 CalendarDatetimeParts */
export function clampCalendarDatetimeParts(
	raw : CalendarDatetimeParts,
	bounds : CalendarDatetimeBounds,
	visibility : CalendarDatetimeVisibility,
	minuteStep : number = 1,
	secondStep : number = 1
) : CalendarDatetimeParts {
	let year = raw.year
	let month = clamp(raw.month, 1, 12)
	let day = clamp(raw.day, 1, getDaysInMonth(year, month))

	// 先钳制日期至 [minDate, maxDate]
	const rawDateNum = partsToNumber({ year, month, day })
	if (bounds.min != null && rawDateNum < partsToNumber(bounds.min)) {
		year = bounds.min.year
		month = bounds.min.month
		day = bounds.min.day
	} else if (bounds.max != null && rawDateNum > partsToNumber(bounds.max)) {
		year = bounds.max.year
		month = bounds.max.month
		day = bounds.max.day
	}

	if (!visibility.showTime) {
		return { year, month, day, hour: 0, minute: 0, second: 0 }
	}

	const dayBounds = resolveDayTimeBounds({ year, month, day }, bounds, visibility, minuteStep, secondStep)

	// 1. 小时
	const hour = visibility.showHour
		? clamp(raw.hour, dayBounds.minHour, dayBounds.maxHour)
		: 0

	// 2. 分钟
	let minute = 0
	if (visibility.showMinute) {
		let minM : number
		let maxM : number
		if (visibility.showHour) {
			minM = hour == dayBounds.minHour ? dayBounds.minMinute : 0
			maxM = hour == dayBounds.maxHour ? dayBounds.maxMinute : 59
		} else {
			minM = bounds.dailyMinMinute
			maxM = bounds.dailyMaxMinute
			if (minM > maxM) {
				const tmp = minM
				minM = maxM
				maxM = tmp
			}
			const dateNum = partsToNumber({ year, month, day })
			if (bounds.min != null && dateNum == partsToNumber(bounds.min) && bounds.min.hour == 0) {
				minM = Math.max(minM, bounds.min.minute)
			}
			if (bounds.max != null && dateNum == partsToNumber(bounds.max) && bounds.max.hour == 0) {
				maxM = Math.min(maxM, bounds.max.minute)
			}
			if (minM > maxM) minM = maxM
		}
		const minutes = buildSteppedList(minM, maxM, minuteStep)
		minute = pickNearestNumber(minutes, raw.minute)
	}

	// 3. 秒
	let second = 0
	if (visibility.showSecond) {
		let minS : number
		let maxS : number
		if (visibility.showHour && visibility.showMinute) {
			minS = hour == dayBounds.minHour && minute == dayBounds.minMinute ? dayBounds.minSecond : 0
			maxS = hour == dayBounds.maxHour && minute == dayBounds.maxMinute ? dayBounds.maxSecond : 59
		} else if (visibility.showHour && !visibility.showMinute) {
			minS = hour == dayBounds.minHour && dayBounds.minMinute == 0 ? dayBounds.minSecond : 0
			maxS = hour == dayBounds.maxHour && dayBounds.maxMinute == 0 ? dayBounds.maxSecond : 59
		} else if (!visibility.showHour && visibility.showMinute) {
			minS = minute == dayBounds.minMinute && dayBounds.minHour == 0 ? dayBounds.minSecond : 0
			maxS = minute == dayBounds.maxMinute && dayBounds.maxHour == 0 ? dayBounds.maxSecond : 59
		} else {
			minS = bounds.dailyMinSecond
			maxS = bounds.dailyMaxSecond
			if (minS > maxS) {
				const tmp = minS
				minS = maxS
				maxS = tmp
			}
		}
		if (minS > maxS) minS = maxS
		const seconds = buildSteppedList(minS, maxS, secondStep)
		second = pickNearestNumber(seconds, raw.second)
	}

	return { year, month, day, hour, minute, second }
}

/**
 * 解析外部 modelValue 为合法且已钳制的 CalendarDatetimeParts；空值或无法解析返回 null
 */
export function parseCalendarDatetimeModelValue(
	modelValue : string | number | Date | null | undefined,
	bounds : CalendarDatetimeBounds,
	visibility : CalendarDatetimeVisibility,
	minuteStep : number = 1,
	secondStep : number = 1,
	now : Date = new Date(),
	valueFormat : string = ''
) : CalendarDatetimeParts | null {
	if (modelValue == null || modelValue === '') return null

	const hasCustomFormat = valueFormat != '' && valueFormat != 'timestamp'
	if (typeof modelValue == 'string') {
		const trimmed = modelValue.trim()
		if (trimmed == '') return null
		if (hasCustomFormat) {
			const custom = parseDateByFormat(trimmed, valueFormat, { fallback: now, requireDateParts: true })
			if (custom != null) {
				return clampCalendarDatetimeParts(
					{
						year: custom.year,
						month: custom.month,
						day: custom.day,
						hour: custom.hour,
						minute: custom.minute,
						second: custom.second
					},
					bounds,
					visibility,
					minuteStep,
					secondStep
				)
			}
		}
		// 兼容 YYYY-MM-DD HH（仅小时模式默认输出）
		const ymdHour = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})[ T](\d{1,2})$/.exec(trimmed)
		if (ymdHour != null) {
			const y = parseInt(ymdHour[1], 10)
			const mo = parseInt(ymdHour[2], 10)
			const da = parseInt(ymdHour[3], 10)
			const h = parseInt(ymdHour[4], 10)
			if (mo >= 1 && mo <= 12 && da >= 1 && da <= getDaysInMonth(y, mo) && h >= 0 && h <= 23) {
				return clampCalendarDatetimeParts(
					{ year: y, month: mo, day: da, hour: h, minute: 0, second: 0 },
					bounds,
					visibility,
					minuteStep,
					secondStep
				)
			}
			return null
		}
		// 兼容仅分/秒局部时间串（如 YYYY-MM-DD 30:15 仅在 !showHour && showMinute && showSecond 时）
		if (!visibility.showHour && visibility.showTime) {
			const fallbackFmt = getDefaultCalendarDatetimeFormat(visibility)
			const localParsed = parseDateByFormat(trimmed, fallbackFmt, { fallback: now, requireDateParts: true })
			if (localParsed != null) {
				return clampCalendarDatetimeParts(
					{
						year: localParsed.year,
						month: localParsed.month,
						day: localParsed.day,
						hour: localParsed.hour,
						minute: localParsed.minute,
						second: localParsed.second
					},
					bounds,
					visibility,
					minuteStep,
					secondStep
				)
			}
		}
	}

	const parsed = parseCalendarDatetimeBound(modelValue as any, false)
	if (parsed == null) return null
	return clampCalendarDatetimeParts(parsed, bounds, visibility, minuteStep, secondStep)
}

/** 构造空值时的默认初始草稿（参考 defaultDate / defaultTime / 当前时间） */
export function resolveFallbackParts(
	defaultDate : CalendarDatetimeBoundInput,
	defaultTime : string,
	bounds : CalendarDatetimeBounds,
	visibility : CalendarDatetimeVisibility,
	minuteStep : number = 1,
	secondStep : number = 1,
	now : Date = new Date()
) : CalendarDatetimeParts {
	const baseDate = parseCalendarDatetimeBound(defaultDate, false)
	const parsedTime = parseTimeString(defaultTime)
	const nowParts = dateToDatetimeParts(now)
	const raw : CalendarDatetimeParts = {
		year: baseDate != null ? baseDate.year : nowParts.year,
		month: baseDate != null ? baseDate.month : nowParts.month,
		day: baseDate != null ? baseDate.day : nowParts.day,
		hour: parsedTime != null ? parsedTime.hour : nowParts.hour,
		minute: parsedTime != null ? parsedTime.minute : nowParts.minute,
		second: parsedTime != null ? parsedTime.second : nowParts.second
	}
	return clampCalendarDatetimeParts(raw, bounds, visibility, minuteStep, secondStep)
}

/** 根据当前 parts、边界、列显隐与步长，生成 vp-picker 所需的时间滚轮列与当前选中值数组 */
export function buildTimeWheelColumns(
	rawParts : CalendarDatetimeParts,
	bounds : CalendarDatetimeBounds,
	visibility : CalendarDatetimeVisibility,
	minuteStep : number = 1,
	secondStep : number = 1,
	formatter : CalendarDatetimeTimeFormatter = defaultTimeColumnFormatter
) : CalendarDatetimeTimeColumnsResult {
	const parts = clampCalendarDatetimeParts(rawParts, bounds, visibility, minuteStep, secondStep)
	const types = getActiveTimeColumns(visibility)
	if (types.length == 0) {
		return { types: [], columns: [], values: [], parts }
	}

	const dayBounds = resolveDayTimeBounds(parts, bounds, visibility, minuteStep, secondStep)
	const columns : PickerOption[][] = []
	const values : number[] = []

	for (let i = 0; i < types.length; i++) {
		const type = types[i]
		let nums : number[] = []
		let currentVal = 0

		if (type == 'hour') {
			for (let h = dayBounds.minHour; h <= dayBounds.maxHour; h++) {
				nums.push(h)
			}
			currentVal = parts.hour
		} else if (type == 'minute') {
			let minM : number
			let maxM : number
			if (visibility.showHour) {
				minM = parts.hour == dayBounds.minHour ? dayBounds.minMinute : 0
				maxM = parts.hour == dayBounds.maxHour ? dayBounds.maxMinute : 59
			} else {
				minM = bounds.dailyMinMinute
				maxM = bounds.dailyMaxMinute
				if (minM > maxM) {
					const tmp = minM
					minM = maxM
					maxM = tmp
				}
				const dateNum = partsToNumber(parts)
				if (bounds.min != null && dateNum == partsToNumber(bounds.min) && bounds.min.hour == 0) {
					minM = Math.max(minM, bounds.min.minute)
				}
				if (bounds.max != null && dateNum == partsToNumber(bounds.max) && bounds.max.hour == 0) {
					maxM = Math.min(maxM, bounds.max.minute)
				}
				if (minM > maxM) minM = maxM
			}
			nums = buildSteppedList(minM, maxM, minuteStep)
			currentVal = parts.minute
		} else {
			let minS : number
			let maxS : number
			if (visibility.showHour && visibility.showMinute) {
				minS = parts.hour == dayBounds.minHour && parts.minute == dayBounds.minMinute ? dayBounds.minSecond : 0
				maxS = parts.hour == dayBounds.maxHour && parts.minute == dayBounds.maxMinute ? dayBounds.maxSecond : 59
			} else if (visibility.showHour && !visibility.showMinute) {
				minS = parts.hour == dayBounds.minHour && dayBounds.minMinute == 0 ? dayBounds.minSecond : 0
				maxS = parts.hour == dayBounds.maxHour && dayBounds.maxMinute == 0 ? dayBounds.maxSecond : 59
			} else if (!visibility.showHour && visibility.showMinute) {
				minS = parts.minute == dayBounds.minMinute && dayBounds.minHour == 0 ? dayBounds.minSecond : 0
				maxS = parts.minute == dayBounds.maxMinute && dayBounds.maxHour == 0 ? dayBounds.maxSecond : 59
			} else {
				minS = bounds.dailyMinSecond
				maxS = bounds.dailyMaxSecond
				if (minS > maxS) {
					const tmp = minS
					minS = maxS
					maxS = tmp
				}
			}
			if (minS > maxS) minS = maxS
			nums = buildSteppedList(minS, maxS, secondStep)
			currentVal = parts.second
		}

		columns.push(
			nums.map((n) => ({
				label: formatter(type, n),
				value: n
			}))
		)
		values.push(currentVal)
	}

	return { types, columns, values, parts }
}

/** 按时间滚轮回传的值数组更新并钳制 CalendarDatetimeParts */
export function updateTimePartsFromValues(
	prev : CalendarDatetimeParts,
	values : Array<string | number>,
	bounds : CalendarDatetimeBounds,
	visibility : CalendarDatetimeVisibility,
	minuteStep : number = 1,
	secondStep : number = 1
) : CalendarDatetimeParts {
	const types = getActiveTimeColumns(visibility)
	const next : CalendarDatetimeParts = { ...prev }
	for (let i = 0; i < types.length; i++) {
		const rawVal = values[i]
		const num = typeof rawVal == 'number' ? rawVal : parseInt(String(rawVal), 10)
		if (!isFinite(num)) continue
		const type = types[i]
		if (type == 'hour') next.hour = num
		else if (type == 'minute') next.minute = num
		else next.second = num
	}
	return clampCalendarDatetimeParts(next, bounds, visibility, minuteStep, secondStep)
}

/** 格式化顶部时间条实时预览文本（timestamp 模式下也展示人类可读格式） */
export function formatCalendarDatetimePreview(
	parts : CalendarDatetimeParts,
	visibility : CalendarDatetimeVisibility,
	valueFormat : string = ''
) : string {
	const date = createLocalDate(parts.year, parts.month, parts.day)
	date.setHours(parts.hour, parts.minute, parts.second, 0)
	const fmt = valueFormat != '' && valueFormat != 'timestamp'
		? valueFormat
		: getDefaultCalendarDatetimeFormat(visibility)
	return createDate(date).format(fmt)
}

/** 格式化最终确认 / 变更事件载荷 */
export function formatCalendarDatetimePayload(
	rawParts : CalendarDatetimeParts,
	visibility : CalendarDatetimeVisibility,
	valueFormat : string = '',
	includeLunar : boolean = false
) : CalendarDatetimePayload {
	const parts : CalendarDatetimeParts = {
		year: rawParts.year,
		month: rawParts.month,
		day: rawParts.day,
		hour: visibility.showTime && visibility.showHour ? rawParts.hour : 0,
		minute: visibility.showTime && visibility.showMinute ? rawParts.minute : 0,
		second: visibility.showTime && visibility.showSecond ? rawParts.second : 0
	}
	const date = createLocalDate(parts.year, parts.month, parts.day)
	date.setHours(parts.hour, parts.minute, parts.second, 0)
	const timestamp = date.getTime()
	const dateKey = partsToDateKey(parts)
	const timeFmt = getDefaultTimeFormat(visibility)
	const timeText = timeFmt != '' ? createDate(date).format(timeFmt) : ''

	const fmt = valueFormat != '' ? valueFormat : getDefaultCalendarDatetimeFormat(visibility)
	const value : string | number = fmt == 'timestamp' ? timestamp : createDate(date).format(fmt)

	const payload : CalendarDatetimePayload = {
		value,
		dateKey,
		timeText,
		timestamp,
		date,
		parts
	}
	if (includeLunar) {
		payload.lunar = solarToLunar(parts.year, parts.month, parts.day)
	}
	return payload
}
