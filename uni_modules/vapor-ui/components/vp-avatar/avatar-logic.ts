/**
 * vp-avatar 头像组件纯逻辑工具（无 DOM / uni 依赖，便于跨端与 Node 单元测试复用）
 *
 * 集中处理：
 *   1. 尺寸档位、自定义宽高与内部文字/图标缩放比例推导；
 *   2. 姓名缩写提取（中英文智能规则）与文字字号自适应；
 *   3. 确定性哈希语义色分配（randomBgColor）；
 *   4. 渲染内容降级优先级判定与内联样式拼装。
 */

import {
	buildBackgroundStyle,
	normalizeLength,
	parseLengthToPx,
	resolveEnum,
	roundPx
} from '../../utils/style'
import type {
	AvatarContentMode,
	AvatarPresetSize,
	AvatarSemanticType,
	AvatarShape,
	AvatarSize,
	AvatarType
} from './types'

export const AVATAR_TYPES : readonly AvatarType[] = [
	'default',
	'primary',
	'success',
	'warning',
	'danger',
	'info'
]

export const AVATAR_SEMANTIC_TYPES : readonly AvatarSemanticType[] = [
	'primary',
	'success',
	'warning',
	'danger',
	'info'
]

export const AVATAR_PRESET_SIZES : readonly AvatarPresetSize[] = [
	'mini',
	'small',
	'medium',
	'large'
]

export const AVATAR_SHAPES : readonly AvatarShape[] = ['circle', 'square']

/** 预设尺寸对应的像素直径（4px 栅格对齐） */
export const AVATAR_SIZE_PX : Record<AvatarPresetSize, number> = {
	mini: 24,
	small: 32,
	medium: 40,
	large: 56
}

/** 预设尺寸对应的默认图标字号（px） */
export const AVATAR_ICON_SIZE_PX : Record<AvatarPresetSize, number> = {
	mini: 13,
	small: 16,
	medium: 20,
	large: 28
}

/** 预设尺寸对应的默认文字字号（px） */
export const AVATAR_FONT_SIZE_PX : Record<AvatarPresetSize, number> = {
	mini: 11,
	small: 13,
	medium: 15,
	large: 20
}

/** 预设尺寸在方形模式下的圆角（px） */
export const AVATAR_SQUARE_RADIUS_PX : Record<AvatarPresetSize, number> = {
	mini: 4,
	small: 6,
	medium: 8,
	large: 12
}

/** 判断入参是否为预设尺寸档位 */
export function isPresetAvatarSize(raw : any) : raw is AvatarPresetSize {
	return typeof raw == 'string' && AVATAR_PRESET_SIZES.indexOf(raw as AvatarPresetSize) >= 0
}

/** 归一化头像形状 */
export function resolveAvatarShape(raw : any) : AvatarShape {
	return resolveEnum<AvatarShape>(raw, AVATAR_SHAPES, 'circle')
}

/** 归一化头像语义类型 */
export function resolveAvatarType(raw : any) : AvatarType {
	return resolveEnum<AvatarType>(raw, AVATAR_TYPES, 'default')
}

/** 清理图片路径与文本首尾空白 */
export function cleanAvatarText(raw : string | null | undefined) : string {
	return raw == null ? '' : String(raw).trim()
}

/**
 * 确定性语义色分配：
 * 根据种子文本（优先 text，其次 src）映射到 5 档通过 WCAG AA 校验的品牌色，
 * 同一用户跨页面/多次渲染保持颜色稳定。
 */
export function pickAvatarSemanticType(seed : string) : AvatarSemanticType {
	const text = cleanAvatarText(seed)
	if (text == '') {
		return 'primary'
	}
	let hash = 0
	for (let i = 0; i < text.length; i++) {
		hash = (hash * 31 + text.charCodeAt(i)) % 2147483647
	}
	return AVATAR_SEMANTIC_TYPES[hash % AVATAR_SEMANTIC_TYPES.length]
}

/** 推导最终使用的语义配色类型（显式非 default type 优先；randomBgColor 开启时自动分配） */
export function resolveEffectiveAvatarType(
	rawType : any,
	randomBgColor : boolean,
	seed : string
) : AvatarType {
	const normalized = resolveAvatarType(rawType)
	if (normalized != 'default') {
		return normalized
	}
	if (randomBgColor) {
		return pickAvatarSemanticType(seed)
	}
	return 'default'
}

/**
 * 格式化头像展示文案：
 * - initials=false（默认）：原样返回去空白后的文本，不做意外截断；
 * - initials=true：按中英文姓名习惯生成 1~2 位缩写：
 *   * 含空白分隔的多词（如 "Alice Chen"）取前两词首字符并大写 → "AC"；
 *   * 纯 ASCII 单词（如 "vapor"）取前 2 字符大写 → "VA"；
 *   * 含非 ASCII 字符（如中文 "张小明" / "欧阳修"）超 2 字取末尾 2 字 → "小明"，1~2 字保留原文。
 */
export function formatAvatarText(raw : string | null | undefined, initials : boolean = false) : string {
	const text = cleanAvatarText(raw)
	if (text == '' || !initials) {
		return text
	}
	const parts = text.split(/\s+/).filter((p) => p != '')
	if (parts.length >= 2) {
		const first = Array.from(parts[0])[0] || ''
		const second = Array.from(parts[1])[0] || ''
		return (first + second).toUpperCase()
	}
	const chars = Array.from(text)
	if (/^[\x20-\x7E]+$/.test(text)) {
		return chars.slice(0, 2).join('').toUpperCase()
	}
	if (chars.length > 2) {
		return chars.slice(chars.length - 2).join('')
	}
	return text
}

/**
 * 解析自定义尺寸配置：
 * - 预设档位：返回 presetName 与预设像素；
 * - 数字或合法长度字符串（禁用 0 与 %）：输出 CSS 长度并按像素推算默认图标/文字字号；
 * - 非法入参：回退 medium 档。
 */
export function resolveAvatarSizeMetrics(
	rawSize : AvatarSize | null | undefined,
	screenWidth : number = 375
) : {
	preset : AvatarPresetSize | null
	sizeCss : string
	approxPx : number
	iconSizePx : number
	fontSizePx : number
} {
	if (isPresetAvatarSize(rawSize)) {
		return {
			preset: rawSize,
			sizeCss: '',
			approxPx: AVATAR_SIZE_PX[rawSize],
			iconSizePx: AVATAR_ICON_SIZE_PX[rawSize],
			fontSizePx: AVATAR_FONT_SIZE_PX[rawSize]
		}
	}

	const css = normalizeLength(rawSize as any, { allowZero: false, allowPercent: false })
	if (css == '') {
		return {
			preset: 'medium',
			sizeCss: '',
			approxPx: AVATAR_SIZE_PX.medium,
			iconSizePx: AVATAR_ICON_SIZE_PX.medium,
			fontSizePx: AVATAR_FONT_SIZE_PX.medium
		}
	}

	const px = parseLengthToPx(css, screenWidth)
	const approxPx = px != null && px > 0 ? px : AVATAR_SIZE_PX.medium
	const iconSizePx = Math.max(12, Math.round(approxPx * 0.5))
	const fontSizePx = Math.max(11, Math.round(approxPx * 0.38))

	return {
		preset: null,
		sizeCss: css,
		approxPx,
		iconSizePx,
		fontSizePx
	}
}

/** 根据显示字符数微调文字字号，避免 2~4 字挤压裁切 */
export function adjustAvatarTextFontSize(baseFontSizePx : number, displayText : string) : number {
	const len = Array.from(displayText).length
	if (len <= 1) {
		return Math.max(11, Math.round(baseFontSizePx * 1.08))
	}
	if (len == 2) {
		return Math.max(11, Math.round(baseFontSizePx))
	}
	if (len == 3) {
		return Math.max(11, Math.round(baseFontSizePx * 0.82))
	}
	return Math.max(11, Math.round(baseFontSizePx * 0.72))
}

/** 归一化自定义圆角（支持显式 0 清除圆角，拒绝百分比） */
export function resolveAvatarRadiusCss(raw : number | string | null | undefined) : string {
	return normalizeLength(raw, { allowZero: true, allowPercent: false })
}

/**
 * 推导头像主内容渲染模式：
 * 优先级：default 插槽 > 有效图片 > error 插槽（仅图片失败时） > 文字 > 图标 > 空容器
 */
export function resolveAvatarContentMode(options : {
	hasDefaultSlot : boolean
	hasErrorSlot : boolean
	src : string
	loadFailed : boolean
	displayText : string
	icon : string
}) : AvatarContentMode {
	if (options.hasDefaultSlot) {
		return 'slot'
	}
	const hasSrc = cleanAvatarText(options.src) != ''
	if (hasSrc && !options.loadFailed) {
		return 'image'
	}
	if (hasSrc && options.loadFailed && options.hasErrorSlot) {
		return 'error-slot'
	}
	if (cleanAvatarText(options.displayText) != '') {
		return 'text'
	}
	if (cleanAvatarText(options.icon) != '') {
		return 'icon'
	}
	return 'empty'
}

/** 拼装外层容器与裁剪内层的共享尺寸 / 圆角内联样式 */
export function buildAvatarBoxStyle(options : {
	sizeCss : string
	radiusCss : string
	bgColor : string
	applyBg : boolean
}) : string {
	const parts : string[] = []
	if (options.sizeCss != '') {
		parts.push(`width:${options.sizeCss};height:${options.sizeCss};`)
	}
	if (options.radiusCss != '') {
		parts.push(`border-radius:${options.radiusCss};`)
	}
	if (options.applyBg) {
		const bg = buildBackgroundStyle(options.bgColor)
		if (bg != '') {
			parts.push(bg)
		}
	}
	return parts.join('')
}

/** 计算自定义尺寸下方形头像默认圆角（px） */
export function computeCustomSquareRadius(approxPx : number) : string {
	return `${roundPx(Math.max(4, Math.min(16, Math.round(approxPx * 0.2))))}px`
}
