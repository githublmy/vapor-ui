/**
 * vp-tag 标签纯逻辑工具（无 DOM / uni 依赖，便于跨端与 Node 单元测试复用）
 */

import { resolveEnum } from '../../utils/style'
import type { TagIconType, TagSize, TagType } from './types'

export const TAG_TYPES : readonly TagType[] = [
	'primary',
	'success',
	'warning',
	'danger',
	'info'
]

export const TAG_SIZES : readonly TagSize[] = [
	'mini',
	'small',
	'medium',
	'large'
]

/** 前置图标按标签尺寸档位的默认字号（px） */
export const TAG_ICON_SIZE_PX : Record<TagSize, number> = {
	mini: 11,
	small: 12,
	medium: 13,
	large: 14
}

/** 关闭图标按标签尺寸档位的默认字号（px） */
export const TAG_CLOSE_ICON_SIZE_PX : Record<TagSize, number> = {
	mini: 10,
	small: 11,
	medium: 12,
	large: 13
}

/** 归一化标签类型 */
export function resolveTagType(raw : any) : TagType {
	return resolveEnum<TagType>(raw, TAG_TYPES, 'primary')
}

/** 归一化标签尺寸 */
export function resolveTagSize(raw : any) : TagSize {
	return resolveEnum<TagSize>(raw, TAG_SIZES, 'medium')
}

/** 推导标签当前视觉状态：unchecked（可选未选中）/ plain（朴素）/ filled（实心） */
export function resolveTagVisualState(options : {
	checkable : boolean
	checked : boolean
	plain : boolean
}) : 'unchecked' | 'plain' | 'filled' {
	if (options.checkable && !options.checked) {
		return 'unchecked'
	}
	return options.plain ? 'plain' : 'filled'
}

/** 推导标签内图标的配色参数（与 vp-icon 的 type / onBg 映射一致） */
export function resolveTagIconColorProps(options : {
	type : TagType
	visualState : 'unchecked' | 'plain' | 'filled'
}) : {
	iconType : TagIconType
	onBg : boolean
} {
	if (options.visualState == 'unchecked') {
		return { iconType: 'default', onBg: false }
	}
	if (options.visualState == 'filled') {
		return { iconType: 'default', onBg: true }
	}
	return { iconType: options.type, onBg: false }
}

/** 解析标签是否处于受控选中模式及当前选中态 */
export function resolveTagCheckedState(
	controlledChecked : boolean | null | undefined,
	innerChecked : boolean
) : {
	controlled : boolean
	checked : boolean
} {
	if (controlledChecked !== null && controlledChecked !== undefined) {
		return {
			controlled: true,
			checked: Boolean(controlledChecked)
		}
	}
	return {
		controlled: false,
		checked: Boolean(innerChecked)
	}
}
