#!/usr/bin/env node
/**
 * vp-grid 宫格纯逻辑回归测试
 *
 *   node tools/verify-grid.mjs
 */

import { createRequire } from 'node:module'
import { mkdtempSync, existsSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-grid] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-grid-test-'))
process.on('exit', () => {
	try { rmSync(outDir, { recursive: true, force: true }) } catch {}
})

const outFile = join(outDir, 'grid_bundle.cjs')
esbuild.buildSync({
	stdin: {
		contents: `export * as gr from './uni_modules/vapor-ui/components/vp-grid/grid-logic.ts'`,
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

const { gr } = require(outFile)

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

console.log('\nvp-grid 回归测试\n')

test('列数收敛与枚举解析', () => {
	assertEq(gr.resolveGridColumns(undefined), 4)
	assertEq(gr.resolveGridColumns(0), 1)
	assertEq(gr.resolveGridColumns(12), 8)
	assertEq(gr.resolveGridColumns(3.9), 3)
	assertEq(gr.resolveGridDirection('horizontal'), 'horizontal')
	assertEq(gr.resolveGridDirection('diagonal'), 'vertical')
	assertEq(gr.resolveGridLinkType('switchTab'), 'switchTab')
	assertEq(gr.resolveGridLinkType('unknown'), 'navigateTo')
})

test('间距解析支持数字、px、rpx 且拦截负值', () => {
	assertEq(gr.resolveGridGutterPx(12, 375), 12)
	assertEq(gr.resolveGridGutterPx('20rpx', 375), 10)
	assertEq(gr.resolveGridGutterPx(-8, 375), 0)
	assertEq(gr.resolveGridGutterPx('', 375), 0)
})

test('等宽间距分配公式：首末贴边、邻距严格等于 gutter、单格内容宽完全相等', () => {
	const gutter = 12
	const cols = 4
	const styles = [0, 1, 2, 3].map((i) =>
		gr.computeGridItemBoxStyle(gr.computeGridItemPosition(i, 8, cols), gutter)
	)
	assertEq(styles[0], 'width:25%;padding-right:9px;')
	assertEq(styles[1], 'width:25%;padding-left:3px;padding-right:6px;')
	assertEq(styles[2], 'width:25%;padding-left:6px;padding-right:3px;')
	assertEq(styles[3], 'width:25%;padding-left:9px;')
	const row2First = gr.computeGridItemBoxStyle(gr.computeGridItemPosition(4, 8, cols), gutter)
	assert(row2First.includes('padding-top:12px;'), '第二行应包含顶部行间距')
})

test('无 gutter 网格边框判定零重叠（含末行不满场景）', () => {
	const p0 = gr.computeGridItemPosition(0, 6, 4)
	const p3 = gr.computeGridItemPosition(3, 6, 4)
	const p4 = gr.computeGridItemPosition(4, 6, 4)
	const p5 = gr.computeGridItemPosition(5, 6, 4)
	assertEq(gr.computeGridCellBorderFlags(p0, true, 0), { showRight: true, showBottom: true })
	assertEq(gr.computeGridCellBorderFlags(p3, true, 0), { showRight: false, showBottom: true })
	assertEq(gr.computeGridCellBorderFlags(p4, true, 0), { showRight: true, showBottom: false })
	assertEq(gr.computeGridCellBorderFlags(p5, true, 0), { showRight: true, showBottom: false })
	// 有 gutter 或 border=false 时关闭网格线
	assertEq(gr.computeGridCellBorderFlags(p0, true, 10), { showRight: false, showBottom: false })
	assertEq(gr.computeGridCellBorderFlags(p0, false, 0), { showRight: false, showBottom: false })
})

test('正方形格高精确扣除间距', () => {
	assertEq(gr.computeGridSquareHeightPx(340, 3, 10), 106.67)
	assertEq(gr.computeGridSquareHeightPx(360, 4, 0), 90)
	assertEq(gr.computeGridSquareHeightPx(0, 4, 10), 0)
})

console.log(`\n通过 ${passed} 项，失败 ${failed} 项\n`)
if (failed > 0) process.exit(1)
