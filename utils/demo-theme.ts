/**
 * 示例项目跨端暗黑模式管理器
 *
 * - App（蒸汽模式 5.25+）：通过 uni.setAppTheme 驱动系统级 theme.json 与全部组件/页面的 @media (prefers-color-scheme: dark)
 * - Web（H5 与文档站内嵌预览）：通过 CSSOM 动态切换同源样式表中的 prefers-color-scheme 规则，
 *   并同步更新导航栏、TabBar 与文档 color-scheme，实现无需改动组件库源码的实时亮暗切换
 * - 小程序（MP）：通过 manifest darkmode + theme.json 自动跟随宿主外观，并监听 uni.onHostThemeChange
 */

import { computed, ref } from 'vue'
import { getLocale } from '@/uni_modules/vapor-ui/locale'

export type DemoThemeMode = 'auto' | 'light' | 'dark'
export type DemoResolvedTheme = 'light' | 'dark'

export type DemoThemeOption = {
	value : DemoThemeMode
	zhLabel : string
	enLabel : string
	zhShort : string
	enShort : string
	icon : string
}

export const DEMO_THEME_OPTIONS : DemoThemeOption[] = [
	{ value: 'auto', zhLabel: '跟随系统', enLabel: 'System', zhShort: '自动', enShort: 'Auto', icon: 'mobile' },
	{ value: 'light', zhLabel: '浅色模式', enLabel: 'Light', zhShort: '浅色', enShort: 'Light', icon: 'bulb' },
	{ value: 'dark', zhLabel: '深色模式', enLabel: 'Dark', zhShort: '深色', enShort: 'Dark', icon: 'star-fill' }
]

const STORAGE_KEY = 'vapor-demo-theme-mode'

const LIGHT_NAV_BG = '#ffffff'
const LIGHT_NAV_FRONT = '#000000'
const DARK_NAV_BG = '#161b22'
const DARK_NAV_FRONT = '#ffffff'

const LIGHT_TAB_BG = '#ffffff'
const LIGHT_TAB_COLOR = '#64748b'
const LIGHT_TAB_SELECTED = '#2563eb'
const DARK_TAB_BG = '#161b22'
const DARK_TAB_COLOR = '#94a3b8'
const DARK_TAB_SELECTED = '#5b9bff'

const TABBAR_ROUTES : Record<string, boolean> = {
	'pages/index/index': true,
	'pages/tool/index': true
}

export const demoThemeMode = ref<DemoThemeMode>('auto')
export const resolvedDemoTheme = ref<DemoResolvedTheme>('light')
export const isDarkTheme = computed<boolean>(() => resolvedDemoTheme.value == 'dark')

let initialized = false

function isSupportedThemeMode(raw : unknown) : raw is DemoThemeMode {
	return raw === 'auto' || raw === 'light' || raw === 'dark'
}

function readSavedThemeMode() : DemoThemeMode {
	try {
		const raw = uni.getStorageSync(STORAGE_KEY)
		if (isSupportedThemeMode(raw)) {
			return raw
		}
	} catch {}
	return 'auto'
}

function saveThemeMode(mode : DemoThemeMode) : void {
	try {
		uni.setStorageSync(STORAGE_KEY, mode)
	} catch {}
}

export function hasActivePage() : boolean {
	try {
		if (typeof getCurrentPages == 'function') {
			const pages = getCurrentPages()
			return pages != null && pages.length > 0
		}
	} catch {}
	return false
}

export function isCurrentTabBarPage() : boolean {
	try {
		if (typeof getCurrentPages == 'function') {
			const pages = getCurrentPages()
			if (pages != null && pages.length > 0) {
				const top : any = pages[pages.length - 1]
				const route = typeof top?.route == 'string' ? top.route.replace(/^\//, '') : ''
				return TABBAR_ROUTES[route] === true
			}
		}
	} catch {}
	return false
}

function readSystemTheme() : DemoResolvedTheme {
	// #ifdef WEB
	try {
		if (typeof window != 'undefined' && typeof window.matchMedia == 'function') {
			return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
		}
	} catch {}
	// #endif

	// #ifdef APP
	try {
		const deviceInfo : any = uni.getDeviceInfo()
		if (deviceInfo != null && (deviceInfo.osTheme == 'dark' || deviceInfo.osTheme == 'light')) {
			return deviceInfo.osTheme == 'dark' ? 'dark' : 'light'
		}
	} catch {}
	try {
		const baseInfo : any = uni.getAppBaseInfo()
		if (baseInfo != null && (baseInfo.appTheme == 'dark' || baseInfo.appTheme == 'light')) {
			return baseInfo.appTheme == 'dark' ? 'dark' : 'light'
		}
	} catch {}
	// #endif

	// #ifdef MP
	try {
		const baseInfo : any = uni.getAppBaseInfo()
		if (baseInfo != null && (baseInfo.hostTheme == 'dark' || baseInfo.hostTheme == 'light')) {
			return baseInfo.hostTheme == 'dark' ? 'dark' : 'light'
		}
	} catch {}
	// #endif

	return 'light'
}

// #ifdef WEB
const originalMediaMap = new WeakMap<CSSMediaRule, string>()
let webObserverBound = false
let webMediaQueryBound = false
let webMessageBound = false
let webApplyScheduled = false

function computePatchedMediaText(orig : string, mode : DemoThemeMode) : string {
	if (mode == 'auto') {
		return orig
	}
	const hasDark = /prefers-color-scheme\s*:\s*dark/i.test(orig)
	const hasLight = /prefers-color-scheme\s*:\s*light/i.test(orig)
	if (!hasDark && !hasLight) {
		return orig
	}

	const wantDark = mode == 'dark'
	const shouldEnable = wantDark ? hasDark : hasLight
	if (!shouldEnable) {
		return 'not all'
	}

	if (/^\(?\s*prefers-color-scheme\s*:\s*(?:dark|light)\s*\)?$/i.test(orig.trim())) {
		return 'all'
	}
	return orig.replace(/\(\s*prefers-color-scheme\s*:\s*(?:dark|light)\s*\)/gi, '(min-width: 0px)')
}

function patchRuleList(rules : CSSRuleList | null | undefined, mode : DemoThemeMode) : void {
	if (rules == null) {
		return
	}
	for (let i = 0; i < rules.length; i++) {
		const rule : any = rules[i]
		if (rule == null) {
			continue
		}
		if (typeof CSSMediaRule != 'undefined' && rule instanceof CSSMediaRule) {
			let orig = originalMediaMap.get(rule)
			if (orig === undefined) {
				const currentText = rule.media != null ? rule.media.mediaText : ''
				if (/prefers-color-scheme/i.test(currentText)) {
					orig = currentText
					originalMediaMap.set(rule, orig)
				}
			}
			if (orig !== undefined && rule.media != null) {
				const nextText = computePatchedMediaText(orig, mode)
				if (rule.media.mediaText !== nextText) {
					rule.media.mediaText = nextText
				}
			}
		}
		if (rule.cssRules != null && rule.cssRules.length > 0) {
			patchRuleList(rule.cssRules, mode)
		}
	}
}

function applyWebStylesheets(mode : DemoThemeMode) : void {
	if (typeof document == 'undefined' || document.styleSheets == null) {
		return
	}
	const sheets = document.styleSheets
	for (let i = 0; i < sheets.length; i++) {
		try {
			const sheet = sheets[i]
			const rules = sheet.cssRules
			patchRuleList(rules, mode)
		} catch {
			// 跨域样式表无法读取 cssRules，安全忽略
		}
	}
}

function scheduleWebStylesheetApply() : void {
	if (webApplyScheduled) {
		return
	}
	webApplyScheduled = true
	const run = () => {
		webApplyScheduled = false
		applyWebStylesheets(demoThemeMode.value)
	}
	if (typeof requestAnimationFrame == 'function') {
		requestAnimationFrame(run)
	} else {
		setTimeout(run, 16)
	}
}

function applyWebDocumentSurface(resolved : DemoResolvedTheme) : void {
	if (typeof document == 'undefined') {
		return
	}
	const isDark = resolved == 'dark'
	const bg = isDark ? '#0f1216' : '#f4f6fa'
	try {
		if (document.documentElement != null) {
			document.documentElement.style.colorScheme = resolved
			document.documentElement.setAttribute('data-demo-theme', resolved)
			document.documentElement.style.backgroundColor = bg
		}
		if (document.body != null) {
			document.body.style.backgroundColor = bg
		}
	} catch {}
}

function bindWebWatchers() : void {
	if (typeof window == 'undefined' || typeof document == 'undefined') {
		return
	}
	if (!webMediaQueryBound && typeof window.matchMedia == 'function') {
		webMediaQueryBound = true
		const mq = window.matchMedia('(prefers-color-scheme: dark)')
		const onChange = () => {
			if (demoThemeMode.value == 'auto') {
				applyThemeMode('auto')
			}
		}
		if (typeof mq.addEventListener == 'function') {
			mq.addEventListener('change', onChange)
		} else if (typeof (mq as any).addListener == 'function') {
			;(mq as any).addListener(onChange)
		}
	}

	if (!webObserverBound && typeof MutationObserver != 'undefined' && document.head != null) {
		webObserverBound = true
		const observer = new MutationObserver((mutations) => {
			let needApply = false
			for (let i = 0; i < mutations.length; i++) {
				const m = mutations[i]
				const target : any = m.target
				// Vite HMR 热更新样式时会原地改写已有 <style> 元素的文本子节点（childList / characterData）
				if (target != null) {
					const targetTag = target.nodeType === 1
						? String(target.tagName || '').toUpperCase()
						: (target.parentElement != null ? String(target.parentElement.tagName || '').toUpperCase() : '')
					if (targetTag == 'STYLE') {
						needApply = true
						continue
					}
				}
				const added = m.addedNodes
				for (let j = 0; j < added.length; j++) {
					const node : any = added[j]
					if (node == null || node.nodeType !== 1) {
						continue
					}
					const tag = String(node.tagName || '').toUpperCase()
					if (tag == 'STYLE') {
						needApply = true
					} else if (tag == 'LINK' && String(node.rel || '').toLowerCase() == 'stylesheet') {
						needApply = true
						node.addEventListener('load', () => {
							scheduleWebStylesheetApply()
						})
					}
				}
			}
			if (needApply) {
				scheduleWebStylesheetApply()
			}
		})
		observer.observe(document.head, { childList: true, subtree: true, characterData: true })
	}

	if (!webMessageBound) {
		webMessageBound = true
		window.addEventListener('message', (event : MessageEvent) => {
			try {
				if (event.origin != window.location.origin) {
					return
				}
				const data : any = event.data
				if (data != null && data.type == 'vapor-demo-theme' && isSupportedThemeMode(data.theme)) {
					setDemoThemeMode(data.theme)
				}
			} catch {}
		})
	}
}
// #endif

function syncWebNativeBars(resolved : DemoResolvedTheme, _forceTabBar : boolean = false) : void {
	// #ifdef WEB
	const isDark = resolved == 'dark'
	if (hasActivePage()) {
		try {
			uni.setNavigationBarColor({
				frontColor: isDark ? DARK_NAV_FRONT : LIGHT_NAV_FRONT,
				backgroundColor: isDark ? DARK_NAV_BG : LIGHT_NAV_BG,
				fail: () => {}
			})
		} catch {}
	}
	// 底部导航已改用自定义 vp-tabbar（demo-app-tabbar），由组件内置深浅色主题自适应，不再调用 uni.setTabBarStyle
	// #endif
}

function applyThemeMode(mode : DemoThemeMode) : void {
	demoThemeMode.value = mode

	// #ifdef APP
	try {
		uni.setAppTheme({
			theme: mode,
			fail: () => {}
		})
	} catch {}
	resolvedDemoTheme.value = mode == 'auto' ? readSystemTheme() : mode
	// #endif

	// #ifdef WEB
	const nextResolved : DemoResolvedTheme = mode == 'auto' ? readSystemTheme() : mode
	resolvedDemoTheme.value = nextResolved
	applyWebStylesheets(mode)
	applyWebDocumentSurface(nextResolved)
	syncWebNativeBars(nextResolved)
	// #endif

	// #ifdef MP
	resolvedDemoTheme.value = readSystemTheme()
	// #endif
}

let platformListenerBound = false

function bindPlatformThemeListeners() : void {
	if (platformListenerBound) {
		return
	}
	platformListenerBound = true

	// #ifdef APP
	try {
		uni.onAppThemeChange((res : any) => {
			if (res != null && (res.appTheme == 'dark' || res.appTheme == 'light')) {
				resolvedDemoTheme.value = res.appTheme == 'dark' ? 'dark' : 'light'
			}
		})
	} catch {}
	// #endif

	// #ifdef MP
	try {
		if (typeof (uni as any).onHostThemeChange == 'function') {
			;(uni as any).onHostThemeChange((res : any) => {
				if (res != null && (res.hostTheme == 'dark' || res.hostTheme == 'light')) {
					resolvedDemoTheme.value = res.hostTheme == 'dark' ? 'dark' : 'light'
				}
			})
		}
	} catch {}
	// #endif

	// #ifdef WEB
	bindWebWatchers()
	// #endif
}

/** 在 main.ts 启动阶段调用一次：恢复上次主题偏好并绑定平台主题监听 */
export function initDemoTheme() : void {
	if (initialized) {
		return
	}
	initialized = true
	bindPlatformThemeListeners()
	applyThemeMode(readSavedThemeMode())
}

/** 切换示例项目全局主题模式并持久化 */
export function setDemoThemeMode(mode : DemoThemeMode) : void {
	if (!initialized) {
		initDemoTheme()
	}

	// #ifdef MP
	if (mode != 'auto') {
		demoThemeMode.value = 'auto'
		resolvedDemoTheme.value = readSystemTheme()
		const isEn = getLocale() == 'en'
		uni.showToast({
			title: isEn
				? 'Mini Program follows WeChat/System Dark Mode'
				: '小程序外观跟随微信/系统深色设置',
			icon: 'none'
		})
		return
	}
	// #endif

	saveThemeMode(mode)
	applyThemeMode(mode)
}

/** 子页面快捷按钮：一键在浅色与深色之间即时切换 */
export function toggleDemoDarkMode() : void {
	const nextMode : DemoThemeMode = resolvedDemoTheme.value == 'dark' ? 'light' : 'dark'
	setDemoThemeMode(nextMode)
}

/** 在 App.uvue onAppShow 中调用：切回前台时同步系统主题 */
export function syncDemoSystemTheme() : void {
	if (!initialized) {
		initDemoTheme()
		return
	}
	if (demoThemeMode.value == 'auto') {
		applyThemeMode('auto')
	} else {
		// #ifdef WEB
		applyWebStylesheets(demoThemeMode.value)
		applyWebDocumentSurface(resolvedDemoTheme.value)
		// #endif
	}
}

/** 在页面 onShow 中调用：确保 Web 端异步加载样式表与导航栏/TabBar 配色同步 */
export function syncDemoPageThemeChrome(isTabBar : boolean = false) : void {
	if (!initialized) {
		initDemoTheme()
	}
	// #ifdef WEB
	applyWebStylesheets(demoThemeMode.value)
	applyWebDocumentSurface(resolvedDemoTheme.value)
	syncWebNativeBars(resolvedDemoTheme.value, isTabBar)
	scheduleWebStylesheetApply()
	// #endif
}
