/**
 * vp-icon 自定义图标注册与解析中心
 *
 * 面向 uni-app x 蒸汽模式（无伪元素 + 样式隔离 2.0）设计，提供三条跨端扩展通道：
 *   1. 全局字体图标集注册：registerIconSet / registerIcons / registerIconfont
 *      支持 `prefix:name`（如 `biz:vip`）与默认命名空间扩充/覆盖，全库支持 icon 属性的组件直接生效；
 *   2. 图片图标通道：自动识别图片 URL / 静态路径 / data:image，并支持 registerImageIcons 注册浅/深色双图；
 *   3. 单次覆写通道：组件显式传 fontFamily / prefix 直接渲染外部字体（如 uni-icon 或页面 @font-face）。
 */

import { ref } from 'vue'
import { iconFontFamily, iconGlyphs } from '../components/vp-icon/icons'
import type {
	IconFontSource,
	IconFontSourcePlatformMap,
	IconGlyphInput,
	IconLoadFontResult,
	IconPlatform,
	IconSetOptions,
	IconfontJson,
	ImageIconInput,
	ParsedIconfontCssResult,
	ParsedIconfontResult,
	RegisterIconfontCssOptions,
	RegisterIconfontOptions,
	RegisterIconsOptions,
	ResolveIconOptions,
	ResolvedIcon
} from '../components/vp-icon/types'

export type {
	IconFontSource,
	IconFontSourcePlatformMap,
	IconGlyphInput,
	IconImageMode,
	IconLoadFontResult,
	IconPlatform,
	IconSetOptions,
	IconType,
	IconfontGlyphItem,
	IconfontJson,
	ImageIconInput,
	ParsedIconfontCssResult,
	ParsedIconfontResult,
	RegisterIconfontCssOptions,
	RegisterIconfontOptions,
	RegisterIconsOptions,
	ResolveIconOptions,
	ResolvedIcon
} from '../components/vp-icon/types'

type RegisteredIconSet = {
	prefix : string
	fontFamily : string
	glyphs : Map<string, string>
}

type RegisteredDefaultIcon = {
	glyph : string
	fontFamily : string
}

type RegisteredImageIcon = {
	light : string
	dark : string
}

const UNSAFE_KEYS = /*#__PURE__*/ new Set<string>(['__proto__', 'constructor', 'prototype'])

/** 注册表响应式版本号：增删图标集时递增，驱动已挂载的 vp-icon 与 hasIcon 自动刷新 */
export const iconRegistryVersion = /*#__PURE__*/ ref<number>(0)

/** 命名字体图标集（key = prefix） */
const iconSetRegistry = /*#__PURE__*/ new Map<string, RegisteredIconSet>()

/** 默认命名空间自定义字体图标（可扩充或覆盖内置图标名） */
const defaultIconRegistry = /*#__PURE__*/ new Map<string, RegisteredDefaultIcon>()

/** 命名图片图标（支持浅/深色双图） */
const imageIconRegistry = /*#__PURE__*/ new Map<string, RegisteredImageIcon>()

/** 已成功或加载中的字体源记录（key = fontFamily, value = 规范化后的 url(...) 字符串），避免重复调用 uni.loadFontFace */
const loadedFontSourceMap = /*#__PURE__*/ new Map<string, string>()

function isSafeKey(key : string) : boolean {
	return key != '' && !UNSAFE_KEYS.has(key)
}

function bumpRegistryVersion() : void {
	iconRegistryVersion.value += 1
}

function isValidUnicodeCodePoint(cp : number) : boolean {
	if (!Number.isInteger(cp) || cp < 1 || cp > 0x10ffff) {
		return false
	}
	// 排除 UTF-16 代理项区段
	if (cp >= 0xd800 && cp <= 0xdfff) {
		return false
	}
	return true
}

/**
 * 清洗并校验字体族名，阻止 CSS 注入字符
 */
export function sanitizeFontFamily(raw : string | null | undefined) : string {
	if (typeof raw != 'string') {
		return ''
	}
	let cleaned = raw.trim()
	if (cleaned == '') {
		return ''
	}
	if (
		(cleaned.startsWith("'") && cleaned.endsWith("'")) ||
		(cleaned.startsWith('"') && cleaned.endsWith('"'))
	) {
		cleaned = cleaned.slice(1, -1).trim()
	}
	if (cleaned == '') {
		return ''
	}
	// 禁止分号、花括号、引号、反斜杠与换行等 CSS 注入字符
	if (/[;{}'"\\\r\n\0]/.test(cleaned)) {
		return ''
	}
	return cleaned
}

/**
 * 将清洗后的字体族名格式化为可安全写入内联 style 的 font-family 值
 */
export function formatFontFamilyCss(family : string) : string {
	const safe = sanitizeFontFamily(family)
	if (safe == '') {
		return ''
	}
	// 含空格、非首字符符号或以数字开头时加单引号包裹
	if (/[\s,]/.test(safe) || /^[0-9]/.test(safe)) {
		return `'${safe}'`
	}
	return safe
}

/**
 * 归一化图标码点输入为可直接渲染进 <text> 的 Unicode 字符串。
 *
 * 支持：
 *   - 真实单字符 / 代理对字符（如 '\ue601'）
 *   - 数字码点（如 0xe601 / 58881）
 *   - Unicode 转义串（'\\ue601' / '\\u{1f680}'）
 *   - HTML 实体（'&#xe601;' / '&#58881;'）
 *   - 十六进制前缀（'0xe601' / 'U+e601' / '\\e601'）
 *   - 当 allowBareHex=true 时，支持 iconfont.json 中的裸 4–6 位十六进制串（如 'e601'）
 */
export function normalizeIconGlyph(
	raw : IconGlyphInput | null | undefined,
	allowBareHex : boolean = true
) : string {
	if (typeof raw == 'number') {
		return isValidUnicodeCodePoint(raw) ? String.fromCodePoint(raw) : ''
	}
	if (typeof raw != 'string') {
		return ''
	}
	const trimmed = raw.trim()
	if (trimmed == '') {
		return ''
	}

	// 单个 Unicode 字符（含 UTF-16 代理对，如 PUA 字形 '\ue601' 或单个 emoji）
	const chars = Array.from(trimmed)
	if (chars.length == 1) {
		return trimmed
	}

	// \uXXXX 或 \u{XXXXX}
	const unicodeEscape = /^\\u(?:\{([0-9a-fA-F]{1,6})\}|([0-9a-fA-F]{4}))$/.exec(trimmed)
	if (unicodeEscape != null) {
		const hex = unicodeEscape[1] != null ? unicodeEscape[1] : unicodeEscape[2]
		const cp = parseInt(hex, 16)
		return isValidUnicodeCodePoint(cp) ? String.fromCodePoint(cp) : ''
	}

	// &#xXXXX;（HTML 十六进制实体）
	const htmlHex = /^&#x([0-9a-fA-F]{1,6});?$/i.exec(trimmed)
	if (htmlHex != null) {
		const cp = parseInt(htmlHex[1], 16)
		return isValidUnicodeCodePoint(cp) ? String.fromCodePoint(cp) : ''
	}

	// &#DDDDD;（HTML 十进制实体）
	const htmlDec = /^&#([0-9]{1,7});?$/.exec(trimmed)
	if (htmlDec != null) {
		const cp = parseInt(htmlDec[1], 10)
		return isValidUnicodeCodePoint(cp) ? String.fromCodePoint(cp) : ''
	}

	// 0xXXXX / U+XXXX / \XXXX（CSS content 写法）
	const hexPrefix = /^(?:0x|u\+|\\)([0-9a-fA-F]{1,6})$/i.exec(trimmed)
	if (hexPrefix != null) {
		const cp = parseInt(hexPrefix[1], 16)
		return isValidUnicodeCodePoint(cp) ? String.fromCodePoint(cp) : ''
	}

	// 裸 4–6 位十六进制串（仅在显式注册字形映射时启用，避免 'face'/'cafe' 等未注册英文词被误判）
	if (allowBareHex && /^[0-9a-fA-F]{4,6}$/.test(trimmed)) {
		const cp = parseInt(trimmed, 16)
		return isValidUnicodeCodePoint(cp) ? String.fromCodePoint(cp) : ''
	}

	return ''
}

/**
 * 判断传入的 name 是否为可安全渲染的图片图标源
 */
export function isIconImageSource(raw : string | null | undefined) : boolean {
	if (typeof raw != 'string') {
		return false
	}
	const src = raw.trim()
	if (src == '') {
		return false
	}
	// 拦截危险协议或控制字符
	if (/[\r\n\0]/.test(src)) {
		return false
	}
	if (/^(?:javascript|vbscript):/i.test(src)) {
		return false
	}
	// data:image/*（支持 PNG / WebP / JPEG / GIF / SVG+XML 等）
	if (/^data:image\/[a-z0-9.+-]+(?:;[^,]*)?,/i.test(src)) {
		return true
	}
	// HTTP(S) / 协议相对地址
	if (/^(?:https?:)?\/\/\S+/i.test(src)) {
		return true
	}
	// 平台临时/本地文件协议（file://、wxfile://、bdfile://、ttfile://、blob:）
	if (/^(?:file|wxfile|bdfile|ttfile):\/\/\S+/i.test(src) || /^blob:\S+/i.test(src)) {
		return true
	}
	// 静态本地路径（/static/...、./...、../...，排除裸 '/'、'./'、'../'）
	if (/^(?:\/(?!\/)|\.\/|\.\.\/)\S+/.test(src)) {
		return true
	}
	return false
}

/**
 * 按指定平台解析字体源字符串（纯函数，便于单测）
 */
export function resolveIconFontSource(
	source : IconFontSource | null | undefined,
	platform : IconPlatform
) : string {
	if (source == null) {
		return ''
	}
	if (typeof source == 'string') {
		return source.trim()
	}
	if (typeof source != 'object') {
		return ''
	}
	const raw = platform == 'app' ? source.app : platform == 'web' ? source.web : source.mp
	return typeof raw == 'string' ? raw.trim() : ''
}

function resolveCurrentPlatformFontSource(source : IconFontSource | null | undefined) : string {
	if (source == null) {
		return ''
	}
	if (typeof source == 'string') {
		return source.trim()
	}
	if (typeof source != 'object') {
		return ''
	}
	let picked = ''
	// #ifdef APP
	if (typeof source.app == 'string' && source.app.trim() != '') {
		picked = source.app.trim()
	}
	// #endif
	// #ifdef WEB
	if (picked == '' && typeof source.web == 'string' && source.web.trim() != '') {
		picked = source.web.trim()
	}
	// #endif
	// #ifdef MP
	if (picked == '' && typeof source.mp == 'string' && source.mp.trim() != '') {
		picked = source.mp.trim()
	}
	// #endif
	return picked
}

/**
 * 归一化单条字体资源地址：
 *   - 协议相对链接（如 iconfont.cn 在线链接 `//at.alicdn.com/...`）自动补全为 `https://...`，
 *     防止 App 与微信小程序因无浏览器协议上下文导致 uni.loadFontFace 失败；
 *   - Web 端若部署在非根子路径（如 `/vapor-ui/demo/`），自动为根相对路径 `/static/...` 拼接基址。
 */
export function resolveWebFontUrl(raw : string | null | undefined, baseUrl? : string) : string {
	if (typeof raw != 'string') {
		return ''
	}
	const trimmed = raw.trim()
	if (trimmed == '') {
		return ''
	}
	if (trimmed.startsWith('//')) {
		return 'https:' + trimmed
	}
	if (!trimmed.startsWith('/')) {
		return trimmed
	}
	let base = typeof baseUrl == 'string' ? baseUrl.trim() : '/'
	if (base == '' || base == '/' || base == './') {
		return trimmed
	}
	if (!base.startsWith('/')) {
		base = '/' + base
	}
	if (!base.endsWith('/')) {
		base = base + '/'
	}
	if (trimmed.startsWith(base)) {
		return trimmed
	}
	return base + trimmed.slice(1)
}

function readWebBaseUrl() : string {
	// #ifdef WEB
	try {
		const envBase : any =
			(import.meta as any) != null && (import.meta as any).env != null
				? (import.meta as any).env.BASE_URL
				: ''
		if (typeof envBase == 'string' && envBase.trim() != '' && envBase.trim() != './') {
			return envBase.trim()
		}
	} catch {}
	try {
		if (typeof window != 'undefined' && window.location != null && typeof window.location.pathname == 'string') {
			const pathname = window.location.pathname
			const lastSlash = pathname.lastIndexOf('/')
			if (lastSlash > 0) {
				return pathname.slice(0, lastSlash + 1)
			}
		}
	} catch {}
	// #endif
	return '/'
}

/**
 * 将字体 URL / 本地路径 / data URI 包装为 uni.loadFontFace 要求的 url('...') 规范格式；
 * 自动将 `//...` 升级为 `https://...` 并按需适配 Web 子路径基址。
 */
export function formatLoadFontFaceSource(raw : string | null | undefined, webBaseUrl? : string) : string {
	if (typeof raw != 'string') {
		return ''
	}
	const trimmed = raw.trim()
	if (trimmed == '' || /[\r\n\0]/.test(trimmed)) {
		return ''
	}
	if (/^(?:javascript|vbscript):/i.test(trimmed)) {
		return ''
	}

	// 若外部已传 url(...)，拆出内部地址做同样的协议补全与子路径适配后再规范包裹
	let inner = trimmed
	const urlMatch = /^url\(\s*(['"]?)(.*?)\1\s*\)$/i.exec(trimmed)
	if (urlMatch != null) {
		inner = urlMatch[2].trim()
		if (inner == '' || /^(?:javascript|vbscript):/i.test(inner)) {
			return ''
		}
	}

	if (inner.startsWith('//')) {
		inner = 'https:' + inner
	} else if (webBaseUrl != null && webBaseUrl != '') {
		inner = resolveWebFontUrl(inner, webBaseUrl)
	}

	const quote = inner.includes("'") ? '"' : "'"
	return `url(${quote}${inner}${quote})`
}

/**
 * 通过 uni.loadFontFace 加载自定义字体，按 fontFamily + source 自动去重
 */
export function loadIconFont(
	fontFamily : string,
	source : IconFontSource | null | undefined
) : Promise<IconLoadFontResult> {
	const family = sanitizeFontFamily(fontFamily)
	const rawSource = resolveCurrentPlatformFontSource(source)
	let webBase = ''
	// #ifdef WEB
	webBase = readWebBaseUrl()
	// #endif
	const formattedSource = formatLoadFontFaceSource(rawSource, webBase)
	if (family == '' || formattedSource == '') {
		return Promise.resolve({ loaded: false, family, source: formattedSource, skipped: true })
	}

	if (loadedFontSourceMap.get(family) == formattedSource) {
		return Promise.resolve({ loaded: true, family, source: formattedSource, skipped: true })
	}

	if (typeof uni == 'undefined' || typeof uni.loadFontFace != 'function') {
		return Promise.resolve({ loaded: false, family, source: formattedSource, skipped: true })
	}

	// 预先占位，避免并发重复调用触发 Android 300001 (same source task is loading)
	loadedFontSourceMap.set(family, formattedSource)

	return new Promise<IconLoadFontResult>((resolve) => {
		try {
			uni.loadFontFace({
				global: true,
				family,
				source: formattedSource,
				success() {
					resolve({ loaded: true, family, source: formattedSource, skipped: false })
				},
				fail() {
					if (loadedFontSourceMap.get(family) == formattedSource) {
						loadedFontSourceMap.delete(family)
					}
					resolve({ loaded: false, family, source: formattedSource, skipped: false })
				}
			})
		} catch {
			if (loadedFontSourceMap.get(family) == formattedSource) {
				loadedFontSourceMap.delete(family)
			}
			resolve({ loaded: false, family, source: formattedSource, skipped: false })
		}
	})
}

/**
 * 解析 iconfont.cn 导出的 iconfont.json，提取字体族名与标准码点映射表
 */
export function parseIconfontJson(json : IconfontJson | null | undefined) : ParsedIconfontResult {
	const glyphs : Record<string, string> = {}
	if (json == null || typeof json != 'object') {
		return { fontFamily: '', glyphs }
	}
	const fontFamily = sanitizeFontFamily(json.font_family)
	const list = Array.isArray(json.glyphs) ? json.glyphs : []
	for (let i = 0; i < list.length; i++) {
		const item = list[i]
		if (item == null || typeof item != 'object') {
			continue
		}
		const rawKey = typeof item.font_class == 'string' && item.font_class.trim() != ''
			? item.font_class.trim()
			: (typeof item.name == 'string' ? item.name.trim() : '')
		if (!isSafeKey(rawKey)) {
			continue
		}
		let glyph = ''
		if (typeof item.unicode == 'string' && item.unicode.trim() != '') {
			glyph = normalizeIconGlyph(item.unicode, true)
		}
		if (glyph == '' && typeof item.unicode_decimal == 'number') {
			glyph = normalizeIconGlyph(item.unicode_decimal, true)
		}
		if (glyph != '') {
			glyphs[rawKey] = glyph
		}
	}
	return { fontFamily, glyphs }
}

/**
 * 解析 iconfont.cn 导出的 iconfont.css 文本，自动提取 font-family、各端字体源（ttf / woff2）与图标码点映射
 */
export function parseIconfontCss(
	cssText : string | null | undefined,
	stripPrefix : string = ''
) : ParsedIconfontCssResult {
	const glyphs : Record<string, string> = {}
	const source : IconFontSourcePlatformMap = {}
	if (typeof cssText != 'string' || cssText.trim() == '') {
		return { fontFamily: '', glyphs, source }
	}

	// 1. 提取 @font-face 中的 font-family 与分格式字体地址
	let fontFamily = ''
	const fontFaceMatch = /@font-face\s*\{([\s\S]*?)\}/i.exec(cssText)
	if (fontFaceMatch != null) {
		const block = fontFaceMatch[1]
		const famMatch = /font-family\s*:\s*([^;]+)/i.exec(block)
		if (famMatch != null) {
			fontFamily = sanitizeFontFamily(famMatch[1])
		}
		const urlRe = /url\(\s*(['"]?)([^'")]+)\1\s*\)(?:\s*format\(\s*(['"]?)([^'")]+)\3\s*\))?/gi
		let m : RegExpExecArray | null = null
		let ttfUrl = ''
		let woff2Url = ''
		let dataWoff2Url = ''
		let fallbackUrl = ''
		while ((m = urlRe.exec(block)) != null) {
			const rawUrl = (m[2] || '').trim()
			const fmt = (m[4] || '').trim().toLowerCase()
			if (rawUrl == '' || /^(?:javascript|vbscript):/i.test(rawUrl)) {
				continue
			}
			const normalized = rawUrl.startsWith('//') ? 'https:' + rawUrl : rawUrl
			const cleanPath = normalized.split('?')[0].split('#')[0].toLowerCase()
			if (/^data:[^,]*woff2/i.test(normalized)) {
				if (dataWoff2Url == '') dataWoff2Url = normalized
			} else if (fmt == 'woff2' || cleanPath.endsWith('.woff2')) {
				if (woff2Url == '') woff2Url = normalized
			} else if (fmt == 'truetype' || fmt == 'opentype' || cleanPath.endsWith('.ttf') || cleanPath.endsWith('.otf')) {
				if (ttfUrl == '') ttfUrl = normalized
			} else if (fallbackUrl == '') {
				fallbackUrl = normalized
			}
		}
		if (ttfUrl != '') {
			source.app = ttfUrl
		}
		if (woff2Url != '') {
			source.web = woff2Url
			source.mp = woff2Url
		} else if (dataWoff2Url != '') {
			source.web = dataWoff2Url
			source.mp = dataWoff2Url
		} else if (ttfUrl != '') {
			source.web = ttfUrl
			source.mp = ttfUrl
		} else if (fallbackUrl != '') {
			source.web = fallbackUrl
			source.mp = fallbackUrl
		}
	}

	// 2. 提取 .icon-xxx:before / ::before { content: "\e603"; }
	const cleanStrip = typeof stripPrefix == 'string' ? stripPrefix.trim() : ''
	const ruleRe = /\.([A-Za-z0-9_-]+)\s*::?before\s*\{\s*content\s*:\s*(['"])([^'"]+)\2\s*;?\s*\}/gi
	let rm : RegExpExecArray | null = null
	while ((rm = ruleRe.exec(cssText)) != null) {
		let key = rm[1].trim()
		if (cleanStrip != '' && key.startsWith(cleanStrip) && key.length > cleanStrip.length) {
			key = key.slice(cleanStrip.length)
		}
		if (!isSafeKey(key)) {
			continue
		}
		const glyph = normalizeIconGlyph(rm[3], true)
		if (glyph != '') {
			glyphs[key] = glyph
		}
	}

	return { fontFamily, glyphs, source }
}

/**
 * 直接导入 iconfont.cn 导出的 iconfont.css 文本并注册图标集（自动解析字体族、分端字体链接与码点）
 */
export function registerIconfontCss(
	prefix : string,
	cssText : string,
	options? : RegisterIconfontCssOptions
) : boolean {
	const parsed = parseIconfontCss(cssText, options?.stripPrefix ?? '')
	const family =
		options != null && typeof options.fontFamily == 'string' && options.fontFamily.trim() != ''
			? sanitizeFontFamily(options.fontFamily)
			: parsed.fontFamily
	if (family == '') {
		return false
	}
	const hasParsedSource =
		(parsed.source.app != null && parsed.source.app != '') ||
		(parsed.source.web != null && parsed.source.web != '') ||
		(parsed.source.mp != null && parsed.source.mp != '')
	const source = options?.source !== undefined ? options.source : (hasParsedSource ? parsed.source : undefined)
	const normalizedPrefix = typeof prefix == 'string' ? prefix.trim() : ''
	if (normalizedPrefix != '') {
		return registerIconSet(normalizedPrefix, {
			fontFamily: family,
			glyphs: parsed.glyphs,
			source
		})
	}
	return registerIcons(parsed.glyphs, {
		fontFamily: family,
		source
	})
}

/**
 * 注册命名自定义字体图标集。
 * 注册后可通过 `<vp-icon name="prefix:iconName" />`、`<vp-icon prefix="prefix" name="iconName" />`
 * 或在 `<vp-button icon="prefix:iconName" />` 等任意带 icon 属性的组件中直接使用。
 */
export function registerIconSet(prefix : string, options : IconSetOptions) : boolean {
	const normalizedPrefix = typeof prefix == 'string' ? prefix.trim() : ''
	if (!isSafeKey(normalizedPrefix) || normalizedPrefix.includes(':')) {
		return false
	}
	if (options == null || typeof options != 'object') {
		return false
	}
	const family = sanitizeFontFamily(options.fontFamily)
	if (family == '') {
		return false
	}

	const existing = iconSetRegistry.get(normalizedPrefix)
	const glyphMap =
		existing != null && existing.fontFamily == family
			? existing.glyphs
			: new Map<string, string>()

	const sourceGlyphs = options.glyphs
	let addedCount = 0
	if (sourceGlyphs != null && typeof sourceGlyphs == 'object') {
		const keys = Object.keys(sourceGlyphs)
		for (let i = 0; i < keys.length; i++) {
			const rawKey = keys[i]
			const cleanKey = rawKey.trim()
			if (!isSafeKey(cleanKey)) {
				continue
			}
			const glyph = normalizeIconGlyph(sourceGlyphs[rawKey], true)
			if (glyph != '') {
				glyphMap.set(cleanKey, glyph)
				addedCount += 1
			}
		}
	}

	iconSetRegistry.set(normalizedPrefix, {
		prefix: normalizedPrefix,
		fontFamily: family,
		glyphs: glyphMap
	})
	bumpRegistryVersion()

	if (options.source != null) {
		void loadIconFont(family, options.source)
	}
	return addedCount > 0 || glyphMap.size > 0
}

/**
 * 批量注册自定义字体图标：
 *   - 指定 `options.prefix` 时等价于 `registerIconSet(options.prefix, ...)`；
 *   - 未指定 `options.prefix` 时注册到默认命名空间，可追加无前缀图标名或覆盖内置同名图标。
 */
export function registerIcons(
	glyphs : Record<string, IconGlyphInput>,
	options : RegisterIconsOptions
) : boolean {
	if (options == null || typeof options != 'object') {
		return false
	}
	const optPrefix = typeof options.prefix == 'string' ? options.prefix.trim() : ''
	if (optPrefix != '') {
		return registerIconSet(optPrefix, {
			fontFamily: options.fontFamily,
			glyphs,
			source: options.source
		})
	}
	const family = sanitizeFontFamily(options.fontFamily)
	if (family == '' || glyphs == null || typeof glyphs != 'object') {
		return false
	}
	const keys = Object.keys(glyphs)
	let addedCount = 0
	for (let i = 0; i < keys.length; i++) {
		const rawKey = keys[i]
		const cleanKey = rawKey.trim()
		if (!isSafeKey(cleanKey)) {
			continue
		}
		const glyph = normalizeIconGlyph(glyphs[rawKey], true)
		if (glyph != '') {
			defaultIconRegistry.set(cleanKey, { glyph, fontFamily: family })
			addedCount += 1
		}
	}
	if (addedCount > 0) {
		bumpRegistryVersion()
	}
	if (options.source != null) {
		void loadIconFont(family, options.source)
	}
	return addedCount > 0
}

/**
 * 直接导入 iconfont.cn 导出的 iconfont.json 注册图标集：
 *   - `prefix` 非空时注册为命名图标集（推荐，使用 `prefix:iconName`）；
 *   - `prefix` 为空串时注册到默认命名空间。
 */
export function registerIconfont(
	prefix : string,
	json : IconfontJson,
	options? : RegisterIconfontOptions
) : boolean {
	const parsed = parseIconfontJson(json)
	const family =
		options != null && typeof options.fontFamily == 'string' && options.fontFamily.trim() != ''
			? sanitizeFontFamily(options.fontFamily)
			: parsed.fontFamily
	if (family == '') {
		return false
	}
	const normalizedPrefix = typeof prefix == 'string' ? prefix.trim() : ''
	if (normalizedPrefix != '') {
		return registerIconSet(normalizedPrefix, {
			fontFamily: family,
			glyphs: parsed.glyphs,
			source: options?.source
		})
	}
	return registerIcons(parsed.glyphs, {
		fontFamily: family,
		source: options?.source
	})
}

/**
 * 注册命名图片图标（支持多色 PNG / WebP / Base64 Data URI 及浅/深色双图自动切换）
 */
export function registerImageIcons(icons : Record<string, ImageIconInput>) : boolean {
	if (icons == null || typeof icons != 'object') {
		return false
	}
	const keys = Object.keys(icons)
	let addedCount = 0
	for (let i = 0; i < keys.length; i++) {
		const rawKey = keys[i]
		const cleanKey = rawKey.trim()
		if (!isSafeKey(cleanKey)) {
			continue
		}
		const entry = icons[rawKey]
		let light = ''
		let dark = ''
		if (typeof entry == 'string') {
			const src = entry.trim()
			if (isIconImageSource(src)) {
				light = src
			}
		} else if (entry != null && typeof entry == 'object') {
			const lightSrc = typeof entry.light == 'string' ? entry.light.trim() : ''
			const darkSrc = typeof entry.dark == 'string' ? entry.dark.trim() : ''
			if (isIconImageSource(lightSrc)) {
				light = lightSrc
			}
			if (isIconImageSource(darkSrc)) {
				dark = darkSrc
			}
		}
		if (light != '') {
			imageIconRegistry.set(cleanKey, { light, dark })
			addedCount += 1
		}
	}
	if (addedCount > 0) {
		bumpRegistryVersion()
	}
	return addedCount > 0
}

/** 注销指定前缀的自定义字体图标集 */
export function unregisterIconSet(prefix : string) : boolean {
	const key = typeof prefix == 'string' ? prefix.trim() : ''
	if (key == '' || !iconSetRegistry.has(key)) {
		return false
	}
	iconSetRegistry.delete(key)
	bumpRegistryVersion()
	return true
}

/** 注销指定名称的图片图标（不传 names 时清空全部已注册图片图标） */
export function unregisterImageIcons(names? : string[]) : boolean {
	if (names == null) {
		if (imageIconRegistry.size == 0) {
			return false
		}
		imageIconRegistry.clear()
		bumpRegistryVersion()
		return true
	}
	let removed = false
	for (let i = 0; i < names.length; i++) {
		const key = typeof names[i] == 'string' ? names[i].trim() : ''
		if (key != '' && imageIconRegistry.delete(key)) {
			removed = true
		}
	}
	if (removed) {
		bumpRegistryVersion()
	}
	return removed
}

/** 清空全部自定义图标注册表与字体加载缓存（主要用于测试隔离或动态重置） */
export function resetIconRegistry() : void {
	const hadAny =
		iconSetRegistry.size > 0 ||
		defaultIconRegistry.size > 0 ||
		imageIconRegistry.size > 0
	iconSetRegistry.clear()
	defaultIconRegistry.clear()
	imageIconRegistry.clear()
	loadedFontSourceMap.clear()
	if (hadAny) {
		bumpRegistryVersion()
	}
}

/** 是否存在已注册的命名图片图标（供 vp-icon 按需决定是否订阅深浅色响应式） */
export function hasRegisteredImageIcons() : boolean {
	// 读取版本号，确保异步注册图片图标后组件可自动建立深浅色订阅
	void iconRegistryVersion.value
	return imageIconRegistry.size > 0
}

/** 查询所有已注册命名图标集的前缀列表 */
export function getRegisteredIconSets() : string[] {
	void iconRegistryVersion.value
	return Array.from(iconSetRegistry.keys())
}

function findGlyphByFontFamily(family : string, iconName : string) : string {
	for (const set of iconSetRegistry.values()) {
		if (set.fontFamily == family) {
			const glyph = set.glyphs.get(iconName)
			if (glyph != null && glyph != '') {
				return glyph
			}
		}
	}
	const def = defaultIconRegistry.get(iconName)
	if (def != null && def.fontFamily == family) {
		return def.glyph
	}
	if (family == iconFontFamily && Object.prototype.hasOwnProperty.call(iconGlyphs, iconName)) {
		return iconGlyphs[iconName]
	}
	return ''
}

function lookupImageIcon(key : string, isDark : boolean) : ResolvedIcon | null {
	const img = imageIconRegistry.get(key)
	if (img == null) {
		return null
	}
	const src = isDark && img.dark != '' ? img.dark : img.light
	return src != '' ? { kind: 'image', src } : null
}

/**
 * 统一解析图标名称为可渲染描述（字体字形或图片地址）
 */
export function resolveIcon(
	rawName : string | null | undefined,
	options? : ResolveIconOptions
) : ResolvedIcon {
	// 读取响应式版本号，确保后注册图标时依赖该函数的 computed 自动重算
	void iconRegistryVersion.value

	const name = typeof rawName == 'string' ? rawName.trim() : ''
	if (name == '') {
		return { kind: 'none' }
	}

	const explicitPrefix =
		options != null && typeof options.prefix == 'string' ? options.prefix.trim() : ''
	const explicitFamily =
		options != null && typeof options.fontFamily == 'string'
			? sanitizeFontFamily(options.fontFamily)
			: ''
	const isDark = options != null && options.isDark === true

	// 1. 显式指定 fontFamily：支持按已注册名查找，或直接传入 Unicode 字符 / 显式码点转义
	if (explicitFamily != '') {
		if (explicitPrefix != '') {
			const set = iconSetRegistry.get(explicitPrefix)
			const glyph = set != null ? set.glyphs.get(name) : undefined
			if (glyph != null && glyph != '') {
				return {
					kind: 'font',
					glyph,
					fontFamily: explicitFamily,
					isBuiltin: explicitFamily == iconFontFamily
				}
			}
		} else {
			const colonIdx = name.indexOf(':')
			if (colonIdx > 0 && colonIdx < name.length - 1) {
				const p = name.slice(0, colonIdx).trim()
				const n = name.slice(colonIdx + 1).trim()
				const set = iconSetRegistry.get(p)
				const glyph = set != null ? set.glyphs.get(n) : undefined
				if (glyph != null && glyph != '') {
					return {
						kind: 'font',
						glyph,
						fontFamily: explicitFamily,
						isBuiltin: explicitFamily == iconFontFamily
					}
				}
			}
		}

		const byFamily = findGlyphByFontFamily(explicitFamily, name)
		if (byFamily != '') {
			return {
				kind: 'font',
				glyph: byFamily,
				fontFamily: explicitFamily,
				isBuiltin: explicitFamily == iconFontFamily
			}
		}

		// allowBareHex=false：避免 'face'/'cafe' 等未注册普通英文单词被误当十六进制码点
		const directGlyph = normalizeIconGlyph(name, false)
		if (directGlyph != '') {
			return {
				kind: 'font',
				glyph: directGlyph,
				fontFamily: explicitFamily,
				isBuiltin: explicitFamily == iconFontFamily
			}
		}
		return { kind: 'none' }
	}

	// 2. 命名图片图标查表（支持 prefix + name 或完整键名）
	if (imageIconRegistry.size > 0) {
		const imageKey = explicitPrefix != '' ? `${explicitPrefix}:${name}` : name
		const matchedImage = lookupImageIcon(imageKey, isDark)
		if (matchedImage != null) {
			return matchedImage
		}
	}

	// 3. 直接传入图片 URL / 静态路径 / data:image（无显式前缀时生效）
	if (explicitPrefix == '' && isIconImageSource(name)) {
		return { kind: 'image', src: name }
	}

	// 4. 带前缀的命名字体图标集（props.prefix 优先，其次 name 中的 "prefix:iconName"）
	let targetPrefix = explicitPrefix
	let targetName = name
	if (targetPrefix == '') {
		const colonIdx = name.indexOf(':')
		if (colonIdx > 0 && colonIdx < name.length - 1) {
			targetPrefix = name.slice(0, colonIdx).trim()
			targetName = name.slice(colonIdx + 1).trim()
		}
	}
	if (targetPrefix != '') {
		const set = iconSetRegistry.get(targetPrefix)
		if (set != null) {
			const glyph = set.glyphs.get(targetName)
			if (glyph != null && glyph != '') {
				return {
					kind: 'font',
					glyph,
					fontFamily: set.fontFamily,
					isBuiltin: set.fontFamily == iconFontFamily
				}
			}
		}
		return { kind: 'none' }
	}

	// 5. 默认命名空间自定义扩展/覆盖
	const customDefault = defaultIconRegistry.get(name)
	if (customDefault != null) {
		return {
			kind: 'font',
			glyph: customDefault.glyph,
			fontFamily: customDefault.fontFamily,
			isBuiltin: customDefault.fontFamily == iconFontFamily
		}
	}

	// 6. 内置 iconfont 字形表
	if (Object.prototype.hasOwnProperty.call(iconGlyphs, name)) {
		return {
			kind: 'font',
			glyph: iconGlyphs[name],
			fontFamily: iconFontFamily,
			isBuiltin: true
		}
	}

	return { kind: 'none' }
}

/**
 * 判断图标名是否可由 vp-icon 有效渲染（内置图标、已注册自定义字体图标、已注册/直传图片图标均返回 true）
 */
export function hasIcon(
	name : string | null | undefined,
	options? : ResolveIconOptions
) : boolean {
	return resolveIcon(name, options).kind != 'none'
}
