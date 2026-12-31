/**
 * vp-notify 顶部消息通知纯逻辑模块
 *
 * 负责枚举归一化、图标匹配、自动关闭时长与安全区偏移计算。
 */

import { parseLengthToPx, resolveEnum, resolveZIndex, roundPx, VP_Z_INDEX } from '../../utils/style'
import type { NotifyPosition, NotifyType } from './types'

export const NOTIFY_DEFAULT_DURATION = 3000
export const NOTIFY_TRANSITION_DURATION = 260

const VALID_TYPES : readonly NotifyType[] = ['primary', 'success', 'warning', 'danger']
const VALID_POSITIONS : readonly NotifyPosition[] = ['top', 'bottom']

/** 归一化语义类型 */
export function resolveNotifyType(raw : any) : NotifyType {
	return resolveEnum(raw, VALID_TYPES, 'primary')
}

/** 归一化位置 */
export function resolveNotifyPosition(raw : any) : NotifyPosition {
	return resolveEnum(raw, VALID_POSITIONS, 'top')
}

/** 归一化自动关闭时长（<=0 表示常驻不自动关闭；非法值回退默认 3000ms） */
export function resolveNotifyDuration(raw : any, fallback : number = NOTIFY_DEFAULT_DURATION) : number {
	if (typeof raw != 'number' || !isFinite(raw)) {
		return fallback
	}
	return raw <= 0 ? 0 : Math.round(raw)
}

/** 归一化层级 */
export function resolveNotifyZIndex(raw : number | null | undefined) : number {
	return resolveZIndex(raw, VP_Z_INDEX.notify, 'floor')
}

/** 根据类型与自定义图标决定最终展示的图标名（'none' 表示不显示） */
export function resolveNotifyIconName(
	type : NotifyType,
	customIcon : string | null | undefined,
	validGlyphs : Record<string, any> | ((name : string) => boolean)
) : string {
	const raw = typeof customIcon == 'string' ? customIcon.trim() : ''
	if (raw == 'none') {
		return ''
	}
	if (raw != '') {
		if (typeof validGlyphs == 'function') {
			return validGlyphs(raw) ? raw : ''
		}
		return Object.prototype.hasOwnProperty.call(validGlyphs, raw) ? raw : ''
	}
	switch (type) {
		case 'success':
			return 'check-circle'
		case 'warning':
			return 'warning-circle'
		case 'danger':
			return 'close-circle'
		default:
			return 'info-circle'
	}
}

/**
 * 计算通知容器的外层定位偏移与内部安全区留白：
 *   - 顶部已有原生导航栏（windowTop > 0）时，从 windowTop 下方贴齐，不重复叠加状态栏高度；
 *   - 顶部为自定义导航栏（windowTop == 0）时：
 *       * 通栏模式：横幅背景延伸至屏幕顶部，safePadTop 作为内容顶部 padding；
 *       * 卡片模式：整个浮卡下移至状态栏下方，top = safeTop + offsetPx + 10。
 */
export function computeNotifyPlacement(params : {
	position : NotifyPosition
	card : boolean
	offset : number | string | null | undefined
	safeAreaInsetTop : boolean
	safeAreaInsetBottom : boolean
	windowTop : number
	windowBottom : number
	safeTop : number
	safeBottom : number
	screenWidth : number
}) : { anchorOffsetPx : number; innerSafePadPx : number } {
	const extraOffset = parseLengthToPx(params.offset, params.screenWidth, false, true) ?? 0
	const cardMargin = params.card ? 10 : 0

	if (params.position == 'bottom') {
		const winBottom = params.windowBottom > 0 ? params.windowBottom : 0
		const safeBottom = winBottom == 0 && params.safeAreaInsetBottom && params.safeBottom > 0 ? params.safeBottom : 0
		if (params.card) {
			return {
				anchorOffsetPx: roundPx(winBottom + safeBottom + extraOffset + cardMargin),
				innerSafePadPx: 0
			}
		}
		return {
			anchorOffsetPx: roundPx(winBottom + extraOffset),
			innerSafePadPx: roundPx(safeBottom)
		}
	}

	const winTop = params.windowTop > 0 ? params.windowTop : 0
	const safeTop = winTop == 0 && params.safeAreaInsetTop && params.safeTop > 0 ? params.safeTop : 0
	if (params.card) {
		return {
			anchorOffsetPx: roundPx(winTop + safeTop + extraOffset + cardMargin),
			innerSafePadPx: 0
		}
	}
	return {
		anchorOffsetPx: roundPx(winTop + extraOffset),
		innerSafePadPx: roundPx(safeTop)
	}
}
