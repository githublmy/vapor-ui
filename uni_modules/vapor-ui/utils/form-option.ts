/**
 * vapor-ui 表单选择项（vp-checkbox / vp-radio）共享组合式逻辑
 *
 * 抽离两组组件完全一致的组上下文注入、登记/改写/注销生命周期、
 * 选中态/禁用态/形态/位置/主题色继承与尺寸映射，减少重复样板代码。
 */

import { computed, inject, onUnmounted, useSlots, watch } from 'vue'
import type { ComputedRef } from 'vue'
import {
	FieldValue,
	FormGroupContext,
	FormOptionMetrics,
	createFormGroupEntryUid,
	resolveFormGroupThemeColor,
	resolveFormOptionMetrics,
	syncFormGroupEntryValue
} from './form-field'

export type UseFormOptionItemOptions = {
	/** 组 provide/inject 通道名 */
	groupKey : string
	/** 组件名称（告警文案用） */
	componentName : string
	/** 所属组名称（告警文案用） */
	groupName : string
	/** CSS 前缀（如 vp-checkbox / vp-radio） */
	cssPrefix : string
	/** 当前项的值 */
	value : () => FieldValue | null | undefined
	/** 独立受控时的选中态 */
	modelValue : () => boolean
	/** 选项文案 */
	label : () => string
	/** 自身禁用态 */
	disabled : () => boolean
	/** 尺寸档位 */
	size : () => string
	/** 显式传入的 type（空串表示跟随组） */
	explicitType : () => string
	/** 显式传入的 placement（空串表示跟随组） */
	placement : () => string
	/** 显式传入的主题色（空串表示跟随组） */
	themeColor : () => string
	/** 登记时的 type（checkbox 固定为空串，radio 传 props.type） */
	trackExplicitType? : boolean
	/** 卸载前额外清理钩子 */
	onBeforeUnmount? : () => void
}

export type UseFormOptionItemReturn = {
	group : FormGroupContext | null
	entryUid : number
	hasDefaultSlot : ComputedRef<boolean>
	hasLabel : ComputedRef<boolean>
	isChecked : ComputedRef<boolean>
	isDisabled : ComputedRef<boolean>
	effectiveType : ComputedRef<string>
	isCheckOnly : ComputedRef<boolean>
	effectivePlacement : ComputedRef<string>
	isRightPlacement : ComputedRef<boolean>
	effectiveThemeColor : ComputedRef<string>
	checkOnlyColor : ComputedRef<string>
	optionMetrics : ComputedRef<FormOptionMetrics>
	isRowGroup : ComputedRef<boolean>
	slotClass : ComputedRef<string>
	boxStyle : ComputedRef<string>
}

export function useFormOptionItem(options : UseFormOptionItemOptions) : UseFormOptionItemReturn {
	const slots = useSlots()
	const group = inject<FormGroupContext | null>(options.groupKey, null)
	const entryUid = createFormGroupEntryUid()
	const getTrackType = () : string => (options.trackExplicitType === true ? options.explicitType() : '')

	// 登记自身到组：缺省项没有判重标识，不参与组取值并告警
	if (group != null) {
		const value = options.value()
		if (value == null) {
			console.warn(`${options.componentName}：在 ${options.groupName} 内使用时应提供 value，当前项不参与组取值`)
		} else {
			group.track(value, getTrackType(), entryUid)
		}
	}

	watch(
		() : any => options.value(),
		(newValue : any, oldValue : any) : void => {
			syncFormGroupEntryValue(group, newValue, oldValue, getTrackType(), entryUid)
		}
	)

	if (options.trackExplicitType === true) {
		watch(
			() : any => options.explicitType(),
			(newType : any) : void => {
				const value = options.value()
				if (group == null || value == null) {
					return
				}
				group.retrack(value, value, newType as string, entryUid)
			}
		)
	}

	const hasDefaultSlot = computed<boolean>(() => slots['default'] != null)
	const hasLabel = computed<boolean>(() => !hasDefaultSlot.value && options.label() != '')

	const isChecked = computed<boolean>(() => {
		if (group != null) {
			const value = options.value()
			return value != null && group.hasValue(value)
		}
		return options.modelValue()
	})

	const isDisabled = computed<boolean>(() => {
		return options.disabled() || (group != null && group.disabled())
	})

	const effectiveType = computed<string>(() => {
		const own = options.explicitType()
		if (own != '') {
			return own
		}
		if (group != null && group.groupType() != '') {
			return group.groupType()
		}
		return 'default'
	})

	const isCheckOnly = computed<boolean>(() => effectiveType.value == 'check-only')

	const effectivePlacement = computed<string>(() => {
		const own = options.placement()
		if (own != '') {
			return own
		}
		if (group != null && group.placement() != '') {
			return group.placement()
		}
		return 'left'
	})

	const isRightPlacement = computed<boolean>(() => effectivePlacement.value == 'right')

	const effectiveThemeColor = computed<string>(() => resolveFormGroupThemeColor(options.themeColor(), group))

	const checkOnlyColor = computed<string>(() => (isDisabled.value ? '' : effectiveThemeColor.value))

	const optionMetrics = computed<FormOptionMetrics>(() => resolveFormOptionMetrics(options.size()))

	const isRowGroup = computed<boolean>(() => group != null && group.direction() == 'row')

	const slotClass = computed<string>(() => {
		if (!isRightPlacement.value) {
			return ''
		}
		const classes : string[] = [`${options.cssPrefix}__slot--right`]
		if (isRowGroup.value) {
			classes.push(`${options.cssPrefix}__slot--right-row`)
		}
		return classes.join(' ')
	})

	const boxStyle = computed<string>(() => {
		const size = optionMetrics.value.boxSize
		const style : string[] = [`width: ${size}px;`, `height: ${size}px;`]
		const themeColor = effectiveThemeColor.value
		if (themeColor != '') {
			style.push(`--${options.cssPrefix}-primary: ${themeColor};--${options.cssPrefix}-primary-dark: ${themeColor};`)
		}
		return style.join('')
	})

	onUnmounted(() => {
		if (options.onBeforeUnmount != null) {
			options.onBeforeUnmount()
		}
		if (group != null) {
			const value = options.value()
			group.untrack(value != null ? value : '', entryUid)
		}
	})

	return {
		group,
		entryUid,
		hasDefaultSlot,
		hasLabel,
		isChecked,
		isDisabled,
		effectiveType,
		isCheckOnly,
		effectivePlacement,
		isRightPlacement,
		effectiveThemeColor,
		checkOnlyColor,
		optionMetrics,
		isRowGroup,
		slotClass,
		boxStyle
	}
}
