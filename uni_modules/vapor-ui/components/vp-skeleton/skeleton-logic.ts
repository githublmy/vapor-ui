/**
 * vp-skeleton / vp-skeleton-item 纯逻辑模块（零运行时副作用，便于回归测试）
 */

import { clampInt, normalizeLength, resolveEnum } from '../../utils/style'
import type {
	SkeletonAnimation,
	SkeletonAvatarShape,
	SkeletonItemVariant,
	SkeletonPreset,
	SkeletonRowDescriptor
} from './types'

export const SKELETON_ANIMATIONS : readonly SkeletonAnimation[] = ['pulse', 'shimmer', 'none']
export const SKELETON_PRESETS : readonly SkeletonPreset[] = ['paragraph', 'list', 'card', 'avatar-text']
export const SKELETON_AVATAR_SHAPES : readonly SkeletonAvatarShape[] = ['circle', 'square']
export const SKELETON_ITEM_VARIANTS : readonly SkeletonItemVariant[] = [
	'text',
	'title',
	'rect',
	'circle',
	'avatar',
	'image',
	'button'
]

export const SKELETON_MIN_ROWS = 0
export const SKELETON_MAX_ROWS = 20
export const SKELETON_MIN_REPEAT = 1
export const SKELETON_MAX_REPEAT = 20

/** 归一化动画模式 */
export function resolveSkeletonAnimation(raw : any, animated : boolean = true) : SkeletonAnimation {
	if (!animated) {
		return 'none'
	}
	return resolveEnum<SkeletonAnimation>(raw, SKELETON_ANIMATIONS, 'pulse')
}

/** 归一化预设布局 */
export function resolveSkeletonPreset(raw : any) : SkeletonPreset {
	return resolveEnum<SkeletonPreset>(raw, SKELETON_PRESETS, 'paragraph')
}

/** 归一化头像占位形状 */
export function resolveSkeletonAvatarShape(raw : any) : SkeletonAvatarShape {
	return resolveEnum<SkeletonAvatarShape>(raw, SKELETON_AVATAR_SHAPES, 'circle')
}

/** 归一化原子骨架块形态 */
export function resolveSkeletonItemVariant(raw : any) : SkeletonItemVariant {
	return resolveEnum<SkeletonItemVariant>(raw, SKELETON_ITEM_VARIANTS, 'text')
}

/** 归一化段落行数（0 ~ 20） */
export function resolveSkeletonRows(raw : any, fallback : number = 3) : number {
	return clampInt(raw, SKELETON_MIN_ROWS, SKELETON_MAX_ROWS, fallback, 'floor')
}

/** 归一化重复组数（1 ~ 20） */
export function resolveSkeletonRepeat(raw : any, fallback : number = 1) : number {
	return clampInt(raw, SKELETON_MIN_REPEAT, SKELETON_MAX_REPEAT, fallback, 'floor')
}

/** 归一化单行宽度（数组按行号取值，单值作用于所有行；缺省时多行末行自动收缩为 60%） */
export function resolveSkeletonRowWidth(
	index : number,
	total : number,
	rowWidth : number | string | Array<number | string> | null | undefined
) : string {
	if (Array.isArray(rowWidth)) {
		if (index >= 0 && index < rowWidth.length) {
			const normalized = normalizeLength(rowWidth[index], { allowPercent: true })
			if (normalized != '') {
				return normalized
			}
		}
		return total > 1 && index == total - 1 ? '60%' : '100%'
	}
	const single = normalizeLength(rowWidth, { allowPercent: true })
	if (single != '') {
		return single
	}
	return total > 1 && index == total - 1 ? '60%' : '100%'
}

/** 构建段落骨架行描述符列表 */
export function buildSkeletonRows(
	rows : number,
	rowWidth : number | string | Array<number | string> | null | undefined,
	rowHeight : number | string | null | undefined,
	rowGap : number | string | null | undefined,
	hasTopSibling : boolean = false
) : SkeletonRowDescriptor[] {
	const count = resolveSkeletonRows(rows, 3)
	const heightCss = normalizeLength(rowHeight, { allowPercent: false })
	const gapCss = normalizeLength(rowGap, { allowZero: true, allowPercent: false })
	const result : SkeletonRowDescriptor[] = []
	for (let i = 0; i < count; i++) {
		const needTopGap = i > 0 || hasTopSibling
		result.push({
			index: i,
			width: resolveSkeletonRowWidth(i, count, rowWidth),
			height: heightCss,
			marginTop: needTopGap ? gapCss : ''
		})
	}
	return result
}

/** 解析骨架块自定义圆角 */
export function resolveSkeletonRadius(
	radius : number | string | null | undefined,
	variant : SkeletonItemVariant,
	round : boolean
) : string {
	const explicit = normalizeLength(radius, { allowZero: true, allowPercent: true })
	if (explicit != '') {
		return explicit
	}
	if (variant == 'circle' || variant == 'avatar') {
		return '999px'
	}
	if (round && (variant == 'text' || variant == 'title' || variant == 'button')) {
		return '999px'
	}
	return ''
}

/** 解析骨架原子块内联尺寸样式 */
export function buildSkeletonItemStyle(options : {
	variant : SkeletonItemVariant
	width? : number | string | null
	height? : number | string | null
	size? : number | string | null
	radius? : number | string | null
	round? : boolean
	bgColor? : string | null
}) : string {
	const parts : string[] = []
	const variant = resolveSkeletonItemVariant(options.variant)
	const sizeCss = normalizeLength(options.size, { allowPercent: false })
	const widthCss = normalizeLength(options.width, { allowPercent: true })
	const heightCss = normalizeLength(options.height, { allowPercent: false })

	const finalWidth = widthCss != '' ? widthCss : (variant == 'circle' || variant == 'avatar' ? sizeCss : '')
	const finalHeight = heightCss != '' ? heightCss : (variant == 'circle' || variant == 'avatar' ? sizeCss : '')

	if (finalWidth != '') {
		parts.push(`width:${finalWidth};`)
	}
	if (finalHeight != '') {
		parts.push(`height:${finalHeight};`)
	}

	const radiusCss = resolveSkeletonRadius(options.radius, variant, options.round === true)
	if (radiusCss != '') {
		parts.push(`border-radius:${radiusCss};`)
	}

	const bg = typeof options.bgColor == 'string' ? options.bgColor.trim() : ''
	if (bg != '') {
		parts.push(`background-color:${bg};`)
	}

	return parts.join('')
}

/** 解析组重复间距样式 */
export function resolveSkeletonRepeatGap(raw : number | string | null | undefined) : string {
	return normalizeLength(raw, { allowZero: true, allowPercent: false }) || '16px'
}
