#!/usr/bin/env node
/**
 * vp-tabbar 底部标签栏组件纯逻辑与蒸汽模式静态合规回归测试
 *
 *   node tools/verify-tabbar.mjs
 *
 * 覆盖：
 *   1. 基础入参归一化（shape、indicator、openType、zIndex、heightCss、blur）；
 *   2. 长度与像素解析（数字 / px / rpx、allowZero、负数钳制、非法值拦截）；
 *   3. 背景渐变与深色/高饱和背景判断；
 *   4. 项值解析、modelValue 激活索引匹配（value 优先、数字/纯数字串索引兜底、无匹配返回 -1）；
 *   5. 徽标格式化（max+ 截断、0 默认隐藏与 showZero、短文本保留、badge 优先于 dot）；
 *   6. 双态图标与双态图片解析（activeIcon / activeImage 回退）；
 *   7. 外层 fixed z-index、独立背景层（纯色/渐变/毛玻璃与清除）、安全区占位与凸起按钮样式拼装；
 *   8. TabbarMetrics 构造、深拷贝与判等；
 *   9. 模板结构与蒸汽模式 SCSS 静态合规检查（顶层 --hover-dark、禁止 calc()/非法 %/组合选择器）。
 */

import { createRequire } from 'node:module'
import { mkdtempSync, existsSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-tabbar] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-tabbar-test-'))
const cleanupOutDir = () => {
	try {
		rmSync(outDir, { recursive: true, force: true })
	} catch {}
}
process.on('exit', cleanupOutDir)

const entryCode = `
export * as tabbar from './uni_modules/vapor-ui/components/vp-tabbar/tabbar-logic.ts'
`
const outFile = join(outDir, 'tabbar_bundle.cjs')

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

const { tabbar } = require(outFile)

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

test('resolveTabbarShape / Indicator / OpenType / ZIndex', () => {
	assertEq(tabbar.resolveTabbarShape('default'), 'default')
	assertEq(tabbar.resolveTabbarShape('floating'), 'floating')
	assertEq(tabbar.resolveTabbarShape('invalid'), 'default')
	assertEq(tabbar.resolveTabbarShape(null), 'default')

	assertEq(tabbar.resolveTabbarIndicator('none'), 'none')
	assertEq(tabbar.resolveTabbarIndicator('pill'), 'pill')
	assertEq(tabbar.resolveTabbarIndicator('dot'), 'dot')
	assertEq(tabbar.resolveTabbarIndicator('line'), 'none')

	assertEq(tabbar.resolveTabbarOpenType('switchTab'), 'switchTab')
	assertEq(tabbar.resolveTabbarOpenType('navigateTo'), 'navigateTo')
	assertEq(tabbar.resolveTabbarOpenType('redirectTo'), 'redirectTo')
	assertEq(tabbar.resolveTabbarOpenType('reLaunch'), 'reLaunch')
	assertEq(tabbar.resolveTabbarOpenType('unknown'), 'switchTab')

	assertEq(tabbar.resolveTabbarZIndex(950), 950)
	assertEq(tabbar.resolveTabbarZIndex(900.4), 900)
	assertEq(tabbar.resolveTabbarZIndex(NaN), 900)
	assertEq(tabbar.resolveTabbarZIndex(undefined), 900)
})

// ==================== 2. 长度、高度与毛玻璃半径归一化 ====================

test('normalizeTabbarLength & parseTabbarPx', () => {
	assertEq(tabbar.normalizeTabbarLength(52), '52px')
	assertEq(tabbar.normalizeTabbarLength('104rpx'), '104rpx')
	assertEq(tabbar.normalizeTabbarLength('56.5'), '56.5px')
	assertEq(tabbar.normalizeTabbarLength(0), '')
	assertEq(tabbar.normalizeTabbarLength(0, { allowZero: true }), '0px')
	assertEq(tabbar.normalizeTabbarLength(-10, { allowZero: true, clampNegativeToZero: true }), '0px')
	assertEq(tabbar.normalizeTabbarLength('100%'), '')
	assertEq(tabbar.normalizeTabbarLength('calc(100% - 20px)'), '')

	assertEq(tabbar.parseTabbarPx(52), 52)
	assertEq(tabbar.parseTabbarPx('60px'), 60)
	assertEq(tabbar.parseTabbarPx('100rpx', 0, 375), 50)
	assertEq(tabbar.parseTabbarPx('invalid', 52), 52)

	assertEq(tabbar.resolveTabbarHeightCss(60), '60px')
	assertEq(tabbar.resolveTabbarHeightCss(0), '50px')
	assertEq(tabbar.resolveTabbarBlur(false), '')
	assertEq(tabbar.resolveTabbarBlur(true), '12px')
	assertEq(tabbar.resolveTabbarBlur(16), '16px')
})

// ==================== 3. 背景渐变与深浅背景识别 ====================

test('isTabbarGradientBg & isDarkOrSaturatedBg', () => {
	assertEq(tabbar.isTabbarGradientBg('linear-gradient(to right, #2563eb, #0ea5e9)'), true)
	assertEq(tabbar.isTabbarGradientBg('#ffffff'), false)

	assertEq(tabbar.isDarkOrSaturatedBg(''), false)
	assertEq(tabbar.isDarkOrSaturatedBg('#ffffff'), false)
	assertEq(tabbar.isDarkOrSaturatedBg('#f8fafc'), false)
	assertEq(tabbar.isDarkOrSaturatedBg('#0f172a'), true)
	assertEq(tabbar.isDarkOrSaturatedBg('#2563eb'), true)
	assertEq(tabbar.isDarkOrSaturatedBg('linear-gradient(to right, #1e3a8a, #2563eb)'), true)
})

// ==================== 4. 项值解析与激活索引匹配 ====================

test('getTabbarItemValue & resolveTabbarActiveIndex', () => {
	const items = [
		{ value: 'home', text: '首页' },
		{ value: 'discover', text: '发现' },
		{ text: '消息' },
		{ value: 9, text: '我的' }
	]
	assertEq(tabbar.getTabbarItemValue(items, 0), 'home')
	assertEq(tabbar.getTabbarItemValue(items, 2), 2)
	assertEq(tabbar.getTabbarItemValue(items, 3), 9)

	assertEq(tabbar.resolveTabbarActiveIndex(items, 'home'), 0)
	assertEq(tabbar.resolveTabbarActiveIndex(items, 'discover'), 1)
	assertEq(tabbar.resolveTabbarActiveIndex(items, 2), 2)
	assertEq(tabbar.resolveTabbarActiveIndex(items, '9'), 3)
	assertEq(tabbar.resolveTabbarActiveIndex(items, 9), 3)
	// 不存在的字符串值不误匹配
	assertEq(tabbar.resolveTabbarActiveIndex(items, '2_deleted'), -1)
	assertEq(tabbar.resolveTabbarActiveIndex(items, 'missing'), -1)
	assertEq(tabbar.resolveTabbarActiveIndex([], 0), -1)
})

// ==================== 5. 徽标格式化与红点优先级 ====================

test('formatTabbarBadge & shouldShowTabbarDot', () => {
	assertEq(tabbar.formatTabbarBadge(5), '5')
	assertEq(tabbar.formatTabbarBadge(99), '99')
	assertEq(tabbar.formatTabbarBadge(100), '99+')
	assertEq(tabbar.formatTabbarBadge('128', 99), '99+')
	assertEq(tabbar.formatTabbarBadge(128, 0), '128')
	assertEq(tabbar.formatTabbarBadge(0), '')
	assertEq(tabbar.formatTabbarBadge(0, 99, true), '0')
	assertEq(tabbar.formatTabbarBadge(-2), '')
	assertEq(tabbar.formatTabbarBadge('新'), '新')
	assertEq(tabbar.formatTabbarBadge('  '), '')

	assertEq(tabbar.shouldShowTabbarDot({ dot: true }, ''), true)
	assertEq(tabbar.shouldShowTabbarDot({ dot: true }, '3'), false)
	assertEq(tabbar.shouldShowTabbarDot({ dot: false }, ''), false)
})

// ==================== 6. 双态图标与图片解析 ====================

test('resolveTabbarItemIcon & resolveTabbarItemImage', () => {
	const item = {
		icon: 'home',
		activeIcon: 'home-fill',
		image: '/a.png',
		activeImage: '/a-active.png'
	}
	assertEq(tabbar.resolveTabbarItemIcon(item, false), 'home')
	assertEq(tabbar.resolveTabbarItemIcon(item, true), 'home-fill')
	assertEq(tabbar.resolveTabbarItemIcon({ icon: 'user' }, true), 'user')

	assertEq(tabbar.resolveTabbarItemImage(item, false), '/a.png')
	assertEq(tabbar.resolveTabbarItemImage(item, true), '/a-active.png')
	assertEq(tabbar.resolveTabbarItemImage({ image: '/b.png' }, true), '/b.png')
})

// ==================== 7. 样式拼装 ====================

test('buildTabbarWrapperStyle / BgStyle / SafeAreaStyle / MidButtonStyle', () => {
	assertEq(tabbar.buildTabbarWrapperStyle(false, 900), '')
	assertEq(tabbar.buildTabbarWrapperStyle(true, 950), 'z-index: 950;')
	assertEq(tabbar.buildTabbarWrapperStyle(true, 950, 20), 'z-index: 950; padding-top: 20px;')
	assertEq(tabbar.buildTabbarWrapperStyle(false, 900, 18), 'padding-top: 18px;')

	const solidBg = tabbar.buildTabbarBgStyle({
		background: '#1e293b',
		blur: '',
		resetBlur: false,
		includeWebkitBlur: true
	})
	assert(solidBg.includes('background-color: #1e293b;'), '纯色背景正确输出')

	const gradBlurBg = tabbar.buildTabbarBgStyle({
		background: 'linear-gradient(to right, #1e3a8a, #2563eb)',
		blur: '12px',
		resetBlur: false,
		includeWebkitBlur: true
	})
	assert(gradBlurBg.includes('background-image: linear-gradient(to right, #1e3a8a, #2563eb);'), '渐变输出 background-image')
	assert(gradBlurBg.includes('backdrop-filter: blur(12px);'), '毛玻璃输出 backdrop-filter')
	assert(gradBlurBg.includes('-webkit-backdrop-filter: blur(12px);'), '毛玻璃输出 webkit 前缀')

	const resetBlurBg = tabbar.buildTabbarBgStyle({
		background: '',
		blur: '',
		resetBlur: true,
		includeWebkitBlur: false
	})
	assert(resetBlurBg.includes('backdrop-filter: none;'), '关闭毛玻璃显式重置 backdrop-filter')

	assertEq(tabbar.buildTabbarSafeAreaStyle(''), '')
	assertEq(tabbar.buildTabbarSafeAreaStyle('20px'), 'height: 20px;')

	const midStyle = tabbar.buildMidButtonStyle({
		sizePx: 48,
		offsetPx: 14,
		background: 'linear-gradient(to right, #2563eb, #0ea5e9)'
	})
	assert(midStyle.includes('width: 48px;') && midStyle.includes('height: 48px;') && midStyle.includes('border-radius: 24px;'), '凸起按钮圆尺寸')
	assert(midStyle.includes('margin-top: -14px;'), '凸起按钮上抬位移')
	assert(midStyle.includes('background-image: linear-gradient(to right, #2563eb, #0ea5e9);'), '凸起按钮渐变背景')
})

// ==================== 8. Metrics 构造、深拷贝与判等 ====================

test('createTabbarMetrics / cloneTabbarMetrics / areSameTabbarMetrics', () => {
	const m1 = tabbar.createTabbarMetrics(50, 34, 12)
	assertEq(m1, {
		barHeight: 50,
		safeAreaBottom: 34,
		floatingOffset: 12,
		totalHeight: 96
	})
	const copy = tabbar.cloneTabbarMetrics(m1)
	assertEq(tabbar.areSameTabbarMetrics(m1, copy), true)
	copy.safeAreaBottom = 0
	assertEq(tabbar.areSameTabbarMetrics(m1, copy), false)
	assertEq(m1.safeAreaBottom, 34, '深拷贝不影响原对象')
})

// ==================== 9. 蒸汽模式 SCSS 与模板静态合规检查 ====================

test('index.scss 严格遵守 uni-app x 蒸汽模式 CSS 约束', () => {
	const scssPath = join(root, 'uni_modules/vapor-ui/components/vp-tabbar/index.scss')
	const raw = readFileSync(scssPath, 'utf8')
	const scss = raw.replace(/\/\*[\s\S]*?\*\//g, '')

	assert(!/\bcalc\s*\(/.test(scss), '禁止使用 calc()')
	assert(!/::(before|after|placeholder)/.test(scss), '禁止使用伪元素')
	assert(!/:(active|hover|first-child|last-child|nth-child)/.test(scss), '禁止使用伪类')
	assert(!/(min-width|max-width|min-height|max-height|font-size|line-height|border-width)\s*:[^;]*%/.test(scss), '禁止在 <length> 属性使用百分比 %')
	assert(!/\.vp-tabbar[a-zA-Z0-9_-]*\s+[.>~+]/.test(scss), '禁止使用后代或关系选择器')

	const mediaIdx = scss.indexOf('@media (prefers-color-scheme: dark)')
	const darkHoverIdx = scss.indexOf('.vp-tabbar__item--hover-dark')
	assert(mediaIdx > 0 && darkHoverIdx > mediaIdx, '深色按压态 .vp-tabbar__item--hover-dark 必须位于 @media 之后的顶层')

	const rootRule = /\.vp-tabbar\s*\{([^}]*)\}/.exec(scss)
	assert(rootRule != null && !rootRule[1].includes('pointer-events: none'), '禁止在 .vp-tabbar 父容器设置 pointer-events: none（App 原生端会屏蔽子树点击）')
})

test('vp-tabbar.uvue 关键结构与事件契约完备', () => {
	const vuePath = join(root, 'uni_modules/vapor-ui/components/vp-tabbar/vp-tabbar.uvue')
	const src = readFileSync(vuePath, 'utf8')

	assert(src.includes("name: 'VpTabbar'"), '声明组件名 VpTabbar')
	assert(src.includes('useAppDarkMode'), '接入 App 深色模式状态防止 hover-class 闪白')
	assert(src.includes("'update:modelValue'"), '声明 update:modelValue 事件')
	assert(src.includes("'click-item'"), '声明 click-item 事件')
	assert(src.includes("'mid-click'"), '声明 mid-click 事件')
	assert(src.includes('syncMetrics(true, true)'), '挂载首屏主动同步 layout 指标')
	assert(src.includes('defineExpose<TabbarInstance>'), '暴露 getMetrics / refresh 实例方法')
})

// ==================== 输出结果 ====================

if (failed > 0) {
	console.error(`❌ vp-tabbar 回归测试失败：通过 ${passed} 项，失败 ${failed} 项`)
	for (const f of failures) {
		console.error(`  - ${f.name}: ${f.message}`)
	}
	process.exit(1)
}

console.log(`✅ vp-tabbar 回归测试全部通过：${passed} 项`)
