#!/usr/bin/env node
/**
 * vp-code-input 验证码 / 密码格输入框纯逻辑回归测试
 *
 *   node tools/verify-code-input.mjs
 */

import { createRequire } from 'node:module'
import { mkdtempSync, existsSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-code-input] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-code-input-test-'))
const cleanupOutDir = () => {
	try { rmSync(outDir, { recursive: true, force: true }) } catch {}
}
process.on('exit', cleanupOutDir)

const outFile = join(outDir, 'code_input_bundle.cjs')
esbuild.buildSync({
	stdin: {
		contents: `export * as ci from './uni_modules/vapor-ui/components/vp-code-input/code-input-logic.ts'`,
		resolveDir: root,
		loader: 'ts'
	},
	bundle: true,
	platform: 'node',
	format: 'cjs',
	target: 'node18',
	nodePaths: [join(root, 'docs/node_modules')],
	logLevel: 'warning',
	outfile: outFile
})

const { ci } = require(outFile)

let passed = 0
let failed = 0
function assert(cond, msg) { if (!cond) throw new Error(msg || 'assertion failed') }
function assertEq(a, b, msg) {
	if (JSON.stringify(a) !== JSON.stringify(b)) {
		throw new Error(`${msg || 'mismatch'}: expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`)
	}
}
function test(name, fn) {
	try {
		fn()
		console.log(`  ✓ ${name}`)
		passed++
	} catch (e) {
		console.error(`  ✗ ${name}: ${e && e.message ? e.message : e}`)
		failed++
	}
}

console.log('\nvp-code-input 回归测试\n')

test('枚举与长度边界归一化', () => {
	assertEq(ci.resolveCodeInputMode('underline'), 'underline')
	assertEq(ci.resolveCodeInputMode('bad'), 'box')
	assertEq(ci.resolveCodeInputType('alphanumeric'), 'alphanumeric')
	assertEq(ci.resolveCodeInputType('bad'), 'number')
	assertEq(ci.resolveCodeInputSize('large'), 'large')
	assertEq(ci.resolveCodeInputSize('bad'), 'medium')
	assertEq(ci.resolveCodeInputLength(1), 2)
	assertEq(ci.resolveCodeInputLength(20), 12)
	assertEq(ci.resolveNativeInputType('number'), 'number')
	assertEq(ci.resolveNativeInputType('alphanumeric'), 'text')
})

test('字符清洗、过滤、大写转换与代理对安全截断', () => {
	assertEq(ci.sanitizeCodeValue('12a-34b 5678', 6, 'number', false), '123456')
	assertEq(ci.sanitizeCodeValue('ab-12_cd', 5, 'alphanumeric', true), 'AB12C')
	assertEq(ci.sanitizeCodeValue('😀😁😂😃', 3, 'text', false), '😀😁😂')
	assertEq(ci.sanitizeCodeValue(null, 6, 'number', false), '')
})

test('格阵构建：聚焦定位、闪烁光标显隐、默认圆点掩码与自定义掩码', () => {
	const cells = ci.buildCodeCells({
		value: '12',
		length: 4,
		focused: true,
		disabled: false,
		readonly: false,
		mask: false,
		maskChar: '',
		cursor: true
	})
	assertEq(cells.length, 4)
	assertEq(cells[0].displayChar, '1')
	assertEq(cells[1].displayChar, '2')
	assertEq(cells[2].active, true)
	assertEq(cells[2].showCursor, true)
	assertEq(cells[3].active, false)

	// 填满后末格高亮且不显示光标
	const full = ci.buildCodeCells({
		value: '1234',
		length: 4,
		focused: true,
		disabled: false,
		readonly: false,
		mask: true,
		maskChar: '',
		cursor: true
	})
	assertEq(full[0].showDot, true)
	assertEq(full[0].displayChar, '')
	assertEq(full[3].active, true)
	assertEq(full[3].showCursor, false)

	// 自定义掩码字符
	const customMask = ci.buildCodeCells({
		value: '9',
		length: 4,
		focused: false,
		disabled: false,
		readonly: false,
		mask: true,
		maskChar: '*',
		cursor: true
	})
	assertEq(customMask[0].showDot, false)
	assertEq(customMask[0].displayChar, '*')

	// 禁用态不激活也不显示光标
	const disabledCells = ci.buildCodeCells({
		value: '',
		length: 4,
		focused: true,
		disabled: true,
		readonly: false,
		mask: false,
		maskChar: '',
		cursor: true
	})
	assertEq(disabledCells[0].active, false)
	assertEq(disabledCells[0].showCursor, false)
})

test('连体格与自定义圆角样式拼装', () => {
	assertEq(ci.resolveCodeGapPx(0), 0)
	assertEq(ci.resolveCodeGapPx(-5), 8)

	const firstJoined = ci.buildCodeCellSizeStyle({
		gapPx: 0,
		radius: 10,
		isFirst: true,
		isLast: false,
		joined: true
	})
	assert(firstJoined.includes('border-top-left-radius:10px;'))
	assert(firstJoined.includes('border-top-right-radius:0px;'))
	assert(!firstJoined.includes('margin-right:'))

	const midJoined = ci.buildCodeCellSizeStyle({
		gapPx: 0,
		radius: 10,
		isFirst: false,
		isLast: false,
		joined: true
	})
	assert(midJoined.includes('border-radius:0px;'))

	const spaced = ci.buildCodeCellSizeStyle({
		boxWidth: 42,
		boxHeight: 48,
		gapPx: 12,
		radius: 8,
		isFirst: true,
		isLast: false,
		joined: false
	})
	assert(spaced.includes('width:42px;'))
	assert(spaced.includes('height:48px;'))
	assert(spaced.includes('margin-right:12px;'))
	assert(spaced.includes('border-radius:8px;'))
})

console.log(`\n总计 ${passed + failed} 项：${passed} 通过，${failed} 失败\n`)
if (failed > 0) process.exit(1)
