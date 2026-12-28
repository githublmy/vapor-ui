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
export * as calStyles from './uni_modules/vapor-ui/components/vp-calendar/calendar-styles.ts'
export * as lunar from './uni_modules/vapor-ui/utils/lunar.ts'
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

const { cal, calStyles, lunar, localeCore, en } = require(outFile)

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
	assertEq(selected.bottomText, '', '今天默认不显示底部文字')
	assertEq(selected.dot, true, '今天默认显示底部圆点')

	// 关闭 showTodayBadge 时今天不再默认展示底部圆点
	const noBadgeGrid = cal.buildMonthGrid(2026, 12, {
		selectedKey: '',
		todayKey: '2026-12-18',
		showTodayBadge: false
	}).flat()
	const todayNoBadge = noBadgeGrid.find((d) => d.dateKey === '2026-12-18')
	assertEq(todayNoBadge.bottomText, '')
	assertEq(todayNoBadge.dot, false, 'showTodayBadge=false 时今天不展示圆点')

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
			'2026-12-11': { disabled: true },
			'2026-12-18': { dot: false }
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
	const d18 = grid.find((d) => d.dateKey === '2026-12-18')
	const d26 = grid.find((d) => d.dateKey === '2026-12-26')

	assertEq(d4.disabled, true, '早于 minDate 禁用')
	assertEq(d6.disabled, true, '命中 disabledDate 周末禁用')
	assertEq(d11.disabled, true, '命中 marker.disabled 禁用')
	assertEq(d18.dot, false, 'marker 显式 dot=false 可关闭今天默认圆点')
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

	assertEq(list[0], { label: '本月初', dateKey: '2026-12-01', dateKeys: ['2026-12-01'], disabled: false, active: true })
	assertEq(list[1], { label: '手动禁用', dateKey: '2026-12-15', dateKeys: ['2026-12-15'], disabled: true, active: false })
	assertEq(list[2], { label: '异常函数', dateKey: '', dateKeys: [], disabled: true, active: false })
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

// ==================== 农历与二十四节气 ====================

test('农历转换：1900 - 2100 边界、连续性（73,414 天零断档）与非法输入保护', () => {
	// 边界起止
	const d1900Jan1 = lunar.solarToLunar(1900, 1, 1)
	assertEq(d1900Jan1.lunarYear, 1899)
	assertEq(d1900Jan1.lunarMonth, 12)
	assertEq(d1900Jan1.lunarDay, 1)
	assertEq(d1900Jan1.ganZhiYear, '己亥')
	assertEq(d1900Jan1.zodiac, '猪')
	assertEq(d1900Jan1.solarFestival, '元旦')

	const d1900Jan30 = lunar.solarToLunar(1900, 1, 30)
	assertEq(d1900Jan30.lunarYear, 1899)
	assertEq(d1900Jan30.lunarMonth, 12)
	assertEq(d1900Jan30.lunarDay, 30)
	assertEq(d1900Jan30.lunarFestival, '除夕')

	const d1900Jan31 = lunar.solarToLunar(1900, 1, 31)
	assertEq(d1900Jan31.lunarYear, 1900)
	assertEq(d1900Jan31.lunarMonth, 1)
	assertEq(d1900Jan31.lunarDay, 1)
	assertEq(d1900Jan31.ganZhiYear, '庚子')
	assertEq(d1900Jan31.zodiac, '鼠')
	assertEq(d1900Jan31.lunarFestival, '春节')

	const d2100End = lunar.solarToLunar(2100, 12, 31)
	assertEq(d2100End.lunarYear, 2100)
	assertEq(d2100End.lunarMonth, 12)
	assertEq(d2100End.lunarDay, 1)
	assertEq(d2100End.ganZhiYear, '庚申')
	assertEq(d2100End.zodiac, '猴')

	// 越界与非法日期
	assertEq(lunar.solarToLunar(1899, 12, 31), null)
	assertEq(lunar.solarToLunar(2101, 1, 1), null)
	assertEq(lunar.solarToLunar(2026, 2, 29), null)
	assertEq(lunar.solarToLunar(2026, 13, 1), null)

	// 全区间 73,414 天连续性校验（每天农历日精确递增 1，跨月回到初一）
	let prev = null
	let totalDays = 0
	for (let y = 1900; y <= 2100; y++) {
		for (let m = 1; m <= 12; m++) {
			const maxD = cal.getDaysInMonth(y, m)
			for (let d = 1; d <= maxD; d++) {
				const cur = lunar.solarToLunar(y, m, d)
				assert(cur != null, `${y}-${m}-${d} 不应为 null`)
				if (prev != null) {
					if (prev.lunarDay === prev.monthDays) {
						assertEq(cur.lunarDay, 1, `${y}-${m}-${d} 跨月应为初一`)
					} else {
						assertEq(cur.lunarDay, prev.lunarDay + 1, `${y}-${m}-${d} 农历日应连续递增`)
						assertEq(cur.lunarMonth, prev.lunarMonth)
						assertEq(cur.isLeapMonth, prev.isLeapMonth)
					}
				}
				prev = cur
				totalDays++
			}
		}
	}
	assertEq(totalDays, 73414)
})

test('农历转换：GB/T 33661-2017 关键节点（2025-2029 连续五年腊月廿九除夕、闰月与 24 节气）', () => {
	// 2025 - 2029 连续 5 年腊月为小月（29 天），2030 回归大年三十
	const eveCases = [
		[2025, 1, 28, 29, '2025-01-29'],
		[2026, 2, 16, 29, '2026-02-17'],
		[2027, 2, 5, 29, '2027-02-06'],
		[2028, 1, 25, 29, '2028-01-26'],
		[2029, 2, 12, 29, '2029-02-13'],
		[2030, 2, 2, 30, '2030-02-03']
	]
	for (const [y, m, d, expectedEveDay, springStr] of eveCases) {
		const eve = lunar.solarToLunar(y, m, d)
		assertEq(eve.lunarMonth, 12, `${y} 除夕应在腊月`)
		assertEq(eve.lunarDay, expectedEveDay, `${y} 除夕日`)
		assertEq(eve.lunarFestival, '除夕', `${y} 除夕判定`)
		const [sy, sm, sd] = springStr.split('-').map(Number)
		const spring = lunar.solarToLunar(sy, sm, sd)
		assertEq(spring.lunarMonth, 1)
		assertEq(spring.lunarDay, 1)
		assertEq(spring.lunarFestival, '春节')
		assertEq(spring.displayText, '春节')
	}

	// 2026-12-19：丙午马年冬月十一
	const d20261219 = lunar.solarToLunar(2026, 12, 19)
	assertEq(d20261219.lunarYear, 2026)
	assertEq(d20261219.lunarMonth, 11)
	assertEq(d20261219.lunarDay, 11)
	assertEq(d20261219.monthText, '冬月')
	assertEq(d20261219.dayText, '十一')
	assertEq(d20261219.fullText, '冬月十一')
	assertEq(d20261219.ganZhiYear, '丙午')
	assertEq(d20261219.zodiac, '马')

	// 闰月校验与闰月不计传统节日
	const leap2025 = lunar.solarToLunar(2025, 7, 25)
	assertEq(leap2025.isLeapMonth, true)
	assertEq(leap2025.lunarMonth, 6)
	assertEq(leap2025.lunarDay, 1)
	assertEq(leap2025.monthText, '闰六月')
	assertEq(leap2025.displayText, '闰六月')

	const leap2028May5 = lunar.solarToLunar(2028, 6, 27) // 2028 闰五月初五，不应判为端午
	assertEq(leap2028May5.isLeapMonth, true)
	assertEq(leap2028May5.lunarMonth, 5)
	assertEq(leap2028May5.lunarDay, 5)
	assertEq(leap2028May5.lunarFestival, '', '闰五月初五不应标记端午')

	const leap2033 = lunar.solarToLunar(2033, 12, 22) // 2033 闰十一月初一（且碰冬至）
	assertEq(leap2033.isLeapMonth, true)
	assertEq(leap2033.lunarMonth, 11)
	assertEq(leap2033.monthText, '闰冬月')

	// 24 节气 spot check
	assertEq(lunar.getSolarTerm(2024, 2, 4), '立春')
	assertEq(lunar.getSolarTerm(2025, 2, 3), '立春')
	assertEq(lunar.getSolarTerm(2026, 2, 4), '立春')
	assertEq(lunar.getSolarTerm(2026, 4, 5), '清明')
	assertEq(lunar.getSolarTerm(2026, 6, 21), '夏至')
	assertEq(lunar.getSolarTerm(2026, 12, 22), '冬至')
	assertEq(lunar.getSolarTerm(2026, 12, 19), '')

	// 农历十/二十/三十文案
	assertEq(lunar.formatLunarDay(1), '初一')
	assertEq(lunar.formatLunarDay(10), '初十')
	assertEq(lunar.formatLunarDay(20), '二十')
	assertEq(lunar.formatLunarDay(25), '廿五')
	assertEq(lunar.formatLunarDay(30), '三十')
})

test('vp-calendar 农历联动：showLunar / showFestival / markers / formatter 与载荷附带 lunar', () => {
	// 2026年12月：12-09 冬月初一（显示「冬月」），12-22 冬至（节日高亮），12-25 圣诞节（节日高亮）
	const grid = cal.buildMonthGrid(2026, 12, {
		selectedKey: '2026-12-19',
		todayKey: '2026-12-19',
		showLunar: true,
		showFestival: true,
		markers: {
			'2026-12-25': { bottomText: '约满' }
		},
		formatter: (day) => {
			if (day.dateKey === '2026-12-22') {
				return { topText: '节气' }
			}
			if (day.dateKey === '2026-12-20') {
				return { bottomText: '自定义' }
			}
			return null
		}
	}).flat()

	const d09 = grid.find((d) => d.dateKey === '2026-12-09')
	const d19 = grid.find((d) => d.dateKey === '2026-12-19')
	const d20 = grid.find((d) => d.dateKey === '2026-12-20')
	const d22 = grid.find((d) => d.dateKey === '2026-12-22')
	const d25 = grid.find((d) => d.dateKey === '2026-12-25')

	assertEq(d09.bottomText, '冬月', '农历初一优先显示月份名')
	assertEq(d09.isFestival, false)
	assertEq(d19.bottomText, '十一', '开启农历时今天底部展示农历日而非圆点')
	assertEq(d19.dot, false, '开启农历展示底文时今天不额外置 dot')
	assertEq(d19.lunar.fullText, '冬月十一')
	assertEq(d20.bottomText, '自定义', 'formatter 覆盖农历文案')
	assertEq(d22.topText, '节气')
	assertEq(d22.bottomText, '冬至', '24 节气优先显示')
	assertEq(d22.isFestival, true)
	assertEq(d25.bottomText, '约满', 'marker.bottomText 优先于节日')
	assertEq(d25.isFestival, false, 'marker 覆写文案后不再误标节日高亮')

	// 关闭 showFestival 时仅展示纯农历
	const pureLunarGrid = cal.buildMonthGrid(2026, 12, {
		selectedKey: '',
		todayKey: '2026-12-19',
		showLunar: true,
		showFestival: false
	}).flat()
	const pure22 = pureLunarGrid.find((d) => d.dateKey === '2026-12-22')
	assertEq(pure22.bottomText, '十四', 'showFestival=false 时冬至显示纯农历「十四」')
	assertEq(pure22.isFestival, false)

	// 载荷附带 lunar
	const pOff = cal.formatCalendarPayload('2026-12-19', '', false)
	assertEq(pOff.lunar, undefined)
	const pOn = cal.formatCalendarPayload('2026-12-19', '', true)
	assertEq(pOn.lunar.fullText, '冬月十一')
	assertEq(pOn.lunar.ganZhiYear, '丙午')
})

// ==================== 区间（range）与多选（multiple）模式 ====================

test('modelValue 解析：single / range 自动升序 / multiple 去重升序', () => {
	assertEq(cal.resolveCalendarMode('range'), 'range')
	assertEq(cal.resolveCalendarMode('multiple'), 'multiple')
	assertEq(cal.resolveCalendarMode('bad'), 'single')

	assertEq(cal.parseCalendarModelValue('single', '2026-12-18'), ['2026-12-18'])
	assertEq(cal.parseCalendarModelValue('range', ['2026-12-25', '2026-12-18']), ['2026-12-18', '2026-12-25'])
	assertEq(cal.parseCalendarModelValue('range', ['2026-12-18']), ['2026-12-18'])
	assertEq(
		cal.parseCalendarModelValue('multiple', ['2026-12-20', '2026-12-10', '2026-12-20', '2026-12-15']),
		['2026-12-10', '2026-12-15', '2026-12-20']
	)
	assertEq(cal.diffCalendarDays('2026-12-18', '2026-12-25'), 7)
	assertEq(cal.diffCalendarDays('2026-02-28', '2026-03-01'), 1)
	assertEq(cal.diffCalendarDays('2024-02-28', '2024-03-01'), 2, '闰年跨越 2/29')
})

test('区间状态机 applyRangeDaySelection：正常起止、倒点重置、同日、maxRange 与禁用日拦截', () => {
	// 首次点击设起点
	assertEq(cal.applyRangeDaySelection('', '', '2026-12-10'), {
		status: 'start', start: '2026-12-10', end: ''
	})
	// 点击更早日期重置为新起点
	assertEq(cal.applyRangeDaySelection('2026-12-10', '', '2026-12-05'), {
		status: 'start', start: '2026-12-05', end: ''
	})
	// 点击同日：默认 noop，allowSameDay=true 完成 1 天区间
	assertEq(cal.applyRangeDaySelection('2026-12-10', '', '2026-12-10', { allowSameDay: false }), {
		status: 'noop', start: '2026-12-10', end: ''
	})
	assertEq(cal.applyRangeDaySelection('2026-12-10', '', '2026-12-10', { allowSameDay: true }), {
		status: 'complete', start: '2026-12-10', end: '2026-12-10', days: 1
	})
	// 正常完成区间
	assertEq(cal.applyRangeDaySelection('2026-12-10', '', '2026-12-14'), {
		status: 'complete', start: '2026-12-10', end: '2026-12-14', days: 5
	})
	// 已有完整区间时再次点击任意日开始新一轮
	assertEq(cal.applyRangeDaySelection('2026-12-10', '2026-12-14', '2026-12-20'), {
		status: 'start', start: '2026-12-20', end: ''
	})
	// 超出 maxRange 拦截
	assertEq(cal.applyRangeDaySelection('2026-12-10', '', '2026-12-20', { maxRange: 7 }), {
		status: 'over-range', start: '2026-12-10', end: '', max: 7, count: 11
	})
	// 中间含禁用日期：默认拦截并以点击日重置为新起点；allowDisabledInRange=true 放行
	const markers = { '2026-12-12': { disabled: true } }
	assertEq(cal.applyRangeDaySelection('2026-12-10', '', '2026-12-15', { markers }), {
		status: 'disabled-in-range',
		start: '2026-12-15',
		end: '',
		disabledKey: '2026-12-12',
		attemptedStart: '2026-12-10',
		attemptedEnd: '2026-12-15'
	})
	assertEq(cal.applyRangeDaySelection('2026-12-10', '', '2026-12-15', { markers, allowDisabledInRange: true }), {
		status: 'complete', start: '2026-12-10', end: '2026-12-15', days: 6
	})
})

test('多选状态机 applyMultipleDaySelection：增删、升序与 maxCount 上限', () => {
	assertEq(cal.applyMultipleDaySelection([], '2026-12-15', 3), {
		status: 'added', keys: ['2026-12-15']
	})
	assertEq(cal.applyMultipleDaySelection(['2026-12-15'], '2026-12-10', 3), {
		status: 'added', keys: ['2026-12-10', '2026-12-15']
	})
	assertEq(cal.applyMultipleDaySelection(['2026-12-10', '2026-12-15'], '2026-12-10', 3), {
		status: 'removed', keys: ['2026-12-15']
	})
	assertEq(cal.applyMultipleDaySelection(['2026-12-10', '2026-12-12', '2026-12-15'], '2026-12-20', 3), {
		status: 'over-range', keys: ['2026-12-10', '2026-12-12', '2026-12-15'], max: 3, count: 4
	})
})

test('单元格选中角色 resolveDaySelectionRole 与载荷构造', () => {
	assertEq(cal.resolveDaySelectionRole('range', '2026-12-10', ['2026-12-10', '2026-12-14']), 'range-start')
	assertEq(cal.resolveDaySelectionRole('range', '2026-12-12', ['2026-12-10', '2026-12-14']), 'in-range')
	assertEq(cal.resolveDaySelectionRole('range', '2026-12-14', ['2026-12-10', '2026-12-14']), 'range-end')
	assertEq(cal.resolveDaySelectionRole('range', '2026-12-15', ['2026-12-10', '2026-12-14']), 'none')
	assertEq(cal.resolveDaySelectionRole('range', '2026-12-10', ['2026-12-10']), 'range-single')
	assertEq(cal.resolveDaySelectionRole('range', '2026-12-10', ['2026-12-10', '2026-12-10']), 'range-single')

	assertEq(cal.resolveDaySelectionRole('multiple', '2026-12-12', ['2026-12-10', '2026-12-12']), 'selected')
	assertEq(cal.resolveDaySelectionRole('multiple', '2026-12-11', ['2026-12-10', '2026-12-12']), 'none')

	const rp = cal.formatCalendarRangePayload('2026-12-10', '2026-12-14', 'YYYY/MM/DD')
	assertEq(rp.mode, 'range')
	assertEq(rp.value, ['2026/12/10', '2026/12/14'])
	assertEq(rp.days, 5)
	assertEq(rp.complete, true)

	const mp = cal.formatCalendarMultiplePayload(['2026-12-10', '2026-12-15'], 'YYYY-MM-DD')
	assertEq(mp.mode, 'multiple')
	assertEq(mp.count, 2)
	assertEq(mp.value, ['2026-12-10', '2026-12-15'])
})

test('区间与多选快捷项：内置区间 4 项、maxRange 禁用、国际化切换与多选数组快捷项', () => {
	const now = cal.createLocalDate(2026, 12, 18) // 周五
	const rangeShortcuts = cal.resolveCalendarShortcuts({
		mode: 'range',
		now,
		selectedKey: '',
		selectedKeys: ['2026-12-12', '2026-12-18'],
		maxRange: 10
	})
	assertEq(rangeShortcuts.map((s) => s.label), ['近7天', '近30天', '本周', '本月'])
	assertEq(rangeShortcuts[0].dateKeys, ['2026-12-12', '2026-12-18'])
	assertEq(rangeShortcuts[0].active, true, '命中近7天高亮激活')
	assertEq(rangeShortcuts[0].disabled, false)
	assertEq(rangeShortcuts[1].disabled, true, '近30天超出 maxRange=10 自动禁用')
	assertEq(rangeShortcuts[2].dateKeys, ['2026-12-14', '2026-12-20'], '周一起：本周为 12-14 ~ 12-20')
	assertEq(rangeShortcuts[3].disabled, true, '本月 31 天超出 maxRange=10 自动禁用')

	localeCore.setLocale('en', en)
	const enRange = cal.resolveCalendarShortcuts({ mode: 'range', now, selectedKey: '' })
	assertEq(enRange.map((s) => s.label), ['Last 7 days', 'Last 30 days', 'This week', 'This month'])

	localeCore.resetLocale()
	assertEq(cal.resolveCalendarShortcuts({ mode: 'multiple', now, selectedKey: '' }), [], '多选未传 shortcuts 时默认为空')
	const multiShortcuts = cal.resolveCalendarShortcuts({
		mode: 'multiple',
		now,
		selectedKey: '',
		selectedKeys: ['2026-12-18', '2026-12-20'],
		maxCount: 2,
		shortcuts: [
			{ label: '两天排班', value: ['2026-12-20', '2026-12-18'] },
			{ label: '三天超限', value: ['2026-12-18', '2026-12-19', '2026-12-20'] }
		]
	})
	assertEq(multiShortcuts[0].active, true, '升序归一化后精确命中高亮')
	assertEq(multiShortcuts[0].disabled, false)
	assertEq(multiShortcuts[1].disabled, true, '超出 maxCount=2 自动禁用')
})

test('calendar-styles：跨周圆角、区间底文优先级与确认态校验', () => {
	const day = { inCurrentMonth: true, isToday: false, disabled: false, isWeekend: false, isFestival: true, bottomText: '冬至', hasCustomBottom: false }
	assertEq(calStyles.resolveCalendarDayBoxClass(day, 'range-start', 6, true), 'vp-calendar__day--solid', '周六为区间起点不加右侧色带连接')
	assertEq(calStyles.resolveCalendarDayBoxClass(day, 'range-start', 2, true), 'vp-calendar__day--solid vp-calendar__day--range-start')
	assertEq(calStyles.resolveCalendarDayBoxClass(day, 'in-range', 0, true), 'vp-calendar__day--in-range vp-calendar__day--in-range-first')
	assertEq(calStyles.resolveCalendarDaySubClass(day, 'none', true), 'vp-calendar__day-sub--festival')
	assertEq(calStyles.resolveCalendarDaySubClass(day, 'selected', true), 'vp-calendar__day-sub--solid')

	assertEq(
		calStyles.resolveCalendarDayBottomText({
			day,
			role: 'range-single',
			mode: 'range',
			showOtherMonth: true,
			draftKeys: ['2026-12-22', '2026-12-22'],
			rangeStartText: '开始',
			rangeEndText: '结束',
			rangeSameDayText: '起/止'
		}),
		'起/止'
	)

	assertEq(
		calStyles.canConfirmCalendarDraft({
			mode: 'range',
			keys: ['2026-12-20', '2026-12-25'],
			allowSameDay: true,
			allowDisabledInRange: true,
			allowEmpty: false,
			maxRange: 3,
			bounds: { min: null, max: null },
			disabledDate: null,
			markers: null,
			formatter: null,
			todayKey: '2026-12-19',
			showLunar: false,
			showFestival: true,
			checkKeyDisabled: () => false
		}),
		false,
		'超出 maxRange=3 时禁止确认'
	)
})

if (failed > 0) {
	console.error(`\n[verify-calendar] ${passed} 通过，${failed} 失败：`)
	for (const f of failures) {
		console.error(`  ✗ ${f.name}: ${f.message}`)
	}
	process.exit(1)
}

console.log(`[verify-calendar] 全部 ${passed} 项断言通过`)
