#!/usr/bin/env node
/**
 * vp-navbar 导航栏组件纯逻辑与蒸汽模式静态合规回归测试
 *
 *   node tools/verify-navbar.mjs
 *
 * 覆盖：
 *   1. 基础入参归一化（titleAlign、homeOpenType、zIndex、backDelta、barHeightCss、blur）；
 *   2. 长度归一化（数字/纯数字串/px/rpx/upx/var/env、allowZero、负数钳制、拦截非法 % 与 calc/嵌套 var）；
 *   3. 渐变识别、沉浸模式滚动进度、背景透明度、前景阶段与底部分割线显隐；
 *   4. 前景配色优先级（沉浸浅前景 > 局部色 > 统一 color > 主题默认）；
 *   5. 微信小程序右上角胶囊右侧避让与居中标题两侧对称安全避让计算；
 *   6. 背景层 / 固定外层 / 状态栏 / 主体栏 / 居中标题 / 占位层内联样式拼装；
 *   7. NavbarMetrics 构造、深拷贝与判等；
 *   8. 模板结构与蒸汽模式 SCSS 静态合规检查（含顶层 --hover-dark、禁止 calc()/非法 %/后代选择器）。
 */

import { createRequire } from 'node:module'
import { mkdtempSync, existsSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-navbar] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-navbar-test-'))
const cleanupOutDir = () => {
	try {
		rmSync(outDir, { recursive: true, force: true })
	} catch {}
}
process.on('exit', cleanupOutDir)

const entryCode = `
export * as navbar from './uni_modules/vapor-ui/components/vp-navbar/navbar-logic.ts'
`
const outFile = join(outDir, 'navbar_bundle.cjs')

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

const { navbar } = require(outFile)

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

test('resolveNavbarTitleAlign / resolveNavbarHomeOpenType / zIndex / backDelta', () => {
	assertEq(navbar.resolveNavbarTitleAlign('left'), 'left')
	assertEq(navbar.resolveNavbarTitleAlign('center'), 'center')
	assertEq(navbar.resolveNavbarTitleAlign('invalid'), 'center')
	assertEq(navbar.resolveNavbarTitleAlign(null), 'center')

	assertEq(navbar.resolveNavbarHomeOpenType('switchTab'), 'switchTab')
	assertEq(navbar.resolveNavbarHomeOpenType('redirectTo'), 'redirectTo')
	assertEq(navbar.resolveNavbarHomeOpenType('reLaunch'), 'reLaunch')
	assertEq(navbar.resolveNavbarHomeOpenType('unknown'), 'reLaunch')

	assertEq(navbar.resolveNavbarZIndex(950), 950)
	assertEq(navbar.resolveNavbarZIndex(900.6), 901)
	assertEq(navbar.resolveNavbarZIndex(NaN), 900)
	assertEq(navbar.resolveNavbarZIndex(undefined), 900)

	assertEq(navbar.resolveNavbarBackDelta(2), 2)
	assertEq(navbar.resolveNavbarBackDelta(2.9), 2)
	assertEq(navbar.resolveNavbarBackDelta(0), 1)
	assertEq(navbar.resolveNavbarBackDelta(-3), 1)
	assertEq(navbar.resolveNavbarBackDelta(NaN), 1)
})

// ==================== 2. 长度与模糊半径归一化 ====================

test('normalizeNavbarLength：合法单位、allowZero、负数钳制与非法值拦截', () => {
	assertEq(navbar.normalizeNavbarLength(44), '44px')
	assertEq(navbar.normalizeNavbarLength('88rpx'), '88rpx')
	assertEq(navbar.normalizeNavbarLength('48.5'), '48.5px')
	assertEq(navbar.normalizeNavbarLength('var(--status-bar-height, 0px)'), 'var(--status-bar-height, 0px)')
	assertEq(navbar.normalizeNavbarLength('env(safe-area-inset-top, 0px)'), 'env(safe-area-inset-top, 0px)')

	// allowZero 与负数钳制
	assertEq(navbar.normalizeNavbarLength(0), '')
	assertEq(navbar.normalizeNavbarLength(0, { allowZero: true }), '0px')
	assertEq(navbar.normalizeNavbarLength(-10, { allowZero: true, clampNegativeToZero: true }), '0px')
	assertEq(navbar.normalizeNavbarLength('-12px', { allowZero: true, clampNegativeToZero: true }), '0px')

	// 拦截非法 %、calc()、嵌套 var()
	assertEq(navbar.normalizeNavbarLength('50%', { allowPercent: false }), '')
	assertEq(navbar.normalizeNavbarLength('50%', { allowPercent: true }), '50%')
	assertEq(navbar.normalizeNavbarLength('calc(44px + 10px)'), '')
	assertEq(navbar.normalizeNavbarLength('var(--a, var(--b))'), '')
	assertEq(navbar.normalizeNavbarLength('12vh'), '')
})

test('resolveNavbarBarHeightCss 与 resolveNavbarBlur', () => {
	assertEq(navbar.resolveNavbarBarHeightCss(44), '44px')
	assertEq(navbar.resolveNavbarBarHeightCss(52), '52px')
	assertEq(navbar.resolveNavbarBarHeightCss('96rpx'), '96rpx')
	assertEq(navbar.resolveNavbarBarHeightCss(0), '44px')
	assertEq(navbar.resolveNavbarBarHeightCss('100%'), '44px')

	assertEq(navbar.resolveNavbarBlur(false), '')
	assertEq(navbar.resolveNavbarBlur(0), '')
	assertEq(navbar.resolveNavbarBlur(true), '12px')
	assertEq(navbar.resolveNavbarBlur(16), '16px')
	assertEq(navbar.resolveNavbarBlur('20px'), '20px')
	assertEq(navbar.resolveNavbarBlur('50%'), '')
})

// ==================== 3. 沉浸滚动与背景/边框联动 ====================

test('computeImmersiveProgress / computeNavbarBgOpacity / isImmersiveLightStage / shouldShowNavbarBorder', () => {
	// 非沉浸模式
	assertEq(navbar.computeImmersiveProgress(false, 0, 120), 1)
	assertEq(navbar.computeNavbarBgOpacity(false, false, 1), 1)
	assertEq(navbar.computeNavbarBgOpacity(true, false, 1), 0)
	assertEq(navbar.isImmersiveLightStage(false, 0), false)
	assertEq(navbar.shouldShowNavbarBorder(true, false, false, 1), true)
	assertEq(navbar.shouldShowNavbarBorder(true, true, false, 1), false)
	assertEq(navbar.shouldShowNavbarBorder(false, false, false, 1), false)

	// 沉浸模式：滚动 0 -> 60 -> 108 -> 150
	const p0 = navbar.computeImmersiveProgress(true, 0, 120)
	const pHalf = navbar.computeImmersiveProgress(true, 60, 120)
	const pNear = navbar.computeImmersiveProgress(true, 108, 120)
	const pFull = navbar.computeImmersiveProgress(true, 180, 120)

	assertEq(p0, 0)
	assertEq(pHalf, 0.5)
	assertEq(pNear, 0.9)
	assertEq(pFull, 1)

	assertEq(navbar.computeNavbarBgOpacity(false, true, p0), 0)
	assertEq(navbar.computeNavbarBgOpacity(false, true, pHalf), 0.5)
	assertEq(navbar.isImmersiveLightStage(true, p0), true)
	assertEq(navbar.isImmersiveLightStage(true, 0.49), true)
	assertEq(navbar.isImmersiveLightStage(true, 0.5), false)

	assertEq(navbar.shouldShowNavbarBorder(true, false, true, p0), false)
	assertEq(navbar.shouldShowNavbarBorder(true, false, true, pHalf), false)
	assertEq(navbar.shouldShowNavbarBorder(true, false, true, pNear), true)
	assertEq(navbar.shouldShowNavbarBorder(false, false, true, pFull), false)
})

test('resolveNavbarSlotColor：前景配色优先级正确', () => {
	// 常规模式：specific > base > ''
	assertEq(navbar.resolveNavbarSlotColor({ specificColor: '#ff0000', baseColor: '#ffffff' }), '#ff0000')
	assertEq(navbar.resolveNavbarSlotColor({ specificColor: '', baseColor: '#ffffff' }), '#ffffff')
	assertEq(navbar.resolveNavbarSlotColor({}), '')

	// 沉浸前半段：specific > immersiveColor（不被 baseColor 覆盖掉深色头图上的白字）
	assertEq(
		navbar.resolveNavbarSlotColor({
			specificColor: '',
			baseColor: '#303133',
			immersiveLight: true,
			immersiveColor: '#ffffff'
		}),
		'#ffffff'
	)
	assertEq(
		navbar.resolveNavbarSlotColor({
			specificColor: '#ffe082',
			baseColor: '#303133',
			immersiveLight: true,
			immersiveColor: '#ffffff'
		}),
		'#ffe082'
	)
})

test('isLightForegroundColor：识别浅色前景供彩色/渐变顶栏双键胶囊自动切换深底玻璃态', () => {
	assertEq(navbar.isLightForegroundColor('#fff'), true)
	assertEq(navbar.isLightForegroundColor('#ffffff'), true)
	assertEq(navbar.isLightForegroundColor('white'), true)
	assertEq(navbar.isLightForegroundColor('rgba(255, 255, 255, 0.9)'), true)
	assertEq(navbar.isLightForegroundColor('#303133'), false)
	assertEq(navbar.isLightForegroundColor('#2563eb'), false)
	assertEq(navbar.isLightForegroundColor(''), false)
	assertEq(navbar.isLightForegroundColor(null), false)
})

// ==================== 4. 小程序胶囊与居中标题避让 ====================

test('computeCapsuleRightInset：微信小程序胶囊右侧安全避让与异常钳制', () => {
	const rect = { width: 87, height: 32, top: 48, right: 368, bottom: 80, left: 281 }
	// 375 - 281 + 8 = 102
	assertEq(navbar.computeCapsuleRightInset(true, rect, 375), 102)
	// 关闭避让返回 0
	assertEq(navbar.computeCapsuleRightInset(false, rect, 375), 0)
	// 异常窗口数据钳制到 45%
	assertEq(navbar.computeCapsuleRightInset(true, { width: 200, height: 32, top: 0, right: 300, bottom: 32, left: 50 }, 300), 135)
	// 非法胶囊数据返回 0
	assertEq(navbar.computeCapsuleRightInset(true, null, 375), 0)
})

test('computeCenteredTitleInset：对称避让左右操作、双键胶囊与小程序胶囊', () => {
	// 无左右按钮
	assertEq(
		navbar.computeCenteredTitleInset({
			hasLeft: false,
			hasLeftCapsule: false,
			hasLeftText: false,
			hasRight: false,
			hasRightText: false,
			capsuleRightInset: 0
		}),
		16
	)
	// 仅左侧返回图标
	assertEq(
		navbar.computeCenteredTitleInset({
			hasLeft: true,
			hasLeftCapsule: false,
			hasLeftText: false,
			hasRight: false,
			hasRightText: false,
			capsuleRightInset: 0
		}),
		52
	)
	// 左侧返回+首页双键胶囊
	assertEq(
		navbar.computeCenteredTitleInset({
			hasLeft: true,
			hasLeftCapsule: true,
			hasLeftText: false,
			hasRight: false,
			hasRightText: false,
			capsuleRightInset: 0
		}),
		96
	)
	// 小程序胶囊 + 右侧图标：102 + 34 + 8 = 144
	assertEq(
		navbar.computeCenteredTitleInset({
			hasLeft: true,
			hasLeftCapsule: false,
			hasLeftText: false,
			hasRight: true,
			hasRightText: false,
			capsuleRightInset: 102,
			measuredRightWidth: 34
		}),
		144
	)
})

// ==================== 5. 样式字符串拼装 ====================

test('buildNavbarBgStyle：纯色 / 渐变 / 透明 / 毛玻璃与复位', () => {
	assertEq(
		navbar.buildNavbarBgStyle({ background: '#2979ff', opacity: 1, blur: '' }),
		'background-color: #2979ff;'
	)
	assertEq(
		navbar.buildNavbarBgStyle({
			background: 'linear-gradient(to right, #2563eb, #0ea5e9)',
			opacity: 1,
			blur: ''
		}),
		'background-image: linear-gradient(to right, #2563eb, #0ea5e9); background-color: transparent;'
	)
	assertEq(
		navbar.buildNavbarBgStyle({ background: '', opacity: 0.4, blur: '12px', includeWebkitBlur: true }),
		'opacity: 0.4; -webkit-backdrop-filter: blur(12px); backdrop-filter: blur(12px);'
	)
	assertEq(
		navbar.buildNavbarBgStyle({ background: '', opacity: 0, blur: '12px', resetBlur: true, includeWebkitBlur: false }),
		'opacity: 0; backdrop-filter: none;'
	)
})

test('buildNavbarWrapperStyle / BarStyle / CenterStyle / PlaceholderStyle', () => {
	assertEq(navbar.buildNavbarWrapperStyle(false, 950), '')
	assertEq(navbar.buildNavbarWrapperStyle(true, 950), 'z-index: 950;')
	assertEq(navbar.buildNavbarStatusBarStyle(''), '')
	assertEq(navbar.buildNavbarStatusBarStyle('44px'), 'height: 44px;')
	assertEq(navbar.buildNavbarBarStyle('44px', 0), 'height: 44px;')
	assertEq(navbar.buildNavbarBarStyle('44px', 102), 'height: 44px; padding-right: 102px;')
	assertEq(navbar.buildNavbarCenterStyle('left', 96), '')
	assertEq(navbar.buildNavbarCenterStyle('center', 96), 'left: 96px; right: 96px;')
	assertEq(navbar.buildNavbarPlaceholderStyle(false, 120), '')
	assertEq(navbar.buildNavbarPlaceholderStyle(true, 128.5), 'height: 128.5px;')
})

// ==================== 6. Metrics 工具 ====================

test('createNavbarMetrics / cloneNavbarMetrics / areSameNavbarMetrics', () => {
	const m1 = navbar.createNavbarMetrics(44, 44, 38, 87, 102)
	assertEq(m1, {
		statusBarHeight: 44,
		barHeight: 44,
		bottomHeight: 38,
		totalHeight: 126,
		capsuleWidth: 87,
		capsuleRightInset: 102
	})
	const m2 = navbar.cloneNavbarMetrics(m1)
	assert(m2 !== m1, 'clone 必须返回新对象')
	assertEq(navbar.areSameNavbarMetrics(m1, m2), true)
	m2.totalHeight = 130
	assertEq(navbar.areSameNavbarMetrics(m1, m2), false)
})

// ==================== 7. 蒸汽模式 SCSS 与模板静态合规检查 ====================

test('vp-navbar SCSS 符合蒸汽模式 CSS 规范（无关系选择器/伪元素/calc/嵌套 var/非法百分比，顶层 hover-dark）', () => {
	const rawScss = readFileSync(join(root, 'uni_modules/vapor-ui/components/vp-navbar/index.scss'), 'utf8')
	const scss = rawScss.replace(/\/\*[\s\S]*?\*\//g, '')
	assert(!/\bcalc\s*\(/.test(scss), 'SCSS 不得使用 calc()')
	assert(!/::(before|after|placeholder)/.test(scss), 'SCSS 不得使用伪元素')
	assert(!/:(active|hover|first-child|last-child|nth-child)/.test(scss), 'SCSS 不得使用伪类')
	assert(!/var\([^)]*var\(/.test(scss), 'SCSS 不得使用嵌套 var()')
	assert(!/(min-height|max-height|min-width|max-width|font-size|line-height|border-width)\s*:\s*[^;]*%/.test(scss), 'SCSS 不得对仅支持 <length> 的属性使用 %')
	assert(scss.includes('var(--status-bar-height, 0px)'), 'SCSS 应使用带回退值的 --status-bar-height')
	assert(scss.includes('@media (prefers-color-scheme: dark)'), 'SCSS 应支持深色模式')

	const mediaIdx = scss.indexOf('@media (prefers-color-scheme: dark)')
	const hoverDarkIdx = scss.indexOf('.vp-navbar__action--hover-dark')
	assert(hoverDarkIdx > mediaIdx, 'App 蒸汽模式深色按压类 .vp-navbar__action--hover-dark 必须位于 @media 块之后')
})

test('vp-navbar 模板声明完整插槽、事件与 expose 方法', () => {
	const uvue = readFileSync(join(root, 'uni_modules/vapor-ui/components/vp-navbar/vp-navbar.uvue'), 'utf8')
	assert(uvue.includes('name="left"'), '应声明 #left 插槽')
	assert(uvue.includes('name="title"'), '应声明 #title 插槽')
	assert(uvue.includes('name="right"'), '应声明 #right 插槽')
	assert(uvue.includes('name="bottom"'), '应声明 #bottom 插槽')
	assert(uvue.includes("'click-left'"), '应声明 click-left 事件')
	assert(uvue.includes("'click-home'"), '应声明 click-home 事件')
	assert(uvue.includes("'click-title'"), '应声明 click-title 事件')
	assert(uvue.includes("'click-right'"), '应声明 click-right 事件')
	assert(uvue.includes('defineExpose<NavbarInstance>'), '应暴露 NavbarInstance 实例方法')
})

if (failed > 0) {
	console.error(`❌ vp-navbar 回归测试失败：${passed} 通过，${failed} 失败`)
	for (const f of failures) {
		console.error(`  - ${f.name}\n    ${f.message}`)
	}
	process.exit(1)
} else {
	console.log(`✅ vp-navbar 回归测试全部通过：${passed} 项`)
}
