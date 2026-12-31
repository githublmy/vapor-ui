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

import { computed, ref, type ComputedRef, type Ref } from 'vue'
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

/** 响应式语言状态（惰性初始化并订阅 core 变更，避免模块加载期产生副作用阻塞 Tree-Shaking） */
let currentLocaleRef : Ref<string> | null = null
let localeVersion : Ref<number> | null = null

function ensureReactiveLocale() : { currentLocaleRef : Ref<string>; localeVersion : Ref<number> } {
	if (currentLocaleRef == null || localeVersion == null) {
		const locRef = ref<string>(getLocale())
		const verRef = ref<number>(0)
		currentLocaleRef = locRef
		localeVersion = verRef
		subscribeLocale((nextLocale : string) => {
			locRef.value = nextLocale
			verRef.value += 1
		})
	}
	return { currentLocaleRef, localeVersion }
}

/** 响应式当前语言只读引用 */
export const currentLocale : ComputedRef<string> = /*#__PURE__*/ computed<string>(() => {
	const state = ensureReactiveLocale()
	void state.localeVersion.value
	return state.currentLocaleRef.value
})

/** 响应式翻译函数：在 template 或 computed 内调用可自动追踪语言与词条变化 */
export function translate(path : string, params? : LocaleParams) : string {
	const state = ensureReactiveLocale()
	void state.localeVersion.value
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
