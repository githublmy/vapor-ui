#!/usr/bin/env node
/**
 * vp-rate 评分组件纯逻辑回归测试
 *
 *   node tools/verify-rate.mjs
 */

import { createRequire } from 'node:module'
import { mkdtempSync, existsSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-rate] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-rate-test-'))
const cleanupOutDir = () => {
	try { rmSync(outDir, { recursive: true, force: true }) } catch {}
}
process.on('exit', cleanupOutDir)

const outFile = join(outDir, 'rate_bundle.cjs')
esbuild.buildSync({
	stdin: {
		contents: `export * as rt from './uni_modules/vapor-ui/components/vp-rate/rate-logic.ts'`,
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

const { rt } = require(outFile)

let passed = 0
let failed = 0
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

console.log('\nvp-rate 回归测试\n')

test('总数、尺寸与间距解析', () => {
	assertEq(rt.resolveRateCount(0), 1)
	assertEq(rt.resolveRateCount(99), 20)
	assertEq(rt.resolveRateCount(5), 5)
	assertEq(rt.resolveRateSizePx('mini'), 16)
	assertEq(rt.resolveRateSizePx('large'), 32)
	assertEq(rt.resolveRateSizePx(28), 28)
	assertEq(rt.resolveRateGutterPx(0), 0)
	assertEq(rt.resolveRateGutterPx(-3), 6)
})

test('评分值归一化：整数、半星、只读小数与越界钳制', () => {
	assertEq(rt.normalizeRateValue(-1, 5, false, false), 0)
	assertEq(rt.normalizeRateValue(8, 5, false, false), 5)
	assertEq(rt.normalizeRateValue(3.4, 5, false, false), 3)
	assertEq(rt.normalizeRateValue(3.4, 5, true, false), 3.5)
	assertEq(rt.normalizeRateValue(3.73, 5, false, true), 3.73)
})

test('单星填充百分比：满星、半星、任意小数与未激活', () => {
	const stars = rt.buildRateStars(3.7, 5)
	assertEq(stars.map((s) => s.fillPercent), [100, 100, 100, 70, 0])
	assertEq(rt.resolveStarFillPercent(2.5, 3), 50)
})

test('触点坐标反算：精确命中整星/半星与左边界清零', () => {
	// size=24, gutter=6, stride=30
	assertEq(rt.computeRateFromOffset({ relX: 5, count: 5, sizePx: 24, gutterPx: 6, allowHalf: true }), 0.5)
	assertEq(rt.computeRateFromOffset({ relX: 18, count: 5, sizePx: 24, gutterPx: 6, allowHalf: true }), 1)
	assertEq(rt.computeRateFromOffset({ relX: 35, count: 5, sizePx: 24, gutterPx: 6, allowHalf: true }), 1.5)
	assertEq(rt.computeRateFromOffset({ relX: 35, count: 5, sizePx: 24, gutterPx: 6, allowHalf: false }), 2)
	assertEq(rt.computeRateFromOffset({ relX: 200, count: 5, sizePx: 24, gutterPx: 6, allowHalf: true }), 5)
	assertEq(rt.computeRateFromOffset({ relX: -12, count: 5, sizePx: 24, gutterPx: 6, allowHalf: true, clearable: true }), 0)
	assertEq(rt.computeRateFromOffset({ relX: -12, count: 5, sizePx: 24, gutterPx: 6, allowHalf: true, clearable: false }), 0.5)
})

test('点击清零与分级颜色/文案映射', () => {
	assertEq(rt.resolveRateClickValue(4, 4, true), 0)
	assertEq(rt.resolveRateClickValue(4, 4, false), 4)
	assertEq(rt.resolveRateClickValue(4, 3, true), 3)

	const arrColors = ['#d0271f', '#b45309', '#107a45']
	assertEq(rt.resolveRateActiveColor(1, 5, arrColors, '#000'), '#d0271f')
	assertEq(rt.resolveRateActiveColor(3, 5, arrColors, '#000'), '#b45309')
	assertEq(rt.resolveRateActiveColor(5, 5, arrColors, '#000'), '#107a45')
	assertEq(rt.resolveRateActiveColor(0, 5, arrColors, '#000'), '#000')

	const mapColors = { 2: '#d0271f', 4: '#b45309', 5: '#107a45' }
	assertEq(rt.resolveRateActiveColor(1.5, 5, mapColors, ''), '#d0271f')
	assertEq(rt.resolveRateActiveColor(3.5, 5, mapColors, ''), '#b45309')
	assertEq(rt.resolveRateActiveColor(5, 5, mapColors, ''), '#107a45')

	const texts = ['极差', '失望', '一般', '满意', '惊喜']
	assertEq(rt.resolveRateDisplayText({ value: 0, texts, showScore: true }), '')
	assertEq(rt.resolveRateDisplayText({ value: 3.5, texts, showScore: true }), '满意')
	assertEq(rt.resolveRateDisplayText({ value: 4.5, texts: [], showScore: true, scoreTemplate: '{value} 分' }), '4.5 分')
})

console.log(`\n总计 ${passed + failed} 项：${passed} 通过，${failed} 失败\n`)
if (failed > 0) process.exit(1)
