#!/usr/bin/env node
/**
 * vp-image-cropper 图片裁剪组件纯几何算法、导出同构性与跨端样式规范回归测试
 *
 *   node tools/verify-image-cropper.mjs
 */

import { createRequire } from 'node:module'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-image-cropper] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-cropper-test-'))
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

const logic = loadModule('uni_modules/vapor-ui/components/vp-image-cropper/cropper-logic.ts')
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
function assertNear(actual, expected, eps = 0.5, msg = 'assertNear') {
	if (typeof actual !== 'number' || !isFinite(actual) || Math.abs(actual - expected) > eps) {
		throw new Error(`${msg}：期望 ≈ ${expected} (±${eps})，实际 ${actual}`)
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

/** 验证旋转/缩放/平移后裁剪框的 4 个顶点是否 100% 落在图片内部 */
function assertCropCornersInsideImage(cropRect, imgCx, imgCy, baseW, baseH, scale, totalRotateDeg) {
	const rad = (totalRotateDeg * Math.PI) / 180
	const c = Math.cos(rad)
	const s = Math.sin(rad)
	const halfW = (baseW * scale) / 2 + 0.6
	const halfH = (baseH * scale) / 2 + 0.6
	const corners = [
		[cropRect.x, cropRect.y],
		[cropRect.x + cropRect.width, cropRect.y],
		[cropRect.x, cropRect.y + cropRect.height],
		[cropRect.x + cropRect.width, cropRect.y + cropRect.height]
	]
	for (const [x, y] of corners) {
		const dx = x - imgCx
		const dy = y - imgCy
		const u = dx * c + dy * s
		const w = -dx * s + dy * c
		assert(
			Math.abs(u) <= halfW && Math.abs(w) <= halfH,
			`裁剪角点 (${x},${y}) 越出图片边界：local=(${u.toFixed(2)},${w.toFixed(2)}), limit=(±${halfW.toFixed(2)},±${halfH.toFixed(2)})`
		)
	}
}

function createMockCtx() {
	const ops = []
	return {
		ops,
		fillStyle: '',
		clearRect(x, y, w, h) { ops.push({ op: 'clearRect', x, y, w, h }) },
		save() { ops.push({ op: 'save' }) },
		restore() { ops.push({ op: 'restore' }) },
		beginPath() { ops.push({ op: 'beginPath' }) },
		closePath() { ops.push({ op: 'closePath' }) },
		arc(x, y, r, s, e, ccw) { ops.push({ op: 'arc', x, y, r, s, e, ccw }) },
		clip() { ops.push({ op: 'clip' }) },
		fillRect(x, y, w, h) { ops.push({ op: 'fillRect', x, y, w, h, fillStyle: this.fillStyle }) },
		translate(x, y) { ops.push({ op: 'translate', x, y }) },
		rotate(rad) { ops.push({ op: 'rotate', rad }) },
		scale(sx, sy) { ops.push({ op: 'scale', sx, sy }) },
		drawImage(img, x, y, w, h) { ops.push({ op: 'drawImage', img, x, y, w, h }) }
	}
}

async function run() {
	console.log('\n[verify-image-cropper] 开始回归测试...')

	await test('1. 基础参数归一化、比例预设与 Web 子路径解析', () => {
		assertEq(logic.resolveCropperShape('circle'), 'circle')
		assertEq(logic.resolveCropperShape('invalid'), 'rect')
		assertEq(logic.resolveEffectiveAspectRatio(16 / 9, 'circle'), 1, '圆形强制 1:1')
		assertEq(logic.resolveEffectiveAspectRatio(-1, 'rect'), 0)
		assertEq(logic.resolveCropperBackground('transparent', 'jpeg'), '#ffffff', 'JPEG 透明底应自动回退白底')
		assertEq(logic.resolveCropperBackground('transparent', 'png'), 'transparent')
		assertEq(logic.normalizeFineRotate(90), 45)
		assertEq(logic.normalizeFineRotate(-88), -45)
		assertEq(logic.resolveCropperZIndex(undefined), styleUtils.VP_Z_INDEX.imageCropper)
		assertEq(logic.resolveCropperExportTypeFromDataUrl('data:image/jpeg;base64,AAA', 'png'), 'jpeg')
		assertEq(logic.resolveCropperExportTypeFromDataUrl('data:image/png;base64,AAA', 'jpeg'), 'png', '回退输出 PNG DataURL 时应识别为 png')
		assertEq(logic.resolveCropperWebImageUrl('/static/cropper-sample.png', '/vapor-ui/demo/'), '/vapor-ui/demo/static/cropper-sample.png')
		assertEq(logic.resolveCropperWebImageUrl('/vapor-ui/demo/static/cropper-sample.png', '/vapor-ui/demo/'), '/vapor-ui/demo/static/cropper-sample.png')

		const presets = logic.resolveCropperAspectPresets(['free', '1:1', '16:9', 'circle', { label: '证件照', ratio: 0.714 }], '自由', '圆形')
		assertEq(presets.length, 5)
		assertEq(presets[0].ratio, 0)
		assertEq(presets[3].shape, 'circle')
		assertEq(presets[3].ratio, 1)
		assertEq(presets[4].label, '证件照')

		// 静态刻尺刻度表：31 条（-45° ~ +45°，每 3° 一条），0° 与每 15° 刻度加长
		assertEq(logic.CROPPER_RULER_STEP_DEG, 3)
		assertEq(logic.CROPPER_RULER_TICK_SPACING, 12)
		assertEq(logic.CROPPER_RULER_TICKS.length, 31)
		assertEq(logic.CROPPER_RULER_TICKS[0].deg, -45)
		assertEq(logic.CROPPER_RULER_TICKS[30].deg, 45)
		assertEq(logic.CROPPER_RULER_TICKS[15].deg, 0)
		assertEq(logic.CROPPER_RULER_TICKS[15].cls, 'vp-image-cropper__ruler-tick--zero')
		for (const tick of logic.CROPPER_RULER_TICKS) {
			if (tick.deg === 0) {
				assertEq(tick.cls, 'vp-image-cropper__ruler-tick--zero')
			} else if (Math.abs(tick.deg) % 15 === 0) {
				assertEq(tick.cls, 'vp-image-cropper__ruler-tick--major')
			} else {
				assertEq(tick.cls, '')
			}
		}
	})

	await test('2. 初始居中布局与任意角度（0°/90°/23.5°/-37°）无白边覆盖约束', () => {
		const layout = logic.computeInitialCropLayout({
			stageW: 360,
			stageH: 480,
			natW: 800,
			natH: 600,
			aspectRatio: 1,
			shape: 'rect',
			padding: 24,
			minCropSize: 80
		})
		assertNear(layout.cropRect.width, layout.cropRect.height, 0.1, '1:1 初始裁剪框应为正方形')
		assertNear(layout.cropRect.x + layout.cropRect.width / 2, 180, 0.2, '水平居中')
		assertNear(layout.cropRect.y + layout.cropRect.height / 2, 240, 0.2, '垂直居中')
		assertCropCornersInsideImage(layout.cropRect, layout.imgCx, layout.imgCy, layout.baseW, layout.baseH, layout.scale, 0)

		for (const deg of [0, 90, 180, 270, 23.5, -37, 135]) {
			const minS = logic.computeCoverMinScale(layout.cropRect.width, layout.cropRect.height, layout.baseW, layout.baseH, deg)
			assert(minS >= 1 - 0.01, `${deg}° 最小覆盖缩放不应小于 1`)
			// 故意把图片中心猛拖出界，验证钳制后 4 角严格落在图片内部
			const clamped = logic.clampImageCenterToCover({
				imgCx: layout.imgCx + 500,
				imgCy: layout.imgCy - 400,
				scale: minS * 1.15,
				totalRotateDeg: deg,
				baseW: layout.baseW,
				baseH: layout.baseH,
				cropRect: layout.cropRect
			})
			assertCropCornersInsideImage(layout.cropRect, clamped.imgCx, clamped.imgCy, layout.baseW, layout.baseH, minS * 1.15, deg)
		}
	})

	await test('3. 8 向裁剪框手柄缩放（自由比例 + 锁定 16:9 / 1:1）与松手等比回中不变性', () => {
		const startRect = { x: 40, y: 120, width: 280, height: 210 }
		// 自由比例：拖 br 向内收缩
		const freeBr = logic.computeResizedCropRect({
			startRect,
			handle: 'br',
			dx: -60,
			dy: -50,
			stageW: 360,
			stageH: 500,
			padding: 20,
			minCropSize: 80,
			aspectRatio: 0
		})
		assertEq(freeBr.x, 40)
		assertEq(freeBr.y, 120)
		assertEq(freeBr.width, 220)
		assertEq(freeBr.height, 160)

		// 锁定 16:9：拖 tl / r 均保持严格 16:9 且不越出 padding 安全边界
		const rect169 = { x: 40, y: 160, width: 280, height: 157.5 }
		for (const handle of ['tl', 'tr', 'bl', 'br', 't', 'b', 'l', 'r']) {
			const next = logic.computeResizedCropRect({
				startRect: rect169,
				handle,
				dx: handle.includes('l') ? 40 : -35,
				dy: handle.includes('t') ? 25 : -20,
				stageW: 360,
				stageH: 500,
				padding: 20,
				minCropSize: 80,
				aspectRatio: 16 / 9
			})
			assertNear(next.width / next.height, 16 / 9, 0.02, `手柄 ${handle} 须严格维持 16:9 比例`)
			assert(next.x >= 19.9 && next.y >= 19.9 && next.x + next.width <= 340.1 && next.y + next.height <= 480.1, `手柄 ${handle} 不得越界`)
		}

		// 验证松手等比回中：框内任一屏幕锚点对应的原图相对坐标在回中前后 100% 恒等
		const before = { cropRect: freeBr, imgCx: 185, imgCy: 230, scale: 1.4 }
		const after = logic.computeCenteredCropAndImage({
			cropRect: before.cropRect,
			imgCx: before.imgCx,
			imgCy: before.imgCy,
			scale: before.scale,
			maxScale: 5,
			stageW: 360,
			stageH: 500,
			padding: 20,
			minCropSize: 80
		})
		// 裁剪框左上角相对图片中心（除以 scale）应保持不变
		const relBeforeX = (before.cropRect.x - before.imgCx) / before.scale
		const relAfterX = (after.cropRect.x - after.imgCx) / after.scale
		const relBeforeY = (before.cropRect.y - before.imgCy) / before.scale
		const relAfterY = (after.cropRect.y - after.imgCy) / after.scale
		assertNear(relAfterX, relBeforeX, 0.25, '回中前后裁剪框左边界采样位置应完全不变')
		assertNear(relAfterY, relBeforeY, 0.25, '回中前后裁剪框上边界采样位置应完全不变')
		assertNear(after.cropRect.x + after.cropRect.width / 2, 180, 0.2, '回中后裁剪框应水平居中')
		assertNear(after.cropRect.y + after.cropRect.height / 2, 250, 0.2, '回中后裁剪框应垂直居中')

		// 极窄舞台 + 极端锁定比例（4:1）下拖拽手柄，绝不越出 padding 安全边界且严格保持比例
		const narrowStart = { x: 20, y: 180, width: 120, height: 30 }
		for (const handle of ['tl', 'tr', 'bl', 'br', 't', 'b', 'l', 'r']) {
			const clampedNarrow = logic.computeResizedCropRect({
				startRect: narrowStart,
				handle,
				dx: handle.includes('l') ? -200 : 200,
				dy: handle.includes('t') ? -200 : 200,
				stageW: 180,
				stageH: 400,
				padding: 20,
				minCropSize: 80,
				aspectRatio: 4
			})
			assert(
				clampedNarrow.x >= 19.9 &&
				clampedNarrow.y >= 19.9 &&
				clampedNarrow.x + clampedNarrow.width <= 160.1 &&
				clampedNarrow.y + clampedNarrow.height <= 380.1,
				`窄舞台手柄 ${handle} 不得越出安全边界`
			)
			assertNear(clampedNarrow.width / clampedNarrow.height, 4, 0.05, `窄舞台手柄 ${handle} 应维持 4:1`)
		}

		// 自由框拖满 100% 安全区后回中（rawFactor < 1），传入 minScale 时不得跌破下限
		const fullWidthRect = { x: 20, y: 100, width: 320, height: 240 }
		const centeredWithMin = logic.computeCenteredCropAndImage({
			cropRect: fullWidthRect,
			imgCx: 180,
			imgCy: 220,
			scale: 1,
			minScale: 1,
			maxScale: 5,
			stageW: 360,
			stageH: 500,
			padding: 20,
			minCropSize: 80
		})
		assert(centeredWithMin.scale >= 1, '自由满幅回中时 scale 不应跌破 minScale')
	})

	await test('3b. 屏幕坐标系镜像（任意旋转角 + 偏心坐标）精确对称与二次还原', () => {
		const cropRect = { x: 40, y: 80, width: 280, height: 240 }
		const cropCx = cropRect.x + cropRect.width / 2
		const cropCy = cropRect.y + cropRect.height / 2
		const projectPoint = (pt, st) => {
			const rad = ((st.baseRotate + st.fineRotate) * Math.PI) / 180
			const c = Math.cos(rad)
			const s = Math.sin(rad)
			const fx = pt[0] * (st.flipX ? -1 : 1)
			const fy = pt[1] * (st.flipY ? -1 : 1)
			return [st.imgCx + fx * c - fy * s, st.imgCy + fx * s + fy * c]
		}
		for (const axis of ['x', 'y']) {
			for (const baseRotate of [0, 90, 180, 270]) {
				const init = { baseRotate, fineRotate: 13.5, flipX: false, flipY: true, imgCx: cropCx + 24, imgCy: cropCy - 18 }
				const flipped = logic.computeScreenFlipTransform({ axis, ...init, cropRect })
				const sample = [37, -51]
				const pBefore = projectPoint(sample, init)
				const pAfter = projectPoint(sample, flipped)
				if (axis === 'x') {
					assertNear(pAfter[0] - cropCx, -(pBefore[0] - cropCx), 0.15, `${baseRotate}° 水平翻转 X 应严格镜像`)
					assertNear(pAfter[1] - cropCy, pBefore[1] - cropCy, 0.15, `${baseRotate}° 水平翻转 Y 应保持不变`)
				} else {
					assertNear(pAfter[0] - cropCx, pBefore[0] - cropCx, 0.15, `${baseRotate}° 垂直翻转 X 应保持不变`)
					assertNear(pAfter[1] - cropCy, -(pBefore[1] - cropCy), 0.15, `${baseRotate}° 垂直翻转 Y 应严格镜像`)
				}
				const restored = logic.computeScreenFlipTransform({ axis, ...flipped, cropRect })
				assertEq(restored.baseRotate, init.baseRotate)
				assertNear(restored.fineRotate, init.fineRotate, 0.01)
				assertEq(restored.flipX, init.flipX)
				assertEq(restored.flipY, init.flipY)
				assertNear(restored.imgCx, init.imgCx, 0.05)
				assertNear(restored.imgCy, init.imgCy, 0.05)
			}
		}
	})

	await test('4. 焦点缩放不变性验证（缩放前后焦点对齐同一图像像素）', () => {
		const focalX = 210
		const focalY = 175
		const zoomed = logic.computeCropperFocalZoom({
			currentScale: 1.2,
			targetScale: 2.4,
			imgCx: 180,
			imgCy: 240,
			focalX,
			focalY
		})
		const beforeLocalX = (focalX - 180) / 1.2
		const afterLocalX = (focalX - zoomed.imgCx) / zoomed.scale
		const beforeLocalY = (focalY - 240) / 1.2
		const afterLocalY = (focalY - zoomed.imgCy) / zoomed.scale
		assertNear(afterLocalX, beforeLocalX, 0.05)
		assertNear(afterLocalY, beforeLocalY, 0.05)
	})

	await test('5. 高清导出计划与 Canvas 2D 渲染管线（圆形透明裁剪 / JPEG 填充 / 旋转翻转）', () => {
		// 5a. 圆形 PNG 透明导出 + 旋转 90° + 水平翻转 + 指定 400×400
		const circlePlan = logic.computeCropExportPlan({
			cropRect: { x: 50, y: 100, width: 260, height: 260 },
			imgCx: 195,
			imgCy: 215,
			baseW: 346.67,
			baseH: 260,
			natW: 800,
			natH: 600,
			scale: 1.5,
			totalRotateDeg: 90,
			flipX: true,
			flipY: false,
			shape: 'circle',
			roundOutput: true,
			exportType: 'png',
			quality: 1,
			backgroundColor: 'transparent',
			outputWidth: 400,
			outputHeight: 400
		})
		assertEq(circlePlan.outW, 400)
		assertEq(circlePlan.outH, 400)
		assertEq(circlePlan.clipCircle, true)
		assertEq(circlePlan.flipX, -1)
		assertEq(circlePlan.flipY, 1)
		assertNear(circlePlan.rotateRad, Math.PI / 2, 0.001)

		const ctx = createMockCtx()
		logic.renderCroppedImageToCanvas(ctx, { __mock: 'img' }, circlePlan)
		const arcOp = ctx.ops.find((o) => o.op === 'arc')
		const clipOp = ctx.ops.find((o) => o.op === 'clip')
		const rotOp = ctx.ops.find((o) => o.op === 'rotate')
		const scaleOp = ctx.ops.find((o) => o.op === 'scale')
		const drawOp = ctx.ops.find((o) => o.op === 'drawImage')
		assert(arcOp != null && clipOp != null, '圆形透明 PNG 导出必须执行 arc + clip')
		assertEq(arcOp.ccw, false, 'arc 应显式顺时针绘制以兼容全平台')
		assertNear(rotOp.rad, Math.PI / 2, 0.001)
		assertEq(scaleOp.sx, -1)
		assertEq(scaleOp.sy, 1)
		assert(drawOp != null && drawOp.w > 400 && drawOp.h > 300)

		// 5b. 自动分辨率计算 + maxOutputSize 保护 + JPEG 白底填充
		const jpegPlan = logic.computeCropExportPlan({
			cropRect: { x: 40, y: 120, width: 280, height: 210 },
			imgCx: 180,
			imgCy: 225,
			baseW: 280,
			baseH: 210,
			natW: 4000,
			natH: 3000,
			scale: 1,
			totalRotateDeg: 0,
			flipX: false,
			flipY: false,
			shape: 'rect',
			roundOutput: false,
			exportType: 'jpeg',
			quality: 0.9,
			backgroundColor: 'transparent',
			maxOutputSize: 1200
		})
		assertEq(jpegPlan.outW, 1200, '超大原图自动导出应被 maxOutputSize 保护至 1200')
		assertEq(jpegPlan.outH, 900)
		assertEq(jpegPlan.backgroundColor, '#ffffff', 'JPEG 自动回退白底')
		const ctx2 = createMockCtx()
		logic.renderCroppedImageToCanvas(ctx2, { __mock: 'img2' }, jpegPlan)
		assert(ctx2.ops.some((o) => o.op === 'fillRect' && o.fillStyle === '#ffffff'), 'JPEG 应先填充白底')
	})

	await test('6. 组件文件结构与蒸汽模式 CSS 规范静态核验', () => {
		const requiredFiles = [
			'uni_modules/vapor-ui/components/vp-image-cropper/types.ts',
			'uni_modules/vapor-ui/components/vp-image-cropper/cropper-logic.ts',
			'uni_modules/vapor-ui/components/vp-image-cropper/index.scss',
			'uni_modules/vapor-ui/components/vp-image-cropper/vp-image-cropper.uvue',
			'uni_modules/vapor-ui/components/vp-image-cropper/use-cropper-export.ts',
			'demo/components/demo-image-cropper.uvue',
			'pages/component/image-cropper/image-cropper.uvue',
			'static/cropper-sample.png'
		]
		for (const rel of requiredFiles) {
			assert(existsSync(join(root, rel)), '缺少文件：' + rel)
		}

		const rawScss = readFileSync(join(root, 'uni_modules/vapor-ui/components/vp-image-cropper/index.scss'), 'utf8')
		const scss = rawScss.replace(/\/\*[\s\S]*?\*\//g, '')
		assert(!/::(before|after)/.test(scss), '禁止伪元素 ::before / ::after')
		assert(!/:active\b/.test(scss), '禁止 :active 伪类')
		assert(!/\bcalc\s*\(/.test(scss), '禁止使用 calc()')
		assert(!/(min|max)-(width|height)\s*:\s*[\d.]+%/.test(scss), '禁止对 min/max-width/height 使用百分比')
		assert(!/box-shadow\s*:/.test(scss), '遮罩禁止使用大扩散 box-shadow')

		const uvue = readFileSync(join(root, 'uni_modules/vapor-ui/components/vp-image-cropper/vp-image-cropper.uvue'), 'utf8')
		assert(uvue.includes('defineExpose<ImageCropperInstance>'), '应导出完整实例方法类型')
		assert(uvue.includes('exportWebCrop') && uvue.includes('exportMpOffscreenCrop') && uvue.includes('exportViaHiddenCanvas'), '应覆盖 Web / 小程序 / App 三端导出通道')
		// 模板去重：手柄与工具行均通过 v-for 渲染，不再重复事件绑定
		assert(uvue.includes('v-for="h in handleItems"'), '缩放手柄应由 handleItems v-for 渲染')
		assert(uvue.includes('v-for="tool in toolItems"'), '快捷工具行应由 toolItems v-for 渲染')
		// 换图/重试加载期间不把 isReady 置 false，待布局完成后通过 renderEpoch 强制重建关键原生节点
		const chooseStart = uvue.indexOf('function chooseImage(')
		const chooseEnd = uvue.indexOf('function onToolTap(', chooseStart)
		const chooseBody = chooseStart >= 0 && chooseEnd > chooseStart ? uvue.slice(chooseStart, chooseEnd) : ''
		assert(chooseBody.length > 0 && !chooseBody.includes('isReady.value = false'), '换图时不应将 isReady 置为 false')
		assert(chooseBody.includes('natW.value = 0') && chooseBody.includes('natH.value = 0'), '换图时应清零旧图固有宽高')
		const retryStart = uvue.indexOf('function retryLoadImage(')
		const retryEnd = uvue.indexOf('function retryLoadImage(') >= 0 ? uvue.indexOf('// ====================', retryStart) : -1
		const retryBody = retryStart >= 0 && retryEnd > retryStart ? uvue.slice(retryStart, retryEnd) : ''
		assert(retryBody.length > 0 && !retryBody.includes('isReady.value = false'), '重试加载时不应将 isReady 置为 false')
		const errorStart = uvue.indexOf('function onImageError(')
		const errorEnd = uvue.indexOf('function retryLoadImage(', errorStart)
		const errorBody = errorStart >= 0 && errorEnd > errorStart ? uvue.slice(errorStart, errorEnd) : ''
		assert(errorBody.length > 0 && !errorBody.includes('isReady.value = false'), '加载失败时不应将 isReady 置为 false')
		assert(uvue.includes("const readyEnabled = isReady.value && imageStatus.value == 'loaded' && !isCropping.value"), '加载新图期间工具栏应禁用')
		assert(uvue.includes('function isInteractable()'), '应使用统一可交互守卫拦截加载中/错误状态下的手势与实例方法')
		assert(uvue.includes('hadPinchInSession'), '双指捏合松手切回单指后应阻止误入双击分支并确保回弹')
		assert(uvue.includes('vp-image-cropper__circle-mask-ring--animating'), '圆形遮罩内环应随外层同步过渡动画')
		assert(uvue.includes('isContentEditable'), 'Web 快捷键应忽略输入框内的按键事件')
		assert(chooseBody.includes('pendingRenderRemount = true'), '换图成功应标记待重建关键原生节点')
		assert(uvue.includes(":key=\"'mask-' + renderEpoch\"") && uvue.includes(":key=\"'panel-' + renderEpoch\""), '遮罩与底部面板应随 renderEpoch 重建以修复换图后不重绘')
		assert(uvue.includes('if (pendingRenderRemount)') && uvue.includes('renderEpoch.value += 1'), '新图布局完成后应递增 renderEpoch 触发重建')
		assert(uvue.includes(':key="imageLoadKey"'), '图片节点应保留 imageLoadKey 以支持失败重试重新加载')
		// 弹窗关闭后回收隐藏导出画布与清零 natW/natH，避免重开触发重复 ready 与显存驻留
		const closeStart = uvue.indexOf('function closePopup(')
		const closeEnd = uvue.indexOf('watch(', closeStart)
		const closeBody = closeStart >= 0 && closeEnd > closeStart ? uvue.slice(closeStart, closeEnd) : ''
		assert(closeBody.includes('resetExportCanvasCache()'), '关闭弹窗后应回收隐藏导出画布显存')
		assert(closeBody.includes('natW.value = 0') && closeBody.includes('natH.value = 0'), '关闭弹窗后应清零固有宽高防止重开重复 ready')
		// 隐藏导出画布：实例内固定 id 复用，不按次重新挂载（已抽至 use-cropper-export.ts）
		const exportMod = readFileSync(join(root, 'uni_modules/vapor-ui/components/vp-image-cropper/use-cropper-export.ts'), 'utf8')
		assert(uvue.includes("from './use-cropper-export'"), '组件应复用 useCropperExport 导出引擎')
		assert(exportMod.includes("const exportCanvasId = createId('vp-crop-exp-')"), '隐藏导出画布应使用实例内固定 id')
		assert(!uvue.includes('setTimeout(runCreate') && !exportMod.includes('setTimeout(runCreate'), '不应再使用固定 80ms 挂载等待')
		assert(exportMod.includes('EXPORT_CANVAS_RETRY_DELAYS') && exportMod.includes('EXPORT_NATIVE_FLUSH_DELAY'), '导出延迟应使用命名常量')
		assert(exportMod.includes('EXPORT_IMAGE_LOAD_TIMEOUT'), '导出加载源图应包含超时保护')
		assert(exportMod.includes('cleanupTempFile'), 'App/小程序中转源图临时文件导出后应自动清理')
		assert(exportMod.includes('REMOTE_HTTP_URL_RE') && exportMod.includes('/^(https?:)?\\/\\//i'), 'Web CORS 正则应同时覆盖协议相对 URL')
		assert(exportMod.includes('EXPORT_CANVAS_RESIZE_SETTLE_DELAY') && exportMod.includes('needResizeSettle'), '复用隐藏画布时尺寸变化需等待原生重布局落定')
		assert(exportMod.includes('function acquireExportCanvasContext') && exportMod.includes('function resetExportCanvasCache'), '导出引擎应提供画布上下文复用与缓存回收')
		const unmountIndex = uvue.indexOf('onBeforeUnmount(')
		assert(unmountIndex > 0 && uvue.indexOf('resetExportCanvasCache()', unmountIndex) > unmountIndex, '卸载时应回收导出画布缓存')
	})

	console.log(`\n[verify-image-cropper] 完成：通过 ${passed}，失败 ${failed}`)
	if (failed > 0) {
		for (const f of failures) {
			console.error(`  - ${f.name}: ${f.message}`)
		}
		process.exit(1)
	}
}

run().catch((e) => {
	console.error(e)
	process.exit(1)
})
