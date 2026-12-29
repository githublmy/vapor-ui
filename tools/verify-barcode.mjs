#!/usr/bin/env node
/**
 * vp-barcode 多码制条形码编码引擎（含独立 CODE128 解码与全码制校验）、几何布局与样式规范回归测试
 *
 *   node tools/verify-barcode.mjs
 */

import { createRequire } from 'node:module'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-barcode] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-barcode-test-'))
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

const encoder = loadModule('uni_modules/vapor-ui/components/vp-barcode/barcode-encoder.ts')
const logic = loadModule('uni_modules/vapor-ui/components/vp-barcode/barcode-logic.ts')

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

/** 独立 CODE128 反向解码器：从 0/1 比特串还原符号序列、验算 Mod 103 校验和并解回原文本 */
function decodeCode128Binary(binary) {
	const patternToCode = new Map()
	encoder.CODE128_PATTERNS.forEach((pat, code) => {
		let bits = ''
		for (let i = 0; i < pat.length; i++) {
			bits += (i % 2 === 0 ? '1' : '0').repeat(parseInt(pat[i], 10))
		}
		patternToCode.set(bits, code)
	})

	assert(binary.length >= 35 && (binary.length - 13) % 11 === 0, 'CODE128 总模块数必须满足 11*N + 13')
	const codes = []
	for (let i = 0; i < binary.length - 13; i += 11) {
		const chunk = binary.slice(i, i + 11)
		assert(patternToCode.has(chunk), '非法 CODE128 11 模块码字: ' + chunk)
		codes.push(patternToCode.get(chunk))
	}
	const stopChunk = binary.slice(binary.length - 13)
	assertEq(patternToCode.get(stopChunk), 106, '末尾 13 模块必须为 STOP 符号')

	const checkCode = codes.pop()
	let sum = codes[0]
	for (let i = 1; i < codes.length; i++) sum = (sum + codes[i] * i) % 103
	assertEq(checkCode, sum, 'CODE128 Mod 103 校验位不匹配')

	let mode = codes[0] === 103 ? 'A' : (codes[0] === 104 ? 'B' : (codes[0] === 105 ? 'C' : ''))
	assert(mode !== '', '起始符必须为 START A/B/C')

	let out = ''
	for (let i = 1; i < codes.length; i++) {
		const c = codes[i]
		if (mode === 'C') {
			if (c === 100) { mode = 'B'; continue }
			if (c === 101) { mode = 'A'; continue }
			out += String(c).padStart(2, '0')
		} else {
			if (c === 99) { mode = 'C'; continue }
			if (c === 100) { mode = 'B'; continue }
			if (c === 101) { mode = 'A'; continue }
			if (mode === 'B') {
				out += String.fromCharCode(c + 32)
			} else {
				out += String.fromCharCode(c <= 63 ? c + 32 : c - 64)
			}
		}
	}
	return { text: out, startCode: codes[0], symbolCount: codes.length + 2 }
}

console.log('\nvp-barcode 条形码回归测试\n')

await test('CODE128 107 项编码表数学不变量验证（宽度和与条宽偶校验）', () => {
	assertEq(encoder.CODE128_PATTERNS.length, 107)
	encoder.CODE128_PATTERNS.forEach((pat, idx) => {
		let total = 0
		let barSum = 0
		for (let i = 0; i < pat.length; i++) {
			const w = parseInt(pat[i], 10)
			assert(w >= 1 && w <= 4, `符号 ${idx} 单元素宽应在 1~4`)
			total += w
			if (i % 2 === 0) barSum += w
		}
		if (idx < 106) {
			assertEq(pat.length, 6, `符号 ${idx} 应含 6 段`)
			assertEq(total, 11, `符号 ${idx} 模块总宽应为 11`)
			assertEq(barSum % 2, 0, `符号 ${idx} 黑条总宽必须为偶数`)
		} else {
			assertEq(pat.length, 7, 'STOP 符号应含 7 段')
			assertEq(total, 13, 'STOP 符号模块总宽应为 13')
			assertEq(barSum % 2, 0, 'STOP 符号黑条总宽应为偶数')
		}
	})
})

await test('CODE128 / A / B / C 自动子集压缩与独立反向解码验证', () => {
	const autoCases = [
		'VP202612290088',
		'6228480019283746',
		'VAPOR-UI-1.41',
		'ABC1234567XYZ',
		'AB12345',
		'AB123456789',
		'99',
		'990099',
		'TAB\tEND',
		'Hello World! #2026'
	]
	for (const val of autoCases) {
		const res = encoder.encodeBarcode(val, { format: 'CODE128' })
		assertEq(res.valid, true, 'CODE128 应成功编码: ' + val)
		const decoded = decodeCode128Binary(res.binary)
		assertEq(decoded.text, val, 'CODE128 反向解码应完全一致')
	}

	// 纯偶数长数字走自动 CODE128 应自动启用 START C，比特串显著短于 CODE128B
	const autoNum = encoder.encodeBarcode('6228480019283746', { format: 'CODE128' })
	const bNum = encoder.encodeBarcode('6228480019283746', { format: 'CODE128B' })
	assert(autoNum.totalModules < bNum.totalModules, '纯数字自动 C 集应短于 B 集')
	assertEq(decodeCode128Binary(autoNum.binary).startCode, 105, '应使用 START C')

	// 末尾奇数长数字（AB12345）也应切入 C 集实现净压缩
	const tailOddAuto = encoder.encodeBarcode('AB12345', { format: 'CODE128' })
	const tailOddB = encoder.encodeBarcode('AB12345', { format: 'CODE128B' })
	assert(tailOddAuto.totalModules < tailOddB.totalModules, '末尾 5 位数字应切入 C 集净省码长')
	assertEq(decodeCode128Binary(tailOddAuto.binary).text, 'AB12345')

	// 子集非法字符拦截
	assertEq(encoder.encodeBarcode('abc', { format: 'CODE128A' }).valid, false, 'CODE128A 不支持小写')
	assertEq(encoder.encodeBarcode('123', { format: 'CODE128C' }).valid, false, 'CODE128C 要求偶数位数字')
	assertEq(encoder.encodeBarcode('中文', { format: 'CODE128' }).valid, false, 'CODE128 不支持非 ASCII')
})

await test('EAN13 / EAN8 / UPCA：自动补校验位、严格校验与标准模块结构', () => {
	// EAN13: 690123456789 -> 6901234567892（95 模块）
	const ean13Auto = encoder.encodeBarcode('690123456789', { format: 'EAN13' })
	assertEq(ean13Auto.valid, true)
	assertEq(ean13Auto.displayText, '6901234567892')
	assertEq(ean13Auto.checkDigit, '2')
	assertEq(ean13Auto.totalModules, 95)
	assertEq(ean13Auto.hasGuardBars, true)
	assertEq(ean13Auto.binary.slice(0, 3), '101')
	assertEq(ean13Auto.binary.slice(45, 50), '01010')
	assertEq(ean13Auto.binary.slice(92, 95), '101')

	const ean13Exact = encoder.encodeBarcode('6901234567892', { format: 'EAN13' })
	assertEq(ean13Exact.binary, ean13Auto.binary, '传 12 位与传合法 13 位产物应完全一致')
	assertEq(encoder.encodeBarcode('6901234567899', { format: 'EAN13' }).valid, false, '错误校验位应拦截')

	// EAN8: 9638507 -> 96385074（67 模块）
	const ean8 = encoder.encodeBarcode('9638507', { format: 'EAN8' })
	assertEq(ean8.valid, true)
	assertEq(ean8.displayText, '96385074')
	assertEq(ean8.checkDigit, '4')
	assertEq(ean8.totalModules, 67)
	assertEq(encoder.encodeBarcode('96385079', { format: 'EAN8' }).valid, false)

	// UPCA: 03600029145 -> 036000291452（95 模块）
	const upca = encoder.encodeBarcode('03600029145', { format: 'UPCA' })
	assertEq(upca.valid, true)
	assertEq(upca.displayText, '036000291452')
	assertEq(upca.checkDigit, '2')
	assertEq(upca.totalModules, 95)
	assertEq(upca.textGroups.length, 4)
	assertEq(encoder.encodeBarcode('036000291450', { format: 'UPCA' }).valid, false)
})

await test('CODE39（含 Mod43）、ITF14 / ITF 与 CODABAR 校验与编码验证', () => {
	// CODE39 小写自动大写 + Mod43 校验
	const c39 = encoder.encodeBarcode('vapor-39', { format: 'CODE39' })
	assertEq(c39.valid, true)
	assertEq(c39.displayText, 'VAPOR-39')
	const c39Mod = encoder.encodeBarcode('CODE39', { format: 'CODE39', mod43: true })
	assertEq(c39Mod.valid, true)
	assertEq(c39Mod.displayText.length, 7)
	assertEq(c39Mod.checkDigit.length, 1)
	assertEq(encoder.encodeBarcode('BAD@CHAR', { format: 'CODE39' }).valid, false)

	// ITF14: 13 位自动补第 14 位 GS1 校验码
	const itf14 = encoder.encodeBarcode('1001234567890', { format: 'ITF14' })
	assertEq(itf14.valid, true)
	assertEq(itf14.displayText.length, 14)
	assert(itf14.binary.startsWith('1010') && itf14.binary.endsWith('11101'), 'ITF14 起止符校验')
	assertEq(encoder.encodeBarcode('12345', { format: 'ITF' }).valid, false, 'ITF 奇数位应拦截')
	assertEq(encoder.encodeBarcode('123456', { format: 'ITF' }).valid, true)

	// CODABAR 自动补 A...A 与成对起止符校验
	const cbAuto = encoder.encodeBarcode('40156-78', { format: 'CODABAR' })
	assertEq(cbAuto.valid, true)
	const cbPair = encoder.encodeBarcode('A40156-78B', { format: 'CODABAR' })
	assertEq(cbPair.valid, true)
	assertEq(encoder.encodeBarcode('A40156', { format: 'CODABAR' }).valid, false, '单侧起止符应拦截')
})

await test('窄屏等比缩放布局与 Canvas 模拟绘制', () => {
	assertEq(logic.resolveBarcodeFormat('ean-13'), 'EAN13')
	assertEq(logic.resolveBarcodeFormat('upc'), 'UPCA')
	assertEq(logic.resolveBarcodeFormat('unknown'), 'CODE128')

	const ean = encoder.encodeBarcode('690123456789', { format: 'EAN13' })
	// 极窄宽度下应自动等比缩小 moduleWidth 防止条纹越界
	const narrow = logic.computeBarcodeLayout({
		encoded: ean,
		barWidth: 3,
		barHeight: 70,
		margin: 10,
		displayValue: true,
		customText: '',
		textPosition: 'bottom',
		textMargin: 6,
		fontSize: 14,
		flat: false,
		targetWidth: 180
	})
	assertEq(narrow.canvasWidth, 180)
	assert(narrow.moduleWidth < 3, '窄容器应自动缩小 moduleWidth')
	assert(narrow.barStartX >= 0 && narrow.barStartX + narrow.barsTotalWidth <= 180, '所有条纹必须落在画布安全范围内')
	assertEq(narrow.useGroupedGuardText, true)
	assert(narrow.guardBarHeight > narrow.barHeight, '保护条应下探高于普通数据条')

	// 模拟 Canvas 绘制
	const textCalls = []
	let rectCount = 0
	const fakeCtx = {
		fillStyle: '',
		font: '',
		textAlign: '',
		textBaseline: '',
		clearRect: () => {},
		fillRect: () => { rectCount += 1 },
		fillText: (txt) => { textCalls.push(txt) }
	}
	logic.renderBarcodeToCanvas(fakeCtx, {
		encoded: ean,
		layout: narrow,
		lineColor: '#111827',
		backgroundColor: '#ffffff',
		displayValue: true,
		customText: '',
		textAlign: 'center',
		fontSize: 14,
		fontWeight: 'normal',
		textColor: ''
	})
	assert(rectCount === ean.bars.length + 1, '应绘制背景矩形 + 全部条纹段')
	assertEq(textCalls.join(''), '6901234567892', 'EAN13 分组逐字符明文应完整输出全部 13 位数字')
})

await test('蒸汽模式架构与样式规范守卫', () => {
	const uvue = readFileSync(join(root, 'uni_modules/vapor-ui/components/vp-barcode/vp-barcode.uvue'), 'utf8')
	const scss = readFileSync(join(root, 'uni_modules/vapor-ui/components/vp-barcode/index.scss'), 'utf8')

	assert(uvue.includes("name: 'VpBarcode'"), '组件名应为 VpBarcode')
	assert(uvue.includes("externalClasses: ['custom-class']"), '应声明 externalClasses')
	assert(uvue.includes('#ifdef MP-WEIXIN') && uvue.includes('#ifdef MP-ALIPAY'), '应包含小程序端 Canvas 条件编译')
	assert(!scss.includes(' > ') && !scss.includes('::before') && !scss.includes('::after'), '严禁使用关系选择器或伪元素')
	assert(!/(?:min|max)-(?:width|height)\s*:\s*[^;]*%/.test(scss), '严禁对 min/max 宽高使用百分比')
	assert(scss.includes('@media (prefers-color-scheme: dark)'), '应包含深色模式适配')
})

console.log(`\n总计：${passed} 通过，${failed} 失败`)
if (failed > 0) {
	for (const f of failures) console.error('  ✗ ' + f.name + ': ' + f.message)
	process.exit(1)
}
