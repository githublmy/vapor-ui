#!/usr/bin/env node
/**
 * vp-waterfall 瀑布流纯逻辑回归测试
 *
 *   node tools/verify-waterfall.mjs
 */

import { createRequire } from 'node:module'
import { mkdtempSync, existsSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-waterfall] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-waterfall-test-'))
process.on('exit', () => {
	try { rmSync(outDir, { recursive: true, force: true }) } catch {}
})

const outFile = join(outDir, 'waterfall_bundle.cjs')
esbuild.buildSync({
	stdin: {
		contents: `export * as wf from './uni_modules/vapor-ui/components/vp-waterfall/waterfall-logic.ts'`,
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

const { wf } = require(outFile)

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

console.log('\nvp-waterfall 回归测试\n')

test('基础参数收敛与枚举解析', () => {
	assertEq(wf.resolveWaterfallColumns(undefined), 2)
	assertEq(wf.resolveWaterfallColumns(0), 1)
	assertEq(wf.resolveWaterfallColumns(10), 6)
	assertEq(wf.resolveWaterfallColumns(3.8), 3)
	assertEq(wf.resolveWaterfallMaxColumns(undefined), 6)
	assertEq(wf.resolveWaterfallMaxColumns(9), 6)
	assertEq(wf.resolveWaterfallMaxColumns(0), 1)
	assertEq(wf.resolveWaterfallMode('auto'), 'auto')
	assertEq(wf.resolveWaterfallMode('measure'), 'measure')
	assertEq(wf.resolveWaterfallMode('order'), 'order')
	assertEq(wf.resolveWaterfallMode('invalid'), 'auto')
	assertEq(wf.resolveWaterfallImageMode('aspectFill'), 'aspectFill')
	assertEq(wf.resolveWaterfallImageMode('unknown'), '')
	assertEq(wf.resolveWaterfallLoadStatus('loading'), 'loading')
	assertEq(wf.resolveWaterfallLoadStatus('bad'), '')
	assertEq(wf.resolveWaterfallAddTime(-5), 0)
	assertEq(wf.resolveWaterfallAddTime(999), 500)
	assertEq(wf.resolveWaterfallAddTime(undefined), 30)
	assertEq(wf.resolveWaterfallSkeletonCount(0), 1)
	assertEq(wf.resolveWaterfallSkeletonCount(50), 20)
	assertEq(wf.resolveWaterfallSkeletonCount(undefined), 6)
})

test('间距与外容器内边距解析（支持 px / rpx / 0 / 二元组）', () => {
	assertEq(wf.resolveWaterfallGapPx(undefined, 375, 10), 10)
	assertEq(wf.resolveWaterfallGapPx(0, 375, 10), 0)
	assertEq(wf.resolveWaterfallGapPx('20rpx', 375, 10), 10)
	assertEq(wf.resolveWaterfallGapPx(-4, 375, 10), 10)
	assertEq(wf.resolveWaterfallMinColumnWidthPx('320rpx', 375), 160)
	assertEq(wf.resolveWaterfallMinColumnWidthPx(0, 375), 0)
	assertEq(wf.resolveWaterfallPadding(12, 375), { top: 12, right: 12, bottom: 12, left: 12 })
	assertEq(wf.resolveWaterfallPadding([8, '24rpx'], 375), { top: 8, right: 12, bottom: 8, left: 12 })
	assertEq(wf.resolveWaterfallPadding('', 375), { top: 0, right: 0, bottom: 0, left: 0 })
})

test('响应式列数与精确单列宽度计算', () => {
	// 固定列数模式
	assertEq(wf.computeWaterfallColumnCount(3, 0, 6, 360, 10), 3)
	// 响应式 minColumnWidth 模式：350px 宽 + 10px 间距 + 最小 160px → floor(360 / 170) = 2 列
	assertEq(wf.computeWaterfallColumnCount(2, 160, 6, 350, 10), 2)
	// 宽屏 720px → floor(730 / 170) = 4 列
	assertEq(wf.computeWaterfallColumnCount(2, 160, 6, 720, 10), 4)
	// 受 maxColumns 上限钳制
	assertEq(wf.computeWaterfallColumnCount(2, 160, 3, 720, 10), 3)
	// 极窄容器至少保底 1 列
	assertEq(wf.computeWaterfallColumnCount(2, 220, 6, 180, 10), 1)
	// 单列宽度扣除全部列间距
	assertEq(wf.computeWaterfallColumnWidth(350, 2, 10), 170)
	assertEq(wf.computeWaterfallColumnWidth(350, 3, 10), 110)
	assertEq(wf.computeWaterfallColumnWidth(0, 2, 10), 0)
})

test('唯一键提取（含点路径、函数）与重复键安全去重', () => {
	const list = [
		{ id: 'a', meta: { code: 101 } },
		{ id: 'a', meta: { code: 102 } },
		{ id: 0, meta: { code: 103 } },
		{ name: 'no-id' }
	]
	assertEq(wf.buildWaterfallKeys(list, 'id'), ['a', 'a__dup_1', '0', '__wf_idx_3'])
	assertEq(wf.buildWaterfallKeys(list, 'meta.code'), ['101', '102', '103', '__wf_idx_3'])
	assertEq(
		wf.buildWaterfallKeys(list, (item, i) => `k-${i}`),
		['k-0', 'k-1', 'k-2', 'k-3']
	)
})

test('媒体比例高度与高度估算（width+height / aspectRatio / height / clamp / estimateHeight）', () => {
	const baseOpts = {
		mode: 'auto',
		widthKey: 'width',
		heightKey: 'height',
		aspectRatioKey: 'aspectRatio',
		extraHeight: 60,
		minImageHeight: 0,
		maxImageHeight: 0
	}
	// width + height：170 * (800 / 400) = 340
	assertEq(wf.computeWaterfallImageHeight({ width: 400, height: 800 }, 170, baseOpts), 340)
	assertEq(wf.estimateWaterfallItemHeight({ width: 400, height: 800 }, 0, 170, baseOpts), {
		height: 400,
		hasHint: true
	})

	// aspectRatio：170 / 0.8 = 212.5
	assertEq(wf.computeWaterfallImageHeight({ aspectRatio: 0.8 }, 170, baseOpts), 212.5)
	assertEq(wf.estimateWaterfallItemHeight({ aspectRatio: 0.8 }, 1, 170, baseOpts), {
		height: 272.5,
		hasHint: true
	})

	// 显式 height（无 width）
	assertEq(wf.computeWaterfallImageHeight({ height: 150 }, 170, baseOpts), 150)

	// 最小 / 最大图片高度钳制
	const clampOpts = { ...baseOpts, minImageHeight: 120, maxImageHeight: 260 }
	assertEq(wf.computeWaterfallImageHeight({ width: 400, height: 1200 }, 170, clampOpts), 260)
	assertEq(wf.computeWaterfallImageHeight({ width: 1000, height: 200 }, 170, clampOpts), 120)

	// 自定义 estimateHeight 优先级高于字段
	const customOpts = {
		...baseOpts,
		estimateHeight: (_item, idx, colW) => colW + idx * 10
	}
	assertEq(wf.estimateWaterfallItemHeight({ height: 999 }, 2, 160, customOpts), {
		height: 180,
		hasHint: true
	})

	// measure 模式始终回退实测
	assertEq(wf.estimateWaterfallItemHeight({ width: 400, height: 600 }, 0, 170, { ...baseOpts, mode: 'measure' }), {
		height: 0,
		hasHint: false
	})

	// 无高度字段时在 auto 模式下优雅回退实测
	assertEq(wf.estimateWaterfallItemHeight({ title: 'plain text card' }, 0, 170, baseOpts), {
		height: 0,
		hasHint: false
	})
})

test('最短列贪心分配：自动补短列、等高优先左侧列、计入 rowGap', () => {
	assertEq(wf.findShortestColumnIndex([200, 180, 180]), 1)
	assertEq(wf.findShortestColumnIndex([100, 100]), 0)

	const list = [
		{ id: '1', height: 240 }, // -> col 0 (240)
		{ id: '2', height: 100 }, // -> col 1 (100)
		{ id: '3', height: 100 }, // -> col 1 (100 + 10 + 100 = 210)
		{ id: '4', height: 120 }, // -> col 1 (210 + 10 + 120 = 340)
		{ id: '5', height: 100 }  // -> col 0 (240 + 10 + 100 = 350)
	]
	const keys = wf.buildWaterfallKeys(list, 'id')
	const state = wf.createEmptyWaterfallState(2)
	const res = wf.distributeWaterfallSync({
		list,
		keys,
		startIndex: 0,
		columns: state.columns,
		heights: state.heights,
		columnWidth: 170,
		rowGapPx: 10,
		options: {
			mode: 'auto',
			widthKey: 'width',
			heightKey: 'height',
			aspectRatioKey: 'aspectRatio',
			extraHeight: 0,
			minImageHeight: 0,
			maxImageHeight: 0
		}
	})
	assertEq(res, { nextIndex: 5, placedCount: 5 })
	assertEq(state.columns[0].map((e) => e.key), ['1', '5'])
	assertEq(state.columns[1].map((e) => e.key), ['2', '3', '4'])
	assertEq(state.heights, [350, 340])
})

test('混合提示数据：auto 模式先同步排布有高度项，遇到无高度项精准停驻交由实测队列', () => {
	const list = [
		{ id: '1', height: 200 },
		{ id: '2', height: 120 },
		{ id: '3', title: '无高度文本卡' },
		{ id: '4', height: 160 }
	]
	const keys = wf.buildWaterfallKeys(list, 'id')
	const state = wf.createEmptyWaterfallState(2)
	const res = wf.distributeWaterfallSync({
		list,
		keys,
		startIndex: 0,
		columns: state.columns,
		heights: state.heights,
		columnWidth: 170,
		rowGapPx: 10,
		options: {
			mode: 'auto',
			widthKey: 'width',
			heightKey: 'height',
			aspectRatioKey: 'aspectRatio',
			extraHeight: 0,
			minImageHeight: 0,
			maxImageHeight: 0
		}
	})
	assertEq(res, { nextIndex: 2, placedCount: 2 })
	assertEq(state.columns[0].map((e) => e.key), ['1'])
	assertEq(state.columns[1].map((e) => e.key), ['2'])
})

test('order 模式按严格左右轮询分配', () => {
	const list = [
		{ id: '1', height: 300 },
		{ id: '2', height: 80 },
		{ id: '3', height: 90 },
		{ id: '4', height: 100 },
		{ id: '5', height: 110 }
	]
	const keys = wf.buildWaterfallKeys(list, 'id')
	const state = wf.createEmptyWaterfallState(3)
	const res = wf.distributeWaterfallSync({
		list,
		keys,
		startIndex: 0,
		columns: state.columns,
		heights: state.heights,
		columnWidth: 110,
		rowGapPx: 8,
		options: {
			mode: 'order',
			widthKey: 'width',
			heightKey: 'height',
			aspectRatioKey: 'aspectRatio',
			extraHeight: 0,
			minImageHeight: 0,
			maxImageHeight: 0
		}
	})
	assertEq(res, { nextIndex: 5, placedCount: 5 })
	assertEq(state.columns[0].map((e) => e.key), ['1', '4'])
	assertEq(state.columns[1].map((e) => e.key), ['2', '5'])
	assertEq(state.columns[2].map((e) => e.key), ['3'])
})

test('增量列表差异判定：empty / noop / append / remove / reset 五分支精准识别', () => {
	assertEq(wf.diffWaterfallList(['1', '2'], []), { kind: 'empty' })
	assertEq(wf.diffWaterfallList([], ['1', '2']), { kind: 'reset' })
	assertEq(wf.diffWaterfallList(['1', '2'], ['1', '2']), { kind: 'noop' })
	assertEq(wf.diffWaterfallList(['1', '2'], ['1', '2', '3', '4']), { kind: 'append', startIndex: 2 })
	const rem = wf.diffWaterfallList(['1', '2', '3', '4'], ['1', '3'])
	assertEq(rem.kind, 'remove')
	assert(rem.removedKeys.has('2') && rem.removedKeys.has('4') && rem.removedKeys.size === 2, '应精准识别被删除键')
	// 乱序或首部插入触发全量重排
	assertEq(wf.diffWaterfallList(['1', '2', '3'], ['3', '2', '1']), { kind: 'reset' })
	assertEq(wf.diffWaterfallList(['1', '2'], ['0', '1', '2']), { kind: 'reset' })
	assertEq(wf.diffWaterfallList(['1', '2', '3'], ['2', '1']), { kind: 'reset' })
})

test('多列交错骨架屏数据生成：总卡片数匹配且覆盖全部列', () => {
	const cols2 = wf.buildWaterfallSkeletonColumns(2, 6)
	assertEq(cols2.length, 2)
	assertEq(cols2[0].length + cols2[1].length, 6)
	assert(cols2[0].length >= 2 && cols2[1].length >= 2, '两列骨架应均衡分布')

	const cols3 = wf.buildWaterfallSkeletonColumns(3, 9)
	assertEq(cols3.length, 3)
	assertEq(cols3[0].length + cols3[1].length + cols3[2].length, 9)
	assert(cols3.every((c) => c.length >= 2), '三列骨架每列均应有占位卡片')
})

console.log(`\n通过 ${passed} 项，失败 ${failed} 项\n`)
if (failed > 0) process.exit(1)
