/**
 * 示例项目国际化统一配置
 *
 * 新增语种只需两步：
 * 1. 导入语言包（可放在 uni_modules/vapor-ui/locale/lang/ 或业务根目录 locale/）
 * 2. 在 DEMO_EXTRA_LOCALES 与 DEMO_LOCALE_OPTIONS 中追加一项即可，
 *    首页与国际化工具演示页会自动渲染新语种按钮。
 */

import { ref } from 'vue'
import {
	addLocale,
	followSystemLocale,
	getSystemLocale,
	setLocale,
	syncSystemLocale
} from '@/uni_modules/vapor-ui/locale'
import type { PartialLocaleMessages } from '@/uni_modules/vapor-ui/locale'
import en from '@/uni_modules/vapor-ui/locale/lang/en'

export type DemoLocaleMode = 'system' | 'zh-Hans' | 'en'

export type DemoLocaleOption = {
	/** 语言模式标识 */
	value : DemoLocaleMode
	/** 演示页展示名称 */
	label : string
	/** 首页紧凑胶囊简称 */
	shortLabel : string
}

/** 额外注册的扩展语言包（简体中文 zh-Hans 已默认内置，无需重复放入） */
const DEMO_EXTRA_LOCALES : Record<string, PartialLocaleMessages> = {
	en
}

/** 可选语言配置表：首页与演示页统一遍历渲染 */
export const DEMO_LOCALE_OPTIONS : DemoLocaleOption[] = [
	{ value: 'system', label: '跟随系统', shortLabel: '跟随系统' },
	{ value: 'zh-Hans', label: '简体中文', shortLabel: '中文' },
	{ value: 'en', label: 'English', shortLabel: 'EN' }
]

const STORAGE_KEY = 'vapor-demo-locale-mode'

export const demoLocaleMode = ref<DemoLocaleMode>('system')

let stopFollow : (() => void) | null = null
let initialized = false

function isSupportedMode(raw : unknown) : raw is DemoLocaleMode {
	if (typeof raw != 'string') {
		return false
	}
	for (let i = 0; i < DEMO_LOCALE_OPTIONS.length; i++) {
		if (DEMO_LOCALE_OPTIONS[i].value === raw) {
			return true
		}
	}
	return false
}

function readSavedMode() : DemoLocaleMode {
	try {
		const raw = uni.getStorageSync(STORAGE_KEY)
		if (isSupportedMode(raw)) {
			return raw
		}
	} catch {}
	return 'system'
}

function saveMode(mode : DemoLocaleMode) : void {
	try {
		uni.setStorageSync(STORAGE_KEY, mode)
	} catch {}
}

function applyMode(mode : DemoLocaleMode) : void {
	demoLocaleMode.value = mode
	if (stopFollow != null) {
		stopFollow()
		stopFollow = null
	}
	if (mode == 'system') {
		stopFollow = followSystemLocale(DEMO_EXTRA_LOCALES)
	} else {
		setLocale(mode)
	}
}

/** 在 main.ts 启动阶段调用一次：注册所有扩展语言包并恢复上次语言偏好（默认跟随系统） */
export function initDemoLocale() : void {
	if (initialized) {
		return
	}
	initialized = true
	const keys = Object.keys(DEMO_EXTRA_LOCALES)
	for (let i = 0; i < keys.length; i++) {
		const key = keys[i]
		addLocale(key, DEMO_EXTRA_LOCALES[key])
	}
	applyMode(readSavedMode())
}

/** 切换示例项目的全局语言模式并持久化 */
export function setDemoLocaleMode(mode : DemoLocaleMode) : void {
	if (!initialized) {
		initDemoLocale()
	}
	saveMode(mode)
	applyMode(mode)
}

/** 在 App.uvue onAppShow 中调用：App 端切到系统设置改语言后返回时自动同步 */
export function syncDemoSystemLocale() : void {
	if (demoLocaleMode.value == 'system') {
		syncSystemLocale()
	}
}

/** 读取当前系统检测到的规范化语言标签（用于演示页展示） */
export function readDemoSystemLocale() : string {
	return getSystemLocale()
}
