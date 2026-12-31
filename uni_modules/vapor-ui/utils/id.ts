/**
 * vapor-ui 随机 ID 工具
 *
 * 说明：
 *   - createId 由「随机串 + 自增序号」组成，同一毫秒内连续生成也不会重复；
 *   - length 控制生成 ID 的位数（不含前缀），短 ID 会退化为计数器低位；
 *   - idCase 控制生成部分的字母大小写，默认全小写；
 *   - 基于 Math.random，不是加密安全随机数，仅适合列表 key、临时节点 id 等场景；
 *   - 不依赖 crypto / DOM，Web 与 App 三端行为一致。
 */

/** ID 字母大小写：lower 全小写，upper 全大写 */
export type IdCase = 'lower' | 'upper'

/** 计数器固定宽度（base36 4 位，约 168 万个取值） */
const COUNTER_WIDTH = 4
const MAX_COUNTER = 1679616
const MAX_LENGTH = 128

/** 自增序号，惰性随机初值避免重启后短 ID 冷启动撞车，同时保持模块顶层无副作用 */
let idCounter = -1

/** 生成指定长度的 base36 随机串 */
function randomChunk(length : number) : string {
	let text = ''
	while (text.length < length) {
		const chunk = Math.random().toString(36).slice(2)
		text += chunk.length > 0 ? chunk : '0'
	}
	return text.slice(0, length)
}

/** 左侧补 0 到指定宽度 */
function padStart(text : string, width : number) : string {
	let result = text
	while (result.length < width) {
		result = '0' + result
	}
	return result
}

/**
 * 生成随机 ID
 *
 * @param prefix 前缀，默认空串，保持传入时的大小写
 * @param length 生成 ID 的位数（不含前缀），默认 16，取值 1–128
 * @param idCase 生成部分的字母大小写，`lower` 全小写（默认）/ `upper` 全大写
 * @returns 例如 `3f9k2j1a8c3d9e2b`
 */
export function createId(prefix : string = '', length : number = 16, idCase : IdCase = 'lower') : string {
	const safePrefix = prefix != null ? String(prefix) : ''
	const size = typeof length == 'number' && isFinite(length) ? Math.min(MAX_LENGTH, Math.max(1, Math.floor(length))) : 16
	if (idCounter < 0) {
		idCounter = Math.floor(Math.random() * MAX_COUNTER)
	}
	idCounter = (idCounter + 1) % MAX_COUNTER
	const counter = padStart(idCounter.toString(36), COUNTER_WIDTH)

	let body = ''
	if (size <= COUNTER_WIDTH) {
		// 短 ID 取计数器低位：低位按自身周期循环，位数越短可用的不重复次数越少
		body = counter.slice(COUNTER_WIDTH - size)
	} else {
		// 随机串在前、计数器在后：既随机又能在同一毫秒内保持唯一
		body = randomChunk(size - COUNTER_WIDTH) + counter
	}

	return safePrefix + (idCase == 'upper' ? body.toUpperCase() : body)
}
