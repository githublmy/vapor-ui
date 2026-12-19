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

const appDarkRef = ref<boolean>(false)
let initialized = false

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

function ensureAppThemeListener() : void {
	if (initialized) {
		return
	}
	initialized = true
	// #ifdef APP
	appDarkRef.value = readAppDark()
	try {
		if (typeof uni.onAppThemeChange == 'function') {
			uni.onAppThemeChange((res : any) => {
				if (res != null && (res.appTheme == 'dark' || res.appTheme == 'light')) {
					appDarkRef.value = res.appTheme == 'dark'
				}
			})
		}
	} catch {}
	// #endif
}

export function useAppDarkMode() {
	ensureAppThemeListener()
	return appDarkRef
}
