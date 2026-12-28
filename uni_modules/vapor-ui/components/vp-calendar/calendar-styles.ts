/**
 * vp-calendar 日历格与年月速选格纯样式类、底文与确认校验模块（零框架依赖）
 */

import { diffCalendarDays, findFirstDisabledInRange } from './calendar-logic'
import type {
	CalendarBounds,
	CalendarDay,
	CalendarDayFormatter,
	CalendarDayMarker,
	CalendarDaySelectRole,
	CalendarDisabledDateFn,
	CalendarMode,
	CalendarResolvedShortcut
} from './types'

/** 判定日期格是否属于实心高亮角色 */
export function isCalendarSolidRole(role : CalendarDaySelectRole) : boolean {
	return role == 'selected' || role == 'range-start' || role == 'range-end' || role == 'range-single'
}

/** 计算日期格底文（range 模式下未覆写自定义底文时优先展示起止/同日提示） */
export function resolveCalendarDayBottomText(options : {
	day : CalendarDay
	role : CalendarDaySelectRole
	mode : CalendarMode
	showOtherMonth : boolean
	draftKeys : string[]
	rangeStartText : string
	rangeEndText : string
	rangeSameDayText : string
}) : string {
	const { day, role, mode, showOtherMonth, draftKeys, rangeStartText, rangeEndText, rangeSameDayText } = options
	if (!day.inCurrentMonth && !showOtherMonth) return ''
	if (mode == 'range' && day.hasCustomBottom !== true) {
		if (role == 'range-start') {
			if (rangeStartText != '') return rangeStartText
		} else if (role == 'range-end') {
			if (rangeEndText != '') return rangeEndText
		} else if (role == 'range-single') {
			const isSameDayComplete = draftKeys.length >= 2 && draftKeys[0] == draftKeys[1]
			const text = isSameDayComplete ? rangeSameDayText : rangeStartText
			if (text != '') return text
		}
	}
	return day.bottomText
}

export function resolveShortcutItemClass(item : CalendarResolvedShortcut) : string {
	if (item.disabled) return 'vp-calendar__shortcut--disabled'
	if (item.active) return 'vp-calendar__shortcut--active'
	return ''
}

export function resolveShortcutTextClass(item : CalendarResolvedShortcut) : string {
	if (item.disabled) return 'vp-calendar__shortcut-text--disabled'
	if (item.active) return 'vp-calendar__shortcut-text--active'
	return ''
}

export function resolveCalendarDayBoxClass(
	day : CalendarDay,
	role : CalendarDaySelectRole,
	colIndex : number,
	showOtherMonth : boolean
) : string {
	if (!day.inCurrentMonth && !showOtherMonth) return ''
	if (role == 'range-start') {
		return colIndex == 6 ? 'vp-calendar__day--solid' : 'vp-calendar__day--solid vp-calendar__day--range-start'
	}
	if (role == 'range-end') {
		return colIndex == 0 ? 'vp-calendar__day--solid' : 'vp-calendar__day--solid vp-calendar__day--range-end'
	}
	if (role == 'selected' || role == 'range-single') {
		return 'vp-calendar__day--solid'
	}
	if (role == 'in-range') {
		if (colIndex == 0) return 'vp-calendar__day--in-range vp-calendar__day--in-range-first'
		if (colIndex == 6) return 'vp-calendar__day--in-range vp-calendar__day--in-range-last'
		return 'vp-calendar__day--in-range'
	}
	if (day.isToday && !day.disabled) return 'vp-calendar__day--today'
	return ''
}

export function resolveCalendarDayNumClass(day : CalendarDay, role : CalendarDaySelectRole) : string {
	if (isCalendarSolidRole(role)) return 'vp-calendar__day-num--solid'
	if (day.disabled) return 'vp-calendar__day-num--disabled'
	if (role == 'in-range') return 'vp-calendar__day-num--in-range'
	if (!day.inCurrentMonth) return 'vp-calendar__day-num--muted'
	if (day.isToday) return 'vp-calendar__day-num--today'
	if (day.isWeekend) return 'vp-calendar__day-num--weekend'
	return ''
}

export function resolveCalendarDaySubClass(
	day : CalendarDay,
	role : CalendarDaySelectRole,
	highlightFestival : boolean = false
) : string {
	if (isCalendarSolidRole(role)) return 'vp-calendar__day-sub--solid'
	if (day.disabled) return 'vp-calendar__day-sub--disabled'
	if (role == 'in-range') return 'vp-calendar__day-sub--in-range'
	if (!day.inCurrentMonth) return 'vp-calendar__day-sub--muted'
	if (day.isToday) return 'vp-calendar__day-sub--today'
	if (highlightFestival && day.isFestival) return 'vp-calendar__day-sub--festival'
	return ''
}

export function resolveCalendarDayDotClass(day : CalendarDay, role : CalendarDaySelectRole) : string {
	if (isCalendarSolidRole(role)) return 'vp-calendar__day-dot--solid'
	if (day.disabled) return 'vp-calendar__day-dot--disabled'
	return ''
}

export function resolveCalendarGridItemClass(
	isSelected : boolean,
	isCurrent : boolean,
	disabled : boolean
) : string {
	if (isSelected) return 'vp-calendar__grid-item--solid'
	if (isCurrent && !disabled) return 'vp-calendar__grid-item--current'
	return ''
}

export function resolveCalendarGridTextClass(
	isSelected : boolean,
	isCurrent : boolean,
	disabled : boolean
) : string {
	if (isSelected) return 'vp-calendar__grid-text--solid'
	if (disabled) return 'vp-calendar__grid-text--disabled'
	if (isCurrent) return 'vp-calendar__grid-text--current'
	return ''
}

export function canConfirmCalendarDraft(options : {
	mode : CalendarMode
	keys : string[]
	allowSameDay : boolean
	allowDisabledInRange : boolean
	allowEmpty : boolean
	maxRange : number | null | undefined
	bounds : CalendarBounds
	disabledDate : CalendarDisabledDateFn | null
	markers : Record<string, CalendarDayMarker> | null
	formatter : CalendarDayFormatter | null
	todayKey : string
	showLunar : boolean
	showFestival : boolean
	checkKeyDisabled : (key : string) => boolean
}) : boolean {
	const {
		mode,
		keys,
		allowSameDay,
		allowDisabledInRange,
		allowEmpty,
		maxRange,
		bounds,
		disabledDate,
		markers,
		formatter,
		todayKey,
		showLunar,
		showFestival,
		checkKeyDisabled
	} = options

	if (mode == 'single') {
		return keys.length == 1 && !checkKeyDisabled(keys[0])
	}
	if (mode == 'range') {
		if (keys.length < 2) return false
		if (keys[0] == keys[1] && !allowSameDay) return false
		if (checkKeyDisabled(keys[0]) || checkKeyDisabled(keys[1])) return false
		if (!allowDisabledInRange) {
			const mid = findFirstDisabledInRange(keys[0], keys[1], {
				bounds,
				disabledDate,
				markers,
				formatter,
				todayKey,
				showLunar,
				showFestival
			})
			if (mid != '') return false
		}
		const maxR = typeof maxRange == 'number' && isFinite(maxRange) && maxRange > 0 ? Math.floor(maxRange) : 0
		if (maxR > 0 && diffCalendarDays(keys[0], keys[1]) + 1 > maxR) return false
		return true
	}
	// multiple
	if (keys.length == 0) return allowEmpty
	for (let i = 0; i < keys.length; i++) {
		if (checkKeyDisabled(keys[i])) return false
	}
	return true
}
