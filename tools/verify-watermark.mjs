#!/usr/bin/env node
/**
 * vp-watermark 水印组件纯逻辑、双引擎几何对齐与样式规范回归测试
 *
 *   node tools/verify-watermark.mjs
 */

import { createRequire } from 'node:module'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-watermark] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-watermark-test-'))
process.on('exit', () => {
	try {
		rmSync(outDir, { recursive: true, force: true })
	} catch {}
})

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

const logic = loadModule('uni_modules/vapor-ui/components/vp-watermark/watermark-logic.ts')
const styleUtils = loadModule('uni_modules/vapor-ui/utils/style.ts')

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

/** 轻量 Canvas 2D Mock，记录平移/旋转/绘制与像素灰度操作 */
function createMockCtx(pixelRgba) {
	const ops = []
	let lastTranslate = { x: 0, y: 0 }
	return {
		ops,
		fillStyle: '',
		globalAlpha: 1,
		font: '',
		textAlign: 'left',
		textBaseline: 'alphabetic',
		save() { ops.push({ op: 'save' }) },
		restore() { ops.push({ op: 'restore' }) },
		clearRect(x, y, w, h) { ops.push({ op: 'clearRect', x, y, w, h }) },
		translate(x, y) {
			lastTranslate = { x, y }
			ops.push({ op: 'translate', x, y })
		},
		rotate(rad) { ops.push({ op: 'rotate', rad }) },
		measureText(text) { return { width: String(text).length * 10 } },
		fillText(text, x, y) {
			ops.push({ op: 'fillText', text, x, y, cx: lastTranslate.x, cy: lastTranslate.y, fillStyle: this.fillStyle, textAlign: this.textAlign })
		},
		drawImage(img, x, y, w, h) {
			ops.push({ op: 'drawImage', img, x, y, w, h, cx: lastTranslate.x, cy: lastTranslate.y })
		},
		getImageData(x, y, w, h) {
			return { width: w, height: h, data: new Uint8ClampedArray(pixelRgba || [255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 0, 0]) }
		},
		putImageData(imgData) {
			ops.push({ op: 'putImageData', data: Array.from(imgData.data) })
		}
	}
}

async function run() {
	console.log('\n[verify-watermark] 开始回归测试...')

	await test('1. 文案拆分、主题颜色与基础参数归一化', () => {
		assertEq(JSON.stringify(logic.resolveWatermarkLines('')), '[]')
		assertEq(JSON.stringify(logic.resolveWatermarkLines('vapor-ui\n机密文件\r\n  ')), '["vapor-ui","机密文件"]')
		assertEq(JSON.stringify(logic.resolveWatermarkLines(['A', 'B\nC', '  '])), '["A","B","C"]')
		assertEq(logic.resolveWatermarkColor('', false), logic.DEFAULT_WATERMARK_COLOR_LIGHT)
		assertEq(logic.resolveWatermarkColor('', true), logic.DEFAULT_WATERMARK_COLOR_DARK)
		assertEq(logic.resolveWatermarkColor('', false, 0.2), 'rgba(15, 23, 42, 0.6)', '低 opacity 图文场景应自动补偿文字透明度')
		assertEq(logic.resolveWatermarkColor('rgba(37,99,235,0.2)', true, 0.2), 'rgba(37,99,235,0.2)', '显式传入 color 时保持原值')
		assertEq(logic.resolveWebImageUrl('/static/logo.png', '/vapor-ui/demo/'), '/vapor-ui/demo/static/logo.png', 'Web 子路径应自动补齐 base')
		assertEq(logic.resolveWebImageUrl('/vapor-ui/demo/static/logo.png', '/vapor-ui/demo/'), '/vapor-ui/demo/static/logo.png', '已含 base 不重复拼接')
		assertEq(logic.resolveWebImageUrl('https://cdn.example.com/a.png', '/vapor-ui/demo/'), 'https://cdn.example.com/a.png', '网络 URL 原样保留')
		assertEq(logic.resolveWebImageUrl('data:image/png;base64,AAA', '/vapor-ui/demo/'), 'data:image/png;base64,AAA', 'DataURL 原样保留')
		assertEq(logic.normalizeWatermarkOpacity(-0.5), 0)
		assertEq(logic.normalizeWatermarkOpacity(1.8), 1)
		assertEq(logic.normalizeWatermarkOpacity(0.25), 0.25)
		assertEq(logic.normalizeWatermarkRotate(-220), -180)
		assertEq(logic.normalizeWatermarkRotate(200), 180)
		assertEq(logic.normalizeWatermarkFontSize(6), 10)
		assertEq(logic.normalizeWatermarkFontSize(80), 48)
		assertEq(logic.resolveWatermarkLineHeight(0, 14), 20)
		assertEq(logic.resolveWatermarkFontWeight('bold'), '700')
		assertEq(logic.resolveWatermarkFontWeight('medium'), '500')
		assertEq(logic.resolveWatermarkFontWeight(600), '600')
		assertEq(logic.resolveWatermarkFontStyle('italic'), 'italic')
		assertEq(logic.resolveWatermarkFontStyle('oblique'), 'normal')
		assertEq(logic.resolveWatermarkTextAlign('right'), 'right')
		assertEq(logic.resolveWatermarkTextAlign('justify'), 'center')
		assertEq(styleUtils.VP_Z_INDEX.watermark, logic.DEFAULT_WATERMARK_Z_INDEX, 'zIndex 阶梯与 style.ts 保持一致')
	})

	await test('2. 图片尺寸按原图比例自适应与周期几何计算', () => {
		const autoLandscape = logic.resolveWatermarkImageDrawSize(0, 0, 120, 64, 200, 100)
		assertEq(autoLandscape.width, 64)
		assertEq(autoLandscape.height, 32)

		const widthOnly = logic.resolveWatermarkImageDrawSize(40, 0, 120, 64, 200, 100)
		assertEq(widthOnly.width, 40)
		assertEq(widthOnly.height, 20)

		const heightOnly = logic.resolveWatermarkImageDrawSize(0, 30, 120, 64, 100, 200)
		assertEq(heightOnly.width, 15)
		assertEq(heightOnly.height, 30)

		const metricsStagger = logic.computeWatermarkTileMetrics({
			width: 120,
			height: 60,
			gapX: 60,
			gapY: 40,
			stagger: true
		})
		assertEq(metricsStagger.stepX, 180)
		assertEq(metricsStagger.stepY, 100)
		assertEq(metricsStagger.periodW, 180)
		assertEq(metricsStagger.periodH, 200, '交错模式仅周期高度翻倍，省一半显存')

		const metricsGrid = logic.computeWatermarkTileMetrics({
			width: 120,
			height: 60,
			gapX: 60,
			gapY: 40,
			stagger: false
		})
		assertEq(metricsGrid.periodW, 180)
		assertEq(metricsGrid.periodH, 100)
	})

	await test('3. Canvas 2D 3×3 周期环绕绘制、图文混排与灰度像素处理', () => {
		const ctx = createMockCtx()
		const metrics = logic.computeWatermarkTileMetrics({
			width: 120,
			height: 60,
			gapX: 40,
			gapY: 40,
			rotate: -22,
			stagger: true
		})
		logic.renderWatermarkTileToCanvas(ctx, {
			metrics,
			lines: ['vapor-ui', '2026-12-29'],
			color: 'rgba(15, 23, 42, 0.12)',
			opacity: 0.8,
			fontSize: 14,
			fontWeight: '400',
			fontStyle: 'normal',
			fontFamily: 'sans-serif',
			lineHeight: 20,
			textAlign: 'center',
			imageEl: { tag: 'logo' },
			imageDrawWidth: 32,
			imageDrawHeight: 32,
			imageTextGap: 6,
			grayscale: true
		})

		const draws = ctx.ops.filter((o) => o.op == 'drawImage')
		const texts = ctx.ops.filter((o) => o.op == 'fillText')
		const rotates = ctx.ops.filter((o) => o.op == 'rotate')
		assert(draws.length >= 3, '交错环绕绘制应覆盖主锚点及跨边接缝副本，实际 ' + draws.length)
		assertEq(rotates.length, draws.length, '每个绘制单元均应调用 ctx.rotate 应用旋转角度')
		const expectedRad = (-22 * Math.PI) / 180
		assert(rotates.every((r) => typeof r.rad == 'number' && Number.isFinite(r.rad) && Math.abs(r.rad - expectedRad) < 1e-6), 'ctx.rotate 弧度必须精确等于 -22deg 且非 NaN')
		assertEq(texts.length, draws.length * 2, '每个图文单元应绘制 2 行文字')
		// 验证奇偶行主锚点精确落在 (stepX*0.5, stepY*0.5) 与 (stepX, stepY*1.5) 以及左环绕 (0, stepY*1.5)
		assert(draws.some((d) => d.cx == 80 && d.cy == 50), '应包含第 0 行主锚点 (80, 50)')
		assert(draws.some((d) => d.cx == 160 && d.cy == 150), '应包含第 1 行右锚点 (160, 150)')
		assert(draws.some((d) => d.cx == 0 && d.cy == 150), '应包含第 1 行左环绕接缝锚点 (0, 150)')

		const grayOk = logic.applyGrayscaleToCanvas(ctx, 3, 1)
		assert(grayOk, 'applyGrayscaleToCanvas 应成功处理像素')
		const putOp = ctx.ops.find((o) => o.op == 'putImageData')
		assert(putOp != null, '应调用 putImageData 写回灰度像素')
		// 纯红 (255,0,0,255) -> 0.299*255 ≈ 76；纯绿 (0,255,0,255) -> 0.587*255 ≈ 150；透明像素保持 0
		assertEq(putOp.data[0], 76)
		assertEq(putOp.data[1], 76)
		assertEq(putOp.data[2], 76)
		assertEq(putOp.data[3], 255)
		assertEq(putOp.data[4], 150)
		assertEq(putOp.data[11], 0)
	})

	await test('4. App 拍平 DOM 网格与 Canvas 周期引擎锚点坐标像素级一致及上限保护', () => {
		const metrics = logic.computeWatermarkTileMetrics({
			width: 120,
			height: 60,
			gapX: 40,
			gapY: 40,
			offsetX: 0,
			offsetY: 0,
			rotate: -22,
			stagger: true
		})
		const tiles = logic.buildWatermarkDomTiles({
			areaWidth: 360,
			areaHeight: 240,
			metrics,
			lines: ['vapor-ui'],
			fontSize: 14,
			lineHeight: 20,
			hasImage: false,
			imageDrawWidth: 0,
			imageDrawHeight: 0,
			imageTextGap: 6,
			opacity: 0.9
		})
		assert(tiles.length > 0, 'DOM 网格应生成瓦片')
		assert(tiles.some((t) => t.cx == 80 && t.cy == 50), 'DOM 网格第 0 行第 0 列中心必须与 Canvas 主锚点 (80, 50) 重合')
		assert(tiles.some((t) => t.cx == 160 && t.cy == 150), 'DOM 网格第 1 行第 0 列中心必须与 Canvas 错位锚点 (160, 150) 重合')
		assert(tiles[0].style.includes('rotate(-22deg)') && tiles[0].style.includes('opacity:0.9'), '瓦片样式应包含旋转与不透明度')

		// 极端超高容器节点上限保护
		const capped = logic.buildWatermarkDomTiles({
			areaWidth: 400,
			areaHeight: 20000,
			metrics,
			lines: ['cap'],
			fontSize: 14,
			lineHeight: 20,
			hasImage: false,
			imageDrawWidth: 0,
			imageDrawHeight: 0,
			imageTextGap: 6,
			opacity: 1
		})
		assert(capped.length <= logic.MAX_WATERMARK_DOM_TILES, '极端超高容器瓦片数不得超过上限')

		// background-image CSS 构造
		const bgCss = logic.buildWatermarkCanvasBgStyle('data:image/png;base64,AAAA', metrics)
		assert(bgCss.includes('background-image:url(data:image/png;base64,AAAA);'), '应构造无引号 url() 兼容 Web 与小程序')
		assert(bgCss.includes('background-size:160px 200px;'), 'background-size 应等于周期瓦片尺寸')
	})

	await test('5. 蒸汽模式 SCSS / UVUE 规范与 flatten 拍平限制合规检查', () => {
		const scss = readFileSync(join(root, 'uni_modules/vapor-ui/components/vp-watermark/index.scss'), 'utf8')
		const uvue = readFileSync(join(root, 'uni_modules/vapor-ui/components/vp-watermark/vp-watermark.uvue'), 'utf8')
		assert(!/:\s*(active|hover|first-child|last-child|nth-child)/.test(scss), 'index.scss 不得包含伪类选择器')
		assert(!/::(before|after|placeholder)/.test(scss), 'index.scss 不得包含伪元素选择器')
		assert(!/\s>\s/.test(scss), 'index.scss 不得包含子代选择器')
		assert(!/(min|max)-(width|height)\s*:\s*[\d.]+%/.test(scss), 'index.scss 禁止对 min/max 宽高使用百分比')
		assert(uvue.includes('flatten'), 'App 网格瓦片应开启 flatten 拍平优化')
		assert(uvue.includes('pointer-events:none'), '水印遮罩层必须透传指针与滚动事件')
		assert(uvue.includes('MutationObserver'), 'Web 端应具备防篡改监测能力')
	})

	await test('6. 全站目录、路由、页面元信息与文档注册一致性校验', () => {
		const pagesJson = readFileSync(join(root, 'pages.json'), 'utf8')
		const catalog = readFileSync(join(root, 'utils/demo-catalog.ts'), 'utf8')
		const pageMeta = readFileSync(join(root, 'page-meta.json'), 'utf8')
		const aiList = readFileSync(join(root, 'ai-packages/component-query/apis/list-components.js'), 'utf8')
		const vpConfig = readFileSync(join(root, 'docs/.vitepress/config.mts'), 'utf8')
		const docPath = join(root, 'docs/components/watermark.md')
		const demoPath = join(root, 'demo/components/demo-watermark.uvue')
		const pagePath = join(root, 'pages/component/watermark/watermark.uvue')

		assert(existsSync(docPath), '缺少组件文档 docs/components/watermark.md')
		assert(existsSync(demoPath), '缺少演示组件 demo/components/demo-watermark.uvue')
		assert(existsSync(pagePath), '缺少演示页面 pages/component/watermark/watermark.uvue')
		assert(pagesJson.includes('pages/component/watermark/watermark'), 'pages.json 未注册 watermark 页面')
		assert(catalog.includes("codeName: 'vp-watermark'"), 'demo-catalog.ts 未注册 vp-watermark')
		assert(pageMeta.includes('pages/component/watermark/watermark'), 'page-meta.json 未注册 watermark 页面')
		assert(aiList.includes("name: 'vp-watermark'"), 'list-components.js 未注册 vp-watermark')
		assert(vpConfig.includes("link: '/components/watermark'"), 'docs/.vitepress/config.mts 未配置 watermark 导航')
	})

	console.log(`\n[verify-watermark] 完成：${passed} 通过，${failed} 失败`)
	if (failed > 0) {
		for (const f of failures) {
			console.error('  FAIL:', f.name, '->', f.message)
		}
		process.exit(1)
	}
}

run()
