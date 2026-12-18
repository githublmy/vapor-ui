---
pageClass: has-phone-preview
---

# 国际化 locale

vapor-ui 内置零外部依赖的轻量级函数式国际化模块，默认内置简体中文（`zh-Hans`），英文包（`en`）及其他自定义语种按需导入并支持 Tree-Shaking；一处切换即可驱动全应用所有页面的内置组件文案、表单默认校验提示与网络请求错误文案实时刷新。

<PhonePreview name="locale" title="国际化 locale" path="pages/tool/locale" />

## 引入

```ts
import {
	setLocale,
	addLocale,
	useLocale,
	getLocale,
	getSystemLocale,
	followSystemLocale,
	syncSystemLocale
} from '@/uni_modules/vapor-ui/locale'
```

也可以从 `@/uni_modules/vapor-ui/utils` 统一导入上述方法。

## 快速上手

### 1. 手动切换为英文

英文语言包位于 `@/uni_modules/vapor-ui/locale/lang/en`，按需导入后传给 `setLocale`（未导入时不进入构建产物）：

```ts
import { setLocale } from '@/uni_modules/vapor-ui/locale'
import en from '@/uni_modules/vapor-ui/locale/lang/en'

// 切换英文（实时驱动全站组件与工具刷新）
setLocale('en', en)

// 切回默认简体中文（兼容 zh-CN / zh-Hans 等 BCP 47 别名）
setLocale('zh-Hans')
```

### 2. 自动跟随系统语言

在 `main.ts` 中调用 `followSystemLocale()` 传入需要跟随的语言包；当系统语言命中已注册语种时自动切换，未命中时静默回退至默认语言（`zh-Hans`）：

```ts
// main.ts
import { followSystemLocale } from '@/uni_modules/vapor-ui/locale'
import en from '@/uni_modules/vapor-ui/locale/lang/en'

followSystemLocale({ en })
```

App 端若希望用户切到手机系统设置修改语言后切回应用时即时更新，可在 `App.uvue` 的 `onAppShow` 中调用一次 `syncSystemLocale()`：

```ts
// App.uvue
import { syncSystemLocale } from '@/uni_modules/vapor-ui/locale'

onAppShow(() => {
	syncSystemLocale()
})
```

> Web、微信小程序与支付宝小程序端调用 `followSystemLocale()` 时会自动监听 `uni.onLocaleChange`，无需手动同步。

## 词条热覆写

不需要替换整份语言包，通过 `addLocale()` 可对已有语种的单个或部分组件文案做深合并覆写：

```ts
import { addLocale } from '@/uni_modules/vapor-ui/locale'

// 仅修改弹窗确定按钮文案，其余词条保持不变
addLocale('zh-Hans', {
	modal: {
		confirm: '我知道了'
	}
})
```

文案生效优先级：**组件显式传入的 `props` > 当前语言包（含 `addLocale` 覆写） > `fallbackLocale`（默认 `zh-Hans`）**。

## 添加额外语言包

业务项目新增语种**无需修改 `uni_modules/vapor-ui` 源码**（避免升级插件被覆盖）。在业务目录新建语言文件，支持全量（`LocaleMessages`）或局部（`PartialLocaleMessages`，未翻译词条自动回退默认语言）：

```ts
// locale/ja.ts
import type { PartialLocaleMessages } from '@/uni_modules/vapor-ui/locale'

export const ja : PartialLocaleMessages = {
	modal: { confirm: '確認', cancel: 'キャンセル' },
	actionSheet: { cancel: 'キャンセル' },
	empty: { network: 'ネットワーク接続エラー' },
	search: { placeholder: 'キーワードを入力', action: '検索' },
	datetimePicker: {
		confirm: '確認',
		cancel: 'キャンセル',
		year: '{value}年',
		month: '{value}月',
		day: '{value}日'
	},
	form: {
		defaultField: 'この項目',
		required: '{label}は必須です',
		format: '{label}の形式が正しくありません'
	},
	request: {
		timeout: 'リクエストがタイムアウトしました',
		networkBroken: 'ネットワークが切断されました'
	}
}
```

在 `main.ts` 中注册并切换或加入系统跟随列表：

```ts
import { setLocale, followSystemLocale } from '@/uni_modules/vapor-ui/locale'
import en from '@/uni_modules/vapor-ui/locale/lang/en'
import { ja } from './locale/ja'

// 方式一：直接手动切换
setLocale('ja', ja)

// 方式二：跟随系统语言（系统为 ja-JP 时自动回落命中 ja）
followSystemLocale({ en, ja })
```

## API

| 方法 | 说明 |
| --- | --- |
| `setLocale(lang, messages?)` | 切换当前语言；可选同时注册或深合并语言包，返回规范化后的语言标签 |
| `addLocale(lang, messages)` | 注册新语种或对已有语种做深合并局部覆写（不修改传入对象与内置默认包） |
| `getLocale()` | 获取当前生效语言标签（如 `'zh-Hans'` / `'en'`） |
| `hasLocale(lang)` | 判断指定语言（含 BCP 47 别名）是否已注册语言包 |
| `setFallbackLocale(lang)` | 设置词条缺失时的回退语言（默认 `'zh-Hans'`） |
| `getFallbackLocale()` | 获取当前回退语言标签 |
| `getLocaleMessages(lang?)` | 获取指定（默认当前）语言与回退语言合并后的词条快照 |
| `normalizeLocale(raw)` | 规范化 BCP 47 语言标签（如 `zh_CN` → `zh-Hans`、`zh-TW` → `zh-Hant`、`en-US` → `en`） |
| `t(path, params?)` | 同步翻译函数，支持点路径（`modal.confirm`）与 `{var}` 占位符插值 |
| `useLocale()` | Vue 3 组合式函数，返回响应式 `{ locale, t }`，供组件/页面模板自动响应切换 |
| `subscribeLocale(listener)` | 订阅语言或词条变更，返回取消订阅函数 |
| `getSystemLocale()` | 跨端读取并规范化系统/宿主语言 |
| `followSystemLocale(locales?, options?)` | 批量注册按需语言包并跟随系统语言，返回停止跟随函数；`options` 支持 `{ fallback?, watch? }` |
| `syncSystemLocale()` | 手动将当前语言重同步一次到系统语言（适用于 App 端 `onAppShow`） |

## 覆盖范围

切换语言后，以下组件默认文案与纯工具模块会同步生效：

- **组件（13 个）**：`vp-action-sheet`、`vp-modal`、`vp-picker`、`vp-datetime-picker`（含年月日时分滚轮单位）、`vp-calendar`（含快捷项、星期与年月文案）、`vp-empty`（5 种预设）、`vp-image`、`vp-page-list`、`vp-read-more`、`vp-search`、`vp-select`、`vp-tree`、`vp-upload`。
- **工具模块（2 个）**：`utils/form.ts`（`vp-form` 12 条未写 `errorMessage` 时的默认校验提示）、`utils/request/utils.ts`（`getRequestErrorText` 10 个网络错误码描述）。

## 跨端与打包说明

- **零额外依赖与 Tree-Shaking**：纯 TS + Vue 3 响应式实现，不依赖 `vue-i18n`；不导入 `lang/en` 或 `system` 辅助方法时不会增加构建产物大小。
- **跨端系统语言读取**：Web / 微信 / 支付宝小程序优先使用 `uni.getLocale()` / `uni.onLocaleChange()`；App（Android / iOS / HarmonyOS）通过条件编译自动走 `uni.getAppBaseInfo()` / `uni.getDeviceInfo()`，无需额外原生模块或隐私权限。
- **宿主层提示**：`pages.json` 导航栏/TabBar 标题在 App 端不支持 `%key%` 占位符，如需动态切换请结合 `uni.setNavigationBarTitle` / `uni.setTabBarItem` 与 `subscribeLocale()` 同步更新。
