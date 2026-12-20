#!/usr/bin/env node
/**
 * vp-drag-cell 可拖拽排序单元格纯逻辑与蒸汽模式静态合规回归测试
 *
 *   node tools/verify-drag-cell.mjs
 *
 * 覆盖：
 *   1. 列数、长按延迟、激活缩放、动画时长、删除栏高度、层级基数归一化；
 *   2. 恒等顺序、预览顺序、提交重排与删除数组运算（不污染原数组）；
 *   3. 外部列表浅比较判等；
 *   4. 网格行列中心缓存、最近轴查找、网格悬停索引推导（含末行不满钳制）；
 *   5. 流式标签悬停索引二维欧氏距离推导；
 *   6. 缩放矩形计算、底部删除栏命中判定（含 Web windowTop 与底部安全区）；
 *   7. 长按抖动取消阈值判定；
 *   8. 网格百分比宽度、容器锁定高度、删除栏、App 删除代理浮层与子项多态样式拼装；
 *   9. 蒸汽模式 SCSS 与模板静态合规检查。
 */

import { createRequire } from 'node:module'
import { mkdtempSync, existsSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-drag-cell] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-drag-cell-test-'))
const cleanupOutDir = () => {
	try {
		rmSync(outDir, { recursive: true, force: true })
	} catch {}
}
process.on('exit', cleanupOutDir)

const entryCode = `
export * as dc from './uni_modules/vapor-ui/components/vp-drag-cell/drag-cell-logic.ts'
`
const outFile = join(outDir, 'drag_cell_bundle.cjs')

esbuild.buildSync({
	stdin: {
		contents: entryCode,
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

const { dc } = require(outFile)

let passed = 0
let failed = 0
const failures = []

function test(name, fn) {
	try {
		fn()
		passed++
	} catch (err) {
		failed++
		failures.push({ name, message: err && err.message ? err.message : String(err) })
	}
}

function assert(cond, msg = 'assertion failed') {
	if (!cond) throw new Error(msg)
}

function assertEq(actual, expected, msg = '') {
	const a = JSON.stringify(actual)
	const e = JSON.stringify(expected)
	if (a !== e) {
		throw new Error(`${msg ? msg + '：' : ''}期望 ${e}，实际 ${a}`)
	}
}

// ==================== 1. 参数归一化 ====================

test('column 与基础数值入参归一化', () => {
	assertEq(dc.normalizeColumnCount(0), 0)
	assertEq(dc.normalizeColumnCount(-2), 0)
	assertEq(dc.normalizeColumnCount(3.9), 3)
	assertEq(dc.normalizeColumnCount('4'), 4)
	assertEq(dc.normalizeColumnCount(' 2.6 '), 2)
	assertEq(dc.normalizeColumnCount('abc'), 0)
	assertEq(dc.normalizeColumnCount(null), 0)

	assertEq(dc.normalizeLongPressDuration(undefined), 350)
	assertEq(dc.normalizeLongPressDuration(-10), 350)
	assertEq(dc.normalizeLongPressDuration(0), 0)
	assertEq(dc.normalizeLongPressDuration(260.4), 260)

	assertEq(dc.normalizeActiveScale(null, false), 1.12)
	assertEq(dc.normalizeActiveScale(null, true), 1)
	assertEq(dc.normalizeActiveScale(1.05, true), 1.05)
	assertEq(dc.normalizeActiveScale(0.2, false), 0.5)
	assertEq(dc.normalizeActiveScale(3.5, false), 2)

	assertEq(dc.normalizeTransitionDuration(undefined), 200)
	assertEq(dc.normalizeTransitionDuration(0), 0)
	assertEq(dc.normalizeTransitionDuration(150), 150)

	assertEq(dc.normalizeDeleteBarHeight(undefined), 56)
	assertEq(dc.normalizeDeleteBarHeight(20), 40)
	assertEq(dc.normalizeDeleteBarHeight(72), 72)

	assertEq(dc.normalizeDragCellZIndex(undefined), 920)
	assertEq(dc.normalizeDragCellZIndex(0), 920)
	assertEq(dc.normalizeDragCellZIndex(1050.8), 1050)
})

// ==================== 2. 顺序与不可变数组操作 ====================

test('预览顺序生成、重排与删除不污染原数组', () => {
	assertEq(dc.createIdentityOrder(4), [0, 1, 2, 3])
	assertEq(dc.createIdentityOrder(0), [])

	assertEq(dc.buildPreviewOrder(4, 0, 2), [1, 2, 0, 3])
	assertEq(dc.buildPreviewOrder(4, 3, 1), [0, 3, 1, 2])
	assertEq(dc.buildPreviewOrder(4, 1, 1), [0, 1, 2, 3])
	assertEq(dc.buildPreviewOrder(4, -1, 2), [0, 1, 2, 3])

	const origin = ['A', 'B', 'C', 'D']
	const reordered = dc.applyListReorder(origin, 0, 2)
	assertEq(reordered, ['B', 'C', 'A', 'D'])
	assertEq(origin, ['A', 'B', 'C', 'D'])

	const deleted = dc.applyListDelete(origin, 1)
	assertEq(deleted, ['A', 'C', 'D'])
	assertEq(origin, ['A', 'B', 'C', 'D'])
	assertEq(dc.applyListDelete(origin, 10), ['A', 'B', 'C', 'D'])
})

test('浅比较列表判等', () => {
	const item = { id: 1 }
	assertEq(dc.isSameListShallow([item, 'b'], [item, 'b']), true)
	assertEq(dc.isSameListShallow([item, 'b'], [item, 'c']), false)
	assertEq(dc.isSameListShallow([item], [item, 'b']), false)
	assertEq(dc.isSameListShallow(null, []), false)
})

// ==================== 3. 网格与流式碰撞推导 ====================

test('网格行列中心缓存与悬停索引计算（含末行不满钳制）', () => {
	// 3 列 5 项（第 1 行 3 项，第 2 行 2 项）
	const layouts = [
		{ left: 0, pageTop: 0, width: 100, height: 80, centerX: 50, centerY: 40 },
		{ left: 100, pageTop: 0, width: 100, height: 80, centerX: 150, centerY: 40 },
		{ left: 200, pageTop: 0, width: 100, height: 80, centerX: 250, centerY: 40 },
		{ left: 0, pageTop: 80, width: 100, height: 80, centerX: 50, centerY: 120 },
		{ left: 100, pageTop: 80, width: 100, height: 80, centerX: 150, centerY: 120 }
	]
	const axis = dc.computeGridAxisCenters(layouts, 3)
	assertEq(axis.columnCenters, [50, 150, 250])
	assertEq(axis.rowCenters, [40, 120])

	// 命中第 1 行第 2 列（索引 1）
	assertEq(dc.computeGridHoverIndex(148, 35, 5, 3, axis.columnCenters, axis.rowCenters, 0), 1)
	// 命中第 2 行第 3 列空位 -> 钳制到末项索引 4
	assertEq(dc.computeGridHoverIndex(260, 125, 5, 3, axis.columnCenters, axis.rowCenters, 0), 4)
	// 命中第 2 行第 1 列（索引 3）
	assertEq(dc.computeGridHoverIndex(40, 118, 5, 3, axis.columnCenters, axis.rowCenters, 0), 3)
})

test('流式布局悬停索引按二维最近中心查找', () => {
	const layouts = [
		{ left: 0, pageTop: 0, width: 70, height: 32, centerX: 35, centerY: 16 },
		{ left: 80, pageTop: 0, width: 90, height: 32, centerX: 125, centerY: 16 },
		{ left: 0, pageTop: 42, width: 110, height: 32, centerX: 55, centerY: 58 }
	]
	assertEq(dc.computeFlowHoverIndex(120, 20, layouts, 0), 1)
	assertEq(dc.computeFlowHoverIndex(60, 56, layouts, 0), 2)
	assertEq(dc.computeFlowHoverIndex(10, 10, layouts, 2), 0)
})

// ==================== 4. 缩放矩形、删除区与取消阈值 ====================

test('缩放矩形与底部删除栏命中判定（含 Web windowTop 与底部安全区）', () => {
	const rect1 = dc.computeScaledDragRect(10, 20, 100, 50, 1)
	assertEq(rect1, { left: 10, top: 20, width: 100, height: 50, right: 110, bottom: 70 })

	const rectScaled = dc.computeScaledDragRect(10, 20, 100, 50, 1.2)
	assertEq(Math.round(rectScaled.left), 0)
	assertEq(Math.round(rectScaled.right), 120)
	assertEq(Math.round(rectScaled.top), 15)
	assertEq(Math.round(rectScaled.bottom), 75)

	// windowHeight = 800, deleteBarHeight = 56, safeBottom = 34 -> barTop = 710
	assertEq(dc.isOverDeleteZone({ left: 0, top: 640, width: 100, height: 60, right: 100, bottom: 700 }, 0, 800, 56, 34), false)
	assertEq(dc.isOverDeleteZone({ left: 0, top: 660, width: 100, height: 60, right: 100, bottom: 720 }, 0, 800, 56, 34), true)
	// Web windowTop = 44：bottom 750 减去 44 = 706 < 710 -> 未命中
	assertEq(dc.isOverDeleteZone({ left: 0, top: 690, width: 100, height: 60, right: 100, bottom: 750 }, 44, 800, 56, 34), false)
	assertEq(dc.isOverDeleteZone({ left: 0, top: 700, width: 100, height: 60, right: 100, bottom: 760 }, 44, 800, 56, 34), true)
})

test('长按等待期手指位移取消阈值', () => {
	assertEq(dc.shouldCancelPendingPress(100, 100, 106, 108, 10), false) // 6^2+8^2 = 100 == 10^2
	assertEq(dc.shouldCancelPendingPress(100, 100, 107, 108, 10), true) // 113 > 100
})

// ==================== 5. 样式拼装 ====================

test('列宽、容器锁定高度、删除栏、代理层与单元项多态样式', () => {
	assertEq(dc.formatColumnWidthPercent(0), 'auto')
	assertEq(dc.formatColumnWidthPercent(1), '100%')
	assertEq(dc.formatColumnWidthPercent(2), '50%')
	assertEq(dc.formatColumnWidthPercent(3), '33.333333%')
	assertEq(dc.formatColumnWidthPercent(4), '25%')

	assertEq(dc.buildAppendStyle(3), 'width: 33.333333%;')
	assertEq(dc.buildAppendStyle(0), 'width: auto;')

	const containerLayout = { left: 16, pageTop: 100, width: 300, height: 160 }
	assertEq(dc.buildContainerStyle(false, containerLayout), '')
	assertEq(dc.buildContainerStyle(true, containerLayout), 'height: 160px;')

	assertEq(dc.buildDeleteBarStyle(56, 34, 920), 'height: 90px; padding-bottom: 34px; z-index: 920;')

	const layouts = [
		{ left: 16, pageTop: 100, width: 100, height: 80, centerX: 66, centerY: 140 },
		{ left: 116, pageTop: 100, width: 100, height: 80, centerX: 166, centerY: 140 }
	]

	// 1) 空闲态网格项
	const idleStyle = dc.buildDragItemStyle({
		index: 0,
		columns: 2,
		dragging: false,
		settling: false,
		activeIndex: -1,
		showClose: false,
		useDeleteProxy: false,
		disableTransition: false,
		transitionDuration: 200,
		containerLayout,
		layouts,
		itemIds: [10, 11],
		previewItemIds: [10, 11],
		activeViewLeft: 0,
		activeViewTop: 0,
		dragOffsetX: 0,
		dragOffsetY: 0,
		activeScale: 1.12,
		zIndex: 920
	})
	assert(idleStyle.includes('width: 50%;'), '空闲态应保持列宽百分比')
	assert(idleStyle.includes('transition-duration: 0ms;'), '空闲态非激活项不应残留过渡时长')

	// 2) 拖拽中非激活项预览位移（原索引 1 移动到 0 -> deltaX = -100）
	const siblingStyle = dc.buildDragItemStyle({
		index: 1,
		columns: 2,
		dragging: true,
		settling: false,
		activeIndex: 0,
		showClose: false,
		useDeleteProxy: false,
		disableTransition: false,
		transitionDuration: 200,
		containerLayout,
		layouts,
		itemIds: [10, 11],
		previewItemIds: [11, 10],
		activeViewLeft: 16,
		activeViewTop: 100,
		dragOffsetX: 80,
		dragOffsetY: 5,
		activeScale: 1.12,
		zIndex: 920
	})
	assert(siblingStyle.includes('position: absolute; left: 100px; top: 0px;'), '兄弟项应锁定相对容器基准坐标')
	assert(siblingStyle.includes('translateX(-100px) translateY(0px)'), '兄弟项应平滑位移到目标槽位')
	assert(siblingStyle.includes('transition-duration: 200ms;'), '兄弟项应启用位移动画')

	// 3) 开启 showClose + App 代理模式时原节点透明占位 + 代理层 fixed 跟随
	const placeholderStyle = dc.buildDragItemStyle({
		index: 0,
		columns: 2,
		dragging: true,
		settling: false,
		activeIndex: 0,
		showClose: true,
		useDeleteProxy: true,
		disableTransition: false,
		transitionDuration: 200,
		containerLayout,
		layouts,
		itemIds: [10, 11],
		previewItemIds: [10, 11],
		activeViewLeft: 16,
		activeViewTop: 100,
		dragOffsetX: 12,
		dragOffsetY: 220,
		activeScale: 1.12,
		zIndex: 920
	})
	assert(placeholderStyle.includes('position: absolute;') && placeholderStyle.includes('opacity: 0;'), 'App 删除代理模式原节点应透明占位')

	const proxyStyle = dc.buildDeleteProxyStyle({
		visible: true,
		sourceLayout: layouts[0],
		activeViewLeft: 16,
		activeViewTop: 100,
		dragOffsetX: 12,
		dragOffsetY: 220,
		activeScale: 1.12,
		zIndex: 920,
		overDeleteBar: true
	})
	assert(proxyStyle.includes('position: fixed; left: 16px; top: 100px;'), '代理层应使用 fixed 锚定视口')
	assert(proxyStyle.includes('z-index: 930;'), '代理层层级应高于底部删除栏')
	assert(proxyStyle.includes('opacity: 0.72;'), '悬停底部删除栏时代理层应半透明透显删除文案')
	assert(proxyStyle.includes('translateX(12px) translateY(220px) scale(1.12)'), '代理层应应用拖拽偏移与放大')
})

// ==================== 6. 蒸汽模式静态合规检查 ====================

test('vp-drag-cell SCSS 与模板符合蒸汽模式硬性约束', () => {
	const rawScss = readFileSync(join(root, 'uni_modules/vapor-ui/components/vp-drag-cell/index.scss'), 'utf8')
	const scss = rawScss.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')
	const uvue = readFileSync(join(root, 'uni_modules/vapor-ui/components/vp-drag-cell/vp-drag-cell.uvue'), 'utf8')

	// 禁止关系选择器、伪类/伪元素、calc()、嵌套 var()
	assert(!/::(before|after|placeholder)/i.test(scss), 'SCSS 不得包含伪元素')
	assert(!/:(active|hover|focus|first-child|last-child|nth-child)/i.test(scss), 'SCSS 不得包含不支持的伪类')
	assert(!/\bcalc\s*\(/i.test(scss), 'SCSS 不得使用 calc()')
	assert(!/var\([^)]*var\(/i.test(scss), 'SCSS 不得包含嵌套 var()')
	assert(!/<style[^>]*scoped/i.test(uvue), 'uvue 模板不得使用 scoped 样式')
	assert(!/\breactive\s*\(/.test(uvue), '蒸汽模式脚本统一使用 ref 而非 reactive')
	assert(uvue.includes('externalClasses'), '组件需声明 externalClasses')
	assert(uvue.includes('useLocale'), '组件需接入国际化 useLocale')
	assert(!uvue.includes('lockPageScroll'), 'Web 端禁止锁 html overflow 避免拖拽时页面回顶')
})

console.log('\nvp-drag-cell 回归测试\n')
if (failures.length > 0) {
	for (const f of failures) {
		console.error(`  ✗ ${f.name}\n    ${f.message}`)
	}
	console.error(`\n${passed} / ${passed + failed} passed, ${failed} failed\n`)
	process.exit(1)
} else {
	console.log(`  ✓ ${passed} / ${passed} passed\n`)
}
