/**
 * vapor-ui 国际化统一入口（Vue 3 响应式适配层）
 *
 * 业务侧快速切换英文示例：
 *   import { setLocale } from '@/uni_modules/vapor-ui/locale'
 *   import en from '@/uni_modules/vapor-ui/locale/lang/en'
 *   setLocale('en', en)
 *
 * 局部覆盖单个组件文案示例：
 *   import { addLocale } from '@/uni_modules/vapor-ui/locale'
 *   addLocale('zh-Hans', { modal: { confirm: '我知道了' } })
 *
 * 组件内响应式消费示例：
 *   const { locale, t } = useLocale()
 *   const confirmText = computed(() => props.confirmText || t('modal.confirm'))
 */

import { computed, ref, type ComputedRef } from 'vue'
import {
	addLocale,
	getFallbackLocale,
	getLocale,
	getLocaleMessages,
	hasLocale,
	normalizeLocale,
	resetLocale,
	setFallbackLocale,
	setLocale,
	subscribeLocale,
	t as rawT
} from './core'
import {
	followSystemLocale,
	getSystemLocale,
	syncSystemLocale
} from './system'
import type { FollowSystemLocaleOptions } from './system'
import { zhHans } from './lang/zh-Hans'
import type {
	DeepPartial,
	LocaleChangeListener,
	LocaleMessages,
	LocaleParams,
	PartialLocaleMessages
} from './types'

/** 响应式当前语言标签（只读视图通过 useLocale().locale 暴露） */
const currentLocaleRef = ref<string>(getLocale())

/** 响应式修订版本号：语言切换或词条热覆写时递增，驱动所有依赖 t() 的 computed / 模板刷新 */
const localeVersion = ref<number>(0)

subscribeLocale((nextLocale : string) => {
	currentLocaleRef.value = nextLocale
	localeVersion.value += 1
})

/** 响应式当前语言只读引用 */
export const currentLocale : ComputedRef<string> = computed<string>(() => {
	void localeVersion.value
	return currentLocaleRef.value
})

/** 响应式翻译函数：在 template 或 computed 内调用可自动追踪语言与词条变化 */
export function translate(path : string, params? : LocaleParams) : string {
	void localeVersion.value
	return rawT(path, params)
}

export type UseLocaleReturn = {
	/** 当前生效语言（响应式只读） */
	locale : ComputedRef<string>
	/** 响应式翻译函数 */
	t : (path : string, params? : LocaleParams) => string
}

/** 组件内国际化组合式函数 */
export function useLocale() : UseLocaleReturn {
	return {
		locale: currentLocale,
		t: translate
	}
}

export {
	addLocale,
	followSystemLocale,
	getFallbackLocale,
	getLocale,
	getLocaleMessages,
	getSystemLocale,
	hasLocale,
	normalizeLocale,
	resetLocale,
	setFallbackLocale,
	setLocale,
	subscribeLocale,
	syncSystemLocale,
	rawT as t,
	zhHans
}

export type {
	DeepPartial,
	FollowSystemLocaleOptions,
	LocaleChangeListener,
	LocaleMessages,
	LocaleParams,
	PartialLocaleMessages
}
