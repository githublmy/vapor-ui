/**
 * ISO/IEC 18004 标准二维码编码引擎（零外部依赖，纯 TypeScript）
 *
 * 特性：
 *   - 完整支持 Version 1 ~ 40（21x21 ~ 177x177）与 L / M / Q / H 四档纠错等级；
 *   - 自动检测 Numeric / Alphanumeric / UTF-8 Byte 最优编码模式，纯数字与大写链接自动压缩版本；
 *   - 内置标准 UTF-8 字节编码，完整支持中文、Emoji 与多语言字符；
 *   - 标准 GF(256) Reed-Solomon 纠错、BCH(15,5) 格式信息、BCH(18,6) 版本信息；
 *   - 自动评估 ISO/IEC 18004 八种掩码与四项惩罚分，选取扫码识别率最高的掩码矩阵。
 */

import type { QrcodeEncodingMode, QrcodeErrorLevel, QrcodeMatrix } from './types'

const ALPHANUMERIC_CHARSET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:'

/** ISO/IEC 18004 Table 12 格式信息纠错级别标识（L=01, M=00, Q=11, H=10） */
const FORMAT_LEVEL_BITS : Record<QrcodeErrorLevel, number> = {
	L: 1,
	M: 0,
	Q: 3,
	H: 2
}

/**
 * ISO/IEC 18004 Table 9：各版本（1..40）在 L/M/Q/H 下的每块纠错码字数
 * 下标 0 为占位符，1..40 对应 Version 1..40
 */
const ECC_CODEWORDS_PER_BLOCK : Record<QrcodeErrorLevel, readonly number[]> = {
	L: [-1, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
	M: [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28],
	Q: [-1, 13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30, 30, 30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
	H: [-1, 17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30]
}

/**
 * ISO/IEC 18004 Table 9：各版本（1..40）在 L/M/Q/H 下的纠错块总数
 * 下标 0 为占位符，1..40 对应 Version 1..40
 */
const NUM_ERROR_CORRECTION_BLOCKS : Record<QrcodeErrorLevel, readonly number[]> = {
	L: [-1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25],
	M: [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49],
	Q: [-1, 1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34, 34, 35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68],
	H: [-1, 1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35, 37, 40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81]
}

// ==================== UTF-8 编码与字符模式判定 ====================

/** 将字符串编码为标准 UTF-8 字节数组（兼容无 TextEncoder 的小程序与旧运行时） */
export function encodeUtf8Bytes(text : string) : number[] {
	const bytes : number[] = []
	for (let i = 0; i < text.length; i++) {
		let code = text.charCodeAt(i)
		if (code >= 0xd800 && code <= 0xdbff && i + 1 < text.length) {
			const low = text.charCodeAt(i + 1)
			if (low >= 0xdc00 && low <= 0xdfff) {
				code = 0x10000 + ((code - 0xd800) << 10) + (low - 0xdc00)
				i += 1
			}
		}
		if (code <= 0x7f) {
			bytes.push(code)
		} else if (code <= 0x7ff) {
			bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f))
		} else if (code <= 0xffff) {
			bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f))
		} else {
			bytes.push(
				0xf0 | (code >> 18),
				0x80 | ((code >> 12) & 0x3f),
				0x80 | ((code >> 6) & 0x3f),
				0x80 | (code & 0x3f)
			)
		}
	}
	return bytes
}

export function detectOptimalMode(text : string) : QrcodeEncodingMode {
	if (text.length == 0) {
		return 'byte'
	}
	let allNumeric = true
	let allAlnum = true
	for (let i = 0; i < text.length; i++) {
		const ch = text.charAt(i)
		if (ch < '0' || ch > '9') {
			allNumeric = false
		}
		if (ALPHANUMERIC_CHARSET.indexOf(ch) < 0) {
			allAlnum = false
			break
		}
	}
	if (allNumeric) return 'numeric'
	if (allAlnum) return 'alphanumeric'
	return 'byte'
}

/** 计算给定版本可用于存放数据+纠错码字的总原始比特数 */
export function getNumRawDataModules(version : number) : number {
	let result = (16 * version + 128) * version + 64
	if (version >= 2) {
		const numAlign = Math.floor(version / 7) + 2
		result -= (25 * numAlign - 10) * numAlign - 55
		if (version >= 7) {
			result -= 36
		}
	}
	return result
}

/** 计算给定版本与纠错等级下可承载的数据字节数 */
export function getNumDataCodewords(version : number, level : QrcodeErrorLevel) : number {
	const totalCodewords = Math.floor(getNumRawDataModules(version) / 8)
	return totalCodewords - ECC_CODEWORDS_PER_BLOCK[level][version] * NUM_ERROR_CORRECTION_BLOCKS[level][version]
}

function getCharCountBits(mode : QrcodeEncodingMode, version : number) : number {
	const tier = version <= 9 ? 0 : (version <= 26 ? 1 : 2)
	if (mode == 'numeric') {
		return tier == 0 ? 10 : (tier == 1 ? 12 : 14)
	}
	if (mode == 'alphanumeric') {
		return tier == 0 ? 9 : (tier == 1 ? 11 : 13)
	}
	return tier == 0 ? 8 : 16
}

function computePayloadBitLength(mode : QrcodeEncodingMode, text : string, utf8Bytes : number[]) : number {
	if (mode == 'numeric') {
		const full = Math.floor(text.length / 3)
		const rem = text.length % 3
		return full * 10 + (rem == 2 ? 7 : (rem == 1 ? 4 : 0))
	}
	if (mode == 'alphanumeric') {
		const full = Math.floor(text.length / 2)
		const rem = text.length % 2
		return full * 11 + (rem == 1 ? 6 : 0)
	}
	return utf8Bytes.length * 8
}

function appendBits(target : number[], val : number, len : number) : void {
	for (let i = len - 1; i >= 0; i--) {
		target.push((val >>> i) & 1)
	}
}

// ==================== GF(256) 与 Reed-Solomon 纠错 ====================

function gfMultiply(x : number, y : number) : number {
	let z = 0
	for (let i = 7; i >= 0; i--) {
		z = (z << 1) ^ ((z >>> 7) * 0x11d)
		z ^= ((y >>> i) & 1) * x
	}
	return z
}

/** 生成次数为 degree 的 Reed-Solomon 生成多项式（省略首项 1，返回低 degree 项） */
function computeRsDivisor(degree : number) : number[] {
	const result : number[] = new Array(degree).fill(0)
	result[degree - 1] = 1
	let root = 1
	for (let i = 0; i < degree; i++) {
		for (let j = 0; j < degree; j++) {
			result[j] = gfMultiply(result[j], root)
			if (j + 1 < degree) {
				result[j] ^= result[j + 1]
			}
		}
		root = gfMultiply(root, 0x02)
	}
	return result
}

/** 计算数据块除以 RS 生成多项式的余数（纠错字节） */
export function computeRsRemainder(data : number[], divisor : number[]) : number[] {
	const degree = divisor.length
	const result : number[] = new Array(degree).fill(0)
	for (let i = 0; i < data.length; i++) {
		const factor = data[i] ^ result[0]
		for (let j = 0; j < degree - 1; j++) {
			result[j] = result[j + 1] ^ gfMultiply(divisor[j], factor)
		}
		result[degree - 1] = gfMultiply(divisor[degree - 1], factor)
	}
	return result
}

function addEccAndInterleave(data : number[], version : number, level : QrcodeErrorLevel) : number[] {
	const numBlocks = NUM_ERROR_CORRECTION_BLOCKS[level][version]
	const blockEccLen = ECC_CODEWORDS_PER_BLOCK[level][version]
	const rawCodewords = Math.floor(getNumRawDataModules(version) / 8)
	const numShortBlocks = numBlocks - (rawCodewords % numBlocks)
	const shortBlockLen = Math.floor(rawCodewords / numBlocks)
	const shortDataLen = shortBlockLen - blockEccLen

	const dataBlocks : number[][] = []
	const eccBlocks : number[][] = []
	const rsDiv = computeRsDivisor(blockEccLen)
	let offset = 0
	for (let i = 0; i < numBlocks; i++) {
		const dataLen = shortDataLen + (i < numShortBlocks ? 0 : 1)
		const dat = data.slice(offset, offset + dataLen)
		offset += dataLen
		dataBlocks.push(dat)
		eccBlocks.push(computeRsRemainder(dat, rsDiv))
	}

	const result : number[] = []
	const maxDataLen = shortDataLen + (numShortBlocks < numBlocks ? 1 : 0)
	for (let i = 0; i < maxDataLen; i++) {
		for (let j = 0; j < numBlocks; j++) {
			if (i < dataBlocks[j].length) {
				result.push(dataBlocks[j][i])
			}
		}
	}
	for (let i = 0; i < blockEccLen; i++) {
		for (let j = 0; j < numBlocks; j++) {
			result.push(eccBlocks[j][i])
		}
	}
	return result
}

// ==================== 定位图案、对齐图案、格式与版本信息 ====================

/** ISO/IEC 18004 Annex E 对齐图案中心坐标 */
export function getAlignmentPatternPositions(version : number) : number[] {
	if (version <= 1) {
		return []
	}
	const size = version * 4 + 17
	const numAlign = Math.floor(version / 7) + 2
	const step = version == 32 ? 26 : Math.ceil((size - 13) / (numAlign * 2 - 2)) * 2
	const result : number[] = [6]
	for (let pos = size - 7; result.length < numAlign; pos -= step) {
		result.splice(1, 0, pos)
	}
	return result
}

/** 计算 15 位格式信息（含 BCH(15,5) 与 0x5412 掩码） */
export function computeFormatBits(level : QrcodeErrorLevel, mask : number) : number {
	const data = (FORMAT_LEVEL_BITS[level] << 3) | (mask & 7)
	let rem = data
	for (let i = 0; i < 10; i++) {
		rem = (rem << 1) ^ ((rem >>> 9) * 0x537)
	}
	return ((data << 10) | rem) ^ 0x5412
}

/** 计算 18 位版本信息（version >= 7，含 BCH(18,6)） */
export function computeVersionBits(version : number) : number {
	let rem = version
	for (let i = 0; i < 12; i++) {
		rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25)
	}
	return (version << 12) | rem
}

function createMatrix(size : number, initial : boolean) : boolean[][] {
	const mat : boolean[][] = []
	for (let r = 0; r < size; r++) {
		mat.push(new Array(size).fill(initial))
	}
	return mat
}

function setFunctionModule(
	modules : boolean[][],
	isFunction : boolean[][],
	r : number,
	c : number,
	isDark : boolean
) : void {
	modules[r][c] = isDark
	isFunction[r][c] = true
}

function drawFinderPattern(
	modules : boolean[][],
	isFunction : boolean[][],
	isFinder : boolean[][],
	size : number,
	centerRow : number,
	centerCol : number
) : void {
	for (let dy = -4; dy <= 4; dy++) {
		for (let dx = -4; dx <= 4; dx++) {
			const r = centerRow + dy
			const c = centerCol + dx
			if (r < 0 || r >= size || c < 0 || c >= size) continue
			const dist = Math.max(Math.abs(dx), Math.abs(dy))
			const dark = dist != 2 && dist != 4
			setFunctionModule(modules, isFunction, r, c, dark)
			if (dist <= 3) {
				isFinder[r][c] = true
			}
		}
	}
}

function drawAlignmentPattern(
	modules : boolean[][],
	isFunction : boolean[][],
	centerRow : number,
	centerCol : number
) : void {
	for (let dy = -2; dy <= 2; dy++) {
		for (let dx = -2; dx <= 2; dx++) {
			const dist = Math.max(Math.abs(dx), Math.abs(dy))
			setFunctionModule(modules, isFunction, centerRow + dy, centerCol + dx, dist != 1)
		}
	}
}

function drawFormatBits(
	modules : boolean[][],
	isFunction : boolean[][],
	size : number,
	level : QrcodeErrorLevel,
	mask : number
) : void {
	const bits = computeFormatBits(level, mask)

	// 副本 1：左上定位符下方与右侧（从 MSB bit 14 到 LSB bit 0）
	// 水平段 (8, 0..5), (8, 7), (8, 8) → bit 14..7
	for (let i = 0; i <= 5; i++) {
		setFunctionModule(modules, isFunction, 8, i, ((bits >>> (14 - i)) & 1) != 0)
	}
	setFunctionModule(modules, isFunction, 8, 7, ((bits >>> 8) & 1) != 0)
	setFunctionModule(modules, isFunction, 8, 8, ((bits >>> 7) & 1) != 0)
	// 垂直段 (7, 8), (5..0, 8) → bit 6..0
	setFunctionModule(modules, isFunction, 7, 8, ((bits >>> 6) & 1) != 0)
	for (let i = 0; i <= 5; i++) {
		setFunctionModule(modules, isFunction, 5 - i, 8, ((bits >>> (5 - i)) & 1) != 0)
	}

	// 副本 2：左下定位符右侧与右上定位符下方
	// 垂直段 (size - 1 .. size - 7, 8) → bit 14..8
	for (let i = 0; i < 7; i++) {
		setFunctionModule(modules, isFunction, size - 1 - i, 8, ((bits >>> (14 - i)) & 1) != 0)
	}
	// 水平段 (8, size - 8 .. size - 1) → bit 7..0
	for (let i = 0; i < 8; i++) {
		setFunctionModule(modules, isFunction, 8, size - 8 + i, ((bits >>> (7 - i)) & 1) != 0)
	}
	// 固定暗模块 (4*V + 9, 8) = (size - 8, 8)
	setFunctionModule(modules, isFunction, size - 8, 8, true)
}

function drawVersionBits(
	modules : boolean[][],
	isFunction : boolean[][],
	size : number,
	version : number
) : void {
	if (version < 7) return
	const bits = computeVersionBits(version)
	for (let i = 0; i < 18; i++) {
		const bit = ((bits >>> i) & 1) != 0
		const a = size - 11 + (i % 3)
		const b = Math.floor(i / 3)
		setFunctionModule(modules, isFunction, b, a, bit)
		setFunctionModule(modules, isFunction, a, b, bit)
	}
}

function drawCodewords(
	modules : boolean[][],
	isFunction : boolean[][],
	size : number,
	codewords : number[]
) : void {
	let bitIndex = 0
	const totalBits = codewords.length * 8
	for (let right = size - 1; right >= 1; right -= 2) {
		if (right == 6) {
			right = 5
		}
		const upward = ((right + 1) & 2) == 0
		for (let vert = 0; vert < size; vert++) {
			const r = upward ? size - 1 - vert : vert
			for (let j = 0; j < 2; j++) {
				const c = right - j
				if (!isFunction[r][c]) {
					let dark = false
					if (bitIndex < totalBits) {
						dark = ((codewords[bitIndex >>> 3] >>> (7 - (bitIndex & 7))) & 1) != 0
						bitIndex += 1
					}
					modules[r][c] = dark
				}
			}
		}
	}
}

// ==================== 8 掩码与 ISO/IEC 18004 惩罚分评估 ====================

function shouldInvertMask(mask : number, r : number, c : number) : boolean {
	switch (mask) {
		case 0: return (r + c) % 2 == 0
		case 1: return r % 2 == 0
		case 2: return c % 3 == 0
		case 3: return (r + c) % 3 == 0
		case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 == 0
		case 5: return ((r * c) % 2) + ((r * c) % 3) == 0
		case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 == 0
		case 7: return (((r + c) % 2) + ((r * c) % 3)) % 2 == 0
		default: return false
	}
}

function applyMask(modules : boolean[][], isFunction : boolean[][], size : number, mask : number) : void {
	for (let r = 0; r < size; r++) {
		for (let c = 0; c < size; c++) {
			if (!isFunction[r][c] && shouldInvertMask(mask, r, c)) {
				modules[r][c] = !modules[r][c]
			}
		}
	}
}

function finderPenaltyCountPatterns(runHistory : number[]) : number {
	const n = runHistory[1]
	if (n <= 0) return 0
	const core =
		runHistory[2] == n &&
		runHistory[3] == n * 3 &&
		runHistory[4] == n &&
		runHistory[5] == n
	if (!core) return 0
	return (runHistory[0] >= n * 4 && runHistory[6] >= n ? 1 : 0) +
		(runHistory[6] >= n * 4 && runHistory[0] >= n ? 1 : 0)
}

function finderPenaltyAddHistory(currentRunLength : number, runHistory : number[]) : void {
	for (let i = runHistory.length - 1; i >= 1; i--) {
		runHistory[i] = runHistory[i - 1]
	}
	runHistory[0] = currentRunLength
}

function finderPenaltyTerminateAndCount(
	currentRunColor : boolean,
	currentRunLength : number,
	runHistory : number[],
	size : number
) : number {
	let len = currentRunLength
	if (currentRunColor) {
		finderPenaltyAddHistory(len, runHistory)
		len = 0
	}
	len += size
	finderPenaltyAddHistory(len, runHistory)
	return finderPenaltyCountPatterns(runHistory)
}

function computePenaltyScore(modules : boolean[][], size : number) : number {
	let result = 0

	// 规则 1 & 规则 3（按行）
	for (let r = 0; r < size; r++) {
		let runColor = false
		let runX = 0
		const runHistory = [0, 0, 0, 0, 0, 0, 0]
		for (let c = 0; c < size; c++) {
			if (modules[r][c] == runColor) {
				runX += 1
				if (runX == 5) {
					result += 3
				} else if (runX > 5) {
					result += 1
				}
			} else {
				finderPenaltyAddHistory(runX, runHistory)
				if (!runColor) {
					result += finderPenaltyCountPatterns(runHistory) * 40
				}
				runColor = modules[r][c]
				runX = 1
			}
		}
		result += finderPenaltyTerminateAndCount(runColor, runX, runHistory, size) * 40
	}

	// 规则 1 & 规则 3（按列）
	for (let c = 0; c < size; c++) {
		let runColor = false
		let runY = 0
		const runHistory = [0, 0, 0, 0, 0, 0, 0]
		for (let r = 0; r < size; r++) {
			if (modules[r][c] == runColor) {
				runY += 1
				if (runY == 5) {
					result += 3
				} else if (runY > 5) {
					result += 1
				}
			} else {
				finderPenaltyAddHistory(runY, runHistory)
				if (!runColor) {
					result += finderPenaltyCountPatterns(runHistory) * 40
				}
				runColor = modules[r][c]
				runY = 1
			}
		}
		result += finderPenaltyTerminateAndCount(runColor, runY, runHistory, size) * 40
	}

	// 规则 2：2x2 同色块
	for (let r = 0; r < size - 1; r++) {
		for (let c = 0; c < size - 1; c++) {
			const color = modules[r][c]
			if (color == modules[r][c + 1] && color == modules[r + 1][c] && color == modules[r + 1][c + 1]) {
				result += 3
			}
		}
	}

	// 规则 4：深色模块比例偏离 50%
	let dark = 0
	for (let r = 0; r < size; r++) {
		for (let c = 0; c < size; c++) {
			if (modules[r][c]) dark += 1
		}
	}
	const total = size * size
	const k = Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1
	if (k > 0) {
		result += k * 10
	}

	return result
}

// ==================== 主编码入口 ====================

/**
 * 将文本编码为标准 ISO/IEC 18004 二维码矩阵
 * 若内容超出该纠错等级下 Version 40 容量上限，返回 null。
 */
export function encodeQrcode(
	text : string,
	errorLevel : QrcodeErrorLevel = 'M'
) : QrcodeMatrix | null {
	const mode = detectOptimalMode(text)
	const utf8Bytes = mode == 'byte' ? encodeUtf8Bytes(text) : []
	const payloadBits = computePayloadBitLength(mode, text, utf8Bytes)

	// 1. 选择能够容纳数据的最小 QR 版本（1 ~ 40）
	let version = -1
	for (let v = 1; v <= 40; v++) {
		const dataCapacityBits = getNumDataCodewords(v, errorLevel) * 8
		const headerBits = 4 + getCharCountBits(mode, v)
		if (headerBits + payloadBits <= dataCapacityBits) {
			version = v
			break
		}
	}
	if (version < 1) {
		return null
	}

	// 2. 拼装模式指示符、字符计数与有效载荷比特流
	const bits : number[] = []
	const countBits = getCharCountBits(mode, version)
	if (mode == 'numeric') {
		appendBits(bits, 0x1, 4)
		appendBits(bits, text.length, countBits)
		for (let i = 0; i < text.length; i += 3) {
			const chunk = text.slice(i, i + 3)
			const chunkBits = chunk.length == 3 ? 10 : (chunk.length == 2 ? 7 : 4)
			appendBits(bits, parseInt(chunk, 10), chunkBits)
		}
	} else if (mode == 'alphanumeric') {
		appendBits(bits, 0x2, 4)
		appendBits(bits, text.length, countBits)
		for (let i = 0; i < text.length; i += 2) {
			const c1 = ALPHANUMERIC_CHARSET.indexOf(text.charAt(i))
			if (i + 1 < text.length) {
				const c2 = ALPHANUMERIC_CHARSET.indexOf(text.charAt(i + 1))
				appendBits(bits, c1 * 45 + c2, 11)
			} else {
				appendBits(bits, c1, 6)
			}
		}
	} else {
		appendBits(bits, 0x4, 4)
		appendBits(bits, utf8Bytes.length, countBits)
		for (let i = 0; i < utf8Bytes.length; i++) {
			appendBits(bits, utf8Bytes[i], 8)
		}
	}

	// 3. 终止符、字节对齐与交替填充字节（0xEC / 0x11）
	const dataCapacityBits = getNumDataCodewords(version, errorLevel) * 8
	const terminatorLen = Math.min(4, dataCapacityBits - bits.length)
	appendBits(bits, 0, terminatorLen)
	const padZeroLen = (8 - (bits.length % 8)) % 8
	appendBits(bits, 0, padZeroLen)

	for (let padByte = 0xec; bits.length < dataCapacityBits; padByte ^= 0xec ^ 0x11) {
		appendBits(bits, padByte, 8)
	}

	const dataCodewords : number[] = new Array(bits.length / 8).fill(0)
	for (let i = 0; i < bits.length; i++) {
		dataCodewords[i >>> 3] |= bits[i] << (7 - (i & 7))
	}

	// 4. Reed-Solomon 分块纠错与交错
	const allCodewords = addEccAndInterleave(dataCodewords, version, errorLevel)

	// 5. 构建功能图案矩阵
	const size = version * 4 + 17
	const modules = createMatrix(size, false)
	const isFunction = createMatrix(size, false)
	const isFinder = createMatrix(size, false)

	// 定时线（第 6 行与第 6 列）
	for (let i = 0; i < size; i++) {
		setFunctionModule(modules, isFunction, 6, i, i % 2 == 0)
		setFunctionModule(modules, isFunction, i, 6, i % 2 == 0)
	}

	// 三个 7x7 定位码眼与 1 格分隔符
	drawFinderPattern(modules, isFunction, isFinder, size, 3, 3)
	drawFinderPattern(modules, isFunction, isFinder, size, 3, size - 4)
	drawFinderPattern(modules, isFunction, isFinder, size, size - 4, 3)

	// 对齐校正图案（Version >= 2）
	const alignPos = getAlignmentPatternPositions(version)
	for (let i = 0; i < alignPos.length; i++) {
		for (let j = 0; j < alignPos.length; j++) {
			const isTopLeft = i == 0 && j == 0
			const isTopRight = i == 0 && j == alignPos.length - 1
			const isBottomLeft = i == alignPos.length - 1 && j == 0
			if (!isTopLeft && !isTopRight && !isBottomLeft) {
				drawAlignmentPattern(modules, isFunction, alignPos[i], alignPos[j])
			}
		}
	}

	// 预占位格式信息与版本信息，避免数据位写入其中
	drawFormatBits(modules, isFunction, size, errorLevel, 0)
	drawVersionBits(modules, isFunction, size, version)

	// 6. 蛇形写入交错码字
	drawCodewords(modules, isFunction, size, allCodewords)

	// 7. 评估 8 种掩码，选取总罚分最低的最优掩码
	let bestMask = 0
	let minPenalty = Number.MAX_SAFE_INTEGER
	for (let mask = 0; mask < 8; mask++) {
		applyMask(modules, isFunction, size, mask)
		drawFormatBits(modules, isFunction, size, errorLevel, mask)
		const penalty = computePenaltyScore(modules, size)
		if (penalty < minPenalty) {
			minPenalty = penalty
			bestMask = mask
		}
		applyMask(modules, isFunction, size, mask)
	}

	// 应用最优掩码并写入最终格式信息
	applyMask(modules, isFunction, size, bestMask)
	drawFormatBits(modules, isFunction, size, errorLevel, bestMask)

	return {
		version,
		size,
		errorLevel,
		mask: bestMask,
		mode,
		modules,
		isFinder,
		isFunction
	}
}
