/**
 * vp-space 间距布局纯逻辑
 *
 * 抽离跨端间距解析、对齐映射与子项边距公式，
 * 在不依赖 CSS gap（uni-app x App 端不支持）与关系选择器的前提下，
 * 保证水平单行、水平自动换行与纵向堆叠在 App / Web / 微信小程序下表现一致。
 */

import type { ChildRegistryPosition } from '../../utils/child-registry'
import { parseLengthToPx, resolveEnum, roundPx } from '../../utils/style'
import type {
	ResolvedSpaceGap,
	SpaceAlign,
	SpaceDirection,
	SpaceJustify,
	SpacePresetSize,
	SpaceSize
} from './types'

export const SPACE_PRESET_PX : Record<SpacePresetSize, number> = {
	mini: 4,
	small: 8,
	medium: 12,
	large: 16
}

const VALID_DIRECTIONS : readonly SpaceDirection[] = ['horizontal', 'vertical']
const VALID_ALIGNS : readonly SpaceAlign[] = ['start', 'center', 'end', 'stretch', 'baseline']
const VALID_JUSTIFIES : readonly SpaceJustify[] = [
	'start',
	'center',
	'end',
	'space-between',
	'space-around',
	'space-evenly'
]

/** 归一化排列方向 */
export function resolveSpaceDirection(raw : any) : SpaceDirection {
	return resolveEnum(raw, VALID_DIRECTIONS, 'horizontal')
}

/** 将简写交叉轴对齐映射为标准 CSS align-items 值 */
export function resolveSpaceAlignCss(raw : any, direction : SpaceDirection) : string {
	const fallback : SpaceAlign = direction == 'vertical' ? 'stretch' : 'center'
	const align = resolveEnum(raw, VALID_ALIGNS, fallback)
	if (align == 'start') return 'flex-start'
	if (align == 'end') return 'flex-end'
	return align
}

/** 将简写主轴对齐映射为标准 CSS justify-content 值 */
export function resolveSpaceJustifyCss(raw : any) : string {
	const justify = resolveEnum(raw, VALID_JUSTIFIES, 'start')
	if (justify == 'start') return 'flex-start'
	if (justify == 'end') return 'flex-end'
	return justify
}

/** 解析单个间距入参为非负像素值 */
export function resolveSingleSpaceGapPx(
	raw : any,
	screenWidth : number = 375,
	fallback : number = SPACE_PRESET_PX.small
) : number {
	if (raw == null || raw === '') {
		return fallback
	}
	if (typeof raw == 'string') {
		const key = raw.trim()
		if (Object.prototype.hasOwnProperty.call(SPACE_PRESET_PX, key)) {
			return SPACE_PRESET_PX[key as SpacePresetSize]
		}
	}
	const parsed = parseLengthToPx(raw, screenWidth, false, true)
	return parsed != null ? roundPx(parsed) : fallback
}

/**
 * 解析间距配置为 [columnPx, rowPx]：
 *   - 单值：行列间距一致；
 *   - 二元组 [col, row]：分别控制水平列间距与垂直行间距；
 *   - 一元组 [val]：退化为单值。
 */
export function resolveSpaceGap(raw : SpaceSize | null | undefined, screenWidth : number = 375) : ResolvedSpaceGap {
	if (Array.isArray(raw)) {
		if (raw.length == 0) {
			return { columnPx: SPACE_PRESET_PX.small, rowPx: SPACE_PRESET_PX.small }
		}
		const col = resolveSingleSpaceGapPx(raw[0], screenWidth, SPACE_PRESET_PX.small)
		const row = raw.length > 1
			? resolveSingleSpaceGapPx(raw[1], screenWidth, col)
			: col
		return { columnPx: col, rowPx: row }
	}
	const px = resolveSingleSpaceGapPx(raw, screenWidth, SPACE_PRESET_PX.small)
	return { columnPx: px, rowPx: px }
}

/**
 * 判断容器内层是否启用负右/底外边距补偿：
 * 仅在「水平方向 + 自动换行 + 使用了 vp-space-item + 存在有效间距」时启用，
 * 数学上精确抵消每行末尾与最底行的多出间距，确保 center / flex-end / space-between 零偏移。
 */
export function shouldUseSpaceWrapCompensation(
	direction : SpaceDirection,
	wrap : boolean,
	itemCount : number,
	gap : ResolvedSpaceGap
) : boolean {
	return direction == 'horizontal' && wrap && itemCount > 0 && (gap.columnPx > 0 || gap.rowPx > 0)
}

/**
 * 计算容器内层负边距补偿内联样式
 */
export function buildSpaceInnerCompensationStyle(
	direction : SpaceDirection,
	wrap : boolean,
	itemCount : number,
	gap : ResolvedSpaceGap
) : string {
	if (!shouldUseSpaceWrapCompensation(direction, wrap, itemCount, gap)) {
		return ''
	}
	const parts : string[] = []
	if (gap.columnPx > 0) {
		parts.push(`margin-right:-${gap.columnPx}px;`)
	}
	if (gap.rowPx > 0) {
		parts.push(`margin-bottom:-${gap.rowPx}px;`)
	}
	return parts.join('')
}

/**
 * 归一化单项自定义 flex 值：
 *   - 0 / '0' / 'none' 统一输出 '0 0 auto'，表示「不参与等分拉伸、保持内容自然宽度」，
 *     避免 CSS `flex: 0` 等价于 `0 1 0%` 导致按钮/定宽控件宽度塌陷为 0；
 *   - 正数（如 1 / 2）输出对应比例并标记 needsMinWidthZero；
 *   - 自定义多段 flex 语法（如 '0 0 88px'）原样透传。
 */
export function resolveSpaceItemFlex(raw : number | string | null | undefined) : {
	css : string
	isFixedAuto : boolean
	needsMinWidthZero : boolean
} {
	if (raw == null || raw === '') {
		return { css: '', isFixedAuto: false, needsMinWidthZero: false }
	}
	if (typeof raw == 'number') {
		if (!isFinite(raw) || raw < 0) {
			return { css: '', isFixedAuto: false, needsMinWidthZero: false }
		}
		if (raw == 0) {
			return { css: '0 0 auto', isFixedAuto: true, needsMinWidthZero: false }
		}
		return { css: String(raw), isFixedAuto: false, needsMinWidthZero: true }
	}
	const text = String(raw).trim()
	if (text == '') {
		return { css: '', isFixedAuto: false, needsMinWidthZero: false }
	}
	if (text == '0' || text == 'none') {
		return { css: '0 0 auto', isFixedAuto: true, needsMinWidthZero: false }
	}
	if (/^(\d+(\.\d+)?|\.\d+)$/.test(text)) {
		const num = parseFloat(text)
		if (!isFinite(num) || num <= 0) {
			return { css: '0 0 auto', isFixedAuto: true, needsMinWidthZero: false }
		}
		return { css: text, isFixedAuto: false, needsMinWidthZero: true }
	}
	return { css: text, isFixedAuto: false, needsMinWidthZero: false }
}

/**
 * 计算单个 vp-space-item 的外边距与伸缩样式：
 *   - vertical：非末项追加 margin-bottom，fill 时占满宽度；
 *   - horizontal + !wrap：非末项追加 margin-right，显式 flex 优先覆盖 fill 默认 flex: 1；
 *   - horizontal + wrap：全部项均追加 margin-right 与 margin-bottom（由容器负边距精确回补）。
 */
export function buildSpaceItemStyle(options : {
	direction : SpaceDirection
	wrap : boolean
	fill : boolean
	gap : ResolvedSpaceGap
	position : ChildRegistryPosition
	hasSplit : boolean
	flex? : number | string | null
}) : string {
	const parts : string[] = []
	const { direction, wrap, fill, gap, position, hasSplit } = options
	const customFlex = resolveSpaceItemFlex(options.flex)

	if (direction == 'vertical') {
		if (!position.isLast && gap.rowPx > 0) {
			parts.push(`margin-bottom:${gap.rowPx}px;`)
		}
		if (fill && customFlex.css == '') {
			parts.push('width:100%;')
		}
	} else if (wrap) {
		if (gap.columnPx > 0) {
			parts.push(`margin-right:${gap.columnPx}px;`)
		}
		if (gap.rowPx > 0) {
			parts.push(`margin-bottom:${gap.rowPx}px;`)
		}
	} else {
		if (!position.isLast && gap.columnPx > 0 && !hasSplit) {
			parts.push(`margin-right:${gap.columnPx}px;`)
		}
		if (fill && customFlex.css == '') {
			parts.push('flex:1;min-width:0px;')
		}
	}

	// 单项显式 flex 覆盖
	if (customFlex.css != '') {
		parts.push(`flex:${customFlex.css};`)
		if (direction == 'horizontal' && customFlex.needsMinWidthZero) {
			parts.push('min-width:0px;')
		}
	}

	return parts.join('')
}

/**
 * 计算水平分隔符两侧外边距（对称分配 columnPx，避免与子项 margin 叠加）
 */
export function buildSpaceSplitStyle(columnPx : number) : string {
	if (!isFinite(columnPx) || columnPx <= 0) {
		return ''
	}
	const half = roundPx(columnPx / 2)
	return `margin-left:${half}px;margin-right:${half}px;`
}
