#!/usr/bin/env node
/**
 * vp-signature 手写电子签名引擎、矢量历史、裁剪旋正与样式规范回归测试
 *
 *   node tools/verify-signature.mjs
 */

import { createRequire } from 'node:module'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-signature] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-signature-test-'))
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

const logic = loadModule('uni_modules/vapor-ui/components/vp-signature/signature-logic.ts')
const zhHans = loadModule('uni_modules/vapor-ui/locale/lang/zh-Hans.ts')
const en = loadModule('uni_modules/vapor-ui/locale/lang/en.ts')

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

/** 轻量 Canvas 2D Mock，用于验证全部绘制指令、变换矩阵与状态隔离 */
function createMockCtx() {
	const ops = []
	return {
		ops,
		fillStyle: '',
		strokeStyle: '',
		globalAlpha: 1,
		lineWidth: 1,
		lineCap: 'butt',
		lineJoin: 'miter',
		font: '',
		textAlign: 'left',
		textBaseline: 'alphabetic',
		save() { ops.push({ op: 'save' }) },
		restore() { ops.push({ op: 'restore' }) },
		beginPath() { ops.push({ op: 'beginPath' }) },
		closePath() { ops.push({ op: 'closePath' }) },
		rect(x, y, w, h) { ops.push({ op: 'rect', x, y, w, h }) },
		clip() { ops.push({ op: 'clip' }) },
		moveTo(x, y) { ops.push({ op: 'moveTo', x, y }) },
		lineTo(x, y) { ops.push({ op: 'lineTo', x, y }) },
		quadraticCurveTo(cx, cy, x, y) { ops.push({ op: 'quadraticCurveTo', cx, cy, x, y }) },
		arc(x, y, r, s, e, ccw) { ops.push({ op: 'arc', x, y, r, s, e, ccw }) },
		fill() { ops.push({ op: 'fill', fillStyle: this.fillStyle }) },
		stroke() { ops.push({ op: 'stroke', strokeStyle: this.strokeStyle, lineWidth: this.lineWidth, lineCap: this.lineCap }) },
		clearRect(x, y, w, h) { ops.push({ op: 'clearRect', x, y, w, h }) },
		fillRect(x, y, w, h) { ops.push({ op: 'fillRect', x, y, w, h, fillStyle: this.fillStyle }) },
		fillText(text, x, y) { ops.push({ op: 'fillText', text, x, y, fillStyle: this.fillStyle }) },
		measureText(text) { return { width: String(text).length * 10 } },
		setLineDash(arr) { ops.push({ op: 'setLineDash', arr: arr.slice() }) },
		translate(x, y) { ops.push({ op: 'translate', x, y }) },
		rotate(rad) { ops.push({ op: 'rotate', rad }) }
	}
}

async function run() {
	console.log('\n[verify-signature] 开始回归测试...')

	await test('1. 参数归一化、尺寸解析与边界保护', () => {
		assertEq(logic.normalizeSignatureWidthCss('100%'), '100%')
		assertEq(logic.normalizeSignatureWidthCss(320), '320px')
		assertEq(logic.normalizeSignatureWidthCss('680rpx'), '680rpx')
		assertEq(logic.normalizeSignatureWidthCss('invalid'), '100%')
		assertEq(logic.normalizeSignatureHeightCss(240), '240px')
		assertEq(logic.normalizeSignatureHeightCss(0), '220px')

		const szMeasured = logic.resolveSignatureLogicalSize('100%', 220, 342.4, 210, 375)
		assertEq(szMeasured.width, 342.4)
		assertEq(szMeasured.height, 210)
		const szFallback = logic.resolveSignatureLogicalSize('600rpx', '400rpx', 0, 0, 375)
		assertEq(szFallback.width, 300)
		assertEq(szFallback.height, 200)

		assertEq(logic.normalizeSignatureLineWidth(0), 1)
		assertEq(logic.normalizeSignatureLineWidth(99), 24)
		assertEq(logic.normalizeSignatureLineWidth(NaN), 3)

		const rangeDefault = logic.resolvePressureWidthRange(4, 0, 0)
		assert(rangeDefault.minWidth < 4 && rangeDefault.maxWidth > 4, '默认笔锋范围应包夹基准线宽')
		const rangeSwapped = logic.resolvePressureWidthRange(4, 8, 2)
		assertEq(rangeSwapped.minWidth, 2)
		assertEq(rangeSwapped.maxWidth, 8)

		assertEq(logic.isTransparentColor('transparent'), true)
		assertEq(logic.isTransparentColor('RGBA(0, 0, 0, 0)'), true)
		assertEq(logic.isTransparentColor('#ffffff'), false)

		assertEq(logic.resolveSignatureRotate(undefined, false), 0)
		assertEq(logic.resolveSignatureRotate(undefined, true), 270)
		assertEq(logic.resolveSignatureRotate(0, true), 0, '显式传入 0 应覆盖横签默认 270')
		assertEq(logic.resolveSignatureRotate(-90, false), 270)
		assertEq(logic.resolveSignatureRotate(450, false), 90)
		assertEq(logic.resolveSignatureGuideLine('grid'), 'grid')
		assertEq(logic.resolveSignatureGuideLine('bad'), 'baseline')
		assertEq(logic.resolveSignatureExportType('jpeg'), 'jpeg')
		assertEq(logic.resolveSignatureExportType('webp'), 'png')
	})

	await test('2. 速度感应动态笔锋采样与去抖滤波', () => {
		const sampler = { lastVelocity: 0 }
		const p0 = logic.createInitialStrokePoint(10, 10, 0, 4, true, 1.5, 6)
		assert(p0.w >= 1.5 && p0.w <= 6, '起笔线宽应在 [min, max] 范围内')

		// 小于 minDistance=2 应过滤
		const ignored = logic.computeNextStrokePoint(p0, 11, 10.5, 16, 4, true, 1.5, 6, 2, sampler)
		assertEq(ignored, null, '微小抖动点应被过滤')

		// 慢速拖动 -> 线宽趋向偏粗
		let prev = p0
		for (let i = 1; i <= 6; i++) {
			const next = logic.computeNextStrokePoint(prev, 10 + i * 3, 10, i * 40, 4, true, 1.5, 6, 2, sampler)
			assert(next != null, '慢速点应采样成功')
			prev = next
		}
		const slowW = prev.w

		// 快速甩笔 -> 线宽应显著变细
		for (let i = 1; i <= 6; i++) {
			const next = logic.computeNextStrokePoint(prev, prev.x + 35, prev.y + 5, prev.t + 10, 4, true, 1.5, 6, 2, sampler)
			assert(next != null, '快速点应采样成功')
			prev = next
		}
		const fastW = prev.w
		assert(slowW > fastW + 1, `慢写线宽(${slowW})应明显大于快写线宽(${fastW})`)
		assert(fastW >= 1.5 && slowW <= 6, '笔锋线宽不得越界')

		// 关闭笔锋时保持等宽
		const uniformSampler = { lastVelocity: 0 }
		const u0 = logic.createInitialStrokePoint(0, 0, 0, 5, false, 2, 8)
		const u1 = logic.computeNextStrokePoint(u0, 50, 0, 10, 5, false, 2, 8, 2, uniformSampler)
		assertEq(u0.w, 5)
		assertEq(u1.w, 5)
	})

	await test('3. 历史栈撤销/重做、上限限制与导入清洗', () => {
		const mkStroke = (id) => ({
			color: '#111827',
			lineWidth: 3,
			pressure: true,
			minWidth: 1.5,
			maxWidth: 4.5,
			points: [{ x: id * 10, y: 20, t: id * 100, w: 3 }]
		})

		let h = { strokes: [], redoStack: [] }
		h = logic.pushStrokeHistory(h, mkStroke(1), 2)
		h = logic.pushStrokeHistory(h, mkStroke(2), 2)
		h = logic.pushStrokeHistory(h, mkStroke(3), 2)
		assertEq(h.strokes.length, 3)

		// maxHistory = 2：最多连续撤销 2 步
		let u1 = logic.undoStrokeHistory(h, 2)
		assertEq(u1.changed, true)
		assertEq(u1.state.strokes.length, 2)
		assertEq(u1.state.redoStack.length, 1)

		let u2 = logic.undoStrokeHistory(u1.state, 2)
		assertEq(u2.changed, true)
		assertEq(u2.state.strokes.length, 1)
		assertEq(u2.state.redoStack.length, 2)

		let u3 = logic.undoStrokeHistory(u2.state, 2)
		assertEq(u3.changed, false, '达到 maxHistory 后不应继续撤销')

		let r1 = logic.redoStrokeHistory(u2.state)
		assertEq(r1.changed, true)
		assertEq(r1.state.strokes.length, 2)
		assertEq(r1.state.redoStack.length, 1)

		// 新落笔清空重做栈
		const pushed = logic.pushStrokeHistory(r1.state, mkStroke(4), 2)
		assertEq(pushed.strokes.length, 3)
		assertEq(pushed.redoStack.length, 0)

		// 深拷贝隔离
		const cloned = logic.cloneStrokes(pushed.strokes)
		cloned[0].points[0].x = 999
		assertEq(pushed.strokes[0].points[0].x, 10, 'cloneStrokes 必须深拷贝点对象')

		// 外部脏数据清洗
		const sanitized = logic.sanitizeImportedStrokes([
			null,
			{ points: 'invalid' },
			{ points: [{ x: NaN, y: 10 }] },
			{ color: '#dc2626', lineWidth: 5, pressure: false, points: [{ x: 12, y: 34 }] }
		])
		assertEq(sanitized.length, 1)
		assertEq(sanitized[0].color, '#dc2626')
		assertEq(sanitized[0].points[0].w, 5)
	})

	await test('4. 矢量包围盒去白边裁剪与 0°/90°/180°/270° 旋正几何', () => {
		const strokes = [
			{
				color: '#111827',
				lineWidth: 4,
				pressure: false,
				minWidth: 2,
				maxWidth: 6,
				points: [
					{ x: 50, y: 40, t: 0, w: 4 },
					{ x: 150, y: 90, t: 50, w: 4 }
				]
			}
		]
		const box = logic.computeStrokesBoundingBox(strokes)
		assert(box != null, '包围盒不应为空')
		// 半径 = 4 * 0.5 + 1 = 3 -> x: [47, 153], y: [37, 93]
		assertEq(box.minX, 47)
		assertEq(box.minY, 37)
		assertEq(box.maxX, 153)
		assertEq(box.maxY, 93)

		// 不裁剪 + 不旋转
		const gFull = logic.computeSignatureExportGeometry(300, 200, strokes, false, 10, 0)
		assertEq(gFull.outW, 300)
		assertEq(gFull.outH, 200)
		assertEq(gFull.sx, 0)
		assertEq(gFull.sy, 0)

		// 裁剪 + pad=10 + 不旋转：sw = 106 + 20 = 126, sh = 56 + 20 = 76
		const gTrim = logic.computeSignatureExportGeometry(300, 200, strokes, true, 10, 0)
		assertEq(gTrim.sx, 37)
		assertEq(gTrim.sy, 27)
		assertEq(gTrim.sw, 126)
		assertEq(gTrim.sh, 76)
		assertEq(gTrim.outW, 126)
		assertEq(gTrim.outH, 76)

		// 横签自动 270° 旋正：宽高互换
		const gRot270 = logic.computeSignatureExportGeometry(300, 200, strokes, true, 10, 270)
		assertEq(gRot270.outW, 76)
		assertEq(gRot270.outH, 126)
		assertEq(gRot270.rotate, 270)

		// 90° 旋转：宽高互换；180° 旋转：宽高不变
		const gRot90 = logic.computeSignatureExportGeometry(300, 200, strokes, false, 10, 90)
		assertEq(gRot90.outW, 200)
		assertEq(gRot90.outH, 300)
		const gRot180 = logic.computeSignatureExportGeometry(300, 200, strokes, false, 10, 180)
		assertEq(gRot180.outW, 300)
		assertEq(gRot180.outH, 200)
	})

	await test('5. Canvas 2D 展示帧与纯净导出帧渲染隔离', () => {
		const strokes = [
			{
				color: '#1d4ed8',
				lineWidth: 3,
				pressure: true,
				minWidth: 1.5,
				maxWidth: 5,
				points: [
					{ x: 20, y: 30, t: 0, w: 4.5 },
					{ x: 60, y: 45, t: 20, w: 3.2 },
					{ x: 110, y: 40, t: 40, w: 1.8 }
				]
			},
			{
				color: '#111827',
				lineWidth: 3,
				pressure: false,
				minWidth: 3,
				maxWidth: 3,
				points: [{ x: 130, y: 55, t: 80, w: 3 }]
			}
		]

		// 展示帧（空白画布 + placeholder）：应在 Canvas 内直接绘制居中占位文案，避免小程序原生层遮挡
		const emptyCtx = createMockCtx()
		logic.renderSignatureDisplayScene(emptyCtx, {
			width: 300,
			height: 200,
			backgroundColor: '#ffffff',
			guideLine: 'baseline',
			landscape: false,
			watermark: '',
			watermarkColor: 'rgba(15,23,42,0.08)',
			placeholder: '请在此处签名',
			strokes: []
		})
		assert(emptyCtx.ops.some((o) => o.op === 'fillText' && o.text === '请在此处签名'), '空白展示帧应在 Canvas 中绘制引导提示')

		// 展示帧（透明背景 + baseline + 水印 + 有笔画）：应包含棋盘格、辅助虚线、水印裁剪、且不再绘制 placeholder
		const displayCtx = createMockCtx()
		logic.renderSignatureDisplayScene(displayCtx, {
			width: 300,
			height: 200,
			backgroundColor: 'transparent',
			guideLine: 'baseline',
			landscape: false,
			watermark: '仅用于合同签署',
			watermarkColor: 'rgba(15,23,42,0.08)',
			placeholder: '请在此处签名',
			strokes
		})
		assert(displayCtx.ops.some((o) => o.op === 'setLineDash' && o.arr.length === 2), '展示帧应绘制 baseline 虚线')
		assert(displayCtx.ops.some((o) => o.op === 'clip'), '水印绘制应执行画布边界 clip')
		assert(displayCtx.ops.some((o) => o.op === 'fillText' && o.text === '仅用于合同签署'), '展示帧应绘制防伪水印')
		assert(!displayCtx.ops.some((o) => o.op === 'fillText' && o.text === '请在此处签名'), '有笔画后不应绘制占位文案')
		assert(displayCtx.ops.some((o) => o.op === 'arc'), '单点笔画应绘制圆点')
		assert(displayCtx.ops.some((o) => o.op === 'stroke'), '多点笔画应绘制平滑路径')

		// 纯净导出帧（透明底 + 不导水印 + 270° 旋正）：不应含 fillRect（保持透明）、不应含 setLineDash、不应含 fillText、应执行 -PI/2 旋转
		const exportCtx = createMockCtx()
		const geometry = logic.computeSignatureExportGeometry(300, 200, strokes, true, 8, 270)
		logic.renderSignatureExportScene(exportCtx, {
			geometry,
			backgroundColor: 'transparent',
			watermark: '仅用于合同签署',
			watermarkColor: 'rgba(15,23,42,0.08)',
			includeWatermark: false,
			strokes
		})
		assert(!exportCtx.ops.some((o) => o.op === 'fillRect'), '透明底导出帧不得绘制背景 fillRect 或棋盘格')
		assert(!exportCtx.ops.some((o) => o.op === 'setLineDash'), '导出帧不得包含辅助参考线')
		assert(!exportCtx.ops.some((o) => o.op === 'fillText'), 'includeWatermark=false 时导出帧不得写入水印')
		assert(
			exportCtx.ops.some((o) => o.op === 'rotate' && Math.abs(o.rad + Math.PI / 2) < 1e-6),
			'270° 导出帧应应用 -PI/2 逆时针旋正矩阵'
		)
	})

	await test('6. SCSS 蒸汽模式规范与国际化词条完整性', () => {
		const scss = readFileSync(join(root, 'uni_modules/vapor-ui/components/vp-signature/index.scss'), 'utf8')
		assert(!/::before|::after|:active|:hover|:first-child|:nth-child/.test(scss), 'SCSS 不得使用伪类/伪元素')
		assert(!/\s>\s/.test(scss), 'SCSS 不得使用子选择器 >')
		assert(!/min-height:\s*\d+%|max-height:\s*\d+%|min-width:\s*\d+%|max-width:\s*\d+%/.test(scss), 'min/max 尺寸禁用百分比')
		assert(scss.includes('@media (prefers-color-scheme: dark)'), 'SCSS 必须支持深色模式')
		assert(scss.includes('.vp-signature__action-btn--hover-dark'), 'SCSS 应提供顶层深色按压态')

		const zhSig = (zhHans.zhHans || zhHans.default).signature
		const enSig = (en.en || en.default).signature
		const keys = ['placeholder', 'landscapePlaceholder', 'undo', 'redo', 'clear', 'confirm', 'unavailable']
		for (const k of keys) {
			assert(typeof zhSig[k] === 'string' && zhSig[k].length > 0, `zh-Hans 缺少 signature.${k}`)
			assert(typeof enSig[k] === 'string' && enSig[k].length > 0, `en 缺少 signature.${k}`)
		}
	})

	console.log(`\n[verify-signature] 完成：${passed} 通过，${failed} 失败`)
	if (failed > 0) {
		for (const f of failures) {
			console.error(`  - ${f.name}: ${f.message}`)
		}
		process.exit(1)
	}
}

run().catch((err) => {
	console.error(err)
	process.exit(1)
})
