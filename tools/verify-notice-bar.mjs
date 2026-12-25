#!/usr/bin/env node
/**
 * vp-notice-bar 通告栏组件纯逻辑回归测试
 *
 *   node tools/verify-notice-bar.mjs
 *
 * 覆盖：uni_modules/vapor-ui/components/vp-notice-bar/notice-bar-logic.ts 的枚举归一化、
 * 文本数组清洗与横向拼接、速率/延迟/间隔/时长收敛、溢出判定、原地暂停线性插值、
 * 纵向克隆轨道与高度计算、右侧图标推导以及内联样式拼装。
 */

import { createRequire } from 'node:module'
import { mkdtempSync, existsSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-notice-bar] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-notice-bar-test-'))
const cleanupOutDir = () => {
	try {
		rmSync(outDir, { recursive: true, force: true })
	} catch {}
}
process.on('exit', cleanupOutDir)

const outFile = join(outDir, 'notice_bar_bundle.cjs')
esbuild.buildSync({
	entryPoints: [join(root, 'uni_modules/vapor-ui/components/vp-notice-bar/notice-bar-logic.ts')],
	bundle: true,
	platform: 'node',
	format: 'cjs',
	target: 'node18',
	nodePaths: [join(root, 'docs/node_modules')],
	logLevel: 'warning',
	outfile: outFile
})

const nb = require(outFile)

let passed = 0
let failed = 0

function assert(cond, msg) {
	if (!cond) throw new Error(msg || 'assertion failed')
}
function assertEq(actual, expected, msg) {
	if (actual !== expected) {
		throw new Error(`${msg || 'mismatch'}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`)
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

console.log('\nvp-notice-bar 通告栏组件回归测试\n')

test('语义类型、方向、模式与滚动策略归一化', () => {
	assertEq(nb.resolveNoticeBarType('warning'), 'warning')
	assertEq(nb.resolveNoticeBarType('primary'), 'primary')
	assertEq(nb.resolveNoticeBarType('danger'), 'danger')
	assertEq(nb.resolveNoticeBarType('unknown'), 'warning')

	assertEq(nb.resolveNoticeBarDirection('horizontal'), 'horizontal')
	assertEq(nb.resolveNoticeBarDirection('vertical'), 'vertical')
	assertEq(nb.resolveNoticeBarDirection('diagonal'), 'horizontal')

	assertEq(nb.resolveNoticeBarMode('closeable'), 'closeable')
	assertEq(nb.resolveNoticeBarMode('link'), 'link')
	assertEq(nb.resolveNoticeBarMode('invalid'), '')

	assertEq(nb.resolveNoticeBarScrollable('auto'), 'auto')
	assertEq(nb.resolveNoticeBarScrollable(true), true)
	assertEq(nb.resolveNoticeBarScrollable(false), false)
	assertEq(nb.resolveNoticeBarScrollable('true'), true)
	assertEq(nb.resolveNoticeBarScrollable('false'), false)
	assertEq(nb.resolveNoticeBarScrollable(null), 'auto')
})

test('文本与数组入参清洗（空值/空白不生成占位符）与横向拼接', () => {
	assertEq(JSON.stringify(nb.normalizeNoticeBarItems('  系统维护通知  ')), JSON.stringify(['系统维护通知']))
	assertEq(JSON.stringify(nb.normalizeNoticeBarItems('   ')), JSON.stringify([]))
	assertEq(JSON.stringify(nb.normalizeNoticeBarItems(null)), JSON.stringify([]))
	assertEq(
		JSON.stringify(nb.normalizeNoticeBarItems([' 公告一 ', '', '   ', '公告二'])),
		JSON.stringify(['公告一', '公告二'])
	)

	assertEq(nb.joinNoticeBarHorizontalText('单条公告'), '单条公告')
	assertEq(nb.joinNoticeBarHorizontalText(['公告一', '公告二']), '公告一   公告二')
	assertEq(nb.joinNoticeBarHorizontalText(['公告一', '公告二'], ' · '), '公告一 · 公告二')
	assertEq(nb.joinNoticeBarHorizontalText([]), '')
})

test('速率、延迟、纵向间隔与切换时长边界收敛', () => {
	assertEq(nb.normalizeNoticeBarSpeed(60), 60)
	assertEq(nb.normalizeNoticeBarSpeed(5), 10)
	assertEq(nb.normalizeNoticeBarSpeed(5000), 1000)
	assertEq(nb.normalizeNoticeBarSpeed(0), 60)
	assertEq(nb.normalizeNoticeBarSpeed(NaN), 60)

	assertEq(nb.normalizeNoticeBarDelay(0), 0)
	assertEq(nb.normalizeNoticeBarDelay(-200), 0)
	assertEq(nb.normalizeNoticeBarDelay(1200.4), 1200)
	assertEq(nb.normalizeNoticeBarDelay(Infinity), 1000)

	assertEq(nb.normalizeNoticeBarInterval(3000), 3000)
	assertEq(nb.normalizeNoticeBarInterval(200), 500)
	assertEq(nb.normalizeNoticeBarInterval(-1), 3000)

	assertEq(nb.normalizeNoticeBarDuration(360, 3000), 360)
	assertEq(nb.normalizeNoticeBarDuration(0, 3000), 0)
	assertEq(nb.normalizeNoticeBarDuration(1000, 600), 520, 'duration capped below interval')
})

test('多行折行模式与横向跑马灯触发判定', () => {
	assertEq(nb.isNoticeBarWrapableMode('horizontal', true, 'auto'), true)
	assertEq(nb.isNoticeBarWrapableMode('horizontal', true, false), true)
	assertEq(nb.isNoticeBarWrapableMode('horizontal', true, true), false, 'explicit scrollable=true overrides wrapable')
	assertEq(nb.isNoticeBarWrapableMode('vertical', true, 'auto'), false)

	assertEq(nb.shouldStartMarquee('auto', 200, 260, false), true)
	assertEq(nb.shouldStartMarquee('auto', 200, 200.5, false), false, 'within 1px tolerance stays still')
	assertEq(nb.shouldStartMarquee('auto', 200, 120, false), false)
	assertEq(nb.shouldStartMarquee(true, 200, 80, false), true, 'explicit true scrolls short text')
	assertEq(nb.shouldStartMarquee(false, 200, 400, false), false)
	assertEq(nb.shouldStartMarquee('auto', 200, 400, true), false, 'wrapable disables auto marquee')
	assertEq(nb.shouldStartMarquee('auto', 0, 400, false), false, 'invalid width guard')
})

test('跑马灯时长计算、无缝间距与原地暂停线性插值', () => {
	assertEq(nb.computeMarqueeDurationMs(300, 60), 5000)
	assertEq(nb.computeMarqueeDurationMs(2, 100), 100, 'minimum 100ms floor')
	assertEq(nb.computeMarqueeDurationMs(0, 60), 0)

	assertEq(nb.computeMarqueeSeamlessGap(300, 500), 48, 'overflow text uses default 48px gap')
	assertEq(nb.computeMarqueeSeamlessGap(300, 120), 228, 'short text pads gap to avoid overlap')
	assertEq(nb.computeMarqueeCycleDistance(300, 500, true), 548)
	assertEq(nb.computeMarqueeCycleDistance(300, 500, false), 800)

	assertEq(nb.interpolateMarqueeOffset(0, -400, 1000, 4000), -100)
	assertEq(nb.interpolateMarqueeOffset(200, -400, 3000, 6000), -100)
	assertEq(nb.interpolateMarqueeOffset(0, -400, 9999, 4000), -400, 'clamped to target')
	assertEq(nb.interpolateMarqueeOffset(0, -400, -50, 4000), 0, 'clamped to start')
})

test('纵向轮播克隆轨道、高度推导与右侧图标推导', () => {
	assertEq(
		JSON.stringify(nb.buildVerticalTrackItems(['A', 'B', 'C'], true)),
		JSON.stringify(['A', 'B', 'C', 'A'])
	)
	assertEq(
		JSON.stringify(nb.buildVerticalTrackItems(['A', 'B'], false)),
		JSON.stringify(['A', 'B'])
	)
	assertEq(
		JSON.stringify(nb.buildVerticalTrackItems(['A'], true)),
		JSON.stringify(['A']),
		'single item does not clone'
	)
	assertEq(JSON.stringify(nb.buildVerticalTrackItems([], true)), JSON.stringify([]))

	assertEq(nb.resolveVerticalItemHeightPx('', 375), 20)
	assertEq(nb.resolveVerticalItemHeightPx(12, 375), 20)
	assertEq(nb.resolveVerticalItemHeightPx(18, 375), 27)
	assertEq(nb.resolveVerticalItemHeightPx('40rpx', 375), 30)

	assertEq(nb.resolveRightIconName('closeable', ''), 'close')
	assertEq(nb.resolveRightIconName('link', ''), 'right')
	assertEq(nb.resolveRightIconName('', ''), '')
	assertEq(nb.resolveRightIconName('closeable', 'close-circle'), 'close-circle', 'explicit rightIcon wins')
})

test('根节点与文字内联样式拼装（纯色、渐变、圆角与字号）', () => {
	assertEq(nb.resolveNoticeBarRadius(8), '8px')
	assertEq(nb.resolveNoticeBarRadius(0), '0px')
	assertEq(nb.resolveNoticeBarRadius('50%'), '', 'percent radius rejected')

	assertEq(
		nb.buildNoticeBarRootStyle({ bgColor: '#ecf5ff', radiusCss: '8px' }),
		'background-color:#ecf5ff;border-radius:8px;'
	)
	assertEq(
		nb.buildNoticeBarRootStyle({ bgColor: 'linear-gradient(to right, #1d4ed8, #2563eb)', radiusCss: '999px' }),
		'background-image:linear-gradient(to right, #1d4ed8, #2563eb);background-color:transparent;border-radius:999px;'
	)
	assertEq(
		nb.buildNoticeBarTextStyle({ color: '#ffffff', fontSizeCss: '15px', lineHeightPx: 23 }),
		'color:#ffffff;font-size:15px;line-height:23px;'
	)
})

console.log(`\n总计：${passed} 项通过，${failed} 项失败\n`)
if (failed > 0) {
	process.exit(1)
}
