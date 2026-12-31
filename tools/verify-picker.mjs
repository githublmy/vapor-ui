#!/usr/bin/env node
/**
 * vp-picker 与 vp-datetime-picker 纯函数核心逻辑回归测试
 *
 *   node tools/verify-picker.mjs
 *
 * 借助 docs/node_modules 中的 esbuild 把 picker-logic.ts 与 datetime-logic.ts 编译为 CJS 执行断言。
 */

import { createRequire } from 'node:module'
import { mkdtempSync, existsSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-picker] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-picker-test-'))
const cleanupOutDir = () => {
	try {
		rmSync(outDir, { recursive: true, force: true })
	} catch {}
}
process.on('exit', cleanupOutDir)

const pickerOut = join(outDir, 'picker-logic.cjs')
const dtOut = join(outDir, 'datetime-logic.cjs')

esbuild.buildSync({
	entryPoints: [join(root, 'uni_modules/vapor-ui/components/vp-picker/picker-logic.ts')],
	bundle: true,
	platform: 'node',
	format: 'cjs',
	target: 'node18',
	outfile: pickerOut
})

esbuild.buildSync({
	entryPoints: [join(root, 'uni_modules/vapor-ui/components/vp-datetime-picker/datetime-logic.ts')],
	bundle: true,
	platform: 'node',
	format: 'cjs',
	target: 'node18',
	outfile: dtOut
})

const picker = require(pickerOut)
const dt = require(dtOut)

let passed = 0
let failed = 0
const failures = []

function test(name, fn) {
	try {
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

// ==================== vp-picker 逻辑测试 ====================

test('单列字符串数组识别与取值', () => {
	const cols = ['北京', '上海', '杭州']
	assertEq(picker.detectColumnsMode(cols), 'single')
	const state = picker.resolvePickerByValue(cols, '杭州')
	assertEq(state.indexes, [2])
	const payload = picker.buildPickerPayload(state)
	assertEq(payload.value, '杭州')
	assertEq(payload.values, ['杭州'])
})

test('单列严格类型判等（数字 1 与字符串 "1" 不串项）', () => {
	const cols = [
		{ label: '数字一', value: 1 },
		{ label: '字符一', value: '1' }
	]
	assertEq(picker.resolvePickerByValue(cols, '1').indexes, [1])
	assertEq(picker.resolvePickerByValue(cols, 1).indexes, [0])
})

test('单列跳过禁用项（优先向后，尾部禁用向前）', () => {
	const cols = [
		{ label: 'A', value: 'a', disabled: true },
		{ label: 'B', value: 'b' },
		{ label: 'C', value: 'c', disabled: true }
	]
	assertEq(picker.resolvePickerByIndexes(cols, [0]).indexes, [1], '首项禁用自动跳到 1')
	assertEq(picker.resolvePickerByIndexes(cols, [2]).indexes, [1], '末项禁用自动退回 1')
	assertEq(picker.resolvePickerByValue(cols, 'a').indexes, [1], '初始值命中禁用自动跳过')
})

test('多列二维数组识别与越界钳制', () => {
	const cols = [
		['周一', '周二', '周三'],
		['上午', '下午']
	]
	assertEq(picker.detectColumnsMode(cols), 'multi')
	const state = picker.resolvePickerByIndexes(cols, [99, -3])
	assertEq(state.indexes, [2, 0])
	assertEq(picker.buildPickerPayload(state).value, ['周三', '上午'])
})

test('级联模式值反查与上级切换重置下级', () => {
	const tree = [
		{
			label: '浙江',
			value: 'zj',
			children: [
				{ label: '杭州', value: 'hz', children: [{ label: '西湖', value: 'xh' }, { label: '余杭', value: 'yh' }] },
				{ label: '宁波', value: 'nb', children: [{ label: '海曙', value: 'hs' }] }
			]
		},
		{
			label: '江苏',
			value: 'js',
			children: [
				{ label: '南京', value: 'nj', children: [{ label: '玄武', value: 'xw' }, { label: '鼓楼', value: 'gl' }] }
			]
		}
	]
	assertEq(picker.detectColumnsMode(tree), 'cascade')
	const s1 = picker.resolvePickerByValue(tree, ['zj', 'hz', 'yh'])
	assertEq(s1.indexes, [0, 0, 1])
	assertEq(picker.buildPickerPayload(s1).value, ['zj', 'hz', 'yh'])

	// 切换第一列到江苏：后两列应自动归零并展开江苏->南京->玄武
	const s2 = picker.applyColumnChange(tree, s1.indexes, [1, 0, 1])
	assertEq(s2.indexes, [1, 0, 0])
	assertEq(picker.buildPickerPayload(s2).value, ['js', 'nj', 'xw'])
})

test('自定义字段名 labelKey / valueKey / childrenKey', () => {
	const keys = { labelKey: 'title', valueKey: 'code', childrenKey: 'subs' }
	const cols = [
		{ title: '一级', code: 'L1', subs: [{ title: '二级A', code: 'L2A' }, { title: '二级B', code: 'L2B' }] }
	]
	const state = picker.resolvePickerByValue(cols, ['L1', 'L2B'], keys)
	const payload = picker.buildPickerPayload(state)
	assertEq(payload.value, ['L1', 'L2B'])
	assertEq(payload.options[1].label, '二级B')
})

// ==================== vp-datetime-picker 逻辑测试 ====================

test('闰年与平年 2 月天数计算', () => {
	assertEq(dt.getDaysInMonth(2024, 2), 29)
	assertEq(dt.getDaysInMonth(2026, 2), 28)
	assertEq(dt.getDaysInMonth(2000, 2), 29)
	assertEq(dt.getDaysInMonth(1900, 2), 28)
})

test('date 模式跨月切换自动收敛 31 日至 2 月末日', () => {
	const bounds = dt.resolveDatetimeBounds('date', '2020-01-01', '2030-12-31')
	const prev = { year: 2026, month: 1, day: 31, hour: 0, minute: 0 }
	const next = dt.updatePartsFromValues('date', prev, [2026, 2, 31], bounds, 1)
	assertEq(next.day, 28)
	const leapNext = dt.updatePartsFromValues('date', prev, [2024, 2, 31], bounds, 1)
	assertEq(leapNext.day, 29)
})

test('datetime 模式上下界动态裁剪月/日/时/分列', () => {
	const bounds = dt.resolveDatetimeBounds('datetime', '2026-03-10 09:30', '2026-03-10 18:15')
	const parts = dt.parseDatetimeModelValue('datetime', '2026-01-01 00:00', bounds, 15)
	assertEq(parts, { year: 2026, month: 3, day: 10, hour: 9, minute: 30, second: 0 })

	const built = dt.buildDatetimeColumns('datetime', parts, bounds, 15)
	assertEq(built.columns[0].map((o) => o.value), [2026])
	assertEq(built.columns[1].map((o) => o.value), [3])
	assertEq(built.columns[2].map((o) => o.value), [10])
	assertEq(built.columns[3].map((o) => o.value), [9, 10, 11, 12, 13, 14, 15, 16, 17, 18])
	assertEq(built.columns[4].map((o) => o.value), [30, 45])
})

test('time 模式范围与分钟步长对齐', () => {
	const bounds = dt.resolveDatetimeBounds('time', '', '', 9, 12, 15, 45)
	const parts = dt.parseDatetimeModelValue('time', '09:10', bounds, 15)
	assertEq(parts.hour, 9)
	assertEq(parts.minute, 15)
	const res = dt.formatDatetimeParts('time', parts)
	assertEq(res.value, '09:15')

	const endParts = dt.parseDatetimeModelValue('time', '12:55', bounds, 15)
	assertEq(endParts.hour, 12)
	assertEq(endParts.minute, 45)
})

test('year-month 与 year 模式解析与格式化', () => {
	const ymBounds = dt.resolveDatetimeBounds('year-month', '2020-01-01', '2030-12-31')
	const ymParts = dt.parseDatetimeModelValue('year-month', '2026-08', ymBounds)
	assertEq(dt.formatDatetimeParts('year-month', ymParts).value, '2026-08')

	const yBounds = dt.resolveDatetimeBounds('year', '2020-01-01', '2030-12-31')
	const yParts = dt.parseDatetimeModelValue('year', '2028', yBounds)
	assertEq(dt.formatDatetimeParts('year', yParts).value, '2028')
})

test('maxDate 简写上界自动补齐至年末/月末/23:59', () => {
	const yBounds = dt.resolveDatetimeBounds('date', '2020', '2026')
	assertEq(yBounds.maxYear, 2026)
	assertEq(yBounds.maxMonth, 12)
	assertEq(yBounds.maxDay, 31)

	const ymBounds = dt.resolveDatetimeBounds('date', '2024-01', '2024-02')
	assertEq(ymBounds.maxMonth, 2)
	assertEq(ymBounds.maxDay, 29, '闰年 2024-02 上界应到 29 日')

	const dtBounds = dt.resolveDatetimeBounds('datetime', '2026-12-01', '2026-12-31')
	assertEq(dtBounds.maxHour, 23)
	assertEq(dtBounds.maxMinute, 59)
})

test('timestamp 输出与自定义模板格式化', () => {
	const parts = { year: 2026, month: 12, day: 16, hour: 14, minute: 30 }
	const custom = dt.formatDatetimeParts('datetime', parts, 'YYYY/MM/DD HH:mm:ss')
	assertEq(custom.value, '2026/12/16 14:30:00')

	const ts = dt.formatDatetimeParts('datetime', parts, 'timestamp')
	assertEq(typeof ts.value, 'number')
	assertEq(ts.value, ts.timestamp)
	assertEq(ts.date.getFullYear(), 2026)
	assertEq(ts.date.getMonth() + 1, 12)
	assertEq(ts.date.getDate(), 16)
})

test('空 children 数组按单列识别而非级联', () => {
	const cols = [
		{ label: '北京', value: 'bj', children: [] },
		{ label: '上海', value: 'sh', children: [] }
	]
	assertEq(picker.detectColumnsMode(cols), 'single', 'children 全为空数组应为 single')
})

test('级联父层失配回退后子层不沿用旧分支目标值', () => {
	const cascadeCols = [
		{
			label: 'A省',
			value: 'a',
			children: [
				{ label: 'A1', value: 'x' },
				{ label: 'A2', value: 'y' }
			]
		},
		{
			label: 'B省',
			value: 'b',
			children: [
				{ label: 'B1', value: 'b1' },
				{ label: 'B2', value: 'y' }
			]
		}
	]
	const resolved = picker.resolvePickerByValue(cascadeCols, ['missing', 'y'])
	const payload = picker.buildPickerPayload(resolved)
	assertEq(payload.values[0], 'a', '第一层失配回退到首个可用项')
	assertEq(payload.values[1], 'x', '父层已回退后子层应取新分支首个可用项而非残留 y')
})

test('datetime：minuteStep 下界自动对齐与跨小时进位', () => {
	const rawBounds = dt.resolveDatetimeBounds('datetime', '2026-05-01 10:55', '2026-05-01 12:30')
	const clamped = dt.clampDatetimeParts('datetime', { year: 2026, month: 5, day: 1, hour: 10, minute: 0 }, rawBounds, 15)
	const cols = dt.buildDatetimeColumns('datetime', clamped, rawBounds, 15)
	// 10:55 在步长 15 下没有合法分钟（下一个是 11:00），下界小时应进位到 11
	assertEq(clamped.hour, 11, '10:55 步长 15 下界应进位到 11 点')
	assertEq(clamped.minute, 0, '进位后最小分钟应为 0')
	assertEq(cols.columns[3][0].value, 11, '小时列首项应为 11')
})

test('datetime：自定义 valueFormat 反向解析与 [...] 字面量转义', () => {
	const bounds = dt.resolveDatetimeBounds('datetime', '2020-01-01', '2030-12-31')
	const parsed = dt.parseDatetimeModelValue(
		'datetime',
		'2026年08月15日T09点45分',
		bounds,
		1,
		new Date(2026, 0, 1),
		'YYYY年MM月DD日[T]HH点mm分'
	)
	assertEq(parsed.year, 2026)
	assertEq(parsed.month, 8)
	assertEq(parsed.day, 15)
	assertEq(parsed.hour, 9)
	assertEq(parsed.minute, 45)
	const formatted = dt.formatDatetimeParts('datetime', parsed, 'YYYY年MM月DD日[T]HH点mm分')
	assertEq(formatted.value, '2026年08月15日T09点45分')
})

test('datetime：倒置边界与 time 模式倒置范围自动纠正', () => {
	const dBounds = dt.resolveDatetimeBounds('date', '2028-06-15', '2024-03-10')
	assertEq(dBounds.minYear, 2024)
	assertEq(dBounds.maxYear, 2028)

	const tBounds = dt.resolveDatetimeBounds('time', '', '', 18, 9, 45, 15)
	assertEq(tBounds.minHour, 9)
	assertEq(tBounds.maxHour, 18)
	assertEq(tBounds.minMinute, 15)
	assertEq(tBounds.maxMinute, 45)
})

test('datetime：紧凑数字格式与欧式日期优先按 valueFormat 精确解析并拒绝非法月日', () => {
	const bounds = dt.resolveDatetimeBounds('datetime', '2020-01-01', '2030-12-31')
	const compact = dt.parseDatetimeModelValue(
		'datetime',
		'202605090930',
		bounds,
		1,
		new Date(2026, 0, 1),
		'YYYYMMDDHHmm'
	)
	assertEq(compact.year, 2026, '12位紧凑格式不应被误判为毫秒时间戳')
	assertEq(compact.month, 5)
	assertEq(compact.day, 9)
	assertEq(compact.hour, 9)
	assertEq(compact.minute, 30)

	const euro = dt.parseDatetimeModelValue(
		'date',
		'05/06/2026',
		bounds,
		1,
		new Date(2026, 0, 1),
		'DD/MM/YYYY'
	)
	assertEq(euro.year, 2026)
	assertEq(euro.month, 6, 'DD/MM/YYYY 不应按美式误解为 5 月 6 日')
	assertEq(euro.day, 5)

	const fallbackNow = new Date(2026, 3, 10, 8, 0)
	const invalidFeb = dt.parseDatetimeModelValue(
		'date',
		'2025年02月30日',
		bounds,
		1,
		fallbackNow,
		'YYYY年MM月DD日'
	)
	assertEq(invalidFeb.year, 2026, '非法日期 2025-02-30 应拒绝并回退 now')
	assertEq(invalidFeb.month, 4)
	assertEq(invalidFeb.day, 10)
})

test('datetime / time 秒列支持：列序列、默认格式与向后兼容', () => {
	assertEq(dt.getColumnTypes('datetime', false), ['year', 'month', 'day', 'hour', 'minute'])
	assertEq(dt.getColumnTypes('datetime', true), ['year', 'month', 'day', 'hour', 'minute', 'second'])
	assertEq(dt.getColumnTypes('time', false), ['hour', 'minute'])
	assertEq(dt.getColumnTypes('time', true), ['hour', 'minute', 'second'])
	assertEq(dt.getColumnTypes('date', true), ['year', 'month', 'day'])

	assertEq(dt.getDefaultFormat('datetime', false), 'YYYY-MM-DD HH:mm')
	assertEq(dt.getDefaultFormat('datetime', true), 'YYYY-MM-DD HH:mm:ss')
	assertEq(dt.getDefaultFormat('time', false), 'HH:mm')
	assertEq(dt.getDefaultFormat('time', true), 'HH:mm:ss')
	assertEq(dt.defaultDatetimeFormatter('second', 5), '05秒')
})

test('datetime 秒列边界裁剪、secondStep 对齐与格式化输出', () => {
	const bounds = dt.resolveDatetimeBounds('datetime', '2026-03-10 09:30:20', '2026-03-10 09:30:50')
	const parsed = dt.parseDatetimeModelValue('datetime', '2026-03-10 09:30:05', bounds, 1, new Date(2026, 2, 10), '', true, 10)
	assertEq(parsed, { year: 2026, month: 3, day: 10, hour: 9, minute: 30, second: 20 })

	const built = dt.buildDatetimeColumns('datetime', parsed, bounds, 1, dt.defaultDatetimeFormatter, true, 10)
	assertEq(built.types, ['year', 'month', 'day', 'hour', 'minute', 'second'])
	assertEq(built.columns[5].map((o) => o.value), [20, 30, 40, 50])

	const updated = dt.updatePartsFromValues('datetime', parsed, [2026, 3, 10, 9, 30, 40], bounds, 1, true, 10)
	assertEq(updated.second, 40)
	const payload = dt.formatDatetimeParts('datetime', updated, '', true)
	assertEq(payload.value, '2026-03-10 09:30:40')
	assertEq(payload.date.getSeconds(), 40)

	// showSecond=false 时强制秒归 0，不影响已有不含秒场景
	const hiddenSec = dt.formatDatetimeParts('datetime', updated, 'YYYY-MM-DD HH:mm:ss', false)
	assertEq(hiddenSec.value, '2026-03-10 09:30:00')
	assertEq(hiddenSec.parts.second, 0)
})

test('time 秒列范围、倒置纠正、secondStep 进位与自定义格式往返', () => {
	const bounds = dt.resolveDatetimeBounds('time', '', '', 18, 9, 45, 15, new Date(2026, 0, 1), 30, 10)
	assertEq(bounds.minHour, 9)
	assertEq(bounds.maxHour, 18)
	assertEq(bounds.minMinute, 15)
	assertEq(bounds.maxMinute, 45)
	assertEq(bounds.minSecond, 10)
	assertEq(bounds.maxSecond, 30)

	const parsed = dt.parseDatetimeModelValue('time', '09:15:02', bounds, 1, new Date(2026, 0, 1), '', true, 10)
	assertEq(parsed.hour, 9)
	assertEq(parsed.minute, 15)
	assertEq(parsed.second, 10)
	assertEq(dt.formatDatetimeParts('time', parsed, '', true).value, '09:15:10')

	// secondStep=15 遇 10:59:50 无合法秒，先进位到 11:00:00
	const stepBounds = dt.resolveDatetimeBounds('datetime', '2026-05-01 10:59:50', '2026-05-01 12:00:00')
	const clamped = dt.clampDatetimeParts(
		'datetime',
		{ year: 2026, month: 5, day: 1, hour: 10, minute: 59, second: 0 },
		stepBounds,
		15,
		true,
		15
	)
	assertEq(clamped.hour, 11)
	assertEq(clamped.minute, 0)
	assertEq(clamped.second, 0)

	// maxDate 省略秒自动补齐 :59
	const endBounds = dt.resolveDatetimeBounds('datetime', '2026-05-01 08:00', '2026-05-01 18:30')
	assertEq(endBounds.maxSecond, 59)

	// 自定义格式含秒往返解析
	const customBounds = dt.resolveDatetimeBounds('datetime', '2020-01-01', '2030-12-31')
	const customParsed = dt.parseDatetimeModelValue(
		'datetime',
		'2026年08月15日 09时45分35秒',
		customBounds,
		1,
		new Date(2026, 0, 1),
		'YYYY年MM月DD日 HH时mm分ss秒',
		true,
		1
	)
	assertEq(customParsed.second, 35)
	assertEq(dt.formatDatetimeParts('datetime', customParsed, 'YYYY年MM月DD日 HH时mm分ss秒', true).value, '2026年08月15日 09时45分35秒')
})

cleanupOutDir()

if (failed > 0) {
	console.error(`❌ verify-picker 失败：${passed} 通过，${failed} 失败`)
	for (const f of failures) {
		console.error(`  - ${f.name}: ${f.message}`)
	}
	process.exit(1)
}

console.log(`✅ verify-picker 全部通过（${passed}/${passed}）`)
