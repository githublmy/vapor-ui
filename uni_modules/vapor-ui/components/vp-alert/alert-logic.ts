/**
 * vp-alert 页内警告提示框纯逻辑
 *
 * 抽离语义类型归一化、变体解析、默认图标匹配、标题/描述/操作排版状态判定，便于独立测试。
 */

import { resolveEnum } from '../../utils/style'
import type { AlertVariant, NormalizedAlertType } from './types'

const VALID_TYPES : readonly NormalizedAlertType[] = ['info', 'primary', 'success', 'warning', 'danger']
const VALID_VARIANTS : readonly AlertVariant[] = ['soft', 'solid', 'outline']

/** 语义类型默认图标映射（均取自 vp-icon 内置字形表） */
export const ALERT_DEFAULT_ICONS : Record<NormalizedAlertType, string> = {
	info: 'info-circle-fill',
	primary: 'info-circle-fill',
	success: 'check-circle-fill',
	warning: 'warning-circle-fill',
	danger: 'close-circle-fill'
}

/** 归一化语义类型（'error' 映射为 'danger'，其余非法值回退 'info'） */
export function resolveAlertType(raw : any) : NormalizedAlertType {
	if (raw == 'error') {
		return 'danger'
	}
	return resolveEnum(raw, VALID_TYPES, 'info')
}

/** 归一化外观变体 */
export function resolveAlertVariant(raw : any) : AlertVariant {
	return resolveEnum(raw, VALID_VARIANTS, 'soft')
}

/** 解析左侧展示的图标名称：显式传入优先，否则按语义自动匹配 */
export function resolveAlertIconName(
	showIcon : boolean,
	customIcon : string | null | undefined,
	type : NormalizedAlertType
) : string {
	if (!showIcon) {
		return ''
	}
	const cleaned = typeof customIcon == 'string' ? customIcon.trim() : ''
	if (cleaned != '') {
		return cleaned
	}
	return ALERT_DEFAULT_ICONS[type]
}

/** 计算图标尺寸：存在多行描述时稍大以视觉平衡 */
export function resolveAlertIconSize(hasTitle : boolean, hasDescription : boolean) : number {
	return hasTitle && hasDescription ? 20 : 17
}

/** 生成容器 BEM 修饰类名列表 */
export function resolveAlertContainerClasses(options : {
	type : NormalizedAlertType
	variant : AlertVariant
	round : boolean
	bordered : boolean
	banner : boolean
	center : boolean
	hasDescription : boolean
}) : string[] {
	const { type, variant, round, bordered, banner, center, hasDescription } = options
	const list : string[] = [
		`vp-alert--${variant}`,
		`vp-alert--${variant}-${type}`
	]
	if (banner) {
		list.push('vp-alert--banner')
	} else {
		if (round) {
			list.push('vp-alert--round')
		}
		if ((variant == 'soft' && bordered) || variant == 'outline') {
			list.push('vp-alert--bordered')
		}
	}
	if (center) {
		list.push('vp-alert--center')
	}
	if (hasDescription) {
		list.push('vp-alert--with-desc')
	}
	return list
}

/** 构造内部文字/图标的语义色修饰类 */
export function resolveAlertTextModifierClass(
	prefix : string,
	variant : AlertVariant,
	type : NormalizedAlertType
) : string {
	if (variant == 'solid') {
		return `${prefix}--solid`
	}
	return `${prefix}--${type}`
}
