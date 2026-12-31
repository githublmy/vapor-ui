#!/usr/bin/env node
/**
 * vp-icon 自定义图标扩展通道与解析中心回归测试
 *
 *   node tools/verify-icon.mjs
 */

import { createRequire } from 'node:module'
import { mkdtempSync, existsSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-icon] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-icon-test-'))
process.on('exit', () => {
	try { rmSync(outDir, { recursive: true, force: true }) } catch {}
})

const outFile = join(outDir, 'icon_bundle.cjs')
esbuild.buildSync({
	stdin: {
		contents: `
			export * as icon from './uni_modules/vapor-ui/utils/icon.ts'
			export * as icons from './uni_modules/vapor-ui/components/vp-icon/icons.ts'
			export * as nl from './uni_modules/vapor-ui/components/vp-notify/notify-logic.ts'
		`,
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

const { icon, icons, nl } = require(outFile)

let passed = 0
let failed = 0
function assert(cond, msg) { if (!cond) throw new Error(msg || 'assertion failed') }
function assertEq(a, b, msg) {
	if (JSON.stringify(a) !== JSON.stringify(b)) {
		throw new Error(`${msg || 'mismatch'}: expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`)
	}
}
async function test(name, fn) {
	icon.resetIconRegistry()
	try {
		await fn()
		console.log(`  ✓ ${name}`)
		passed++
	} catch (e) {
		console.error(`  ✗ ${name}: ${e && e.message ? e.message : e}`)
		failed++
	} finally {
		icon.resetIconRegistry()
	}
}

console.log('\nvp-icon 回归测试\n')

await test('内置图标解析与非法名拦截', () => {
	const search = icon.resolveIcon('search')
	assertEq(search, {
		kind: 'font',
		glyph: icons.iconGlyphs['search'],
		fontFamily: icons.iconFontFamily,
		isBuiltin: true
	})
	assertEq(icon.hasIcon('search'), true)
	assertEq(icon.hasIcon('  search  '), true)
	assertEq(icon.resolveIcon(''), { kind: 'none' })
	assertEq(icon.resolveIcon('not-exist-icon'), { kind: 'none' })
	assertEq(icon.hasIcon('not-exist-icon'), false)
	assertEq(icon.hasIcon('toString'), false)
	assertEq(icon.hasIcon('__proto__'), false)
})

await test('码点归一化：覆盖字符、转义、实体、数字与防误判', () => {
	assertEq(icon.normalizeIconGlyph('\ue601'), '\ue601')
	assertEq(icon.normalizeIconGlyph('🚀'), '🚀')
	assertEq(icon.normalizeIconGlyph(0xe601), '\ue601')
	assertEq(icon.normalizeIconGlyph(58881), '\ue601')
	assertEq(icon.normalizeIconGlyph('\\ue601'), '\ue601')
	assertEq(icon.normalizeIconGlyph('\\u{1f680}'), '🚀')
	assertEq(icon.normalizeIconGlyph('&#xe601;'), '\ue601')
	assertEq(icon.normalizeIconGlyph('&#XE601'), '\ue601')
	assertEq(icon.normalizeIconGlyph('&#58881;'), '\ue601')
	assertEq(icon.normalizeIconGlyph('0xe601'), '\ue601')
	assertEq(icon.normalizeIconGlyph('U+e601'), '\ue601')
	assertEq(icon.normalizeIconGlyph('\\e601'), '\ue601')
	// 允许裸十六进制（注册场景）
	assertEq(icon.normalizeIconGlyph('e601', true), '\ue601')
	assertEq(icon.normalizeIconGlyph('EA08', true), '\uea08')
	// 关闭裸十六进制时避免英文单词被误判为码点
	assertEq(icon.normalizeIconGlyph('face', false), '')
	assertEq(icon.normalizeIconGlyph('cafe', false), '')
	assertEq(icon.normalizeIconGlyph('0xface', false), '\uface')
	// 非法码点与代理项区段拒绝
	assertEq(icon.normalizeIconGlyph(0), '')
	assertEq(icon.normalizeIconGlyph(0xd800), '')
	assertEq(icon.normalizeIconGlyph(0x110000), '')
	assertEq(icon.normalizeIconGlyph('invalid-word'), '')
})

await test('字体族名清洗与 CSS 格式化防注入', () => {
	assertEq(icon.sanitizeFontFamily('biz-icons'), 'biz-icons')
	assertEq(icon.sanitizeFontFamily(" 'My Brand Font' "), 'My Brand Font')
	assertEq(icon.sanitizeFontFamily('foo; color: red'), '')
	assertEq(icon.sanitizeFontFamily('foo} .a{'), '')
	assertEq(icon.sanitizeFontFamily('bad\nfont'), '')
	assertEq(icon.formatFontFamilyCss('biz-icons'), 'biz-icons')
	assertEq(icon.formatFontFamilyCss('My Brand Font'), "'My Brand Font'")
	assertEq(icon.formatFontFamilyCss('123font'), "'123font'")
})

await test('命名图标集注册：prefix:name、prefix prop、合并替换与注销', () => {
	const v0 = icon.iconRegistryVersion.value
	assertEq(icon.registerIconSet('biz', {
		fontFamily: 'biz-icons',
		glyphs: { vip: 'e601', coupon: '\ue602', __proto__: 'e699' }
	}), true)
	assert(icon.iconRegistryVersion.value > v0, '注册后版本号应递增')
	assertEq(icon.getRegisteredIconSets(), ['biz'])

	assertEq(icon.resolveIcon('biz:vip'), {
		kind: 'font',
		glyph: '\ue601',
		fontFamily: 'biz-icons',
		isBuiltin: false
	})
	assertEq(icon.resolveIcon('vip', { prefix: 'biz' }), {
		kind: 'font',
		glyph: '\ue601',
		fontFamily: 'biz-icons',
		isBuiltin: false
	})
	assertEq(icon.hasIcon('biz:coupon'), true)
	// 带前缀未命中时不得回退内置图标
	assertEq(icon.resolveIcon('biz:search'), { kind: 'none' })
	assertEq(icon.hasIcon('biz:missing'), false)
	assertEq(icon.hasIcon('biz:__proto__'), false)

	// 同字体族再次注册应增量合并
	icon.registerIconSet('biz', {
		fontFamily: 'biz-icons',
		glyphs: { gift: '0xe603' }
	})
	assertEq(icon.hasIcon('biz:vip'), true)
	assertEq(icon.hasIcon('biz:gift'), true)

	// 更换字体族时应替换旧字形映射
	icon.registerIconSet('biz', {
		fontFamily: 'biz-icons-v2',
		glyphs: { crown: 'e700' }
	})
	assertEq(icon.hasIcon('biz:vip'), false)
	assertEq(icon.resolveIcon('biz:crown'), {
		kind: 'font',
		glyph: '\ue700',
		fontFamily: 'biz-icons-v2',
		isBuiltin: false
	})

	// 非法前缀与空字体族拒绝
	assertEq(icon.registerIconSet('bad:prefix', { fontFamily: 'x', glyphs: { a: 'e601' } }), false)
	assertEq(icon.registerIconSet('ok', { fontFamily: 'bad;font', glyphs: { a: 'e601' } }), false)

	assertEq(icon.unregisterIconSet('biz'), true)
	assertEq(icon.hasIcon('biz:crown'), false)
})

await test('默认命名空间扩展与覆盖内置图标', () => {
	assertEq(icon.registerIcons({
		search: 'e900',
		'my-badge': '&#xe901;'
	}, { fontFamily: 'custom-default' }), true)

	// 覆盖内置 search
	assertEq(icon.resolveIcon('search'), {
		kind: 'font',
		glyph: '\ue900',
		fontFamily: 'custom-default',
		isBuiltin: false
	})
	// 新增无前缀图标
	assertEq(icon.resolveIcon('my-badge'), {
		kind: 'font',
		glyph: '\ue901',
		fontFamily: 'custom-default',
		isBuiltin: false
	})
	// 未覆盖的内置图标仍走内置 vapor 字体
	assertEq(icon.resolveIcon('home'), {
		kind: 'font',
		glyph: icons.iconGlyphs['home'],
		fontFamily: icons.iconFontFamily,
		isBuiltin: true
	})

	// options.prefix 委托到命名图标集
	assertEq(icon.registerIcons({ star: 'e910' }, { fontFamily: 'extra-font', prefix: 'ext' }), true)
	assertEq(icon.resolveIcon('ext:star'), {
		kind: 'font',
		glyph: '\ue910',
		fontFamily: 'extra-font',
		isBuiltin: false
	})
})

await test('parseIconfontJson 与 registerIconfont 一键接入', () => {
	const mockJson = {
		font_family: 'brand-iconfont',
		glyphs: [
			{ font_class: 'member', name: '会员', unicode: 'e801', unicode_decimal: 59393 },
			{ font_class: 'points', name: '积分', unicode_decimal: 59394 },
			{ name: 'fallback-name', unicode: 'e803' },
			{ font_class: 'constructor', unicode: 'e804' }
		]
	}

	const parsed = icon.parseIconfontJson(mockJson)
	assertEq(parsed.fontFamily, 'brand-iconfont')
	assertEq(parsed.glyphs, {
		member: '\ue801',
		points: '\ue802',
		'fallback-name': '\ue803'
	})

	assertEq(icon.registerIconfont('brand', mockJson), true)
	assertEq(icon.resolveIcon('brand:member'), {
		kind: 'font',
		glyph: '\ue801',
		fontFamily: 'brand-iconfont',
		isBuiltin: false
	})
	assertEq(icon.resolveIcon('brand:points'), {
		kind: 'font',
		glyph: '\ue802',
		fontFamily: 'brand-iconfont',
		isBuiltin: false
	})

	// 支持覆写 fontFamily
	assertEq(icon.registerIconfont('brand2', mockJson, { fontFamily: 'override-font' }), true)
	assertEq(icon.resolveIcon('brand2:member').fontFamily, 'override-font')
})

await test('图片图标直传识别与安全过滤', () => {
	assertEq(icon.isIconImageSource('https://cdn.example.com/a.png'), true)
	assertEq(icon.isIconImageSource('http://cdn.example.com/a.webp'), true)
	assertEq(icon.isIconImageSource('//cdn.example.com/a.png'), true)
	assertEq(icon.isIconImageSource('/static/icons/vip.png'), true)
	assertEq(icon.isIconImageSource('./assets/icon.png'), true)
	assertEq(icon.isIconImageSource('../assets/icon.png'), true)
	assertEq(icon.isIconImageSource('data:image/svg+xml;base64,PHN2Zz48L3N2Zz4='), true)
	assertEq(icon.isIconImageSource('wxfile://tmp_123.png'), true)
	assertEq(icon.isIconImageSource('blob:https://example.com/uuid'), true)

	// 拒绝不安全或非法输入
	assertEq(icon.isIconImageSource('javascript:alert(1)'), false)
	assertEq(icon.isIconImageSource('vbscript:msgbox(1)'), false)
	assertEq(icon.isIconImageSource('data:text/html,<script>1</script>'), false)
	assertEq(icon.isIconImageSource('/'), false)
	assertEq(icon.isIconImageSource('./'), false)
	assertEq(icon.isIconImageSource('search'), false)

	assertEq(icon.resolveIcon('/static/icons/vip.png'), {
		kind: 'image',
		src: '/static/icons/vip.png'
	})
	assertEq(icon.hasIcon('https://cdn.example.com/vip.png'), true)
	assertEq(icon.hasIcon('javascript:alert(1)'), false)
})

await test('命名图片图标与浅/深色双图自动切换', () => {
	assertEq(icon.hasRegisteredImageIcons(), false)
	assertEq(icon.registerImageIcons({
		'brand:logo': {
			light: '/static/logo-light.png',
			dark: '/static/logo-dark.png'
		},
		'brand:medal': '/static/medal.png',
		'brand:bad': 'javascript:alert(1)'
	}), true)
	assertEq(icon.hasRegisteredImageIcons(), true)

	assertEq(icon.resolveIcon('brand:logo', { isDark: false }), {
		kind: 'image',
		src: '/static/logo-light.png'
	})
	assertEq(icon.resolveIcon('brand:logo', { isDark: true }), {
		kind: 'image',
		src: '/static/logo-dark.png'
	})
	// prefix prop 组合查表
	assertEq(icon.resolveIcon('logo', { prefix: 'brand', isDark: true }), {
		kind: 'image',
		src: '/static/logo-dark.png'
	})
	// 无 dark 图时自动回退 light
	assertEq(icon.resolveIcon('brand:medal', { isDark: true }), {
		kind: 'image',
		src: '/static/medal.png'
	})
	assertEq(icon.hasIcon('brand:bad'), false)

	assertEq(icon.unregisterImageIcons(['brand:medal']), true)
	assertEq(icon.hasIcon('brand:medal'), false)
	assertEq(icon.unregisterImageIcons(), true)
	assertEq(icon.hasRegisteredImageIcons(), false)
})

await test('单次 fontFamily 覆写：直显码点、按族名查表与误判防护', () => {
	assertEq(icon.resolveIcon('\uea08', { fontFamily: 'uni-icon' }), {
		kind: 'font',
		glyph: '\uea08',
		fontFamily: 'uni-icon',
		isBuiltin: false
	})
	assertEq(icon.resolveIcon('0xea08', { fontFamily: 'uni-icon' }), {
		kind: 'font',
		glyph: '\uea08',
		fontFamily: 'uni-icon',
		isBuiltin: false
	})
	assertEq(icon.resolveIcon('&#xea08;', { fontFamily: 'uni-icon' }), {
		kind: 'font',
		glyph: '\uea08',
		fontFamily: 'uni-icon',
		isBuiltin: false
	})
	// 普通未注册英文词（即便恰为 4 位十六进制字母）不应误判为码点
	assertEq(icon.resolveIcon('face', { fontFamily: 'uni-icon' }), { kind: 'none' })

	// 命中对应字体族的已注册图标名
	icon.registerIconSet('biz', { fontFamily: 'biz-icons', glyphs: { crown: 'e666' } })
	assertEq(icon.resolveIcon('crown', { fontFamily: 'biz-icons' }), {
		kind: 'font',
		glyph: '\ue666',
		fontFamily: 'biz-icons',
		isBuiltin: false
	})
})

await test('按端字体源解析与 loadIconFont 去重及失败重试', async () => {
	const multiSource = {
		app: '/static/fonts/biz.ttf',
		web: '/static/fonts/biz.woff2',
		mp: 'https://cdn.example.com/biz.woff2'
	}
	assertEq(icon.resolveIconFontSource(multiSource, 'app'), '/static/fonts/biz.ttf')
	assertEq(icon.resolveIconFontSource(multiSource, 'web'), '/static/fonts/biz.woff2')
	assertEq(icon.resolveIconFontSource(multiSource, 'mp'), 'https://cdn.example.com/biz.woff2')
	assertEq(icon.formatLoadFontFaceSource('/static/fonts/biz.ttf'), "url('/static/fonts/biz.ttf')")
	assertEq(icon.formatLoadFontFaceSource("url('/static/fonts/biz.ttf')"), "url('/static/fonts/biz.ttf')")
	// iconfont.cn 协议相对链接自动补全 https:，并支持 Web 子路径基址拼接
	assertEq(
		icon.formatLoadFontFaceSource('//at.alicdn.com/t/a/font_5084034.woff2?t=1'),
		"url('https://at.alicdn.com/t/a/font_5084034.woff2?t=1')"
	)
	assertEq(
		icon.formatLoadFontFaceSource("url('//at.alicdn.com/t/a/font_5084034.ttf')"),
		"url('https://at.alicdn.com/t/a/font_5084034.ttf')"
	)
	assertEq(
		icon.resolveWebFontUrl('/static/fonts/biz.woff2', '/vapor-ui/demo/'),
		'/vapor-ui/demo/static/fonts/biz.woff2'
	)
	assertEq(
		icon.resolveWebFontUrl('/vapor-ui/demo/static/fonts/biz.woff2', '/vapor-ui/demo/'),
		'/vapor-ui/demo/static/fonts/biz.woff2'
	)
	assertEq(
		icon.formatLoadFontFaceSource('/static/fonts/biz.woff2', '/vapor-ui/demo/'),
		"url('/vapor-ui/demo/static/fonts/biz.woff2')"
	)
	assertEq(icon.formatLoadFontFaceSource('javascript:alert(1)'), '')

	const calls = []
	let shouldFail = false
	globalThis.uni = {
		loadFontFace(opts) {
			calls.push(opts)
			if (shouldFail) {
				opts.fail && opts.fail({ errMsg: 'network error' })
			} else {
				opts.success && opts.success({ errMsg: 'loadFontFace:ok' })
			}
		}
	}
	try {
		const r1 = await icon.loadIconFont('biz-icons', '/static/fonts/biz.ttf')
		assertEq(r1, {
			loaded: true,
			family: 'biz-icons',
			source: "url('/static/fonts/biz.ttf')",
			skipped: false
		})
		assertEq(calls.length, 1)
		assertEq(calls[0].global, true)

		// 同字体族同源再次加载应去重跳过
		const r2 = await icon.loadIconFont('biz-icons', '/static/fonts/biz.ttf')
		assertEq(r2.skipped, true)
		assertEq(calls.length, 1)

		// 失败后自动释放占位，允许后续重试成功
		shouldFail = true
		const rFail = await icon.loadIconFont('retry-font', 'https://cdn.example.com/retry.ttf')
		assertEq(rFail.loaded, false)
		assertEq(calls.length, 2)

		shouldFail = false
		const rRetry = await icon.loadIconFont('retry-font', 'https://cdn.example.com/retry.ttf')
		assertEq(rRetry.loaded, true)
		assertEq(calls.length, 3)
	} finally {
		delete globalThis.uni
	}
})

await test('parseIconfontCss 与 registerIconfontCss 直接解析 iconfont.cn 样式表', () => {
	const css = `
		@font-face {
			font-family: "iconfont-5084034";
			src: url('//at.alicdn.com/t/a/font_5084034.woff2?t=123') format('woff2'),
			     url('//at.alicdn.com/t/a/font_5084034.ttf?t=123') format('truetype');
		}
		.icon-youxiang:before { content: "\\e603"; }
		.icon-weixin::before { content: "\\e653"; }
		.icon-__proto__:before { content: "\\e699"; }
	`
	const parsed = icon.parseIconfontCss(css, 'icon-')
	assertEq(parsed.fontFamily, 'iconfont-5084034')
	assertEq(parsed.source, {
		app: 'https://at.alicdn.com/t/a/font_5084034.ttf?t=123',
		web: 'https://at.alicdn.com/t/a/font_5084034.woff2?t=123',
		mp: 'https://at.alicdn.com/t/a/font_5084034.woff2?t=123'
	})
	assertEq(parsed.glyphs, {
		youxiang: '\ue603',
		weixin: '\ue653'
	})

	assertEq(icon.registerIconfontCss('ext', css, { stripPrefix: 'icon-' }), true)
	assertEq(icon.resolveIcon('ext:weixin'), {
		kind: 'font',
		glyph: '\ue653',
		fontFamily: 'iconfont-5084034',
		isBuiltin: false
	})
	assertEq(icon.hasIcon('ext:__proto__'), false)
})

await test('下游联动：vp-notify resolveNotifyIconName 兼容 hasIcon 校验函数', () => {
	icon.registerIconSet('biz', { fontFamily: 'biz-icons', glyphs: { notice: 'e650' } })
	assertEq(nl.resolveNotifyIconName('primary', 'biz:notice', icon.hasIcon), 'biz:notice')
	assertEq(nl.resolveNotifyIconName('primary', '/static/icons/bell.png', icon.hasIcon), '/static/icons/bell.png')
	assertEq(nl.resolveNotifyIconName('primary', 'biz:missing', icon.hasIcon), '')
	assertEq(nl.resolveNotifyIconName('success', 'none', icon.hasIcon), '')
	assertEq(nl.resolveNotifyIconName('success', '', icon.hasIcon), 'check-circle')
})

console.log(`\n通过 ${passed} 项，失败 ${failed} 项\n`)
if (failed > 0) process.exit(1)
