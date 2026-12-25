#!/usr/bin/env node
/**
 * vp-number-keyboard 安全数字键盘纯逻辑回归测试
 *
 *   node tools/verify-number-keyboard.mjs
 */

import { createRequire } from 'node:module'
import { mkdtempSync, existsSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-number-keyboard] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-keyboard-test-'))
process.on('exit', () => {
	try { rmSync(outDir, { recursive: true, force: true }) } catch {}
})

const outFile = join(outDir, 'keyboard_bundle.cjs')
esbuild.buildSync({
	stdin: {
		contents: `export * as kb from './uni_modules/vapor-ui/components/vp-number-keyboard/keyboard-logic.ts'`,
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

const { kb } = require(outFile)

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

console.log('\nvp-number-keyboard 回归测试\n')

test('主题、模式、长度与扩展键推导', () => {
	assertEq(kb.resolveKeyboardTheme('custom'), 'custom')
	assertEq(kb.resolveKeyboardTheme('other'), 'default')
	assertEq(kb.resolveKeyboardMode('digit'), 'digit')
	assertEq(kb.resolveKeyboardMode('idcard'), 'idcard')
	assertEq(kb.resolveKeyboardMode('abc'), 'number')
	assertEq(kb.resolveKeyboardExtraKeys(null, 'number'), [])
	assertEq(kb.resolveKeyboardExtraKeys(null, 'digit'), ['.'])
	assertEq(kb.resolveKeyboardExtraKeys(null, 'idcard'), ['X'])
	assertEq(kb.resolveKeyboardExtraKeys('', 'digit'), [])
	assertEq(kb.resolveKeyboardExtraKeys(['00', '.', 'X'], 'digit'), ['00', '.'])
})

test('随机乱序保持 0~9 完整无重复且可打乱顺序', () => {
	const ordered = kb.generateKeyboardDigits(false)
	assertEq(ordered, ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'])

	// 固定可复现伪随机序列
	let seed = 0.17
	const shuffled = kb.generateKeyboardDigits(true, () => {
		seed = (seed * 9301 + 49297) % 233280 / 233280
		return seed
	})
	assertEq(shuffled.length, 10)
	assertEq(shuffled.slice().sort(), ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'])
	assert(JSON.stringify(shuffled) !== JSON.stringify(ordered), '洗牌后排列应与原序不同')
})

test('default 与 custom 双主题底行网格布局', () => {
	const digits = kb.generateKeyboardDigits(false)
	const defRows = kb.buildKeyboardRows({ digits, theme: 'default', extraKeys: [], showDeleteKey: true, showHideKey: true })
	assertEq(defRows[3].map((k) => k.type), ['hide', 'digit', 'delete'])

	const custom0 = kb.buildKeyboardRows({ digits, theme: 'custom', extraKeys: [], showDeleteKey: true, showHideKey: false })
	assertEq(custom0[3].map((k) => [k.value, k.span]), [['0', 3]])

	const custom1 = kb.buildKeyboardRows({ digits, theme: 'custom', extraKeys: ['.'], showDeleteKey: true, showHideKey: false })
	assertEq(custom1[3].map((k) => [k.value, k.span]), [['0', 2], ['.', 1]])

	const custom2 = kb.buildKeyboardRows({ digits, theme: 'custom', extraKeys: ['00', '.'], showDeleteKey: true, showHideKey: false })
	assertEq(custom2[3].map((k) => [k.value, k.span]), [['00', 1], ['0', 1], ['.', 1]])
})

test('金额小数输入规则：首位小数点补 0.、禁重复小数点、小数位限制与防多前导零', () => {
	const opt = { mode: 'digit', maxlength: 10, decimalLimit: 2 }
	assertEq(kb.applyKeyboardInput('', '.', opt), { nextValue: '0.', accepted: true })
	assertEq(kb.applyKeyboardInput('0.', '.', opt), { nextValue: '0.', accepted: false })
	assertEq(kb.applyKeyboardInput('0', '0', opt), { nextValue: '0', accepted: false })
	assertEq(kb.applyKeyboardInput('0', '00', opt), { nextValue: '0', accepted: false })
	assertEq(kb.applyKeyboardInput('12.3', '4', opt), { nextValue: '12.34', accepted: true })
	assertEq(kb.applyKeyboardInput('12.34', '5', opt), { nextValue: '12.34', accepted: false })
	assertEq(kb.applyKeyboardInput('12.3', '00', opt), { nextValue: '12.30', accepted: true })
})

test('纯数字验证码保留前导零、maxlength 截断、身份证防多 X 与退格删空', () => {
	const pinOpt = { mode: 'number', maxlength: 6, decimalLimit: -1 }
	assertEq(kb.applyKeyboardInput('0', '0', pinOpt), { nextValue: '00', accepted: true })
	assertEq(kb.applyKeyboardInput('123456', '7', pinOpt), { nextValue: '123456', accepted: false })

	const idOpt = { mode: 'idcard', maxlength: 18, decimalLimit: -1 }
	assertEq(kb.applyKeyboardInput('33010619990101123', 'X', idOpt), { nextValue: '33010619990101123X', accepted: true })
	assertEq(kb.applyKeyboardInput('330106X', 'X', idOpt), { nextValue: '330106X', accepted: false })

	assertEq(kb.applyKeyboardDelete('123'), { nextValue: '12', changed: true })
	assertEq(kb.applyKeyboardDelete(''), { nextValue: '', changed: false })
})

console.log(`\n通过 ${passed} 项，失败 ${failed} 项\n`)
if (failed > 0) process.exit(1)
