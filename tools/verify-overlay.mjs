#!/usr/bin/env node
/**
 * vp-overlay 遮罩层纯逻辑与样式规范回归测试
 *
 *   node tools/verify-overlay.mjs
 *
 * 覆盖：
 *   - resolveOverlayZIndex / resolveOverlayDuration / resolveOverlayOpacity
 *   - resolveOverlayBackground / resolveOverlayBlur
 *   - buildOverlayMaskStyle / buildOverlayContentStyle
 *   - index.scss 蒸汽模式选择器与声明顺序守卫
 */

import { createRequire } from 'node:module'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-overlay] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-overlay-test-'))
const cleanupOutDir = () => {
	try {
		rmSync(outDir, { recursive: true, force: true })
	} catch {}
}
process.on('exit', cleanupOutDir)

function loadModule(relPath) {
	const name = relPath.replace(/[^a-zA-Z0-9]+/g, '_') + '.cjs'
	const outFile = join(outDir, name)
	esbuild.buildSync({
		entryPoints: [join(root, relPath)],
		bundle: true,
		platform: 'node',
		format: 'cjs',
		target: 'node18',
		logLevel: 'warning',
		outfile: outFile
	})
	return require(outFile)
}

const mod = loadModule('uni_modules/vapor-ui/components/vp-overlay/overlay-logic.ts')

let passed = 0
let failed = 0
const failures = []

function assert(cond, msg) {
	if (!cond) throw new Error(msg || 'assertion failed')
}
function assertEq(actual, expected, msg) {
	if (actual !== expected) {
		throw new Error((msg || 'assertEq') + '：期望 ' + JSON.stringify(expected) + '，实际 ' + JSON.stringify(actual))
	}
}
async function test(name, fn) {
	try {
		await fn()
		passed++
		console.log('  ✓ ' + name)
	} catch (error) {
		failed++
		failures.push({ name, message: error?.message || String(error) })
		console.log('  ✗ ' + name + '\n      ' + (error?.message || String(error)))
	}
}

console.log('\nvp-overlay 遮罩层回归测试\n')

await test('resolveOverlayZIndex：合法整数、小数向下取整与非法值回退默认 9100', () => {
	assertEq(mod.resolveOverlayZIndex(100), 100)
	assertEq(mod.resolveOverlayZIndex(0), 0)
	assertEq(mod.resolveOverlayZIndex(-1), -1)
	assertEq(mod.resolveOverlayZIndex(10000.9), 10000)
	assertEq(mod.resolveOverlayZIndex(NaN), 9100)
	assertEq(mod.resolveOverlayZIndex(Infinity), 9100)
	assertEq(mod.resolveOverlayZIndex(null), 9100)
	assertEq(mod.resolveOverlayZIndex(undefined), 9100)
	assertEq(mod.resolveOverlayZIndex('1000'), 9100)
})

await test('resolveOverlayDuration：允许 0 禁用动画，负数与非有限值回退默认 220', () => {
	assertEq(mod.resolveOverlayDuration(0), 0)
	assertEq(mod.resolveOverlayDuration(300), 300)
	assertEq(mod.resolveOverlayDuration(180.8), 180)
	assertEq(mod.resolveOverlayDuration(-50), 220)
	assertEq(mod.resolveOverlayDuration(NaN), 220)
	assertEq(mod.resolveOverlayDuration(Infinity), 220)
	assertEq(mod.resolveOverlayDuration(null), 220)
	assertEq(mod.resolveOverlayDuration(undefined), 220)
})

await test('resolveOverlayOpacity：钳制至 [0, 1]，非有限值返回 null', () => {
	assertEq(mod.resolveOverlayOpacity(0), 0)
	assertEq(mod.resolveOverlayOpacity(0.5), 0.5)
	assertEq(mod.resolveOverlayOpacity(1), 1)
	assertEq(mod.resolveOverlayOpacity(-0.3), 0)
	assertEq(mod.resolveOverlayOpacity(1.8), 1)
	assertEq(mod.resolveOverlayOpacity(0.3333333), 0.3333)
	assertEq(mod.resolveOverlayOpacity(null), null)
	assertEq(mod.resolveOverlayOpacity(undefined), null)
	assertEq(mod.resolveOverlayOpacity(NaN), null)
	assertEq(mod.resolveOverlayOpacity(Infinity), null)
})

await test('resolveOverlayBackground：background 优先于 opacity，透明 opacity=0 生效，未传时返回空串', () => {
	assertEq(mod.resolveOverlayBackground('', null), '')
	assertEq(mod.resolveOverlayBackground('   ', undefined), '')
	assertEq(mod.resolveOverlayBackground('', 0), 'rgba(0, 0, 0, 0)')
	assertEq(mod.resolveOverlayBackground('', 0.72), 'rgba(0, 0, 0, 0.72)')
	assertEq(mod.resolveOverlayBackground('  rgba(15, 23, 42, 0.6)  ', 0.2), 'rgba(15, 23, 42, 0.6)')
	assertEq(mod.resolveOverlayBackground('transparent', 0.8), 'transparent')
})

await test('resolveOverlayBlur：数字按 px、带单位透传，拒绝 0 / 负数 / 百分比 / 非法串', () => {
	assertEq(mod.resolveOverlayBlur(8), '8px')
	assertEq(mod.resolveOverlayBlur('6'), '6px')
	assertEq(mod.resolveOverlayBlur('10px'), '10px')
	assertEq(mod.resolveOverlayBlur('16rpx'), '16rpx')
	assertEq(mod.resolveOverlayBlur(0), '')
	assertEq(mod.resolveOverlayBlur('0px'), '')
	assertEq(mod.resolveOverlayBlur(-4), '')
	assertEq(mod.resolveOverlayBlur('50%'), '')
	assertEq(mod.resolveOverlayBlur(''), '')
	assertEq(mod.resolveOverlayBlur(null), '')
	assertEq(mod.resolveOverlayBlur('bad'), '')
})

await test('buildOverlayMaskStyle：默认态不覆写 background-color 且不输出 backdrop-filter', () => {
	assertEq(
		mod.buildOverlayMaskStyle({ active: false, duration: 220 }),
		'opacity:0;transition-duration:220ms;'
	)
	assertEq(
		mod.buildOverlayMaskStyle({ active: true, duration: 0 }),
		'opacity:1;transition-duration:0ms;'
	)
})

await test('buildOverlayMaskStyle：按端输出背景色、blur 与动态清零 resetBlur', () => {
	assertEq(
		mod.buildOverlayMaskStyle({
			active: true,
			duration: 300,
			opacity: 0.4,
			blur: 8,
			includeWebkitBlur: false
		}),
		'opacity:1;transition-duration:300ms;background-color:rgba(0, 0, 0, 0.4);backdrop-filter:blur(8px);'
	)
	assertEq(
		mod.buildOverlayMaskStyle({
			active: true,
			duration: 300,
			background: 'rgba(15, 23, 42, 0.5)',
			opacity: 0.9,
			blur: '12rpx',
			includeWebkitBlur: true
		}),
		'opacity:1;transition-duration:300ms;background-color:rgba(15, 23, 42, 0.5);-webkit-backdrop-filter:blur(12rpx);backdrop-filter:blur(12rpx);'
	)
	assertEq(
		mod.buildOverlayMaskStyle({
			active: true,
			duration: 220,
			blur: 0,
			resetBlur: true,
			includeWebkitBlur: true
		}),
		'opacity:1;transition-duration:220ms;-webkit-backdrop-filter:none;backdrop-filter:none;'
	)
	assertEq(
		mod.buildOverlayMaskStyle({
			active: true,
			duration: 220,
			blur: 0,
			resetBlur: true,
			includeWebkitBlur: false
		}),
		'opacity:1;transition-duration:220ms;backdrop-filter:none;'
	)
})

await test('resolveOverlayPosition：合法 position 优先，否则回退 center 布尔配置', () => {
	assertEq(mod.resolveOverlayPosition('bottom', true), 'bottom')
	assertEq(mod.resolveOverlayPosition('top', false), 'top')
	assertEq(mod.resolveOverlayPosition('left', true), 'left')
	assertEq(mod.resolveOverlayPosition('right', false), 'right')
	assertEq(mod.resolveOverlayPosition('center', false), 'center')
	assertEq(mod.resolveOverlayPosition('', true), 'center')
	assertEq(mod.resolveOverlayPosition('', false), '')
	assertEq(mod.resolveOverlayPosition(undefined, true), 'center')
	assertEq(mod.resolveOverlayPosition('unknown', false), '')
})

await test('buildOverlayContentStyle：与遮罩同步透明度与时长，并支持关闭淡入、停靠铺满与显式宽高复位', () => {
	assertEq(mod.buildOverlayContentStyle(false, 220), 'opacity:0;transition-duration:220ms;')
	assertEq(mod.buildOverlayContentStyle(true, 450), 'opacity:1;transition-duration:450ms;')
	assertEq(mod.buildOverlayContentStyle(true, -10), 'opacity:1;transition-duration:220ms;')
	assertEq(
		mod.buildOverlayContentStyle(false, 220, { fade: false, position: 'bottom', height: 220, resetSize: true }),
		'opacity:1;transition-duration:0ms;width:100%;height:220px;'
	)
	assertEq(
		mod.buildOverlayContentStyle(false, 220, { fade: false, position: 'left', width: '80%', resetSize: true }),
		'opacity:1;transition-duration:0ms;width:80%;height:100%;'
	)
	assertEq(
		mod.buildOverlayContentStyle(true, 220, { fade: true, position: 'center', width: 290, resetSize: true }),
		'opacity:1;transition-duration:220ms;width:290px;height:auto;'
	)
	assertEq(
		mod.buildOverlayContentStyle(true, 220, { fade: true, position: 'center', resetSize: true }),
		'opacity:1;transition-duration:220ms;width:auto;height:auto;'
	)
})

await test('index.scss 蒸汽模式规范守卫：无关系选择器/伪类、hidden 位于基础类之后、初始 opacity 在 transition 之前', () => {
	const scss = readFileSync(
		join(root, 'uni_modules/vapor-ui/components/vp-overlay/index.scss'),
		'utf8'
	)
	const stripped = scss.replace(/\/\*[\s\S]*?\*\//g, '')
	assert(!/\.vp-overlay[^\n{]*\s>\s/.test(stripped), '不应存在子代选择器 >')
	assert(!/:(active|hover|before|after|first-child|nth-child)/.test(stripped), '不应存在蒸汽模式不支持的伪类/伪元素')
	assert(!/max-(width|height)\s*:[^;]*%/.test(stripped), 'App 端 max-width / max-height 不支持百分比单位')
	const rootIdx = stripped.indexOf('.vp-overlay {')
	const noMaskIdx = stripped.indexOf('.vp-overlay--no-mask-bottom {')
	const hiddenIdx = stripped.indexOf('.vp-overlay--hidden {')
	assert(rootIdx >= 0 && noMaskIdx > rootIdx, '.vp-overlay--no-mask-* 必须声明在 .vp-overlay 之后以覆盖四边定位')
	assert(hiddenIdx > noMaskIdx, '.vp-overlay--hidden 必须声明在基础类与无遮罩类之后以覆盖 display: flex')
	const maskBlock = stripped.slice(stripped.indexOf('.vp-overlay__mask {'), stripped.indexOf('}', stripped.indexOf('.vp-overlay__mask {')))
	assert(
		maskBlock.indexOf('opacity: 0;') < maskBlock.indexOf('transition-property:'),
		'.vp-overlay__mask 的起始 opacity: 0 必须声明在 transition-property 之前'
	)
	assert(stripped.includes('@media (prefers-color-scheme: dark)'), '应包含深色模式适配')
})

await test('vp-popup 复用 vp-overlay 守卫：使用 vp-overlay、无残留独立滚动锁、起始 transform 在 transition 之前', () => {
	const popupUvue = readFileSync(
		join(root, 'uni_modules/vapor-ui/components/vp-popup/vp-popup.uvue'),
		'utf8'
	)
	const popupScss = readFileSync(
		join(root, 'uni_modules/vapor-ui/components/vp-popup/index.scss'),
		'utf8'
	).replace(/\/\*[\s\S]*?\*\//g, '')
	assert(popupUvue.includes('<vp-overlay'), 'vp-popup 应基于 vp-overlay 构建')
	assert(!popupUvue.includes('lockPageScroll'), 'vp-popup 不应再重复持有独立 Web 滚动锁')
	assert(!popupUvue.includes('enterTimer'), 'vp-popup 不应再重复维护显隐过渡定时器')
	assert(popupScss.includes('.vp-popup__mask.vp-popup__mask'), 'vp-popup 应通过双类选择器保留 --vp-popup-mask 覆写')
	assert(!/\.vp-popup[^\n{]*\s>\s/.test(popupScss), 'vp-popup/index.scss 不应存在子代选择器 >')
	const centerIdx = popupScss.indexOf('.vp-popup__panel--center {')
	const panelIdx = popupScss.indexOf('.vp-popup__panel {')
	assert(centerIdx >= 0 && panelIdx > centerIdx, 'vp-popup 起始 transform 类必须声明在 .vp-popup__panel transition-property 之前')
})

await test('vp-loading 全屏遮罩模式复用 vp-overlay 守卫：使用 vp-overlay、无残留独立滚动锁、保留遮罩主题变量', () => {
	const loadingUvue = readFileSync(
		join(root, 'uni_modules/vapor-ui/components/vp-loading/vp-loading.uvue'),
		'utf8'
	)
	const loadingScss = readFileSync(
		join(root, 'uni_modules/vapor-ui/components/vp-loading/index.scss'),
		'utf8'
	).replace(/\/\*[\s\S]*?\*\//g, '')
	assert(loadingUvue.includes('<vp-overlay'), 'vp-loading 全屏遮罩模式应基于 vp-overlay 构建')
	assert(!loadingUvue.includes('lockPageScroll'), 'vp-loading 不应再重复持有独立 Web 滚动锁')
	assert(loadingScss.includes('.vp-loading-overlay__mask.vp-loading-overlay__mask'), 'vp-loading 应通过双类选择器保留 --vp-loading-overlay-bg 覆写')
	assert(!loadingScss.includes('.vp-loading-overlay--hidden'), 'vp-loading 不应再保留手写常驻隐藏类')
})

console.log(`\n共 ${passed + failed} 项测试，通过 ${passed} 项，失败 ${failed} 项\n`)
if (failed > 0) {
	for (const item of failures) {
		console.error(`  - ${item.name}: ${item.message}`)
	}
	process.exit(1)
}
