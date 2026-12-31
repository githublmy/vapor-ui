/**
 * 中国农历与二十四节气转换工具（1900 - 2100）
 *
 * 严格遵循国家标准《GB/T 33661-2017 农历的编算和颁行》（东经 120° 北京时间 UTC+8）：
 * - 内置 1900 - 2100 年 20 位压缩农历大小月 / 闰月码表（完整覆盖 1900-01-01 至 2100-12-31）；
 * - 内置 1900 - 2100 年二十四节气 2-bit 紧凑查表（O(1) 读取，零三角函数运行时开销）；
 * - 零第三方依赖，不依赖平台 Intl 扩展，App / 小程序 / Web 端表现完全一致。
 *
 * 按需导入：
 *   import { solarToLunar, getSolarTerm } from '@/uni_modules/vapor-ui/utils'
 */

/** 支持的最小公历年份 */
export const LUNAR_MIN_YEAR = 1900

/** 支持的最大公历年份 */
export const LUNAR_MAX_YEAR = 2100

/** 公历转农历后的完整信息 */
export type LunarDate = {
	/** 公历年 */
	solarYear : number
	/** 公历月（1-12） */
	solarMonth : number
	/** 公历日（1-31） */
	solarDay : number
	/** 农历年（如 2026；1900-01-01..30 对应 1899） */
	lunarYear : number
	/** 农历月（1-12） */
	lunarMonth : number
	/** 农历日（1-30） */
	lunarDay : number
	/** 是否为闰月 */
	isLeapMonth : boolean
	/** 所在农历月总天数（29 或 30） */
	monthDays : number
	/** 农历月份中文名（如 "正月"、"闰六月"、"冬月"、"腊月"） */
	monthText : string
	/** 农历日中文名（如 "初一"、"初十"、"十一"、"二十"、"廿五"、"三十"） */
	dayText : string
	/** 完整农历短文本（如 "冬月十一"、"闰六月初一"） */
	fullText : string
	/** 干支纪年（如 "丙午"） */
	ganZhiYear : string
	/** 生肖（如 "马"） */
	zodiac : string
	/** 当天命中的 24 节气（非节气日为 ""） */
	solarTerm : string
	/** 农历传统节日（无则为 ""） */
	lunarFestival : string
	/** 公历常见节日（无则为 ""） */
	solarFestival : string
	/** 合并后的节日或节气（优先级：农历节日 > 公历节日 > 节气，无则为 ""） */
	festival : string
	/** 日历单元格推荐展示文案（优先级：节日/节气 > 初一显示月份名 > 农历日） */
	displayText : string
	/** 是否命中节日或节气 */
	isFestival : boolean
}

/** 单元格农历文案解析结果 */
export type LunarDayLabel = {
	text : string
	isFestival : boolean
	lunar : LunarDate | null
}

/**
 * 1900 - 2100 年农历压缩码表（共 201 项，对应 1900 + i 年）
 * - bit 16 (0x10000): 闰月天数（1 = 30 天大月，0 = 29 天小月）
 * - bit 15..4 (0x8000 >> (m - 1)): 农历 1..12 月天数（1 = 30 天，0 = 29 天）
 * - bit 3..0 (0x000f): 闰月月份（0 表示无闰月，1..12 表示闰某月）
 * 基准日：1900-01-31 为农历 1900 年（庚子年）正月初一。
 */
const LUNAR_INFO : number[] = [
	// 1900 - 1909
	0x04bd8, 0x04ae0, 0x0a570, 0x054d5, 0x0d260, 0x0d950, 0x16554, 0x056a0, 0x09ad0, 0x055d2,
	// 1910 - 1919
	0x04ae0, 0x0a5b6, 0x0a4d0, 0x0d250, 0x1d295, 0x0b550, 0x056a0, 0x0ada2, 0x095b0, 0x14977,
	// 1920 - 1929
	0x049b0, 0x0a4b0, 0x0b4b5, 0x06a50, 0x06d40, 0x1ab54, 0x02b60, 0x09570, 0x052f2, 0x04970,
	// 1930 - 1939
	0x06566, 0x0d4a0, 0x0ea50, 0x16a95, 0x05ad0, 0x02b60, 0x186e3, 0x092e0, 0x1c8d7, 0x0c950,
	// 1940 - 1949
	0x0d4a0, 0x1d8a6, 0x0b550, 0x056a0, 0x1a5b4, 0x025d0, 0x092d0, 0x0d2b2, 0x0a950, 0x0b557,
	// 1950 - 1959
	0x06ca0, 0x0b550, 0x15355, 0x04da0, 0x0a5b0, 0x14573, 0x052b0, 0x0a9a8, 0x0e950, 0x06aa0,
	// 1960 - 1969
	0x0aea6, 0x0ab50, 0x04b60, 0x0aae4, 0x0a570, 0x05260, 0x0f263, 0x0d950, 0x05b57, 0x056a0,
	// 1970 - 1979
	0x096d0, 0x04dd5, 0x04ad0, 0x0a4d0, 0x0d4d4, 0x0d250, 0x0d558, 0x0b540, 0x0b6a0, 0x195a6,
	// 1980 - 1989
	0x095b0, 0x049b0, 0x0a974, 0x0a4b0, 0x0b27a, 0x06a50, 0x06d40, 0x0af46, 0x0ab60, 0x09570,
	// 1990 - 1999
	0x04af5, 0x04970, 0x064b0, 0x074a3, 0x0ea50, 0x06b58, 0x05ac0, 0x0ab60, 0x096d5, 0x092e0,
	// 2000 - 2009
	0x0c960, 0x0d954, 0x0d4a0, 0x0da50, 0x07552, 0x056a0, 0x0abb7, 0x025d0, 0x092d0, 0x0cab5,
	// 2010 - 2019
	0x0a950, 0x0b4a0, 0x0baa4, 0x0ad50, 0x055d9, 0x04ba0, 0x0a5b0, 0x15176, 0x052b0, 0x0a930,
	// 2020 - 2029
	0x07954, 0x06aa0, 0x0ad50, 0x05b52, 0x04b60, 0x0a6e6, 0x0a4e0, 0x0d260, 0x0ea65, 0x0d530,
	// 2030 - 2039
	0x05aa0, 0x076a3, 0x096d0, 0x04afb, 0x04ad0, 0x0a4d0, 0x1d0b6, 0x0d250, 0x0d520, 0x0dd45,
	// 2040 - 2049
	0x0b5a0, 0x056d0, 0x055b2, 0x049b0, 0x0a577, 0x0a4b0, 0x0aa50, 0x1b255, 0x06d20, 0x0ada0,
	// 2050 - 2059
	0x14b63, 0x09370, 0x049f8, 0x04970, 0x064b0, 0x168a6, 0x0ea50, 0x06aa0, 0x1a6c4, 0x0aae0,
	// 2060 - 2069
	0x092e0, 0x0d2e3, 0x0c960, 0x0d557, 0x0d4a0, 0x0da50, 0x05d55, 0x056a0, 0x0a6d0, 0x055d4,
	// 2070 - 2079
	0x052d0, 0x0a9b8, 0x0a950, 0x0b4a0, 0x0b6a6, 0x0ad50, 0x055a0, 0x0aba4, 0x0a5b0, 0x052b0,
	// 2080 - 2089
	0x0b273, 0x06930, 0x07337, 0x06aa0, 0x0ad50, 0x14b55, 0x04b60, 0x0a570, 0x054e4, 0x0d160,
	// 2090 - 2099
	0x0e968, 0x0d520, 0x0daa0, 0x16aa6, 0x056d0, 0x04ae0, 0x0a9d4, 0x0a2d0, 0x0d150, 0x0f252,
	// 2100
	0x0d520
]

/** 二十四节气名称（按公历 1 月小寒至 12 月冬至顺序） */
const SOLAR_TERM_NAMES : string[] = [
	'小寒', '大寒', '立春', '雨水', '惊蛰', '春分',
	'清明', '谷雨', '立夏', '小满', '芒种', '夏至',
	'小暑', '大暑', '立秋', '处暑', '白露', '秋分',
	'寒露', '霜降', '立冬', '小雪', '大雪', '冬至'
]

/** 1900 - 2100 年每个节气最早出现的公历日（偏移量严格落在 0..3，2 bit 编码） */
const SOLAR_TERM_BASE_DAYS : number[] = [
	4, 19, 3, 18, 4, 19, 4, 19, 4, 20, 4, 20,
	6, 22, 6, 22, 6, 22, 7, 22, 6, 21, 6, 21
]

/**
 * 1900 - 2100 年二十四节气 2-bit 压缩表（每年 12 个十六进制字符，对应 12 个公历月）
 * 每个十六进制字符（4 bit）高 2 位为当月首个节气偏移量，低 2 位为当月第二个节气偏移量。
 */
const SOLAR_TERM_HEX : string =
	'95a59a599aa5a5a6aa9aaaa9a9aaaeaaaaaaaafaeeaeeaaaeaa59a599aa5a5a6aa9aaaa9a9aaaaaaaaaaaafaeeaeeaaaeaa5' +
	'9a599aa5a5a6aa9aaaa9a9aaaaaaaaaaaafaeeaeeaaaeaa59a599a9595a6aa9a9aa9a5a6aaaaaaaaaabaaeaaeaaaaaa59a59' +
	'969595a69a9a9aa9a5a6aaaaaaa9aabaaeaaeaaaaaa59a59969595a59a9a9aa5a5a6aaaaaaa9aaaaaeaaeaaaaaa59a599695' +
	'95a59a9a9aa5a5a6aa9aaaa9a9aaaeaaeaaaaaa59a59955595a59a599aa5a5a6aa9aaaa9a9aaaeaaaaaaaaa59959955595a5' +
	'9a599aa5a5a6aa9aaaa9a9aaaaaaaaaaaaa59959955595a59a599aa5a5a6aa9aaaa9a9aaaaaaaaaaaaa59959955595a59a59' +
	'9aa5a5a6aa9aaaa9a9aaaaaaaaaaaaa55959955595a59a59969595a6aa9a9aa9a5a6aaaaaaaaaaa55955955555a59a599695' +
	'95a69a9a9aa9a5a6aaaaaaaaaa655955955555a59a59969595a59a9a9aa5a5a6aa9aaaa9aa555955955555a59a59969595a5' +
	'9a599aa5a5a6aa9aaaa9a9555955555555a59959955595a59a599aa5a5a6aa9aaaa9a9555955555555a59959955595a59a59' +
	'9aa5a5a6aa9aaaa9a9555555555555a59959955595a59a599aa5a5a6aa9aaaa9a9555555555555a55959955595a59a599aa5' +
	'a5a6aa9a9aa9a9515555555555a55955955595a59a5996a5a5a69a9a9aa9a9515555555555a55955955595a59a59969595a5' +
	'9a9a9aa9a5515545555555655955955555a59a59969595a59a5a9aa5a5515545555455555955555555a59959969595a59a59' +
	'9aa5a5515545555454555955555555a59959955595a59a599aa5a5515545555454555555555555a59959955595a59a599aa5' +
	'a5515545555454555555555555a59959955595a59a599aa5a5515545555454555555555555a55955955595a59a599aa5a551' +
	'5545455454515555555555a55955955595a59a5996a5a5514545455454515545555555a55955955595a59a59969595504545' +
	'455450515545555555655955955555a59959969595504504455450515545555455555955555555a599599695955045044550' +
	'50515545555454555555555555a59959955595504504455050515545555454555555555555a5995995559550450445505051' +
	'5545555454555555555555a55955955595504504455050515545555454555555555555a55955955595504504455050514545' +
	'455454515555555555a55955955595504504415050504545455454515545555555a559559555955044044140405045044554' +
	'5051554555555565595555555550440441404050450445545051554555555555555555555550440441404050450445505051' +
	'5545555455555555555555504404400040504504455050515545555454555555555555504404400040504504455050515545' +
	'5554545555555555555004004000405045044550505145454554545555555555555004004000405045044150505145454554' +
	'5451554555555550040040004050450441505050450545545451554555555550040040004050440441405050450445545051' +
	'5545555555500040000000050440441404050450445545051554555555500000000000050440441404050450445505051554' +
	'5555455000000000000504404400040504504455050515545555454000000000000504400400040504504455050515545555' +
	'4545555555555'

const TIAN_GAN : string[] = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸']
const DI_ZHI : string[] = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥']
const ZODIAC_ANIMALS : string[] = ['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪']

const LUNAR_MONTH_NAMES : string[] = [
	'正月', '二月', '三月', '四月', '五月', '六月',
	'七月', '八月', '九月', '十月', '冬月', '腊月'
]

const LUNAR_DAY_DIGITS : string[] = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十']

const LUNAR_FESTIVALS : Record<string, string> = {
	'1-1': '春节',
	'1-15': '元宵',
	'2-2': '龙抬头',
	'5-5': '端午',
	'7-7': '七夕',
	'7-15': '中元',
	'8-15': '中秋',
	'9-9': '重阳',
	'12-8': '腊八',
	'12-23': '小年'
}

const SOLAR_FESTIVALS : Record<string, string> = {
	'1-1': '元旦',
	'2-14': '情人节',
	'3-8': '妇女节',
	'3-12': '植树节',
	'4-1': '愚人节',
	'5-1': '劳动节',
	'5-4': '青年节',
	'6-1': '儿童节',
	'7-1': '建党节',
	'8-1': '建军节',
	'9-10': '教师节',
	'10-1': '国庆节',
	'12-25': '圣诞节'
}

/** 1900-01-31 对应的 UTC 天数偏移：Math.floor(Date.UTC(1900, 0, 31) / 86400000) */
const BASE_UTC_DAY = -25537

/** 惰性构建的 1900 - 2101 农历年累计天数表（用于二分定位，单次查找 ≤ 8 步） */
let yearDayOffsets : number[] | null = null

function getLunarYearDays(info : number) : number {
	let sum = 348
	for (let bit = 0x8000; bit > 0x0008; bit >>= 1) {
		if ((info & bit) != 0) sum++
	}
	if ((info & 0x000f) != 0) {
		sum += (info & 0x10000) != 0 ? 30 : 29
	}
	return sum
}

function getYearDayOffsets() : number[] {
	if (yearDayOffsets != null) return yearDayOffsets
	const arr : number[] = [0]
	let total = 0
	for (let i = 0; i < LUNAR_INFO.length; i++) {
		total += getLunarYearDays(LUNAR_INFO[i])
		arr.push(total)
	}
	yearDayOffsets = arr
	return arr
}

function getSolarMonthDays(year : number, month : number) : number {
	if (month == 2) {
		return (year % 4 == 0 && year % 100 != 0) || year % 400 == 0 ? 29 : 28
	}
	if (month == 4 || month == 6 || month == 9 || month == 11) return 30
	return 31
}

function parseHexNibble(ch : number) : number {
	if (ch >= 48 && ch <= 57) return ch - 48
	if (ch >= 97 && ch <= 102) return ch - 87
	if (ch >= 65 && ch <= 70) return ch - 55
	return 0
}

/** 格式化农历月份中文名（如 "正月"、"闰六月"、"冬月"、"腊月"） */
export function formatLunarMonth(lunarMonth : number, isLeapMonth : boolean = false) : string {
	const base = LUNAR_MONTH_NAMES[lunarMonth - 1]
	if (base == null) return ''
	return isLeapMonth ? '闰' + base : base
}

/** 格式化农历日中文名（如 "初一"、"初十"、"十一"、"二十"、"廿五"、"三十"） */
export function formatLunarDay(lunarDay : number) : string {
	if (lunarDay < 1 || lunarDay > 30) return ''
	if (lunarDay == 10) return '初十'
	if (lunarDay == 20) return '二十'
	if (lunarDay == 30) return '三十'
	if (lunarDay < 10) return '初' + LUNAR_DAY_DIGITS[lunarDay]
	if (lunarDay < 20) return '十' + LUNAR_DAY_DIGITS[lunarDay - 10]
	return '廿' + LUNAR_DAY_DIGITS[lunarDay - 20]
}

/** 计算指定农历年的天干地支纪年（如 2026 -> "丙午"） */
export function getLunarYearGanZhi(lunarYear : number) : string {
	const ganIdx = ((lunarYear - 4) % 10 + 10) % 10
	const zhiIdx = ((lunarYear - 4) % 12 + 12) % 12
	return TIAN_GAN[ganIdx] + DI_ZHI[zhiIdx]
}

/** 计算指定农历年的生肖（如 2026 -> "马"） */
export function getLunarYearZodiac(lunarYear : number) : string {
	const idx = ((lunarYear - 4) % 12 + 12) % 12
	return ZODIAC_ANIMALS[idx]
}

/** 查询指定公历日期的二十四节气（1900 - 2100），非节气日返回 "" */
export function getSolarTerm(year : number, month : number, day : number) : string {
	if (year < LUNAR_MIN_YEAR || year > LUNAR_MAX_YEAR || month < 1 || month > 12) {
		return ''
	}
	const pos = (year - LUNAR_MIN_YEAR) * 12 + (month - 1)
	const nibble = parseHexNibble(SOLAR_TERM_HEX.charCodeAt(pos))
	const idx0 = (month - 1) * 2
	const idx1 = idx0 + 1
	const day0 = SOLAR_TERM_BASE_DAYS[idx0] + ((nibble >> 2) & 3)
	if (day == day0) return SOLAR_TERM_NAMES[idx0]
	const day1 = SOLAR_TERM_BASE_DAYS[idx1] + (nibble & 3)
	if (day == day1) return SOLAR_TERM_NAMES[idx1]
	return ''
}

/** 查询公历常见节日（如 "元旦"、"劳动节"、"国庆节"），无则返回 "" */
export function getSolarFestival(month : number, day : number) : string {
	const hit = SOLAR_FESTIVALS[`${month}-${day}`]
	return hit != null ? hit : ''
}

/** 查询农历传统节日（自动按腊月实际 29/30 天判定除夕，闰月不计节日） */
export function getLunarFestival(
	lunarMonth : number,
	lunarDay : number,
	isLeapMonth : boolean = false,
	monthDays : number = 30
) : string {
	if (isLeapMonth) return ''
	if (lunarMonth == 12 && lunarDay == monthDays) return '除夕'
	const hit = LUNAR_FESTIVALS[`${lunarMonth}-${lunarDay}`]
	return hit != null ? hit : ''
}

/**
 * 将公历年月日转换为完整农历信息（支持 1900-01-01 至 2100-12-31，非法日期或越界返回 null）
 */
export function solarToLunar(year : number, month : number, day : number) : LunarDate | null {
	if (
		!isFinite(year) ||
		!isFinite(month) ||
		!isFinite(day) ||
		year < LUNAR_MIN_YEAR ||
		year > LUNAR_MAX_YEAR ||
		month < 1 ||
		month > 12 ||
		day < 1
	) {
		return null
	}
	const y = Math.floor(year)
	const m = Math.floor(month)
	const d = Math.floor(day)
	if (d > getSolarMonthDays(y, m)) return null

	const utcDay = Math.floor(Date.UTC(y, m - 1, d) / 86400000)
	let offset = utcDay - BASE_UTC_DAY

	let lunarYear = 0
	let lunarMonth = 0
	let lunarDay = 0
	let isLeapMonth = false
	let monthDays = 30

	if (offset < 0) {
		// 1900-01-01 至 1900-01-30 对应农历 1899 年（己亥年）腊月初一至腊月三十（30 天大月）
		lunarYear = 1899
		lunarMonth = 12
		lunarDay = 31 + offset
		isLeapMonth = false
		monthDays = 30
	} else {
		const offsets = getYearDayOffsets()
		if (offset >= offsets[LUNAR_INFO.length]) return null

		// 二分查找所在农历年
		let lo = 0
		let hi = LUNAR_INFO.length - 1
		while (lo < hi) {
			const mid = (lo + hi + 1) >> 1
			if (offsets[mid] <= offset) lo = mid
			else hi = mid - 1
		}
		lunarYear = LUNAR_MIN_YEAR + lo
		offset -= offsets[lo]

		const info = LUNAR_INFO[lo]
		const leapMonth = info & 0x000f

		for (let lm = 1; lm <= 12; lm++) {
			const curDays = (info & (0x8000 >> (lm - 1))) != 0 ? 30 : 29
			if (offset < curDays) {
				lunarMonth = lm
				lunarDay = offset + 1
				isLeapMonth = false
				monthDays = curDays
				break
			}
			offset -= curDays

			if (leapMonth > 0 && lm == leapMonth) {
				const leapDays = (info & 0x10000) != 0 ? 30 : 29
				if (offset < leapDays) {
					lunarMonth = lm
					lunarDay = offset + 1
					isLeapMonth = true
					monthDays = leapDays
					break
				}
				offset -= leapDays
			}
		}
	}

	const monthText = formatLunarMonth(lunarMonth, isLeapMonth)
	const dayText = formatLunarDay(lunarDay)
	const solarTerm = getSolarTerm(y, m, d)
	const lunarFestival = getLunarFestival(lunarMonth, lunarDay, isLeapMonth, monthDays)
	const solarFestival = getSolarFestival(m, d)
	const festival = lunarFestival != '' ? lunarFestival : (solarFestival != '' ? solarFestival : solarTerm)
	const displayText = festival != '' ? festival : (lunarDay == 1 ? monthText : dayText)

	return {
		solarYear: y,
		solarMonth: m,
		solarDay: d,
		lunarYear,
		lunarMonth,
		lunarDay,
		isLeapMonth,
		monthDays,
		monthText,
		dayText,
		fullText: monthText + dayText,
		ganZhiYear: getLunarYearGanZhi(lunarYear),
		zodiac: getLunarYearZodiac(lunarYear),
		solarTerm,
		lunarFestival,
		solarFestival,
		festival,
		displayText,
		isFestival: festival != ''
	}
}

/**
 * 获取日历单元格推荐的农历短文案与节日高亮状态
 */
export function getLunarDayLabel(
	year : number,
	month : number,
	day : number,
	showFestival : boolean = true
) : LunarDayLabel {
	const lunar = solarToLunar(year, month, day)
	if (lunar == null) {
		return { text: '', isFestival: false, lunar: null }
	}
	if (showFestival && lunar.festival != '') {
		return { text: lunar.festival, isFestival: true, lunar }
	}
	return {
		text: lunar.lunarDay == 1 ? lunar.monthText : lunar.dayText,
		isFestival: false,
		lunar
	}
}
