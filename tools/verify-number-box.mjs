#!/usr/bin/env node
/**
 * vp-number-box 数字输入框纯逻辑回归测试
 *
 *   node tools/verify-number-box.mjs
 */

import { createRequire } from 'node:module'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-number-box] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-number-box-test-'))
const cleanupOutDir = () => {
	try { rmSync(outDir, { recursive: true, force: true }) } catch {}
}
process.on('exit', cleanupOutDir)

const outFile = join(outDir, 'number-box-logic.cjs')
esbuild.buildSync({
	entryPoints: [join(root, 'uni_modules/vapor-ui/components/vp-number-box/number-box-logic.ts')],
	bundle: true,
	platform: 'node',
	format: 'cjs',
	target: 'node18',
	logLevel: 'warning',
	outfile: outFile
})

const mod = require(outFile)

let passed = 0
let failed = 0
const failures = []

function assert(cond, msg) { if (!cond) throw new Error(msg || 'assertion failed') }
function assertEq(a, b, msg) {
	if (a !== b) throw new Error((msg || 'assertEq') + '：期望 ' + JSON.stringify(b) + '，实际 ' + JSON.stringify(a))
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

console.log('\nvp-number-box 数字输入框回归测试\n')

await test('decimalPlacesOf：整数、小数、科学计数法与上限 10 截断', () => {
	assertEq(mod.decimalPlacesOf(5), 0)
	assertEq(mod.decimalPlacesOf(0.1), 1)
	assertEq(mod.decimalPlacesOf(0.05), 2)
	assertEq(mod.decimalPlacesOf(1e-7), 7)
	assertEq(mod.decimalPlacesOf(1.25e-5), 7)
	assertEq(mod.decimalPlacesOf(1e-15), 10, '小数位上限钳制为 10')
	assertEq(mod.decimalPlacesOf(NaN), 0)
	assertEq(mod.decimalPlacesOf(Infinity), 0)
})

await test('getNumberBoxDisplayPrecision & formatNumberBoxValue：不低于步长精度且防 RangeError', () => {
	assertEq(mod.getNumberBoxDisplayPrecision(0.01, -1), 2)
	assertEq(mod.getNumberBoxDisplayPrecision(0.01, 1), 2, 'precision 小于 step 小数位时自动提升至 step 精度')
	assertEq(mod.getNumberBoxDisplayPrecision(1, 2.8), 2, '小数 precision 向下取整')
	assertEq(mod.getNumberBoxDisplayPrecision(1, 999), 100, '钳制上限 100 防 toFixed 抛 RangeError')

	assertEq(mod.formatNumberBoxValue(3, 0.1, -1, 0), '3.0')
	assertEq(mod.formatNumberBoxValue('bad', 1, 2, 5), '5.00', '非法值回退 min')
	assertEq(mod.formatNumberBoxValue(NaN, 1, 0, NaN), '0')
})

await test('parseNumberBoxText：严格数字解析拒绝脏尾随字符', () => {
	assertEq(mod.parseNumberBoxText('42'), 42)
	assertEq(mod.parseNumberBoxText(' -3.14 '), -3.14)
	assertEq(mod.parseNumberBoxText('.5'), 0.5)
	assertEq(mod.parseNumberBoxText('10.'), 10)
	assert(Number.isNaN(mod.parseNumberBoxText('')), '空串非法')
	assert(Number.isNaN(mod.parseNumberBoxText('-')), '孤立负号非法')
	assert(Number.isNaN(mod.parseNumberBoxText('12abc')), '拒绝尾随字母')
	assert(Number.isNaN(mod.parseNumberBoxText('1.2.3')), '拒绝多小数点')
	assert(Number.isNaN(mod.parseNumberBoxText('Infinity')), '拒绝 Infinity')
})

await test('clampNumberBoxValue & resolveNumberBoxBoundValue：无上限与 min > max 兜底', () => {
	assertEq(mod.hasNumberBoxMax(undefined), false)
	assertEq(mod.hasNumberBoxMax(null), false)
	assertEq(mod.hasNumberBoxMax(Infinity), false)
	assertEq(mod.hasNumberBoxMax(100), true)

	assertEq(mod.clampNumberBoxValue(500, 0, undefined), 500, '未设 max 时不截断')
	assertEq(mod.clampNumberBoxValue(120, 0, 100), 100)
	assertEq(mod.clampNumberBoxValue(-5, 0, 100), 0)
	assertEq(mod.clampNumberBoxValue(50, 80, 20), 80, 'min > max 时以 min 下限收敛')

	assertEq(mod.resolveNumberBoxBoundValue(0, 5, 1), 0, 'modelValue=0 优先于 value')
	assertEq(mod.resolveNumberBoxBoundValue(null, 5, 1), 5)
	assertEq(mod.resolveNumberBoxBoundValue(undefined, NaN, 2), 2)
})

await test('computeNumberBoxStep：整数域步进消除 0.1 + 0.2 浮点尾差并精准夹紧边界', () => {
	assertEq(mod.computeNumberBoxStep(0.1, 1, 0.2, 0, 10), 0.3, '0.1 + 0.2 精确等于 0.3')
	assertEq(mod.computeNumberBoxStep(0.3, -1, 0.1, 0, 10), 0.2, '0.3 - 0.1 精确等于 0.2')
	assertEq(mod.computeNumberBoxStep(9.95, 1, 0.1, 0, 10), 10, '超出 max 精确落到 max')
	assertEq(mod.computeNumberBoxStep(0.05, -1, 0.1, 0, 10), 0, '低于 min 精确落到 min')
	assertEq(mod.computeNumberBoxStep(1, 1, 0, 0, 10), null, 'step <= 0 拒绝步进')
	assertEq(mod.computeNumberBoxStep(1, 1, -1, 0, 10), null)
	assertEq(mod.computeNumberBoxStep(1, 1, NaN, 0, 10), null)
})

cleanupOutDir()

console.log('\n' + passed + ' / ' + (passed + failed) + ' passed\n')
if (failed > 0) {
	console.error('❌ verify-number-box 失败：')
	for (const f of failures) console.error('  - ' + f.name + ': ' + f.message)
	process.exit(1)
}
