---
pageClass: has-phone-preview
---

# Pinia 状态持久化

`createPersistedState()` 是一个 Pinia 插件，基于 `uni.getStorageSync` / `uni.setStorageSync` 保存 store 状态，应用重启后自动恢复。适配 **uni-app x（Vapor）** 与 **uni-app Vue3**。

## 引入

```ts
import { createPersistedState } from '@/uni_modules/vapor-ui/utils'
```

> `@` 指向项目根目录；也可以按相对路径导入，例如 `../../uni_modules/vapor-ui/utils`。uni-app x（HBuilderX 5.25+）与 HBuilderX 创建的项目已内置 Pinia；使用 CLI / npm 创建的项目请先自行安装。

<PhonePreview name="persist" title="Pinia 状态持久化" path="pages/tool/persist" />

## 注册

在 `main.ts` / `main.js` 中创建 Pinia 时注册插件：

```ts
import App from './App.uvue'
import { createSSRApp } from 'vue'
import { createPinia } from 'pinia'
import { createPersistedState } from '@/uni_modules/vapor-ui/utils'

const pinia = createPinia()
pinia.use(createPersistedState())

export function createApp() {
	const app = createSSRApp(App)
	app.use(pinia)
	return { app }
}
```

## 在 store 中声明

通过 `defineStore` 的 `persist` 选项开启持久化，未声明的 store 不会被处理：

```ts
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

// 整个 state 持久化
export const useConfigStore = defineStore('config', () => {
	const theme = ref('light')
	const lang = ref('zh-CN')
	return { theme, lang }
}, { persist: true })

// 只持久化指定字段（推荐）
export const useUserStore = defineStore('user', () => {
	const token = ref('')
	const name = ref('')
	const tempData = ref<string>('') // 不会持久化
	return { token, name, tempData }
}, {
	persist: {
		paths: ['token', 'name']
	}
})

// 自定义 key 前缀 + 防抖
export const useCartStore = defineStore('cart', () => {
	const items = ref<string[]>([])
	const totalCount = computed(() => items.value.length) // computed 不会持久化
	return { items, totalCount }
}, {
	persist: {
		paths: ['items'],
		prefix: 'myapp',  // storage key: myapp_cart
		debounce: 200     // 200ms 防抖
	}
})
```

## 全局配置

`createPersistedState(globalOptions?)`：

| 参数 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `prefix` | `string` | `'pinia'` | 全局 storage key 前缀 |
| `debounce` | `number` | `0` | 全局写入防抖毫秒数，`0` 表示立即写入 |

## Store 配置

`defineStore(id, setup, { persist })`：

| 参数 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `persist` | `boolean \| PersistOptions` | `false` | `false` 或不声明则不持久化 |
| `persist.paths` | `string[]` | `null` | 只持久化这些字段，支持点号嵌套路径（如 `'user.token'`）；不传则持久化整个 state；传空数组 `[]` 则不持久化任何字段 |
| `persist.prefix` | `string` | 全局 `prefix` | 当前 store 的 key 前缀；传空串 `''` 时直接使用 `store.$id` 不拼下划线 |
| `persist.key` | `string` | - | 完整 storage key，指定后不再拼接前缀和 store id |
| `persist.debounce` | `number` | 全局 `debounce` | 当前 store 的写入防抖毫秒数 |

## Storage Key 规则

优先级：`persist.key` > `persist.prefix` > 全局 `prefix`。

- 指定 `key`：直接作为 storage key，例如 `key: 'my_cart'` → `my_cart`
- 未指定 `key` 且 `prefix` 非空：`${prefix}_${store.$id}`，例如默认前缀 + `user` → `pinia_user`
- 未指定 `key` 且 `prefix: ''`：直接使用 `${store.$id}`，不额外拼接下划线

需要清除某个 store 的持久化数据时，用相同的 key 调用 `uni.removeStorageSync(key)`。

## 持久化范围

插件只持久化 `ref` 类型的 state。以下内容不会被持久化：

- `computed` 计算属性（由 state 派生，恢复后自动重建）
- methods 函数
- 未列在 `paths` 中的字段

数据通过 `JSON.stringify` / `JSON.parse` 序列化，`Date`、`Map`、`Set`、`undefined` 等值无法原样恢复，建议存字符串或普通对象（例如把时间存成 ISO 字符串）。如需持久化某个值，请把它定义为 `ref` 并加入 `paths`。

## TypeScript 类型提示

如果 store 的 `persist` 选项出现类型报错，可在 `env.d.ts` 或任意 `.d.ts` 中补充 Pinia 的模块声明：

```ts
import type { PersistConfig } from '@/uni_modules/vapor-ui/utils'
import type { StateTree } from 'pinia'

declare module 'pinia' {
	export interface DefineStoreOptionsBase<S extends StateTree, Store> {
		persist? : PersistConfig
	}
}
```

## 跨端说明

插件只依赖 `uni.getStorageSync` / `uni.setStorageSync`，全端可用：

- uni-app x（Vapor 模式）：HBuilderX 5.25+ 内置 Pinia 3.0.4，直接使用标准 Pinia
- uni-app Vue3：App（Android / iOS）、H5、各家小程序、HarmonyOS
- **不兼容** uni-app Vue2（Pinia 本身不支持 Vue2）

## 注意事项

1. 建议始终显式指定 `paths`，避免把临时 state 一起写入 storage。
2. storage 容量有限且不加密，不要持久化大量数据或明文密码等敏感信息。
3. 防抖期间应用被强杀可能丢失最后一次写入，关键数据建议 `debounce: 0`。
4. 恢复时只按当前 `paths` 覆盖字段，字段结构变化不会清空 store 中的其他状态。
5. 多个 store 使用相同的 `key` 会互相覆盖，除非确实需要共享同一份数据。
