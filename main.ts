import App from './App.uvue'

import { createSSRApp } from 'vue'
import { createPinia } from 'pinia'
import { createPersistedState } from '@/uni_modules/vapor-ui/utils'
import { initDemoLocale } from './utils/demo-locale'
import { initDemoTheme } from './utils/demo-theme'

export function createApp() {
	const app = createSSRApp(App)
	const pinia = createPinia()
	// 注册 vapor-ui 的 Pinia 持久化插件
	pinia.use(createPersistedState())
	app.use(pinia)
	// 初始化示例项目国际化（注册英文包并默认跟随系统语言）
	initDemoLocale()
	// 初始化示例项目主题（默认跟随系统，支持手动切换浅色 / 深色）
	initDemoTheme()
	return {
		app
	}
}
