#!/usr/bin/env node
/**
 * vp-calendar 纯函数核心逻辑回归测试
 *
 *   node tools/verify-calendar.mjs
 *
 * 借助 docs/node_modules 中的 esbuild 把 calendar-logic.ts 与 locale 模块打入同一 bundle，
 * 验证日期解析、42 格矩阵、边界钳制、快捷选择、年月速选网格与国际化联动。
 */

import { createRequire } from 'node:module'
import { mkdtempSync, existsSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-calendar] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-calendar-test-'))
const cleanupOutDir = () => {
	try {
		rmSync(outDir, { recursive: true, force: true })
	} catch {}
}
process.on('exit', cleanupOutDir)

const entryCode = `
export * as cal from './uni_modules/vapor-ui/components/vp-calendar/calendar-logic.ts'
export * as localeCore from './uni_modules/vapor-ui/locale/core.ts'
export { en } from './uni_modules/vapor-ui/locale/lang/en.ts'
`
const outFile = join(outDir, 'calendar_bundle.cjs')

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
	nodePaths: [join(root, 'docs/node_modules')],
	logLevel: 'warning',
	outfile: outFile
})

const { cal, localeCore, en } = require(outFile)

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
		failures.push({ name, message: err && err.message ? err.message : String(err) })
	}
}

function assert(cond, msg = 'assertion failed') {
	if (!cond) throw new Error(msg)
}

function assertEq(actual, expected, msg = '') {
	const a = JSON.stringify(actual)
	const e = JSON.stringify(expected)
	if (a !== e) {
		throw new Error(`${msg ? msg + '：' : ''}期望 ${e}，实际 ${a}`)
	}
}

// ==================== 日期解析与闰年 ====================

test('日期解析：支持 YYYY-MM-DD / YYYY/MM/DD / Date / 时间戳 / 自定义格式并拒绝非法日期', () => {
	assertEq(cal.parseCalendarDate('2026-12-18'), { year: 2026, month: 12, day: 18 })
	assertEq(cal.parseCalendarDate('2026/2/5'), { year: 2026, month: 2, day: 5 })
	assertEq(cal.parseCalendarDate('2026-02-29'), null, '平年 2 月 29 日应返回 null')
	assertEq(cal.parseCalendarDate('2024-02-29'), { year: 2024, month: 2, day: 29 }, '闰年 2 月 29 日合法')
	assertEq(cal.parseCalendarDate('2026年06月08日', 'YYYY年MM月DD日'), { year: 2026, month: 6, day: 8 })
	assertEq(cal.parseCalendarDate('20260608', 'YYYYMMDD'), { year: 2026, month: 6, day: 8 })

	const ts = cal.createLocalDate(2026, 7, 1).getTime()
	assertEq(cal.parseCalendarDate(ts), { year: 2026, month: 7, day: 1 })
	assertEq(cal.parseCalendarDate(''), null)
})

test('月份偏移：跨年加减与整年偏移准确', () => {
	assertEq(cal.shiftMonth(2026, 1, -1), { year: 2025, month: 12 })
	assertEq(cal.shiftMonth(2026, 12, 1), { year: 2027, month: 1 })
	assertEq(cal.shiftMonth(2026, 5, -12), { year: 2025, month: 5 })
	assertEq(cal.shiftMonth(2026, 5, 14), { year: 2027, month: 7 })
})

test('上下界解析与倒置自动交换、月份钳制', () => {
	const swapped = cal.resolveCalendarBounds('2026-12-31', '2026-01-01')
	assertEq(swapped.min, { year: 2026, month: 1, day: 1 })
	assertEq(swapped.max, { year: 2026, month: 12, day: 31 })

	const ymBounds = cal.resolveCalendarBounds('2026-03', '2026-05')
	assertEq(ymBounds.min, { year: 2026, month: 3, day: 1 })
	assertEq(ymBounds.max, { year: 2026, month: 5, day: 31 })
	assertEq(cal.isMonthOutOfBounds(2026, 2, ymBounds), true)
	assertEq(cal.isMonthOutOfBounds(2026, 3, ymBounds), false)
	assertEq(cal.isMonthOutOfBounds(2026, 6, ymBounds), true)
	assertEq(cal.clampMonthToBounds(2025, 11, ymBounds), { year: 2026, month: 3 })
	assertEq(cal.clampMonthToBounds(2027, 2, ymBounds), { year: 2026, month: 5 })
})

// ==================== 动态周数月历矩阵（4 / 5 / 6 行） ====================

test('动态周数矩阵：按实际周数生成 4 / 5 / 6 行，不额外补整行下月日期', () => {
	// 2026年12月1日为周二：周一起需 1 + 31 = 32 格 → 5 行（35 格），末尾到 2027-01-03
	const monGrid = cal.buildMonthGrid(2026, 12, {
		selectedKey: '2026-12-18',
		todayKey: '2026-12-18',
		firstDayOfWeek: 1
	})
	assertEq(monGrid.length, 5)
	assertEq(monGrid[0].length, 7)
	assertEq(monGrid[0][0].dateKey, '2026-11-30')
	assertEq(monGrid[0][0].inCurrentMonth, false)
	assertEq(monGrid[0][1].dateKey, '2026-12-01')
	assertEq(monGrid[0][1].inCurrentMonth, true)
	assertEq(monGrid[4][6].dateKey, '2027-01-03')

	const flatMon = monGrid.flat()
	const selected = flatMon.find((d) => d.dateKey === '2026-12-18')
	assert(selected != null && selected.selected === true && selected.isToday === true, '选中且为今天')
	assertEq(selected.bottomText, '今')

	// 周日起：周日 11-29、周一 11-30、周二 12-01，共 2 + 31 = 33 格 → 5 行
	const sunGrid = cal.buildMonthGrid(2026, 12, {
		selectedKey: '',
		todayKey: '2026-12-18',
		firstDayOfWeek: 0
	})
	assertEq(sunGrid.length, 5)
	assertEq(sunGrid[0][0].dateKey, '2026-11-29')
	assertEq(sunGrid[0][1].dateKey, '2026-11-30')
	assertEq(sunGrid[0][2].dateKey, '2026-12-01')

	// 2026年11月1日为周日：周一起需 6 + 30 = 36 格 → 6 行（42 格）
	const sixRowGrid = cal.buildMonthGrid(2026, 11, {
		selectedKey: '',
		todayKey: '2026-12-18',
		firstDayOfWeek: 1
	})
	assertEq(sixRowGrid.length, 6)
	assertEq(sixRowGrid[0][6].dateKey, '2026-11-01')
	assertEq(sixRowGrid[5][0].dateKey, '2026-11-30')

	// 2027年2月1日为周一且平年 28 天：周一起需 0 + 28 = 28 格 → 4 行（28 格）
	const fourRowGrid = cal.buildMonthGrid(2027, 2, {
		selectedKey: '',
		todayKey: '2026-12-18',
		firstDayOfWeek: 1
	})
	assertEq(fourRowGrid.length, 4)
	assertEq(fourRowGrid[0][0].dateKey, '2027-02-01')
	assertEq(fourRowGrid[3][6].dateKey, '2027-02-28')
})

test('单元格禁用、markers 与 formatter 优先级', () => {
	const bounds = cal.resolveCalendarBounds('2026-12-05', '2026-12-25')
	const grid = cal.buildMonthGrid(2026, 12, {
		selectedKey: '',
		todayKey: '2026-12-18',
		bounds,
		disabledDate: (date) => date.getDay() === 0 || date.getDay() === 6,
		markers: {
			'2026-12-10': { topText: '休', bottomText: '会议', dot: true },
			'2026-12-11': { disabled: true }
		},
		formatter: (day) => {
			if (day.dateKey === '2026-12-10') {
				return { bottomText: '已覆盖' }
			}
			return null
		}
	}).flat()

	const d4 = grid.find((d) => d.dateKey === '2026-12-04')
	const d6 = grid.find((d) => d.dateKey === '2026-12-06') // 周日
	const d10 = grid.find((d) => d.dateKey === '2026-12-10')
	const d11 = grid.find((d) => d.dateKey === '2026-12-11')
	const d26 = grid.find((d) => d.dateKey === '2026-12-26')

	assertEq(d4.disabled, true, '早于 minDate 禁用')
	assertEq(d6.disabled, true, '命中 disabledDate 周末禁用')
	assertEq(d11.disabled, true, '命中 marker.disabled 禁用')
	assertEq(d26.disabled, true, '晚于 maxDate 禁用')
	assertEq(d10.disabled, false)
	assertEq(d10.topText, '休')
	assertEq(d10.bottomText, '已覆盖', 'formatter 覆盖 marker.bottomText')
	assertEq(d10.dot, true)
})

// ==================== 快捷选择 ====================

test('内置快捷选择：默认 5 项日期计算、激活态与越界自动禁用', () => {
	const now = cal.createLocalDate(2026, 12, 18)
	const bounds = cal.resolveCalendarBounds('2026-12-18', '2026-12-31')
	const list = cal.resolveCalendarShortcuts({
		now,
		selectedKey: '2026-12-19',
		bounds
	})

	assertEq(list.length, 5)
	assertEq(list.map((s) => s.label), ['今天', '昨天', '明天', '一周前', '一周后'])
	assertEq(list.map((s) => s.dateKey), ['2026-12-18', '2026-12-17', '2026-12-19', '2026-12-11', '2026-12-25'])
	assertEq(list[0].disabled, false)
	assertEq(list[1].disabled, true, '昨天早于 minDate 应自动禁用')
	assertEq(list[2].active, true, '明天命中 selectedKey 应高亮激活')
	assertEq(list[3].disabled, true, '一周前早于 minDate 应自动禁用')
	assertEq(list[4].disabled, false)
})

test('自定义快捷选择：支持函数取值、显式禁用与非法日期容错', () => {
	const list = cal.resolveCalendarShortcuts({
		selectedKey: '2026-12-01',
		shortcuts: [
			{ label: '本月初', value: () => '2026-12-01' },
			{ label: '手动禁用', value: '2026-12-15', disabled: true },
			{ label: '异常函数', value: () => { throw new Error('boom') } }
		]
	})

	assertEq(list[0], { label: '本月初', dateKey: '2026-12-01', disabled: false, active: true })
	assertEq(list[1], { label: '手动禁用', dateKey: '2026-12-15', disabled: true, active: false })
	assertEq(list[2], { label: '异常函数', dateKey: '', disabled: true, active: false })
})

// ==================== 输出格式化与年月速选 ====================

test('输出格式化：默认 YYYY-MM-DD / 自定义模板 / timestamp', () => {
	const p1 = cal.formatCalendarPayload('2026-12-18')
	assertEq(p1.value, '2026-12-18')
	assertEq(p1.dateKey, '2026-12-18')
	assertEq(p1.parts, { year: 2026, month: 12, day: 18 })

	const p2 = cal.formatCalendarPayload('2026-12-18', 'YYYY/MM/DD')
	assertEq(p2.value, '2026/12/18')

	const p3 = cal.formatCalendarPayload('2026-12-18', 'timestamp')
	assertEq(typeof p3.value, 'number')
	assertEq(p3.value, p3.timestamp)
})

test('月份与年份速选网格：4x3 布局、当前高亮与边界禁用', () => {
	const bounds = cal.resolveCalendarBounds('2025-06-01', '2027-03-15')
	const months = cal.buildMonthPickerGrid(2025, 2025, 8, { year: 2025, month: 10, day: 1 }, bounds)
	assertEq(months.length, 4)
	assertEq(months[0].length, 3)
	assertEq(months[1][1].disabled, true, '2025年5月应禁用')
	assertEq(months[1][2].disabled, false, '2025年6月可用')
	assertEq(months[2][1].isCurrent, true, '2025年8月为当前浏览月')
	assertEq(months[3][0].isSelected, true, '2025年10月为选中月')

	const start = cal.getYearPageStart(2026)
	const years = cal.buildYearPickerGrid(start, 2026, { year: 2027, month: 1, day: 1 }, bounds)
	assertEq(years.length, 4)
	assertEq(years[0].length, 3)
	const y2024 = years.flat().find((y) => y.year === 2024)
	const y2026 = years.flat().find((y) => y.year === 2026)
	const y2027 = years.flat().find((y) => y.year === 2027)
	assertEq(y2024.disabled, true)
	assertEq(y2026.isCurrent, true)
	assertEq(y2027.isSelected, true)
})

// ==================== 国际化联动 ====================

test('国际化切换：en 语言包下星期、标题、内置快捷文案实时切换', () => {
	localeCore.setLocale('en', en)
	assertEq(cal.getWeekdayLabels(0), ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'])
	assertEq(cal.getWeekdayLabels(1), ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'])
	assertEq(cal.formatYearMonthTitle(2026, 12), 'Dec 2026')
	assertEq(cal.formatYearTitle(2026), '2026')
	const shortcuts = cal.resolveCalendarShortcuts({
		now: cal.createLocalDate(2026, 12, 18),
		selectedKey: ''
	})
	assertEq(shortcuts.map((s) => s.label), ['Today', 'Yesterday', 'Tomorrow', '7 days ago', 'In 7 days'])
})

if (failed > 0) {
	console.error(`\n[verify-calendar] ${passed} 通过，${failed} 失败：`)
	for (const f of failures) {
		console.error(`  ✗ ${f.name}: ${f.message}`)
	}
	process.exit(1)
}

console.log(`[verify-calendar] 全部 ${passed} 项断言通过`)
