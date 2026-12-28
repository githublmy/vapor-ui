#!/usr/bin/env node
/**
 * vp-switch 开关纯逻辑回归测试
 *
 *   node tools/verify-switch.mjs
 */

import { createRequire } from 'node:module'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-switch] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-switch-test-'))
const cleanupOutDir = () => {
	try { rmSync(outDir, { recursive: true, force: true }) } catch {}
}
process.on('exit', cleanupOutDir)

const outFile = join(outDir, 'switch-logic.cjs')
esbuild.buildSync({
	entryPoints: [join(root, 'uni_modules/vapor-ui/components/vp-switch/switch-logic.ts')],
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
	if (JSON.stringify(a) !== JSON.stringify(b)) {
		throw new Error((msg || 'assertEq') + '：期望 ' + JSON.stringify(b) + '，实际 ' + JSON.stringify(a))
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

console.log('\nvp-switch 开关回归测试\n')

await test('轨道基准规格与字号四档映射', () => {
	assertEq(mod.resolveSwitchTrackConfig('mini'), [30, 18, 3])
	assertEq(mod.resolveSwitchTrackConfig('small'), [38, 22, 3])
	assertEq(mod.resolveSwitchTrackConfig('medium'), [48, 28, 3])
	assertEq(mod.resolveSwitchTrackConfig('large'), [58, 34, 4])
	assertEq(mod.resolveSwitchTrackConfig('unknown'), [48, 28, 3])

	assertEq(mod.resolveSwitchTextFontSize('mini'), 10)
	assertEq(mod.resolveSwitchTextFontSize('small'), 11)
	assertEq(mod.resolveSwitchTextFontSize('medium'), 12)
	assertEq(mod.resolveSwitchTextFontSize('large'), 13)
})

await test('computeSwitchLayout：无文案保持基准宽、有长文案自动加宽且双态取较大者防抖宽', () => {
	const plain = mod.computeSwitchLayout('medium', '', '')
	assertEq(plain, { width: 48, height: 28, padding: 3, thumbSide: 22, textSlotWidth: 0, textWidth: 0 })

	const digitText = mod.computeSwitchLayout('medium', '1', '0')
	assertEq(digitText.width, 48, '极短单字符文案保持基准 48px')
	assert(digitText.textWidth >= digitText.textSlotWidth && digitText.textWidth > 0)

	const cjkText = mod.computeSwitchLayout('medium', '开', '关')
	assertEq(cjkText.width, 50, '单汉字文案自动扩宽至 50px 防止裁切')

	const asymmetricA = mod.computeSwitchLayout('medium', '已启用', '关')
	const asymmetricB = mod.computeSwitchLayout('medium', '关', '已启用')
	assertEq(asymmetricA.width, asymmetricB.width, '无论哪侧文案更长，轨道宽度对称恒定')
	assert(asymmetricA.width > 48, '长文案应撑宽轨道防止文字被裁')
})

await test('evaluateSwitchBeforeChange：严格 false 拦截、其余值放行、抛错/reject 安全取消', async () => {
	assertEq(await mod.evaluateSwitchBeforeChange(() => false, true), false)
	assertEq(await mod.evaluateSwitchBeforeChange(async () => false, false), false)
	assertEq(await mod.evaluateSwitchBeforeChange(() => true, true), true)
	assertEq(await mod.evaluateSwitchBeforeChange(() => undefined, true), true)
	assertEq(await mod.evaluateSwitchBeforeChange(() => null, true), true)
	assertEq(await mod.evaluateSwitchBeforeChange(() => 0, true), true, 'falsy 非 false 值应放行')
	assertEq(await mod.evaluateSwitchBeforeChange(() => '', true), true)
	assertEq(await mod.evaluateSwitchBeforeChange(() => { throw new Error('sync boom') }, true), false, '同步异常拦截')
	assertEq(await mod.evaluateSwitchBeforeChange(() => Promise.reject(new Error('async boom')), true), false, '异步 reject 拦截')
})

cleanupOutDir()

console.log('\n' + passed + ' / ' + (passed + failed) + ' passed\n')
if (failed > 0) {
	console.error('❌ verify-switch 失败：')
	for (const f of failures) console.error('  - ' + f.name + ': ' + f.message)
	process.exit(1)
}
