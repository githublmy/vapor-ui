/**
 * vp-divider 分割线纯逻辑工具（无 DOM / uni 依赖，便于跨端与 Node 单元测试复用）
 *
 * 集中处理：
 *   1. 方向、文案位置、线型枚举归一化；
 *   2. 边距、线粗、垂直高度、偏置短边长度归一化；
 *   3. 水平/垂直实线、虚线、点线与两端渐隐三参数渐变的内联样式拼装。
 */

import {
	buildBackgroundStyle,
	isGradientBackground,
	normalizeLength,
	resolveEnum
} from '../../utils/style'
import type {
	DividerContentPosition,
	DividerDirection,
	DividerLineStyle
} from './types'

export const DIVIDER_DIRECTIONS : readonly DividerDirection[] = ['horizontal', 'vertical']
export const DIVIDER_CONTENT_POSITIONS : readonly DividerContentPosition[] = ['left', 'center', 'right']
export const DIVIDER_LINE_STYLES : readonly DividerLineStyle[] = ['solid', 'dashed', 'dotted']

export const DEFAULT_DIVIDER_SIDE_WIDTH = '32px'
export const DEFAULT_DIVIDER_VERTICAL_HEIGHT = '12px'

/** 归一化方向 */
export function resolveDividerDirection(raw : any) : DividerDirection {
	return resolveEnum<DividerDirection>(raw, DIVIDER_DIRECTIONS, 'horizontal')
}

/** 归一化水平文案位置 */
export function resolveDividerContentPosition(raw : any) : DividerContentPosition {
	return resolveEnum<DividerContentPosition>(raw, DIVIDER_CONTENT_POSITIONS, 'center')
}

/** 归一化线型（dashed=true 兼容简写优先于默认 solid） */
export function resolveDividerLineStyle(rawStyle : any, dashed : boolean = false) : DividerLineStyle {
	const normalized = resolveEnum<DividerLineStyle>(rawStyle, DIVIDER_LINE_STYLES, 'solid')
	if (normalized != 'solid') {
		return normalized
	}
	return dashed ? 'dashed' : 'solid'
}

/** 归一化线条粗细（禁用 0 与百分比，未传返回空串走样式预设） */
export function resolveDividerThickness(raw : number | string | null | undefined) : string {
	return normalizeLength(raw, { allowZero: false, allowPercent: false })
}

/** 归一化外边距（支持显式传 0 清除默认外边距，禁用百分比） */
export function resolveDividerMargin(raw : number | string | null | undefined) : string {
	return normalizeLength(raw, { allowZero: true, allowPercent: false, clampNegativeToZero: true })
}

/** 归一化垂直分割线高度（禁用 0 与百分比） */
export function resolveDividerVerticalHeight(raw : number | string | null | undefined) : string {
	return normalizeLength(raw, { allowZero: false, allowPercent: false })
}

/**
 * 归一化 left / right 偏置短边长度：
 * - 支持传 0（或 '0px'）表示隐藏短边线条，使内容直接贴边对齐；
 * - 支持 px / rpx / %；
 * - 未传或非法值返回默认 32px。
 */
export function resolveDividerSideWidth(raw : number | string | null | undefined) : {
	widthCss : string
	hidden : boolean
} {
	if (raw == null || raw === '') {
		return { widthCss: DEFAULT_DIVIDER_SIDE_WIDTH, hidden: false }
	}
	const css = normalizeLength(raw, { allowZero: true, allowPercent: true })
	if (css == '') {
		return { widthCss: DEFAULT_DIVIDER_SIDE_WIDTH, hidden: false }
	}
	if (css == '0px' || css == '0%') {
		return { widthCss: '0px', hidden: true }
	}
	return { widthCss: css, hidden: false }
}

/** 判断是否启用细线缩放（仅在实线、开启 hairline 且未传自定义线粗时启用） */
export function shouldUseDividerHairline(
	hairline : boolean,
	lineStyle : DividerLineStyle,
	thicknessCss : string
) : boolean {
	return hairline && lineStyle == 'solid' && thicknessCss == ''
}

/** 拼装根节点外边距与垂直高度内联样式 */
export function buildDividerRootStyle(options : {
	direction : DividerDirection
	marginCss : string
	verticalHeightCss : string
}) : string {
	const parts : string[] = []
	if (options.direction == 'horizontal') {
		if (options.marginCss != '') {
			parts.push(`margin-top:${options.marginCss};margin-bottom:${options.marginCss};`)
		}
	} else {
		if (options.marginCss != '') {
			parts.push(`margin-left:${options.marginCss};margin-right:${options.marginCss};`)
		}
		if (options.verticalHeightCss != '') {
			parts.push(`height:${options.verticalHeightCss};`)
		}
	}
	return parts.join('')
}

/** 拼装单段线条内联样式（兼容水平/垂直、实线/虚线/点线、自定义线粗、纯色与三参数渐隐） */
export function buildDividerLineStyle(options : {
	direction : DividerDirection
	side : 'single' | 'left' | 'right'
	lineStyle : DividerLineStyle
	thicknessCss : string
	lineColor : string
	fade : boolean
	fixedWidthCss : string
}) : string {
	const parts : string[] = []
	const color = options.lineColor.trim()

	if (options.direction == 'horizontal') {
		if (options.fixedWidthCss != '') {
			parts.push(`width:${options.fixedWidthCss};`)
		}
		if (options.lineStyle == 'solid') {
			if (options.thicknessCss != '') {
				parts.push(`height:${options.thicknessCss};`)
			}
			if (color != '') {
				if (options.fade && !isGradientBackground(color)) {
					const dir = options.side == 'right' ? 'to left' : 'to right'
					parts.push(`background-image:linear-gradient(${dir}, transparent, ${color});background-color:transparent;`)
				} else {
					parts.push(buildBackgroundStyle(color))
				}
			}
		} else {
			if (options.thicknessCss != '') {
				parts.push(`border-top-width:${options.thicknessCss};`)
			}
			if (color != '' && !isGradientBackground(color)) {
				parts.push(`border-top-color:${color};`)
			}
		}
	} else {
		if (options.lineStyle == 'solid') {
			if (options.thicknessCss != '') {
				parts.push(`width:${options.thicknessCss};`)
			}
			if (color != '') {
				parts.push(buildBackgroundStyle(color))
			}
		} else {
			if (options.thicknessCss != '') {
				parts.push(`border-left-width:${options.thicknessCss};`)
			}
			if (color != '' && !isGradientBackground(color)) {
				parts.push(`border-left-color:${color};`)
			}
		}
	}

	return parts.join('')
}

/** 拼装水平分割线文字内联样式 */
export function buildDividerTextStyle(textColor : string, textSizeCss : string) : string {
	const parts : string[] = []
	const color = textColor.trim()
	if (color != '') {
		parts.push(`color:${color};`)
	}
	if (textSizeCss != '') {
		parts.push(`font-size:${textSizeCss};`)
	}
	return parts.join('')
}
