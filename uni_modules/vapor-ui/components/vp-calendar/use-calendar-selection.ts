/**
 * vp-calendar 单选 / 区间 / 多选与快捷项选择状态流转模块
 */

import type { ComputedRef, Ref } from 'vue'
import {
	applyMultipleDaySelection,
	applyRangeDaySelection,
	formatCalendarMultiplePayload,
	formatCalendarPayload,
	formatCalendarRangePayload
} from './calendar-logic'
import type {
	CalendarBounds,
	CalendarDay,
	CalendarDayFormatter,
	CalendarDayMarker,
	CalendarDisabledDateFn,
	CalendarEventPayload,
	CalendarMode,
	CalendarOverRangePayload,
	CalendarRangeDisabledPayload,
	CalendarResolvedShortcut,
	CalendarShortcutEventPayload
} from './types'

export type UseCalendarSelectionOptions = {
	resolvedMode : ComputedRef<CalendarMode>
	draftKeys : Ref<string[]>
	draftKey : ComputedRef<string>
	bounds : ComputedRef<CalendarBounds>
	todayKey : ComputedRef<string>
	canConfirm : ComputedRef<boolean>
	getInline : () => boolean
	getShowConfirm : () => boolean
	getShowOtherMonth : () => boolean
	getValueFormat : () => string
	getShowLunar : () => boolean
	getShowFestival : () => boolean
	getAllowSameDay : () => boolean
	getAllowDisabledInRange : () => boolean
	getMaxRange : () => number
	getMaxCount : () => number
	getDisabledDate : () => CalendarDisabledDateFn | null
	getMarkers : () => Record<string, CalendarDayMarker> | null
	getFormatter : () => CalendarDayFormatter | null
	sameKeys : (a : string[], b : string[]) => boolean
	jumpToDateKeyIfNeeded : (dateKey : string, jumpToMonth : boolean) => void
	commitModelValue : (value : string | number | Array<string | number>, closePopup : boolean) => void
	buildCurrentPayload : (clickedKey? : string) => CalendarEventPayload | null
	onSelect : (payload : CalendarEventPayload) => void
	onChange : (payload : CalendarEventPayload) => void
	onConfirmEvent : (payload : CalendarEventPayload) => void
	onShortcut : (payload : CalendarShortcutEventPayload) => void
	onOverRange : (payload : CalendarOverRangePayload) => void
	onRangeDisabled : (payload : CalendarRangeDisabledPayload) => void
}

export function useCalendarSelection(options : UseCalendarSelectionOptions) {
	function applySingleSelection(
		dateKey : string,
		jumpToMonth : boolean,
		shortcutMeta : { label : string; index : number } | null
	) : void {
		const payload = formatCalendarPayload(dateKey, options.getValueFormat(), options.getShowLunar())
		if (payload == null) return

		const changed = options.draftKey.value !== dateKey
		options.draftKeys.value = [dateKey]
		options.jumpToDateKeyIfNeeded(dateKey, jumpToMonth)

		options.onSelect(payload)
		if (shortcutMeta != null) {
			options.onShortcut({
				...payload,
				label: shortcutMeta.label,
				index: shortcutMeta.index
			})
		}
		if (changed) {
			options.onChange(payload)
		}

		if (options.getInline()) {
			options.commitModelValue(payload.value, false)
		} else if (!options.getShowConfirm()) {
			options.commitModelValue(payload.value, true)
			options.onConfirmEvent(payload)
		}
	}

	function applyRangeClick(dateKey : string, jumpToMonth : boolean) : void {
		const prevStart = options.draftKeys.value.length > 0 ? options.draftKeys.value[0] : ''
		const prevEnd = options.draftKeys.value.length >= 2 ? options.draftKeys.value[1] : ''
		const res = applyRangeDaySelection(prevStart, prevEnd, dateKey, {
			allowSameDay: options.getAllowSameDay(),
			allowDisabledInRange: options.getAllowDisabledInRange(),
			maxRange: options.getMaxRange(),
			bounds: options.bounds.value,
			disabledDate: options.getDisabledDate(),
			markers: options.getMarkers(),
			formatter: options.getFormatter(),
			todayKey: options.todayKey.value,
			showLunar: options.getShowLunar(),
			showFestival: options.getShowFestival()
		})

		if (res.status == 'over-range') {
			options.onOverRange({ mode: 'range', max: res.max, count: res.count })
			return
		}
		if (res.status == 'noop') {
			return
		}
		if (res.status == 'disabled-in-range') {
			options.onRangeDisabled({
				start: res.attemptedStart,
				end: res.attemptedEnd,
				disabledKey: res.disabledKey
			})
		}

		const nextKeys = res.end != '' ? [res.start, res.end] : [res.start]
		const changed = !options.sameKeys(options.draftKeys.value, nextKeys)
		options.draftKeys.value = nextKeys
		options.jumpToDateKeyIfNeeded(dateKey, jumpToMonth)

		const payload = formatCalendarRangePayload(res.start, res.end, options.getValueFormat(), options.getShowLunar(), dateKey)
		options.onSelect(payload)
		if (changed) {
			options.onChange(payload)
		}
		if (payload.complete) {
			if (options.getInline()) {
				options.commitModelValue(payload.value, false)
			} else if (!options.getShowConfirm()) {
				options.commitModelValue(payload.value, true)
				options.onConfirmEvent(payload)
			}
		}
	}

	function applyMultipleClick(dateKey : string, jumpToMonth : boolean) : void {
		const res = applyMultipleDaySelection(options.draftKeys.value, dateKey, options.getMaxCount())
		if (res.status == 'over-range') {
			options.onOverRange({ mode: 'multiple', max: res.max, count: res.count })
			return
		}
		options.draftKeys.value = res.keys
		options.jumpToDateKeyIfNeeded(dateKey, jumpToMonth)

		const payload = formatCalendarMultiplePayload(res.keys, options.getValueFormat(), options.getShowLunar(), dateKey)
		options.onSelect(payload)
		options.onChange(payload)

		if (options.getInline() || !options.getShowConfirm()) {
			options.commitModelValue(payload.value, false)
		}
	}

	function onDayClick(day : CalendarDay) : void {
		if (!day.inCurrentMonth && !options.getShowOtherMonth()) return
		if (day.disabled) return
		const jump = !day.inCurrentMonth
		const mode = options.resolvedMode.value
		if (mode == 'single') {
			applySingleSelection(day.dateKey, jump, null)
		} else if (mode == 'range') {
			applyRangeClick(day.dateKey, jump)
		} else {
			applyMultipleClick(day.dateKey, jump)
		}
	}

	function onShortcutClick(item : CalendarResolvedShortcut, index : number) : void {
		if (item.disabled || item.dateKeys.length == 0) return
		const mode = options.resolvedMode.value
		if (mode == 'single') {
			applySingleSelection(item.dateKeys[0], true, { label: item.label, index })
			return
		}
		if (mode == 'range') {
			if (item.dateKeys.length < 2) return
			const nextKeys = [item.dateKeys[0], item.dateKeys[1]]
			const changed = !options.sameKeys(options.draftKeys.value, nextKeys)
			options.draftKeys.value = nextKeys
			options.jumpToDateKeyIfNeeded(nextKeys[0], true)
			const payload = formatCalendarRangePayload(nextKeys[0], nextKeys[1], options.getValueFormat(), options.getShowLunar())
			options.onSelect(payload)
			options.onShortcut({ ...payload, label: item.label, index })
			if (changed) {
				options.onChange(payload)
			}
			if (options.getInline()) {
				options.commitModelValue(payload.value, false)
			} else if (!options.getShowConfirm()) {
				options.commitModelValue(payload.value, true)
				options.onConfirmEvent(payload)
			}
			return
		}
		// multiple
		const nextKeys = item.dateKeys.slice()
		const changed = !options.sameKeys(options.draftKeys.value, nextKeys)
		options.draftKeys.value = nextKeys
		options.jumpToDateKeyIfNeeded(nextKeys[0], true)
		const payload = formatCalendarMultiplePayload(nextKeys, options.getValueFormat(), options.getShowLunar())
		options.onSelect(payload)
		options.onShortcut({ ...payload, label: item.label, index })
		if (changed) {
			options.onChange(payload)
		}
		if (options.getInline() || !options.getShowConfirm()) {
			options.commitModelValue(payload.value, false)
		}
	}

	function onConfirm() : void {
		if (!options.canConfirm.value) return
		const payload = options.buildCurrentPayload()
		if (payload == null) return
		options.commitModelValue(payload.value, true)
		options.onConfirmEvent(payload)
	}

	return {
		onDayClick,
		onShortcutClick,
		onConfirm
	}
}
