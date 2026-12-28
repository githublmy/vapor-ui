#!/usr/bin/env node
/**
 * vp-space 间距布局纯逻辑回归测试
 *
 *   node tools/verify-space.mjs
 */

import { createRequire } from 'node:module'
import { mkdtempSync, existsSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-space] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-space-test-'))
process.on('exit', () => {
	try { rmSync(outDir, { recursive: true, force: true }) } catch {}
})

const outFile = join(outDir, 'space_bundle.cjs')
esbuild.buildSync({
	stdin: {
		contents: `export * as sp from './uni_modules/vapor-ui/components/vp-space/space-logic.ts'`,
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

const { sp } = require(outFile)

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

console.log('\nvp-space 回归测试\n')

test('方向与对齐枚举归一化', () => {
	assertEq(sp.resolveSpaceDirection('vertical'), 'vertical')
	assertEq(sp.resolveSpaceDirection('invalid'), 'horizontal')
	assertEq(sp.resolveSpaceAlignCss('', 'horizontal'), 'center')
	assertEq(sp.resolveSpaceAlignCss('', 'vertical'), 'stretch')
	assertEq(sp.resolveSpaceAlignCss('start', 'horizontal'), 'flex-start')
	assertEq(sp.resolveSpaceAlignCss('end', 'vertical'), 'flex-end')
	assertEq(sp.resolveSpaceJustifyCss('start'), 'flex-start')
	assertEq(sp.resolveSpaceJustifyCss('space-between'), 'space-between')
	assertEq(sp.resolveSpaceJustifyCss('bad'), 'flex-start')
})

test('间距解析支持预设档位、像素、rpx 与二元组', () => {
	assertEq(sp.resolveSpaceGap('mini'), { columnPx: 4, rowPx: 4 })
	assertEq(sp.resolveSpaceGap('small'), { columnPx: 8, rowPx: 8 })
	assertEq(sp.resolveSpaceGap('medium'), { columnPx: 12, rowPx: 12 })
	assertEq(sp.resolveSpaceGap('large'), { columnPx: 16, rowPx: 16 })
	assertEq(sp.resolveSpaceGap(10), { columnPx: 10, rowPx: 10 })
	assertEq(sp.resolveSpaceGap([12, '20rpx'], 375), { columnPx: 12, rowPx: 10 })
	assertEq(sp.resolveSpaceGap(['medium', 0]), { columnPx: 12, rowPx: 0 })
	assertEq(sp.resolveSpaceGap([]), { columnPx: 8, rowPx: 8 })
	assertEq(sp.resolveSpaceGap(-5), { columnPx: 8, rowPx: 8 })
})

test('自动换行负边距补偿仅在 horizontal + wrap + 有子项时生效', () => {
	assertEq(sp.buildSpaceInnerCompensationStyle('horizontal', true, 3, { columnPx: 12, rowPx: 8 }), 'margin-right:-12px;margin-bottom:-8px;')
	assertEq(sp.buildSpaceInnerCompensationStyle('horizontal', false, 3, { columnPx: 12, rowPx: 8 }), '')
	assertEq(sp.buildSpaceInnerCompensationStyle('vertical', true, 3, { columnPx: 12, rowPx: 8 }), '')
	assertEq(sp.buildSpaceInnerCompensationStyle('horizontal', true, 0, { columnPx: 12, rowPx: 8 }), '')
})

test('子项间距与填充样式计算精确（无末项多余外边距）', () => {
	const mid = { index: 0, total: 3, isFirst: true, isLast: false }
	const last = { index: 2, total: 3, isFirst: false, isLast: true }
	const gap = { columnPx: 12, rowPx: 8 }

	// 水平单行：非末项有 margin-right，末项无
	assertEq(sp.buildSpaceItemStyle({ direction: 'horizontal', wrap: false, fill: false, gap, position: mid, hasSplit: false }), 'margin-right:12px;')
	assertEq(sp.buildSpaceItemStyle({ direction: 'horizontal', wrap: false, fill: false, gap, position: last, hasSplit: false }), '')
	// 有分隔符时由分隔符承担两侧边距
	assertEq(sp.buildSpaceItemStyle({ direction: 'horizontal', wrap: false, fill: false, gap, position: mid, hasSplit: true }), '')
	assertEq(sp.buildSpaceSplitStyle(12), 'margin-left:6px;margin-right:6px;')

	// 纵向堆叠
	assertEq(sp.buildSpaceItemStyle({ direction: 'vertical', wrap: false, fill: true, gap, position: mid, hasSplit: false }), 'margin-bottom:8px;width:100%;')
	assertEq(sp.buildSpaceItemStyle({ direction: 'vertical', wrap: false, fill: true, gap, position: last, hasSplit: false }), 'width:100%;')

	// 换行模式 + 单项 flex
	const wrapped = sp.buildSpaceItemStyle({ direction: 'horizontal', wrap: true, fill: false, gap, position: last, hasSplit: false, flex: 1 })
	assert(wrapped.includes('margin-right:12px;margin-bottom:8px;') && wrapped.includes('flex:1;min-width:0px;'))

	// fill 容器中显式 flex=0 / 'none' 应覆盖 fill 默认拉伸且不塌陷为 0 宽
	assertEq(
		sp.buildSpaceItemStyle({ direction: 'horizontal', wrap: false, fill: true, gap, position: mid, hasSplit: false, flex: 1 }),
		'margin-right:12px;flex:1;min-width:0px;'
	)
	assertEq(
		sp.buildSpaceItemStyle({ direction: 'horizontal', wrap: false, fill: true, gap, position: last, hasSplit: false, flex: 0 }),
		'flex:0 0 auto;'
	)
	assertEq(
		sp.buildSpaceItemStyle({ direction: 'horizontal', wrap: false, fill: true, gap, position: last, hasSplit: false, flex: 'none' }),
		'flex:0 0 auto;'
	)
})

console.log(`\n通过 ${passed} 项，失败 ${failed} 项\n`)
if (failed > 0) process.exit(1)
