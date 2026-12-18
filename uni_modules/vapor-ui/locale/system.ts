/**
 * vapor-ui 跨端系统语言检测与跟随
 *
 * - 独立模块，未调用时可被完整 Tree-Shaking 移除；
 * - 通过条件编译隔离各端 API 差异（Web / 微信 / 支付宝小程序支持 uni.getLocale / uni.onLocaleChange，
 *   App 端走 uni.getAppBaseInfo / uni.getDeviceInfo）；
 * - 不默认引入其他语言包，避免给纯中文项目增加构建体积。
 */

import {
	addLocale,
	getFallbackLocale,
	hasLocale,
	normalizeLocale,
	setFallbackLocale,
	setLocale
} from './core'
import type { PartialLocaleMessages } from './types'

export type FollowSystemLocaleOptions = {
	/** 当系统语言未命中已注册语言包时的回退语言（默认使用当前 fallbackLocale，即 zh-Hans） */
	fallback? : string
	/** 是否在支持动态监听的平台（Web / 微信 / 支付宝小程序）自动订阅 uni.onLocaleChange，默认 true */
	watch? : boolean
}

function readRawSystemLocale() : string {
	// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
	try {
		if (typeof uni != 'undefined' && uni != null && typeof (uni as any).getLocale == 'function') {
			const val = (uni as any).getLocale()
			if (typeof val == 'string' && val.trim() != '') {
				return val.trim()
			}
		}
	} catch {}
	// #endif

	try {
		if (typeof uni != 'undefined' && uni != null && typeof (uni as any).getAppBaseInfo == 'function') {
			const appInfo = (uni as any).getAppBaseInfo()
			if (appInfo != null) {
				if (typeof appInfo.appLanguage == 'string' && appInfo.appLanguage.trim() != '') {
					return appInfo.appLanguage.trim()
				}
				if (typeof appInfo.hostLanguage == 'string' && appInfo.hostLanguage.trim() != '') {
					return appInfo.hostLanguage.trim()
				}
			}
		}
	} catch {}

	try {
		if (typeof uni != 'undefined' && uni != null && typeof (uni as any).getDeviceInfo == 'function') {
			const deviceInfo = (uni as any).getDeviceInfo()
			if (deviceInfo != null && typeof deviceInfo.osLanguage == 'string' && deviceInfo.osLanguage.trim() != '') {
				return deviceInfo.osLanguage.trim()
			}
		}
	} catch {}

	// #ifdef WEB
	try {
		if (typeof navigator != 'undefined' && navigator != null && typeof navigator.language == 'string' && navigator.language.trim() != '') {
			return navigator.language.trim()
		}
	} catch {}
	// #endif

	return ''
}

/**
 * 跨端读取当前系统/宿主语言并规范化为 BCP 47 标签（如 zh-Hans / zh-Hant / en）；
 * 若运行环境无法读取系统语言，回退至当前 fallbackLocale。
 */
export function getSystemLocale() : string {
	const raw = readRawSystemLocale()
	if (raw == '') {
		return getFallbackLocale()
	}
	return normalizeLocale(raw)
}

function applyLocaleIfRegistered(raw? : string) : string {
	const candidate = raw != null && raw.trim() != '' ? normalizeLocale(raw) : getSystemLocale()
	if (hasLocale(candidate)) {
		return setLocale(candidate)
	}
	return setLocale(getFallbackLocale())
}

/**
 * 手动将组件库语言同步一次到当前系统语言（适用于 App 端在 App.uvue onShow 中响应系统语言变化）。
 * 仅当系统语言已注册对应语言包时切换，否则静默回退到 fallbackLocale。
 */
export function syncSystemLocale() : string {
	return applyLocaleIfRegistered()
}

// uni.onLocaleChange 无退订 API，模块内只注册一次原生回调，通过活动回调引用支持停止与重复调用去重
let nativeWatcherBound : boolean = false
let activeLocaleChangeHandler : ((locale : string) => void) | null = null

function bindNativeLocaleChange() : void {
	if (nativeWatcherBound) {
		return
	}
	// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
	try {
		if (typeof uni != 'undefined' && uni != null && typeof (uni as any).onLocaleChange == 'function') {
			nativeWatcherBound = true
			;(uni as any).onLocaleChange((res : any) => {
				if (activeLocaleChangeHandler == null) {
					return
				}
				const next = res != null && typeof res.locale == 'string' ? res.locale : ''
				activeLocaleChangeHandler(next)
			})
		}
	} catch {}
	// #endif
}

/**
 * 一键跟随系统语言：
 * 1. 可选批量注册按需导入的语言包（如 `{ en }`），不传入则仅匹配已注册语种；
 * 2. 立即同步一次当前系统语言，命中已注册语言包则切换，未命中则静默回退至 fallback；
 * 3. 在 Web / 微信 / 支付宝小程序上自动监听 uni.onLocaleChange 实时跟随；
 * 4. 返回停止跟随的函数。
 *
 * 示例：
 *   import { followSystemLocale } from '@/uni_modules/vapor-ui/locale'
 *   import en from '@/uni_modules/vapor-ui/locale/lang/en'
 *   followSystemLocale({ en })
 */
export function followSystemLocale(
	locales? : Record<string, PartialLocaleMessages>,
	options? : FollowSystemLocaleOptions
) : () => void {
	if (locales != null) {
		const keys = Object.keys(locales)
		for (let i = 0; i < keys.length; i++) {
			const key = keys[i]
			const bag = locales[key]
			if (bag != null) {
				addLocale(key, bag)
			}
		}
	}

	if (options != null && options.fallback != null && options.fallback.trim() != '') {
		setFallbackLocale(options.fallback)
	}

	applyLocaleIfRegistered()

	const shouldWatch = options == null || options.watch !== false
	if (!shouldWatch) {
		activeLocaleChangeHandler = null
		return () => {}
	}

	const handler = (nextLocale : string) => {
		applyLocaleIfRegistered(nextLocale)
	}
	activeLocaleChangeHandler = handler
	bindNativeLocaleChange()

	return () => {
		if (activeLocaleChangeHandler === handler) {
			activeLocaleChangeHandler = null
		}
	}
}
