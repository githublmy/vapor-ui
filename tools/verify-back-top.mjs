#!/usr/bin/env node
/**
 * vp-back-top 回到顶部纯逻辑回归测试
 *
 *   node tools/verify-back-top.mjs
 */

import { createRequire } from 'node:module'
import { mkdtempSync, existsSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-back-top] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-back-top-test-'))
process.on('exit', () => {
	try { rmSync(outDir, { recursive: true, force: true }) } catch {}
})

const outFile = join(outDir, 'back_top_bundle.cjs')
esbuild.buildSync({
	stdin: {
		contents: `export * as bt from './uni_modules/vapor-ui/components/vp-back-top/back-top-logic.ts'`,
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

const { bt } = require(outFile)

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

console.log('\nvp-back-top 回归测试\n')

test('主题、尺寸与形状枚举非法值回退默认', () => {
	assertEq(bt.resolveBackTopType('primary'), 'primary')
	assertEq(bt.resolveBackTopType('dark'), 'dark')
	assertEq(bt.resolveBackTopType('ghost'), 'default')
	assertEq(bt.resolveBackTopSize('small'), 'small')
	assertEq(bt.resolveBackTopSize('large'), 'large')
	assertEq(bt.resolveBackTopSize('xl'), 'medium')
	assertEq(bt.resolveBackTopShape('square'), 'square')
	assertEq(bt.resolveBackTopShape(undefined), 'circle')
})

test('阈值、目标位置、滚动时长与层级归一化', () => {
	assertEq(bt.resolveBackTopOffset(undefined), 400)
	assertEq(bt.resolveBackTopOffset(NaN), 400)
	assertEq(bt.resolveBackTopOffset(0), 0)
	assertEq(bt.resolveBackTopOffset(-120), 0)
	assertEq(bt.resolveBackTopOffset(240.5), 240.5)

	assertEq(bt.resolveBackTopTargetTop(undefined), 0)
	assertEq(bt.resolveBackTopTargetTop(-50), 0)
	assertEq(bt.resolveBackTopTargetTop(120), 120)

	assertEq(bt.resolveBackTopDuration(undefined), 300)
	assertEq(bt.resolveBackTopDuration(0), 0)
	assertEq(bt.resolveBackTopDuration(-100), 0)
	assertEq(bt.resolveBackTopDuration(9999), 3000)
	assertEq(bt.resolveBackTopDuration(450.4), 450)

	assertEq(bt.resolveBackTopZIndex(undefined), 920)
	assertEq(bt.resolveBackTopZIndex(960), 960)
	assertEq(bt.resolveBackTopZIndex(NaN), 920)
})

test('scrollTop 归一化拦截 iOS 下拉负值与非有限值', () => {
	assertEq(bt.normalizeBackTopScrollTop(-32), 0)
	assertEq(bt.normalizeBackTopScrollTop(0), 0)
	assertEq(bt.normalizeBackTopScrollTop(NaN), 0)
	assertEq(bt.normalizeBackTopScrollTop(Infinity), 0)
	assertEq(bt.normalizeBackTopScrollTop(412.345), 412.35)
})

test('偏移量 px / rpx 与可选 left 解析', () => {
	assertEq(bt.parseBackTopPx(20, 16, 375), 20)
	assertEq(bt.parseBackTopPx('32px', 16, 375), 32)
	assertEq(bt.parseBackTopPx('40rpx', 16, 375), 20)
	assertEq(bt.parseBackTopPx('40rpx', 16, 750), 40)
	assertEq(bt.parseBackTopPx(-10, 16, 375), 16)
	assertEq(bt.parseBackTopPx('auto', 16, 375), 16)

	assertEq(bt.parseOptionalBackTopPx('', 375), null)
	assertEq(bt.parseOptionalBackTopPx(undefined, 375), null)
	assertEq(bt.parseOptionalBackTopPx(0, 375), 0)
	assertEq(bt.parseOptionalBackTopPx('0px', 375), 0)
	assertEq(bt.parseOptionalBackTopPx('32rpx', 375), 16)
})

test('显隐判定：自动阈值、受控 visible、内联静态与回顶防闪锁', () => {
	// 固定自动模式
	assertEq(bt.computeBackTopVisible({
		visibleOverride: null,
		fixed: true,
		hasExternalScrollTop: false,
		scrollTop: 399,
		offset: 400,
		scrollBackLocked: false
	}), false)
	assertEq(bt.computeBackTopVisible({
		visibleOverride: null,
		fixed: true,
		hasExternalScrollTop: false,
		scrollTop: 400,
		offset: 400,
		scrollBackLocked: false
	}), true)
	// offset=0 始终可见
	assertEq(bt.computeBackTopVisible({
		visibleOverride: null,
		fixed: true,
		hasExternalScrollTop: false,
		scrollTop: 0,
		offset: 0,
		scrollBackLocked: false
	}), true)
	// 回顶动画锁定期强制隐藏
	assertEq(bt.computeBackTopVisible({
		visibleOverride: null,
		fixed: true,
		hasExternalScrollTop: false,
		scrollTop: 600,
		offset: 400,
		scrollBackLocked: true
	}), false)
	// 显式 visible 优先级最高（覆盖滚动位置与回顶锁）
	assertEq(bt.computeBackTopVisible({
		visibleOverride: true,
		fixed: true,
		hasExternalScrollTop: false,
		scrollTop: 0,
		offset: 400,
		scrollBackLocked: true
	}), true)
	assertEq(bt.computeBackTopVisible({
		visibleOverride: false,
		fixed: true,
		hasExternalScrollTop: false,
		scrollTop: 900,
		offset: 400,
		scrollBackLocked: false
	}), false)
	// 内联模式未传外部 scrollTop 时默认可见，传了 scrollTop 则按阈值判断
	assertEq(bt.computeBackTopVisible({
		visibleOverride: null,
		fixed: false,
		hasExternalScrollTop: false,
		scrollTop: 0,
		offset: 400,
		scrollBackLocked: false
	}), true)
	assertEq(bt.computeBackTopVisible({
		visibleOverride: null,
		fixed: false,
		hasExternalScrollTop: true,
		scrollTop: 100,
		offset: 400,
		scrollBackLocked: false
	}), false)
	assertEq(bt.computeBackTopVisible({
		visibleOverride: null,
		fixed: false,
		hasExternalScrollTop: true,
		scrollTop: 450,
		offset: 400,
		scrollBackLocked: false
	}), true)
})

test('固定外壳定位样式：安全区叠加、阴影留边补偿与左右停靠切换', () => {
	// 内联模式不输出 fixed 样式
	assertEq(bt.buildBackTopWrapStyle({
		fixed: false,
		zIndex: 920,
		rightPx: 16,
		leftPx: null,
		bottomPx: 24,
		safeBottom: 34,
		safeAreaInsetBottom: true
	}), '')

	// 默认右下停靠（bottom = 24 + 34 - 16 = 42, right = 16 - 16 = 0）
	assertEq(bt.buildBackTopWrapStyle({
		fixed: true,
		zIndex: 920,
		rightPx: 16,
		leftPx: null,
		bottomPx: 24,
		safeBottom: 34,
		safeAreaInsetBottom: true
	}), 'z-index: 920; bottom: 42px; right: 0px;')

	// 关闭安全区避让 + 靠左停靠（left = 12 - 16 = -4, bottom = 24 - 16 = 8）
	assertEq(bt.buildBackTopWrapStyle({
		fixed: true,
		zIndex: 950,
		rightPx: 16,
		leftPx: 12,
		bottomPx: 24,
		safeBottom: 34,
		safeAreaInsetBottom: false
	}), 'z-index: 950; bottom: 8px; left: -4px;')
})

test('自定义背景样式：纯色与三参数渐变', () => {
	assertEq(bt.buildBackTopBtnStyle(''), '')
	assertEq(bt.buildBackTopBtnStyle('#107a45'), 'background-color:#107a45; border-color: #107a45;')
	assertEq(
		bt.buildBackTopBtnStyle('linear-gradient(to right, #2563eb, #0ea5e9)'),
		'background-image:linear-gradient(to right, #2563eb, #0ea5e9);background-color:transparent; border-color: transparent;'
	)
})

console.log(`\n通过 ${passed} 项，失败 ${failed} 项\n`)
if (failed > 0) process.exit(1)
