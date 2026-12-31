/**
 * vapor-ui 国际化纯 TS 核心（零框架依赖）
 *
 * - 供纯工具模块（form / request / datetime-logic 等）及 Vue 响应式适配层（./index.ts）共用；
 * - 默认仅内置简体中文（zh-Hans），其余语言包按需导入，配合 Tree-Shaking 不增加额外包体积；
 * - 所有语言包读写均做深拷贝，不污染外部传入或默认导出的语言包对象。
 */

import { zhHans } from './lang/zh-Hans'
import type {
	LocaleChangeListener,
	LocaleMessages,
	LocaleParams,
	PartialLocaleMessages
} from './types'

const FORBIDDEN_KEYS : Record<string, boolean> = {
	__proto__: true,
	constructor: true,
	prototype: true
}

const DEFAULT_LOCALE = 'zh-Hans'

function isPlainObject(value : unknown) : value is Record<string, any> {
	return value != null && typeof value == 'object' && !Array.isArray(value)
}

function deepClone<T>(source : T) : T {
	if (!isPlainObject(source)) {
		return source
	}
	const out : Record<string, any> = {}
	const keys = Object.keys(source)
	for (let i = 0; i < keys.length; i++) {
		const key = keys[i]
		if (FORBIDDEN_KEYS[key] == true) {
			continue
		}
		out[key] = deepClone(source[key])
	}
	return out as T
}

function deepMerge(target : Record<string, any>, source : Record<string, any>) : Record<string, any> {
	const result = deepClone(target)
	const keys = Object.keys(source)
	for (let i = 0; i < keys.length; i++) {
		const key = keys[i]
		if (FORBIDDEN_KEYS[key] == true) {
			continue
		}
		const incoming = source[key]
		if (incoming === undefined) {
			continue
		}
		if (isPlainObject(incoming) && isPlainObject(result[key])) {
			result[key] = deepMerge(result[key], incoming)
		} else {
			result[key] = deepClone(incoming)
		}
	}
	return result
}

/**
 * 规范化 BCP 47 语言标签：
 * - 统一把 `_` 转为 `-` 并去除首尾空白；
 * - 将常见中文/英文地区变体归一到标准标签（如 zh-CN / zh_CN / zh -> zh-Hans，zh-TW / zh-HK -> zh-Hant，en-US -> en）；
 * - 其他语言保持 `ll` 或 `ll-CC` 规范大小写格式。
 */
export function normalizeLocale(raw : string | null | undefined) : string {
	if (raw == null) {
		return DEFAULT_LOCALE
	}
	const trimmed = String(raw).trim().replace(/_/g, '-')
	if (trimmed == '') {
		return DEFAULT_LOCALE
	}
	const lower = trimmed.toLowerCase()
	if (
		lower == 'zh' ||
		lower == 'zh-cn' ||
		lower == 'zh-sg' ||
		lower == 'zh-hans' ||
		lower.indexOf('zh-hans-') == 0
	) {
		return 'zh-Hans'
	}
	if (
		lower == 'zh-tw' ||
		lower == 'zh-hk' ||
		lower == 'zh-mo' ||
		lower == 'zh-hant' ||
		lower.indexOf('zh-hant-') == 0
	) {
		return 'zh-Hant'
	}
	if (lower == 'en' || lower.indexOf('en-') == 0) {
		return 'en'
	}
	const parts = lower.split('-')
	const formatted : string[] = []
	for (let i = 0; i < parts.length; i++) {
		const seg = parts[i]
		if (seg == '') {
			continue
		}
		if (i == 0) {
			formatted.push(seg)
		} else if (seg.length == 4) {
			formatted.push(seg.charAt(0).toUpperCase() + seg.slice(1))
		} else if (seg.length == 2) {
			formatted.push(seg.toUpperCase())
		} else {
			formatted.push(seg)
		}
	}
	return formatted.length > 0 ? formatted.join('-') : DEFAULT_LOCALE
}

/**
 * 解析语言键用于注册表查找：
 * 优先匹配已注册的精确键（如用户显式注册了 zh-TW 或 en-GB），其次匹配规范化标签。
 */
function findRegisteredKey(raw : string, exactOnly : boolean = false) : string | null {
	const cleaned = raw.trim().replace(/_/g, '-')
	if (cleaned == '') {
		return null
	}
	const lower = cleaned.toLowerCase()
	const registered = Object.keys(getRegistry())
	for (let i = 0; i < registered.length; i++) {
		if (registered[i].toLowerCase() == lower) {
			return registered[i]
		}
	}
	if (exactOnly) {
		return null
	}
	const normalized = normalizeLocale(cleaned)
	for (let i = 0; i < registered.length; i++) {
		if (registered[i].toLowerCase() == normalized.toLowerCase()) {
			return registered[i]
		}
	}
	const primary = cleaned.split('-')[0].toLowerCase()
	if (primary != '' && primary != lower) {
		for (let i = 0; i < registered.length; i++) {
			if (registered[i].toLowerCase() == primary) {
				return registered[i]
			}
		}
	}
	return null
}

/** 内部语言包注册表：默认内置简体中文（惰性初始化，避免模块加载期产生副作用阻塞 Tree-Shaking） */
let registry : Record<string, Record<string, any>> | null = null

function getRegistry() : Record<string, Record<string, any>> {
	if (registry == null) {
		registry = {
			[DEFAULT_LOCALE]: deepClone(zhHans)
		}
	}
	return registry
}

let currentLocale : string = DEFAULT_LOCALE
let fallbackLocale : string = DEFAULT_LOCALE
const listeners : LocaleChangeListener[] = []

function notifyListeners() : void {
	const snapshot = listeners.slice()
	for (let i = 0; i < snapshot.length; i++) {
		try {
			snapshot[i](currentLocale)
		} catch (e) {
			console.error('[vapor-ui/locale] listener error:', e)
		}
	}
}

function readByPath(obj : Record<string, any> | null | undefined, path : string) : string | null {
	if (obj == null || path == '') {
		return null
	}
	const segments = path.split('.')
	let cursor : any = obj
	for (let i = 0; i < segments.length; i++) {
		const seg = segments[i]
		if (seg == '' || FORBIDDEN_KEYS[seg] == true || !isPlainObject(cursor)) {
			return null
		}
		if (!Object.prototype.hasOwnProperty.call(cursor, seg)) {
			return null
		}
		cursor = cursor[seg]
	}
	return typeof cursor == 'string' ? cursor : null
}

function interpolate(template : string, params? : LocaleParams) : string {
	if (params == null) {
		return template
	}
	return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (match : string, key : string) => {
		if (!Object.prototype.hasOwnProperty.call(params, key)) {
			return match
		}
		const val = params[key]
		if (val === undefined || val === null) {
			return match
		}
		return String(val)
	})
}

/** 获取当前生效的语言标签 */
export function getLocale() : string {
	return currentLocale
}

/** 判断指定语言（支持别名与 BCP 47 变体）是否已注册语言包 */
export function hasLocale(lang : string) : boolean {
	if (lang == null || String(lang).trim() == '') {
		return false
	}
	return findRegisteredKey(String(lang)) != null
}

/** 获取当前回退语言标签 */
export function getFallbackLocale() : string {
	return fallbackLocale
}

/** 设置回退语言标签（词条缺失时按此语言兜底，默认 zh-Hans） */
export function setFallbackLocale(lang : string) : string {
	const resolved = findRegisteredKey(lang) ?? normalizeLocale(lang)
	fallbackLocale = resolved
	notifyListeners()
	return fallbackLocale
}

/**
 * 注册或合并指定语言的词条（支持全量注册新语种，或对已有语种局部覆写单个组件文案）。
 *
 * 示例：
 *   addLocale('en', en)
 *   addLocale('zh-Hans', { modal: { confirm: '好的' } })
 */
export function addLocale(lang : string, messages : PartialLocaleMessages) : string {
	const cleaned = String(lang).trim().replace(/_/g, '-')
	if (cleaned == '' || !isPlainObject(messages)) {
		return currentLocale
	}
	const reg = getRegistry()
	const existing = findRegisteredKey(cleaned, true)
	const targetKey = existing ?? normalizeLocale(cleaned)
	const base = reg[targetKey] != null ? reg[targetKey] : {}
	reg[targetKey] = deepMerge(base, messages)
	notifyListeners()
	return targetKey
}

/**
 * 切换当前语言；可选同时传入语言包或局部覆盖词条。
 *
 * 示例：
 *   import en from '@/uni_modules/vapor-ui/locale/lang/en'
 *   setLocale('en', en)
 *   setLocale('zh-Hans')
 */
export function setLocale(lang : string, messages? : PartialLocaleMessages) : string {
	const cleaned = String(lang).trim().replace(/_/g, '-')
	if (cleaned == '') {
		return currentLocale
	}
	const reg = getRegistry()
	let targetKey : string
	if (messages != null && isPlainObject(messages)) {
		const existing = findRegisteredKey(cleaned, true)
		targetKey = existing ?? normalizeLocale(cleaned)
		const base = reg[targetKey] != null ? reg[targetKey] : {}
		reg[targetKey] = deepMerge(base, messages)
	} else {
		const matched = findRegisteredKey(cleaned)
		targetKey = matched ?? normalizeLocale(cleaned)
		if (reg[targetKey] == null) {
			console.warn(
				'[vapor-ui/locale] 未找到语言包 "' +
					targetKey +
					'"，将回退至 "' +
					fallbackLocale +
					'"。请先通过 setLocale(lang, messages) 或 addLocale(lang, messages) 注册语言包。'
			)
		}
	}
	currentLocale = targetKey
	notifyListeners()
	return currentLocale
}

/** 读取指定语言（默认当前语言）的词条快照（与回退语言合并后的深拷贝） */
export function getLocaleMessages(lang? : string) : LocaleMessages {
	const reg = getRegistry()
	const key = lang != null && lang.trim() != '' ? (findRegisteredKey(lang) ?? normalizeLocale(lang)) : currentLocale
	const fallbackBag = reg[fallbackLocale] ?? reg[DEFAULT_LOCALE] ?? {}
	const targetBag = reg[key]
	if (targetBag == null || key == fallbackLocale) {
		return deepClone(fallbackBag) as LocaleMessages
	}
	return deepMerge(fallbackBag, targetBag) as LocaleMessages
}

/**
 * 根据点路径翻译词条并执行 `{var}` 占位符插值。
 * 查找顺序：当前语言 → 当前语言规范化/主语种 → 回退语言 → 默认语言 → 原 path。
 */
export function t(path : string, params? : LocaleParams) : string {
	const reg = getRegistry()
	let template : string | null = null
	const activeBag = reg[currentLocale]
	if (activeBag != null) {
		template = readByPath(activeBag, path)
	}
	if (template == null) {
		const matchedKey = findRegisteredKey(currentLocale)
		if (matchedKey != null && matchedKey != currentLocale && reg[matchedKey] != null) {
			template = readByPath(reg[matchedKey], path)
		}
	}
	if (template == null && fallbackLocale != currentLocale && reg[fallbackLocale] != null) {
		template = readByPath(reg[fallbackLocale], path)
	}
	if (template == null && DEFAULT_LOCALE != currentLocale && DEFAULT_LOCALE != fallbackLocale && reg[DEFAULT_LOCALE] != null) {
		template = readByPath(reg[DEFAULT_LOCALE], path)
	}
	if (template == null) {
		return path
	}
	return interpolate(template, params)
}

/** 订阅语言或词条变更，返回取消订阅函数 */
export function subscribeLocale(listener : LocaleChangeListener) : () => void {
	listeners.push(listener)
	return () => {
		const idx = listeners.indexOf(listener)
		if (idx >= 0) {
			listeners.splice(idx, 1)
		}
	}
}

/**
 * 重置语言状态为默认简体中文并恢复内置默认词条（主要用于单元测试隔离）
 */
export function resetLocale() : void {
	registry = null
	currentLocale = DEFAULT_LOCALE
	fallbackLocale = DEFAULT_LOCALE
	notifyListeners()
}
