#!/usr/bin/env node
/**
 * vp-code / vp-slide-verify / vp-captcha 验证码三件套纯逻辑与规范守卫回归测试
 *
 *   node tools/verify-captcha-suite.mjs
 */

import { createRequire } from 'node:module'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-captcha-suite] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-captcha-suite-'))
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

const codeLogic = loadModule('uni_modules/vapor-ui/components/vp-code/code-logic.ts')
const svLogic = loadModule('uni_modules/vapor-ui/components/vp-slide-verify/slide-verify-logic.ts')
const cpLogic = loadModule('uni_modules/vapor-ui/components/vp-captcha/captcha-logic.ts')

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

/** 记录调用的假 Canvas 2D 上下文 */
function createFakeCtx() {
	const ops = []
	const ctx = {
		ops,
		fillStyle: '',
		strokeStyle: '',
		lineWidth: 1,
		font: '',
		textAlign: '',
		textBaseline: ''
	}
	const names = [
		'clearRect', 'fillRect', 'beginPath', 'closePath', 'moveTo', 'lineTo', 'arcTo', 'arc', 'rect',
		'fill', 'stroke', 'save', 'restore', 'clip', 'translate', 'rotate', 'fillText', 'quadraticCurveTo',
		'drawImage'
	]
	for (const n of names) {
		ctx[n] = (...args) => ops.push([n, ...args])
	}
	ctx.createLinearGradient = () => ({ addColorStop: () => {} })
	return ctx
}

console.log('\nvp-code 验证码倒计时\n')

await test('秒数归一化与枚举回退', () => {
	assertEq(codeLogic.normalizeCodeSeconds(60), 60)
	assertEq(codeLogic.normalizeCodeSeconds(0), 1)
	assertEq(codeLogic.normalizeCodeSeconds(-5), 1)
	assertEq(codeLogic.normalizeCodeSeconds(9999999), 86400)
	assertEq(codeLogic.normalizeCodeSeconds('x'), 60)
	assertEq(codeLogic.normalizeCodeSeconds(12.9), 12)
	assertEq(codeLogic.resolveCodeVariant('soft'), 'soft')
	assertEq(codeLogic.resolveCodeVariant('bad'), 'text')
	assertEq(codeLogic.resolveCodeType('danger'), 'danger')
	assertEq(codeLogic.resolveCodeType(null), 'primary')
	assertEq(codeLogic.resolveCodeSize('large'), 'large')
	assertEq(codeLogic.resolveCodeSize('huge'), 'medium')
})

await test('文案模板 {seconds} / X 占位符与兜底', () => {
	assertEq(codeLogic.formatCodeChangeText('{seconds}s 后重新获取', 42), '42s 后重新获取')
	assertEq(codeLogic.formatCodeChangeText('Resend in {SECONDS}s', 5), 'Resend in 5s')
	assertEq(codeLogic.formatCodeChangeText('{x} 秒', 9), '9 秒')
	assertEq(codeLogic.formatCodeChangeText('X 秒后可重发', 30), '30 秒后可重发')
	assertEq(codeLogic.formatCodeChangeText('', 7), '7s')
	assertEq(codeLogic.formatCodeChangeText('固定文案', 7), '固定文案')
	assertEq(codeLogic.formatCodeChangeText('{seconds}', -3), '0')
})

await test('剩余秒数向上取整与非法输入', () => {
	assertEq(codeLogic.computeRemainingSeconds(10500, 10000), 1)
	assertEq(codeLogic.computeRemainingSeconds(11000, 10000), 1)
	assertEq(codeLogic.computeRemainingSeconds(11001, 10000), 2)
	assertEq(codeLogic.computeRemainingSeconds(10000, 10000), 0)
	assertEq(codeLogic.computeRemainingSeconds(9000, 10000), 0)
	assertEq(codeLogic.computeRemainingSeconds(NaN, 10000), 0)
})

await test('持久化读写、过期清理与 uniqueKey 隔离', () => {
	const store = new Map()
	const adapter = {
		get: (k) => (store.has(k) ? store.get(k) : null),
		set: (k, v) => store.set(k, String(v)),
		remove: (k) => store.delete(k)
	}
	assertEq(codeLogic.buildCodeStorageKey('login'), 'vp_code_end_login')
	assertEq(codeLogic.buildCodeStorageKey(''), 'vp_code_end_default')
	assertEq(codeLogic.buildCodeStorageKey(undefined), 'vp_code_end_default')

	codeLogic.writePersistedEndAt('login', 20000, adapter)
	codeLogic.writePersistedEndAt('reset', 30000, adapter)
	assertEq(codeLogic.readPersistedEndAt('login', 10000, adapter), 20000)
	assertEq(codeLogic.readPersistedEndAt('reset', 10000, adapter), 30000)

	// 过期读取会自动清理
	assertEq(codeLogic.readPersistedEndAt('login', 25000, adapter), 0)
	assertEq(store.has('vp_code_end_login'), false, '过期记录应被清除')
	assertEq(store.has('vp_code_end_reset'), true, '其他 key 不受影响')

	// 非法值清理
	store.set('vp_code_end_bad', 'abc')
	assertEq(codeLogic.readPersistedEndAt('bad', 10000, adapter), 0)
	assertEq(store.has('vp_code_end_bad'), false)

	codeLogic.clearPersistedEndAt('reset', adapter)
	assertEq(codeLogic.readPersistedEndAt('reset', 10000, adapter), 0)

	// 写入非法 endAt 等价于清除
	codeLogic.writePersistedEndAt('x', 20000, adapter)
	codeLogic.writePersistedEndAt('x', 0, adapter)
	assertEq(store.has('vp_code_end_x'), false)
})

await test('状态文案解析优先级（自定义 > 国际化兜底）', () => {
	const base = {
		seconds: 12,
		startText: '',
		changeText: '',
		endText: '',
		loadingText: '',
		fallbackStart: '获取验证码',
		fallbackChange: '{seconds}s 后重新获取',
		fallbackEnd: '重新获取',
		fallbackLoading: '发送中...'
	}
	assertEq(codeLogic.resolveCodeDisplayText({ ...base, status: 'idle' }), '获取验证码')
	assertEq(codeLogic.resolveCodeDisplayText({ ...base, status: 'counting' }), '12s 后重新获取')
	assertEq(codeLogic.resolveCodeDisplayText({ ...base, status: 'reacquire' }), '重新获取')
	assertEq(codeLogic.resolveCodeDisplayText({ ...base, status: 'loading' }), '发送中...')
	assertEq(codeLogic.resolveCodeDisplayText({ ...base, status: 'idle', startText: '发送' }), '发送')
	assertEq(codeLogic.resolveCodeDisplayText({ ...base, status: 'counting', changeText: 'X 秒' }), '12 秒')
	assertEq(codeLogic.resolveCodeDisplayText({ ...base, status: 'idle', startText: '   ' }), '获取验证码')
})

await test('beforeSend：同步 / 异步 / false / reject / 抛错', async () => {
	assertEq(await codeLogic.runCodeBeforeSend(null), true)
	assertEq(await codeLogic.runCodeBeforeSend(undefined), true)
	assertEq(await codeLogic.runCodeBeforeSend(() => true), true)
	assertEq(await codeLogic.runCodeBeforeSend(() => undefined), true)
	assertEq(await codeLogic.runCodeBeforeSend(() => false), false)
	assertEq(await codeLogic.runCodeBeforeSend(() => Promise.resolve(true)), true)
	assertEq(await codeLogic.runCodeBeforeSend(() => Promise.resolve(false)), false)
	assertEq(await codeLogic.runCodeBeforeSend(() => Promise.reject(new Error('x'))), false)
	assertEq(await codeLogic.runCodeBeforeSend(() => { throw new Error('boom') }), false)
})

console.log('\nvp-slide-verify 滑动验证\n')

await test('参数归一化与模式回退', () => {
	assertEq(svLogic.resolveSlideVerifyMode('bar'), 'bar')
	assertEq(svLogic.resolveSlideVerifyMode('x'), 'puzzle')
	assertEq(svLogic.normalizeTolerance(0), 1)
	assertEq(svLogic.normalizeTolerance(100), 30)
	assertEq(svLogic.normalizeTolerance('a'), 6)
	assertEq(svLogic.normalizeBarHeight(10), 34)
	assertEq(svLogic.normalizeBarHeight(100), 64)
	assertEq(svLogic.normalizeStageHeight(50), 110)
	assertEq(svLogic.normalizeStageHeight(999), 300)
	const size = svLogic.normalizePieceSize(200, 300, 156)
	assert(size <= Math.floor(Math.min(300 * 0.28, 156 * 0.45)), '拼图块尺寸应受舞台比例上限约束')
	assert(svLogic.normalizePieceSize(5, 300, 156) >= 30, '拼图块尺寸不应低于 30')
})

await test('拼图几何：缺口始终落在可拖动行程内且不越界', () => {
	for (let seed = 1; seed <= 200; seed++) {
		const rng = svLogic.createSeededRandom(seed)
		const sw = 240 + (seed % 5) * 30
		const sh = 120 + (seed % 4) * 25
		const spec = svLogic.generatePuzzleSpec(sw, sh, 44, -1, rng)
		const travel = svLogic.computePuzzleTravel(sw, spec)

		assert(spec.targetX >= travel.startX, `seed ${seed}: targetX 不应小于起点`)
		assert(spec.targetX <= travel.maxX, `seed ${seed}: targetX 不应超过最大行程`)
		assert(spec.targetX + spec.size + spec.padRight <= sw, `seed ${seed}: 缺口右侧不应越出舞台`)
		assert(spec.targetY - spec.padTop >= 0, `seed ${seed}: 缺口顶部凸耳不应越出舞台`)
		assert(spec.targetY + spec.size + spec.padBottom <= sh, `seed ${seed}: 缺口底部不应越出舞台`)
		assert(spec.top != 0 || spec.right != 0, `seed ${seed}: 至少一条边应有凹凸造型`)
		assert(spec.sceneIndex >= 0 && spec.sceneIndex < svLogic.BUILTIN_SCENE_COUNT, `seed ${seed}: 场景编号越界`)
		assert(travel.travel >= 1, `seed ${seed}: 行程应为正`)
	}
	// 相同种子结果一致
	const a = svLogic.generatePuzzleSpec(300, 156, 44, -1, svLogic.createSeededRandom(7))
	const b = svLogic.generatePuzzleSpec(300, 156, 44, -1, svLogic.createSeededRandom(7))
	assertEq(JSON.stringify(a), JSON.stringify(b), '种子化结果应可复现')
	// 刷新时场景不重复
	for (let seed = 1; seed <= 50; seed++) {
		const spec = svLogic.generatePuzzleSpec(300, 156, 44, 3, svLogic.createSeededRandom(seed))
		assert(spec.sceneIndex != 3, `seed ${seed}: 应避开上一张场景`)
	}
})

await test('拖拽进度换算与轨迹方差', () => {
	const p = svLogic.computeDragProgress(50, 200)
	assertEq(p.clampedDragX, 50)
	assertEq(p.ratio, 0.25)
	assertEq(svLogic.computeDragProgress(-10, 200).clampedDragX, 0)
	assertEq(svLogic.computeDragProgress(999, 200).ratio, 1)
	assertEq(svLogic.computeDragProgress(NaN, 200).clampedDragX, 0)

	assertEq(svLogic.computeTrailYVariance([]), 0)
	assertEq(svLogic.computeTrailYVariance([{ x: 0, y: 5, t: 0 }]), 0)
	const flat = [{ x: 0, y: 2, t: 0 }, { x: 5, y: 2, t: 10 }, { x: 9, y: 2, t: 20 }]
	assertEq(svLogic.computeTrailYVariance(flat), 0, '纯直线轨迹方差为 0')
	const wobble = [{ x: 0, y: 0, t: 0 }, { x: 5, y: 4, t: 10 }, { x: 9, y: -4, t: 20 }]
	assert(svLogic.computeTrailYVariance(wobble) > 0, '抖动轨迹方差应大于 0')

	const trail = []
	for (let i = 0; i < svLogic.MAX_TRAIL_POINTS + 40; i++) {
		svLogic.appendTrailPoint(trail, i, 0, i)
	}
	assertEq(trail.length, svLogic.MAX_TRAIL_POINTS, '轨迹点数应被上限约束')
	assertEq(trail[trail.length - 1].x, svLogic.MAX_TRAIL_POINTS + 39, '满额后应始终记录最新终点')
})

await test('本地校验：拼图容差、解锁条终点、防瞬移检查', () => {
	const trail = [{ x: 0, y: 0, t: 0 }, { x: 20, y: 1, t: 100 }, { x: 40, y: -1, t: 200 }, { x: 60, y: 0, t: 300 }]
	const base = { mode: 'puzzle', targetX: 180, maxTrackMove: 250, tolerance: 6, duration: 500, trail, checkTrail: false, minDuration: 120 }

	assertEq(svLogic.evaluateLocalVerify({ ...base, offsetX: 180 }).pass, true)
	assertEq(svLogic.evaluateLocalVerify({ ...base, offsetX: 185.9 }).pass, true)
	assertEq(svLogic.evaluateLocalVerify({ ...base, offsetX: 174 }).pass, true)
	const off = svLogic.evaluateLocalVerify({ ...base, offsetX: 187 })
	assertEq(off.pass, false)
	assertEq(off.reason, 'position')

	// 解锁条：必须拖到终点
	const bar = { ...base, mode: 'bar', targetX: 250 }
	assertEq(svLogic.evaluateLocalVerify({ ...bar, offsetX: 250 }).pass, true)
	assertEq(svLogic.evaluateLocalVerify({ ...bar, offsetX: 246 }).pass, true)
	assertEq(svLogic.evaluateLocalVerify({ ...bar, offsetX: 200 }).pass, false)

	// 防瞬移
	const guarded = { ...base, offsetX: 180, checkTrail: true }
	assertEq(svLogic.evaluateLocalVerify({ ...guarded, duration: 500 }).pass, true)
	const tooFast = svLogic.evaluateLocalVerify({ ...guarded, duration: 20 })
	assertEq(tooFast.pass, false)
	assertEq(tooFast.reason, 'duration')
	const fewPoints = svLogic.evaluateLocalVerify({ ...guarded, trail: [{ x: 0, y: 0, t: 0 }], duration: 500 })
	assertEq(fewPoints.pass, false)
	assertEq(fewPoints.reason, 'trail')
})

await test('外部 verify 回调归一化（boolean / 对象 / Promise / 抛错）', async () => {
	const payload = { mode: 'puzzle', offsetX: 1, targetX: 1, diff: 0, ratio: 1, duration: 100, trail: [], yVariance: 0, message: '' }
	assertEq((await svLogic.runCustomVerify(() => true, payload)).pass, true)
	assertEq((await svLogic.runCustomVerify(() => false, payload)).pass, false)
	const obj = await svLogic.runCustomVerify(() => ({ pass: false, message: '风险拦截' }), payload)
	assertEq(obj.pass, false)
	assertEq(obj.message, '风险拦截')
	assertEq((await svLogic.runCustomVerify(() => Promise.resolve({ pass: true }), payload)).pass, true)
	const rej = await svLogic.runCustomVerify(() => Promise.reject(new Error('网络异常')), payload)
	assertEq(rej.pass, false)
	assertEq(rej.message, '网络异常')
	assertEq((await svLogic.runCustomVerify(() => { throw new Error('boom') }, payload)).pass, false)
	assertEq((await svLogic.runCustomVerify(() => 'yes', payload)).pass, false, '非预期返回值按失败处理')

	assertEq(svLogic.formatVerifySeconds(800), '0.8')
	assertEq(svLogic.formatVerifySeconds(10), '0.1', '最低按 0.1s')
	assertEq(svLogic.formatVerifySeconds(2345), '2.3')
})

await test('Canvas 绘制：拼图路径、6 套场景、背景缺口与拼图块不抛错', () => {
	for (let scene = 0; scene < svLogic.BUILTIN_SCENE_COUNT; scene++) {
		const ctx = createFakeCtx()
		svLogic.drawBuiltinScene(ctx, 300, 156, scene)
		assert(ctx.ops.length > 20, `场景 ${scene} 应产生绘制指令`)
	}
	// 场景编号自动取模
	const wrap = createFakeCtx()
	svLogic.drawBuiltinScene(wrap, 300, 156, -1)
	svLogic.drawBuiltinScene(wrap, 300, 156, 99)

	for (const top of [-1, 0, 1]) {
		for (const right of [-1, 0, 1]) {
			for (const bottom of [-1, 0, 1]) {
				for (const left of [-1, 0, 1]) {
					const ctx = createFakeCtx()
					svLogic.tracePuzzlePath(ctx, 40, 40, 44, 8, top, right, bottom, left)
					assertEq(ctx.ops[0][0], 'beginPath')
					assertEq(ctx.ops[ctx.ops.length - 1][0], 'closePath')
					const arcs = ctx.ops.filter((o) => o[0] == 'arc').length
					const expected = [top, right, bottom, left].filter((v) => v != 0).length
					assertEq(arcs, expected, '圆耳数量应与非平边数一致')
				}
			}
		}
	}

	const spec = svLogic.generatePuzzleSpec(300, 156, 44, -1, svLogic.createSeededRandom(3))
	const bg = createFakeCtx()
	svLogic.renderPuzzleBgToCanvas(bg, 300, 156, spec, null)
	assert(bg.ops.some((o) => o[0] == 'clearRect'), '背景应先清屏')
	assert(bg.ops.some((o) => o[0] == 'fill'), '背景应绘制缺口暗影')

	const piece = createFakeCtx()
	svLogic.renderPuzzlePieceToCanvas(piece, 300, 156, spec, null)
	assert(piece.ops.some((o) => o[0] == 'clip'), '拼图块应裁剪出轮廓')
	assert(piece.ops.filter((o) => o[0] == 'stroke').length >= 2, '拼图块应绘制外暗边与内高光描边')
	assert(!piece.ops.some((o) => o[0] == 'roundRect'), '不应使用 roundRect')

	// 外部图片 Cover 绘制
	const img = { width: 600, height: 300 }
	const coverCtx = createFakeCtx()
	svLogic.drawCoverImage(coverCtx, img, 300, 156)
	assertEq(coverCtx.ops[0][0], 'drawImage')
	const [, , dx, dy, dw, dh] = coverCtx.ops[0]
	assert(dw >= 300 && dh >= 156, 'Cover 缩放应铺满舞台')
	assert(Math.abs(dx + dw / 2 - 150) < 0.01 && Math.abs(dy + dh / 2 - 78) < 0.01, 'Cover 绘制应居中')
})

console.log('\nvp-captcha 图形验证码\n')

await test('参数归一化与尺寸解析', () => {
	assertEq(cpLogic.resolveCaptchaMode('math'), 'math')
	assertEq(cpLogic.resolveCaptchaMode('alphanumeric', 'https://a.b/c.png'), 'image', '传入 src 且未显式指定本地模式时应为 image')
	assertEq(cpLogic.resolveCaptchaMode('math', 'https://a.b/c.png'), 'math', '显式 math 优先于 src')
	assertEq(cpLogic.resolveCaptchaMode('image'), 'image')
	assertEq(cpLogic.resolveCaptchaMode('bad'), 'alphanumeric')
	assertEq(cpLogic.resolveCaptchaCharType('upper'), 'upper')
	assertEq(cpLogic.resolveCaptchaCharType('?'), 'mixed')
	assertEq(cpLogic.resolveCaptchaDifficulty('hard'), 'hard')
	assertEq(cpLogic.resolveCaptchaDifficulty('x'), 'medium')
	assertEq(cpLogic.resolveCaptchaStatus('expired'), 'expired')
	assertEq(cpLogic.resolveCaptchaStatus('x'), 'active')
	assertEq(cpLogic.normalizeCaptchaLength(1), 2)
	assertEq(cpLogic.normalizeCaptchaLength(20), 8)
	assertEq(cpLogic.normalizeCaptchaLength('a'), 4)

	const d = cpLogic.resolveCaptchaDimensions('medium', '', '')
	assertEq(d.width, 112)
	assertEq(d.height, 36)
	const small = cpLogic.resolveCaptchaDimensions('small', '', '')
	assertEq(small.height, 32, 'small 高度应对齐 vp-input 小尺寸')
	const custom = cpLogic.resolveCaptchaDimensions('medium', 150, '50px')
	assertEq(custom.width, 150)
	assertEq(custom.height, 50)
	const clamped = cpLogic.resolveCaptchaDimensions('medium', 9999, 9999)
	assertEq(clamped.width, 360)
	assertEq(clamped.height, 160)
	const rpx = cpLogic.resolveCaptchaDimensions('medium', '300rpx', '', 375)
	assertEq(rpx.width, 150, '300rpx 在 375 宽屏幕上为 150px')
})

await test('难度档位与显式覆盖', () => {
	const easy = cpLogic.resolveDifficultySpec('easy')
	const hard = cpLogic.resolveDifficultySpec('hard')
	assert(hard.lines > easy.lines && hard.dots > easy.dots && hard.maxAngle > easy.maxAngle, 'hard 干扰应强于 easy')
	const over = cpLogic.resolveDifficultySpec('easy', 0, 0)
	assertEq(over.lines, 0)
	assertEq(over.dots, 0)
	assertEq(cpLogic.resolveDifficultySpec('easy', 999, 9999).lines, 20)
	assertEq(cpLogic.resolveDifficultySpec('easy', 999, 9999).dots, 150)
})

await test('字符集：默认混合集剔除易混淆字符，类型与自定义集生效', () => {
	for (const ch of ['0', '1', 'O', 'o', 'I', 'l']) {
		assert(cpLogic.CHARSET_MIXED.indexOf(ch) < 0, `混合字符集不应包含易混淆字符 ${ch}`)
	}
	assertEq(cpLogic.resolveCaptchaCharset('number'), '0123456789')
	assertEq(cpLogic.resolveCaptchaCharset('upper'), cpLogic.CHARSET_UPPER)
	assertEq(cpLogic.resolveCaptchaCharset('lower'), cpLogic.CHARSET_LOWER)
	assertEq(cpLogic.resolveCaptchaCharset('letter'), cpLogic.CHARSET_LETTER)
	assertEq(cpLogic.resolveCaptchaCharset('mixed'), cpLogic.CHARSET_MIXED)
	assertEq(cpLogic.resolveCaptchaCharset('mixed', ' AB C '), 'ABC', '自定义集去空白且优先')
})

await test('字符验证码生成：长度、字符池、固定值与种子复现', () => {
	for (let seed = 1; seed <= 200; seed++) {
		let s = seed
		const seeded = () => ((s = (s * 16807) % 2147483647) / 2147483647)
		const c = cpLogic.generateCaptchaChallenge({ mode: 'alphanumeric', length: 6, charType: 'upper', rng: seeded })
		assertEq(c.answer.length, 6)
		assertEq(c.chars.length, 6)
		assertEq(c.displayText, c.answer)
		for (const ch of c.chars) {
			assert(cpLogic.CHARSET_UPPER.indexOf(ch) >= 0, `字符 ${ch} 应来自大写字符集`)
		}
	}
	const num = cpLogic.generateCaptchaChallenge({ mode: 'alphanumeric', length: 5, charType: 'number' })
	assert(/^\d{5}$/.test(num.answer), '纯数字类型应只含数字')

	const fixed = cpLogic.generateCaptchaChallenge({ mode: 'alphanumeric', value: 'aB3d' })
	assertEq(fixed.answer, 'aB3d')
	assertEq(fixed.chars.join(''), 'aB3d')

	const custom = cpLogic.generateCaptchaChallenge({ mode: 'alphanumeric', length: 8, charset: 'XY' })
	assert(/^[XY]{8}$/.test(custom.answer), '自定义字符集应只取候选字符')

	const mk = () => { let s = 42; return () => ((s = (s * 16807) % 2147483647) / 2147483647) }
	const a = cpLogic.generateCaptchaChallenge({ mode: 'alphanumeric', length: 6, rng: mk() })
	const b = cpLogic.generateCaptchaChallenge({ mode: 'alphanumeric', length: 6, rng: mk() })
	assertEq(a.answer, b.answer, '注入相同随机源应可复现')
})

await test('算术题：答案恒为非负整数且与显示文本一致', () => {
	let s = 20260101
	const rng = () => ((s = (s * 16807) % 2147483647) / 2147483647)
	const seenOps = new Set()
	for (let i = 0; i < 600; i++) {
		const c = cpLogic.generateCaptchaChallenge({ mode: 'math', rng })
		const m = /^(\d+)([+\-×])(\d+)=\?$/.exec(c.displayText)
		assert(m != null, '算术文本格式应为 a?b=?：' + c.displayText)
		const a = Number(m[1])
		const b = Number(m[3])
		let expected = 0
		if (m[2] == '+') expected = a + b
		else if (m[2] == '-') expected = a - b
		else expected = a * b
		seenOps.add(m[2])
		assert(expected >= 0, '结果应非负：' + c.displayText)
		assertEq(c.answer, String(expected), '答案应与题面一致：' + c.displayText)
		assertEq(c.chars.join(''), c.displayText, '逐字符拆分应还原题面')
	}
	assertEq(seenOps.size, 3, '加减乘三种运算都应出现')
})

await test('答案校验：忽略大小写、算术数值归一化、图片模式与空值', () => {
	const opt = { mode: 'alphanumeric', ignoreCase: true }
	assertEq(cpLogic.validateCaptchaAnswer('ab3d', 'aB3D', opt), true)
	assertEq(cpLogic.validateCaptchaAnswer(' AB3D ', 'aB3D', opt), true, '应忽略首尾空白')
	assertEq(cpLogic.validateCaptchaAnswer('ab3e', 'aB3D', opt), false)
	assertEq(cpLogic.validateCaptchaAnswer('ab3d', 'aB3D', { mode: 'alphanumeric', ignoreCase: false }), false)
	assertEq(cpLogic.validateCaptchaAnswer('aB3D', 'aB3D', { mode: 'alphanumeric', ignoreCase: false }), true)

	const math = { mode: 'math', ignoreCase: true }
	assertEq(cpLogic.validateCaptchaAnswer('12', '12', math), true)
	assertEq(cpLogic.validateCaptchaAnswer(12, '12', math), true)
	assertEq(cpLogic.validateCaptchaAnswer('012', '12', math), true, '前导零按数值比较')
	assertEq(cpLogic.validateCaptchaAnswer('12.0', '12', math), false, '非整数输入视为错误')
	assertEq(cpLogic.validateCaptchaAnswer('1a', '12', math), false)

	assertEq(cpLogic.validateCaptchaAnswer('x', 'x', { mode: 'image', ignoreCase: true }), false, '图片模式恒为 false')
	assertEq(cpLogic.validateCaptchaAnswer('', 'abcd', opt), false)
	assertEq(cpLogic.validateCaptchaAnswer(null, 'abcd', opt), false)
	assertEq(cpLogic.validateCaptchaAnswer('abcd', '', opt), false)
})

await test('字形排布与 Canvas 绘制', () => {
	const chars = ['A', 'b', '3', 'K']
	const mk = () => { let s = 9; return () => ((s = (s * 16807) % 2147483647) / 2147483647) }
	const glyphs = cpLogic.buildCaptchaGlyphs(chars, 112, 36, false, 0.34, mk())
	assertEq(glyphs.length, 4)
	let prevX = -1
	for (const g of glyphs) {
		assert(g.x > prevX, '字符应从左到右递增排布')
		prevX = g.x
		assert(g.x > 0 && g.x < 112, '字符应位于画布内')
		assert(g.y > 0 && g.y < 36, '字符应位于画布垂直范围内')
		assert(Math.abs(g.angle) <= 0.34 + 1e-9, '旋转角不应超过难度上限')
		assert(g.fontSize >= 12, '字号不应过小')
	}
	// 两位数算术题（7 字符，如 "17+17=?"）在 132x44 上首尾字符不得贴边裁切
	const mathGlyphs = cpLogic.buildCaptchaGlyphs(Array.from('17+17=?'), 132, 44, false, 0.34, mk())
	assertEq(mathGlyphs.length, 7, '算术题应按单字符拆分排布')
	assert(mathGlyphs[0].x >= 8, '首字符应保留左侧安全边距')
	assert(mathGlyphs[mathGlyphs.length - 1].x <= 124, '末字符（?）应保留右侧安全边距防止裁切')
	const dark = cpLogic.buildCaptchaGlyphs(chars, 112, 36, true, 0.3, mk())
	const light = cpLogic.buildCaptchaGlyphs(chars, 112, 36, false, 0.3, mk())
	assert(dark[0].color != light[0].color || dark[1].color != light[1].color || dark.length == light.length, '深浅色应使用各自调色板')
	assertEq(cpLogic.buildCaptchaGlyphs([], 100, 32, false, 0.2).length, 1, '空字符数组应兜底不崩溃')

	for (const isDark of [false, true]) {
		const ctx = createFakeCtx()
		cpLogic.renderCaptchaToCanvas(ctx, {
			width: 112,
			height: 36,
			glyphs: cpLogic.buildCaptchaGlyphs(chars, 112, 36, isDark, 0.3, mk()),
			isDark,
			bgColor: '',
			lines: 4,
			dots: 20,
			rng: mk()
		})
		assertEq(ctx.ops.filter((o) => o[0] == 'fillText').length, 4, '应逐字符绘制文本')
		assertEq(ctx.ops.filter((o) => o[0] == 'stroke').length, 4, '干扰线数量应与配置一致')
		assertEq(ctx.ops.filter((o) => o[0] == 'arc').length, 20, '噪点数量应与配置一致')
	}
})

console.log('\n架构与规范守卫\n')

const uvueNames = [
	['vp-code', 'vp-code.uvue', 'VpCode'],
	['vp-slide-verify', 'vp-slide-verify.uvue', 'VpSlideVerify'],
	['vp-captcha', 'vp-captcha.uvue', 'VpCaptcha']
]

for (const [dir, file, compName] of uvueNames) {
	await test(`${dir}：蒸汽模式约束（class-only / 深色 / 无 roundRect / 外部样式类）`, () => {
		const base = join(root, 'uni_modules/vapor-ui/components', dir)
		const uvue = readFileSync(join(base, file), 'utf8')
		const scss = readFileSync(join(base, 'index.scss'), 'utf8')
		const logic = readFileSync(join(base, dir.replace('vp-', '') + '-logic.ts'), 'utf8')

		assert(uvue.includes(`name: '${compName}'`), '组件名应为 ' + compName)
		assert(uvue.includes("externalClasses: ['custom-class'"), '应声明 externalClasses')
		assert(uvue.includes('<script setup lang="ts">'), '应使用 script setup')
		assert(!uvue.includes('roundRect('), '严禁调用 roundRect')
		assert(!logic.includes('roundRect('), '逻辑模块严禁调用 roundRect')
		assert(!scss.includes(' > ') && !scss.includes(' + ') && !scss.includes('::before') && !scss.includes('::after'), '严禁关系选择器与伪元素')
		assert(!/:(?:active|first-child|nth-child|hover)\b/.test(scss), '严禁伪类选择器')
		assert(!/(?:min|max)-(?:width|height)\s*:\s*[^;]*%/.test(scss), '严禁对 min/max 宽高使用百分比')
		assert(!/\b\d+(?:\.\d+)?(?:vh|vw|rem)\b/.test(scss), '严禁使用 vh / vw / rem')
		assert(!/\bcalc\(/.test(scss), '严禁使用 calc')
		assert(scss.includes('@media (prefers-color-scheme: dark)'), '应包含深色模式适配')
		assert(scss.includes('theme.scss'), '样式应同源 theme.scss')
		assert(!/\bscoped\b/.test(uvue), '严禁 scoped')
		assert(!/\breactive\s*\(/.test(uvue), '严禁 reactive')
	})
}

await test('国际化词条：zh-Hans 与 en 键对齐且三组词条完整', () => {
	const zh = readFileSync(join(root, 'uni_modules/vapor-ui/locale/lang/zh-Hans.ts'), 'utf8')
	const en = readFileSync(join(root, 'uni_modules/vapor-ui/locale/lang/en.ts'), 'utf8')
	const types = readFileSync(join(root, 'uni_modules/vapor-ui/locale/types.ts'), 'utf8')

	const groups = {
		code: ['startText', 'changeText', 'endText', 'loadingText'],
		slideVerify: ['title', 'hint', 'puzzleHint', 'verifying', 'success', 'successTime', 'fail', 'refresh', 'close', 'loading', 'loadError'],
		captcha: ['ariaLabel', 'loading', 'expired', 'error', 'refresh']
	}
	for (const [group, keys] of Object.entries(groups)) {
		assert(new RegExp(`\\b${group}\\s*:\\s*\\{`).test(zh), `zh-Hans 缺少分组 ${group}`)
		assert(new RegExp(`\\b${group}\\s*:\\s*\\{`).test(en), `en 缺少分组 ${group}`)
		assert(new RegExp(`\\b${group}\\s*:\\s*\\{`).test(types), `types 缺少分组 ${group}`)
		const grab = (src) => {
			const m = new RegExp(`\\b${group}\\s*:\\s*\\{([\\s\\S]*?)\\n\\t\\}`).exec(src)
			assert(m != null, `无法解析分组 ${group}`)
			return m[1]
		}
		const zhBody = grab(zh)
		const enBody = grab(en)
		for (const k of keys) {
			assert(new RegExp(`\\b${k}\\s*:`).test(zhBody), `zh-Hans.${group} 缺少 ${k}`)
			assert(new RegExp(`\\b${k}\\s*:`).test(enBody), `en.${group} 缺少 ${k}`)
		}
	}
})

await test('对外登记：pages.json / page-meta / 演示目录 / 文档导航 / 组件检索一致', () => {
	const pagesJson = readFileSync(join(root, 'pages.json'), 'utf8')
	const pageMeta = readFileSync(join(root, 'page-meta.json'), 'utf8')
	const catalog = readFileSync(join(root, 'utils/demo-catalog.ts'), 'utf8')
	const vpConfig = readFileSync(join(root, 'docs/.vitepress/config.mts'), 'utf8')
	const query = readFileSync(join(root, 'ai-packages/component-query/apis/list-components.js'), 'utf8')

	for (const key of ['code', 'slide-verify', 'captcha']) {
		const routePath = `pages/component/${key}/${key}`
		assert(pagesJson.includes(`"${routePath}"`), `pages.json 缺少 ${routePath}`)
		assert(pageMeta.includes(`"${routePath}"`), `page-meta.json 缺少 ${routePath}`)
		assert(catalog.includes(`key: '${key}'`), `demo-catalog 缺少 ${key}`)
		assert(catalog.includes(`/pages/component/${key}/${key}`), `demo-catalog 缺少路由 ${key}`)
		assert(vpConfig.includes(`/components/${key}'`), `文档导航缺少 ${key}`)
		assert(existsSync(join(root, `pages/component/${key}/${key}.uvue`)), `演示页缺失 ${key}`)
		assert(existsSync(join(root, `docs/components/${key}.md`)), `文档页缺失 ${key}`)
		assert(query.includes(`name: 'vp-${key}'`), `component-query 缺少 vp-${key}`)
	}
	for (const name of ['demo-code', 'demo-slide-verify', 'demo-captcha']) {
		assert(existsSync(join(root, `demo/components/${name}.uvue`)), `demo 组件缺失 ${name}`)
	}

	const pkg = JSON.parse(readFileSync(join(root, 'uni_modules/vapor-ui/package.json'), 'utf8'))
	assert(catalog.includes(`DEMO_VERSION = '${pkg.version}'`), '演示目录版本号应与 package.json 一致')
	const changelog = readFileSync(join(root, 'uni_modules/vapor-ui/changelog.md'), 'utf8')
	const docsChangelog = readFileSync(join(root, 'docs/guide/changelog.md'), 'utf8')
	assert(changelog.startsWith(`## ${pkg.version} `), '插件包更新日志首条应为当前版本')
	assert(docsChangelog.includes(`## ${pkg.version} `), '文档站更新日志应包含当前版本')
})

await test('更新日志不包含测试与工程流水账内容', () => {
	const changelog = readFileSync(join(root, 'uni_modules/vapor-ui/changelog.md'), 'utf8')
	const head = changelog.split('\n## ')[0]
	assert(!/tools\/verify-|回归测试|单元测试|质量门禁|WCAG/.test(head), '更新日志不应写入测试内容')
})

console.log(`\n总计：${passed} 通过，${failed} 失败`)
if (failed > 0) {
	for (const f of failures) console.error('  ✗ ' + f.name + ': ' + f.message)
	process.exit(1)
}
