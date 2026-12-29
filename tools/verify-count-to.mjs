#!/usr/bin/env node
/**
 * vp-count-to 数字滚动纯逻辑、共享帧时钟与样式规范回归测试
 *
 *   node tools/verify-count-to.mjs
 *
 * 覆盖：
 *   - 枚举与数值 / 小数位 / 时长归一化（含 -0、NaN、Infinity、reducedMotion、error 兼容）
 *   - 四种缓动曲线端点收敛、单调性与插值终点精确度
 *   - formatCountParts：千分位、小数精度、负数、-0 归零防护、前后缀、自定义 formatter 与拆分字段
 *   - tokenizeCountSegments：数字位与非数字字符切分
 *   - buildRollPlan / computeRollPosition / computeRollTranslateY：
 *       右对齐高位补零、未变化高位静止、双向递增/递减 11 格无缝跨 0/9 连续性、终点精确归整
 *   - resolveCountMetrics：预设四档尺寸与自定义 px / rpx 字号换算
 *   - sharedCountToTicker / createCountToTicker：多实例共享单帧循环合批与全退订零空转
 *   - vp-count-to.uvue 与 index.scss 蒸汽模式架构及样式规范守卫
 */

import { createRequire } from 'node:module'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-count-to] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-count-to-test-'))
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

const logic = loadModule('uni_modules/vapor-ui/components/vp-count-to/count-to-logic.ts')
const tickerMod = loadModule('uni_modules/vapor-ui/components/vp-count-to/count-to-ticker.ts')

/** 确定性假帧时钟，用于验证共享帧循环合批与零空转 */
function createFakeFrameClock(initialNow = 10000) {
	let now = initialNow
	let nextId = 1
	const frames = new Map()
	let requestCount = 0

	const clock = {
		now: () => now,
		requestFrame: (cb) => {
			const id = nextId++
			requestCount++
			frames.set(id, cb)
			return id
		},
		cancelFrame: (id) => {
			frames.delete(id)
		}
	}

	function stepFrame(deltaMs = 16) {
		if (frames.size === 0) return false
		const [firstId, cb] = frames.entries().next().value
		frames.delete(firstId)
		now += deltaMs
		cb()
		return true
	}

	return {
		clock,
		getNow: () => now,
		pendingCount: () => frames.size,
		getRequestCount: () => requestCount,
		stepFrame
	}
}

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
function assertDeepEq(actual, expected, msg) {
	if (JSON.stringify(actual) !== JSON.stringify(expected)) {
		throw new Error((msg || 'assertDeepEq') + '：期望 ' + JSON.stringify(expected) + '，实际 ' + JSON.stringify(actual))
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

console.log('\nvp-count-to 数字滚动回归测试\n')

await test('枚举与参数归一化：支持合法值、error 映射与异常值回退', () => {
	assertEq(logic.resolveCountToMode('roll'), 'roll')
	assertEq(logic.resolveCountToMode('invalid'), 'count')
	assertEq(logic.resolveCountToVariant('block'), 'block')
	assertEq(logic.resolveCountToVariant('card'), 'text')
	assertEq(logic.resolveCountToType('error'), 'danger')
	assertEq(logic.resolveCountToType('success'), 'success')
	assertEq(logic.resolveCountToType('unknown'), 'default')
	assertEq(logic.resolveCountToSize('xlarge'), 'xlarge')
	assertEq(logic.resolveCountToSize('huge'), 'medium')
	assertEq(logic.resolveCountToEasing('easeOutCubic'), 'easeOutCubic')
	assertEq(logic.resolveCountToEasing('bounce'), 'easeOutExpo')

	assertEq(logic.normalizeCountNumber(123.45), 123.45)
	assertEq(logic.normalizeCountNumber(-0), 0)
	assertEq(Object.is(logic.normalizeCountNumber(-0), 0), true)
	assertEq(logic.normalizeCountNumber(' 42.5 '), 42.5)
	assertEq(logic.normalizeCountNumber(NaN, 10), 10)
	assertEq(logic.normalizeCountNumber(Infinity, 0), 0)
	assertEq(logic.normalizeCountNumber('abc', 5), 5)

	assertEq(logic.normalizeDecimals(2.9), 2)
	assertEq(logic.normalizeDecimals(-3), 0)
	assertEq(logic.normalizeDecimals(18), 10)
	assertEq(logic.normalizeDecimals(NaN), 0)

	assertEq(logic.normalizeDuration(1200), 1200)
	assertEq(logic.normalizeDuration(0), 0)
	assertEq(logic.normalizeDuration(-100), 0)
	assertEq(logic.normalizeDuration(NaN), logic.DEFAULT_DURATION)
	assertEq(logic.normalizeDuration(2000, true), 0, 'reducedMotion 应关闭动画')
})

await test('缓动函数与插值：严格收敛 [0, 1]、单调递增、终点精确无误差', () => {
	const easings = ['easeOutExpo', 'easeOutCubic', 'easeOutQuad', 'linear']
	for (const easing of easings) {
		assertEq(logic.applyEasing(-0.5, easing), 0, easing + ' 负进度应为 0')
		assertEq(logic.applyEasing(0, easing), 0, easing + ' 起点应为 0')
		assertEq(logic.applyEasing(1, easing), 1, easing + ' 终点应为 1')
		assertEq(logic.applyEasing(1.5, easing), 1, easing + ' 超终点应为 1')

		let prev = 0
		for (let i = 1; i <= 20; i++) {
			const val = logic.applyEasing(i / 20, easing)
			assert(val >= prev, `${easing} 应单调非减`)
			prev = val
		}
	}

	assert(logic.applyEasing(0.5, 'easeOutExpo') > logic.applyEasing(0.5, 'linear'), 'easeOutExpo 前半程应快于线性')
	assertEq(logic.interpolateCountValue(0, 1000, 0, 1500, 'easeOutExpo'), 0)
	assertEq(logic.interpolateCountValue(0, 1000, 1500, 1500, 'easeOutExpo'), 1000)
	assertEq(logic.interpolateCountValue(0.1, 0.3, 1500, 1500, 'linear'), 0.3, '终点应精确返回原值')
	assertEq(logic.interpolateCountValue(100, -50, 750, 1500, 'linear'), 25, '支持跨零反向递减')
	assertEq(logic.interpolateCountValue(10, 99, 0, 0, 'linear'), 99, 'duration=0 直接到位')
})

await test('formatCountParts：千分位、小数、负数、-0 防护、前后缀与自定义 formatter', () => {
	assertDeepEq(logic.formatCountParts(128640.85, { decimals: 2, separator: ',', prefix: '¥' }), {
		value: 128640.85,
		formatted: '¥128,640.85',
		text: '128,640.85',
		sign: '',
		integer: '128,640',
		decimal: '85',
		decimalSymbol: '.'
	})

	assertDeepEq(logic.formatCountParts(-45.25, { decimals: 2, decimal: '.', separator: ',', suffix: '元' }), {
		value: -45.25,
		formatted: '-45.25元',
		text: '-45.25',
		sign: '-',
		integer: '45',
		decimal: '25',
		decimalSymbol: '.'
	})

	// 极小负数四舍五入归零后绝不应显示 "-0.00"
	const zeroGuard = logic.formatCountParts(-0.001, { decimals: 2 })
	assertEq(zeroGuard.text, '0.00')
	assertEq(zeroGuard.sign, '')
	assertEq(zeroGuard.value, 0)

	// 自定义小数点与分隔符
	const eu = logic.formatCountParts(1234567.89, { decimals: 2, separator: ' ', decimal: ',' })
	assertEq(eu.text, '1 234 567,89')
	assertEq(eu.decimalSymbol, ',')

	// 自定义 formatter
	const custom = logic.formatCountParts(128500, {
		prefix: '约 ',
		formatter: (v) => (v / 10000).toFixed(2) + '万'
	})
	assertEq(custom.text, '12.85万')
	assertEq(custom.formatted, '约 12.85万')
	assertEq(custom.integer, '12')
	assertEq(custom.decimal, '85万')
})

await test('tokenizeCountSegments：准确区分数字位与逗号/小数点/负号', () => {
	assertDeepEq(logic.tokenizeCountSegments('-1,204.5'), [
		{ kind: 'symbol', text: '-', digit: -1 },
		{ kind: 'digit', text: '1', digit: 1 },
		{ kind: 'symbol', text: ',', digit: -1 },
		{ kind: 'digit', text: '2', digit: 2 },
		{ kind: 'digit', text: '0', digit: 0 },
		{ kind: 'digit', text: '4', digit: 4 },
		{ kind: 'symbol', text: '.', digit: -1 },
		{ kind: 'digit', text: '5', digit: 5 }
	])
})

await test('buildRollPlan：右对齐高位补零、未变化高位静止、变化位递增圈数上限 2 圈', () => {
	// 12,340 -> 12,358：前三位 1/2/3 静止，十位 4->5 (1步)，个位 0->8 (1圈+8=18步)
	const partial = logic.buildRollPlan('12,340', '12,358', 12340, 12358)
	const partialDigits = partial.filter((s) => s.kind === 'digit')
	assertDeepEq(partialDigits.map((s) => s.totalSteps), [0, 0, 0, 1, 18])
	assert(partialDigits.every((s) => s.direction === 1))

	// 位数增长 12 -> 1,234：右对齐 from=[0,0,1,2] -> to=[1,2,3,4]
	const grown = logic.buildRollPlan('12', '1,234', 12, 1234)
	const grownDigits = grown.filter((s) => s.kind === 'digit')
	assertDeepEq(grownDigits.map((s) => s.fromDigit), [0, 0, 1, 2])
	assertDeepEq(grownDigits.map((s) => s.toDigit), [1, 2, 3, 4])
	assertDeepEq(grownDigits.map((s) => s.totalSteps), [1, 12, 22, 22], '最多额外叠加 2 圈')

	// 递减 500 -> 489：direction = -1
	const down = logic.buildRollPlan('500', '489', 500, 489)
	const downDigits = down.filter((s) => s.kind === 'digit')
	assert(downDigits.every((s) => s.direction === -1))
	assertDeepEq(downDigits.map((s) => s.totalSteps), [1, 12, 21])
})

await test('computeRollPosition & computeRollTranslateY：11 格轨道双向跨 0/9 连续无跳变且终点精确', () => {
	// 正向跨 9->0：from=8, to=2, totalSteps=4 (8 -> 9 -> 0 -> 1 -> 2)
	const upSlot = { kind: 'digit', text: '2', fromDigit: 8, toDigit: 2, totalSteps: 4, direction: 1 }
	assertEq(logic.computeRollPosition(upSlot, 0), 8)
	assertEq(logic.computeRollPosition(upSlot, 0.25), 9)
	assertEq(logic.computeRollPosition(upSlot, 0.375), 9.5, '9 到 0 过渡落于第 9~10 格')
	assertEq(logic.computeRollPosition(upSlot, 0.5), 0, '跨过 10 无缝归 0')
	assertEq(logic.computeRollPosition(upSlot, 1), 2)

	// 负向跨 0->9：from=1, to=8, totalSteps=3 (1 -> 0 -> 9 -> 8)
	const downSlot = { kind: 'digit', text: '8', fromDigit: 1, toDigit: 8, totalSteps: 3, direction: -1 }
	assertEq(logic.computeRollPosition(downSlot, 0), 1)
	assertEq(logic.computeRollPosition(downSlot, 1 / 3), 0)
	assert(Math.abs(logic.computeRollPosition(downSlot, 0.5) - 9.5) < 1e-9, '0 到 9 过渡落于第 10->9 格')
	assertEq(logic.computeRollPosition(downSlot, 1), 8)

	assertEq(logic.computeRollTranslateY(0, 28), 0)
	assertEq(logic.computeRollTranslateY(3.5, 28), -98)
	assertEq(logic.computeRollTranslateY(9, 28), -252)
})

await test('resolveCountMetrics：四档预设尺寸与自定义 px / rpx 像素换算', () => {
	const med = logic.resolveCountMetrics('medium', '', false, 375)
	assertEq(med.fontSizePx, 20)
	assertEq(med.lineHeightPx, 28)
	assertEq(med.hasCustomFontSize, false)
	assertEq(med.wheelHeightPx, 28)
	assert(med.wheelWidthPx >= 13 && med.wheelWidthPx <= 16)

	const customRpx = logic.resolveCountMetrics('medium', '60rpx', true, 375)
	assertEq(customRpx.hasCustomFontSize, true)
	assertEq(customRpx.fontSizePx, 30)
	assert(customRpx.lineHeightPx >= 34)
	assert(customRpx.blockHeightPx > customRpx.lineHeightPx)
})

await test('共享帧时钟合批：30 个实例共用 1 条帧循环，全部退订后立即停表零空转', () => {
	const fake = createFakeFrameClock(50000)
	const ticker = tickerMod.createCountToTicker(fake.clock)
	const received = []
	const tasks = []

	for (let i = 0; i < 30; i++) {
		const task = {
			onFrame: (now) => { received.push(now) }
		}
		tasks.push(task)
		ticker.subscribe(task)
	}

	assertEq(ticker.size(), 30)
	assertEq(fake.pendingCount(), 1, '30 个并发实例只应占用 1 个底层帧回调')

	fake.stepFrame(16)
	assertEq(received.length, 30, '单帧应同步批量回调全部 30 个实例')
	assert(received.every((t) => t === 50016), '同一帧内所有回调收到一致的时间戳 now')
	assertEq(fake.pendingCount(), 1)

	for (const t of tasks) {
		ticker.unsubscribe(t)
	}
	assertEq(ticker.size(), 0)
	assertEq(fake.pendingCount(), 0, '全部退订后应立即取消帧回调零空转')
})

await test('vp-count-to.uvue 源码守卫：共享帧时钟、蒸汽模式回收复用、滚轮轨道拍平与无独立 setInterval', () => {
	const uvue = readFileSync(
		join(root, 'uni_modules/vapor-ui/components/vp-count-to/vp-count-to.uvue'),
		'utf8'
	)
	assert(uvue.includes('sharedCountToTicker'), '应接入全局共享帧时钟 sharedCountToTicker')
	assert(!/\bsetInterval\s*\(/.test(uvue), '组件内不应创建独立 setInterval')
	assert(uvue.includes('onRecycle'), '应适配 App 蒸汽模式 list-view 回收钩子 onRecycle')
	assert(uvue.includes('onReuse'), '应适配 App 蒸汽模式 list-view 复用钩子 onReuse')
	assert(uvue.includes('onPageShow'), '切回前台时应即时校准进度')
	assert(uvue.includes('externalClasses'), '应声明 externalClasses 支持样式隔离 2.0 透传')
	assert(uvue.includes('flatten'), '滚轮轨道数字节点应启用 flatten 拍平优化')
})

await test('index.scss 蒸汽模式规范守卫：无关系选择器/伪类/不支持的 align-items: baseline，包含深色模式适配', () => {
	const scss = readFileSync(
		join(root, 'uni_modules/vapor-ui/components/vp-count-to/index.scss'),
		'utf8'
	)
	const nonWebScss = scss.replace(/\/\*\s*#ifdef\s+WEB\s*\*\/[\s\S]*?\/\*\s*#endif\s*\*\//g, '')
	const stripped = nonWebScss.replace(/\/\*[\s\S]*?\*\//g, '')
	assert(!/\.vp-count-to[^\n{]*\s>\s/.test(stripped), '不应存在子代选择器 >')
	assert(!/:(active|hover|before|after|first-child|nth-child)/.test(stripped), '不应存在蒸汽模式不支持的伪类/伪元素')
	assert(!/font-variant-numeric/.test(stripped), '非 WEB 端 uCSS 不支持 font-variant-numeric')
	assert(!/align-items\s*:\s*baseline/.test(stripped), 'App 端不支持 align-items: baseline')
	assert(stripped.includes('@media (prefers-color-scheme: dark)'), '应包含深色模式适配')
})

console.log(`\n共 ${passed + failed} 项测试，通过 ${passed} 项，失败 ${failed} 项\n`)
if (failed > 0) {
	for (const item of failures) {
		console.error(`  - ${item.name}: ${item.message}`)
	}
	process.exit(1)
}
