/**
 * vp-datetime-picker 纯函数核心逻辑
 *
 * 负责日期边界解析、闰年天数计算、范围钳制、分/秒步长对齐与进位、
 * 滚轮多列生成、时间字符串/时间戳解析与格式化输出。
 */

import { createDate, getDaysInMonth, pad2, parseDateByFormat } from '../../utils/date'
import { t } from '../../locale/core'
import type { PickerOption } from '../vp-picker/types'
import type {
	DatetimeBoundInput,
	DatetimeColumnType,
	DatetimeFormatter,
	DatetimeParts,
	DatetimePickerMode,
	DatetimePickerPayload
} from './types'

export { getDaysInMonth }

export type DatetimeBounds = {
	minYear : number
	minMonth : number
	minDay : number
	minHour : number
	minMinute : number
	minSecond : number
	maxYear : number
	maxMonth : number
	maxDay : number
	maxHour : number
	maxMinute : number
	maxSecond : number
}

export type DatetimeColumnsResult = {
	types : DatetimeColumnType[]
	columns : PickerOption[][]
	values : number[]
	parts : DatetimeParts
}

function hasSecondColumn(mode : DatetimePickerMode, showSecond : boolean) : boolean {
	return showSecond === true && (mode == 'datetime' || mode == 'time')
}

/** 返回各模式对应的列类型序列（datetime / time 模式下 showSecond=true 时追加秒列） */
export function getColumnTypes(mode : DatetimePickerMode, showSecond : boolean = false) : DatetimeColumnType[] {
	if (mode == 'datetime') {
		return showSecond ? ['year', 'month', 'day', 'hour', 'minute', 'second'] : ['year', 'month', 'day', 'hour', 'minute']
	}
	if (mode == 'time') {
		return showSecond ? ['hour', 'minute', 'second'] : ['hour', 'minute']
	}
	if (mode == 'year-month') return ['year', 'month']
	if (mode == 'year') return ['year']
	return ['year', 'month', 'day']
}

/** 返回各模式的默认格式化模板 */
export function getDefaultFormat(mode : DatetimePickerMode, showSecond : boolean = false) : string {
	if (mode == 'datetime') return showSecond ? 'YYYY-MM-DD HH:mm:ss' : 'YYYY-MM-DD HH:mm'
	if (mode == 'time') return showSecond ? 'HH:mm:ss' : 'HH:mm'
	if (mode == 'year-month') return 'YYYY-MM'
	if (mode == 'year') return 'YYYY'
	return 'YYYY-MM-DD'
}

/** 默认列标签文案（跟随当前语言包） */
export function defaultDatetimeFormatter(type : DatetimeColumnType, value : number) : string {
	if (type == 'year') return t('datetimePicker.year', { value })
	if (type == 'month') return t('datetimePicker.month', { value: pad2(value) })
	if (type == 'day') return t('datetimePicker.day', { value: pad2(value) })
	if (type == 'hour') return t('datetimePicker.hour', { value: pad2(value) })
	if (type == 'minute') return t('datetimePicker.minute', { value: pad2(value) })
	return t('datetimePicker.second', { value: pad2(value) })
}

/** 规范化分钟/秒步长（限定在 1..30 的整数） */
export function normalizeTimeStep(step : number | undefined) : number {
	if (step == null || !isFinite(step)) return 1
	const n = Math.floor(step)
	if (n < 1) return 1
	if (n > 30) return 30
	return n
}

/** 规范化分钟步长（限定在 1..30 的整数） */
export function normalizeMinuteStep(step : number | undefined) : number {
	return normalizeTimeStep(step)
}

/** 规范化秒步长（限定在 1..30 的整数） */
export function normalizeSecondStep(step : number | undefined) : number {
	return normalizeTimeStep(step)
}

/**
 * 将 DateInput 解析为 Date，支持 YYYY / YYYY-MM / YYYY-MM-DD[ HH:mm[:ss]] / 时间戳 / Date。
 * 当 isEndOfRange 为 true（解析 maxDate 上界）时：
 * - YYYY 自动补齐至 12-31 23:59:59；
 * - YYYY-MM 自动补齐至月末 23:59:59；
 * - 不带时分的 YYYY-MM-DD 自动补齐至当日 23:59:59；
 * - 不带秒的 YYYY-MM-DD HH:mm 自动补齐至 :59。
 */
export function parseLooseDate(input : DatetimeBoundInput, isEndOfRange : boolean = false) : Date | null {
	if (input == null || input === '') return null
	if (typeof input == 'string') {
		const trimmed = input.trim()
		if (trimmed == '') return null
		// 兼容 YYYY
		const yOnly = /^(\d{4})$/.exec(trimmed)
		if (yOnly != null) {
			const year = parseInt(yOnly[1], 10)
			const d = new Date(0)
			if (isEndOfRange) {
				d.setFullYear(year, 11, 31)
				d.setHours(23, 59, 59, 0)
			} else {
				d.setFullYear(year, 0, 1)
				d.setHours(0, 0, 0, 0)
			}
			return d
		}
		// 兼容 YYYY-MM 或 YYYY/MM
		const ym = /^(\d{4})[-/](\d{1,2})$/.exec(trimmed)
		if (ym != null) {
			const year = parseInt(ym[1], 10)
			const month = parseInt(ym[2], 10)
			if (month >= 1 && month <= 12) {
				const d = new Date(0)
				if (isEndOfRange) {
					d.setFullYear(year, month - 1, getDaysInMonth(year, month))
					d.setHours(23, 59, 59, 0)
				} else {
					d.setFullYear(year, month - 1, 1)
					d.setHours(0, 0, 0, 0)
				}
				return d
			}
			return null
		}
		// 兼容不带时分的 YYYY-MM-DD 或 YYYY/MM/DD，作为上界时补齐至 23:59:59
		const ymdOnly = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/.exec(trimmed)
		if (ymdOnly != null && isEndOfRange) {
			const dt = createDate(trimmed)
			if (!dt.isValid()) return null
			const d = dt.toDate()
			if (d == null) return null
			d.setHours(23, 59, 59, 0)
			return d
		}
		// 兼容不带秒的 YYYY-MM-DD HH:mm，作为上界时补齐至 :59
		const ymdHmOnly = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})[ T](\d{1,2}):(\d{1,2})$/.exec(trimmed)
		if (ymdHmOnly != null && isEndOfRange) {
			const dt = createDate(trimmed)
			if (!dt.isValid()) return null
			const d = dt.toDate()
			if (d == null) return null
			d.setSeconds(59, 0)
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
	now : Date = new Date(),
	minSecond : number = 0,
	maxSecond : number = 59
) : DatetimeBounds {
	if (mode == 'time') {
		let hMin = Math.max(0, Math.min(23, Math.floor(isFinite(minHour) ? minHour : 0)))
		let hMax = Math.max(0, Math.min(23, Math.floor(isFinite(maxHour) ? maxHour : 23)))
		let mMin = Math.max(0, Math.min(59, Math.floor(isFinite(minMinute) ? minMinute : 0)))
		let mMax = Math.max(0, Math.min(59, Math.floor(isFinite(maxMinute) ? maxMinute : 59)))
		let sMin = Math.max(0, Math.min(59, Math.floor(isFinite(minSecond) ? minSecond : 0)))
		let sMax = Math.max(0, Math.min(59, Math.floor(isFinite(maxSecond) ? maxSecond : 59)))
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
		const y = now.getFullYear()
		const mo = now.getMonth() + 1
		const da = now.getDate()
		return {
			minYear: y,
			minMonth: mo,
			minDay: da,
			minHour: hMin,
			minMinute: mMin,
			minSecond: sMin,
			maxYear: y,
			maxMonth: mo,
			maxDay: da,
			maxHour: hMax,
			maxMinute: mMax,
			maxSecond: sMax
		}
	}

	const defaultMin = new Date(0)
	defaultMin.setFullYear(now.getFullYear() - 10, 0, 1)
	defaultMin.setHours(0, 0, 0, 0)
	const defaultMax = new Date(0)
	defaultMax.setFullYear(now.getFullYear() + 10, 11, 31)
	defaultMax.setHours(23, 59, 59, 0)

	let start = parseLooseDate(minDate, false) || defaultMin
	let end = parseLooseDate(maxDate, true) || defaultMax
	if (start.getTime() > end.getTime()) {
		// 边界倒置时按交换后的角色重新解析（避免把简写年份/月份的首尾区间吞掉）
		const swappedStart = parseLooseDate(maxDate, false) || end
		const swappedEnd = parseLooseDate(minDate, true) || start
		if (swappedStart.getTime() <= swappedEnd.getTime()) {
			start = swappedStart
			end = swappedEnd
		} else {
			const tmp = start
			start = end
			end = tmp
		}
	}

	return {
		minYear: start.getFullYear(),
		minMonth: start.getMonth() + 1,
		minDay: start.getDate(),
		minHour: start.getHours(),
		minMinute: start.getMinutes(),
		minSecond: start.getSeconds(),
		maxYear: end.getFullYear(),
		maxMonth: end.getMonth() + 1,
		maxDay: end.getDate(),
		maxHour: end.getHours(),
		maxMinute: end.getMinutes(),
		maxSecond: end.getSeconds()
	}
}

function clamp(n : number, min : number, max : number) : number {
	if (n < min) return min
	if (n > max) return max
	return n
}

/** 计算给定范围内按 step 对齐后的数值列表（用于分钟/秒列） */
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

/** 计算给定范围内按 step 对齐后的分钟列表 */
export function buildMinuteList(min : number, max : number, step : number) : number[] {
	return buildSteppedList(min, max, step)
}

/** 计算给定范围内按 step 对齐后的秒列表 */
export function buildSecondList(min : number, max : number, step : number) : number[] {
	return buildSteppedList(min, max, step)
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

/**
 * 分/秒步长下界进位对齐：
 * 1. 先检查秒步长：当 showSecond && secondStep > 1 且下界所在分钟不存在满足 `s % step == 0 && s >= minSecond` 的合法秒时，
 *    将下界进位至下一整分（:00），仅当不超过上界时生效；
 * 2. 再检查分钟步长：当 minuteStep > 1 且下界所在小时不存在满足 `m % step == 0 && m >= minMinute` 的合法分钟时，
 *    将下界进位至下一整点（:00:00），仅当不超过上界时生效。
 */
function alignBoundsForSteps(
	mode : DatetimePickerMode,
	rawBounds : DatetimeBounds,
	minuteStep : number,
	showSecond : boolean,
	secondStep : number
) : DatetimeBounds {
	if (mode != 'datetime' && mode != 'time') {
		return rawBounds
	}

	let bounds = rawBounds
	const withSec = hasSecondColumn(mode, showSecond)

	// 1. 秒步长进位
	const sStep = normalizeSecondStep(secondStep)
	if (withSec && sStep > 1) {
		const firstStepSec = Math.ceil(bounds.minSecond / sStep) * sStep
		if (firstStepSec > 59) {
			if (mode == 'time') {
				const minSecTotal = bounds.minHour * 3600 + bounds.minMinute * 60 + bounds.minSecond
				const maxSecTotal = bounds.maxHour * 3600 + bounds.maxMinute * 60 + bounds.maxSecond
				const nextMinTotal = minSecTotal - bounds.minSecond + 60
				if (nextMinTotal <= maxSecTotal) {
					bounds = {
						...bounds,
						minHour: Math.floor(nextMinTotal / 3600),
						minMinute: Math.floor((nextMinTotal % 3600) / 60),
						minSecond: 0
					}
				}
			} else {
				const nextMin = new Date(0)
				nextMin.setFullYear(bounds.minYear, bounds.minMonth - 1, bounds.minDay)
				nextMin.setHours(bounds.minHour, bounds.minMinute + 1, 0, 0)
				const maxDateObj = new Date(0)
				maxDateObj.setFullYear(bounds.maxYear, bounds.maxMonth - 1, bounds.maxDay)
				maxDateObj.setHours(bounds.maxHour, bounds.maxMinute, bounds.maxSecond, 0)
				if (nextMin.getTime() <= maxDateObj.getTime()) {
					bounds = {
						...bounds,
						minYear: nextMin.getFullYear(),
						minMonth: nextMin.getMonth() + 1,
						minDay: nextMin.getDate(),
						minHour: nextMin.getHours(),
						minMinute: nextMin.getMinutes(),
						minSecond: 0
					}
				}
			}
		}
	}

	// 2. 分钟步长进位
	const mStep = normalizeMinuteStep(minuteStep)
	if (mStep > 1) {
		const firstStepMin = Math.ceil(bounds.minMinute / mStep) * mStep
		if (firstStepMin > 59) {
			if (mode == 'time') {
				if (bounds.minHour < bounds.maxHour) {
					bounds = {
						...bounds,
						minHour: bounds.minHour + 1,
						minMinute: 0,
						minSecond: 0
					}
				}
			} else {
				const nextHour = new Date(0)
				nextHour.setFullYear(bounds.minYear, bounds.minMonth - 1, bounds.minDay)
				nextHour.setHours(bounds.minHour + 1, 0, 0, 0)
				const maxDateObj = new Date(0)
				maxDateObj.setFullYear(bounds.maxYear, bounds.maxMonth - 1, bounds.maxDay)
				maxDateObj.setHours(bounds.maxHour, bounds.maxMinute, withSec ? bounds.maxSecond : 0, 0)
				if (nextHour.getTime() <= maxDateObj.getTime()) {
					bounds = {
						...bounds,
						minYear: nextHour.getFullYear(),
						minMonth: nextHour.getMonth() + 1,
						minDay: nextHour.getDate(),
						minHour: nextHour.getHours(),
						minMinute: 0,
						minSecond: 0
					}
				}
			}
		}
	}

	return bounds
}

/** 根据上下界与分/秒步长，钳制并修正 DatetimeParts */
export function clampDatetimeParts(
	mode : DatetimePickerMode,
	raw : Partial<DatetimeParts> & { year : number; month : number; day : number; hour : number; minute : number },
	rawBounds : DatetimeBounds,
	minuteStep : number = 1,
	showSecond : boolean = false,
	secondStep : number = 1
) : DatetimeParts {
	const withSec = hasSecondColumn(mode, showSecond)
	const bounds = alignBoundsForSteps(mode, rawBounds, minuteStep, withSec, secondStep)
	const rawSecond = typeof raw.second == 'number' && isFinite(raw.second) ? raw.second : 0

	if (mode == 'time') {
		let clampedToMin = false
		let clampedToMax = false
		const hour = clamp(raw.hour, bounds.minHour, bounds.maxHour)
		if (raw.hour < bounds.minHour) clampedToMin = true
		else if (raw.hour > bounds.maxHour) clampedToMax = true

		const minM = hour == bounds.minHour ? bounds.minMinute : 0
		const maxM = hour == bounds.maxHour ? bounds.maxMinute : 59
		const minutes = buildMinuteList(minM, maxM, minuteStep)
		const targetMinute = clampedToMin ? minM : (clampedToMax ? maxM : raw.minute)
		const minute = pickNearestNumber(minutes, targetMinute)
		if (!clampedToMin && !clampedToMax) {
			if (raw.minute < minM) clampedToMin = true
			else if (raw.minute > maxM) clampedToMax = true
		}

		let second = 0
		if (withSec) {
			const minS = hour == bounds.minHour && minute == bounds.minMinute ? bounds.minSecond : 0
			const maxS = hour == bounds.maxHour && minute == bounds.maxMinute ? bounds.maxSecond : 59
			const seconds = buildSecondList(minS, maxS, secondStep)
			const targetSecond = clampedToMin ? minS : (clampedToMax ? maxS : rawSecond)
			second = pickNearestNumber(seconds, targetSecond)
		}
		return {
			year: bounds.minYear,
			month: bounds.minMonth,
			day: bounds.minDay,
			hour,
			minute,
			second
		}
	}

	let clampedToMin = false
	let clampedToMax = false

	const year = clamp(raw.year, bounds.minYear, bounds.maxYear)
	if (raw.year < bounds.minYear) clampedToMin = true
	else if (raw.year > bounds.maxYear) clampedToMax = true

	const minMonth = year == bounds.minYear ? bounds.minMonth : 1
	const maxMonth = year == bounds.maxYear ? bounds.maxMonth : 12
	const targetMonth = clampedToMin ? minMonth : (clampedToMax ? maxMonth : raw.month)
	const month = clamp(targetMonth, minMonth, maxMonth)
	if (!clampedToMin && !clampedToMax) {
		if (raw.month < minMonth) clampedToMin = true
		else if (raw.month > maxMonth) clampedToMax = true
	}

	const monthDays = getDaysInMonth(year, month)
	const minDay = year == bounds.minYear && month == bounds.minMonth ? bounds.minDay : 1
	const maxDay = year == bounds.maxYear && month == bounds.maxMonth ? Math.min(bounds.maxDay, monthDays) : monthDays
	const targetDay = clampedToMin ? minDay : (clampedToMax ? maxDay : raw.day)
	const day = clamp(targetDay, minDay, maxDay)
	if (!clampedToMin && !clampedToMax) {
		if (raw.day < minDay) clampedToMin = true
		else if (year == bounds.maxYear && month == bounds.maxMonth && raw.day > bounds.maxDay) clampedToMax = true
	}

	const minHour =
		year == bounds.minYear && month == bounds.minMonth && day == bounds.minDay
			? bounds.minHour
			: 0
	const maxHour =
		year == bounds.maxYear && month == bounds.maxMonth && day == bounds.maxDay
			? bounds.maxHour
			: 23
	const targetHour = clampedToMin ? minHour : (clampedToMax ? maxHour : raw.hour)
	const hour = clamp(targetHour, minHour, maxHour)
	if (!clampedToMin && !clampedToMax) {
		if (raw.hour < minHour) clampedToMin = true
		else if (raw.hour > maxHour) clampedToMax = true
	}

	const minMinute =
		year == bounds.minYear && month == bounds.minMonth && day == bounds.minDay && hour == bounds.minHour
			? bounds.minMinute
			: 0
	const maxMinute =
		year == bounds.maxYear && month == bounds.maxMonth && day == bounds.maxDay && hour == bounds.maxHour
			? bounds.maxMinute
			: 59
	const minutes = buildMinuteList(minMinute, maxMinute, minuteStep)
	const targetMinute = clampedToMin ? minMinute : (clampedToMax ? maxMinute : raw.minute)
	const minute = pickNearestNumber(minutes, targetMinute)
	if (!clampedToMin && !clampedToMax) {
		if (raw.minute < minMinute) clampedToMin = true
		else if (raw.minute > maxMinute) clampedToMax = true
	}

	let second = 0
	if (withSec) {
		const minSecond =
			year == bounds.minYear &&
			month == bounds.minMonth &&
			day == bounds.minDay &&
			hour == bounds.minHour &&
			minute == bounds.minMinute
				? bounds.minSecond
				: 0
		const maxSecond =
			year == bounds.maxYear &&
			month == bounds.maxMonth &&
			day == bounds.maxDay &&
			hour == bounds.maxHour &&
			minute == bounds.maxMinute
				? bounds.maxSecond
				: 59
		const seconds = buildSecondList(minSecond, maxSecond, secondStep)
		const targetSecond = clampedToMin ? minSecond : (clampedToMax ? maxSecond : rawSecond)
		second = pickNearestNumber(seconds, targetSecond)
	}

	return { year, month, day, hour, minute, second }
}

/** 按自定义 valueFormat（含中文格式如 YYYY年MM月DD日 / HH时mm分ss秒）反向提取日期时间段 */
function parseByValueFormat(text : string, format : string, fallback : Date) : DatetimeParts | null {
	const parsed = parseDateByFormat(text, format, { fallback, requireDateParts: false })
	if (parsed == null) {
		return null
	}
	return {
		year: parsed.year,
		month: parsed.month,
		day: parsed.day,
		hour: parsed.hour,
		minute: parsed.minute,
		second: parsed.second
	}
}

/** 解析外部 modelValue 为合法且已钳制的 DatetimeParts */
export function parseDatetimeModelValue(
	mode : DatetimePickerMode,
	modelValue : string | number | Date | null | undefined,
	bounds : DatetimeBounds,
	minuteStep : number = 1,
	now : Date = new Date(),
	valueFormat : string = '',
	showSecond : boolean = false,
	secondStep : number = 1
) : DatetimeParts {
	const hasCustomFormat = valueFormat != '' && valueFormat != 'timestamp'
	if (mode == 'time') {
		let hour = now.getHours()
		let minute = now.getMinutes()
		let second = now.getSeconds()
		if (typeof modelValue == 'string') {
			const trimmed = modelValue.trim()
			let parsedByCustom = false
			if (hasCustomFormat) {
				const customParsed = parseByValueFormat(trimmed, valueFormat, now)
				if (customParsed != null) {
					hour = customParsed.hour
					minute = customParsed.minute
					second = customParsed.second
					parsedByCustom = true
				}
			}
			if (!parsedByCustom) {
				const match = /^(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?/.exec(trimmed)
				if (match != null) {
					hour = parseInt(match[1], 10)
					minute = parseInt(match[2], 10)
					second = match[3] != null ? parseInt(match[3], 10) : 0
				}
			}
		} else if (modelValue instanceof Date && !isNaN(modelValue.getTime())) {
			hour = modelValue.getHours()
			minute = modelValue.getMinutes()
			second = modelValue.getSeconds()
		} else if (typeof modelValue == 'number' && isFinite(modelValue)) {
			const d = parseLooseDate(modelValue)
			if (d != null) {
				hour = d.getHours()
				minute = d.getMinutes()
				second = d.getSeconds()
			}
		}
		return clampDatetimeParts(
			mode,
			{
				year: bounds.minYear,
				month: bounds.minMonth,
				day: bounds.minDay,
				hour,
				minute,
				second
			},
			bounds,
			minuteStep,
			showSecond,
			secondStep
		)
	}

	// 显式指定自定义字符串格式时优先按 valueFormat 精确解析，避免紧凑数字（YYYYMMDDHHmmss）被当成时间戳或欧式 DD/MM/YYYY 误按美式解析
	if (typeof modelValue == 'string' && hasCustomFormat) {
		const customParts = parseByValueFormat(modelValue.trim(), valueFormat, now)
		if (customParts != null) {
			return clampDatetimeParts(mode, customParts, bounds, minuteStep, showSecond, secondStep)
		}
	}
	let parsed = parseLooseDate(modelValue as any)
	if (parsed == null) {
		parsed = now
	}
	return clampDatetimeParts(
		mode,
		{
			year: parsed.getFullYear(),
			month: parsed.getMonth() + 1,
			day: parsed.getDate(),
			hour: parsed.getHours(),
			minute: parsed.getMinutes(),
			second: parsed.getSeconds()
		},
		bounds,
		minuteStep,
		showSecond,
		secondStep
	)
}

/** 根据当前 parts 和范围生成 vp-picker 所需的多列选项与当前选中值数组 */
export function buildDatetimeColumns(
	mode : DatetimePickerMode,
	rawParts : Partial<DatetimeParts> & { year : number; month : number; day : number; hour : number; minute : number },
	rawBounds : DatetimeBounds,
	minuteStep : number = 1,
	formatter : DatetimeFormatter = defaultDatetimeFormatter,
	showSecond : boolean = false,
	secondStep : number = 1
) : DatetimeColumnsResult {
	const withSec = hasSecondColumn(mode, showSecond)
	const bounds = alignBoundsForSteps(mode, rawBounds, minuteStep, withSec, secondStep)
	const parts = clampDatetimeParts(mode, rawParts, bounds, minuteStep, withSec, secondStep)
	const types = getColumnTypes(mode, withSec)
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
		} else if (type == 'minute') {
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
		} else {
			const minSec =
				mode == 'time'
					? (parts.hour == bounds.minHour && parts.minute == bounds.minMinute ? bounds.minSecond : 0)
					: (parts.year == bounds.minYear &&
						parts.month == bounds.minMonth &&
						parts.day == bounds.minDay &&
						parts.hour == bounds.minHour &&
						parts.minute == bounds.minMinute
						? bounds.minSecond
						: 0)
			const maxSec =
				mode == 'time'
					? (parts.hour == bounds.maxHour && parts.minute == bounds.maxMinute ? bounds.maxSecond : 59)
					: (parts.year == bounds.maxYear &&
						parts.month == bounds.maxMonth &&
						parts.day == bounds.maxDay &&
						parts.hour == bounds.maxHour &&
						parts.minute == bounds.maxMinute
						? bounds.maxSecond
						: 59)
			nums = buildSecondList(minSec, maxSec, secondStep)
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

/** 按新滚轮值数组更新并钳制 DatetimeParts */
export function updatePartsFromValues(
	mode : DatetimePickerMode,
	prev : Partial<DatetimeParts> & { year : number; month : number; day : number; hour : number; minute : number },
	values : Array<string | number>,
	bounds : DatetimeBounds,
	minuteStep : number = 1,
	showSecond : boolean = false,
	secondStep : number = 1
) : DatetimeParts {
	const withSec = hasSecondColumn(mode, showSecond)
	const types = getColumnTypes(mode, withSec)
	const next : DatetimeParts = {
		year: prev.year,
		month: prev.month,
		day: prev.day,
		hour: prev.hour,
		minute: prev.minute,
		second: typeof prev.second == 'number' && isFinite(prev.second) ? prev.second : 0
	}
	for (let i = 0; i < types.length; i++) {
		const rawVal = values[i]
		const num = typeof rawVal == 'number' ? rawVal : parseInt(String(rawVal), 10)
		if (!isFinite(num)) continue
		const type = types[i]
		if (type == 'year') next.year = num
		else if (type == 'month') next.month = num
		else if (type == 'day') next.day = num
		else if (type == 'hour') next.hour = num
		else if (type == 'minute') next.minute = num
		else next.second = num
	}
	return clampDatetimeParts(mode, next, bounds, minuteStep, withSec, secondStep)
}

/** 按模板格式化 DatetimeParts（复用 utils/date.ts，支持 YYYY / YY / MM / M / DD / D / HH / H / mm / m / ss / s / SSS / [...] 转义或 'timestamp'） */
export function formatDatetimeParts(
	mode : DatetimePickerMode,
	rawParts : Partial<DatetimeParts> & { year : number; month : number; day : number; hour : number; minute : number },
	valueFormat : string = '',
	showSecond : boolean = false
) : DatetimePickerPayload {
	const withSec = hasSecondColumn(mode, showSecond)
	const second = withSec && typeof rawParts.second == 'number' && isFinite(rawParts.second) ? rawParts.second : 0
	const parts : DatetimeParts = {
		year: rawParts.year,
		month: rawParts.month,
		day: rawParts.day,
		hour: rawParts.hour,
		minute: rawParts.minute,
		second
	}
	const date = new Date(0)
	date.setFullYear(parts.year, parts.month - 1, parts.day)
	date.setHours(parts.hour, parts.minute, parts.second, 0)
	const timestamp = date.getTime()

	const fmt = valueFormat != '' ? valueFormat : getDefaultFormat(mode, withSec)
	if (fmt == 'timestamp') {
		return {
			value: timestamp,
			timestamp,
			date,
			parts
		}
	}

	const formatted = createDate(date).format(fmt)

	return {
		value: formatted,
		timestamp,
		date,
		parts
	}
}
