/**
 * vp-number-keyboard 安全数字键盘纯逻辑模块
 *
 * 负责主题/模式归一化、扩展键解析、Fisher-Yates 安全随机洗牌、
 * 3 列 / 4 列键盘网格生成及金额/身份证/长度输入约束。
 */

import { clampInt, resolveEnum, resolveZIndex } from '../../utils/style'
import type {
	NumberKeyboardKey,
	NumberKeyboardMode,
	NumberKeyboardTheme
} from './types'

export const DEFAULT_KEYBOARD_Z_INDEX = 9250
export const KEYBOARD_TRANSITION_DURATION = 240

const VALID_THEMES : readonly NumberKeyboardTheme[] = ['default', 'custom']
const VALID_MODES : readonly NumberKeyboardMode[] = ['number', 'digit', 'idcard']
const BASE_DIGITS : readonly string[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0']

/** 归一化键盘主题 */
export function resolveKeyboardTheme(raw : any) : NumberKeyboardTheme {
	return resolveEnum(raw, VALID_THEMES, 'default')
}

/** 归一化键盘输入模式 */
export function resolveKeyboardMode(raw : any) : NumberKeyboardMode {
	return resolveEnum(raw, VALID_MODES, 'number')
}

/** 归一化层级（默认 9250，高于 vp-popup 9200 方便弹窗内拉起键盘） */
export function resolveKeyboardZIndex(raw : number | null | undefined) : number {
	return resolveZIndex(raw, DEFAULT_KEYBOARD_Z_INDEX, 'floor')
}

/** 归一化最大长度（<=0 表示不限制） */
export function resolveKeyboardMaxlength(raw : any) : number {
	return clampInt(raw, 0, 256, 0, 'floor')
}

/** 归一化小数位数上限（<0 表示不限制） */
export function resolveKeyboardDecimalLimit(raw : any) : number {
	if (typeof raw != 'number' || !isFinite(raw) || raw < 0) {
		return -1
	}
	return clampInt(raw, 0, 12, -1, 'floor')
}

/**
 * 解析扩展键列表（最多保留 2 个有效非空字符键）：
 * - 显式传入 extraKey 时优先使用（传 '' 表示刻意清空扩展键）；
 * - 未传（null/undefined）时按 mode 自动补齐默认扩展键（digit -> ['.']，idcard -> ['X']，number -> []）。
 */
export function resolveKeyboardExtraKeys(
	extraKey : string | string[] | null | undefined,
	mode : NumberKeyboardMode
) : string[] {
	if (extraKey !== undefined && extraKey !== null) {
		if (Array.isArray(extraKey)) {
			const res : string[] = []
			for (let i = 0; i < extraKey.length && res.length < 2; i++) {
				const k = extraKey[i] != null ? String(extraKey[i]).trim() : ''
				if (k != '') {
					res.push(k)
				}
			}
			return res
		}
		const single = String(extraKey).trim()
		return single != '' ? [single] : []
	}
	if (mode == 'digit') {
		return ['.']
	}
	if (mode == 'idcard') {
		return ['X']
	}
	return []
}

/**
 * 生成 10 个数字键序列（支持注入随机函数以便单元测试确定性校验）
 */
export function generateKeyboardDigits(
	randomOrder : boolean,
	randomFn : () => number = Math.random
) : string[] {
	const digits = BASE_DIGITS.slice()
	if (!randomOrder) {
		return digits
	}
	for (let i = digits.length - 1; i > 0; i--) {
		const r = randomFn()
		const safeR = typeof r == 'number' && isFinite(r) && r >= 0 && r < 1 ? r : 0
		const j = Math.floor(safeR * (i + 1))
		const tmp = digits[i]
		digits[i] = digits[j]
		digits[j] = tmp
	}
	return digits
}

/**
 * 构建 4 行键盘网格（每行 3 格或带跨列 span）：
 * - default 主题：左下角为 extraKeys[0] 或收起键（无扩展键时），右下角为删除键（showDeleteKey=false 时留空位）
 * - custom 主题：右侧由独立动作列承载「删除 + 完成」，左下区根据扩展键数量自动分配 1/2/3 格宽
 */
export function buildKeyboardRows(params : {
	digits : string[]
	theme : NumberKeyboardTheme
	extraKeys : string[]
	showDeleteKey : boolean
	showHideKey : boolean
}) : NumberKeyboardKey[][] {
	const d = params.digits.length == 10 ? params.digits : BASE_DIGITS.slice()
	const row1 : NumberKeyboardKey[] = [
		{ text: d[0], value: d[0], type: 'digit', span: 1 },
		{ text: d[1], value: d[1], type: 'digit', span: 1 },
		{ text: d[2], value: d[2], type: 'digit', span: 1 }
	]
	const row2 : NumberKeyboardKey[] = [
		{ text: d[3], value: d[3], type: 'digit', span: 1 },
		{ text: d[4], value: d[4], type: 'digit', span: 1 },
		{ text: d[5], value: d[5], type: 'digit', span: 1 }
	]
	const row3 : NumberKeyboardKey[] = [
		{ text: d[6], value: d[6], type: 'digit', span: 1 },
		{ text: d[7], value: d[7], type: 'digit', span: 1 },
		{ text: d[8], value: d[8], type: 'digit', span: 1 }
	]

	const row4 : NumberKeyboardKey[] = []
	if (params.theme == 'custom') {
		if (params.extraKeys.length >= 2) {
			row4.push({ text: params.extraKeys[0], value: params.extraKeys[0], type: 'extra', span: 1 })
			row4.push({ text: d[9], value: d[9], type: 'digit', span: 1 })
			row4.push({ text: params.extraKeys[1], value: params.extraKeys[1], type: 'extra', span: 1 })
		} else if (params.extraKeys.length == 1) {
			row4.push({ text: d[9], value: d[9], type: 'digit', span: 2 })
			row4.push({ text: params.extraKeys[0], value: params.extraKeys[0], type: 'extra', span: 1 })
		} else {
			row4.push({ text: d[9], value: d[9], type: 'digit', span: 3 })
		}
	} else {
		if (params.extraKeys.length >= 1) {
			row4.push({ text: params.extraKeys[0], value: params.extraKeys[0], type: 'extra', span: 1 })
		} else if (params.showHideKey) {
			row4.push({ text: '', value: '', type: 'hide', span: 1 })
		} else {
			row4.push({ text: '', value: '', type: 'empty', span: 1 })
		}
		row4.push({ text: d[9], value: d[9], type: 'digit', span: 1 })
		if (params.showDeleteKey) {
			row4.push({ text: '', value: '', type: 'delete', span: 1 })
		} else {
			row4.push({ text: '', value: '', type: 'empty', span: 1 })
		}
	}

	return [row1, row2, row3, row4]
}

/**
 * 计算按下一个字符键后的新值，内置长度上限、金额小数位与身份证 X 防重复规则。
 */
export function applyKeyboardInput(
	currentValue : string,
	key : string,
	options : {
		mode : NumberKeyboardMode
		maxlength : number
		decimalLimit : number
	}
) : { nextValue : string; accepted : boolean } {
	const current = typeof currentValue == 'string' ? currentValue : ''
	const k = typeof key == 'string' ? key : ''
	if (k == '') {
		return { nextValue: current, accepted: false }
	}
	const maxLen = options.maxlength

	// 1. 小数点规则：防止重复小数点；空值首位按 "." 自动补全为 "0."
	if (k == '.') {
		if (current.indexOf('.') >= 0) {
			return { nextValue: current, accepted: false }
		}
		if (options.decimalLimit == 0) {
			return { nextValue: current, accepted: false }
		}
		const addition = current == '' ? '0.' : '.'
		if (maxLen > 0 && current.length + addition.length > maxLen) {
			return { nextValue: current, accepted: false }
		}
		return { nextValue: current + addition, accepted: true }
	}

	// 2. 身份证 X 规则：避免重复出现多个 X
	if (options.mode == 'idcard' && k.toUpperCase() == 'X') {
		if (current.toUpperCase().indexOf('X') >= 0) {
			return { nextValue: current, accepted: false }
		}
	}

	// 3. 金额小数模式下阻止 "0" 后继续输入 "0" / "00" 形成无意义前导零
	if (options.mode == 'digit' && current == '0' && /^0+$/.test(k)) {
		return { nextValue: current, accepted: false }
	}

	// 4. 小数位上限控制（仅当已有小数点且输入纯数字时生效）
	const dotIdx = current.indexOf('.')
	let appendStr = k
	if (dotIdx >= 0 && options.decimalLimit >= 0 && /^\d+$/.test(k)) {
		const fracLen = current.length - dotIdx - 1
		const remainFrac = options.decimalLimit - fracLen
		if (remainFrac <= 0) {
			return { nextValue: current, accepted: false }
		}
		if (appendStr.length > remainFrac) {
			appendStr = appendStr.slice(0, remainFrac)
		}
	}

	// 5. 最大长度上限控制
	if (maxLen > 0) {
		const remain = maxLen - current.length
		if (remain <= 0) {
			return { nextValue: current, accepted: false }
		}
		if (appendStr.length > remain) {
			appendStr = appendStr.slice(0, remain)
		}
	}

	if (appendStr == '') {
		return { nextValue: current, accepted: false }
	}
	return { nextValue: current + appendStr, accepted: true }
}

/** 退格删除末尾一个字符 */
export function applyKeyboardDelete(currentValue : string) : { nextValue : string; changed : boolean } {
	const current = typeof currentValue == 'string' ? currentValue : ''
	if (current.length == 0) {
		return { nextValue: '', changed: false }
	}
	return { nextValue: current.slice(0, current.length - 1), changed: true }
}
