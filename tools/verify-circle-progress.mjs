#!/usr/bin/env node
/**
 * vp-circle-progress 环形进度条纯逻辑回归测试
 *
 *   node tools/verify-circle-progress.mjs
 *
 * 覆盖：uni_modules/vapor-ui/components/vp-circle-progress/circle-progress-logic.ts
 * 的尺寸与线宽归一化、半径上限钳制、Canvas 弧度几何、视图降级双半圆角度、
 * easeOutCubic 插值动画及浅/深色配色决策。
 */

import { createRequire } from 'node:module'
import { mkdtempSync, existsSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-circle-progress] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-cp-test-'))
const cleanupOutDir = () => {
	try {
		rmSync(outDir, { recursive: true, force: true })
	} catch {}
}
process.on('exit', cleanupOutDir)

const outFile = join(outDir, 'cp_bundle.cjs')
esbuild.buildSync({
	entryPoints: [join(root, 'uni_modules/vapor-ui/components/vp-circle-progress/circle-progress-logic.ts')],
	bundle: true,
	platform: 'node',
	format: 'cjs',
	target: 'node18',
	nodePaths: [join(root, 'docs/node_modules')],
	logLevel: 'warning',
	outfile: outFile
})

const cp = require(outFile)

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
function assertClose(actual, expected, eps, msg) {
	if (Math.abs(actual - expected) > eps) {
		throw new Error(`${msg || 'close mismatch'}: expected ~${expected}, got ${actual}`)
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

console.log('\nvp-circle-progress 环形进度条回归测试\n')

test('百分比与端点归一化：边界钳制与非法输入兜底', () => {
	assertEq(cp.normalizeCirclePercentage(-10), 0)
	assertEq(cp.normalizeCirclePercentage(150), 100)
	assertEq(cp.normalizeCirclePercentage(NaN), 0)
	assertEq(cp.normalizeCirclePercentage(Infinity), 0)
	assertEq(cp.normalizeCirclePercentage(42.5), 42.5)

	assertEq(cp.resolveCircleLineCap('butt'), 'butt')
	assertEq(cp.resolveCircleLineCap('round'), 'round')
	assertEq(cp.resolveCircleLineCap('square'), 'round')
})

test('直径与线宽 CSS 归一化：支持 px / rpx，禁用 0 / 负数 / 百分比', () => {
	assertEq(cp.normalizeCircleDiameter(160), '160px')
	assertEq(cp.normalizeCircleDiameter('240rpx'), '240rpx')
	assertEq(cp.normalizeCircleDiameter('50%'), '120px')
	assertEq(cp.normalizeCircleDiameter(0), '120px')
	assertEq(cp.normalizeCircleStrokeCss(10), '10px')
	assertEq(cp.normalizeCircleStrokeCss('10%'), '6px')
})

test('resolveCircleMetrics：布局实测优先与线宽不超过半径上限钳制', () => {
	const m1 = cp.resolveCircleMetrics('240rpx', '16rpx', 375, 0)
	assertEq(m1.logicalSize, 120)
	assertEq(m1.strokePx, 8)
	assertEq(m1.fromLayout, false)

	// 实测尺寸覆盖估算，且超大线宽钳制到 logicalSize / 2
	const m2 = cp.resolveCircleMetrics('120px', '90px', 375, 100)
	assertEq(m2.logicalSize, 100)
	assertEq(m2.strokePx, 50)
	assertEq(m2.fromLayout, true)

	assertEq(cp.resolveFallbackStrokeCss('80px', '60px', 375), '40px')
	assertEq(cp.resolveFallbackStrokeCss('80px', '8px', 375), '8px')
})

test('computeCircleArcGeometry：12 点钟起笔、0.5px 抗锯齿内收与 100% 强制 butt', () => {
	const g50 = cp.computeCircleArcGeometry(120, 6, 50, 'round')
	assertEq(g50.cx, 60)
	assertEq(g50.cy, 60)
	assertClose(g50.radius, 56.5, 1e-6)
	assertClose(g50.startAngle, -Math.PI / 2, 1e-6)
	assertClose(g50.endAngle, Math.PI / 2, 1e-6)
	assertEq(g50.lineCap, 'round')

	const g100 = cp.computeCircleArcGeometry(120, 6, 100, 'round')
	assertClose(g100.endAngle, Math.PI * 1.5, 1e-6)
	assertEq(g100.lineCap, 'butt', '100% full circle must force butt cap')

	// 极小尺寸半径兜底 >= 0.5
	const gTiny = cp.computeCircleArcGeometry(2, 2, 25, 'butt')
	assertEq(gTiny.radius, 0.5)
})

test('computeFallbackRingAngles：跨 50% 双半圆旋转角度连续性', () => {
	const a0 = cp.computeFallbackRingAngles(0)
	assertEq(a0.rightDeg, -135)
	assertEq(a0.leftDeg, -135)

	const a50 = cp.computeFallbackRingAngles(50)
	assertEq(a50.rightDeg, 45)
	assertEq(a50.leftDeg, -135)

	const a75 = cp.computeFallbackRingAngles(75)
	assertEq(a75.rightDeg, 45)
	assertEq(a75.leftDeg, -45)

	const a100 = cp.computeFallbackRingAngles(100)
	assertEq(a100.rightDeg, 45)
	assertEq(a100.leftDeg, 45)
})

test('resolveCircleDuration 与 easeOutCubic 插值动画', () => {
	assertEq(cp.resolveCircleDuration(300, false), 300)
	assertEq(cp.resolveCircleDuration(300, true), 0, 'reduced motion disables animation')
	assertEq(cp.resolveCircleDuration(0, false), 0)
	assertEq(cp.resolveCircleDuration(-50, false), 0)
	assertEq(cp.resolveCircleDuration(NaN, false), 300)

	assertEq(cp.interpolateCirclePercent(10, 90, 0, 300), 10)
	assertEq(cp.interpolateCirclePercent(10, 90, 300, 300), 90)
	assertEq(cp.interpolateCirclePercent(10, 90, 400, 300), 90)
	// t = 0.5 时 easeOutCubic(0.5) = 1 - 0.125 = 0.875 → 10 + 80 * 0.875 = 80
	assertClose(cp.interpolateCirclePercent(10, 90, 150, 300), 80, 1e-6)
	// 支持回退（目标小于起点）
	assertClose(cp.interpolateCirclePercent(80, 20, 150, 300), 27.5, 1e-6)
})

test('resolveCircleColors：优先级（prop > CSS 变量 > 浅深色主题默认令牌）', () => {
	const lightDefault = cp.resolveCircleColors({
		color: '', trackColor: '', cssColor: '', cssTrackColor: '', isDark: false
	})
	assertEq(lightDefault.activeColor, cp.DEFAULT_CIRCLE_COLOR_LIGHT)
	assertEq(lightDefault.trackColor, cp.DEFAULT_CIRCLE_TRACK_LIGHT)

	const darkDefault = cp.resolveCircleColors({
		color: '', trackColor: '', cssColor: '', cssTrackColor: '', isDark: true
	})
	assertEq(darkDefault.activeColor, cp.DEFAULT_CIRCLE_COLOR_DARK)
	assertEq(darkDefault.trackColor, cp.DEFAULT_CIRCLE_TRACK_DARK)

	const fromCss = cp.resolveCircleColors({
		color: '', trackColor: '', cssColor: '#10b981', cssTrackColor: '#e5e7eb', isDark: false
	})
	assertEq(fromCss.activeColor, '#10b981')
	assertEq(fromCss.trackColor, '#e5e7eb')

	const fromProp = cp.resolveCircleColors({
		color: ' #f43f5e ', trackColor: ' #111 ', cssColor: '#10b981', cssTrackColor: '#e5e7eb', isDark: true
	})
	assertEq(fromProp.activeColor, '#f43f5e')
	assertEq(fromProp.trackColor, '#111')
})

console.log(`\n${passed} / ${passed + failed} passed\n`)
if (failed > 0) {
	process.exit(1)
}
