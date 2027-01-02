/**
 * vp-code 短信验证码倒计时纯逻辑模块
 *
 * 抽离秒数归一化、文案模板格式化、持久化时间戳读写、剩余秒数计算与异步前置拦截，
 * 不依赖 Vue 与平台视图，便于单元测试与跨端复用。
 */

import { clampInt, resolveEnum } from '../../utils/style'
import type {
	CodeBeforeSend,
	CodeSize,
	CodeStatus,
	CodeStorageAdapter,
	CodeType,
	CodeVariant
} from './types'

export const DEFAULT_CODE_SECONDS = 60
export const MIN_CODE_SECONDS = 1
export const MAX_CODE_SECONDS = 86400
export const CODE_STORAGE_PREFIX = 'vp_code_end_'

const CODE_VARIANTS : readonly CodeVariant[] = ['text', 'plain', 'soft', 'solid']
const CODE_TYPES : readonly CodeType[] = ['primary', 'success', 'warning', 'danger', 'info']
const CODE_SIZES : readonly CodeSize[] = ['mini', 'small', 'medium', 'large']

export function resolveCodeVariant(raw : any) : CodeVariant {
	return resolveEnum<CodeVariant>(raw, CODE_VARIANTS, 'text')
}

export function resolveCodeType(raw : any) : CodeType {
	return resolveEnum<CodeType>(raw, CODE_TYPES, 'primary')
}

export function resolveCodeSize(raw : any) : CodeSize {
	return resolveEnum<CodeSize>(raw, CODE_SIZES, 'medium')
}

export function normalizeCodeSeconds(raw : any, fallback : number = DEFAULT_CODE_SECONDS) : number {
	return clampInt(raw, MIN_CODE_SECONDS, MAX_CODE_SECONDS, fallback, 'floor')
}

/**
 * 格式化倒计时模板文案：
 *   - 优先替换 `{seconds}`、`{x}`、`{X}` 占位符；
 *   - 若未含花括号占位符且存在大写 `X`（兼容传统 `X秒重新获取` 习惯），则替换 `X`。
 */
export function formatCodeChangeText(template : string, seconds : number) : string {
	const text = typeof template == 'string' ? template : ''
	const safeSec = Math.max(0, Math.floor(isFinite(seconds) ? seconds : 0))
	if (text == '') {
		return `${safeSec}s`
	}
	if (/\{(?:seconds|x)\}/i.test(text)) {
		return text.replace(/\{(?:seconds|x)\}/gi, String(safeSec))
	}
	if (text.indexOf('X') >= 0) {
		return text.replace(/X/g, String(safeSec))
	}
	return text
}

/** 根据截止时间戳与当前时刻计算向上取整的剩余秒数 */
export function computeRemainingSeconds(endAt : number, now : number) : number {
	if (!isFinite(endAt) || !isFinite(now) || endAt <= now) {
		return 0
	}
	return Math.ceil((endAt - now) / 1000)
}

/** 构造持久化存储键名 */
export function buildCodeStorageKey(uniqueKey : string | null | undefined) : string {
	const clean = typeof uniqueKey == 'string' ? uniqueKey.trim() : ''
	return CODE_STORAGE_PREFIX + (clean != '' ? clean : 'default')
}

function defaultStorageAdapter() : CodeStorageAdapter {
	return {
		get(key : string) : any {
			try {
				if (typeof uni != 'undefined' && typeof uni.getStorageSync == 'function') {
					return uni.getStorageSync(key)
				}
			} catch {}
			try {
				if (typeof localStorage != 'undefined') {
					return localStorage.getItem(key)
				}
			} catch {}
			return null
		},
		set(key : string, value : number) : void {
			try {
				if (typeof uni != 'undefined' && typeof uni.setStorageSync == 'function') {
					uni.setStorageSync(key, String(value))
					return
				}
			} catch {}
			try {
				if (typeof localStorage != 'undefined') {
					localStorage.setItem(key, String(value))
				}
			} catch {}
		},
		remove(key : string) : void {
			try {
				if (typeof uni != 'undefined' && typeof uni.removeStorageSync == 'function') {
					uni.removeStorageSync(key)
					return
				}
			} catch {}
			try {
				if (typeof localStorage != 'undefined') {
					localStorage.removeItem(key)
				}
			} catch {}
		}
	}
}

/** 读取未过期的本地持久化截止时间戳；过期或非法时自动清理并返回 0 */
export function readPersistedEndAt(
	uniqueKey : string | null | undefined,
	now : number = Date.now(),
	adapter? : CodeStorageAdapter
) : number {
	const store = adapter != null ? adapter : defaultStorageAdapter()
	const key = buildCodeStorageKey(uniqueKey)
	try {
		const raw = store.get(key)
		if (raw == null || raw === '') {
			return 0
		}
		const endAt = typeof raw == 'number' ? raw : Number(String(raw).trim())
		if (!isFinite(endAt) || endAt <= now) {
			store.remove(key)
			return 0
		}
		return endAt
	} catch {
		return 0
	}
}

/** 写入倒计时截止时间戳 */
export function writePersistedEndAt(
	uniqueKey : string | null | undefined,
	endAt : number,
	adapter? : CodeStorageAdapter
) : void {
	const store = adapter != null ? adapter : defaultStorageAdapter()
	const key = buildCodeStorageKey(uniqueKey)
	try {
		if (isFinite(endAt) && endAt > 0) {
			store.set(key, Math.floor(endAt))
		} else {
			store.remove(key)
		}
	} catch {}
}

/** 清除本地持久化截止时间戳 */
export function clearPersistedEndAt(
	uniqueKey : string | null | undefined,
	adapter? : CodeStorageAdapter
) : void {
	const store = adapter != null ? adapter : defaultStorageAdapter()
	const key = buildCodeStorageKey(uniqueKey)
	try {
		store.remove(key)
	} catch {}
}

export type ResolveCodeTextOptions = {
	status : CodeStatus
	seconds : number
	startText : string
	changeText : string
	endText : string
	loadingText : string
	fallbackStart : string
	fallbackChange : string
	fallbackEnd : string
	fallbackLoading : string
}

/** 根据当前状态与自定义/国际化文案解析展示文本 */
export function resolveCodeDisplayText(options : ResolveCodeTextOptions) : string {
	const pick = (custom : string, fallback : string) : string => {
		const clean = typeof custom == 'string' ? custom.trim() : ''
		return clean != '' ? clean : fallback
	}
	if (options.status == 'loading') {
		return pick(options.loadingText, options.fallbackLoading)
	}
	if (options.status == 'counting') {
		const tpl = pick(options.changeText, options.fallbackChange)
		return formatCodeChangeText(tpl, options.seconds)
	}
	if (options.status == 'reacquire') {
		return pick(options.endText, options.fallbackEnd)
	}
	return pick(options.startText, options.fallbackStart)
}

/** 安全执行同步或异步前置发送钩子：返回 false 或抛出/reject 均视为拦截 */
export function runCodeBeforeSend(beforeSend? : CodeBeforeSend | null) : Promise<boolean> {
	if (typeof beforeSend != 'function') {
		return Promise.resolve(true)
	}
	try {
		const ret = beforeSend()
		if (ret != null && typeof (ret as any).then == 'function') {
			return (ret as Promise<boolean | void>)
				.then((val) => val !== false)
				.catch(() => false)
		}
		return Promise.resolve(ret !== false)
	} catch {
		return Promise.resolve(false)
	}
}
