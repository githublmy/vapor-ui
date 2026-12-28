/**
 * vp-action-sheet 动作面板纯逻辑模块（零框架依赖）
 *
 * 抽离选项可点击判定、语义类名与图标配色映射、列表最大高度与滚动启用判定，
 * 供组件本体与回归测试共用。
 */

import type { ActionSheetItem } from './types'

/** 判定单个选项是否允许点击响应（禁用态与加载态均拦截） */
export function isActionSheetItemClickable(item : ActionSheetItem) : boolean {
	return !item.disabled && !item.loading
}

/** 计算选项行附加类名（首项不加顶线，禁用态加禁用类） */
export function resolveActionSheetItemClass(item : ActionSheetItem, index : number) : string {
	const classes : string[] = []
	if (index > 0) {
		classes.push('vp-action-sheet__item--bordered')
	}
	if (item.disabled) {
		classes.push('vp-action-sheet__item--disabled')
	}
	return classes.join(' ')
}

/** 计算选项主文案语义类（禁用态优先覆盖语义色） */
export function resolveActionSheetItemNameClass(item : ActionSheetItem) : string {
	if (item.disabled) {
		return 'vp-action-sheet__name--disabled'
	}
	const type = item.type || 'default'
	if (type == 'primary' || type == 'danger' || type == 'warning') {
		return `vp-action-sheet__name--${type}`
	}
	return ''
}

/** 计算选项主文案自定义颜色内联样式（禁用态不覆盖） */
export function resolveActionSheetItemNameStyle(item : ActionSheetItem) : string {
	if (item.disabled || item.color == null || item.color == '') {
		return ''
	}
	return `color: ${item.color};`
}

/** 计算选项前置图标配色类型 */
export function resolveActionSheetIconType(
	item : ActionSheetItem
) : 'default' | 'primary' | 'warning' | 'danger' | 'info' {
	if (item.disabled) {
		return 'info'
	}
	if (item.type == 'primary' || item.type == 'danger' || item.type == 'warning') {
		return item.type
	}
	return 'default'
}

/** 计算选项列表最大可用高度：按窗口高度 55% 估算并保留 160px 下限，异常窗口回退 364px */
export function resolveActionSheetMaxListHeight(windowHeight : number | null | undefined) : number {
	if (typeof windowHeight == 'number' && Number.isFinite(windowHeight) && windowHeight > 0) {
		return Math.max(160, Math.round(windowHeight * 0.55))
	}
	return 364
}

/** 估算选项列表自然高度（带 subname 约 68px，否则约 52px） */
export function estimateActionSheetListHeight(actions : ActionSheetItem[]) : number {
	let total = 0
	for (let i = 0; i < actions.length; i++) {
		const item = actions[i]
		total += item.subname != null && item.subname != '' ? 68 : 52
	}
	return total
}

/** 判定是否启用内部 scroll-view（有自定义默认插槽时由调用方接管，否则超限启用） */
export function shouldUseActionSheetScroll(
	hasDefaultSlot : boolean,
	actions : ActionSheetItem[],
	maxListHeightPx : number
) : boolean {
	return !hasDefaultSlot && estimateActionSheetListHeight(actions) > maxListHeightPx
}
