#!/usr/bin/env node
/**
 * vp-image-preview 图片预览纯逻辑与命令式状态回归测试
 *
 *   node tools/verify-image-preview.mjs
 */

import { createRequire } from 'node:module'
import { mkdtempSync, existsSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-image-preview] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-image-preview-test-'))
process.on('exit', () => {
	try { rmSync(outDir, { recursive: true, force: true }) } catch {}
})

const outFile = join(outDir, 'image_preview_bundle.cjs')
esbuild.buildSync({
	stdin: {
		contents: `
			export * as ip from './uni_modules/vapor-ui/components/vp-image-preview/image-preview-logic.ts'
			export * as api from './uni_modules/vapor-ui/utils/image-preview.ts'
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

const { ip, api } = require(outFile)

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

console.log('\nvp-image-preview 回归测试\n')

test('normalizePreviewImages：过滤空项、兼容 string/object 并保证 key 唯一', () => {
	assertEq(ip.normalizePreviewImages(null), [])
	assertEq(ip.normalizePreviewImages(['', '   ', null]), [])

	const list = ip.normalizePreviewImages([
		' https://img.test/a.jpg ',
		{ id: 'p1', src: 'https://img.test/b.jpg', title: '图二', description: '说明文案' },
		{ id: 'p1', image: 'https://img.test/c.jpg', alt: '图三' },
		{ url: '   ' }
	])
	assertEq(list.length, 3)
	assertEq(list[0].url, 'https://img.test/a.jpg')
	assertEq(list[0].key, 'img-0')
	assertEq(list[1].key, 'p1')
	assertEq(list[1].title, '图二')
	assertEq(list[1].description, '说明文案')
	assertEq(list[2].key, 'p1-2')
	assertEq(list[2].url, 'https://img.test/c.jpg')
	assertEq(list[2].alt, '图三')
})

test('虚拟 3 槽窗口计算：空表 / 单图 / 2 图循环 / 非循环首尾 / 切页稳定 key 复用', () => {
	assertEq(ip.resolvePreviewSwipeSlots(0, 0, true), [])
	assertEq(ip.resolvePreviewSwipeSlots(0, 1, true), [{ slot: 0, index: 0, slotKey: 'slot-item-0' }])

	// 2 张循环：slotKey 必须互不相同，且 slot 0 / slot 1 使用稳定 slot-item-* 以便右滑复用
	const twoLoop = ip.resolvePreviewSwipeSlots(0, 2, true)
	assertEq(twoLoop, [
		{ slot: -1, index: 1, slotKey: 'slot-dup-prev-1' },
		{ slot: 0, index: 0, slotKey: 'slot-item-0' },
		{ slot: 1, index: 1, slotKey: 'slot-item-1' }
	])

	// 3+ 张图切页（0 -> 1）时索引 1 的 slotKey 保持不变（slot-item-1），实现 DOM 原地复用零闪烁
	const page0 = ip.resolvePreviewSwipeSlots(0, 4, true)
	const page1 = ip.resolvePreviewSwipeSlots(1, 4, true)
	assertEq(page0[2].slotKey, 'slot-item-1')
	assertEq(page1[1].slotKey, 'slot-item-1')

	// 非循环首张与末张
	assertEq(ip.resolvePreviewSwipeSlots(0, 4, false), [
		{ slot: 0, index: 0, slotKey: 'slot-item-0' },
		{ slot: 1, index: 1, slotKey: 'slot-item-1' }
	])
	assertEq(ip.resolvePreviewSwipeSlots(3, 4, false), [
		{ slot: -1, index: 2, slotKey: 'slot-item-2' },
		{ slot: 0, index: 3, slotKey: 'slot-item-3' }
	])
})

test('缩放边界、层级、时长与旋转步进归一化', () => {
	assertEq(ip.resolvePreviewZoomBounds(undefined, undefined, undefined), {
		minZoom: 1,
		maxZoom: 3,
		doubleTapScale: 2
	})
	assertEq(ip.resolvePreviewZoomBounds(0.2, 20, 5), {
		minZoom: 0.5,
		maxZoom: 10,
		doubleTapScale: 5
	})
	assertEq(ip.resolvePreviewZoomBounds(2, 1.5, 4), {
		minZoom: 2,
		maxZoom: 2,
		doubleTapScale: 2
	})
	assertEq(ip.resolvePreviewZIndex(undefined), 9550)
	assertEq(ip.resolvePreviewDuration(-20), 0)
	assertEq(ip.resolvePreviewDuration(2000), 1000)

	assertEq(ip.stepPreviewRotate(0, 90), 90)
	assertEq(ip.stepPreviewRotate(90, -90), 0)
	assertEq(ip.stepPreviewRotate(0, -90), -90)
	assertEq(ip.isQuarterTurn(0), false)
	assertEq(ip.isQuarterTurn(90), true)
	assertEq(ip.isQuarterTurn(-90), true)
	assertEq(ip.isQuarterTurn(180), false)
	assertEq(ip.isQuarterTurn(270), true)
})

test('aspectFit 尺寸、旋转后平移边界与边界夹紧', () => {
	// 横图 1200x600 放入 400x800 视口 -> 400x200
	assertEq(ip.computeDisplayedImageSize(1200, 600, 400, 800), { width: 400, height: 200 })
	// 竖图 600x1600 放入 400x800 视口 -> 300x800
	assertEq(ip.computeDisplayedImageSize(600, 1600, 400, 800), { width: 300, height: 800 })
	// 2x 放大后横图 400x200 -> 800x400，maxX = (800-400)/2 = 200, maxY = 0
	assertEq(ip.computePanBounds(400, 200, 400, 800, 2, 0), { maxX: 200, maxY: 0 })
	// 旋转 90° 后宽高互换 -> 400x800，maxX = 0, maxY = 0；3x 下 -> 600x1200，maxX = 100, maxY = 200
	assertEq(ip.computePanBounds(400, 200, 400, 800, 3, 90), { maxX: 100, maxY: 200 })
	// 竖图 300x800 在 400x800 视口中 1x 旋转 90° -> 800x300，水平溢出 maxX = 200，纵向不溢出 maxY = 0
	assertEq(ip.computePanBounds(300, 800, 400, 800, 1, 90), { maxX: 200, maxY: 0 })

	assertEq(ip.clampPanOffset(300, -50, { maxX: 200, maxY: 0 }), { x: 200, y: 0 })
	assertEq(ip.clampPanOffset(-120, 40, { maxX: 200, maxY: 100 }), { x: -120, y: 40 })
})

test('焦点缩放公式：围绕非中心点缩放保持焦点不动且合法夹紧', () => {
	// 400x800 视口，图 400x800，从 1x 围绕右边缘 (300, 400) 放大到 2x：
	// fx = 100, fy = 0 -> nextX = 100 - 100*2 = -100 (在 maxX=200 内)
	const zoomed = ip.computeFocalZoomTransform({
		currentScale: 1,
		targetScale: 2,
		currentX: 0,
		currentY: 0,
		focalX: 300,
		focalY: 400,
		viewW: 400,
		viewH: 800,
		displayW: 400,
		displayH: 800
	})
	assertEq(zoomed, { scale: 2, x: -100, y: 0 })

	// 还原到 1x 自动归零居中
	const reset = ip.computeFocalZoomTransform({
		currentScale: 2,
		targetScale: 1,
		currentX: -100,
		currentY: 40,
		focalX: 300,
		focalY: 400,
		viewW: 400,
		viewH: 800,
		displayW: 400,
		displayH: 800
	})
	assertEq(reset, { scale: 1, x: 0, y: 0 })
})

test('手势判定：双指距离、橡皮筋阻尼、下拉关闭与横向切图', () => {
	assertEq(ip.computePinchMetrics({ x: 0, y: 0 }, { x: 30, y: 40 }), { distance: 50, midX: 15, midY: 20 })
	assertEq(ip.applyRubberBand(50, 100, 0.3), 50)
	assertEq(ip.applyRubberBand(200, 100, 0.3), 130)
	assertEq(ip.applyRubberBand(-200, 100, 0.3), -130)

	const dismissMid = ip.computeSwipeDismissState(150, 600)
	assertEq(dismissMid.scale < 1 && dismissMid.scale > 0.64, true)
	assertEq(dismissMid.backdropOpacity < 1 && dismissMid.backdropOpacity > 0.22, true)
	assertEq(ip.shouldCommitSwipeDismiss(120, 0.1), true)
	assertEq(ip.shouldCommitSwipeDismiss(50, 0.7), true)
	assertEq(ip.shouldCommitSwipeDismiss(40, 0.1), false)

	assertEq(ip.shouldCommitSlideChange(100, 0, 375, true, true), -1)
	assertEq(ip.shouldCommitSlideChange(-100, 0, 375, true, true), 1)
	assertEq(ip.shouldCommitSlideChange(100, 0, 375, false, true), 0)
	assertEq(ip.shouldCommitSlideChange(-30, -0.5, 375, true, true), 1)
	assertEq(ip.shouldCommitSlideChange(-30, -0.1, 375, true, true), 0)
})

test('命令式宿主注册、多页归属隔离与关闭清理', () => {
	const h1 = api.registerImagePreviewHost()
	const h2 = api.registerImagePreviewHost()
	assertEq(api.activeImagePreviewHostId.value, h2)

	const ctrl = api.showImagePreview({
		images: ['https://img.test/1.jpg', 'https://img.test/2.jpg'],
		startPosition: 1
	})
	assertEq(api.imagePreviewVisible.value, true)
	assertEq(api.imagePreviewOwnerHostId.value, h2)
	assertEq(api.imagePreviewState.value.startPosition, 1)

	// 卸载非归属宿主 h1 不应关闭当前归属 h2 的预览
	api.unregisterImagePreviewHost(h1)
	assertEq(api.imagePreviewVisible.value, true)

	// 句柄 close() 精准关闭
	ctrl.close()
	assertEq(api.imagePreviewVisible.value, false)
	assertEq(api.imagePreviewOwnerHostId.value, 0)

	// 宿主卸载自动清理打开中的预览
	api.imagePreview.show(['https://img.test/3.jpg'])
	assertEq(api.imagePreviewVisible.value, true)
	api.unregisterImagePreviewHost(h2)
	assertEq(api.imagePreviewVisible.value, false)
	assertEq(api.activeImagePreviewHostId.value, 0)

	// 空图片数组直接忽略不开启
	api.imagePreview.show([])
	assertEq(api.imagePreviewVisible.value, false)

	// 含空项数组的 startPosition 按过滤后有效数量精准钳制
	const normWithBlank = ip.normalizeImagePreviewOptions({
		images: ['', 'https://img.test/a.jpg', 'https://img.test/b.jpg'],
		startPosition: 2
	})
	assertEq(normWithBlank.startPosition, 1)
})

console.log(`\n通过 ${passed} 项，失败 ${failed} 项\n`)
if (failed > 0) process.exit(1)
