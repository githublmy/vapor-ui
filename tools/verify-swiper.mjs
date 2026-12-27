#!/usr/bin/env node
/**
 * vp-swiper 轮播图纯逻辑回归测试
 *
 *   node tools/verify-swiper.mjs
 */

import { createRequire } from 'node:module'
import { mkdtempSync, existsSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-swiper] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-swiper-test-'))
process.on('exit', () => {
	try { rmSync(outDir, { recursive: true, force: true }) } catch {}
})

const outFile = join(outDir, 'swiper_bundle.cjs')
esbuild.buildSync({
	stdin: {
		contents: `export * as sw from './uni_modules/vapor-ui/components/vp-swiper/swiper-logic.ts'`,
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

console.log('\nvp-swiper 回归测试\n')

test('normalizeSwiperList：兼容字符串与对象、自定义字段名与重复 key 去重', () => {
	assertEq(sw.normalizeSwiperList(null), [])
	assertEq(sw.normalizeSwiperList([]), [])

	const list = sw.normalizeSwiperList(
		[
			' https://a.test/1.jpg ',
			{ id: 'hero', image: 'https://a.test/2.jpg', title: '新品发布', badge: 'HOT' },
			{ id: 'hero', src: 'https://a.test/3.jpg', caption: '自定义标题', background: '#0f172a' },
			{ cover: 'https://a.test/4.jpg', caption: '自定义地址' },
			null
		],
		'cover',
		'caption'
	)

	assertEq(list.length, 4)
	assertEq(list[0].url, 'https://a.test/1.jpg')
	assertEq(list[0].key, 'slide-0')
	assertEq(list[1].key, 'hero')
	assertEq(list[1].url, 'https://a.test/2.jpg')
	assertEq(list[1].title, '新品发布')
	assertEq(list[1].badge, 'HOT')
	assertEq(list[2].key, 'hero-2')
	assertEq(list[2].url, 'https://a.test/3.jpg')
	assertEq(list[2].title, '自定义标题')
	assertEq(list[2].background, '#0f172a')
	assertEq(list[3].url, 'https://a.test/4.jpg')
	assertEq(list[3].title, '自定义地址')
})

test('clampSwiperIndex 与 stepSwiperIndex：循环与非循环边界控制', () => {
	assertEq(sw.clampSwiperIndex(-2, 4), 0)
	assertEq(sw.clampSwiperIndex(99, 4), 3)
	assertEq(sw.clampSwiperIndex(2.8, 4), 2)
	assertEq(sw.clampSwiperIndex(1, 0), 0)
	assertEq(sw.clampSwiperIndex(NaN, 3), 0)

	// circular=true
	assertEq(sw.stepSwiperIndex(0, -1, 4, true), 3)
	assertEq(sw.stepSwiperIndex(3, 1, 4, true), 0)
	assertEq(sw.stepSwiperIndex(1, 2, 4, true), 3)
	assertEq(sw.stepSwiperIndex(0, -5, 4, true), 3)

	// circular=false
	assertEq(sw.stepSwiperIndex(0, -1, 4, false), 0)
	assertEq(sw.stepSwiperIndex(3, 1, 4, false), 3)
	assertEq(sw.stepSwiperIndex(1, 1, 4, false), 2)

	// 单项与空表
	assertEq(sw.stepSwiperIndex(0, 1, 1, true), 0)
	assertEq(sw.stepSwiperIndex(0, -1, 0, true), 0)
})

test('高度、圆角、露边、间距与卡片缩放归一化', () => {
	assertEq(sw.resolveSwiperHeight(undefined), '180px')
	assertEq(sw.resolveSwiperHeight(220), '220px')
	assertEq(sw.resolveSwiperHeight('360rpx'), '360rpx')
	assertEq(sw.resolveSwiperHeight(-20), '180px')

	assertEq(sw.resolveSwiperRadius('none'), '0px')
	assertEq(sw.resolveSwiperRadius('small'), '6px')
	assertEq(sw.resolveSwiperRadius('medium'), '8px')
	assertEq(sw.resolveSwiperRadius('large'), '12px')
	assertEq(sw.resolveSwiperRadius(16), '16px')
	assertEq(sw.resolveSwiperRadius(0), '0px')

	assertEq(sw.resolveSwiperMargin(undefined), '0px')
	assertEq(sw.resolveSwiperMargin(28), '28px')
	assertEq(sw.resolveSwiperMargin('40rpx'), '40rpx')
	assertEq(sw.resolveSwiperMargin('10%'), '0px')
	assertEq(sw.hasSwiperPeekMargin('0px', '0px'), false)
	assertEq(sw.hasSwiperPeekMargin('28px', '0px'), true)
	assertEq(sw.hasSwiperPeekMargin('0px', '40rpx'), true)

	assertEq(sw.resolveSwiperSpacingPx(12, 375), 12)
	assertEq(sw.resolveSwiperSpacingPx('24rpx', 375), 12)
	assertEq(sw.resolveSwiperSpacingPx(-5, 375), 0)

	assertEq(sw.resolveSwiperCardScale(false), 1)
	assertEq(sw.resolveSwiperCardScale(true), 0.9)
	assertEq(sw.resolveSwiperCardScale(0.85), 0.85)
	assertEq(sw.resolveSwiperCardScale(0.3), 0.7)
	assertEq(sw.resolveSwiperCardScale(1.2), 1)
})

test('自动播放间隔、时长、指示器类型与方位归一化', () => {
	assertEq(sw.resolveSwiperInterval(undefined), 3500)
	assertEq(sw.resolveSwiperInterval(100), 500)
	assertEq(sw.resolveSwiperInterval(999999), 60000)
	assertEq(sw.resolveSwiperDuration(0), 0)
	assertEq(sw.resolveSwiperDuration(-10), 0)
	assertEq(sw.resolveSwiperDuration(5000), 3000)

	assertEq(sw.resolveSwiperIndicatorType('dot'), 'dot')
	assertEq(sw.resolveSwiperIndicatorType('line'), 'line')
	assertEq(sw.resolveSwiperIndicatorType('number'), 'number')
	assertEq(sw.resolveSwiperIndicatorType('invalid'), 'pill')

	assertEq(sw.resolveSwiperIndicatorPosition('', false), 'bottom')
	assertEq(sw.resolveSwiperIndicatorPosition('', true), 'right')
	assertEq(sw.resolveSwiperIndicatorPosition('outside', true), 'outside')
	assertEq(sw.resolveSwiperIndicatorPosition('unknown', false), 'bottom')

	assertEq(sw.resolveSwiperEasing('easeOutCubic'), 'easeOutCubic')
	assertEq(sw.resolveSwiperEasing('bounce'), 'default')
	assertEq(sw.resolveSwiperImageMode('aspectFit'), 'aspectFit')
	assertEq(sw.resolveSwiperImageMode('cover'), 'aspectFill')
})

test('单图优化与箭头禁用态', () => {
	assertEq(sw.shouldShowSwiperIndicator(true, 0, true), false)
	assertEq(sw.shouldShowSwiperIndicator(true, 1, true), false)
	assertEq(sw.shouldShowSwiperIndicator(true, 1, false), true)
	assertEq(sw.shouldShowSwiperIndicator(true, 3, true), true)
	assertEq(sw.shouldShowSwiperIndicator(false, 3, true), false)

	assertEq(sw.shouldEnableSwiperCircular(true, 1), false)
	assertEq(sw.shouldEnableSwiperCircular(true, 2), true)
	assertEq(sw.shouldEnableSwiperAutoplay(true, 1), false)
	assertEq(sw.shouldEnableSwiperAutoplay(true, 2), true)

	assertEq(sw.buildSwiperArrowDisabled(0, 3, true), { prevDisabled: false, nextDisabled: false })
	assertEq(sw.buildSwiperArrowDisabled(0, 3, false), { prevDisabled: true, nextDisabled: false })
	assertEq(sw.buildSwiperArrowDisabled(2, 3, false), { prevDisabled: false, nextDisabled: true })
	assertEq(sw.buildSwiperArrowDisabled(1, 3, false), { prevDisabled: false, nextDisabled: false })
	assertEq(sw.buildSwiperArrowDisabled(0, 1, true), { prevDisabled: true, nextDisabled: true })
})

test('视口、滑块间距与卡片缩放样式拼装', () => {
	assertEq(
		sw.buildSwiperViewportStyle({ height: '200px', radius: '12px', peekMode: false, background: '#111827' }),
		'height:200px;border-radius:12px;background-color:#111827;'
	)
	assertEq(
		sw.buildSwiperViewportStyle({ height: '200px', radius: '12px', peekMode: true, background: '' }),
		'height:200px;'
	)
	assertEq(sw.buildSwiperSlideStyle({ spacingPx: 12, vertical: false }), 'padding-left:6px;padding-right:6px;')
	assertEq(sw.buildSwiperSlideStyle({ spacingPx: 12, vertical: true }), 'padding-top:6px;padding-bottom:6px;')
	assertEq(
		sw.buildSwiperCardStyle({
			radius: '12px',
			peekMode: true,
			spacingPx: 12,
			cardScale: 0.9,
			active: false,
			itemBackground: 'linear-gradient(to right, #2563eb, #0ea5e9)'
		}),
		'border-radius:12px;transform:scale(0.9);opacity:0.86;background-image:linear-gradient(to right, #2563eb, #0ea5e9);background-color:transparent;'
	)
})

console.log(`\n通过 ${passed} 项，失败 ${failed} 项\n`)
if (failed > 0) process.exit(1)
