/**
 * uni-app x 日期工具
 *
 * 用法（链式调用，类似 dayjs）：
 *   createDate().format('YYYY-MM-DD')
 *   createDate('2026-02-03').endOfMonth().format('YYYY-MM-DD')
 *   createDate().startOfYear().format('YYYY-MM-DD')
 *
 * 跨端约束：
 *   - 不使用 Intl / toLocaleString / 时区 API，Web 与 App 三端行为一致；
 *   - 数字入参按毫秒时间戳处理，10 位秒级时间戳自动兼容；
 *   - 字符串日期手动解析 `YYYY-MM-DD[ HH:mm:ss[.SSS]]`，避免 iOS 对 `-` 分隔符的解析差异；
 *   - 所有方法按设备本地时区计算；
 *   - 非法日期不抛异常：format 返回空串，daysInMonth 返回 0，isLeapYear 返回 false。
 */

/** 可接受的时间入参：毫秒时间戳 / 日期字符串 / Date */
export type DateInput = number | string | Date

/** startOf / endOf 支持的时间单位 */
export type DateUnit = 'day' | 'month' | 'year'

/** add / subtract 支持的时间单位 */
export type DateAddUnit = 'year' | 'month' | 'day' | 'hour' | 'minute' | 'second'

/** 日期字符串解析：支持 `YYYY-MM-DD` / `YYYY/MM/DD`，可带时间与任意位数小数秒 */
const DATE_TEXT_PATTERN = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[ T](\d{1,2}):(\d{1,2})(?::(\d{1,2})(?:\.(\d+))?)?)?$/

/**
 * 秒级时间戳阈值：绝对值小于该值的非零数值视为秒级时间戳（正负对称，10 位秒级时间戳最大约 9999999999）。
 * 11 位及以上按毫秒处理，避免把 1971–1973 年的毫秒时间戳误当成秒。
 */
const SECOND_TIMESTAMP_LIMIT = 10000000000

/** 不足位数时左侧补零；负数保留符号 */
function pad(value : number, length : number = 2) : string {
	const negative = value < 0
	let text = Math.abs(value).toString()
	while (text.length < length) {
		text = '0' + text
	}
	return negative ? '-' + text : text
}

/**
 * 按本地时间构造 Date。
 *
 * 直接用 `new Date(year, ...)` 时，0-99 年会被映射到 1900-1999 年，
 * 因此统一改用 `setFullYear`，保证 `0050-01-01` 这类年份不会被悄悄偏移。
 */
function makeDate(year : number, monthIndex : number, day : number, hour : number, minute : number, second : number, millisecond : number) : Date {
	const date = new Date(0)
	date.setFullYear(year, monthIndex, day)
	date.setHours(hour, minute, second, millisecond)
	return date
}

/**
 * 按年月日时分秒构造日期并校验各字段。
 * Date 会把 `2024-02-30` 自动进位到 3 月，这里回读各字段，
 * 对不上就视为非法日期，避免输出一个「看起来合法」的错误时间。
 */
function buildDate(year : number, month : number, day : number, hour : number, minute : number, second : number, millisecond : number) : Date | null {
	const date = makeDate(year, month - 1, day, hour, minute, second, millisecond)
	if (date.getFullYear() != year ||
		date.getMonth() != month - 1 ||
		date.getDate() != day ||
		date.getHours() != hour ||
		date.getMinutes() != minute ||
		date.getSeconds() != second ||
		date.getMilliseconds() != millisecond) {
		return null
	}
	return date
}

/** 统一把入参转成 Date，无法解析时返回 null */
function parseDate(input : DateInput) : Date | null {
	if (input instanceof Date) {
		return isNaN(input.getTime()) ? null : new Date(input.getTime())
	}
	if (typeof input == 'number') {
		if (!isFinite(input)) {
			return null
		}
		// 绝对值小于阈值的非零时间戳按秒级处理（正负对称），0 及 11 位以上按毫秒处理
		const timestamp = input != 0 && Math.abs(input) < SECOND_TIMESTAMP_LIMIT ? input * 1000 : input
		const date = new Date(timestamp)
		return isNaN(date.getTime()) ? null : date
	}
	if (typeof input == 'string') {
		const text = input.trim()
		if (text == '') {
			return null
		}
		// 纯数字字符串（含小数秒级时间戳）按时间戳处理；有效整数位不足 10 位（如 "2026"、"0000000001"）直接视为非法
		if (/^-?\d+(?:\.\d+)?$/.test(text)) {
			const intPart = text.replace('-', '').split('.')[0].replace(/^0+/, '')
			if (intPart.length < 10) {
				return null
			}
			return parseDate(parseFloat(text))
		}
		const match = DATE_TEXT_PATTERN.exec(text)
		if (match != null) {
			const year = parseInt(match[1])
			const month = parseInt(match[2])
			const day = parseInt(match[3])
			const hour = match[4] != null ? parseInt(match[4]) : 0
			const minute = match[5] != null ? parseInt(match[5]) : 0
			const second = match[6] != null ? parseInt(match[6]) : 0
			// 小数秒截断/补零到 3 位毫秒：`1` → 100ms，`123456` → 123ms
			const millisecond = match[7] != null ? parseInt((match[7] + '00').slice(0, 3)) : 0
			return buildDate(year, month, day, hour, minute, second, millisecond)
		}
		// 其他格式（如 ISO 8601 或空格分隔带时区串）：将日期与时间间的空格规范为 T，兼容 iOS/Safari
		const normalized = /^\d{4}-\d{1,2}-\d{1,2} \d{1,2}:\d{1,2}/.test(text) ? text.replace(' ', 'T') : text
		const date = new Date(normalized)
		return isNaN(date.getTime()) ? null : date
	}
	return null
}

/** 未传参数时取当前时间；显式传 null 视为非法入参 */
function resolveDate(input? : DateInput | null) : Date | null {
	if (input === undefined) {
		return new Date()
	}
	if (input === null) {
		return null
	}
	return parseDate(input)
}

/** 按 token 取值。单次替换，避免替换结果被后续规则二次匹配 */
function tokenValue(token : string, date : Date) : string {
	const year = date.getFullYear()
	if (token == 'YYYY') {
		return year < 0 ? '-' + pad(-year, 4) : pad(year, 4)
	}
	if (token == 'YY') {
		return pad(year % 100)
	}
	if (token == 'MM') {
		return pad(date.getMonth() + 1)
	}
	if (token == 'M') {
		return (date.getMonth() + 1).toString()
	}
	if (token == 'DD') {
		return pad(date.getDate())
	}
	if (token == 'D') {
		return date.getDate().toString()
	}
	if (token == 'HH') {
		return pad(date.getHours())
	}
	if (token == 'H') {
		return date.getHours().toString()
	}
	if (token == 'mm') {
		return pad(date.getMinutes())
	}
	if (token == 'm') {
		return date.getMinutes().toString()
	}
	if (token == 'ss') {
		return pad(date.getSeconds())
	}
	if (token == 's') {
		return date.getSeconds().toString()
	}
	if (token == 'SSS') {
		return pad(date.getMilliseconds(), 3)
	}
	return token
}

/** 创建非法实例，用于链式调用中传递解析失败的状态 */
function invalidDate() : Date {
	return new Date(NaN)
}

/**
 * 时间对象
 *
 * 由 `createDate()` 创建，所有边界方法返回新的实例，不会修改原对象，因此可以自由链式调用。
 */
export class DateTime {
	/** 内部保存的 Date；null 表示入参无法解析 */
	private date : Date | null

	constructor(input? : DateInput | null) {
		this.date = resolveDate(input)
	}

	/** 是否为合法时间 */
	isValid() : boolean {
		return this.date != null
	}

	/**
	 * 格式化
	 *
	 * 支持的 token：
	 *   - 年：`YYYY` / `YY`
	 *   - 月：`MM` / `M`
	 *   - 日：`DD` / `D`
	 *   - 时：`HH` / `H`（24 小时制）
	 *   - 分：`mm` / `m`
	 *   - 秒：`ss` / `s`
	 *   - 毫秒：`SSS`
	 *
	 * @param pattern 格式模板，默认 `YYYY-MM-DD HH:mm:ss`
	 * @returns 格式化后的字符串；非法时间或空模板返回空串
	 */
	format(pattern : string = 'YYYY-MM-DD HH:mm:ss') : string {
		const date = this.date
		if (date == null || pattern == null || pattern == '') {
			return ''
		}
		return pattern.replace(/\[([^\]]+)\]|SSS|YYYY|YY|MM|M|DD|D|HH|H|mm|m|ss|s/g, (token : string, escaped? : string) : string => {
			if (escaped !== undefined) {
				return escaped
			}
			return tokenValue(token, date)
		})
	}

	/**
	 * 时间单位开始
	 *
	 * @param unit day / month / year
	 * @returns 新的 DateTime；非法时间或未知单位返回非法实例
	 */
	startOf(unit : DateUnit) : DateTime {
		const date = this.date
		if (date == null) {
			return new DateTime(invalidDate())
		}
		if (unit == 'month') {
			return new DateTime(makeDate(date.getFullYear(), date.getMonth(), 1, 0, 0, 0, 0))
		}
		if (unit == 'year') {
			return new DateTime(makeDate(date.getFullYear(), 0, 1, 0, 0, 0, 0))
		}
		if (unit == 'day') {
			return new DateTime(makeDate(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0))
		}
		return new DateTime(invalidDate())
	}

	/**
	 * 时间单位结束
	 *
	 * @param unit day / month / year
	 * @returns 新的 DateTime；非法时间或未知单位返回非法实例
	 */
	endOf(unit : DateUnit) : DateTime {
		const date = this.date
		if (date == null) {
			return new DateTime(invalidDate())
		}
		if (unit == 'month') {
			// 下个月第 0 天即当月最后一天，自动处理闰年与大小月
			return new DateTime(makeDate(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999))
		}
		if (unit == 'year') {
			return new DateTime(makeDate(date.getFullYear(), 11, 31, 23, 59, 59, 999))
		}
		if (unit == 'day') {
			return new DateTime(makeDate(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999))
		}
		return new DateTime(invalidDate())
	}

	/** 当天开始（00:00:00.000） */
	startOfDay() : DateTime {
		return this.startOf('day')
	}

	/** 当天结束（23:59:59.999） */
	endOfDay() : DateTime {
		return this.endOf('day')
	}

	/** 当月第一天（00:00:00.000） */
	startOfMonth() : DateTime {
		return this.startOf('month')
	}

	/** 当月最后一天（23:59:59.999） */
	endOfMonth() : DateTime {
		return this.endOf('month')
	}

	/** 当年第一天（00:00:00.000） */
	startOfYear() : DateTime {
		return this.startOf('year')
	}

	/** 当年最后一天（23:59:59.999） */
	endOfYear() : DateTime {
		return this.endOf('year')
	}

	/**
	 * 增加时间
	 *
	 * 年 / 月会按目标月份的天数自动收敛（如 1 月 31 日加 1 个月得到 2 月最后一天），
	 * 日 / 时 / 分 / 秒按本地日历字段计算。
	 *
	 * @param amount 数量，可为负数；小数会向 0 取整
	 * @param unit year / month / day / hour / minute / second
	 * @returns 新的 DateTime；非法时间、非法数量或未知单位返回非法实例
	 */
	add(amount : number, unit : DateAddUnit) : DateTime {
		const date = this.date
		if (date == null || !isFinite(amount)) {
			return new DateTime(invalidDate())
		}
		const value = amount < 0 ? Math.ceil(amount) : Math.floor(amount)

		if (unit == 'year' || unit == 'month') {
			const months = unit == 'year' ? value * 12 : value
			// 先定位到目标月份，再把日期收敛到该月最后一天
			const base = makeDate(date.getFullYear(), date.getMonth() + months, 1, date.getHours(), date.getMinutes(), date.getSeconds(), date.getMilliseconds())
			const year = base.getFullYear()
			const month = base.getMonth()
			const daysInTarget = makeDate(year, month + 1, 0, 0, 0, 0, 0).getDate()
			const day = Math.min(date.getDate(), daysInTarget)
			return new DateTime(makeDate(year, month, day, date.getHours(), date.getMinutes(), date.getSeconds(), date.getMilliseconds()))
		}

		if (unit == 'day') {
			return new DateTime(makeDate(date.getFullYear(), date.getMonth(), date.getDate() + value, date.getHours(), date.getMinutes(), date.getSeconds(), date.getMilliseconds()))
		}
		if (unit == 'hour') {
			return new DateTime(makeDate(date.getFullYear(), date.getMonth(), date.getDate(), date.getHours() + value, date.getMinutes(), date.getSeconds(), date.getMilliseconds()))
		}
		if (unit == 'minute') {
			return new DateTime(makeDate(date.getFullYear(), date.getMonth(), date.getDate(), date.getHours(), date.getMinutes() + value, date.getSeconds(), date.getMilliseconds()))
		}
		if (unit == 'second') {
			return new DateTime(makeDate(date.getFullYear(), date.getMonth(), date.getDate(), date.getHours(), date.getMinutes(), date.getSeconds() + value, date.getMilliseconds()))
		}
		return new DateTime(invalidDate())
	}

	/**
	 * 减少时间
	 *
	 * @param amount 数量，可为负数（等价于 add）
	 * @param unit year / month / day / hour / minute / second
	 * @returns 新的 DateTime；非法时间、非法数量或未知单位返回非法实例
	 */
	subtract(amount : number, unit : DateAddUnit) : DateTime {
		return this.add(-amount, unit)
	}

	/** 当月天数；非法时间返回 0 */
	daysInMonth() : number {
		const date = this.date
		if (date == null) {
			return 0
		}
		return makeDate(date.getFullYear(), date.getMonth() + 1, 0, 0, 0, 0, 0).getDate()
	}

	/** 是否闰年；非法时间返回 false */
	isLeapYear() : boolean {
		const date = this.date
		if (date == null) {
			return false
		}
		const year = date.getFullYear()
		return (year % 4 == 0 && year % 100 != 0) || year % 400 == 0
	}

	/** 转为新的 Date；非法时间返回 null */
	toDate() : Date | null {
		const date = this.date
		return date == null ? null : new Date(date.getTime())
	}

	/** 毫秒时间戳；非法时间返回 NaN */
	valueOf() : number {
		const date = this.date
		return date == null ? NaN : date.getTime()
	}

	/** 毫秒时间戳；非法时间返回 NaN */
	timestamp() : number {
		return this.valueOf()
	}
}

/**
 * 时间入口方法
 *
 * @param input 毫秒时间戳 / 秒级时间戳 / 日期字符串 / Date；不传时取当前时间
 * @returns DateTime 实例，可链式调用 format / startOfMonth / endOfMonth 等方法
 */
export function createDate(input? : DateInput | null) : DateTime {
	return new DateTime(input)
}

/** 两位补零 */
export function pad2(n : number) : string {
	return n < 10 ? '0' + n : '' + n
}

/** 计算指定公历年月的天数（month 为 1-12） */
export function getDaysInMonth(year : number, month : number) : number {
	return makeDate(year, month, 0, 0, 0, 0, 0).getDate()
}

export type ParsedDateFormatParts = {
	year : number
	month : number
	day : number
	hour : number
	minute : number
	second : number
	hasYear : boolean
	hasMonth : boolean
	hasDay : boolean
	hasHour : boolean
	hasMinute : boolean
	hasSecond : boolean
}

export type ParseDateByFormatOptions = {
	/** 缺省字段与 YY 世纪推导所用的基准时间，默认当前时间 */
	fallback? : Date
	/** 若为 true，则仅在格式串明确解析出 year/month/day 时返回结果 */
	requireDateParts? : boolean
	/** 若为 true，MM / DD / YY 严格要求 2 位数字 */
	strictTwoDigits? : boolean
}

/**
 * 按自定义格式串（支持 [转义字面量]、YYYY/YY/MM/M/DD/D/HH/H/mm/m/ss/s/SSS）反向提取日期时间段。
 * 供 vp-datetime-picker 与 vp-calendar 共享，避免双端解析逻辑分叉。
 */
export function parseDateByFormat(
	raw : string,
	format : string,
	options : ParseDateByFormatOptions = {}
) : ParsedDateFormatParts | null {
	const text = typeof raw == 'string' ? raw.trim() : ''
	if (text == '' || format == '' || format == 'timestamp') {
		return null
	}
	const strictTwoDigits = options.strictTwoDigits === true
	const tokenOrder : string[] = []
	let pattern = ''
	let i = 0
	while (i < format.length) {
		if (format[i] == '[') {
			const close = format.indexOf(']', i + 1)
			if (close > i) {
				const literal = format.slice(i + 1, close)
				pattern += literal.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
				i = close + 1
				continue
			}
		}
		const rest = format.slice(i)
		const matchedToken = /^(YYYY|YY|MM|M|DD|D|HH|H|mm|m|ss|s|SSS)/.exec(rest)
		if (matchedToken != null) {
			const tok = matchedToken[1]
			tokenOrder.push(tok)
			if (tok == 'YYYY') {
				pattern += '(\\d{4})'
			} else if (tok == 'SSS') {
				pattern += '(\\d{1,3})'
			} else if (strictTwoDigits && (tok == 'YY' || tok == 'MM' || tok == 'DD' || tok == 'HH' || tok == 'mm' || tok == 'ss')) {
				pattern += '(\\d{2})'
			} else {
				pattern += '(\\d{1,2})'
			}
			i += tok.length
		} else {
			pattern += format[i].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
			i++
		}
	}
	if (tokenOrder.length == 0) {
		return null
	}
	let regex : RegExp
	try {
		regex = new RegExp('^' + pattern + '$')
	} catch (_e) {
		return null
	}
	const execRes = regex.exec(text)
	if (execRes == null) {
		return null
	}
	const fallback = options.fallback != null ? options.fallback : new Date()
	let year = fallback.getFullYear()
	let month = fallback.getMonth() + 1
	let day = fallback.getDate()
	let hour = fallback.getHours()
	let minute = fallback.getMinutes()
	let second = fallback.getSeconds()
	let hasYear = false
	let hasMonth = false
	let hasDay = false
	let hasHour = false
	let hasMinute = false
	let hasSecond = false
	const century = Math.floor(fallback.getFullYear() / 100) * 100
	for (let k = 0; k < tokenOrder.length; k++) {
		const tok = tokenOrder[k]
		const val = parseInt(execRes[k + 1], 10)
		if (!isFinite(val)) return null
		if (tok == 'YYYY') {
			year = val
			hasYear = true
		} else if (tok == 'YY') {
			year = century + val
			hasYear = true
		} else if (tok == 'MM' || tok == 'M') {
			month = val
			hasMonth = true
		} else if (tok == 'DD' || tok == 'D') {
			day = val
			hasDay = true
		} else if (tok == 'HH' || tok == 'H') {
			hour = val
			hasHour = true
		} else if (tok == 'mm' || tok == 'm') {
			minute = val
			hasMinute = true
		} else if (tok == 'ss' || tok == 's') {
			second = val
			hasSecond = true
		}
	}
	if (options.requireDateParts === true && (!hasYear || !hasMonth || !hasDay)) {
		return null
	}
	if (
		year < 0 ||
		month < 1 ||
		month > 12 ||
		day < 1 ||
		day > getDaysInMonth(year, month) ||
		hour < 0 ||
		hour > 23 ||
		minute < 0 ||
		minute > 59 ||
		second < 0 ||
		second > 59
	) {
		return null
	}
	return { year, month, day, hour, minute, second, hasYear, hasMonth, hasDay, hasHour, hasMinute, hasSecond }
}
