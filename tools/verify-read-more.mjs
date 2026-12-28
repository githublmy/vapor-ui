#!/usr/bin/env node
/**
 * vp-read-more 展开更多纯逻辑回归测试
 *
 *   node tools/verify-read-more.mjs
 */

import { createRequire } from 'node:module'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-read-more] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-read-more-test-'))
const cleanupOutDir = () => {
	try { rmSync(outDir, { recursive: true, force: true }) } catch {}
}
process.on('exit', cleanupOutDir)

const outFile = join(outDir, 'read-more-logic.cjs')
esbuild.buildSync({
	entryPoints: [join(root, 'uni_modules/vapor-ui/components/vp-read-more/read-more-logic.ts')],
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

console.log('\nvp-read-more 展开更多回归测试\n')

await test('resolveReadMoreMaxLines：非有限值回退 3、小数取整、最小 1 行', () => {
	assertEq(mod.resolveReadMoreMaxLines(3), 3)
	assertEq(mod.resolveReadMoreMaxLines(2.9), 2)
	assertEq(mod.resolveReadMoreMaxLines(0), 1)
	assertEq(mod.resolveReadMoreMaxLines(-5), 1)
	assertEq(mod.resolveReadMoreMaxLines(NaN), 3)
	assertEq(mod.resolveReadMoreMaxLines(Infinity), 3)
	assertEq(mod.resolveReadMoreMaxLines('2'), 3)
})

await test('resolveReadMoreLineHeight & computeReadMoreCollapsedHeight：实测行高优先于档位表', () => {
	assertEq(mod.resolveReadMoreLineHeight(0, 'mini'), 16)
	assertEq(mod.resolveReadMoreLineHeight(0, 'medium'), 24)
	assertEq(mod.resolveReadMoreLineHeight(0, 'large'), 28)
	assertEq(mod.resolveReadMoreLineHeight(0, 'unknown'), 24)
	assertEq(mod.resolveReadMoreLineHeight(26.5, 'medium'), 26.5, '自定义 customTextClass 行高优先采用实测值')

	assertEq(mod.computeReadMoreCollapsedHeight(3, 24), 72)
	assertEq(mod.computeReadMoreCollapsedHeight(3, 22.4), 68, '向上取整防止文字底边半像素裁切')
})

await test('isReadMoreOverflow：自然高度换算四舍五入行数避免亚像素误判', () => {
	assertEq(mod.isReadMoreOverflow(0, 24, 3), false)
	assertEq(mod.isReadMoreOverflow(-10, 24, 3), false)
	assertEq(mod.isReadMoreOverflow(72, 24, 3), false, '恰好 3 行不溢出')
	assertEq(mod.isReadMoreOverflow(74.5, 24, 3), false, '亚像素/字体渲染微涨（3.1 行）四舍五入仍为 3 行，不误判超行')
	assertEq(mod.isReadMoreOverflow(95, 24, 3), true, '接近 4 行（3.96 行）判定为超行')
	assertEq(mod.isReadMoreOverflow(96, 24, 3), true)
})

await test('resolveReadMoreCollapsed：受控 expanded 优先，null/undefined 回退非受控状态', () => {
	assertEq(mod.resolveReadMoreCollapsed(true, false), false)
	assertEq(mod.resolveReadMoreCollapsed(false, true), true)
	assertEq(mod.resolveReadMoreCollapsed(null, true), false)
	assertEq(mod.resolveReadMoreCollapsed(undefined, false), true)
})

cleanupOutDir()

console.log('\n' + passed + ' / ' + (passed + failed) + ' passed\n')
if (failed > 0) {
	console.error('❌ verify-read-more 失败：')
	for (const f of failures) console.error('  - ' + f.name + ': ' + f.message)
	process.exit(1)
}
