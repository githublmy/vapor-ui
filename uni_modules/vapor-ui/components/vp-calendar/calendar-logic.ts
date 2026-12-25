/**
 * vp-calendar 纯函数核心逻辑
 *
 * 负责日期解析与标准化、边界校验、动态周数月历矩阵生成、
 * 单选 / 区间（range）/ 多选（multiple）状态机与载荷拼装、
 * 快捷选择解析与激活态计算、年月速选网格生成与格式化输出。
 */

import { createDate, getDaysInMonth, pad2, parseDateByFormat } from '../../utils/date'
import { getLunarDayLabel, solarToLunar } from '../../utils/lunar'
import type { LunarDate } from '../../utils/lunar'
import { resolveEnum } from '../../utils/style'
import { t } from '../../locale/core'
import type {
	CalendarDateInput,
	CalendarDateParts,
	CalendarDay,
	CalendarDayFormatter,
	CalendarDaySelectRole,
	CalendarDisabledDate,
	CalendarFirstDayOfWeek,
	CalendarMarkers,
	CalendarMode,
	CalendarModelValue,
	CalendarMonthCell,
	CalendarMultiplePayload,
	CalendarPayload,
	CalendarRangePayload,
	CalendarResolvedShortcut,
	CalendarShortcut,
	CalendarYearCell
} from './types'

export { getDaysInMonth }

export const CALENDAR_MODES : readonly CalendarMode[] = ['single', 'range', 'multiple']

export type CalendarBounds = {
	min : CalendarDateParts | null
	max : CalendarDateParts | null
}

export type BuildMonthGridOptions = {
	selectedKey : string
	todayKey : string
	firstDayOfWeek? : CalendarFirstDayOfWeek
	bounds? : CalendarBounds
	disabledDate? : CalendarDisabledDate | null
	markers? : CalendarMarkers | null
	formatter? : CalendarDayFormatter | null
	showTodayBadge? : boolean
	showLunar? : boolean
	showFestival? : boolean
}

export type ResolveShortcutsOptions = {
	mode? : CalendarMode
	shortcuts? : CalendarShortcut[] | null
	selectedKey : string
	selectedKeys? : string[]
	firstDayOfWeek? : CalendarFirstDayOfWeek
	now? : Date
	bounds? : CalendarBounds
	disabledDate? : CalendarDisabledDate | null
	markers? : CalendarMarkers | null
	formatter? : CalendarDayFormatter | null
	showLunar? : boolean
	showFestival? : boolean
	allowSameDay? : boolean
	allowDisabledInRange? : boolean
	maxRange? : number
	maxCount? : number
}

export type RangeSelectionResult =
	| { status : 'start'; start : string; end : string }
	| { status : 'complete'; start : string; end : string; days : number }
	| { status : 'noop'; start : string; end : string }
	| { status : 'over-range'; start : string; end : string; max : number; count : number }
	| {
		status : 'disabled-in-range'
		start : string
		end : string
		disabledKey : string
		attemptedStart : string
		attemptedEnd : string
	}

export type MultipleSelectionResult =
	| { status : 'added'; keys : string[] }
	| { status : 'removed'; keys : string[] }
	| { status : 'over-range'; keys : string[]; max : number; count : number }

const DEFAULT_WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六']
const DEFAULT_MONTH_NAMES = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月']
const MS_PER_DAY = 86400000
const MAX_RANGE_SCAN_DAYS = 3660

function pad4(n : number) : string {
	let s = String(Math.abs(n))
	while (s.length < 4) s = '0' + s
	return n < 0 ? '-' + s : s
}

/** 归一化日历选择模式 */
export function resolveCalendarMode(raw : any) : CalendarMode {
	return resolveEnum<CalendarMode>(raw, CALENDAR_MODES, 'single')
}

/** 按本地时区构造当天 00:00:00 的 Date，避免 0-99 年偏移 */
export function createLocalDate(year : number, month : number, day : number) : Date {
	const d = new Date(0)
	d.setFullYear(year, month - 1, day)
	d.setHours(0, 0, 0, 0)
	return d
}

/** 将年月日拆解转为标准 YYYY-MM-DD 日期键 */
export function partsToDateKey(parts : CalendarDateParts) : string {
	return `${pad4(parts.year)}-${pad2(parts.month)}-${pad2(parts.day)}`
}

/** 将 Date 转为年月日拆解 */
export function dateToParts(date : Date) : CalendarDateParts {
	return {
		year: date.getFullYear(),
		month: date.getMonth() + 1,
		day: date.getDate()
	}
}

/** 将 Date 转为 YYYY-MM-DD */
export function dateToKey(date : Date) : string {
	return partsToDateKey(dateToParts(date))
}

/** 转为整数比较值 YYYYMMDD */
export function partsToNumber(parts : CalendarDateParts) : number {
	return parts.year * 10000 + parts.month * 100 + parts.day
}

/** 校验并解析 YYYY-MM-DD / YYYY/MM/DD 为 CalendarDateParts */
export function parseDateKey(key : string) : CalendarDateParts | null {
	if (typeof key != 'string') return null
	const m = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/.exec(key.trim())
	if (m == null) return null
	const year = parseInt(m[1], 10)
	const month = parseInt(m[2], 10)
	const day = parseInt(m[3], 10)
	if (month < 1 || month > 12 || day < 1) return null
	const maxDay = getDaysInMonth(year, month)
	if (day > maxDay) return null
	return { year, month, day }
}

/** 精确计算两个标准化日期键之间的日历天数差（end - start，基于 UTC 规避夏令时误差） */
export function diffCalendarDays(startKey : string, endKey : string) : number {
	const sp = parseDateKey(startKey)
	const ep = parseDateKey(endKey)
	if (sp == null || ep == null) return 0
	const sUtc = Date.UTC(sp.year, sp.month - 1, sp.day)
	const eUtc = Date.UTC(ep.year, ep.month - 1, ep.day)
	return Math.round((eUtc - sUtc) / MS_PER_DAY)
}

/** 按自定义 valueFormat 解析日期字符串（委托公共 parseDateByFormat） */
function parseByCustomFormat(raw : string, valueFormat : string) : CalendarDateParts | null {
	const parsed = parseDateByFormat(raw, valueFormat, {
		requireDateParts: true,
		strictTwoDigits: true
	})
	if (parsed == null) {
		return null
	}
	return { year: parsed.year, month: parsed.month, day: parsed.day }
}

/**
 * 解析任意日期入参（YYYY-MM-DD / YYYY/MM/DD / 带时间串 / 时间戳 / Date / 自定义格式）为年月日拆解
 */
export function parseCalendarDate(input : CalendarDateInput, valueFormat : string = '') : CalendarDateParts | null {
	if (input == null || input === '') return null
	if (typeof input == 'string') {
		const trimmed = input.trim()
		if (trimmed == '') return null
		const direct = parseDateKey(trimmed)
		if (direct != null) return direct
		if (valueFormat != '' && valueFormat != 'timestamp') {
			const custom = parseByCustomFormat(trimmed, valueFormat)
			if (custom != null) return custom
		}
	}
	const dt = createDate(input)
	const d = dt.toDate()
	if (d == null) return null
	return dateToParts(d)
}

/**
 * 按当前模式解析外部 modelValue 为标准化日期键数组：
 * - single: [] 或 [key]
 * - range: []、[startKey] 或有序 [startKey, endKey]
 * - multiple: 去重并按时间升序排列的 string[]
 */
export function parseCalendarModelValue(
	mode : CalendarMode,
	input : CalendarModelValue | DateInput | DateInput[] | undefined,
	valueFormat : string = ''
) : string[] {
	if (input == null || input === '') return []

	if (mode == 'single') {
		const raw = Array.isArray(input) ? (input.length > 0 ? input[0] : null) : input
		const parts = parseCalendarDate(raw as CalendarDateInput, valueFormat)
		return parts != null ? [partsToDateKey(parts)] : []
	}

	const list = Array.isArray(input) ? input : [input]
	if (mode == 'range') {
		const valid : string[] = []
		for (let i = 0; i < list.length && valid.length < 2; i++) {
			const parts = parseCalendarDate(list[i] as CalendarDateInput, valueFormat)
			if (parts != null) {
				valid.push(partsToDateKey(parts))
			}
		}
		if (valid.length == 2 && valid[0] > valid[1]) {
			return [valid[1], valid[0]]
		}
		return valid
	}

	// multiple：去重并升序排列
	const seen : Record<string, boolean> = {}
	const result : string[] = []
	for (let i = 0; i < list.length; i++) {
		const parts = parseCalendarDate(list[i] as CalendarDateInput, valueFormat)
		if (parts != null) {
			const key = partsToDateKey(parts)
			if (seen[key] !== true) {
				seen[key] = true
				result.push(key)
			}
		}
	}
	result.sort()
	return result
}

/**
 * 解析日期上下界（支持 YYYY / YYYY-MM / YYYY-MM-DD / 时间戳 / Date）。
 * 若 minDate > maxDate 则自动交换，避免面板完全不可选。
 */
function parseBoundInput(input : CalendarDateInput, isMax : boolean) : CalendarDateParts | null {
	if (input == null || input === '') return null
	if (typeof input == 'string') {
		const trimmed = input.trim()
		if (trimmed == '') return null
		const yOnly = /^(\d{4})$/.exec(trimmed)
		if (yOnly != null) {
			const year = parseInt(yOnly[1], 10)
			return isMax ? { year, month: 12, day: 31 } : { year, month: 1, day: 1 }
		}
		const ym = /^(\d{4})[-/](\d{1,2})$/.exec(trimmed)
		if (ym != null) {
			const year = parseInt(ym[1], 10)
			const month = parseInt(ym[2], 10)
			if (month < 1 || month > 12) return null
			return isMax
				? { year, month, day: getDaysInMonth(year, month) }
				: { year, month, day: 1 }
		}
	}
	return parseCalendarDate(input)
}

export function resolveCalendarBounds(minDate : CalendarDateInput, maxDate : CalendarDateInput) : CalendarBounds {
	let min = parseBoundInput(minDate, false)
	let max = parseBoundInput(maxDate, true)
	if (min != null && max != null && partsToNumber(min) > partsToNumber(max)) {
		const tmp = min
		min = max
		max = tmp
	}
	return { min, max }
}

/** 判断日期是否超出上下界 */
export function isPartsOutOfBounds(parts : CalendarDateParts, bounds? : CalendarBounds) : boolean {
	if (bounds == null) return false
	const n = partsToNumber(parts)
	if (bounds.min != null && n < partsToNumber(bounds.min)) return true
	if (bounds.max != null && n > partsToNumber(bounds.max)) return true
	return false
}

/** 判断整个月份是否完全超出上下界 */
export function isMonthOutOfBounds(year : number, month : number, bounds? : CalendarBounds) : boolean {
	if (bounds == null) return false
	const monthStart = partsToNumber({ year, month, day: 1 })
	const monthEnd = partsToNumber({ year, month, day: getDaysInMonth(year, month) })
	if (bounds.min != null && monthEnd < partsToNumber(bounds.min)) return true
	if (bounds.max != null && monthStart > partsToNumber(bounds.max)) return true
	return false
}

/** 判断整年是否完全超出上下界 */
export function isYearOutOfBounds(year : number, bounds? : CalendarBounds) : boolean {
	if (bounds == null) return false
	if (bounds.min != null && year < bounds.min.year) return true
	if (bounds.max != null && year > bounds.max.year) return true
	return false
}

/** 月份偏移计算（自动处理跨年） */
export function shiftMonth(year : number, month : number, delta : number) : { year : number; month : number } {
	const total = year * 12 + (month - 1) + delta
	const nextYear = Math.floor(total / 12)
	const nextMonth = total - nextYear * 12 + 1
	return { year: nextYear, month: nextMonth }
}

/** 将目标年月钳制在上下界允许的月份区间内 */
export function clampMonthToBounds(year : number, month : number, bounds? : CalendarBounds) : { year : number; month : number } {
	if (bounds == null) return { year, month }
	const ym = year * 12 + (month - 1)
	if (bounds.min != null) {
		const minYm = bounds.min.year * 12 + (bounds.min.month - 1)
		if (ym < minYm) return { year: bounds.min.year, month: bounds.min.month }
	}
	if (bounds.max != null) {
		const maxYm = bounds.max.year * 12 + (bounds.max.month - 1)
		if (ym > maxYm) return { year: bounds.max.year, month: bounds.max.month }
	}
	return { year, month }
}

/** 日期按天数偏移（返回新的年月日拆解） */
export function addDaysToParts(parts : CalendarDateParts, days : number) : CalendarDateParts {
	const d = createLocalDate(parts.year, parts.month, parts.day + days)
	return dateToParts(d)
}

/** 读取当前语言的星期标题列表（按 firstDayOfWeek 旋转） */
export function getWeekdayLabels(firstDayOfWeek : CalendarFirstDayOfWeek = 1) : string[] {
	const raw = t('calendar.weekdays')
	const list = typeof raw == 'string' && raw.indexOf(',') >= 0 ? raw.split(',') : DEFAULT_WEEKDAYS
	const normalized = list.length == 7 ? list : DEFAULT_WEEKDAYS
	const start = firstDayOfWeek == 1 ? 1 : 0
	const result : string[] = []
	for (let i = 0; i < 7; i++) {
		result.push(normalized[(start + i) % 7])
	}
	return result
}

/** 读取当前语言的 12 个月份短名称 */
export function getMonthNames() : string[] {
	const raw = t('calendar.monthNames')
	const list = typeof raw == 'string' && raw.indexOf(',') >= 0 ? raw.split(',') : DEFAULT_MONTH_NAMES
	return list.length == 12 ? list : DEFAULT_MONTH_NAMES
}

/** 格式化顶部年月标题（跟随语言包） */
export function formatYearMonthTitle(year : number, month : number) : string {
	const names = getMonthNames()
	const monthName = names[month - 1] != null ? names[month - 1] : String(month)
	return t('calendar.yearMonth', {
		year,
		month,
		monthPadded: pad2(month),
		monthName
	})
}

/** 格式化年份标题（跟随语言包） */
export function formatYearTitle(year : number) : string {
	return t('calendar.year', { year })
}

/** 构造单个日期单元格，并合并边界 / disabledDate / markers / formatter */
export function createCalendarDay(
	parts : CalendarDateParts,
	inCurrentMonth : boolean,
	options : BuildMonthGridOptions
) : CalendarDay {
	const date = createLocalDate(parts.year, parts.month, parts.day)
	const weekday = date.getDay()
	const dateKey = partsToDateKey(parts)
	const isToday = dateKey == options.todayKey
	const marker = options.markers != null ? options.markers[dateKey] : undefined

	let disabled = isPartsOutOfBounds(parts, options.bounds)
	if (!disabled && options.disabledDate != null) {
		try {
			disabled = Boolean(options.disabledDate(date, dateKey))
		} catch {
			disabled = false
		}
	}
	if (!disabled && marker != null && marker.disabled === true) {
		disabled = true
	}

	let lunar : LunarDate | null = null
	let isFestival = false
	let defaultBottom = ''
	let hasCustomBottom = false

	if (options.showLunar === true) {
		const lunarLabel = getLunarDayLabel(parts.year, parts.month, parts.day, options.showFestival !== false)
		lunar = lunarLabel.lunar
		if (marker != null && marker.bottomText != null) {
			defaultBottom = marker.bottomText
			hasCustomBottom = true
		} else if (lunarLabel.text != '') {
			defaultBottom = lunarLabel.text
			isFestival = lunarLabel.isFestival
		}
	} else if (marker != null && marker.bottomText != null) {
		defaultBottom = marker.bottomText
		hasCustomBottom = true
	}

	const defaultDot =
		marker != null && marker.dot !== undefined
			? marker.dot === true
			: (options.showTodayBadge !== false && isToday && defaultBottom == '')

	const cell : CalendarDay = {
		dateKey,
		year: parts.year,
		month: parts.month,
		day: parts.day,
		weekday,
		inCurrentMonth,
		isToday,
		isWeekend: weekday == 0 || weekday == 6,
		disabled,
		selected: options.selectedKey != '' && dateKey == options.selectedKey,
		topText: marker != null && marker.topText != null ? marker.topText : '',
		bottomText: defaultBottom,
		hasCustomBottom,
		dot: defaultDot,
		lunar,
		isFestival
	}

	if (options.formatter != null) {
		const patch = options.formatter({ ...cell })
		if (patch != null) {
			if (patch.topText !== undefined) cell.topText = patch.topText
			if (patch.bottomText !== undefined) {
				if (patch.bottomText !== cell.bottomText && patch.isFestival === undefined) {
					cell.isFestival = false
				}
				cell.bottomText = patch.bottomText
				cell.hasCustomBottom = true
			}
			if (patch.isFestival !== undefined) cell.isFestival = Boolean(patch.isFestival)
			if (patch.dot !== undefined) cell.dot = patch.dot
			if (patch.disabled !== undefined) cell.disabled = Boolean(patch.disabled)
		}
	}

	return cell
}

/**
 * 生成指定年月的实际周数 × 7 列（4 / 5 / 6 行）日历矩阵，避免底部多出整行下月日期
 */
export function buildMonthGrid(year : number, month : number, options : BuildMonthGridOptions) : CalendarDay[][] {
	const firstDayOfWeek = options.firstDayOfWeek == 0 ? 0 : 1
	const firstWeekday = createLocalDate(year, month, 1).getDay()
	const leadingCount = (firstWeekday - firstDayOfWeek + 7) % 7
	const daysInCurrent = getDaysInMonth(year, month)
	const rowCount = Math.ceil((leadingCount + daysInCurrent) / 7)
	const totalCells = rowCount * 7

	const prev = shiftMonth(year, month, -1)
	const daysInPrev = getDaysInMonth(prev.year, prev.month)
	const next = shiftMonth(year, month, 1)

	const flat : CalendarDay[] = []

	// 前置上月补位
	for (let i = leadingCount - 1; i >= 0; i--) {
		const d = daysInPrev - i
		flat.push(createCalendarDay({ year: prev.year, month: prev.month, day: d }, false, options))
	}

	// 当月日期
	for (let d = 1; d <= daysInCurrent; d++) {
		flat.push(createCalendarDay({ year, month, day: d }, true, options))
	}

	// 后置下月补位至当月最后一周末
	let nextDay = 1
	while (flat.length < totalCells) {
		flat.push(createCalendarDay({ year: next.year, month: next.month, day: nextDay }, false, options))
		nextDay++
	}

	const weeks : CalendarDay[][] = []
	for (let row = 0; row < rowCount; row++) {
		weeks.push(flat.slice(row * 7, row * 7 + 7))
	}
	return weeks
}

/** 判断指定日期键是否不可选（供快捷选择项、区间校验与编程式选值复用） */
export function isDateKeyDisabled(
	dateKey : string,
	bounds? : CalendarBounds,
	disabledDate? : CalendarDisabledDate | null,
	markers? : CalendarMarkers | null,
	formatter? : CalendarDayFormatter | null,
	todayKey : string = '',
	showLunar : boolean = false,
	showFestival : boolean = true
) : boolean {
	const parts = parseDateKey(dateKey)
	if (parts == null) return true
	const day = createCalendarDay(parts, true, {
		selectedKey: '',
		todayKey,
		bounds,
		disabledDate,
		markers,
		formatter,
		showTodayBadge: false,
		showLunar,
		showFestival
	})
	return day.disabled
}

/** 检查开区间 (startKey, endKey) 内是否存在禁用日期，返回首个命中日期键或空串 */
export function findFirstDisabledInRange(
	startKey : string,
	endKey : string,
	options : {
		bounds? : CalendarBounds
		disabledDate? : CalendarDisabledDate | null
		markers? : CalendarMarkers | null
		formatter? : CalendarDayFormatter | null
		todayKey? : string
		showLunar? : boolean
		showFestival? : boolean
	}
) : string {
	const sp = parseDateKey(startKey)
	const ep = parseDateKey(endKey)
	if (sp == null || ep == null) return ''
	const diff = diffCalendarDays(startKey, endKey)
	if (diff <= 1) return ''
	const limit = Math.min(diff - 1, MAX_RANGE_SCAN_DAYS)
	for (let offset = 1; offset <= limit; offset++) {
		const cur = partsToDateKey(addDaysToParts(sp, offset))
		if (
			isDateKeyDisabled(
				cur,
				options.bounds,
				options.disabledDate,
				options.markers,
				options.formatter,
				options.todayKey ?? '',
				options.showLunar === true,
				options.showFestival !== false
			)
		) {
			return cur
		}
	}
	return ''
}

/**
 * 区间模式单次点击状态机：
 * - 未选或已有完整区间 → 设为新起点；
 * - 点击早于起点 → 自动重置为新起点；
 * - 点击同日 → allowSameDay=true 完成 1 天区间，否则保持起点；
 * - 点击晚于起点 → 先检查区间内禁用日（命中时自动以点击日重置起点并通知）、再检查 maxRange，均通过则完成区间。
 */
export function applyRangeDaySelection(
	currentStart : string,
	currentEnd : string,
	clickedKey : string,
	options : {
		allowSameDay? : boolean
		allowDisabledInRange? : boolean
		maxRange? : number
		bounds? : CalendarBounds
		disabledDate? : CalendarDisabledDate | null
		markers? : CalendarMarkers | null
		formatter? : CalendarDayFormatter | null
		todayKey? : string
		showLunar? : boolean
		showFestival? : boolean
	} = {}
) : RangeSelectionResult {
	if (currentStart == '' || currentEnd != '') {
		return { status: 'start', start: clickedKey, end: '' }
	}
	if (clickedKey < currentStart) {
		return { status: 'start', start: clickedKey, end: '' }
	}
	if (clickedKey == currentStart) {
		if (options.allowSameDay === true) {
			return { status: 'complete', start: clickedKey, end: clickedKey, days: 1 }
		}
		return { status: 'noop', start: currentStart, end: '' }
	}
	if (options.allowDisabledInRange !== true) {
		const disabledKey = findFirstDisabledInRange(currentStart, clickedKey, options)
		if (disabledKey != '') {
			return {
				status: 'disabled-in-range',
				start: clickedKey,
				end: '',
				disabledKey,
				attemptedStart: currentStart,
				attemptedEnd: clickedKey
			}
		}
	}
	const days = diffCalendarDays(currentStart, clickedKey) + 1
	const maxRange = typeof options.maxRange == 'number' && isFinite(options.maxRange) && options.maxRange > 0
		? Math.floor(options.maxRange)
		: 0
	if (maxRange > 0 && days > maxRange) {
		return {
			status: 'over-range',
			start: currentStart,
			end: '',
			max: maxRange,
			count: days
		}
	}
	return {
		status: 'complete',
		start: currentStart,
		end: clickedKey,
		days
	}
}

/** 多选模式单次点击状态机（已选则取消，未选则按 maxCount 校验后升序插入） */
export function applyMultipleDaySelection(
	currentKeys : string[],
	clickedKey : string,
	maxCount : number = 0
) : MultipleSelectionResult {
	const exists = currentKeys.indexOf(clickedKey) >= 0
	if (exists) {
		const next = currentKeys.filter((k) => k != clickedKey)
		return { status: 'removed', keys: next }
	}
	const safeMax = typeof maxCount == 'number' && isFinite(maxCount) && maxCount > 0 ? Math.floor(maxCount) : 0
	if (safeMax > 0 && currentKeys.length >= safeMax) {
		return {
			status: 'over-range',
			keys: currentKeys.slice(),
			max: safeMax,
			count: currentKeys.length + 1
		}
	}
	const next = currentKeys.concat([clickedKey])
	next.sort()
	return { status: 'added', keys: next }
}

/** 推导单个日期单元格在当前模式下的选中角色 */
export function resolveDaySelectionRole(
	mode : CalendarMode,
	dateKey : string,
	draftKeys : string[],
	draftKeySet? : Record<string, boolean>
) : CalendarDaySelectRole {
	if (dateKey == '' || draftKeys.length == 0) {
		return 'none'
	}
	if (mode == 'single') {
		return draftKeys[0] == dateKey ? 'selected' : 'none'
	}
	if (mode == 'multiple') {
		if (draftKeySet != null) {
			return draftKeySet[dateKey] === true ? 'selected' : 'none'
		}
		return draftKeys.indexOf(dateKey) >= 0 ? 'selected' : 'none'
	}
	// range
	const start = draftKeys[0] || ''
	const end = draftKeys.length >= 2 ? draftKeys[1] : ''
	if (start == '') return 'none'
	if (end == '' || start == end) {
		return dateKey == start ? 'range-single' : 'none'
	}
	if (dateKey == start) return 'range-start'
	if (dateKey == end) return 'range-end'
	if (dateKey > start && dateKey < end) return 'in-range'
	return 'none'
}

/** 获取内置单选快捷选项（跟随当前语言包） */
export function getDefaultCalendarShortcuts(now : Date = new Date()) : CalendarShortcut[] {
	const base = dateToParts(now)
	return [
		{ label: t('calendar.today'), value: partsToDateKey(base) },
		{ label: t('calendar.yesterday'), value: partsToDateKey(addDaysToParts(base, -1)) },
		{ label: t('calendar.tomorrow'), value: partsToDateKey(addDaysToParts(base, 1)) },
		{ label: t('calendar.lastWeek'), value: partsToDateKey(addDaysToParts(base, -7)) },
		{ label: t('calendar.nextWeek'), value: partsToDateKey(addDaysToParts(base, 7)) }
	]
}

/** 获取内置区间模式快捷选项：近7天 / 近30天 / 本周 / 本月（跟随当前语言包） */
export function getDefaultRangeShortcuts(
	now : Date = new Date(),
	firstDayOfWeek : CalendarFirstDayOfWeek = 1
) : CalendarShortcut[] {
	const base = dateToParts(now)
	const todayStr = partsToDateKey(base)
	const weekday = createLocalDate(base.year, base.month, base.day).getDay()
	const offsetToStart = firstDayOfWeek == 1 ? (weekday + 6) % 7 : weekday
	const weekStart = addDaysToParts(base, -offsetToStart)
	const weekEnd = addDaysToParts(weekStart, 6)
	const monthStart : CalendarDateParts = { year: base.year, month: base.month, day: 1 }
	const monthEnd : CalendarDateParts = {
		year: base.year,
		month: base.month,
		day: getDaysInMonth(base.year, base.month)
	}
	return [
		{ label: t('calendar.last7Days'), value: [partsToDateKey(addDaysToParts(base, -6)), todayStr] },
		{ label: t('calendar.last30Days'), value: [partsToDateKey(addDaysToParts(base, -29)), todayStr] },
		{ label: t('calendar.thisWeek'), value: [partsToDateKey(weekStart), partsToDateKey(weekEnd)] },
		{ label: t('calendar.thisMonth'), value: [partsToDateKey(monthStart), partsToDateKey(monthEnd)] }
	]
}

function sameStringArray(a : string[], b : string[]) : boolean {
	if (a.length != b.length) return false
	for (let i = 0; i < a.length; i++) {
		if (a[i] != b[i]) return false
	}
	return true
}

/**
 * 解析快捷选择列表（支持内置默认或用户自定义），自动按 mode 计算禁用态与当前选中高亮态
 */
export function resolveCalendarShortcuts(options : ResolveShortcutsOptions) : CalendarResolvedShortcut[] {
	const mode = resolveCalendarMode(options.mode)
	const now = options.now != null ? options.now : new Date()
	const todayKey = dateToKey(now)
	const activeKeys = options.selectedKeys != null
		? options.selectedKeys
		: (options.selectedKey != '' ? [options.selectedKey] : [])

	let source : CalendarShortcut[]
	if (options.shortcuts != null) {
		source = options.shortcuts
	} else if (mode == 'range') {
		source = getDefaultRangeShortcuts(now, options.firstDayOfWeek == 0 ? 0 : 1)
	} else if (mode == 'multiple') {
		source = []
	} else {
		source = getDefaultCalendarShortcuts(now)
	}

	const result : CalendarResolvedShortcut[] = []

	for (let i = 0; i < source.length; i++) {
		const item = source[i]
		let rawValue : any = null
		if (typeof item.value == 'function') {
			try {
				rawValue = (item.value as () => any)()
			} catch {
				rawValue = null
			}
		} else {
			rawValue = item.value
		}

		const keys = parseCalendarModelValue(mode, rawValue)
		let disabled = item.disabled === true || keys.length == 0

		if (!disabled) {
			if (mode == 'single') {
				disabled = isDateKeyDisabled(
					keys[0],
					options.bounds,
					options.disabledDate,
					options.markers,
					options.formatter,
					todayKey,
					options.showLunar === true,
					options.showFestival !== false
				)
			} else if (mode == 'range') {
				if (keys.length < 2) {
					disabled = true
				} else if (keys[0] == keys[1] && options.allowSameDay !== true) {
					disabled = true
				} else {
					const maxRange = typeof options.maxRange == 'number' && isFinite(options.maxRange) && options.maxRange > 0
						? Math.floor(options.maxRange)
						: 0
					const span = diffCalendarDays(keys[0], keys[1]) + 1
					if (maxRange > 0 && span > maxRange) {
						disabled = true
					} else if (
						isDateKeyDisabled(keys[0], options.bounds, options.disabledDate, options.markers, options.formatter, todayKey, options.showLunar === true, options.showFestival !== false) ||
						isDateKeyDisabled(keys[1], options.bounds, options.disabledDate, options.markers, options.formatter, todayKey, options.showLunar === true, options.showFestival !== false)
					) {
						disabled = true
					} else if (options.allowDisabledInRange !== true) {
						const mid = findFirstDisabledInRange(keys[0], keys[1], {
							bounds: options.bounds,
							disabledDate: options.disabledDate,
							markers: options.markers,
							formatter: options.formatter,
							todayKey,
							showLunar: options.showLunar,
							showFestival: options.showFestival
						})
						if (mid != '') {
							disabled = true
						}
					}
				}
			} else {
				// multiple
				const maxCount = typeof options.maxCount == 'number' && isFinite(options.maxCount) && options.maxCount > 0
					? Math.floor(options.maxCount)
					: 0
				if (maxCount > 0 && keys.length > maxCount) {
					disabled = true
				} else {
					for (let j = 0; j < keys.length; j++) {
						if (
							isDateKeyDisabled(
								keys[j],
								options.bounds,
								options.disabledDate,
								options.markers,
								options.formatter,
								todayKey,
								options.showLunar === true,
								options.showFestival !== false
							)
						) {
							disabled = true
							break
						}
					}
				}
			}
		}

		const active = !disabled && keys.length > 0 && sameStringArray(keys, activeKeys)
		result.push({
			label: item.label,
			dateKey: keys.length > 0 ? keys[0] : '',
			dateKeys: keys,
			disabled,
			active
		})
	}
	return result
}

/** 将标准日期键格式化为单日载荷 */
export function formatCalendarPayload(
	dateKey : string,
	valueFormat : string = '',
	includeLunar : boolean = false
) : CalendarPayload | null {
	const parts = parseDateKey(dateKey)
	if (parts == null) return null
	const date = createLocalDate(parts.year, parts.month, parts.day)
	const timestamp = date.getTime()
	const value : string | number =
		valueFormat == 'timestamp'
			? timestamp
			: createDate(date).format(valueFormat != '' ? valueFormat : 'YYYY-MM-DD')
	const payload : CalendarPayload = {
		value,
		dateKey: partsToDateKey(parts),
		timestamp,
		date,
		parts
	}
	if (includeLunar) {
		payload.lunar = solarToLunar(parts.year, parts.month, parts.day)
	}
	return payload
}

/** 构造区间模式事件载荷 */
export function formatCalendarRangePayload(
	startKey : string,
	endKey : string,
	valueFormat : string = '',
	includeLunar : boolean = false,
	clickedKey : string = ''
) : CalendarRangePayload {
	const start = startKey != '' ? formatCalendarPayload(startKey, valueFormat, includeLunar) : null
	const end = endKey != '' ? formatCalendarPayload(endKey, valueFormat, includeLunar) : null
	const clicked = clickedKey != '' ? formatCalendarPayload(clickedKey, valueFormat, includeLunar) : null
	const complete = start != null && end != null
	const dateKeys : string[] = []
	const value : Array<string | number> = []
	if (start != null) {
		dateKeys.push(start.dateKey)
		value.push(start.value)
	}
	if (end != null) {
		dateKeys.push(end.dateKey)
		value.push(end.value)
	}
	const days = complete && start != null && end != null ? diffCalendarDays(start.dateKey, end.dateKey) + 1 : 0
	return {
		mode: 'range',
		value,
		dateKeys,
		start,
		end,
		days,
		complete,
		clicked
	}
}

/** 构造多选模式事件载荷 */
export function formatCalendarMultiplePayload(
	keys : string[],
	valueFormat : string = '',
	includeLunar : boolean = false,
	clickedKey : string = ''
) : CalendarMultiplePayload {
	const items : CalendarPayload[] = []
	const value : Array<string | number> = []
	const dateKeys : string[] = []
	for (let i = 0; i < keys.length; i++) {
		const p = formatCalendarPayload(keys[i], valueFormat, includeLunar)
		if (p != null) {
			items.push(p)
			value.push(p.value)
			dateKeys.push(p.dateKey)
		}
	}
	const clicked = clickedKey != '' ? formatCalendarPayload(clickedKey, valueFormat, includeLunar) : null
	return {
		mode: 'multiple',
		value,
		dateKeys,
		items,
		count: items.length,
		clicked
	}
}

/** 生成 4 行 × 3 列的月份速选网格 */
export function buildMonthPickerGrid(
	year : number,
	activeYear : number,
	activeMonth : number,
	selectedParts : CalendarDateParts | null,
	bounds? : CalendarBounds
) : CalendarMonthCell[][] {
	const names = getMonthNames()
	const rows : CalendarMonthCell[][] = []
	for (let r = 0; r < 4; r++) {
		const row : CalendarMonthCell[] = []
		for (let c = 0; c < 3; c++) {
			const month = r * 3 + c + 1
			row.push({
				year,
				month,
				label: names[month - 1],
				isCurrent: year == activeYear && month == activeMonth,
				isSelected: selectedParts != null && selectedParts.year == year && selectedParts.month == month,
				disabled: isMonthOutOfBounds(year, month, bounds)
			})
		}
		rows.push(row)
	}
	return rows
}

/** 计算年份速选页的 12 年起始年份（如 2020..2031） */
export function getYearPageStart(year : number) : number {
	return Math.floor(year / 12) * 12
}

/** 生成 4 行 × 3 列的年份速选网格 */
export function buildYearPickerGrid(
	startYear : number,
	activeYear : number,
	selectedParts : CalendarDateParts | null,
	bounds? : CalendarBounds
) : CalendarYearCell[][] {
	const rows : CalendarYearCell[][] = []
	for (let r = 0; r < 4; r++) {
		const row : CalendarYearCell[] = []
		for (let c = 0; c < 3; c++) {
			const year = startYear + r * 3 + c
			row.push({
				year,
				label: formatYearTitle(year),
				isCurrent: year == activeYear,
				isSelected: selectedParts != null && selectedParts.year == year,
				disabled: isYearOutOfBounds(year, bounds)
			})
		}
		rows.push(row)
	}
	return rows
}
