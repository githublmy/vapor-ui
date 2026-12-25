#!/usr/bin/env node
/**
 * vp-segmented 分段控制器纯逻辑回归测试
 *
 *   node tools/verify-segmented.mjs
 */

import { createRequire } from 'node:module'
import { mkdtempSync, existsSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-segmented] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-segmented-test-'))
process.on('exit', () => {
	try { rmSync(outDir, { recursive: true, force: true }) } catch {}
})

const outFile = join(outDir, 'segmented_bundle.cjs')
esbuild.buildSync({
	stdin: {
		contents: `export * as sg from './uni_modules/vapor-ui/components/vp-segmented/segmented-logic.ts'`,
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

const { sg } = require(outFile)

let passed = 0
let failed = 0
function assert(cond, msg) { if (!cond) throw new Error(msg || 'assertion failed') }
function assertEq(a, b, msg) {
	if (JSON.stringify(a) !== JSON.stringify(b)) {
		throw new Error(`${msg || 'mismatch'}: expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`)
	}
}
async function test(name, fn) {
	try {
		await fn()
		console.log(`  ✓ ${name}`)
		passed++
	} catch (e) {
		console.error(`  ✗ ${name}: ${e && e.message ? e.message : e}`)
		failed++
	}
}

console.log('\nvp-segmented 回归测试\n')

await test('尺寸枚举与选项归一化兼容简写和对象（含 0 值）', () => {
	assertEq(sg.resolveSegmentedSize('large'), 'large')
	assertEq(sg.resolveSegmentedSize('xl'), 'medium')

	const list = sg.normalizeSegmentedOptions(['日', 0, { value: 'm', label: '月', icon: 'calendar', badge: 5 }, null])
	assertEq(list.length, 3)
	assertEq(list[0], { label: '日', value: '日', icon: '', disabled: false, badge: '', dot: false })
	assertEq(list[1], { label: '0', value: 0, icon: '', disabled: false, badge: '', dot: false })
	assertEq(list[2], { label: '月', value: 'm', icon: 'calendar', disabled: false, badge: 5, dot: false })
})

await test('严格值匹配区分数字 0 与字符串 "0"', () => {
	const list = sg.normalizeSegmentedOptions([
		{ label: '数字零', value: 0 },
		{ label: '字符零', value: '0' }
	])
	assertEq(sg.findSegmentedActiveIndex(list, 0), 0)
	assertEq(sg.findSegmentedActiveIndex(list, '0'), 1)
	assertEq(sg.findSegmentedActiveIndex(list, 'none'), -1)
})

await test('滑块几何：未测完成前隐藏防瞬移，实测完成后按精确 px 输出', () => {
	const unmeasured = sg.computeSegmentedThumbGeometry({
		activeIndex: 1,
		count: 4,
		block: true,
		measuredPositions: []
	})
	assertEq(unmeasured, { visible: false, left: 0, width: 0 })

	const measured = sg.computeSegmentedThumbGeometry({
		activeIndex: 1,
		count: 2,
		block: false,
		measuredPositions: [{ left: 0, width: 64 }, { left: 64, width: 88.5 }]
	})
	assertEq(measured, { visible: true, left: 64, width: 88.5 })
})

await test('同步/异步/异常 beforeChange 拦截控制', async () => {
	const opt = { label: '月', value: 'm', icon: '', disabled: false, badge: '', dot: false }
	assertEq(sg.runSegmentedBeforeChange(null, 'm', opt), { pending: false, allowed: true })
	assertEq(sg.runSegmentedBeforeChange(() => false, 'm', opt), { pending: false, allowed: false })
	assertEq(sg.runSegmentedBeforeChange(() => { throw new Error('boom') }, 'm', opt), { pending: false, allowed: false })

	const p1 = sg.runSegmentedBeforeChange(async () => true, 'm', opt)
	assert(p1.pending === true)
	assertEq(await p1.promise, true)

	const p2 = sg.runSegmentedBeforeChange(async () => false, 'm', opt)
	assert(p2.pending === true)
	assertEq(await p2.promise, false)

	const p3 = sg.runSegmentedBeforeChange(() => Promise.reject(new Error('denied')), 'm', opt)
	assert(p3.pending === true)
	assertEq(await p3.promise, false)
})

console.log(`\n通过 ${passed} 项，失败 ${failed} 项\n`)
if (failed > 0) process.exit(1)
