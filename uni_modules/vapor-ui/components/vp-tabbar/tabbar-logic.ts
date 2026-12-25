/**
 * vp-tabbar 纯逻辑工具（无 DOM / uni 依赖，便于跨端与 Node 单元测试复用）
 */

import {
	formatBadgeText,
	isGradientBackground,
	normalizeLength,
	parseLengthToPx,
	resolveBlur,
	resolveEnum,
	resolveZIndex,
	VP_Z_INDEX
} from '../../utils/style'
import type {
	TabbarIndicator,
	TabbarItem,
	TabbarMetrics,
	TabbarOpenType,
	TabbarShape
} from './types'

export const DEFAULT_TABBAR_HEIGHT = 50
export const DEFAULT_TABBAR_Z_INDEX = VP_Z_INDEX.chrome
export const DEFAULT_TABBAR_ICON_SIZE = 22
export const DEFAULT_TABBAR_BADGE_MAX = 99
export const DEFAULT_TABBAR_MID_SIZE = 46
export const DEFAULT_TABBAR_MID_OFFSET = 14
export const DEFAULT_TABBAR_FLOATING_BOTTOM = 12
export const DEFAULT_TABBAR_BLUR_PX = 12

const VALID_SHAPES : TabbarShape[] = ['default', 'floating']
const VALID_INDICATORS : TabbarIndicator[] = ['none', 'pill', 'dot']
const VALID_OPEN_TYPES : TabbarOpenType[] = ['switchTab', 'navigateTo', 'redirectTo', 'reLaunch']

/** 归一化外观形态 */
export function resolveTabbarShape(shape : unknown) : TabbarShape {
	return resolveEnum<TabbarShape>(shape, VALID_SHAPES, 'default')
}

/** 归一化激活指示器形态 */
export function resolveTabbarIndicator(indicator : unknown) : TabbarIndicator {
	return resolveEnum<TabbarIndicator>(indicator, VALID_INDICATORS, 'none')
}

/** 归一化路由跳转方式 */
export function resolveTabbarOpenType(openType : unknown) : TabbarOpenType {
	return resolveEnum<TabbarOpenType>(openType, VALID_OPEN_TYPES, 'switchTab')
}

/** 归一化层级 z-index */
export function resolveTabbarZIndex(zIndex : unknown, fallback : number = DEFAULT_TABBAR_Z_INDEX) : number {
	return resolveZIndex(zIndex as any, fallback, 'round')
}

/** 归一化长度值（支持数字按 px，字符串支持 px / rpx） */
export function normalizeTabbarLength(
	raw : unknown,
	options : { allowZero? : boolean; clampNegativeToZero? : boolean } = {}
) : string {
	if (typeof raw == 'string' && /^(var|env)\(/i.test(raw.trim())) {
		return ''
	}
	const res = normalizeLength(raw as any, {
		allowZero: options.allowZero === true,
		allowPercent: false,
		clampNegativeToZero: options.clampNegativeToZero === true,
		units: 'cross-platform'
	})
	if (res.endsWith('upx')) return ''
	return res == '0rpx' ? '0px' : res
}

/** 解析数值长度到 px（用于尺寸指标与定位计算） */
export function parseTabbarPx(raw : unknown, fallback : number = 0, windowWidth : number = 375) : number {
	if (typeof raw == 'string' && /upx$/i.test(raw.trim())) {
		return fallback
	}
	const px = parseLengthToPx(raw as any, windowWidth, false, true)
	return px != null ? px : fallback
}

/** 解析主体栏高度 CSS 值 */
export function resolveTabbarHeightCss(height : unknown) : string {
	const css = normalizeTabbarLength(height, { allowZero: false })
	return css != '' ? css : `${DEFAULT_TABBAR_HEIGHT}px`
}

/** 解析毛玻璃模糊半径 */
export function resolveTabbarBlur(blur : unknown) : string {
	if (blur === true) {
		return `${DEFAULT_TABBAR_BLUR_PX}px`
	}
	return normalizeTabbarLength(blur, { allowZero: false })
}

/** 判断背景字符串是否为渐变 */
export function isTabbarGradientBg(bg : string) : boolean {
	return isGradientBackground(bg)
}

/** 获取指定项的绑定值（传了 value 用 value，否则回退为索引） */
export function getTabbarItemValue(items : TabbarItem[], index : number) : number | string {
	if (!Array.isArray(items) || index < 0 || index >= items.length) {
		return index
	}
	const item = items[index]
	if (item != null && item.value != null) {
		return item.value
	}
	return index
}

/** 将绑定值统一转为比对字符串 */
export function toTabbarValueKey(value : number | string) : string {
	return typeof value == 'string' ? value : `${value}`
}

/** 根据 modelValue 解析当前高亮索引；未命中时返回 -1（允许无激活项场景） */
export function resolveTabbarActiveIndex(items : TabbarItem[], modelValue : number | string | null | undefined) : number {
	if (!Array.isArray(items) || items.length == 0 || modelValue == null) {
		return -1
	}
	const targetKey = toTabbarValueKey(modelValue)
	for (let i = 0; i < items.length; i++) {
		const itemKey = toTabbarValueKey(getTabbarItemValue(items, i))
		if (itemKey == targetKey) {
			return i
		}
	}
	// 仅在无显式 value 冲突且为合法整数索引时兜底
	if (typeof modelValue == 'number' && isFinite(modelValue)) {
		const idx = Math.floor(modelValue)
		if (idx >= 0 && idx < items.length) {
			return idx
		}
	}
	if (typeof modelValue == 'string' && /^\d+$/.test(modelValue)) {
		const idx = parseInt(modelValue, 10)
		if (idx >= 0 && idx < items.length) {
			return idx
		}
	}
	return -1
}

/** 格式化标签项徽标文案（支持数字 max+ 截断，0 默认隐藏，除非 showZero=true） */
export function formatTabbarBadge(
	raw : string | number | undefined | null,
	max : number = DEFAULT_TABBAR_BADGE_MAX,
	showZero : boolean = false
) : string {
	return formatBadgeText(raw, max, showZero)
}

/** 判断某一项是否显示纯小红点（有效 badge 优先级高于 dot） */
export function shouldShowTabbarDot(item : TabbarItem, badgeText : string) : boolean {
	return badgeText == '' && item.dot === true
}

/** 解析单项最终显示的图标名称 */
export function resolveTabbarItemIcon(item : TabbarItem, active : boolean) : string {
	const activeIcon = typeof item.activeIcon == 'string' ? item.activeIcon.trim() : ''
	const baseIcon = typeof item.icon == 'string' ? item.icon.trim() : ''
	if (active && activeIcon != '') {
		return activeIcon
	}
	return baseIcon
}

/** 解析单项最终显示的图片地址 */
export function resolveTabbarItemImage(item : TabbarItem, active : boolean) : string {
	const activeImg = typeof item.activeImage == 'string' ? item.activeImage.trim() : ''
	const baseImg = typeof item.image == 'string' ? item.image.trim() : ''
	if (active && activeImg != '') {
		return activeImg
	}
	return baseImg
}

/** 生成外层定位容器样式（fixed 层级 + 凸起按钮顶部透明预留空间，防止原生端裁切上边缘） */
export function buildTabbarWrapperStyle(fixed : boolean, zIndex : number, topOverflowPx : number = 0) : string {
	const parts : string[] = []
	if (fixed) {
		parts.push(`z-index: ${zIndex};`)
	}
	if (isFinite(topOverflowPx) && topOverflowPx > 0) {
		parts.push(`padding-top: ${Math.round(topOverflowPx)}px;`)
	}
	return parts.join(' ')
}

/** 生成独立背景层样式（纯色 / 渐变 / 毛玻璃） */
export function buildTabbarBgStyle(options : {
	background : string
	blur : string
	resetBlur : boolean
	includeWebkitBlur : boolean
}) : string {
	const parts : string[] = []
	const bg = typeof options.background == 'string' ? options.background.trim() : ''
	if (bg != '') {
		if (isTabbarGradientBg(bg)) {
			parts.push(`background-image: ${bg};`)
			parts.push('background-color: transparent;')
		} else {
			parts.push(`background-color: ${bg};`)
		}
	}
	if (options.blur != '') {
		parts.push(`backdrop-filter: blur(${options.blur});`)
		if (options.includeWebkitBlur) {
			parts.push(`-webkit-backdrop-filter: blur(${options.blur});`)
		}
	} else if (options.resetBlur) {
		parts.push('backdrop-filter: none;')
		if (options.includeWebkitBlur) {
			parts.push('-webkit-backdrop-filter: none;')
		}
	}
	return parts.join(' ')
}

/** 生成底部安全区占位层样式 */
export function buildTabbarSafeAreaStyle(overrideCss : string) : string {
	if (overrideCss != '') {
		return `height: ${overrideCss};`
	}
	return ''
}

/** 生成中间凸起按钮容器的尺寸与向上偏移样式 */
export function buildMidButtonStyle(options : {
	sizePx : number
	offsetPx : number
	background : string
}) : string {
	const size = Math.max(36, Math.round(options.sizePx))
	const radius = Math.round(size / 2)
	const offset = Math.max(0, Math.round(options.offsetPx))
	const parts : string[] = [
		`width: ${size}px;`,
		`height: ${size}px;`,
		`border-radius: ${radius}px;`
	]
	if (offset > 0) {
		parts.push(`margin-top: -${offset}px;`)
	}
	const bg = typeof options.background == 'string' ? options.background.trim() : ''
	if (bg != '') {
		if (isTabbarGradientBg(bg)) {
			parts.push(`background-image: ${bg};`)
			parts.push('background-color: transparent;')
		} else {
			parts.push(`background-color: ${bg};`)
		}
	}
	return parts.join(' ')
}

/** 构建尺寸指标对象 */
export function createTabbarMetrics(
	barHeight : number,
	safeAreaBottom : number,
	floatingOffset : number
) : TabbarMetrics {
	const safeBar = isFinite(barHeight) && barHeight > 0 ? Math.round(barHeight * 100) / 100 : DEFAULT_TABBAR_HEIGHT
	const safeBottom = isFinite(safeAreaBottom) && safeAreaBottom > 0 ? Math.round(safeAreaBottom * 100) / 100 : 0
	const safeFloat = isFinite(floatingOffset) && floatingOffset > 0 ? Math.round(floatingOffset * 100) / 100 : 0
	return {
		barHeight: safeBar,
		safeAreaBottom: safeBottom,
		floatingOffset: safeFloat,
		totalHeight: Math.round((safeBar + safeBottom + safeFloat) * 100) / 100
	}
}

/** 浅拷贝尺寸指标 */
export function cloneTabbarMetrics(metrics : TabbarMetrics) : TabbarMetrics {
	return {
		barHeight: metrics.barHeight,
		safeAreaBottom: metrics.safeAreaBottom,
		floatingOffset: metrics.floatingOffset,
		totalHeight: metrics.totalHeight
	}
}

/** 比较两次尺寸指标是否一致 */
export function areSameTabbarMetrics(a : TabbarMetrics, b : TabbarMetrics) : boolean {
	return (
		a.barHeight == b.barHeight &&
		a.safeAreaBottom == b.safeAreaBottom &&
		a.floatingOffset == b.floatingOffset &&
		a.totalHeight == b.totalHeight
	)
}
