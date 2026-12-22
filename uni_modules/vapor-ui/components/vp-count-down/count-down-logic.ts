/**
 * vp-count-down 纯函数逻辑：剩余时间拆分、格式模板解析与格式化
 *
 * 格式占位符：
 *   DD  天数（不足两位补零）
 *   HH  小时
 *   mm  分钟
 *   ss  秒
 *   S   毫秒（1 位，百毫秒）
 *   SS  毫秒（2 位，十毫秒）
 *   SSS 毫秒（3 位）
 * 模板中未出现的较大单位会自动折算进下一级单位，
 * 例如 format = 'mm:ss' 时，1 小时 5 分会显示为 65:00。
 */

import type { CountDownTimeData, CountDownSegment } from './types'

const SECOND = 1000
const MINUTE = 60 * SECOND
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

/** 按长度从长到短排列，保证 SSS 优先于 SS / S 匹配 */
const TOKENS : string[] = ['DD', 'HH', 'mm', 'ss', 'SSS', 'SS', 'S']

/** 归一化剩余毫秒：非数字、负数、NaN 统一为 0，并向下取整 */
export function normalizeTime(value : any) : number {
	if (typeof value != 'number' || !isFinite(value) || value <= 0) {
		return 0
	}
	return Math.floor(value)
}

/** 将剩余毫秒拆分为天 / 时 / 分 / 秒 / 毫秒 */
export function parseTimeData(time : number) : CountDownTimeData {
	const total = normalizeTime(time)
	return {
		total: total,
		days: Math.floor(total / DAY),
		hours: Math.floor((total % DAY) / HOUR),
		minutes: Math.floor((total % HOUR) / MINUTE),
		seconds: Math.floor((total % MINUTE) / SECOND),
		milliseconds: Math.floor(total % SECOND)
	}
}

function padZero(value : number, length : number) : string {
	let text = String(value)
	while (text.length < length) {
		text = '0' + text
	}
	return text
}

/** 把格式模板切分为「时间占位符」与「分隔文字」片段（占位符尚未填值） */
export function tokenizeFormat(format : string) : CountDownSegment[] {
	const result : CountDownSegment[] = []
	let sep = ''
	let i = 0
	while (i < format.length) {
		let matched = ''
		for (let t = 0; t < TOKENS.length; t++) {
			const token = TOKENS[t]
			if (format.substring(i, i + token.length) == token) {
				matched = token
				break
			}
		}
		if (matched != '') {
			if (sep != '') {
				result.push({ kind: 'sep', text: sep })
				sep = ''
			}
			result.push({ kind: 'unit', text: matched })
			i += matched.length
		} else {
			sep += format.charAt(i)
			i++
		}
	}
	if (sep != '') {
		result.push({ kind: 'sep', text: sep })
	}
	return result
}

/** 按模板把剩余时间填充为片段数组（block 形态逐段渲染，支持外部预分词复用避免毫秒级重复分词） */
export function formatSegments(
	format : string,
	data : CountDownTimeData,
	preTokens? : CountDownSegment[]
) : CountDownSegment[] {
	const tokens = preTokens != null ? preTokens : tokenizeFormat(format)
	const has = (token : string) : boolean => {
		for (let i = 0; i < tokens.length; i++) {
			if (tokens[i].kind == 'unit' && tokens[i].text == token) {
				return true
			}
		}
		return false
	}

	let days = data.days
	let hours = data.hours
	let minutes = data.minutes
	let seconds = data.seconds
	let milliseconds = data.milliseconds

	// 模板缺失的较大单位折算进下一级，保证总时长不丢失
	if (!has('DD')) {
		hours += days * 24
		days = 0
	}
	if (!has('HH')) {
		minutes += hours * 60
		hours = 0
	}
	if (!has('mm')) {
		seconds += minutes * 60
		minutes = 0
	}
	if (!has('ss')) {
		milliseconds += seconds * 1000
		seconds = 0
	}

	const result : CountDownSegment[] = []
	for (let i = 0; i < tokens.length; i++) {
		const seg = tokens[i]
		if (seg.kind == 'sep') {
			result.push({ kind: 'sep', text: seg.text })
			continue
		}
		let text = ''
		if (seg.text == 'DD') {
			text = padZero(days, 2)
		} else if (seg.text == 'HH') {
			text = padZero(hours, 2)
		} else if (seg.text == 'mm') {
			text = padZero(minutes, 2)
		} else if (seg.text == 'ss') {
			text = padZero(seconds, 2)
		} else if (seg.text == 'SSS') {
			text = padZero(milliseconds, 3)
		} else if (seg.text == 'SS') {
			text = padZero(Math.floor(milliseconds / 10), 2)
		} else {
			text = String(Math.floor(milliseconds / 100))
		}
		result.push({ kind: 'unit', text: text })
	}
	return result
}

/** 按模板把剩余时间格式化为字符串 */
export function formatTime(format : string, data : CountDownTimeData) : string {
	const segments = formatSegments(format, data)
	let text = ''
	for (let i = 0; i < segments.length; i++) {
		text += segments[i].text
	}
	return text
}

/**
 * 计算用于展示与 change 事件派发的剩余毫秒数：
 * - millisecond = true 或剩余 <= 0 时返回精确剩余毫秒；
 * - millisecond = false 时按整秒向上取整（如 2999ms → 3000ms，2000ms → 2000ms，1ms → 1000ms，0ms → 0ms），
 *   避免定时器微小延迟导致跳秒，同时避免在 00 停留一整秒才触发 finish。
 */
export function computeDisplayRemain(remain : number, millisecond : boolean) : number {
	const value = normalizeTime(remain)
	if (millisecond || value <= 0) {
		return value
	}
	return Math.ceil(value / SECOND) * SECOND
}

/**
 * 计算下一次 tick 的延迟毫秒数：
 * - millisecond = true 时最多 30ms（不足 30ms 时对齐到结束时刻）；
 * - millisecond = false 时对齐到下一整秒边界，配合向上取整展示在定时器偏早或偏晚时自动纠偏。
 */
export function computeNextDelay(remain : number, millisecond : boolean) : number {
	const value = normalizeTime(remain)
	if (value <= 0) {
		return 0
	}
	if (millisecond) {
		return Math.min(30, value)
	}
	return ((value - 1) % SECOND) + 1
}
