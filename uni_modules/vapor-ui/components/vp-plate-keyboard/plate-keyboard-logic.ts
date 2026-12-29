/**
 * vp-plate-keyboard 车牌号键盘纯逻辑引擎
 *
 * 依据 GA 36-2018《中华人民共和国机动车号牌》规范，抽离：
 *   - 31 个省级行政区简称对称键盘排布；
 *   - 数字 + QWERTY 字母 + 特种尾字（港澳学警挂领使）布局；
 *   - 按光标位置自动防误触禁用（含自动屏蔽易混淆字母 I / O）；
 *   - 任意槽位定点覆盖输入与退格删除游标计算；
 *   - 普通 7 位 / 特种 7 位 / 新能源 8 位车牌格式归一化与合法性校验。
 */

import { resolveZIndex } from '../../utils/style'
import type {
	PlateKeyItem,
	PlateKeyKind,
	PlateKeyboardTab,
	PlateType,
	PlateValidationResult
} from './types'

/** 默认键盘层级（与 vp-number-keyboard 同阶，高于 vp-popup 9200、低于 vp-modal 9300） */
export const DEFAULT_PLATE_KEYBOARD_Z_INDEX : number = 9250

/** 抽屉入/退场动画时长（ms） */
export const PLATE_KEYBOARD_TRANSITION_DURATION : number = 240

/** 中国大陆 31 个省级行政区简称（4 行对称布局：9 / 9 / 8 / 5） */
export const PROVINCE_ROWS : readonly (readonly string[])[] = [
	['京', '津', '沪', '渝', '冀', '豫', '云', '辽', '黑'],
	['湘', '皖', '鲁', '新', '苏', '浙', '赣', '鄂', '桂'],
	['甘', '晋', '蒙', '陕', '吉', '闽', '贵', '粤'],
	['青', '藏', '川', '宁', '琼']
]

/** 31 个合法省份简称平铺集合 */
export const ALL_PROVINCES : readonly string[] = [
	'京', '津', '沪', '渝', '冀', '豫', '云', '辽', '黑',
	'湘', '皖', '鲁', '新', '苏', '浙', '赣', '鄂', '桂',
	'甘', '晋', '蒙', '陕', '吉', '闽', '贵', '粤',
	'青', '藏', '川', '宁', '琼'
]

/** 数字与标准 QWERTY 字母键位 */
export const DIGIT_ROW : readonly string[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0']
export const LETTER_ROW_1 : readonly string[] = ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P']
export const LETTER_ROW_2 : readonly string[] = ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L']
export const LETTER_ROW_3 : readonly string[] = ['Z', 'X', 'C', 'V', 'B', 'N', 'M']

/** 常见特种号牌末位汉字（7 位号牌末位可用） */
export const SPECIAL_CHARS : readonly string[] = ['港', '澳', '学', '警', '挂', '领', '使']

/** 国标民用号牌禁用字母（防与数字 1 / 0 混淆） */
export const FORBIDDEN_PLATE_LETTERS : readonly string[] = ['I', 'O']

export function isProvinceChar(ch : string) : boolean {
	return ALL_PROVINCES.indexOf(ch) >= 0
}

export function isSpecialPlateChar(ch : string) : boolean {
	return SPECIAL_CHARS.indexOf(ch) >= 0
}

export function isDigitChar(ch : string) : boolean {
	return ch.length == 1 && ch >= '0' && ch <= '9'
}

export function isUpperLetterChar(ch : string) : boolean {
	return ch.length == 1 && ch >= 'A' && ch <= 'Z'
}

export function isForbiddenLetter(ch : string) : boolean {
	return FORBIDDEN_PLATE_LETTERS.indexOf(ch) >= 0
}

/** 归一化键盘层级 zIndex */
export function resolvePlateKeyboardZIndex(raw : number | null | undefined) : number {
	return resolveZIndex(raw, DEFAULT_PLATE_KEYBOARD_Z_INDEX, 'floor')
}

/**
 * 归一化车牌号输入值：
 *   - 去除空白与分隔点（· / . / -）；
 *   - 英文统一转大写；
 *   - 仅保留合法字符（省份简称 / A-Z / 0-9 / 特种汉字）；
 *   - 按最大位数（7 或 8）截断。
 */
export function normalizePlateValue(raw : string | null | undefined, maxLength : number = 8) : string {
	if (typeof raw != 'string') {
		return ''
	}
	const safeMax = maxLength == 7 ? 7 : 8
	const cleaned = raw.replace(/[\s·.\-]/g, '').toUpperCase()
	const chars : string[] = []
	for (let i = 0; i < cleaned.length && chars.length < safeMax; i++) {
		const ch = cleaned.charAt(i)
		if (
			isProvinceChar(ch) ||
			isDigitChar(ch) ||
			isUpperLetterChar(ch) ||
			isSpecialPlateChar(ch)
		) {
			chars.push(ch)
		}
	}
	return chars.join('')
}

/**
 * 格式化展示车牌号：长度 ≥ 3 时在第 2 位后插入中点「·」（如 粤B·D12345）
 */
export function formatPlateDisplay(raw : string | null | undefined) : string {
	const value = normalizePlateValue(raw, 8)
	if (value.length <= 2) {
		return value
	}
	return value.slice(0, 2) + '·' + value.slice(2)
}

/**
 * 将车牌字符串拆分为固定长度（7 或 8）的槽位数组，未填位为空串
 */
export function splitPlateToSlots(value : string, length : number) : string[] {
	const safeLen = length == 8 ? 8 : 7
	const normalized = normalizePlateValue(value, safeLen)
	const slots : string[] = []
	for (let i = 0; i < safeLen; i++) {
		slots.push(i < normalized.length ? normalized.charAt(i) : '')
	}
	return slots
}

/**
 * 将槽位数组拼回车牌字符串（去除末尾连续空位，保留有效前序字符）
 */
export function joinPlateSlots(slots : readonly string[]) : string {
	const result : string[] = []
	for (let i = 0; i < slots.length; i++) {
		const ch = slots[i]
		if (typeof ch == 'string' && ch != '') {
			result.push(ch)
		}
	}
	return result.join('')
}

/**
 * 根据当前字符串计算默认聚焦游标位置（首个空位，已满时停在末位）
 */
export function resolveDefaultPlateCursor(value : string, maxLength : number) : number {
	const safeMax = maxLength == 8 ? 8 : 7
	const normalized = normalizePlateValue(value, safeMax)
	if (normalized.length >= safeMax) {
		return safeMax - 1
	}
	return normalized.length
}

/**
 * 推导当前光标位置对应的推荐键盘分页：第 0 位自动展示省份页，其余位展示数字字母页
 */
export function resolveTabForPlateCursor(cursor : number) : PlateKeyboardTab {
	return cursor <= 0 ? 'province' : 'alnum'
}

export type PlateKeyEnableOptions = {
	/** 当前光标所在位（0 ~ 7） */
	cursor : number
	/** 是否处于新能源 8 位模式 */
	isNewEnergy : boolean
	/** 是否开启按位防误触智能禁用（默认 true） */
	smartDisabled : boolean
	/** 是否允许特种号牌尾字（默认 true） */
	allowSpecial : boolean
}

/**
 * 判断某按键在当前光标位是否可点击：
 *   - 关闭 smartDisabled 时，所有非禁用字符键均开放（特种字仍受 allowSpecial 控制）；
 *   - 开启 smartDisabled 时严格遵守国标防误触规则：
 *     - 第 1 位（0）：仅省份简称可用；
 *     - 第 2 位（1）：仅字母（不含 I / O）可用，数字与特种字禁用；
 *     - 第 3~6 位（2~5）：数字与字母（不含 I / O）可用，特种字禁用；
 *     - 第 7 位（6）：普通模式支持数字 + 字母（无 I/O）+ 特种字（若开启 allowSpecial）；新能源模式禁用特种字；
 *     - 第 8 位（7，新能源）：数字与字母（不含 I / O）可用，特种字禁用。
 */
export function isPlateKeyEnabled(
	value : string,
	kind : PlateKeyKind,
	options : PlateKeyEnableOptions
) : boolean {
	if (kind == 'switch' || kind == 'delete') {
		return true
	}
	if (kind == 'special' && !options.allowSpecial) {
		return false
	}
	if (!options.smartDisabled) {
		return true
	}
	const pos = options.cursor
	if (pos <= 0) {
		return kind == 'province'
	}
	if (kind == 'province') {
		return false
	}
	if (kind == 'letter' && isForbiddenLetter(value)) {
		return false
	}
	if (pos == 1) {
		return kind == 'letter'
	}
	if (pos >= 2 && pos <= 5) {
		return kind == 'digit' || kind == 'letter'
	}
	if (pos == 6) {
		if (kind == 'special') {
			return !options.isNewEnergy && options.allowSpecial
		}
		return kind == 'digit' || kind == 'letter'
	}
	// pos == 7（新能源第 8 位）
	return kind == 'digit' || kind == 'letter'
}

export type BuildPlateRowsOptions = PlateKeyEnableOptions & {
	provinceTabText : string
	alnumTabText : string
	deleteText : string
}

/**
 * 构建省份简称页 4 行对称按键矩阵（行 1: 9、行 2: 9、行 3: 8、行 4: [ABC 2x] + 5 省 + [退格 2x]）
 */
export function buildProvinceKeyRows(options : BuildPlateRowsOptions) : PlateKeyItem[][] {
	const rows : PlateKeyItem[][] = []
	for (let r = 0; r < 3; r++) {
		const src = PROVINCE_ROWS[r]
		const row : PlateKeyItem[] = []
		for (let c = 0; c < src.length; c++) {
			const ch = src[c]
			row.push({
				text: ch,
				value: ch,
				kind: 'province',
				span: 1,
				disabled: !isPlateKeyEnabled(ch, 'province', options)
			})
		}
		rows.push(row)
	}

	const lastRow : PlateKeyItem[] = [
		{
			text: options.alnumTabText,
			value: 'alnum',
			kind: 'switch',
			span: 2,
			disabled: false
		}
	]
	const row3 = PROVINCE_ROWS[3]
	for (let c = 0; c < row3.length; c++) {
		const ch = row3[c]
		lastRow.push({
			text: ch,
			value: ch,
			kind: 'province',
			span: 1,
			disabled: !isPlateKeyEnabled(ch, 'province', options)
		})
	}
	lastRow.push({
		text: options.deleteText,
		value: 'delete',
		kind: 'delete',
		span: 2,
		disabled: false
	})
	rows.push(lastRow)
	return rows
}

/**
 * 构建数字字母页按键矩阵（数字 10 + QWERTY 10 + ASDF 9 + [省 1.5x]+Z-M+[退格 1.5x] + 可选特种尾字行）
 */
export function buildAlnumKeyRows(options : BuildPlateRowsOptions) : PlateKeyItem[][] {
	const rows : PlateKeyItem[][] = []

	// 行 1：数字 1~0
	rows.push(
		DIGIT_ROW.map((ch) => ({
			text: ch,
			value: ch,
			kind: 'digit' as PlateKeyKind,
			span: 1,
			disabled: !isPlateKeyEnabled(ch, 'digit', options)
		}))
	)

	// 行 2：Q~P
	rows.push(
		LETTER_ROW_1.map((ch) => ({
			text: ch,
			value: ch,
			kind: 'letter' as PlateKeyKind,
			span: 1,
			disabled: !isPlateKeyEnabled(ch, 'letter', options)
		}))
	)

	// 行 3：A~L
	rows.push(
		LETTER_ROW_2.map((ch) => ({
			text: ch,
			value: ch,
			kind: 'letter' as PlateKeyKind,
			span: 1,
			disabled: !isPlateKeyEnabled(ch, 'letter', options)
		}))
	)

	// 行 4：[省] + Z~M + [退格]
	const row4 : PlateKeyItem[] = [
		{
			text: options.provinceTabText,
			value: 'province',
			kind: 'switch',
			span: 1.5,
			disabled: false
		}
	]
	for (let i = 0; i < LETTER_ROW_3.length; i++) {
		const ch = LETTER_ROW_3[i]
		row4.push({
			text: ch,
			value: ch,
			kind: 'letter',
			span: 1,
			disabled: !isPlateKeyEnabled(ch, 'letter', options)
		})
	}
	row4.push({
		text: options.deleteText,
		value: 'delete',
		kind: 'delete',
		span: 1.5,
		disabled: false
	})
	rows.push(row4)

	// 行 5（可选）：特种号牌尾字（港 澳 学 警 挂 领 使）
	if (options.allowSpecial) {
		rows.push(
			SPECIAL_CHARS.map((ch) => ({
				text: ch,
				value: ch,
				kind: 'special' as PlateKeyKind,
				span: 1,
				disabled: !isPlateKeyEnabled(ch, 'special', options)
			}))
		)
	}

	return rows
}

/**
 * 在指定光标位写入字符并推导下一值与下一光标位：
 *   - 若 cursor < 当前已填长度，定点覆盖替换该槽位并向右移动一格（避免整串退格重输）；
 *   - 若 cursor >= 当前已填长度且未达 maxLength，追加到末尾并推进光标；
 *   - 已满时覆盖当前聚焦位。
 */
export function applyPlateInputAtCursor(
	currentValue : string,
	cursor : number,
	key : string,
	maxLength : number
) : { nextValue : string; nextCursor : number; changed : boolean } {
	const safeMax = maxLength == 8 ? 8 : 7
	const normalized = normalizePlateValue(currentValue, safeMax)
	const safeCursor = Math.max(0, Math.min(safeMax - 1, Math.floor(cursor)))
	const chars = normalized.split('')

	if (safeCursor < chars.length) {
		const prev = chars[safeCursor]
		chars[safeCursor] = key
		const nextValue = chars.join('').slice(0, safeMax)
		const nextCursor = Math.min(safeMax - 1, safeCursor + 1)
		return {
			nextValue,
			nextCursor,
			changed: prev != key || nextValue != normalized
		}
	}

	if (chars.length >= safeMax) {
		const prev = chars[safeMax - 1]
		chars[safeMax - 1] = key
		return {
			nextValue: chars.join(''),
			nextCursor: safeMax - 1,
			changed: prev != key
		}
	}

	chars.push(key)
	const nextValue = chars.join('')
	const nextCursor = Math.min(safeMax - 1, chars.length)
	return {
		nextValue,
		nextCursor,
		changed: true
	}
}

/**
 * 在指定光标位执行退格删除：
 *   - 若当前车牌为空，直接返回无变化并将光标归 0；
 *   - 若当前光标落在末尾已填位上，删除该位并将光标停在刚删空的位；
 *   - 若当前光标落在中间已填位上，删除该位（若为末位直接删掉；若位于中间，从该位移除或保留前移？为避免后位错位导致省/字母错位，若删除的不是最后一位，仅当在末尾逐位退格或删除当前位并前移？注意车牌是固定位规则，如果用户在中间某格按退格，删除最后一位 vs 删除当前位：
 *     - 当光标处于末尾空位（cursor >= len）：删除最后一位 chars[len - 1]，光标移到 len - 1；
 *     - 当光标停在最后一个已填位（cursor == len - 1）：删除最后一位，光标停在 len - 1（若删完为空则为 0）；
 *     - 当光标定点选在中间某格（cursor < len - 1）：删除 cursor 这一位会让后续全部左移 1 格且可能把数字挪到第 2 位，不如从末尾退格或清空该位？最优 UX：从末尾逐位退格，仅当 cursor == len - 1 删除当前位；或者删掉当前位后把光标停在当前位等待重输！不对，字符串存储无法表示中间空洞（比如 "粤" + "" + "12345" 会变成 "粤12345"），因此：
 *       当 cursor == 0 且 len > 1 时如果直接退格删掉第 1 位，会把第 2 位字母挤到第 1 位！正确安全做法是：**删除末尾字符（pop）并将光标移到新末尾**，同时用户点击任意已填格后直接按新键即可原地覆写该格！这样永远不会把字母挤到省份位、也不会让车牌错位！）
 */
export function applyPlateDeleteAtCursor(
	currentValue : string,
	cursor : number,
	maxLength : number
) : { nextValue : string; nextCursor : number; changed : boolean } {
	const safeMax = maxLength == 8 ? 8 : 7
	const normalized = normalizePlateValue(currentValue, safeMax)
	if (normalized.length == 0) {
		return { nextValue: '', nextCursor: 0, changed: false }
	}
	const nextValue = normalized.slice(0, normalized.length - 1)
	const nextCursor = Math.min(safeMax - 1, nextValue.length)
	return {
		nextValue,
		nextCursor,
		changed: true
	}
}

export type PlateValidateOptions = {
	/** 是否允许 7 位特种号牌尾字（默认 true） */
	allowSpecial? : boolean
	/** 是否允许 8 位新能源号牌（默认 true） */
	allowNewEnergy? : boolean
	/** 是否严格校验 I/O 禁用与新能源格式（默认 true） */
	strict? : boolean
}

/**
 * 校验中国大陆机动车辆号牌合法性并识别车型类别：
 *   - 7 位普通燃油车牌：[省][A-HJ-NP-Z][A-HJ-NP-Z0-9]{5}
 *   - 7 位特种车牌：[省][A-HJ-NP-Z][A-HJ-NP-Z0-9]{4}[港澳学警挂领使]
 *   - 8 位新能源车牌：
 *     - 小型车：[省][A-HJ-NP-Z][A-HJ-NP-Z][A-HJ-NP-Z0-9][0-9]{4}
 *     - 大型车：[省][A-HJ-NP-Z][0-9]{5}[A-HJ-NP-Z]
 */
export function validatePlateNumber(
	raw : string | null | undefined,
	options : PlateValidateOptions = {}
) : PlateValidationResult {
	const allowSpecial = options.allowSpecial !== false
	const allowNewEnergy = options.allowNewEnergy !== false
	const strict = options.strict !== false

	const value = normalizePlateValue(raw, 8)
	const formatted = formatPlateDisplay(value)

	if (value.length != 7 && value.length != 8) {
		return {
			valid: false,
			value,
			formatted,
			isNewEnergy: value.length == 8,
			plateType: 'invalid'
		}
	}

	const first = value.charAt(0)
	const second = value.charAt(1)

	if (!isProvinceChar(first)) {
		return { valid: false, value, formatted, isNewEnergy: value.length == 8, plateType: 'invalid' }
	}
	if (!isUpperLetterChar(second) || (strict && isForbiddenLetter(second))) {
		return { valid: false, value, formatted, isNewEnergy: value.length == 8, plateType: 'invalid' }
	}

	const letterRe = strict ? /^[A-HJ-NP-Z]$/ : /^[A-Z]$/
	const alnumRe = strict ? /^[A-HJ-NP-Z0-9]$/ : /^[A-Z0-9]$/

	if (value.length == 7) {
		for (let i = 2; i <= 5; i++) {
			if (!alnumRe.test(value.charAt(i))) {
				return { valid: false, value, formatted, isNewEnergy: false, plateType: 'invalid' }
			}
		}
		const last = value.charAt(6)
		if (isSpecialPlateChar(last)) {
			const ok = allowSpecial
			return {
				valid: ok,
				value,
				formatted,
				isNewEnergy: false,
				plateType: ok ? 'special' : 'invalid'
			}
		}
		if (alnumRe.test(last)) {
			return {
				valid: true,
				value,
				formatted,
				isNewEnergy: false,
				plateType: 'ordinary'
			}
		}
		return { valid: false, value, formatted, isNewEnergy: false, plateType: 'invalid' }
	}

	// 8 位新能源号牌
	if (!allowNewEnergy) {
		return { valid: false, value, formatted, isNewEnergy: true, plateType: 'invalid' }
	}

	const tail = value.slice(2)
	if (!strict) {
		const looseOk = /^[A-Z0-9]{6}$/.test(tail)
		return {
			valid: looseOk,
			value,
			formatted,
			isNewEnergy: true,
			plateType: looseOk ? 'new-energy' : 'invalid'
		}
	}

	// 小型新能源：[A-HJ-NP-Z][A-HJ-NP-Z0-9]\d{4}；大型新能源：\d{5}[A-HJ-NP-Z]
	const isSmallEv =
		letterRe.test(tail.charAt(0)) &&
		alnumRe.test(tail.charAt(1)) &&
		/^\d{4}$/.test(tail.slice(2))
	const isLargeEv =
		/^\d{5}$/.test(tail.slice(0, 5)) &&
		letterRe.test(tail.charAt(5))

	const ok = isSmallEv || isLargeEv
	return {
		valid: ok,
		value,
		formatted,
		isNewEnergy: true,
		plateType: ok ? 'new-energy' : 'invalid'
	}
}
