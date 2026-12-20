#!/usr/bin/env node
/**
 * vp-fab 悬浮按钮纯逻辑与蒸汽模式静态合规回归测试
 *
 *   node tools/verify-fab.mjs
 *
 * 覆盖：
 *   1. 枚举与基础入参归一化（type、variant、size、shape、position、dragAxis、magnetic、direction、zIndex）；
 *   2. 像素与 rpx 长度解析、视口快照归一化；
 *   3. 徽标格式化（max+ 截断、0/负数隐藏、短文本保留）与红点优先级；
 *   4. 安全区边界矩形计算、坐标钳制与极窄视口居中退化；
 *   5. 四角初始坐标计算（叠加安全区与额外 topInset/bottomInset）；
 *   6. 拖拽轴向约束（all / x / y）与磁吸贴边落点（x / y / none）；
 *   7. 菜单智能象限展开方向与子项内侧标签方位推导；
 *   8. 固定锚点样式、平级 fixed 菜单对齐样式与纯色/渐变自定义背景样式拼装；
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
	console.error('[verify-fab] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-fab-test-'))
const cleanupOutDir = () => {
	try {
		rmSync(outDir, { recursive: true, force: true })
	} catch {}
}
process.on('exit', cleanupOutDir)

const entryCode = `
export * as fab from './uni_modules/vapor-ui/components/vp-fab/fab-logic.ts'
`
const outFile = join(outDir, 'fab_bundle.cjs')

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

const { fab } = require(outFile)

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

// ==================== 1. 基础入参归一化 ====================

test('枚举与 zIndex 归一化', () => {
	assertEq(fab.resolveFabType('primary'), 'primary')
	assertEq(fab.resolveFabType('default'), 'default')
	assertEq(fab.resolveFabType('danger'), 'danger')
	assertEq(fab.resolveFabType('invalid'), 'primary')

	assertEq(fab.resolveFabVariant('solid'), 'solid')
	assertEq(fab.resolveFabVariant('soft'), 'soft')
	assertEq(fab.resolveFabVariant('plain'), 'plain')
	assertEq(fab.resolveFabVariant('dashed'), 'solid')

	assertEq(fab.resolveFabSize('small'), 'small')
	assertEq(fab.resolveFabSize('large'), 'large')
	assertEq(fab.resolveFabSize('xl'), 'medium')

	assertEq(fab.resolveFabShape('circle'), 'circle')
	assertEq(fab.resolveFabShape('square'), 'square')
	assertEq(fab.resolveFabShape('pill'), 'circle')

	assertEq(fab.resolveFabPosition('left-top'), 'left-top')
	assertEq(fab.resolveFabPosition('right-bottom'), 'right-bottom')
	assertEq(fab.resolveFabPosition('center'), 'right-bottom')

	assertEq(fab.resolveFabDragAxis('x'), 'x')
	assertEq(fab.resolveFabDragAxis('y'), 'y')
	assertEq(fab.resolveFabDragAxis('all'), 'all')
	assertEq(fab.resolveFabDragAxis('z'), 'all')

	assertEq(fab.resolveFabMagnetic('x'), 'x')
	assertEq(fab.resolveFabMagnetic('y'), 'y')
	assertEq(fab.resolveFabMagnetic('none'), 'none')
	assertEq(fab.resolveFabMagnetic('both'), 'x')

	assertEq(fab.resolveFabDirection('auto'), 'auto')
	assertEq(fab.resolveFabDirection('left'), 'left')
	assertEq(fab.resolveFabDirection('up'), 'auto')

	assertEq(fab.resolveFabZIndex(960), 960)
	assertEq(fab.resolveFabZIndex(920.4), 920)
	assertEq(fab.resolveFabZIndex(NaN), 920)
	assertEq(fab.resolveFabZIndex(undefined), 920)
})

// ==================== 2. 长度解析与视口快照 ====================

test('parseFabPx 与 normalizeFabViewport', () => {
	assertEq(fab.parseFabPx(24, 16, 375), 24)
	assertEq(fab.parseFabPx('24px', 16, 375), 24)
	assertEq(fab.parseFabPx('32rpx', 16, 375), 16)
	assertEq(fab.parseFabPx('32rpx', 16, 750), 32)
	assertEq(fab.parseFabPx(-5, 16, 375), 16)
	assertEq(fab.parseFabPx('bad', 16, 375), 16)

	assertEq(fab.normalizeFabViewport(null), {
		windowWidth: 375,
		windowHeight: 667,
		safeTop: 0,
		safeBottom: 0
	})
	assertEq(fab.normalizeFabViewport({ windowWidth: 390, windowHeight: 844, safeTop: 47, safeBottom: 34 }), {
		windowWidth: 390,
		windowHeight: 844,
		safeTop: 47,
		safeBottom: 34
	})
})

// ==================== 3. 徽标与小红点 ====================

test('formatFabBadge 与 shouldShowFabDot', () => {
	assertEq(fab.formatFabBadge(0), '')
	assertEq(fab.formatFabBadge(-2), '')
	assertEq(fab.formatFabBadge(5), '5')
	assertEq(fab.formatFabBadge(100, 99), '99+')
	assertEq(fab.formatFabBadge(120, 0), '120')
	assertEq(fab.formatFabBadge('NEW'), 'NEW')
	assertEq(fab.formatFabBadge('  '), '')

	assertEq(fab.shouldShowFabDot(true, ''), true)
	assertEq(fab.shouldShowFabDot(true, '5'), false, '有效 badge 优先于 dot')
	assertEq(fab.shouldShowFabDot(false, ''), false)
})

// ==================== 4. 安全边界与四角初始位置 ====================

test('computeFabBounds 与 clampFabPoint', () => {
	const vp = { windowWidth: 390, windowHeight: 844, safeTop: 47, safeBottom: 34 }
	const bounds = fab.computeFabBounds({
		viewport: vp,
		buttonWidth: 52,
		buttonHeight: 52,
		gap: 16,
		safeAreaInsetTop: true,
		safeAreaInsetBottom: true,
		topInset: 44,
		bottomInset: 50
	})
	assertEq(bounds, {
		minX: 16,
		maxX: 322,
		minY: 107,
		maxY: 692
	})

	assertEq(fab.clampFabPoint(-20, 999, bounds), { x: 16, y: 692 })
	assertEq(fab.clampFabPoint(500, 20, bounds), { x: 322, y: 107 })

	// 极窄视口：min > max 时自动退化为居中单点，不出现非法区间
	const tight = fab.computeFabBounds({
		viewport: { windowWidth: 60, windowHeight: 60, safeTop: 0, safeBottom: 0 },
		buttonWidth: 52,
		buttonHeight: 52,
		gap: 16,
		safeAreaInsetTop: false,
		safeAreaInsetBottom: false,
		topInset: 0,
		bottomInset: 0
	})
	assertEq(tight.minX, 4)
	assertEq(tight.maxX, 4)
})

test('computeInitialFabPosition 四角定位叠加安全区', () => {
	const vp = { windowWidth: 390, windowHeight: 844, safeTop: 44, safeBottom: 34 }
	const rb = fab.computeInitialFabPosition({
		position: 'right-bottom',
		viewport: vp,
		buttonWidth: 52,
		buttonHeight: 52,
		offsetX: 16,
		offsetY: 24,
		safeAreaInsetTop: true,
		safeAreaInsetBottom: true,
		topInset: 0,
		bottomInset: 50
	})
	assertEq(rb, { x: 322, y: 684, side: 'right' })

	const lt = fab.computeInitialFabPosition({
		position: 'left-top',
		viewport: vp,
		buttonWidth: 52,
		buttonHeight: 52,
		offsetX: 16,
		offsetY: 20,
		safeAreaInsetTop: true,
		safeAreaInsetBottom: true,
		topInset: 44,
		bottomInset: 0
	})
	assertEq(lt, { x: 16, y: 108, side: 'left' })
})

// ==================== 5. 拖拽位移与磁吸贴边 ====================

test('applyFabDragDelta 轴向约束与边界钳制', () => {
	const vp = { windowWidth: 390, windowHeight: 844, safeTop: 0, safeBottom: 0 }
	const bounds = { minX: 16, maxX: 322, minY: 16, maxY: 776 }

	const allMove = fab.applyFabDragDelta({
		startX: 300,
		startY: 600,
		deltaX: -200,
		deltaY: -100,
		dragAxis: 'all',
		bounds,
		buttonWidth: 52,
		viewport: vp
	})
	assertEq(allMove, { x: 100, y: 500, side: 'left' })

	const yOnly = fab.applyFabDragDelta({
		startX: 322,
		startY: 600,
		deltaX: -200,
		deltaY: -120,
		dragAxis: 'y',
		bounds,
		buttonWidth: 52,
		viewport: vp
	})
	assertEq(yOnly, { x: 322, y: 480, side: 'right' })

	const xOnly = fab.applyFabDragDelta({
		startX: 100,
		startY: 500,
		deltaX: 80,
		deltaY: -150,
		dragAxis: 'x',
		bounds,
		buttonWidth: 52,
		viewport: vp
	})
	assertEq(xOnly, { x: 180, y: 500, side: 'right' })
})

test('snapFabPosition 磁吸 x / y / none', () => {
	const vp = { windowWidth: 390, windowHeight: 844, safeTop: 0, safeBottom: 0 }
	const bounds = { minX: 16, maxX: 322, minY: 60, maxY: 740 }

	// 偏左吸附左边缘
	assertEq(
		fab.snapFabPosition({ x: 120, y: 400, magnetic: 'x', bounds, buttonWidth: 52, buttonHeight: 52, viewport: vp }),
		{ x: 16, y: 400, side: 'left' }
	)
	// 偏右吸附右边缘
	assertEq(
		fab.snapFabPosition({ x: 220, y: 400, magnetic: 'x', bounds, buttonWidth: 52, buttonHeight: 52, viewport: vp }),
		{ x: 322, y: 400, side: 'right' }
	)
	// 偏上吸附上边缘
	assertEq(
		fab.snapFabPosition({ x: 160, y: 200, magnetic: 'y', bounds, buttonWidth: 52, buttonHeight: 52, viewport: vp }),
		{ x: 160, y: 60, side: 'top' }
	)
	// 偏下吸附下边缘
	assertEq(
		fab.snapFabPosition({ x: 160, y: 600, magnetic: 'y', bounds, buttonWidth: 52, buttonHeight: 52, viewport: vp }),
		{ x: 160, y: 740, side: 'bottom' }
	)
	// 不磁吸时停留在钳制坐标
	assertEq(
		fab.snapFabPosition({ x: 160, y: 300, magnetic: 'none', bounds, buttonWidth: 52, buttonHeight: 52, viewport: vp }),
		{ x: 160, y: 300, side: 'left' }
	)
})

// ==================== 6. 智能菜单方向与标签内侧 ====================

test('resolveFabMenuDirection 与 resolveFabMenuLabelSide 智能象限推导', () => {
	const vp = { windowWidth: 390, windowHeight: 844, safeTop: 0, safeBottom: 0 }

	// 静态停靠角：底部向上、顶部向下
	assertEq(
		fab.resolveFabMenuDirection({ direction: 'auto', position: 'right-bottom', freeCoords: null, buttonWidth: 52, buttonHeight: 52, viewport: vp }),
		'top'
	)
	assertEq(
		fab.resolveFabMenuDirection({ direction: 'auto', position: 'left-top', freeCoords: null, buttonWidth: 52, buttonHeight: 52, viewport: vp }),
		'bottom'
	)
	// 显式方向优先
	assertEq(
		fab.resolveFabMenuDirection({ direction: 'left', position: 'right-bottom', freeCoords: null, buttonWidth: 52, buttonHeight: 52, viewport: vp }),
		'left'
	)
	// 拖到上半屏后自动向下展开
	assertEq(
		fab.resolveFabMenuDirection({ direction: 'auto', position: 'right-bottom', freeCoords: { x: 16, y: 120 }, buttonWidth: 52, buttonHeight: 52, viewport: vp }),
		'bottom'
	)

	// 靠右停靠时标签在左侧（内侧），拖到左侧后标签自动切到右侧（内侧）
	assertEq(
		fab.resolveFabMenuLabelSide({ position: 'right-bottom', freeCoords: null, buttonWidth: 52, viewport: vp }),
		'left'
	)
	assertEq(
		fab.resolveFabMenuLabelSide({ position: 'left-bottom', freeCoords: null, buttonWidth: 52, viewport: vp }),
		'right'
	)
	assertEq(
		fab.resolveFabMenuLabelSide({ position: 'right-bottom', freeCoords: { x: 16, y: 500 }, buttonWidth: 52, viewport: vp }),
		'right'
	)
})

// ==================== 7. 定位与自定义背景样式拼装 ====================

test('buildFabAnchorStyle / buildFabMenuFixedStyle / buildFabCustomBgStyle', () => {
	assertEq(
		fab.buildFabAnchorStyle({
			fixed: false,
			zIndex: 920,
			position: 'right-bottom',
			offsetX: 16,
			offsetY: 24,
			safeTop: 44,
			safeBottom: 34,
			safeAreaInsetTop: true,
			safeAreaInsetBottom: true,
			topInset: 0,
			bottomInset: 0,
			freeCoords: null,
			dragging: false,
			animatingSnap: false
		}),
		''
	)

	const staticAnchor = fab.buildFabAnchorStyle({
		fixed: true,
		zIndex: 950,
		position: 'right-bottom',
		offsetX: 16,
		offsetY: 24,
		safeTop: 44,
		safeBottom: 34,
		safeAreaInsetTop: true,
		safeAreaInsetBottom: true,
		topInset: 0,
		bottomInset: 50,
		freeCoords: null,
		dragging: false,
		animatingSnap: false
	})
	assert(staticAnchor.includes('z-index: 950;'), '输出 z-index')
	assert(staticAnchor.includes('right: 16px;'), '输出 right')
	assert(staticAnchor.includes('bottom: 108px;'), '叠加 offsetY + safeBottom + bottomInset')

	const dragAnchor = fab.buildFabAnchorStyle({
		fixed: true,
		zIndex: 920,
		position: 'right-bottom',
		offsetX: 16,
		offsetY: 24,
		safeTop: 0,
		safeBottom: 0,
		safeAreaInsetTop: true,
		safeAreaInsetBottom: true,
		topInset: 0,
		bottomInset: 0,
		freeCoords: { x: 16, y: 300 },
		dragging: false,
		animatingSnap: true
	})
	assert(dragAnchor.includes('transform: translate(16px, 300px);'), '自由坐标使用 transform')
	assert(dragAnchor.includes('transition-duration: 240ms;'), '磁吸阶段启用平滑过渡')

	const menuStyle = fab.buildFabMenuFixedStyle({
		zIndex: 920,
		direction: 'top',
		position: 'right-bottom',
		offsetX: 16,
		offsetY: 24,
		safeTop: 0,
		safeBottom: 34,
		safeAreaInsetTop: true,
		safeAreaInsetBottom: true,
		topInset: 0,
		bottomInset: 0,
		freeCoords: null,
		buttonWidth: 52,
		buttonHeight: 52,
		viewport: { windowWidth: 390, windowHeight: 844, safeTop: 0, safeBottom: 34 }
	})
	// bottomDist = 24 + 34 = 58, + btnH(52) + gap(12) - menuPad(12) = 110; centerInset = (52 - 42)/2 = 5 -> right: 16 + 5 - 12 = 9px
	assert(menuStyle.includes('bottom: 110px;'), '平级菜单向上精准锚定（抵消阴影缓冲 padding）')
	assert(menuStyle.includes('right: 9px;'), '子按钮与主按钮中心对齐（抵消阴影缓冲 padding）')

	assertEq(fab.buildFabCustomBgStyle('#2563eb', false), 'background-color: #2563eb; border-color: #2563eb;')
	assertEq(
		fab.buildFabCustomBgStyle('linear-gradient(to right, #2563eb, #0ea5e9)', false),
		'background-image: linear-gradient(to right, #2563eb, #0ea5e9); border-color: transparent;'
	)
	assertEq(fab.buildFabCustomBgStyle('#2563eb', true), '', '禁用态不覆写自定义底色')
})

// ==================== 8. 蒸汽模式 SCSS 与模板静态合规检查 ====================

test('index.scss 严格遵守 uni-app x 蒸汽模式 CSS 约束', () => {
	const scssPath = join(root, 'uni_modules/vapor-ui/components/vp-fab/index.scss')
	const raw = readFileSync(scssPath, 'utf8')
	const scss = raw.replace(/\/\*[\s\S]*?\*\//g, '')

	assert(!/\bcalc\s*\(/.test(scss), '禁止使用 calc()')
	assert(!/::(before|after|placeholder)/.test(scss), '禁止使用伪元素')
	assert(!/:(active|hover|first-child|last-child|nth-child)/.test(scss), '禁止使用伪类')
	assert(!/(min-width|max-width|min-height|max-height|font-size|line-height|border-width)\s*:[^;]*%/.test(scss), '禁止在 <length> 属性使用百分比 %')
	assert(!/\.vp-fab[a-zA-Z0-9_-]*\s+[.>~+]/.test(scss), '禁止使用后代或关系选择器')
	assert(!scss.includes('pointer-events: none'), '禁止在容器节点设置 pointer-events: none')
})

test('vp-fab.uvue 关键结构、事件与实例方法契约完备', () => {
	const vuePath = join(root, 'uni_modules/vapor-ui/components/vp-fab/vp-fab.uvue')
	const src = readFileSync(vuePath, 'utf8')

	assert(src.includes("name: 'VpFab'"), '声明组件名 VpFab')
	assert(src.includes("externalClasses: ['custom-class', 'custom-icon-class', 'custom-text-class']"), '声明外部样式类')
	assert(src.includes("'update:open'"), '声明 update:open 事件')
	assert(src.includes("'drag-start'") && src.includes("'drag-move'") && src.includes("'drag-end'"), '声明拖拽事件')
	assert(src.includes('select:'), '声明操作菜单 select 事件')
	assert(src.includes('overlay: false'), '操作菜单默认不开启遮罩层')
	assert(src.includes('defineExpose<FabInstance>'), '暴露 FabInstance 方法')
})

// ==================== 输出结果 ====================

if (failed > 0) {
	console.error(`❌ vp-fab 回归测试失败：通过 ${passed} 项，失败 ${failed} 项`)
	for (const f of failures) {
		console.error(`  - ${f.name}: ${f.message}`)
	}
	process.exit(1)
}

console.log(`✅ vp-fab 回归测试全部通过：${passed} 项`)
