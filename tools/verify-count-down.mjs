#!/usr/bin/env node
/**
 * vp-count-down 倒计时纯逻辑与样式规范回归测试
 *
 *   node tools/verify-count-down.mjs
 *
 * 覆盖：
 *   - normalizeTime / parseTimeData
 *   - tokenizeFormat / formatSegments / formatTime（含缺失较大单位自动折算）
 *   - computeDisplayRemain / computeNextDelay（秒级向上取整与防跳秒、毫秒级刷新步长）
 *   - index.scss 蒸汽模式选择器与深色模式规范守卫
 */

import { createRequire } from 'node:module'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-count-down] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-count-down-test-'))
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

const mod = loadModule('uni_modules/vapor-ui/components/vp-count-down/count-down-logic.ts')
const tickerMod = loadModule('uni_modules/vapor-ui/components/vp-count-down/count-down-ticker.ts')

/** 确定性假时钟，用于验证共享时钟合批、精准 finish、零空转与队列隔离 */
function createFakeClock(initialNow = 1000000) {
	let now = initialNow
	let nextId = 1
	const timers = new Map()
	let scheduledCount = 0

	const clock = {
		now: () => now,
		setTimeout: (fn, delay) => {
			const id = nextId++
			scheduledCount++
			timers.set(id, { fn, fireAt: now + delay, delay })
			return id
		},
		clearTimeout: (id) => {
			timers.delete(id)
		}
	}

	function advanceToNext() {
		if (timers.size === 0) return false
		let bestId = null
		let best = null
		for (const [id, item] of timers.entries()) {
			if (best == null || item.fireAt < best.fireAt) {
				best = item
				bestId = id
			}
		}
		timers.delete(bestId)
		now = best.fireAt
		best.fn()
		return true
	}

	return {
		clock,
		getNow: () => now,
		setNow: (v) => { now = v },
		activeCount: () => timers.size,
		getScheduledCount: () => scheduledCount,
		getNextFireAt: () => {
			let min = Infinity
			for (const item of timers.values()) {
				if (item.fireAt < min) min = item.fireAt
			}
			return min
		},
		advanceToNext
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

console.log('\nvp-count-down 倒计时回归测试\n')

await test('normalizeTime：正数向下取整，0/负数/非有限数/非数字统一归零', () => {
	assertEq(mod.normalizeTime(1234.9), 1234)
	assertEq(mod.normalizeTime(0), 0)
	assertEq(mod.normalizeTime(-500), 0)
	assertEq(mod.normalizeTime(NaN), 0)
	assertEq(mod.normalizeTime(Infinity), 0)
	assertEq(mod.normalizeTime(null), 0)
	assertEq(mod.normalizeTime(undefined), 0)
	assertEq(mod.normalizeTime('1000'), 0)
})

await test('parseTimeData：拆分天 / 时 / 分 / 秒 / 毫秒', () => {
	const ms = (2 * 86400 + 3 * 3600 + 4 * 60 + 5) * 1000 + 678
	assertDeepEq(mod.parseTimeData(ms), {
		total: ms,
		days: 2,
		hours: 3,
		minutes: 4,
		seconds: 5,
		milliseconds: 678
	})
	assertDeepEq(mod.parseTimeData(-10), {
		total: 0,
		days: 0,
		hours: 0,
		minutes: 0,
		seconds: 0,
		milliseconds: 0
	})
})

await test('tokenizeFormat：SSS 优先于 SS / S，分隔符保持原样合并', () => {
	assertDeepEq(mod.tokenizeFormat('DD 天 HH:mm:ss.SSS'), [
		{ kind: 'unit', text: 'DD' },
		{ kind: 'sep', text: ' 天 ' },
		{ kind: 'unit', text: 'HH' },
		{ kind: 'sep', text: ':' },
		{ kind: 'unit', text: 'mm' },
		{ kind: 'sep', text: ':' },
		{ kind: 'unit', text: 'ss' },
		{ kind: 'sep', text: '.' },
		{ kind: 'unit', text: 'SSS' }
	])
	assertDeepEq(mod.tokenizeFormat('ss:SS:S'), [
		{ kind: 'unit', text: 'ss' },
		{ kind: 'sep', text: ':' },
		{ kind: 'unit', text: 'SS' },
		{ kind: 'sep', text: ':' },
		{ kind: 'unit', text: 'S' }
	])
})

await test('formatTime：支持各类格式模板，缺失较大单位自动折算进下一级', () => {
	const data = mod.parseTimeData(30 * 3600 * 1000 + 5 * 60 * 1000 + 7 * 1000 + 456)
	assertEq(mod.formatTime('DD 天 HH 时 mm 分 ss 秒', data), '01 天 06 时 05 分 07 秒')
	assertEq(mod.formatTime('HH:mm:ss', data), '30:05:07')
	assertEq(mod.formatTime('mm:ss', data), '1805:07')
	assertEq(mod.formatTime('ss:SSS', data), '108307:456')
	assertEq(mod.formatTime('HH:mm:ss:SS', data), '30:05:07:45')
	assertEq(mod.formatTime('mm:ss.S', data), '1805:07.4')
	assertEq(mod.formatTime('HH:mm:ss', mod.parseTimeData(0)), '00:00:00')
})

await test('formatSegments：block 形态逐段区分数字与分隔符', () => {
	const data = mod.parseTimeData(30 * 3600 * 1000 + 5 * 60 * 1000 + 7 * 1000)
	assertDeepEq(mod.formatSegments('DD 天 HH:mm:ss', data), [
		{ kind: 'unit', text: '01' },
		{ kind: 'sep', text: ' 天 ' },
		{ kind: 'unit', text: '06' },
		{ kind: 'sep', text: ':' },
		{ kind: 'unit', text: '05' },
		{ kind: 'sep', text: ':' },
		{ kind: 'unit', text: '07' }
	])
})

await test('computeDisplayRemain：秒级向上取整避免跳秒与 00 停顿，毫秒级保持精确', () => {
	assertEq(mod.computeDisplayRemain(3000, false), 3000)
	assertEq(mod.computeDisplayRemain(2999, false), 3000)
	assertEq(mod.computeDisplayRemain(2001, false), 3000)
	assertEq(mod.computeDisplayRemain(2000, false), 2000)
	assertEq(mod.computeDisplayRemain(1995, false), 2000)
	assertEq(mod.computeDisplayRemain(1, false), 1000)
	assertEq(mod.computeDisplayRemain(0, false), 0)
	assertEq(mod.computeDisplayRemain(-100, false), 0)

	assertEq(mod.computeDisplayRemain(2987, true), 2987)
	assertEq(mod.computeDisplayRemain(15, true), 15)
	assertEq(mod.computeDisplayRemain(0, true), 0)
})

await test('computeNextDelay：秒级对齐整秒边界（含早/晚纠偏），毫秒级上限 30ms 不超调', () => {
	assertEq(mod.computeNextDelay(3000, false), 1000)
	assertEq(mod.computeNextDelay(2002, false), 2)
	assertEq(mod.computeNextDelay(1995, false), 995)
	assertEq(mod.computeNextDelay(1000, false), 1000)
	assertEq(mod.computeNextDelay(1, false), 1)
	assertEq(mod.computeNextDelay(0, false), 0)

	assertEq(mod.computeNextDelay(3000, true), 30)
	assertEq(mod.computeNextDelay(12, true), 12)
	assertEq(mod.computeNextDelay(0, true), 0)
})

await test('模拟 3 秒倒计时在定时器随机偏早/偏晚下仍严格依次展示 03 -> 02 -> 01 -> 00', () => {
	const observed = []
	let lastDisplay = mod.computeDisplayRemain(3000, false)
	observed.push(mod.formatTime('ss', mod.parseTimeData(lastDisplay)))
	// 模拟时间推进：偏早 2ms、偏晚 15ms、偏晚 8ms、结束
	const sampleRemains = [2002, 2000, 1985, 992, 0]
	for (const r of sampleRemains) {
		const d = mod.computeDisplayRemain(r, false)
		if (d !== lastDisplay) {
			lastDisplay = d
			observed.push(mod.formatTime('ss', mod.parseTimeData(d)))
		}
	}
	assertDeepEq(observed, ['03', '02', '01', '00'])
})

await test('computeAnchorDelay：整秒对齐、偏晚纠偏、偏早纠偏与跨秒回绕', () => {
	assertEq(tickerMod.computeAnchorDelay(1000420, 420), 1000)
	assertEq(tickerMod.computeAnchorDelay(1001425, 420), 995)
	assertEq(tickerMod.computeAnchorDelay(1001418, 420), 2)
	assertEq(tickerMod.computeAnchorDelay(1000900, 100), 200)
	assertEq(tickerMod.computeAnchorDelay(1000000, 0), 1000)
})

await test('共享时钟秒级合批：50 个实例共用 1 个定时器，单次 tick 同步批量唤醒并传同一时间戳', () => {
	const fake = createFakeClock(1000000)
	const ticker = tickerMod.createCountDownTicker(fake.clock)
	const tickTimes = []
	const tasks = []

	for (let i = 0; i < 50; i++) {
		const endAt = 1000000 + 10000 + i * 17
		const task = {
			getEndAt: () => endAt,
			onTick: (now) => { tickTimes.push(now) }
		}
		tasks.push(task)
		ticker.subscribe(task, false)
	}

	assertEq(ticker.getCounts().second, 50)
	assertEq(fake.activeCount(), 1, '50 个秒级实例应只存在 1 个底层定时器')
	assertEq(fake.getNextFireAt(), 1001000)

	fake.advanceToNext()
	assertEq(tickTimes.length, 50, '单次 tick 应同步通知全部 50 个订阅者')
	assert(tickTimes.every((t) => t === 1001000), '同一批所有回调应收到完全一致的 now')
	assertEq(fake.activeCount(), 1)

	for (const task of tasks) {
		ticker.unsubscribe(task)
	}
	assertEq(ticker.getCounts().second, 0)
	assertEq(fake.activeCount(), 0, '全部退订后应清除定时器零空转')
})

await test('共享时钟提前到期对齐：有条目在下次整秒前结束时准点唤醒 finish，其余条目保持共享锚点', () => {
	const fake = createFakeClock(1000420)
	const ticker = tickerMod.createCountDownTicker(fake.clock)
	const finished = []

	// 条目 A（首订阅，锚点 420）：3000ms -> 1003420
	const taskA = {
		endAt: 1003420,
		getEndAt() { return this.endAt },
		onTick(now) {
			if (now >= this.endAt) {
				finished.push(['A', now])
				ticker.unsubscribe(this)
			}
		}
	}
	// 条目 B：2280ms -> 1002700（在 1002420 ~ 1003420 之间到期）
	const taskB = {
		endAt: 1002700,
		getEndAt() { return this.endAt },
		onTick(now) {
			if (now >= this.endAt) {
				finished.push(['B', now])
				ticker.unsubscribe(this)
			}
		}
	}

	ticker.subscribe(taskA, false)
	ticker.subscribe(taskB, false)

	assertEq(fake.getNextFireAt(), 1001420)
	fake.advanceToNext() // 1001420
	assertEq(fake.getNextFireAt(), 1002420)
	fake.advanceToNext() // 1002420
	assertEq(fake.getNextFireAt(), 1002700, '条目 B 进入最后 1 秒，应精确提前到 1002700')
	fake.advanceToNext() // 1002700 -> B 准点结束
	assertDeepEq(finished, [['B', 1002700]])
	assertEq(fake.getNextFireAt(), 1003420, 'B 结束后 A 仍对齐原锚点 1003420')
	fake.advanceToNext() // 1003420 -> A 准点结束
	assertDeepEq(finished, [['B', 1002700], ['A', 1003420]])
	assertEq(fake.activeCount(), 0)
})

await test('共享时钟秒级与毫秒级队列隔离，且切换模式不重复订阅', () => {
	const fake = createFakeClock(1000000)
	const ticker = tickerMod.createCountDownTicker(fake.clock)
	let secTicks = 0
	let msTicks = 0

	const secTask = {
		getEndAt: () => 1010000,
		onTick: () => { secTicks++ }
	}
	const msTask = {
		getEndAt: () => 1010000,
		onTick: () => { msTicks++ }
	}

	ticker.subscribe(secTask, false)
	ticker.subscribe(msTask, true)
	assertEq(ticker.getCounts().second, 1)
	assertEq(ticker.getCounts().milli, 1)
	assertEq(fake.activeCount(), 2)

	// 推进 3 次毫秒滴答（30ms / 60ms / 90ms），秒级任务不应被唤醒
	fake.advanceToNext()
	fake.advanceToNext()
	fake.advanceToNext()
	assertEq(msTicks, 3)
	assertEq(secTicks, 0, '毫秒级高频刷新不应唤醒秒级订阅者')

	// 将 msTask 切回秒级模式：毫秒队列应清空停表，秒级队列合并为 2 个共用 1 个定时器
	ticker.subscribe(msTask, false)
	assertEq(ticker.getCounts().milli, 0)
	assertEq(ticker.getCounts().second, 2)
	assertEq(fake.activeCount(), 1)

	ticker.unsubscribe(secTask)
	ticker.unsubscribe(msTask)
	assertEq(fake.activeCount(), 0)
})

await test('vp-count-down.uvue 源码守卫：使用共享时钟、支持 list-view 回收复用且无独立 setTimeout', () => {
	const uvue = readFileSync(
		join(root, 'uni_modules/vapor-ui/components/vp-count-down/vp-count-down.uvue'),
		'utf8'
	)
	assert(uvue.includes('sharedCountDownTicker'), '应接入全局共享时钟 sharedCountDownTicker')
	assert(!/\bsetTimeout\s*\(/.test(uvue), '组件内不应再为每个实例单独创建 setTimeout')
	assert(uvue.includes('onRecycle'), '应适配 App 蒸汽模式 list-view 回收钩子 onRecycle')
	assert(uvue.includes('onReuse'), '应适配 App 蒸汽模式 list-view 复用钩子 onReuse')
	assert(uvue.includes('onPageShow'), '切回前台时应即时按当前时间校准')
})

await test('index.scss 蒸汽模式规范守卫：无关系选择器/伪类、包含深色模式适配', () => {
	const scss = readFileSync(
		join(root, 'uni_modules/vapor-ui/components/vp-count-down/index.scss'),
		'utf8'
	)
	const nonWebScss = scss.replace(/\/\*\s*#ifdef\s+WEB\s*\*\/[\s\S]*?\/\*\s*#endif\s*\*\//g, '')
	const stripped = nonWebScss.replace(/\/\*[\s\S]*?\*\//g, '')
	assert(!/\.vp-count-down[^\n{]*\s>\s/.test(stripped), '不应存在子代选择器 >')
	assert(!/:(active|hover|before|after|first-child|nth-child)/.test(stripped), '不应存在蒸汽模式不支持的伪类/伪元素')
	assert(!/font-variant-numeric/.test(stripped), '非 WEB 端 uCSS 不支持 font-variant-numeric')
	assert(stripped.includes('@media (prefers-color-scheme: dark)'), '应包含深色模式适配')
})

console.log(`\n共 ${passed + failed} 项测试，通过 ${passed} 项，失败 ${failed} 项\n`)
if (failed > 0) {
	for (const item of failures) {
		console.error(`  - ${item.name}: ${item.message}`)
	}
	process.exit(1)
}
