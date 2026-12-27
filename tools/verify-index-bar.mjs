#!/usr/bin/env node
/**
 * vp-index-bar / vp-index-anchor 索引栏纯逻辑回归测试
 *
 *   node tools/verify-index-bar.mjs
 */

import { createRequire } from 'node:module'
import { mkdtempSync, existsSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-index-bar] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-index-bar-test-'))
process.on('exit', () => {
	try { rmSync(outDir, { recursive: true, force: true }) } catch {}
})

const outFile = join(outDir, 'index_bar_bundle.cjs')
esbuild.buildSync({
	entryPoints: [join(root, 'uni_modules/vapor-ui/components/vp-index-bar/index-bar-logic.ts')],
	bundle: true,
	platform: 'node',
	format: 'cjs',
	target: 'node18',
	logLevel: 'warning',
	outfile: outFile
})

const ib = require(outFile)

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

console.log('\nvp-index-bar 回归测试\n')

test('基础属性归一化：height / stickyOffsetTop / zIndex / tipPosition', () => {
	assertEq(ib.resolveIndexBarHeight(''), '')
	assertEq(ib.resolveIndexBarHeight(420), '420px')
	assertEq(ib.resolveIndexBarHeight('80%'), '80%')
	assertEq(ib.resolveIndexBarHeight('calc(100vh - 44px)'), '')
	assertEq(ib.resolveIndexBarOffsetPx(44, 375), 44)
	assertEq(ib.resolveIndexBarOffsetPx('88rpx', 375), 44)
	assertEq(ib.resolveIndexBarOffsetPx(-10, 375), 0)
	assertEq(ib.resolveIndexBarZIndex(undefined), 850)
	assertEq(ib.resolveIndexBarZIndex(900), 900)
	assertEq(ib.resolveIndexBarTipPosition('side'), 'side')
	assertEq(ib.resolveIndexBarTipPosition('invalid'), 'center')
})

test('resolveIndexBarList：支持自动派生锚点列表与自定义列表去重', () => {
	const anchors = [{ index: '热' }, { index: 'A' }, { index: 'B' }, { index: 'A' }]
	assertEq(ib.resolveIndexBarList(null, anchors), ['热', 'A', 'B'])
	assertEq(ib.resolveIndexBarList([' A ', 'B', 'A', '', null, 1, 1], anchors), ['A', 'B', 1])
	assertEq(ib.resolveIndexBarList([], anchors), [])
	assertEq(ib.DEFAULT_INDEX_LIST.length, 26)
})

test('computeSidebarMetrics：矮容器自动紧凑缩放不溢出', () => {
	const tall = ib.computeSidebarMetrics(26, 680)
	assertEq(tall.itemHeight, 18)
	assertEq(tall.fontSize, 11)

	const compact = ib.computeSidebarMetrics(26, 360)
	assertEq(compact.itemHeight, 12)
	assertEq(compact.fontSize, 9)
	assertEq(compact.itemHeight * 26 <= 336, true)
})

test('hitTestSidebarIndex：触摸坐标精准反算并钳制首尾', () => {
	// rectTop=100, rectHeight=208, pad=4 -> innerHeight=200, 10 项每项 20px
	assertEq(ib.hitTestSidebarIndex(50, 100, 208, 10, 4), 0)
	assertEq(ib.hitTestSidebarIndex(104, 100, 208, 10, 4), 0)
	assertEq(ib.hitTestSidebarIndex(125, 100, 208, 10, 4), 1)
	assertEq(ib.hitTestSidebarIndex(299, 100, 208, 10, 4), 9)
	assertEq(ib.hitTestSidebarIndex(500, 100, 208, 10, 4), 9)
	assertEq(ib.hitTestSidebarIndex(150, 100, 208, 0, 4), -1)
})

test('computeIndexBarStickyState：滚动激活锚点、下一分组平滑顶推与容器底边推出', () => {
	const anchors = [
		{ index: 'A', title: 'A', offsetTop: 0, height: 32 },
		{ index: 'B', title: 'B 组', offsetTop: 200, height: 32 },
		{ index: 'C', title: 'C 组', offsetTop: 400, height: 32 }
	]

	// 刚进入 A 组（scrollOffset = 10）
	const s1 = ib.computeIndexBarStickyState({ anchors, scrollOffset: 10, sticky: true })
	assertEq(s1.activeIndex, 'A')
	assertEq(s1.stickyVisible, true)
	assertEq(s1.stickyTranslateY, 0)

	// 接近 B 组（距离 B 组顶边仅剩 12px < 32px -> 平滑顶推 -20px）
	const s2 = ib.computeIndexBarStickyState({ anchors, scrollOffset: 188, sticky: true })
	assertEq(s2.activeIndex, 'A')
	assertEq(s2.stickyVisible, true)
	assertEq(s2.stickyTranslateY, -20)

	// 越过 B 组顶边
	const s3 = ib.computeIndexBarStickyState({ anchors, scrollOffset: 200, sticky: true })
	assertEq(s3.activeIndex, 'B')
	assertEq(s3.activeTitle, 'B 组')
	assertEq(s3.stickyTranslateY, 0)

	// 禁用 sticky：仍联动高亮但不显示吸顶条
	const s4 = ib.computeIndexBarStickyState({ anchors, scrollOffset: 220, sticky: false })
	assertEq(s4.activeIndex, 'B')
	assertEq(s4.stickyVisible, false)

	// 页面模式容器底边推出（容器底边在 560，滚到 540 时推出 -12px；滚到 565 时完全隐藏）
	const s5 = ib.computeIndexBarStickyState({
		anchors,
		scrollOffset: 540,
		sticky: true,
		containerBottomOffset: 560
	})
	assertEq(s5.activeIndex, 'C')
	assertEq(s5.stickyVisible, true)
	assertEq(s5.stickyTranslateY, -12)

	const s6 = ib.computeIndexBarStickyState({
		anchors,
		scrollOffset: 565,
		sticky: true,
		containerBottomOffset: 560
	})
	assertEq(s6.stickyVisible, false)

	// 尚未滚到首个锚点（offsetTop=120, scrollOffset=40）
	const delayedAnchors = [{ index: 'A', title: 'A', offsetTop: 120, height: 32 }]
	const s7 = ib.computeIndexBarStickyState({ anchors: delayedAnchors, scrollOffset: 40, sticky: true })
	assertEq(s7.activeIndex, 'A')
	assertEq(s7.stickyVisible, false)
})

test('侧边气泡纵向偏移与索引查找兼容数字和字符串', () => {
	assertEq(ib.computeSideTipOffsetY(0, 18, 4), 13)
	assertEq(ib.computeSideTipOffsetY(2, 18, 4), 49)

	const list = [{ index: 1, title: '一' }, { index: 'A', title: 'A' }]
	assertEq(ib.findAnchorByIndex(list, '1')?.title, '一')
	assertEq(ib.findAnchorByIndex(list, 1)?.title, '一')
	assertEq(ib.findAnchorByIndex(list, 'A')?.title, 'A')
	assertEq(ib.findAnchorByIndex(list, 'Z'), null)

	// 自定义高亮色自动反色前景文字
	assertEq(ib.resolveOnHighlightColor(''), '')
	assertEq(ib.resolveOnHighlightColor('#107a45'), '#ffffff')
	assertEq(ib.resolveOnHighlightColor('#2563eb'), '#ffffff')
	assertEq(ib.resolveOnHighlightColor('#5b9bff'), '#0f1216')
	assertEq(ib.resolveOnHighlightColor('#fbbf24'), '#0f1216')
})

console.log(`\n通过 ${passed} 项，失败 ${failed} 项\n`)
if (failed > 0) process.exit(1)
