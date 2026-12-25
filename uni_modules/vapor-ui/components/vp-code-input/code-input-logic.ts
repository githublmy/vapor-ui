/**
 * vp-code-input 纯逻辑模块（字符清洗过滤、截断、激活格判定、连体模式与格阵构建）
 */

import { clampInt, normalizeLength, parseLengthToPx, resolveEnum } from '../../utils/style'
import type {
	CodeInputCell,
	CodeInputMode,
	CodeInputSize,
	CodeInputType
} from './types'

export const CODE_INPUT_MODES : readonly CodeInputMode[] = ['box', 'underline', 'filled']
export const CODE_INPUT_TYPES : readonly CodeInputType[] = ['number', 'text', 'alphanumeric']
export const CODE_INPUT_SIZES : readonly CodeInputSize[] = ['small', 'medium', 'large']

export const CODE_INPUT_MIN_LENGTH = 2
export const CODE_INPUT_MAX_LENGTH = 12

/** 归一化外观模式 */
export function resolveCodeInputMode(raw : any) : CodeInputMode {
	return resolveEnum<CodeInputMode>(raw, CODE_INPUT_MODES, 'box')
}

/** 归一化输入字符类型 */
export function resolveCodeInputType(raw : any) : CodeInputType {
	return resolveEnum<CodeInputType>(raw, CODE_INPUT_TYPES, 'number')
}

/** 归一化尺寸档位 */
export function resolveCodeInputSize(raw : any) : CodeInputSize {
	return resolveEnum<CodeInputSize>(raw, CODE_INPUT_SIZES, 'medium')
}

/** 归一化格子数量（2 ~ 12，默认 6） */
export function resolveCodeInputLength(raw : any, fallback : number = 6) : number {
	return clampInt(raw, CODE_INPUT_MIN_LENGTH, CODE_INPUT_MAX_LENGTH, fallback, 'floor')
}

/** 推导底层原生 input 的 type 属性 */
export function resolveNativeInputType(type : CodeInputType) : string {
	return type == 'number' ? 'number' : 'text'
}

/**
 * 清洗并截断输入内容：
 *   - 支持粘贴整段验证码，按字符类型过滤非法字符；
 *   - 按码点数组（Array.from）截断，避免代理对（emoji 等）被劈成半个乱码；
 *   - uppercase 为 true 时把 ASCII 字母转为大写。
 */
export function sanitizeCodeValue(
	raw : any,
	length : number,
	type : CodeInputType = 'number',
	uppercase : boolean = false
) : string {
	const safeLen = resolveCodeInputLength(length, 6)
	if (raw == null) {
		return ''
	}
	let str = String(raw)
	if (type == 'number') {
		str = str.replace(/[^0-9]/g, '')
	} else if (type == 'alphanumeric') {
		str = str.replace(/[^0-9a-zA-Z]/g, '')
	}
	if (uppercase) {
		str = str.toUpperCase()
	}
	const chars = Array.from(str)
	if (chars.length > safeLen) {
		return chars.slice(0, safeLen).join('')
	}
	return chars.join('')
}

/** 解析格间距像素（支持 0 表示连体无间隙） */
export function resolveCodeGapPx(raw : number | string | null | undefined, screenWidth : number = 375) : number {
	const px = parseLengthToPx(raw, screenWidth, false, true)
	if (px != null && px >= 0) {
		return px
	}
	return 8
}

/** 构建单个格子维度样式（不处理圆角/边框色，聚焦于尺寸与间距） */
export function buildCodeCellSizeStyle(options : {
	boxWidth? : number | string | null
	boxHeight? : number | string | null
	radius? : number | string | null
	gapPx : number
	isFirst : boolean
	isLast : boolean
	joined : boolean
}) : string {
	const parts : string[] = []
	const w = normalizeLength(options.boxWidth, { allowPercent: false })
	const h = normalizeLength(options.boxHeight, { allowPercent: false })
	if (w != '') {
		parts.push(`width:${w};`)
	}
	if (h != '') {
		parts.push(`height:${h};`)
	}
	if (!options.isLast && options.gapPx > 0) {
		parts.push(`margin-right:${options.gapPx}px;`)
	}
	const r = normalizeLength(options.radius, { allowZero: true, allowPercent: false })
	if (r != '') {
		if (options.joined) {
			if (options.isFirst) {
				parts.push(`border-top-left-radius:${r};border-bottom-left-radius:${r};border-top-right-radius:0px;border-bottom-right-radius:0px;`)
			} else if (options.isLast) {
				parts.push(`border-top-right-radius:${r};border-bottom-right-radius:${r};border-top-left-radius:0px;border-bottom-left-radius:0px;`)
			} else {
				parts.push('border-radius:0px;')
			}
		} else {
			parts.push(`border-radius:${r};`)
		}
	}
	return parts.join('')
}

/**
 * 构建展示格阵：
 *   - 聚焦时，激活格指向下一个待输入位（已填满时高亮末格以便感知焦点）；
 *   - 闪烁光标仅出现在「聚焦 + 未禁用/只读 + 启用 cursor + 当前激活格为空」时。
 */
export function buildCodeCells(options : {
	value : string
	length : number
	focused : boolean
	disabled : boolean
	readonly : boolean
	mask : boolean
	maskChar : string
	cursor : boolean
}) : CodeInputCell[] {
	const safeLen = resolveCodeInputLength(options.length, 6)
	const chars = Array.from(options.value || '')
	const canFocusVisual = options.focused && !options.disabled && !options.readonly
	const activeIndex = canFocusVisual ? Math.min(chars.length, safeLen - 1) : -1
	const customMask = typeof options.maskChar == 'string' ? options.maskChar : ''

	const cells : CodeInputCell[] = []
	for (let i = 0; i < safeLen; i++) {
		const ch = i < chars.length ? chars[i] : ''
		const filled = ch != ''
		const active = i == activeIndex
		const showDot = filled && options.mask && customMask == ''
		const displayChar = !filled ? '' : (options.mask ? customMask : ch)
		const showCursor = canFocusVisual && options.cursor && active && !filled
		cells.push({
			index: i,
			char: ch,
			displayChar,
			showDot,
			filled,
			active,
			showCursor,
			isFirst: i == 0,
			isLast: i == safeLen - 1
		})
	}
	return cells
}
