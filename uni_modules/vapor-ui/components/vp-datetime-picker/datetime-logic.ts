/**
 * vp-datetime-picker 纯函数核心逻辑
 *
 * 负责日期边界解析、闰年天数计算、范围钳制、分钟步长对齐、
 * 滚轮多列生成、时间字符串/时间戳解析与格式化输出。
 */

import { createDate } from '../../utils/date'
import type { PickerOption } from '../vp-picker/types'
import type {
	DatetimeBoundInput,
	DatetimeColumnType,
	DatetimeFormatter,
	DatetimeParts,
	DatetimePickerMode,
	DatetimePickerPayload
} from './types'

export type DatetimeBounds = {
	minYear : number
	minMonth : number
	minDay : number
	minHour : number
	minMinute : number
	maxYear : number
	maxMonth : number
	maxDay : number
	maxHour : number
	maxMinute : number
}

export type DatetimeColumnsResult = {
	types : DatetimeColumnType[]
	columns : PickerOption[][]
	values : number[]
	parts : DatetimeParts
}

function pad2(n : number) : string {
	return n < 10 ? '0' + n : String(n)
}

function pad4(n : number) : string {
	let s = String(Math.abs(n))
	while (s.length < 4) s = '0' + s
	return n < 0 ? '-' + s : s
}

/** 返回指定年月的天数（自动处理闰年 2 月） */
export function getDaysInMonth(year : number, month : number) : number {
	return new Date(year, month, 0).getDate()
}

/** 返回各模式对应的列类型序列 */
export function getColumnTypes(mode : DatetimePickerMode) : DatetimeColumnType[] {
	if (mode == 'datetime') return ['year', 'month', 'day', 'hour', 'minute']
	if (mode == 'time') return ['hour', 'minute']
	if (mode == 'year-month') return ['year', 'month']
	if (mode == 'year') return ['year']
	return ['year', 'month', 'day']
}

/** 返回各模式的默认格式化模板 */
export function getDefaultFormat(mode : DatetimePickerMode) : string {
	if (mode == 'datetime') return 'YYYY-MM-DD HH:mm'
	if (mode == 'time') return 'HH:mm'
	if (mode == 'year-month') return 'YYYY-MM'
	if (mode == 'year') return 'YYYY'
	return 'YYYY-MM-DD'
}

/** 默认列标签文案（中文单位） */
export function defaultDatetimeFormatter(type : DatetimeColumnType, value : number) : string {
	if (type == 'year') return `${value}年`
	if (type == 'month') return `${pad2(value)}月`
	if (type == 'day') return `${pad2(value)}日`
	if (type == 'hour') return `${pad2(value)}时`
	return `${pad2(value)}分`
}

/** 规范化分钟步长（限定在 1..30 的整数） */
export function normalizeMinuteStep(step : number | undefined) : number {
	if (step == null || !isFinite(step)) return 1
	const n = Math.floor(step)
	if (n < 1) return 1
	if (n > 30) return 30
	return n
}

/**
 * 将 DateInput 解析为 Date，支持 YYYY / YYYY-MM / YYYY-MM-DD[ HH:mm[:ss]] / 时间戳 / Date。
 * 当 isEndOfRange 为 true（解析 maxDate 上界）时：
 * - YYYY 自动补齐至 12-31 23:59；
 * - YYYY-MM 自动补齐至月末 23:59；
 * - 不带时分的 YYYY-MM-DD 自动补齐至当日 23:59。
 */
export function parseLooseDate(input : DatetimeBoundInput, isEndOfRange : boolean = false) : Date | null {
	if (input == null || input === '') return null
	if (typeof input == 'string') {
		const trimmed = input.trim()
		if (trimmed == '') return null
		// 兼容 YYYY
		const yOnly = /^(\d{4})$/.exec(trimmed)
		if (yOnly != null) {
			const year = parseInt(yOnly[1])
			const d = new Date(0)
			if (isEndOfRange) {
				d.setFullYear(year, 11, 31)
				d.setHours(23, 59, 0, 0)
			} else {
				d.setFullYear(year, 0, 1)
				d.setHours(0, 0, 0, 0)
			}
			return d
		}
		// 兼容 YYYY-MM 或 YYYY/MM
		const ym = /^(\d{4})[-/](\d{1,2})$/.exec(trimmed)
		if (ym != null) {
			const year = parseInt(ym[1])
			const month = parseInt(ym[2])
			if (month >= 1 && month <= 12) {
				const d = new Date(0)
				if (isEndOfRange) {
					d.setFullYear(year, month - 1, getDaysInMonth(year, month))
					d.setHours(23, 59, 0, 0)
				} else {
					d.setFullYear(year, month - 1, 1)
					d.setHours(0, 0, 0, 0)
				}
				return d
			}
			return null
		}
		// 兼容不带时分的 YYYY-MM-DD 或 YYYY/MM/DD，作为上界时补齐至 23:59
		const ymdOnly = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/.exec(trimmed)
		if (ymdOnly != null && isEndOfRange) {
			const dt = createDate(trimmed)
			if (!dt.isValid()) return null
			const d = dt.toDate()
			d.setHours(23, 59, 0, 0)
			return d
		}
	}
	const dt = createDate(input as any)
	return dt.isValid() ? dt.toDate() : null
}

/** 构造规范的日期时间上下界 */
export function resolveDatetimeBounds(
	mode : DatetimePickerMode,
	minDate : DatetimeBoundInput,
	maxDate : DatetimeBoundInput,
	minHour : number = 0,
	maxHour : number = 23,
	minMinute : number = 0,
	maxMinute : number = 59,
	now : Date = new Date()
) : DatetimeBounds {
	if (mode == 'time') {
		let hMin = Math.max(0, Math.min(23, Math.floor(isFinite(minHour) ? minHour : 0)))
		let hMax = Math.max(0, Math.min(23, Math.floor(isFinite(maxHour) ? maxHour : 23)))
		if (hMin > hMax) {
			const t = hMin
			hMin = hMax
			hMax = t
		}
		let mMin = Math.max(0, Math.min(59, Math.floor(isFinite(minMinute) ? minMinute : 0)))
		let mMax = Math.max(0, Math.min(59, Math.floor(isFinite(maxMinute) ? maxMinute : 59)))
		if (hMin == hMax && mMin > mMax) {
			const t = mMin
			mMin = mMax
			mMax = t
		}
		const y = now.getFullYear()
		const mo = now.getMonth() + 1
		const da = now.getDate()
		return {
			minYear: y,
			minMonth: mo,
			minDay: da,
			minHour: hMin,
			minMinute: mMin,
			maxYear: y,
			maxMonth: mo,
			maxDay: da,
			maxHour: hMax,
			maxMinute: mMax
		}
	}

	const defaultMin = new Date(now.getFullYear() - 10, 0, 1, 0, 0, 0, 0)
	const defaultMax = new Date(now.getFullYear() + 10, 11, 31, 23, 59, 0, 0)

	let start = parseLooseDate(minDate, false) || defaultMin
	let end = parseLooseDate(maxDate, true) || defaultMax
	if (start.getTime() > end.getTime()) {
		const tmp = start
		start = end
		end = tmp
	}

	return {
		minYear: start.getFullYear(),
		minMonth: start.getMonth() + 1,
		minDay: start.getDate(),
		minHour: start.getHours(),
		minMinute: start.getMinutes(),
		maxYear: end.getFullYear(),
		maxMonth: end.getMonth() + 1,
		maxDay: end.getDate(),
		maxHour: end.getHours(),
		maxMinute: end.getMinutes()
	}
}

function clamp(n : number, min : number, max : number) : number {
	if (n < min) return min
	if (n > max) return max
	return n
}

/** 计算给定范围内按 step 对齐后的分钟列表 */
export function buildMinuteList(min : number, max : number, step : number) : number[] {
	const s = normalizeMinuteStep(step)
	const list : number[] = []
	for (let m = 0; m <= 59; m += s) {
		if (m >= min && m <= max) {
			list.push(m)
		}
	}
	if (list.length == 0) {
		list.push(clamp(min, 0, 59))
	}
	return list
}

/** 在给定候选数值数组中选择最接近 target 的值 */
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

/** 根据上下界与分钟步长，钳制并修正 DatetimeParts */
export function clampDatetimeParts(
	mode : DatetimePickerMode,
	raw : DatetimeParts,
	bounds : DatetimeBounds,
	minuteStep : number = 1
) : DatetimeParts {
	if (mode == 'time') {
		const hour = clamp(raw.hour, bounds.minHour, bounds.maxHour)
		const minM = hour == bounds.minHour ? bounds.minMinute : 0
		const maxM = hour == bounds.maxHour ? bounds.maxMinute : 59
		const minutes = buildMinuteList(minM, maxM, minuteStep)
		const minute = pickNearestNumber(minutes, raw.minute)
		return {
			year: bounds.minYear,
			month: bounds.minMonth,
			day: bounds.minDay,
			hour,
			minute
		}
	}

	const year = clamp(raw.year, bounds.minYear, bounds.maxYear)
	const minMonth = year == bounds.minYear ? bounds.minMonth : 1
	const maxMonth = year == bounds.maxYear ? bounds.maxMonth : 12
	const month = clamp(raw.month, minMonth, maxMonth)

	const monthDays = getDaysInMonth(year, month)
	const minDay = year == bounds.minYear && month == bounds.minMonth ? bounds.minDay : 1
	const maxDay = year == bounds.maxYear && month == bounds.maxMonth ? Math.min(bounds.maxDay, monthDays) : monthDays
	const day = clamp(raw.day, minDay, maxDay)

	const minHour =
		year == bounds.minYear && month == bounds.minMonth && day == bounds.minDay
			? bounds.minHour
			: 0
	const maxHour =
		year == bounds.maxYear && month == bounds.maxMonth && day == bounds.maxDay
			? bounds.maxHour
			: 23
	const hour = clamp(raw.hour, minHour, maxHour)

	const minMinute =
		year == bounds.minYear && month == bounds.minMonth && day == bounds.minDay && hour == bounds.minHour
			? bounds.minMinute
			: 0
	const maxMinute =
		year == bounds.maxYear && month == bounds.maxMonth && day == bounds.maxDay && hour == bounds.maxHour
			? bounds.maxMinute
			: 59
	const minutes = buildMinuteList(minMinute, maxMinute, minuteStep)
	const minute = pickNearestNumber(minutes, raw.minute)

	return { year, month, day, hour, minute }
}

/** 解析外部 modelValue 为合法且已钳制的 DatetimeParts */
export function parseDatetimeModelValue(
	mode : DatetimePickerMode,
	modelValue : string | number | Date | null | undefined,
	bounds : DatetimeBounds,
	minuteStep : number = 1,
	now : Date = new Date()
) : DatetimeParts {
	if (mode == 'time') {
		let hour = now.getHours()
		let minute = now.getMinutes()
		if (typeof modelValue == 'string') {
			const match = /^(\d{1,2}):(\d{1,2})/.exec(modelValue.trim())
			if (match != null) {
				hour = parseInt(match[1])
				minute = parseInt(match[2])
			}
		} else if (modelValue instanceof Date && !isNaN(modelValue.getTime())) {
			hour = modelValue.getHours()
			minute = modelValue.getMinutes()
		} else if (typeof modelValue == 'number' && isFinite(modelValue)) {
			const d = parseLooseDate(modelValue)
			if (d != null) {
				hour = d.getHours()
				minute = d.getMinutes()
			}
		}
		return clampDatetimeParts(
			mode,
			{
				year: bounds.minYear,
				month: bounds.minMonth,
				day: bounds.minDay,
				hour,
				minute
			},
			bounds,
			minuteStep
		)
	}

	const parsed = parseLooseDate(modelValue as any) || now
	return clampDatetimeParts(
		mode,
		{
			year: parsed.getFullYear(),
			month: parsed.getMonth() + 1,
			day: parsed.getDate(),
			hour: parsed.getHours(),
			minute: parsed.getMinutes()
		},
		bounds,
		minuteStep
	)
}

/** 根据当前 parts 和范围生成 vp-picker 所需的多列选项与当前选中值数组 */
export function buildDatetimeColumns(
	mode : DatetimePickerMode,
	rawParts : DatetimeParts,
	bounds : DatetimeBounds,
	minuteStep : number = 1,
	formatter : DatetimeFormatter = defaultDatetimeFormatter
) : DatetimeColumnsResult {
	const parts = clampDatetimeParts(mode, rawParts, bounds, minuteStep)
	const types = getColumnTypes(mode)
	const columns : PickerOption[][] = []
	const values : number[] = []

	for (let i = 0; i < types.length; i++) {
		const type = types[i]
		let nums : number[] = []
		let currentVal = 0

		if (type == 'year') {
			for (let y = bounds.minYear; y <= bounds.maxYear; y++) nums.push(y)
			currentVal = parts.year
		} else if (type == 'month') {
			const minM = parts.year == bounds.minYear ? bounds.minMonth : 1
			const maxM = parts.year == bounds.maxYear ? bounds.maxMonth : 12
			for (let m = minM; m <= maxM; m++) nums.push(m)
			currentVal = parts.month
		} else if (type == 'day') {
			const monthDays = getDaysInMonth(parts.year, parts.month)
			const minD = parts.year == bounds.minYear && parts.month == bounds.minMonth ? bounds.minDay : 1
			const maxD =
				parts.year == bounds.maxYear && parts.month == bounds.maxMonth
					? Math.min(bounds.maxDay, monthDays)
					: monthDays
			for (let d = minD; d <= maxD; d++) nums.push(d)
			currentVal = parts.day
		} else if (type == 'hour') {
			const minH =
				mode == 'time'
					? bounds.minHour
					: (parts.year == bounds.minYear && parts.month == bounds.minMonth && parts.day == bounds.minDay
						? bounds.minHour
						: 0)
			const maxH =
				mode == 'time'
					? bounds.maxHour
					: (parts.year == bounds.maxYear && parts.month == bounds.maxMonth && parts.day == bounds.maxDay
						? bounds.maxHour
						: 23)
			for (let h = minH; h <= maxH; h++) nums.push(h)
			currentVal = parts.hour
		} else {
			const minMin =
				mode == 'time'
					? (parts.hour == bounds.minHour ? bounds.minMinute : 0)
					: (parts.year == bounds.minYear &&
						parts.month == bounds.minMonth &&
						parts.day == bounds.minDay &&
						parts.hour == bounds.minHour
						? bounds.minMinute
						: 0)
			const maxMin =
				mode == 'time'
					? (parts.hour == bounds.maxHour ? bounds.maxMinute : 59)
					: (parts.year == bounds.maxYear &&
						parts.month == bounds.maxMonth &&
						parts.day == bounds.maxDay &&
						parts.hour == bounds.maxHour
						? bounds.maxMinute
						: 59)
			nums = buildMinuteList(minMin, maxMin, minuteStep)
			currentVal = parts.minute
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

/** 按新滚轮值数组更新并钳制 DatetimeParts */
export function updatePartsFromValues(
	mode : DatetimePickerMode,
	prev : DatetimeParts,
	values : Array<string | number>,
	bounds : DatetimeBounds,
	minuteStep : number = 1
) : DatetimeParts {
	const types = getColumnTypes(mode)
	const next : DatetimeParts = {
		year: prev.year,
		month: prev.month,
		day: prev.day,
		hour: prev.hour,
		minute: prev.minute
	}
	for (let i = 0; i < types.length; i++) {
		const rawVal = values[i]
		const num = typeof rawVal == 'number' ? rawVal : parseInt(String(rawVal))
		if (!isFinite(num)) continue
		const type = types[i]
		if (type == 'year') next.year = num
		else if (type == 'month') next.month = num
		else if (type == 'day') next.day = num
		else if (type == 'hour') next.hour = num
		else next.minute = num
	}
	return clampDatetimeParts(mode, next, bounds, minuteStep)
}

/** 按模板格式化 DatetimeParts（支持 YYYY / MM / M / DD / D / HH / H / mm / m / ss / s 或 'timestamp'） */
export function formatDatetimeParts(
	mode : DatetimePickerMode,
	parts : DatetimeParts,
	valueFormat : string = ''
) : DatetimePickerPayload {
	const date = new Date(0)
	date.setFullYear(parts.year, parts.month - 1, parts.day)
	date.setHours(parts.hour, parts.minute, 0, 0)
	const timestamp = date.getTime()

	const fmt = valueFormat != '' ? valueFormat : getDefaultFormat(mode)
	if (fmt == 'timestamp') {
		return {
			value: timestamp,
			timestamp,
			date,
			parts: { ...parts }
		}
	}

	const formatted = fmt.replace(/YYYY|MM|M|DD|D|HH|H|mm|m|ss|s/g, (token) => {
		if (token == 'YYYY') return pad4(parts.year)
		if (token == 'MM') return pad2(parts.month)
		if (token == 'M') return String(parts.month)
		if (token == 'DD') return pad2(parts.day)
		if (token == 'D') return String(parts.day)
		if (token == 'HH') return pad2(parts.hour)
		if (token == 'H') return String(parts.hour)
		if (token == 'mm') return pad2(parts.minute)
		if (token == 'm') return String(parts.minute)
		if (token == 'ss') return '00'
		return '0'
	})

	return {
		value: formatted,
		timestamp,
		date,
		parts: { ...parts }
	}
}
