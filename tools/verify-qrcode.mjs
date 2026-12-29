#!/usr/bin/env node
/**
 * vp-qrcode 二维码编码引擎（含独立 ISO/IEC 18004 解码与 RS 症候群验证）、布局绘制与样式规范回归测试
 *
 *   node tools/verify-qrcode.mjs
 */

import { createRequire } from 'node:module'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-qrcode] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-qrcode-test-'))
process.on('exit', () => {
	try {
		rmSync(outDir, { recursive: true, force: true })
	} catch {}
})

function loadModule(relPath) {
	const name = relPath.replace(/[^a-zA-Z0-9]+/g, '_') + '.cjs'
	const outFile = join(outDir, name)
	esbuild.buildSync({
		entryPoints: [join(root, relPath)],
		bundle: true,
		platform: 'node',
		format: 'cjs',
		target: 'node18',
		logLevel: 'warning',
		outfile: outFile
	})
	return require(outFile)
}

const encoder = loadModule('uni_modules/vapor-ui/components/vp-qrcode/qr-encoder.ts')
const logic = loadModule('uni_modules/vapor-ui/components/vp-qrcode/qrcode-logic.ts')

let passed = 0
let failed = 0
const failures = []

function assert(cond, msg) {
	if (!cond) throw new Error(msg || 'assertion failed')
}
function assertEq(actual, expected, msg) {
	if (actual !== expected) {
		throw new Error((msg || 'assertEq') + '：期望 ' + JSON.stringify(expected) + '，实际 ' + JSON.stringify(actual))
	}
}
async function test(name, fn) {
	try {
		await fn()
		passed++
		console.log('  ✓ ' + name)
	} catch (error) {
		failed++
		failures.push({ name, message: error?.message || String(error) })
		console.log('  ✗ ' + name + '\n      ' + (error?.message || String(error)))
	}
}

// ==================== 独立 ISO/IEC 18004 矩阵反向解码与 RS 校验器 ====================

function gfMul(a, b) {
	let r = 0
	for (let i = 7; i >= 0; i--) {
		r = (r << 1) ^ ((r >>> 7) * 0x11d)
		r ^= ((b >>> i) & 1) * a
	}
	return r
}

function gfPow2(exp) {
	let v = 1
	for (let i = 0; i < exp; i++) {
		v = gfMul(v, 2)
	}
	return v
}

/** 验证单个 RS 码字块（data + ecc）在 alpha^0 .. alpha^(eccLen-1) 处的症候群必须全为 0 */
function verifyRsSyndrome(codewordBlock, eccLen) {
	for (let i = 0; i < eccLen; i++) {
		const root = gfPow2(i)
		let sum = 0
		for (let j = 0; j < codewordBlock.length; j++) {
			sum = gfMul(sum, root) ^ codewordBlock[j]
		}
		if (sum !== 0) {
			throw new Error(`RS 症候群校验失败（根 alpha^${i} 余数 = ${sum}）`)
		}
	}
}

function maskCondition(mask, r, c) {
	switch (mask) {
		case 0: return (r + c) % 2 === 0
		case 1: return r % 2 === 0
		case 2: return c % 3 === 0
		case 3: return (r + c) % 3 === 0
		case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0
		case 5: return ((r * c) % 2) + ((r * c) % 3) === 0
		case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0
		case 7: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0
		default: return false
	}
}

const ALNUM = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:'
const ECC_PER_BLOCK = {
	L: [-1, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
	M: [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28],
	Q: [-1, 13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30, 30, 30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
	H: [-1, 17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30]
}
const NUM_BLOCKS = {
	L: [-1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25],
	M: [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49],
	Q: [-1, 1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34, 34, 35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68],
	H: [-1, 1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35, 37, 40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81]
}
const LEVEL_FROM_BITS = { 1: 'L', 0: 'M', 3: 'Q', 2: 'H' }

/** 从编码出的 QR 矩阵独立读出格式信息、版本信息、解掩码、反交错、验证 RS 症候群并解码回原字符串 */
function decodeAndVerifyMatrix(qr) {
	const { modules, isFunction, size, version } = qr
	assertEq(size, version * 4 + 17, '矩阵边长应等于 4*V + 17')

	// 1. 读两份 Format Information（15 bits），校验一致
	let fmt1 = 0
	for (let i = 0; i <= 5; i++) fmt1 = (fmt1 << 1) | (modules[8][i] ? 1 : 0)
	fmt1 = (fmt1 << 1) | (modules[8][7] ? 1 : 0)
	fmt1 = (fmt1 << 1) | (modules[8][8] ? 1 : 0)
	fmt1 = (fmt1 << 1) | (modules[7][8] ? 1 : 0)
	for (let i = 5; i >= 0; i--) fmt1 = (fmt1 << 1) | (modules[i][8] ? 1 : 0)

	let fmt2 = 0
	for (let i = 0; i < 7; i++) fmt2 = (fmt2 << 1) | (modules[size - 1 - i][8] ? 1 : 0)
	for (let i = 0; i < 8; i++) fmt2 = (fmt2 << 1) | (modules[8][size - 8 + i] ? 1 : 0)
	assertEq(fmt1, fmt2, '两份 Format Information 副本必须完全一致')
	assertEq(modules[size - 8][8], true, '固定暗模块必须为 true')

	const unmaskedFmt = fmt1 ^ 0x5412
	const levelBits = (unmaskedFmt >>> 13) & 3
	const mask = (unmaskedFmt >>> 10) & 7
	const level = LEVEL_FROM_BITS[levelBits]
	assertEq(level, qr.errorLevel, '解码纠错等级应匹配')
	assertEq(mask, qr.mask, '解码掩码编号应匹配')
	assertEq(fmt1, encoder.computeFormatBits(level, mask), 'Format BCH 应匹配')

	// 2. Version >= 7 时校验两份 Version Information 副本一致
	if (version >= 7) {
		let v1 = 0
		let v2 = 0
		for (let i = 17; i >= 0; i--) {
			const a = size - 11 + (i % 3)
			const b = Math.floor(i / 3)
			v1 = (v1 << 1) | (modules[b][a] ? 1 : 0)
			v2 = (v2 << 1) | (modules[a][b] ? 1 : 0)
		}
		assertEq(v1, v2, '两份 Version Information 副本必须一致')
		assertEq(v1 >>> 12, version, '版本信息高 6 位应等于版本号')
	}

	// 3. 反向蛇形读取并解掩码
	const rawBits = []
	for (let right = size - 1; right >= 1; right -= 2) {
		if (right === 6) right = 5
		const upward = ((right + 1) & 2) === 0
		for (let vert = 0; vert < size; vert++) {
			const r = upward ? size - 1 - vert : vert
			for (let j = 0; j < 2; j++) {
				const c = right - j
				if (!isFunction[r][c]) {
					let bit = modules[r][c]
					if (maskCondition(mask, r, c)) bit = !bit
					rawBits.push(bit ? 1 : 0)
				}
			}
		}
	}

	const rawCodewordsCount = Math.floor(encoder.getNumRawDataModules(version) / 8)
	assert(rawBits.length >= rawCodewordsCount * 8, '提取比特数不足')
	const codewords = []
	for (let i = 0; i < rawCodewordsCount; i++) {
		let b = 0
		for (let k = 0; k < 8; k++) {
			b = (b << 1) | rawBits[i * 8 + k]
		}
		codewords.push(b)
	}

	// 4. 反交错还原数据块与纠错块，并对每个块进行 GF(256) RS 症候群校验
	const numBlocks = NUM_BLOCKS[level][version]
	const eccLen = ECC_PER_BLOCK[level][version]
	const numShortBlocks = numBlocks - (rawCodewordsCount % numBlocks)
	const shortBlockLen = Math.floor(rawCodewordsCount / numBlocks)
	const shortDataLen = shortBlockLen - eccLen
	const maxDataLen = shortDataLen + (numShortBlocks < numBlocks ? 1 : 0)

	const dataBlocks = Array.from({ length: numBlocks }, () => [])
	const eccBlocks = Array.from({ length: numBlocks }, () => [])
	let idx = 0
	for (let i = 0; i < maxDataLen; i++) {
		for (let j = 0; j < numBlocks; j++) {
			if (i === shortDataLen && j < numShortBlocks) continue
			dataBlocks[j].push(codewords[idx++])
		}
	}
	for (let i = 0; i < eccLen; i++) {
		for (let j = 0; j < numBlocks; j++) {
			eccBlocks[j].push(codewords[idx++])
		}
	}
	assertEq(idx, rawCodewordsCount, '反交错消费码字总数应精确等于总码字数')

	for (let j = 0; j < numBlocks; j++) {
		verifyRsSyndrome(dataBlocks[j].concat(eccBlocks[j]), eccLen)
	}

	// 5. 拼接数据流并解析模式与载荷
	const dataBytes = dataBlocks.flat()
	const bitStream = []
	for (const byte of dataBytes) {
		for (let k = 7; k >= 0; k--) bitStream.push((byte >>> k) & 1)
	}
	let cursor = 0
	const readBits = (n) => {
		let v = 0
		for (let i = 0; i < n; i++) v = (v << 1) | bitStream[cursor++]
		return v
	}

	const modeInd = readBits(4)
	const tier = version <= 9 ? 0 : (version <= 26 ? 1 : 2)
	if (modeInd === 1) {
		const count = readBits(tier === 0 ? 10 : (tier === 1 ? 12 : 14))
		let out = ''
		let rem = count
		while (rem >= 3) {
			out += String(readBits(10)).padStart(3, '0')
			rem -= 3
		}
		if (rem === 2) out += String(readBits(7)).padStart(2, '0')
		else if (rem === 1) out += String(readBits(4))
		return out
	}
	if (modeInd === 2) {
		const count = readBits(tier === 0 ? 9 : (tier === 1 ? 11 : 13))
		let out = ''
		let rem = count
		while (rem >= 2) {
			const pair = readBits(11)
			out += ALNUM[Math.floor(pair / 45)] + ALNUM[pair % 45]
			rem -= 2
		}
		if (rem === 1) out += ALNUM[readBits(6)]
		return out
	}
	if (modeInd === 4) {
		const count = readBits(tier === 0 ? 8 : 16)
		const bytes = new Uint8Array(count)
		for (let i = 0; i < count; i++) bytes[i] = readBits(8)
		return new TextDecoder('utf-8').decode(bytes)
	}
	throw new Error('未知编码模式指示符: ' + modeInd)
}

console.log('\nvp-qrcode 二维码回归测试\n')

await test('ISO/IEC 18004 Table 9 容量与 BCH 标准向量精确校验', () => {
	assertEq(encoder.getNumDataCodewords(1, 'L'), 19)
	assertEq(encoder.getNumDataCodewords(1, 'M'), 16)
	assertEq(encoder.getNumDataCodewords(1, 'Q'), 13)
	assertEq(encoder.getNumDataCodewords(1, 'H'), 9)
	assertEq(encoder.getNumDataCodewords(5, 'Q'), 62)
	assertEq(encoder.getNumDataCodewords(7, 'H'), 66)
	assertEq(encoder.getNumDataCodewords(40, 'L'), 2956)
	assertEq(encoder.getNumDataCodewords(40, 'H'), 1276)

	// 标准 Format Info 与 Version Info 已知向量
	assertEq(encoder.computeFormatBits('L', 0), 0x77c4)
	assertEq(encoder.computeFormatBits('M', 0), 0x5412)
	assertEq(encoder.computeVersionBits(7), 0x07c94)
	assertEq(encoder.computeVersionBits(40), 0x28c69)

	// 对齐图案坐标（含 Version 32 特例）
	assertEq(JSON.stringify(encoder.getAlignmentPatternPositions(1)), '[]')
	assertEq(JSON.stringify(encoder.getAlignmentPatternPositions(2)), '[6,18]')
	assertEq(JSON.stringify(encoder.getAlignmentPatternPositions(7)), '[6,22,38]')
	assertEq(JSON.stringify(encoder.getAlignmentPatternPositions(32)), '[6,34,60,86,112,138]')
})

await test('三种编码模式与 UTF-8 中文/Emoji 矩阵独立反向解码 + RS 症候群全零验证', () => {
	const cases = [
		{ text: '13800138000', level: 'M', expectMode: 'numeric' },
		{ text: '0001234567890123456789', level: 'Q', expectMode: 'numeric' },
		{ text: 'HTTPS://VAPOR-UI.DEV/QR:123', level: 'M', expectMode: 'alphanumeric' },
		{ text: 'https://github.com/githublmy/vapor-ui', level: 'L', expectMode: 'byte' },
		{ text: 'https://github.com/githublmy/vapor-ui', level: 'M', expectMode: 'byte' },
		{ text: 'https://github.com/githublmy/vapor-ui', level: 'Q', expectMode: 'byte' },
		{ text: 'https://github.com/githublmy/vapor-ui', level: 'H', expectMode: 'byte' },
		{ text: 'vapor-ui 蒸汽模式二维码组件 🚀✨', level: 'H', expectMode: 'byte' }
	]
	for (const tc of cases) {
		const qr = encoder.encodeQrcode(tc.text, tc.level)
		assert(qr != null, '编码不应失败: ' + tc.text)
		assertEq(qr.mode, tc.expectMode, '编码模式不符: ' + tc.text)
		const decoded = decodeAndVerifyMatrix(qr)
		assertEq(decoded, tc.text, '反向解码内容必须与原文完全一致')
	}
})

await test('多块交错与高版本（Version >= 7 含版本信息、Version 15 长文本、超限返回 null）', () => {
	// 强制触发 Version >= 7 多块 RS 交错（含短块与长块混合）
	const v7Text = 'https://vapor-ui.example.com/order/detail?id=2026122900018888&token=abcdef0123456789abcdef0123456789&sign=xyz'
	const qrV7 = encoder.encodeQrcode(v7Text, 'H')
	assert(qrV7 != null && qrV7.version >= 7, '长文本 H 纠错应达到 Version >= 7')
	assertEq(decodeAndVerifyMatrix(qrV7), v7Text, 'Version >= 7 多块交错矩阵解码应 100% 匹配')

	const longText = 'vapor-ui-qrcode-'.repeat(40) // 640 bytes -> Version >= 15
	const qrLong = encoder.encodeQrcode(longText, 'Q')
	assert(qrLong != null && qrLong.version >= 15, '640 字节 Q 级应达到高版本')
	assertEq(decodeAndVerifyMatrix(qrLong), longText, '高版本多块交错解码应 100% 匹配')

	// 超出 Version 40-H 容量（1276 字节）返回 null
	const overflow = encoder.encodeQrcode('A'.repeat(2000), 'H')
	assertEq(overflow, null, '超出 H 级容量上限应返回 null')
})

await test('参数归一化、Logo 安全遮挡上限与 Canvas 模拟绘制', () => {
	assertEq(logic.resolveQrcodeErrorLevel('h'), 'H')
	assertEq(logic.resolveQrcodeErrorLevel('bad'), 'M')
	assertEq(logic.resolveQrcodeDotStyle('dots'), 'dots')
	assertEq(logic.resolveQrcodeDotStyle('star'), 'square')
	assertEq(logic.resolveQrcodeEyeStyle('circle'), 'circle')
	assertEq(logic.resolveQrcodeStatus('expired'), 'expired')
	assertEq(logic.normalizeQrcodeMargin(20), 10)
	assertEq(logic.normalizeQrcodeMargin(-2), 0)
	assertEq(logic.resolveQrcodeSizePx(20), logic.MIN_QRCODE_SIZE)
	assertEq(logic.resolveQrcodeSizePx('360rpx', 375), 180)
	assertEq(logic.resolveQrcodeSizePx(240, 375, 180), 240, '明确 px 入参应优先于滞后 layoutSize')
	assertEq(logic.resolveQrcodeSizePx('var(--qr-size)', 375, 220), 220, '无法直接解析为 px 时应回退 layoutSize')
	assertEq(logic.resolveQrcodeColors(['#111', '#222', '', '#333']).length, 3)

	// 传入超大 iconSize 时，Logo 盒尺寸受 30% 上限保护防止遮毁扫码
	const logo = logic.resolveQrcodeLogoLayout(200, 150, 8, 12)
	assert(logo.boxSize <= 60, 'Logo 底衬尺寸不应超过二维码边长 30%')
	assert(logo.imgSize <= 52, 'Logo 图片尺寸不应超过安全上限')

	// 模拟 Canvas 2D 上下文验证三种码点、三种码眼与渐变路径均不抛错
	const ops = []
	const fakeCtx = {
		fillStyle: '',
		clearRect: () => ops.push('clear'),
		fillRect: () => ops.push('fillRect'),
		beginPath: () => ops.push('beginPath'),
		closePath: () => {},
		moveTo: () => {},
		lineTo: () => {},
		arcTo: () => {},
		arc: () => ops.push('arc'),
		rect: () => {},
		fill: () => ops.push('fill'),
		save: () => {},
		restore: () => {},
		clip: () => {},
		drawImage: () => ops.push('drawImage'),
		createLinearGradient: () => ({ addColorStop: () => {} })
	}
	const qr = encoder.encodeQrcode('https://github.com/githublmy/vapor-ui', 'H')
	for (const dotStyle of ['square', 'rounded', 'dots']) {
		for (const eyeStyle of ['square', 'rounded', 'circle']) {
			ops.length = 0
			logic.renderQrcodeToCanvas(fakeCtx, {
				matrix: qr,
				canvasSize: 180,
				margin: 2,
				colors: ['#1d4ed8', '#0284c7'],
				backgroundColor: '#ffffff',
				dotStyle,
				eyeStyle,
				eyeColor: '#1e3a8a',
				hasLogo: true,
				logoLayout: logo,
				logoBgColor: '#ffffff'
			})
			assert(ops.length > 10, `组合 ${dotStyle}/${eyeStyle} 应执行绘制指令`)
		}
	}
})

await test('蒸汽模式架构与样式规范守卫', () => {
	const uvue = readFileSync(join(root, 'uni_modules/vapor-ui/components/vp-qrcode/vp-qrcode.uvue'), 'utf8')
	const scss = readFileSync(join(root, 'uni_modules/vapor-ui/components/vp-qrcode/index.scss'), 'utf8')

	assert(uvue.includes("name: 'VpQrcode'"), '组件名应为 VpQrcode')
	assert(uvue.includes("externalClasses: ['custom-class']"), '应声明 externalClasses')
	assert(uvue.includes('#ifdef MP-WEIXIN') && uvue.includes('#ifdef MP-ALIPAY'), '应包含小程序端 Canvas 条件编译')
	assert(!uvue.includes('roundRect('), '严禁调用 App 端不支持的 ctx.roundRect')
	assert(!scss.includes(' > ') && !scss.includes('::before') && !scss.includes('::after'), '严禁使用关系选择器或伪元素')
	assert(!/(?:min|max)-(?:width|height)\s*:\s*[^;]*%/.test(scss), '严禁对 min/max 宽高使用百分比')
	assert(scss.includes('@media (prefers-color-scheme: dark)'), '应包含深色模式适配')
})

console.log(`\n总计：${passed} 通过，${failed} 失败`)
if (failed > 0) {
	for (const f of failures) console.error('  ✗ ' + f.name + ': ' + f.message)
	process.exit(1)
}
