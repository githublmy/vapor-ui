/**
 * 多码制国际标准一维条形码编码引擎（零外部依赖，纯 TypeScript）
 *
 * 完整实现以下国际条码标准：
 *   - CODE128 / CODE128A / CODE128B / CODE128C（ISO/IEC 15417，含自动最优 A/B/C 子集切换与 Mod 103 校验）
 *   - EAN-13 / EAN-8 / UPC-A（GS1 标准，支持缺校验位自动计算与完整位数严格校验、保护条标记与标准分组排版）
 *   - CODE39（ISO/IEC 16388，支持 43 字符集与可选 Mod 43 校验位）
 *   - ITF-14 / ITF（交叉二五码，GS1 Mod 10 校验与成对交错编码）
 *   - CODABAR（ANSI/AIM BC3，自动起止符与多符号支持）
 */

import type {
	BarcodeBar,
	BarcodeEncodingResult,
	BarcodeFormat,
	BarcodeTextGroup
} from './types'

// ==================== CODE 128（ISO/IEC 15417）====================

/** CODE 128 全部 107 个符号宽度序列（0..105 各 11 模块，106 STOP 为 13 模块） */
export const CODE128_PATTERNS : readonly string[] = [
	'212222', '222122', '222221', '121223', '121322', '131222', '122213', '122312', '132212', '221213',
	'221312', '231212', '112232', '122132', '122231', '113222', '123122', '123221', '223211', '221132',
	'221231', '213212', '223112', '312131', '311222', '321122', '321221', '312212', '322112', '322211',
	'212123', '212321', '232121', '111323', '131123', '131321', '112313', '132113', '132311', '211313',
	'231113', '231311', '112133', '112331', '132131', '113123', '113321', '133121', '313121', '211331',
	'231131', '213113', '213311', '213131', '311123', '311321', '331121', '312113', '312311', '332111',
	'314111', '221411', '431111', '111224', '111422', '121124', '121421', '141122', '141221', '112214',
	'112412', '122114', '122411', '142112', '142211', '241211', '221114', '413111', '241112', '134111',
	'111242', '121142', '121241', '114212', '124112', '124211', '411212', '421112', '421211', '212141',
	'214121', '412121', '111143', '111341', '131141', '114113', '114311', '411113', '411311', '113141',
	'114131', '311141', '411131', '211412', '211214', '211232', '2331112'
]

const CODE128_CODE_C = 99
const CODE128_CODE_B = 100
const CODE128_CODE_A = 101
const CODE128_START_A = 103
const CODE128_START_B = 104
const CODE128_START_C = 105
const CODE128_STOP = 106

// ==================== EAN / UPC 编码表 ====================

const EAN_L : readonly string[] = [
	'0001101', '0011001', '0010011', '0111101', '0100011',
	'0110001', '0101111', '0111011', '0110111', '0001011'
]

const EAN_G : readonly string[] = [
	'0100111', '0110011', '0011011', '0100001', '0011101',
	'0111001', '0000101', '0010001', '0001001', '0010111'
]

const EAN_R : readonly string[] = [
	'1110010', '1100110', '1101100', '1000010', '1011100',
	'1001110', '1010000', '1000100', '1001000', '1110100'
]

const EAN13_STRUCTURE : readonly string[] = [
	'LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG',
	'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'
]

// ==================== CODE 39 编码表（ISO/IEC 16388）====================

const CODE39_CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-. $/+%'

const CODE39_PATTERNS : Record<string, string> = {
	'0': '000110100',
	'1': '100100001',
	'2': '001100001',
	'3': '101100000',
	'4': '000110001',
	'5': '100110000',
	'6': '001110000',
	'7': '000100101',
	'8': '100100100',
	'9': '001100100',
	'A': '100001001',
	'B': '001001001',
	'C': '101001000',
	'D': '000011001',
	'E': '100011000',
	'F': '001011000',
	'G': '000001101',
	'H': '100001100',
	'I': '001001100',
	'J': '000011100',
	'K': '100000011',
	'L': '001000011',
	'M': '101000010',
	'N': '000010011',
	'O': '100010010',
	'P': '001010010',
	'Q': '000000111',
	'R': '100000110',
	'S': '001000110',
	'T': '000010110',
	'U': '110000001',
	'V': '011000001',
	'W': '111000000',
	'X': '010010001',
	'Y': '110010000',
	'Z': '011010000',
	'-': '010000101',
	'.': '110000100',
	' ': '011000100',
	'$': '010101000',
	'/': '010100010',
	'+': '010001010',
	'%': '000101010',
	'*': '010010100'
}

// ==================== ITF（交叉二五码）编码表 ====================

const ITF_PATTERNS : readonly string[] = [
	'00110', // 0
	'10001', // 1
	'01001', // 2
	'11000', // 3
	'00101', // 4
	'10100', // 5
	'01100', // 6
	'00011', // 7
	'10010', // 8
	'01010'  // 9
]

// ==================== CODABAR 编码表 ====================

const CODABAR_PATTERNS : Record<string, string> = {
	'0': '0000011',
	'1': '0000110',
	'2': '0001001',
	'3': '1100000',
	'4': '0010010',
	'5': '1000010',
	'6': '0100001',
	'7': '0100100',
	'8': '0110000',
	'9': '1001000',
	'-': '0001100',
	'$': '0011000',
	':': '1000101',
	'/': '1010001',
	'.': '1010100',
	'+': '0010101',
	'A': '0011010',
	'B': '0101001',
	'C': '0001011',
	'D': '0001110'
}

// ==================== 公共辅助函数 ====================

function createErrorResult(
	format : BarcodeFormat,
	code : 'EMPTY' | 'INVALID_VALUE',
	message : string
) : BarcodeEncodingResult {
	return {
		valid: false,
		format,
		displayText: '',
		checkDigit: '',
		bars: [],
		totalModules: 0,
		binary: '',
		hasGuardBars: false,
		textGroups: [],
		errorCode: code,
		errorMessage: message
	}
}

/** 将 0/1 比特串（及可选的保护条位置集合）转换为合并后的 BarcodeBar 列表 */
function buildBarsFromBinary(
	binary : string,
	isGuardIndex? : (idx : number) => boolean
) : BarcodeBar[] {
	const bars : BarcodeBar[] = []
	let i = 0
	const len = binary.length
	while (i < len) {
		if (binary.charAt(i) != '1') {
			i += 1
			continue
		}
		const guard = isGuardIndex != null ? isGuardIndex(i) : false
		let j = i + 1
		while (
			j < len &&
			binary.charAt(j) == '1' &&
			(isGuardIndex != null ? isGuardIndex(j) : false) == guard
		) {
			j += 1
		}
		bars.push({ x: i, width: j - i, guard })
		i = j
	}
	return bars
}

function widthsToBinary(widths : string) : string {
	let out = ''
	for (let i = 0; i < widths.length; i++) {
		const w = parseInt(widths.charAt(i), 10)
		const bit = i % 2 == 0 ? '1' : '0'
		for (let k = 0; k < w; k++) {
			out += bit
		}
	}
	return out
}

function isAllDigits(text : string) : boolean {
	if (text.length == 0) return false
	for (let i = 0; i < text.length; i++) {
		const ch = text.charCodeAt(i)
		if (ch < 48 || ch > 57) return false
	}
	return true
}

/** 计算 GS1 Mod 10 校验码（oddWeightRight 表示最右侧数据位的权重，通常为 3） */
export function computeGs1CheckDigit(digits : string) : number {
	let sum = 0
	const len = digits.length
	for (let i = 0; i < len; i++) {
		const d = digits.charCodeAt(i) - 48
		// 从最右侧数字（i = len - 1）起交替乘以 3、1、3、1...
		const weight = (len - 1 - i) % 2 == 0 ? 3 : 1
		sum += d * weight
	}
	return (10 - (sum % 10)) % 10
}

// ==================== CODE 128 编码实现 ====================

function countConsecutiveDigits(text : string, start : number) : number {
	let count = 0
	for (let i = start; i < text.length; i++) {
		const c = text.charCodeAt(i)
		if (c >= 48 && c <= 57) {
			count += 1
		} else {
			break
		}
	}
	return count
}

function encodeCode128CharA(code : number) : number {
	if (code >= 32 && code <= 95) return code - 32
	if (code >= 0 && code <= 31) return code + 64
	return -1
}

function encodeCode128CharB(code : number) : number {
	if (code >= 32 && code <= 127) return code - 32
	return -1
}

function buildCode128Result(
	format : BarcodeFormat,
	value : string,
	codes : number[]
) : BarcodeEncodingResult {
	let checksum = codes[0]
	for (let i = 1; i < codes.length; i++) {
		checksum = (checksum + codes[i] * i) % 103
	}
	const fullCodes = codes.concat([checksum, CODE128_STOP])
	let binary = ''
	for (let i = 0; i < fullCodes.length; i++) {
		binary += widthsToBinary(CODE128_PATTERNS[fullCodes[i]])
	}
	return {
		valid: true,
		format,
		displayText: value,
		checkDigit: String(checksum),
		bars: buildBarsFromBinary(binary),
		totalModules: binary.length,
		binary,
		hasGuardBars: false,
		textGroups: [],
		errorCode: '',
		errorMessage: ''
	}
}

function encodeCode128(value : string, format : 'CODE128' | 'CODE128A' | 'CODE128B' | 'CODE128C') : BarcodeEncodingResult {
	if (format == 'CODE128A') {
		const codes : number[] = [CODE128_START_A]
		for (let i = 0; i < value.length; i++) {
			const c = encodeCode128CharA(value.charCodeAt(i))
			if (c < 0) {
				return createErrorResult(format, 'INVALID_VALUE', 'CODE128A 仅支持 ASCII 0~95 字符（不含小写字母）')
			}
			codes.push(c)
		}
		return buildCode128Result(format, value, codes)
	}

	if (format == 'CODE128B') {
		const codes : number[] = [CODE128_START_B]
		for (let i = 0; i < value.length; i++) {
			const c = encodeCode128CharB(value.charCodeAt(i))
			if (c < 0) {
				return createErrorResult(format, 'INVALID_VALUE', 'CODE128B 仅支持 ASCII 32~127 可打印字符')
			}
			codes.push(c)
		}
		return buildCode128Result(format, value, codes)
	}

	if (format == 'CODE128C') {
		if (!isAllDigits(value) || value.length % 2 != 0) {
			return createErrorResult(format, 'INVALID_VALUE', 'CODE128C 仅支持偶数位纯数字')
		}
		const codes : number[] = [CODE128_START_C]
		for (let i = 0; i < value.length; i += 2) {
			codes.push(parseInt(value.slice(i, i + 2), 10))
		}
		return buildCode128Result(format, value, codes)
	}

	// 自动 CODE128：校验全字符落在 ASCII 0~127，并智能在 A / B / C 子集间切换压缩码长
	for (let i = 0; i < value.length; i++) {
		const cc = value.charCodeAt(i)
		if (cc < 0 || cc > 127) {
			return createErrorResult(format, 'INVALID_VALUE', 'CODE128 仅支持标准 ASCII 字符（不支持中文）')
		}
	}

	const codes : number[] = []
	let idx = 0
	const len = value.length

	// 决定初始编码集
	let mode : 'A' | 'B' | 'C' = 'B'
	const leadingDigits = countConsecutiveDigits(value, 0)
	if ((leadingDigits == 2 && len == 2) || leadingDigits >= 4) {
		mode = 'C'
		codes.push(CODE128_START_C)
	} else if (value.charCodeAt(0) < 32) {
		mode = 'A'
		codes.push(CODE128_START_A)
	} else {
		mode = 'B'
		codes.push(CODE128_START_B)
	}

	while (idx < len) {
		if (mode == 'C') {
			const remDigits = countConsecutiveDigits(value, idx)
			if (remDigits >= 2) {
				codes.push(parseInt(value.slice(idx, idx + 2), 10))
				idx += 2
				continue
			}
			// 剩余不足两位数字，切回 A 或 B
			const nextCc = value.charCodeAt(idx)
			if (nextCc < 32) {
				mode = 'A'
				codes.push(CODE128_CODE_A)
			} else {
				mode = 'B'
				codes.push(CODE128_CODE_B)
			}
		}

		// 在 A/B 模式下按 ISO/IEC 15417 策略切入 C 集压缩：
		// - 末尾连续 >= 4 位数字（含奇数位，先在当前模式消耗 1 位再切 C 集）必净省码长；
		// - 中间连续 >= 6 位数字或 >= 4 位偶数数字切入 C 集压缩更紧凑。
		const runDigits = countConsecutiveDigits(value, idx)
		const atEnd = idx + runDigits >= len
		if ((atEnd && runDigits >= 4) || (!atEnd && (runDigits >= 6 || (runDigits >= 4 && runDigits % 2 == 0)))) {
			if (runDigits % 2 == 1) {
				// 先在当前模式消耗 1 位数字，使后续偶数位整体进 C 集
				const cc = value.charCodeAt(idx)
				codes.push(mode == 'A' ? encodeCode128CharA(cc) : encodeCode128CharB(cc))
				idx += 1
			}
			mode = 'C'
			codes.push(CODE128_CODE_C)
			continue
		}

		const cc = value.charCodeAt(idx)
		if (mode == 'A') {
			const mapped = encodeCode128CharA(cc)
			if (mapped >= 0) {
				codes.push(mapped)
				idx += 1
			} else {
				mode = 'B'
				codes.push(CODE128_CODE_B)
			}
		} else {
			const mapped = encodeCode128CharB(cc)
			if (mapped >= 0) {
				codes.push(mapped)
				idx += 1
			} else {
				mode = 'A'
				codes.push(CODE128_CODE_A)
			}
		}
	}

	return buildCode128Result(format, value, codes)
}

// ==================== EAN-13 / EAN-8 / UPC-A 编码实现 ====================

function encodeEan13(value : string) : BarcodeEncodingResult {
	if (!isAllDigits(value) || (value.length != 12 && value.length != 13)) {
		return createErrorResult('EAN13', 'INVALID_VALUE', 'EAN13 需传入 12 位或 13 位纯数字')
	}
	const body = value.slice(0, 12)
	const expectedCheck = computeGs1CheckDigit(body)
	if (value.length == 13 && parseInt(value.charAt(12), 10) != expectedCheck) {
		return createErrorResult('EAN13', 'INVALID_VALUE', `EAN13 第 13 位校验码应为 ${expectedCheck}`)
	}
	const full = body + String(expectedCheck)
	const firstDigit = parseInt(full.charAt(0), 10)
	const structure = EAN13_STRUCTURE[firstDigit]

	let binary = '101'
	for (let i = 0; i < 6; i++) {
		const d = parseInt(full.charAt(i + 1), 10)
		binary += structure.charAt(i) == 'L' ? EAN_L[d] : EAN_G[d]
	}
	binary += '01010'
	for (let i = 7; i < 13; i++) {
		const d = parseInt(full.charAt(i), 10)
		binary += EAN_R[d]
	}
	binary += '101'

	const isGuard = (idx : number) : boolean => {
		return idx < 3 || (idx >= 45 && idx < 50) || idx >= 92
	}

	const textGroups : BarcodeTextGroup[] = [
		{ text: full.charAt(0), startModule: -9, endModule: -1 },
		{ text: full.slice(1, 7), startModule: 3, endModule: 45 },
		{ text: full.slice(7, 13), startModule: 50, endModule: 92 }
	]

	return {
		valid: true,
		format: 'EAN13',
		displayText: full,
		checkDigit: String(expectedCheck),
		bars: buildBarsFromBinary(binary, isGuard),
		totalModules: binary.length,
		binary,
		hasGuardBars: true,
		textGroups,
		errorCode: '',
		errorMessage: ''
	}
}

function encodeEan8(value : string) : BarcodeEncodingResult {
	if (!isAllDigits(value) || (value.length != 7 && value.length != 8)) {
		return createErrorResult('EAN8', 'INVALID_VALUE', 'EAN8 需传入 7 位或 8 位纯数字')
	}
	const body = value.slice(0, 7)
	const expectedCheck = computeGs1CheckDigit(body)
	if (value.length == 8 && parseInt(value.charAt(7), 10) != expectedCheck) {
		return createErrorResult('EAN8', 'INVALID_VALUE', `EAN8 第 8 位校验码应为 ${expectedCheck}`)
	}
	const full = body + String(expectedCheck)

	let binary = '101'
	for (let i = 0; i < 4; i++) {
		binary += EAN_L[parseInt(full.charAt(i), 10)]
	}
	binary += '01010'
	for (let i = 4; i < 8; i++) {
		binary += EAN_R[parseInt(full.charAt(i), 10)]
	}
	binary += '101'

	const isGuard = (idx : number) : boolean => {
		return idx < 3 || (idx >= 31 && idx < 36) || idx >= 64
	}

	const textGroups : BarcodeTextGroup[] = [
		{ text: full.slice(0, 4), startModule: 3, endModule: 31 },
		{ text: full.slice(4, 8), startModule: 36, endModule: 64 }
	]

	return {
		valid: true,
		format: 'EAN8',
		displayText: full,
		checkDigit: String(expectedCheck),
		bars: buildBarsFromBinary(binary, isGuard),
		totalModules: binary.length,
		binary,
		hasGuardBars: true,
		textGroups,
		errorCode: '',
		errorMessage: ''
	}
}

function encodeUpcA(value : string) : BarcodeEncodingResult {
	if (!isAllDigits(value) || (value.length != 11 && value.length != 12)) {
		return createErrorResult('UPCA', 'INVALID_VALUE', 'UPCA 需传入 11 位或 12 位纯数字')
	}
	const body = value.slice(0, 11)
	const expectedCheck = computeGs1CheckDigit(body)
	if (value.length == 12 && parseInt(value.charAt(11), 10) != expectedCheck) {
		return createErrorResult('UPCA', 'INVALID_VALUE', `UPCA 第 12 位校验码应为 ${expectedCheck}`)
	}
	const full = body + String(expectedCheck)

	let binary = '101'
	for (let i = 0; i < 6; i++) {
		binary += EAN_L[parseInt(full.charAt(i), 10)]
	}
	binary += '01010'
	for (let i = 6; i < 12; i++) {
		binary += EAN_R[parseInt(full.charAt(i), 10)]
	}
	binary += '101'

	// UPC-A 标准：首数字与末校验位对应的 7 模块条纹也与保护符齐平下探
	const isGuard = (idx : number) : boolean => {
		return idx < 10 || (idx >= 45 && idx < 50) || idx >= 85
	}

	const textGroups : BarcodeTextGroup[] = [
		{ text: full.charAt(0), startModule: -9, endModule: -1 },
		{ text: full.slice(1, 6), startModule: 10, endModule: 45 },
		{ text: full.slice(6, 11), startModule: 50, endModule: 85 },
		{ text: full.charAt(11), startModule: 96, endModule: 104 }
	]

	return {
		valid: true,
		format: 'UPCA',
		displayText: full,
		checkDigit: String(expectedCheck),
		bars: buildBarsFromBinary(binary, isGuard),
		totalModules: binary.length,
		binary,
		hasGuardBars: true,
		textGroups,
		errorCode: '',
		errorMessage: ''
	}
}

// ==================== CODE 39 编码实现 ====================

function code39PatternToBinary(pattern : string) : string {
	let out = ''
	for (let i = 0; i < pattern.length; i++) {
		const isWide = pattern.charAt(i) == '1'
		const isBar = i % 2 == 0
		const w = isWide ? 3 : 1
		const bit = isBar ? '1' : '0'
		for (let k = 0; k < w; k++) {
			out += bit
		}
	}
	return out
}

function encodeCode39(value : string, mod43 : boolean = false) : BarcodeEncodingResult {
	const upper = value.toUpperCase()
	let sum = 0
	for (let i = 0; i < upper.length; i++) {
		const idx = CODE39_CHARS.indexOf(upper.charAt(i))
		if (idx < 0) {
			return createErrorResult('CODE39', 'INVALID_VALUE', 'CODE39 仅支持 0-9、A-Z 与 - . $ / + % 空格')
		}
		sum += idx
	}

	let checkChar = ''
	let payload = upper
	if (mod43) {
		checkChar = CODE39_CHARS.charAt(sum % 43)
		payload += checkChar
	}

	const full = `*${payload}*`
	let binary = ''
	for (let i = 0; i < full.length; i++) {
		if (i > 0) binary += '0'
		binary += code39PatternToBinary(CODE39_PATTERNS[full.charAt(i)])
	}

	return {
		valid: true,
		format: 'CODE39',
		displayText: payload,
		checkDigit: checkChar,
		bars: buildBarsFromBinary(binary),
		totalModules: binary.length,
		binary,
		hasGuardBars: false,
		textGroups: [],
		errorCode: '',
		errorMessage: ''
	}
}

// ==================== ITF / ITF-14 编码实现 ====================

function encodeItfDigits(digits : string, format : 'ITF' | 'ITF14', checkDigit : string) : BarcodeEncodingResult {
	let binary = '1010'
	for (let i = 0; i < digits.length; i += 2) {
		const p1 = ITF_PATTERNS[parseInt(digits.charAt(i), 10)]
		const p2 = ITF_PATTERNS[parseInt(digits.charAt(i + 1), 10)]
		for (let j = 0; j < 5; j++) {
			const barW = p1.charAt(j) == '1' ? 3 : 1
			const spaceW = p2.charAt(j) == '1' ? 3 : 1
			for (let k = 0; k < barW; k++) binary += '1'
			for (let k = 0; k < spaceW; k++) binary += '0'
		}
	}
	binary += '11101'

	return {
		valid: true,
		format,
		displayText: digits,
		checkDigit,
		bars: buildBarsFromBinary(binary),
		totalModules: binary.length,
		binary,
		hasGuardBars: false,
		textGroups: [],
		errorCode: '',
		errorMessage: ''
	}
}

function encodeItf14(value : string) : BarcodeEncodingResult {
	if (!isAllDigits(value) || (value.length != 13 && value.length != 14)) {
		return createErrorResult('ITF14', 'INVALID_VALUE', 'ITF14 需传入 13 位或 14 位纯数字')
	}
	const body = value.slice(0, 13)
	const expectedCheck = computeGs1CheckDigit(body)
	if (value.length == 14 && parseInt(value.charAt(13), 10) != expectedCheck) {
		return createErrorResult('ITF14', 'INVALID_VALUE', `ITF14 第 14 位校验码应为 ${expectedCheck}`)
	}
	return encodeItfDigits(body + String(expectedCheck), 'ITF14', String(expectedCheck))
}

function encodeItf(value : string) : BarcodeEncodingResult {
	if (!isAllDigits(value) || value.length < 2 || value.length % 2 != 0) {
		return createErrorResult('ITF', 'INVALID_VALUE', 'ITF 需传入偶数位纯数字（至少 2 位）')
	}
	return encodeItfDigits(value, 'ITF', '')
}

// ==================== CODABAR 编码实现 ====================

function encodeCodabar(value : string) : BarcodeEncodingResult {
	const upper = value.toUpperCase()
	const startStopRe = /^[ABCD]$/
	const hasStart = startStopRe.test(upper.charAt(0))
	const hasEnd = upper.length > 1 && startStopRe.test(upper.charAt(upper.length - 1))

	if ((hasStart && !hasEnd) || (!hasStart && hasEnd)) {
		return createErrorResult('CODABAR', 'INVALID_VALUE', 'CODABAR 起止符 A-D 必须成对出现或全部省略')
	}

	const body = hasStart ? upper.slice(1, -1) : upper
	if (body.length == 0) {
		return createErrorResult('CODABAR', 'INVALID_VALUE', 'CODABAR 数据内容不能为空')
	}

	const allowedBody = '0123456789-$:/.+'
	for (let i = 0; i < body.length; i++) {
		if (allowedBody.indexOf(body.charAt(i)) < 0) {
			return createErrorResult('CODABAR', 'INVALID_VALUE', 'CODABAR 仅支持 0-9 与 - $ : / . +（起止符支持 A-D）')
		}
	}

	const full = hasStart ? upper : `A${upper}A`
	let binary = ''
	for (let i = 0; i < full.length; i++) {
		if (i > 0) binary += '0'
		const pat = CODABAR_PATTERNS[full.charAt(i)]
		for (let j = 0; j < pat.length; j++) {
			const w = pat.charAt(j) == '1' ? 2 : 1
			const bit = j % 2 == 0 ? '1' : '0'
			for (let k = 0; k < w; k++) binary += bit
		}
	}

	return {
		valid: true,
		format: 'CODABAR',
		displayText: value,
		checkDigit: '',
		bars: buildBarsFromBinary(binary),
		totalModules: binary.length,
		binary,
		hasGuardBars: false,
		textGroups: [],
		errorCode: '',
		errorMessage: ''
	}
}

// ==================== 统一编码入口 ====================

export type EncodeBarcodeOptions = {
	format? : BarcodeFormat
	mod43? : boolean
}

export function encodeBarcode(
	rawValue : string,
	options : EncodeBarcodeOptions = {}
) : BarcodeEncodingResult {
	const format : BarcodeFormat = options.format || 'CODE128'
	const value = rawValue != null ? String(rawValue) : ''
	if (value == '') {
		return createErrorResult(format, 'EMPTY', '条形码内容不能为空')
	}

	switch (format) {
		case 'CODE128':
		case 'CODE128A':
		case 'CODE128B':
		case 'CODE128C':
			return encodeCode128(value, format)
		case 'EAN13':
			return encodeEan13(value)
		case 'EAN8':
			return encodeEan8(value)
		case 'UPCA':
			return encodeUpcA(value)
		case 'CODE39':
			return encodeCode39(value, options.mod43 === true)
		case 'ITF14':
			return encodeItf14(value)
		case 'ITF':
			return encodeItf(value)
		case 'CODABAR':
			return encodeCodabar(value)
		default:
			return encodeCode128(value, 'CODE128')
	}
}
