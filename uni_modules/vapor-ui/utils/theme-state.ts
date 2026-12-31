/**
 * App 蒸汽模式深色主题状态单例
 *
 * 说明：
 *   App 蒸汽模式下，view 的 hover-class 动态挂载时不会命中 @media (prefers-color-scheme: dark)
 *   内部覆写的样式，可能导致深色模式下按下瞬间闪浅色背景。
 *   此模块仅在 APP 端注册一次全局主题监听（多实例复用，避免重复订阅），
 *   用于给 hover-class 动态切换到顶层深色按压类；
 *   Web 端（含 CSSOM 动态换肤）与小程序端恒返回 false，继续由标准 @media 驱动。
 */

import { ref } from 'vue'

const appDarkRef = /*#__PURE__*/ ref<boolean>(false)
let appInitialized = false

const fullDarkRef = /*#__PURE__*/ ref<boolean>(false)
let fullInitialized = false

function readAppDark() : boolean {
	// #ifdef APP
	try {
		const baseInfo : any = uni.getAppBaseInfo()
		if (baseInfo != null) {
			if (baseInfo.appTheme == 'dark') {
				return true
			}
			if (baseInfo.appTheme == 'light') {
				return false
			}
		}
	} catch {}
	try {
		const deviceInfo : any = uni.getDeviceInfo()
		if (deviceInfo != null && deviceInfo.osTheme == 'dark') {
			return true
		}
	} catch {}
	// #endif
	return false
}

function readFullDark() : boolean {
	// #ifdef APP
	return readAppDark()
	// #endif
	// #ifdef WEB
	try {
		if (typeof document != 'undefined' && document.documentElement != null) {
			const rootEl = document.documentElement
			const explicit =
				rootEl.getAttribute('data-demo-theme') ||
				rootEl.getAttribute('data-theme') ||
				(rootEl.style != null ? rootEl.style.colorScheme : '')
			if (explicit == 'dark') return true
			if (explicit == 'light') return false
		}
		if (typeof window != 'undefined' && typeof window.matchMedia == 'function') {
			return window.matchMedia('(prefers-color-scheme: dark)').matches === true
		}
	} catch {}
	return false
	// #endif
	// #ifdef MP
	try {
		if (typeof uni.getAppBaseInfo == 'function') {
			const info : any = uni.getAppBaseInfo()
			if (info != null && info.theme == 'dark') {
				return true
			}
		}
	} catch {}
	return false
	// #endif
	return false
}

function ensureAppThemeListener() : void {
	if (appInitialized) {
		return
	}
	appInitialized = true
	// #ifdef APP
	const syncApp = () : void => {
		const dark = readAppDark()
		appDarkRef.value = dark
		if (fullInitialized) {
			fullDarkRef.value = dark
		}
	}
	syncApp()
	try {
		if (typeof uni.onAppThemeChange == 'function') {
			uni.onAppThemeChange((res : any) => {
				if (res != null && (res.appTheme == 'dark' || res.appTheme == 'light')) {
					const dark = res.appTheme == 'dark'
					appDarkRef.value = dark
					if (fullInitialized) {
						fullDarkRef.value = dark
					}
				}
			})
		}
	} catch {}
	try {
		if (typeof uni.onOsThemeChange == 'function') {
			uni.onOsThemeChange(() => {
				syncApp()
			})
		}
	} catch {}
	// #endif
}

function ensureFullThemeListener() : void {
	if (fullInitialized) {
		return
	}
	fullInitialized = true
	// #ifdef APP
	ensureAppThemeListener()
	fullDarkRef.value = appDarkRef.value
	// #endif
	// #ifndef APP
	fullDarkRef.value = readFullDark()
	// #ifdef WEB
	try {
		const syncWebDark = () : void => {
			fullDarkRef.value = readFullDark()
		}
		if (typeof window != 'undefined' && typeof window.matchMedia == 'function') {
			const mq = window.matchMedia('(prefers-color-scheme: dark)')
			if (typeof mq.addEventListener == 'function') {
				mq.addEventListener('change', syncWebDark)
			} else if (typeof mq.addListener == 'function') {
				mq.addListener(syncWebDark)
			}
		}
		if (typeof MutationObserver != 'undefined' && typeof document != 'undefined' && document.documentElement != null) {
			const observer = new MutationObserver(syncWebDark)
			observer.observe(document.documentElement, {
				attributes: true,
				attributeFilter: ['style', 'data-demo-theme', 'data-theme', 'class']
			})
		}
	} catch {}
	// #endif
	// #ifdef MP
	try {
		const onMpTheme = (res : any) : void => {
			if (res != null && (res.theme == 'dark' || res.theme == 'light')) {
				fullDarkRef.value = res.theme == 'dark'
			}
		}
		if (typeof uni.onThemeChange == 'function') {
			uni.onThemeChange(onMpTheme)
		} else if (typeof (uni as any).onHostThemeChange == 'function') {
			(uni as any).onHostThemeChange(onMpTheme)
		}
	} catch {}
	// #endif
	// #endif
}

/** 仅 App 端响应深色态（Web / 小程序恒为 false，专供 App 端 hover-class 切换） */
export function useAppDarkMode() {
	ensureAppThemeListener()
	return appDarkRef
}

/** 全端（App / Web / 小程序）单例深色模式响应状态（供原生控件如 picker-view 蒙层配色使用） */
export function useDarkMode() {
	ensureFullThemeListener()
	return fullDarkRef
}
