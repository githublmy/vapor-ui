#!/usr/bin/env node
/**
 * vp-swipe-action 滑动单元格纯逻辑回归测试
 *
 *   node tools/verify-swipe-action.mjs
 */

import { createRequire } from 'node:module'
import { mkdtempSync, existsSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-swipe-action] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-swipe-test-'))
const cleanupOutDir = () => {
	try { rmSync(outDir, { recursive: true, force: true }) } catch {}
}
process.on('exit', cleanupOutDir)

const outFile = join(outDir, 'swipe_bundle.cjs')
esbuild.buildSync({
	stdin: {
		contents: `export * as sw from './uni_modules/vapor-ui/components/vp-swipe-action/swipe-action-logic.ts'`,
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

const { sw } = require(outFile)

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

console.log('\nvp-swipe-action 回归测试\n')

test('枚举与阈值归一化', () => {
	assertEq(sw.resolveSwipeActionType('danger'), 'danger')
	assertEq(sw.resolveSwipeActionType('unknown'), 'info')
	assertEq(sw.resolveSwipeThreshold(0.01), 0.1)
	assertEq(sw.resolveSwipeThreshold(1.5), 0.9)
	assertEq(sw.resolveSwipeThreshold(NaN), 0.35)
})

test('操作按钮总宽度估算：支持默认 72px、数字与 rpx', () => {
	assertEq(sw.estimateActionsWidth([]), 0)
	assertEq(sw.estimateActionsWidth([{ text: '置顶' }, { text: '删除', width: 88 }]), 160)
	assertEq(sw.estimateActionsWidth([{ text: '操作', width: '160rpx' }], 375), 80)
})

test('方向锁检测：死区内返回 none，横向优先与纵向让渡滚动', () => {
	assertEq(sw.detectSwipeLockAxis(3, 2), 'none')
	assertEq(sw.detectSwipeLockAxis(-10, 4), 'horizontal')
	assertEq(sw.detectSwipeLockAxis(4, 10), 'vertical')
	assertEq(sw.detectSwipeLockAxis(8, 8), 'vertical')
})

test('橡皮筋阻尼：无对应侧锁 0，超拉按系数收敛且不超过上限', () => {
	assertEq(sw.applySwipeRubberBand(50, 0, 144), 0)
	assertEq(sw.applySwipeRubberBand(-50, 72, 0), 0)
	assertEq(sw.applySwipeRubberBand(-100, 72, 144), -100)
	const overRight = sw.applySwipeRubberBand(-200, 0, 144)
	assert(overRight < -144 && overRight >= -180, 'expected damped right overpull')
	const hugeOver = sw.applySwipeRubberBand(-1000, 0, 144)
	assertEq(hugeOver, -180)
})

test('松手吸附决策：位移阈值、已展开回拉迟滞与轻扫速度', () => {
	// 初始关闭：左拉超过 35% 打开右侧，未达则回弹关闭
	assertEq(
		sw.settleSwipeStatus({ offset: -60, startStatus: 'close', leftWidth: 0, rightWidth: 144, threshold: 0.35, velocity: 0 }),
		'right'
	)
	assertEq(
		sw.settleSwipeStatus({ offset: -30, startStatus: 'close', leftWidth: 0, rightWidth: 144, threshold: 0.35, velocity: 0 }),
		'close'
	)
	// 轻扫速度顺势展开与回甩关闭
	assertEq(
		sw.settleSwipeStatus({ offset: -12, startStatus: 'close', leftWidth: 0, rightWidth: 144, threshold: 0.35, velocity: -0.6 }),
		'right'
	)
	assertEq(
		sw.settleSwipeStatus({ offset: -120, startStatus: 'right', leftWidth: 0, rightWidth: 144, threshold: 0.35, velocity: 0.6 }),
		'close'
	)
	// 已展开状态回拉未过 35% 仍维持展开
	assertEq(
		sw.settleSwipeStatus({ offset: -110, startStatus: 'right', leftWidth: 0, rightWidth: 144, threshold: 0.35, velocity: 0 }),
		'right'
	)
	// 左侧展开决策
	assertEq(
		sw.settleSwipeStatus({ offset: 40, startStatus: 'close', leftWidth: 72, rightWidth: 0, threshold: 0.35, velocity: 0 }),
		'left'
	)
})

test('底槽跟手推入偏移：关闭隐于边界，完全展开归零落在布局框内', () => {
	assertEq(sw.resolveSideRevealOffset('right', 0, 144), 144)
	assertEq(sw.resolveSideRevealOffset('right', -72, 144), 72)
	assertEq(sw.resolveSideRevealOffset('right', -144, 144), 0)
	assertEq(sw.resolveSideRevealOffset('right', -160, 144), 0)

	assertEq(sw.resolveSideRevealOffset('left', 0, 72), -72)
	assertEq(sw.resolveSideRevealOffset('left', 36, 72), -36)
	assertEq(sw.resolveSideRevealOffset('left', 72, 72), 0)
	assertEq(sw.resolveSideRevealOffset('left', 90, 72), 0)
})

console.log(`\n总计 ${passed + failed} 项：${passed} 通过，${failed} 失败\n`)
if (failed > 0) process.exit(1)
