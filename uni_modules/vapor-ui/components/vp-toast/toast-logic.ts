/**
 * vp-toast 轻提示纯逻辑与类型定义
 * 抽离参数规范化与加载指示器尺寸计算，便于单测验证与跨端一致性维护。
 */

import { normalizeSize } from '../../utils/style'

/** 提示类型，决定左侧图标或加载态卡片 */
export type ToastType = 'none' | 'success' | 'error' | 'warning' | 'info' | 'loading'

/** 展示位置 */
export type ToastPosition = 'top' | 'center' | 'bottom'

/** 加载指示器样式（type="loading" 时生效） */
export type ToastLoadingType = 'circular' | 'dots'

/** 提示参数 */
export type ToastOptions = {
	/** 提示文字；type="loading" 时允许省略或传空字符串（仅展示加载指示器） */
	message? : string
	/** 提示类型，默认 none（只显示文字）；传 loading 时展示加载卡片并默认不自动关闭 */
	type? : ToastType
	/** 展示位置，默认 center */
	position? : ToastPosition
	/**
	 * 展示时长（毫秒），≤0 表示不自动关闭；
	 * 普通类型默认 1500，type="loading" 未显式指定时默认 0（常驻至手动关闭或被覆盖）
	 */
	duration? : number
	/**
	 * 自定义图标名称，取值为 vp-icon 的 name（图标映射表中的键名），优先级高于普通 type 的默认图标；
	 * 名称不存在时不显示图标；type="loading" 时忽略
	 */
	icon? : string
	/**
	 * 图标或加载指示器尺寸，规则同 vp-icon 的 size：数字按 px，带单位的字符串原样透传；
	 * 普通类型默认 16，type="loading" 默认 28
	 */
	iconSize? : number | string
	/** 加载指示器样式（仅 type="loading" 生效），可选 circular / dots，默认 circular */
	loadingType? : ToastLoadingType
	/** 是否禁止背景点击穿透（渲染全屏透明拦截遮罩并锁定背景滚动），默认 false */
	forbidClick? : boolean
	/** 是否显示半透明暗色背景遮罩（开启后自动启用防穿透点击拦截），默认 false */
	overlay? : boolean
}

/** 规范化后的内部提示状态 */
export type NormalizedToastOptions = {
	message : string
	type : ToastType
	position : ToastPosition
	duration : number
	icon : string
	iconSize : number | string
	loadingType : ToastLoadingType
	forbidClick : boolean
	overlay : boolean
}

/** 默认展示时长（毫秒） */
export const TOAST_DEFAULT_DURATION = 1500

/** 默认图标尺寸（px）：字形墨迹约 0.88em，16px 与 14px 文字视觉等高 */
export const TOAST_DEFAULT_ICON_SIZE = 16

/** loading 态默认指示器尺寸（px） */
export const TOAST_DEFAULT_LOADING_SIZE = 28

const VALID_TYPES : ToastType[] = ['none', 'success', 'error', 'warning', 'info', 'loading']
const VALID_POSITIONS : ToastPosition[] = ['top', 'center', 'bottom']

/** 规范化提示类型 */
export function resolveToastType(raw? : unknown) : ToastType {
	if (typeof raw == 'string' && VALID_TYPES.includes(raw as ToastType)) {
		return raw as ToastType
	}
	return 'none'
}

/** 规范化展示位置 */
export function resolveToastPosition(raw? : unknown) : ToastPosition {
	if (typeof raw == 'string' && VALID_POSITIONS.includes(raw as ToastPosition)) {
		return raw as ToastPosition
	}
	return 'center'
}

/** 规范化加载指示器样式 */
export function resolveToastLoadingType(raw? : unknown) : ToastLoadingType {
	return raw == 'dots' ? 'dots' : 'circular'
}

/**
 * 规范化展示时长：
 * - loading 态默认 0（不自动关闭），除非显式传入正数 duration；
 * - 其余类型默认 1500ms，传入 <=0 表示不自动关闭。
 */
export function resolveToastDuration(type : ToastType, rawDuration? : unknown) : number {
	const fallback = type == 'loading' ? 0 : TOAST_DEFAULT_DURATION
	if (typeof rawDuration != 'number' || !isFinite(rawDuration)) {
		return fallback
	}
	return rawDuration > 0 ? rawDuration : 0
}

/** 规范化图标或加载指示器尺寸 */
export function resolveToastIconSize(type : ToastType, rawSize? : number | string) : number | string {
	const fallback = type == 'loading' ? TOAST_DEFAULT_LOADING_SIZE : TOAST_DEFAULT_ICON_SIZE
	if (rawSize == null) {
		return fallback
	}
	if (typeof rawSize == 'number') {
		return isFinite(rawSize) && rawSize > 0 ? rawSize : fallback
	}
	const trimmed = String(rawSize).trim()
	return trimmed != '' ? trimmed : fallback
}

/**
 * 将字符串或配置对象规范化为完整的内部状态；
 * 非 loading 类型且消息为空时返回 null（保持历史行为，不弹出空提示）；
 * loading 类型允许消息为空字符串（仅显示居中加载指示器）。
 */
export function normalizeToastOptions(input : ToastOptions | string | null | undefined) : NormalizedToastOptions | null {
	if (input == null) {
		return null
	}
	const opts : ToastOptions = typeof input == 'string' ? { message: input } : input
	const type = resolveToastType(opts.type)
	const message = opts.message != null ? String(opts.message) : ''
	if (type != 'loading' && message == '') {
		return null
	}
	const overlay = opts.overlay === true
	const forbidClick = overlay || opts.forbidClick === true
	return {
		message,
		type,
		position: resolveToastPosition(opts.position),
		duration: resolveToastDuration(type, opts.duration),
		icon: type == 'loading' ? '' : (opts.icon != null ? String(opts.icon) : ''),
		iconSize: resolveToastIconSize(type, opts.iconSize),
		loadingType: resolveToastLoadingType(opts.loadingType),
		forbidClick,
		overlay
	}
}

/** 生成 circular 圆环加载器的内联尺寸样式 */
export function buildToastSpinnerStyle(size : number | string) : string {
	const normalized = normalizeSize(size)
	if (normalized == '') {
		return ''
	}
	const match = /^([0-9]+(?:\.[0-9]+)?)([a-z%]*)$/i.exec(normalized)
	if (match == null) {
		return `width:${normalized};height:${normalized};border-radius:9999px;`
	}
	const num = parseFloat(match[1])
	const unit = (match[2] || 'px').toLowerCase()
	if (!isFinite(num) || num <= 0) {
		return ''
	}
	if (unit == 'px') {
		const px = Math.round(num)
		const borderW = px <= 20 ? 2 : 3
		const radius = Math.ceil(px / 2)
		return `width:${px}px;height:${px}px;border-radius:${radius}px;border-width:${borderW}px;`
	}
	return `width:${normalized};height:${normalized};border-radius:9999px;`
}

/** 生成 dots 三点脉冲加载器单个圆点的内联尺寸样式 */
export function buildToastDotStyle(size : number | string) : string {
	const normalized = normalizeSize(size)
	if (normalized == '') {
		return ''
	}
	const match = /^([0-9]+(?:\.[0-9]+)?)([a-z%]*)$/i.exec(normalized)
	if (match == null) {
		return ''
	}
	const num = parseFloat(match[1])
	const unit = (match[2] || 'px').toLowerCase()
	if (!isFinite(num) || num <= 0) {
		return ''
	}
	if (unit == 'px') {
		const d = Math.max(5, Math.min(14, Math.round(num / 3.4)))
		return `width:${d}px;height:${d}px;border-radius:${Math.ceil(d / 2)}px;`
	}
	if (unit == 'rpx' || unit == 'upx') {
		const d = Math.max(10, Math.round(num / 3.4))
		return `width:${d}${unit};height:${d}${unit};border-radius:9999px;`
	}
	const d = Number((num / 3.4).toFixed(3))
	return `width:${d}${unit};height:${d}${unit};border-radius:9999px;`
}
