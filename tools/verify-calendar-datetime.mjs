#!/usr/bin/env node
/**
 * vp-calendar-datetime 纯函数核心逻辑回归测试
 *
 *   node tools/verify-calendar-datetime.mjs
 *
 * 覆盖：时/分/秒列显隐组合与默认格式推导、边界解析与倒置自动交换、
 * 单日时间范围交集与分/秒步长进位对齐、滚轮列生成与联动更新、
 * 自定义 valueFormat / timestamp / 紧凑数字 / 农历载荷及国际化词条联动。
 */

import { createRequire } from 'node:module'
import { mkdtempSync, existsSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-calendar-datetime] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-cal-dt-test-'))
const cleanupOutDir = () => {
	try {
		rmSync(outDir, { recursive: true, force: true })
	} catch {}
}
process.on('exit', cleanupOutDir)

const outFile = join(outDir, 'calendar-datetime-bundle.cjs')
const entryCode = `
export * as cdt from './uni_modules/vapor-ui/components/vp-calendar-datetime/calendar-datetime-logic.ts'
export * as localeCore from './uni_modules/vapor-ui/locale/core.ts'
export { en } from './uni_modules/vapor-ui/locale/lang/en.ts'
`

esbuild.buildSync({
	stdin: {
		contents: entryCode,
		resolveDir: root,
		loader: 'ts'
	},
	bundle: true,
	platform: 'node',
	format: 'cjs',
	target: 'node18',
	outfile: outFile
})

const { cdt, localeCore, en } = require(outFile)

let passed = 0
let failed = 0
const failures = []

function test(name, fn) {
	try {
		localeCore.resetLocale()
		fn()
		passed++
	} catch (err) {
		failed++
		failures.push({ name, message: err.message })
	}
}

function assertEq(actual, expected, msg = '') {
	const a = JSON.stringify(actual)
	const e = JSON.stringify(expected)
	if (a !== e) {
		throw new Error(`${msg ? msg + '：' : ''}期望 ${e}，实际 ${a}`)
	}
}

// ==================== 1. 时/分/秒列显隐与默认格式 ====================

test('时/分/秒显隐组合与默认输出格式推导', () => {
	const all = cdt.normalizeVisibility()
	assertEq(cdt.getActiveTimeColumns(all), ['hour', 'minute', 'second'])
	assertEq(cdt.getDefaultCalendarDatetimeFormat(all), 'YYYY-MM-DD HH:mm:ss')

	const hm = cdt.normalizeVisibility({ showSecond: false })
	assertEq(cdt.getActiveTimeColumns(hm), ['hour', 'minute'])
	assertEq(cdt.getDefaultCalendarDatetimeFormat(hm), 'YYYY-MM-DD HH:mm')

	const hOnly = cdt.normalizeVisibility({ showMinute: false, showSecond: false })
	assertEq(cdt.getActiveTimeColumns(hOnly), ['hour'])
	assertEq(cdt.getDefaultCalendarDatetimeFormat(hOnly), 'YYYY-MM-DD HH')

	const hs = cdt.normalizeVisibility({ showMinute: false })
	assertEq(cdt.getActiveTimeColumns(hs), ['hour', 'second'])
	assertEq(cdt.getDefaultCalendarDatetimeFormat(hs), 'YYYY-MM-DD HH:ss')

	const ms = cdt.normalizeVisibility({ showHour: false })
	assertEq(cdt.getActiveTimeColumns(ms), ['minute', 'second'])
	assertEq(cdt.getDefaultCalendarDatetimeFormat(ms), 'YYYY-MM-DD mm:ss')

	const noTimeFlag = cdt.normalizeVisibility({ showTime: false })
	assertEq(cdt.getActiveTimeColumns(noTimeFlag), [])
	assertEq(cdt.getDefaultCalendarDatetimeFormat(noTimeFlag), 'YYYY-MM-DD')

	const allColsOff = cdt.normalizeVisibility({ showHour: false, showMinute: false, showSecond: false })
	assertEq(cdt.getActiveTimeColumns(allColsOff), [])
	assertEq(cdt.getDefaultCalendarDatetimeFormat(allColsOff), 'YYYY-MM-DD')
})

// ==================== 2. 边界解析与倒置自动交换 ====================

test('minDate / maxDate 简写边界补齐（含年/月/日/时分）', () => {
	const yBounds = cdt.resolveCalendarDatetimeBounds('2024', '2024')
	assertEq(yBounds.calendarMinDate, '2024-01-01')
	assertEq(yBounds.calendarMaxDate, '2024-12-31')
	assertEq(yBounds.max.hour, 23)
	assertEq(yBounds.max.minute, 59)
	assertEq(yBounds.max.second, 59)

	const leapBounds = cdt.resolveCalendarDatetimeBounds('2024-02', '2024-02')
	assertEq(leapBounds.calendarMinDate, '2024-02-01')
	assertEq(leapBounds.calendarMaxDate, '2024-02-29')

	const hmBounds = cdt.resolveCalendarDatetimeBounds('2026-12-31 09:30', '2026-12-31 18:15')
	assertEq(hmBounds.min.second, 0)
	assertEq(hmBounds.max.second, 59)
})

test('倒置边界与倒置每日时间窗口自动纠正', () => {
	const bounds = cdt.resolveCalendarDatetimeBounds(
		'2026-12-31 18:00:00',
		'2026-12-01 08:30:00',
		20,
		8,
		45,
		15,
		50,
		10
	)
	assertEq(bounds.calendarMinDate, '2026-12-01')
	assertEq(bounds.calendarMaxDate, '2026-12-31')
	assertEq(bounds.dailyMinHour, 8)
	assertEq(bounds.dailyMaxHour, 20)
	assertEq(bounds.dailyMinMinute, 15)
	assertEq(bounds.dailyMaxMinute, 45)
	assertEq(bounds.dailyMinSecond, 10)
	assertEq(bounds.dailyMaxSecond, 50)
})

// ==================== 3. 单日边界裁剪与分/秒步长进位 ====================

test('边界日动态裁剪时/分/秒列，非边界日不受边界日时分限制', () => {
	const vis = cdt.normalizeVisibility()
	const bounds = cdt.resolveCalendarDatetimeBounds('2026-12-10 09:30:20', '2026-12-12 18:15:40')

	// 下界日：09:30:20 起
	const onMinDay = cdt.buildTimeWheelColumns(
		{ year: 2026, month: 12, day: 10, hour: 8, minute: 0, second: 0 },
		bounds,
		vis
	)
	assertEq(onMinDay.parts.hour, 9)
	assertEq(onMinDay.parts.minute, 30)
	assertEq(onMinDay.parts.second, 20)
	assertEq(onMinDay.columns[0][0].value, 9)
	assertEq(onMinDay.columns[0][onMinDay.columns[0].length - 1].value, 23)
	assertEq(onMinDay.columns[1][0].value, 30)
	assertEq(onMinDay.columns[2][0].value, 20)

	// 中间日：00:00:00 ~ 23:59:59 完整范围
	const onMidDay = cdt.buildTimeWheelColumns(
		{ year: 2026, month: 12, day: 11, hour: 8, minute: 5, second: 12 },
		bounds,
		vis
	)
	assertEq(onMidDay.columns[0].length, 24)
	assertEq(onMidDay.columns[1].length, 60)
	assertEq(onMidDay.columns[2].length, 60)
	assertEq(onMidDay.values, [8, 5, 12])

	// 上界日：截止 18:15:40
	const onMaxDay = cdt.buildTimeWheelColumns(
		{ year: 2026, month: 12, day: 12, hour: 22, minute: 59, second: 59 },
		bounds,
		vis
	)
	assertEq(onMaxDay.parts.hour, 18)
	assertEq(onMaxDay.parts.minute, 15)
	assertEq(onMaxDay.parts.second, 40)
	assertEq(onMaxDay.columns[0][onMaxDay.columns[0].length - 1].value, 18)
	assertEq(onMaxDay.columns[1][onMaxDay.columns[1].length - 1].value, 15)
	assertEq(onMaxDay.columns[2][onMaxDay.columns[2].length - 1].value, 40)
})

test('每日时间窗口与边界日取交集', () => {
	const vis = cdt.normalizeVisibility({ showSecond: false })
	const bounds = cdt.resolveCalendarDatetimeBounds('2026-12-10 10:30', '2026-12-15 16:00', 9, 18, 0, 0)

	// 下界日：max(09:00, 10:30) = 10:30，min(18:00, 23:59) = 18:00
	const minDay = cdt.resolveDayTimeBounds({ year: 2026, month: 12, day: 10 }, bounds, vis)
	assertEq(minDay.minHour, 10)
	assertEq(minDay.minMinute, 30)
	assertEq(minDay.maxHour, 18)
	assertEq(minDay.maxMinute, 0)

	// 中间日：走每日窗口 09:00 ~ 18:00
	const midDay = cdt.resolveDayTimeBounds({ year: 2026, month: 12, day: 12 }, bounds, vis)
	assertEq(midDay.minHour, 9)
	assertEq(midDay.maxHour, 18)

	// 上界日：max(09:00, 00:00) = 09:00，min(18:00, 16:00) = 16:00
	const maxDay = cdt.resolveDayTimeBounds({ year: 2026, month: 12, day: 15 }, bounds, vis)
	assertEq(maxDay.minHour, 9)
	assertEq(maxDay.maxHour, 16)
})

test('minuteStep 与 secondStep 步长对齐与下界自动进位', () => {
	const vis = cdt.normalizeVisibility()
	const bounds = cdt.resolveCalendarDatetimeBounds('2026-12-31 14:46:50', '2026-12-31 18:00:00')
	const built = cdt.buildTimeWheelColumns(
		{ year: 2026, month: 12, day: 31, hour: 14, minute: 0, second: 0 },
		bounds,
		vis,
		15,
		15
	)
	// 14:46:50 在 secondStep=15 下进位到 14:47:00，再在 minuteStep=15 下进位到 15:00:00
	assertEq(built.parts.hour, 15)
	assertEq(built.parts.minute, 0)
	assertEq(built.parts.second, 0)
	assertEq(built.columns[0][0].value, 15)
	assertEq(built.columns[1].map((o) => o.value), [0, 15, 30, 45])
	assertEq(built.columns[2].map((o) => o.value), [0, 15, 30, 45])
})

test('隐藏的时间列在钳制与输出载荷中统一归 0', () => {
	const hmVis = cdt.normalizeVisibility({ showSecond: false })
	const bounds = cdt.resolveCalendarDatetimeBounds()
	const parsed = cdt.parseCalendarDatetimeModelValue('2026-12-31 15:58:42', bounds, hmVis)
	assertEq(parsed.second, 0, '隐藏秒列时 second 应归 0')

	const payload = cdt.formatCalendarDatetimePayload(parsed, hmVis)
	assertEq(payload.value, '2026-12-31 15:58')
	assertEq(payload.dateKey, '2026-12-31')
	assertEq(payload.timeText, '15:58')
	assertEq(payload.date.getSeconds(), 0)

	const dateOnlyVis = cdt.normalizeVisibility({ showTime: false })
	const datePayload = cdt.formatCalendarDatetimePayload(
		{ year: 2026, month: 12, day: 31, hour: 15, minute: 58, second: 42 },
		dateOnlyVis
	)
	assertEq(datePayload.value, '2026-12-31')
	assertEq(datePayload.timeText, '')
	assertEq(datePayload.parts.hour, 0)
	assertEq(datePayload.parts.minute, 0)
	assertEq(datePayload.parts.second, 0)
})

// ==================== 4. 滚轮联动更新与各类格式解析 ====================

test('updateTimePartsFromValues 滚轮切到边界小时自动收敛下级分/秒', () => {
	const vis = cdt.normalizeVisibility()
	const bounds = cdt.resolveCalendarDatetimeBounds('2026-12-31 09:30:20', '2026-12-31 18:15:40')
	const prev = { year: 2026, month: 12, day: 31, hour: 12, minute: 10, second: 5 }
	// 滚轮切回 9 时，分钟 10 应自动收敛至 30，秒 5 应自动收敛至 20
	const next = cdt.updateTimePartsFromValues(prev, [9, 10, 5], bounds, vis)
	assertEq(next.hour, 9)
	assertEq(next.minute, 30)
	assertEq(next.second, 20)
})

test('支持 YYYY-MM-DD HH（仅小时）、自定义中文格式、紧凑格式、timestamp 与农历载荷', () => {
	const bounds = cdt.resolveCalendarDatetimeBounds()

	const hourVis = cdt.normalizeVisibility({ showMinute: false, showSecond: false })
	const hourParsed = cdt.parseCalendarDatetimeModelValue('2026-12-31 14', bounds, hourVis)
	assertEq(hourParsed, { year: 2026, month: 12, day: 31, hour: 14, minute: 0, second: 0 })
	assertEq(cdt.formatCalendarDatetimePayload(hourParsed, hourVis).value, '2026-12-31 14')

	const fullVis = cdt.normalizeVisibility()
	const cnParsed = cdt.parseCalendarDatetimeModelValue(
		'2026年12月31日 15时58分09秒',
		bounds,
		fullVis,
		1,
		1,
		new Date(2026, 0, 1),
		'YYYY年MM月DD日 HH时mm分ss秒'
	)
	assertEq(cnParsed, { year: 2026, month: 12, day: 31, hour: 15, minute: 58, second: 9 })

	const compactParsed = cdt.parseCalendarDatetimeModelValue(
		'20261231155809',
		bounds,
		fullVis,
		1,
		1,
		new Date(2026, 0, 1),
		'YYYYMMDDHHmmss'
	)
	assertEq(compactParsed, { year: 2026, month: 12, day: 31, hour: 15, minute: 58, second: 9 })

	const tsPayload = cdt.formatCalendarDatetimePayload(cnParsed, fullVis, 'timestamp', true)
	assertEq(typeof tsPayload.value, 'number')
	assertEq(tsPayload.value, tsPayload.timestamp)
	assertEq(tsPayload.lunar != null, true, '开启 includeLunar 应返回农历对象')
	assertEq(
		cdt.formatCalendarDatetimePreview(cnParsed, fullVis, 'timestamp'),
		'2026-12-31 15:58:09',
		'timestamp 模式下预览栏仍应显示可读日期时间'
	)
})

test('resolveFallbackParts 支持 defaultDate 与 defaultTime 解析', () => {
	const vis = cdt.normalizeVisibility()
	const bounds = cdt.resolveCalendarDatetimeBounds()
	const fallback = cdt.resolveFallbackParts(
		'2026-12-20',
		'23:59:59',
		bounds,
		vis,
		1,
		1,
		new Date(2026, 5, 1, 10, 0, 0)
	)
	assertEq(fallback, { year: 2026, month: 12, day: 20, hour: 23, minute: 59, second: 59 })
})

test('时间列默认文案跟随语言包中英切换', () => {
	assertEq(cdt.defaultTimeColumnFormatter('hour', 9), '09时')
	assertEq(cdt.defaultTimeColumnFormatter('minute', 5), '05分')
	assertEq(cdt.defaultTimeColumnFormatter('second', 8), '08秒')

	localeCore.setLocale('en', en)
	assertEq(cdt.defaultTimeColumnFormatter('hour', 9), '09h')
	assertEq(cdt.defaultTimeColumnFormatter('minute', 5), '05m')
	assertEq(cdt.defaultTimeColumnFormatter('second', 8), '08s')
})

cleanupOutDir()

if (failed > 0) {
	console.error(`❌ verify-calendar-datetime 失败：${passed} 通过，${failed} 失败`)
	for (const f of failures) {
		console.error(`  - ${f.name}: ${f.message}`)
	}
	process.exit(1)
}

console.log(`✅ verify-calendar-datetime 全部通过（${passed}/${passed}）`)
