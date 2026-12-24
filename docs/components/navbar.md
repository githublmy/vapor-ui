---
pageClass: has-phone-preview
---

# Navbar 导航栏

面向自定义导航栏页面（`navigationStyle: "custom"`）与局部顶栏的跨端导航栏组件：内置顶部状态栏安全占位与微信小程序右上角胶囊自动避让，支持固定吸顶与零抖动文档流占位、居中 / 左对齐标题与副标题、返回 + 首页双键胶囊、自动返回与异步拦截钩子、品牌纯色 / 渐变 / 毛玻璃表面、沉浸式滚动渐显以及 `#left` / `#title` / `#right` / `#bottom` 全方位扩展插槽。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="navbar" title="Navbar 导航栏" />

## 基础用法

默认开启左侧返回图标（`left-arrow`）、顶部状态栏安全占位（`safe-area-inset-top`）与底部 1px 分割线（`border`）。设置 `fixed` 与 `placeholder` 可将导航栏固定在页面顶部并自动保留等高文档流占位：

```html
<!-- 常规自定义页面导航栏（吸顶 + 自动占位 + 自动返回） -->
<vp-navbar
	title="商品详情"
	fixed
	placeholder
	auto-back
	right-text="分享"
	@click-right="onShare"
/>

<!-- 带副标题与右侧图标 -->
<vp-navbar
	title="项目群聊（18）"
	subtitle="全员在线 · 刚刚更新"
	right-icon="ellipsis"
	@click-left="onBack"
	@click-right="onMore"
/>
```

## 双键胶囊与标题对齐

- 同时开启 `left-arrow`（默认 `true`）与 `show-home` 时，左侧自动组合为「返回 | 首页」双键胶囊；当落地页无上一页时可关闭 `:left-arrow="false"` 仅保留独立首页按钮。
- 设置 `title-align="left"` 可切换为靠左排列，适合嵌入搜索框、工作台标题或右侧操作较多的场景。

```html
<!-- 返回 + 首页双键胶囊，并支持页面栈为空时自动回到首页 -->
<vp-navbar
	title="订单详情"
	show-home
	auto-back
	home-url="/pages/index/index"
	home-open-type="reLaunch"
/>

<!-- 靠左标题 -->
<vp-navbar title="工作台" subtitle="项目概览" title-align="left" right-icon="setting" />
```

## 自动返回与异步拦截

开启 `auto-back` 后，点击返回按钮会自动调用 `uni.navigateBack`（页面栈仅剩 1 页且配置了 `home-url` 时自动回退到首页）。传入 `before-back` 钩子可在表单未保存等场景进行同步或异步拦截：

```html
<vp-navbar title="编辑资料" auto-back :before-back="confirmLeave" />
```

```ts
function confirmLeave() : Promise<boolean> {
	return new Promise((resolve) => {
		uni.showModal({
			title: '提示',
			content: '当前内容尚未保存，确定离开吗？',
			success: (res) => resolve(res.confirm)
		})
	})
}
```

## 品牌色、渐变与毛玻璃

- `background` 支持纯色与三参数 `linear-gradient(<direction>, <start>, <stop>)`（App 端自动走 `background-image` 渲染），搭配 `color` 可一次性设置标题与左右图标/文案颜色。
- 开启 `blur` 可启用半透明毛玻璃背景（传 `true` 默认 `12px`，也可传入自定义像素值）。

```html
<!-- 渐变顶栏 -->
<vp-navbar
	title="限时活动"
	:border="false"
	background="linear-gradient(to right, #2563eb, #0ea5e9)"
	color="#ffffff"
	right-text="规则"
/>

<!-- 毛玻璃固定顶栏 -->
<vp-navbar title="发现" fixed placeholder blur shadow />
```

## 沉浸式滚动渐显

开启 `immersive` 并绑定页面滚动距离 `scroll-top`：页面顶部时背景透明、前景自动切换为 `immersive-color`（默认 `#ffffff`）以在头图上保持清晰对比度；随着页面下滑，背景层平滑渐显并在越过中点后切换为常规浅/深色主题前景与底部分割线：

```html
<vp-navbar
	title="商品详情"
	fixed
	immersive
	show-home
	:scroll-top="scrollTop"
	:scroll-threshold="120"
	right-icon="share"
/>
```

```ts
import { ref } from 'vue'

const scrollTop = ref<number>(0)

onPageScroll((e) => {
	scrollTop.value = e.scrollTop
})
```

## 自定义插槽与底部扩展

通过 `#left`、`#title`、`#right` 与 `#bottom` 插槽可灵活组合搜索栏、多操作图标或吸顶标签栏；`#bottom` 扩展区域高度会自动计入 `placeholder` 占位与 `getMetrics()` 返回的总高度：

```html
<!-- 搜索栏顶栏 -->
<vp-navbar title-align="left" :height="50" fixed placeholder>
	<template #title>
		<vp-search v-model="keyword" size="small" background="transparent" :show-action="false" />
	</template>
	<template #right>
		<vp-icon name="scan" :size="20" @click="onScan" />
	</template>
</vp-navbar>

<!-- 导航栏 + 底部吸顶标签 -->
<vp-navbar title="发现广场" :left-arrow="false" fixed placeholder>
	<template #bottom>
		<vp-tabs v-model="activeTab" :items="tabs" />
	</template>
</vp-navbar>
```

## 读取导航栏尺寸

通过 `@layout` 事件或模板 `ref` 调用 `getMetrics()` / `refresh()` 可读取状态栏、主体栏、底部扩展区、整体总高度与小程序胶囊右侧避让宽度（单位 `px`）：

```html
<vp-navbar ref="navbarRef" title="首页" fixed placeholder @layout="onNavbarLayout" />
```

```ts
import { ref } from 'vue'
import type { NavbarInstance, NavbarMetrics } from '@/uni_modules/vapor-ui/components/vp-navbar/types'

const navbarRef = ref<NavbarInstance | null>(null)

function onNavbarLayout(metrics : NavbarMetrics) {
	console.log('总高度', metrics.totalHeight, '胶囊右侧避让', metrics.capsuleRightInset)
}
```

## 属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `title` | `string` | `''` | 主标题文案（单行超长自动省略） |
| `subtitle` | `string` | `''` | 副标题文案（位于主标题下方） |
| `titleAlign` | `'center' \| 'left'` | `'center'` | 标题对齐方式：`center` 视觉居中（自动对称避让左右操作与小程序胶囊）；`left` 靠左填充 |
| `leftArrow` | `boolean` | `true` | 是否显示左侧返回图标 |
| `leftText` | `string` | `''` | 左侧辅助文案（如「返回」「取消」） |
| `leftIcon` | `string` | `'left'` | 左侧图标名称（`vp-icon` 图标名） |
| `leftIconSize` | `number \| string` | `20` | 左侧图标尺寸，数字按 `px` 处理 |
| `leftDisabled` | `boolean` | `false` | 是否禁用左侧返回按钮 |
| `showHome` | `boolean` | `false` | 是否显示首页按钮；与 `leftArrow` 同开时自动组合为双键胶囊 |
| `homeIcon` | `string` | `'home'` | 首页图标名称（`vp-icon` 图标名） |
| `homeUrl` | `string` | `''` | 首页跳转路径；点击首页按钮或 `autoBack` 遇单页栈时自动跳转 |
| `homeOpenType` | `'reLaunch' \| 'switchTab' \| 'redirectTo'` | `'reLaunch'` | 首页跳转方式 |
| `autoBack` | `boolean` | `false` | 点击左侧返回按钮是否自动调用 `uni.navigateBack` |
| `backDelta` | `number` | `1` | `autoBack` 自动返回的页面层数 |
| `beforeBack` | `(() => boolean \| Promise<boolean>) \| null` | `null` | `autoBack` 返回前拦截钩子，返回 `false` 取消返回 |
| `rightText` | `string` | `''` | 右侧操作文案 |
| `rightIcon` | `string` | `''` | 右侧图标名称（`vp-icon` 图标名） |
| `rightIconSize` | `number \| string` | `20` | 右侧图标尺寸，数字按 `px` 处理 |
| `rightDisabled` | `boolean` | `false` | 是否禁用右侧操作按钮 |
| `fixed` | `boolean` | `false` | 是否固定定位在页面顶部（`position: fixed`） |
| `placeholder` | `boolean` | `false` | 开启 `fixed` 时是否在原文档流位置保留等高占位 |
| `zIndex` | `number` | `900` | `fixed` 固定定位时的层叠顺序 |
| `height` | `number \| string` | `44` | 导航主体栏高度（不含状态栏），数字按 `px` 处理 |
| `safeAreaInsetTop` | `boolean` | `true` | 是否开启顶部状态栏安全占位（`var(--status-bar-height, 0px)`） |
| `statusBarHeight` | `number \| string \| null` | `null` | 手动覆盖顶部状态栏高度（传 `0` 显式归零，传 `null` 跟随系统） |
| `avoidCapsule` | `boolean` | `true` | 微信小程序端是否自动避让右上角系统胶囊按钮 |
| `border` | `boolean` | `true` | 是否显示底部 1px 分割线（透明态与沉浸顶部阶段自动隐藏） |
| `shadow` | `boolean` | `false` | 是否显示底部轻阴影 |
| `transparent` | `boolean` | `false` | 是否全透明背景（无底色与底线） |
| `blur` | `boolean \| number \| string` | `false` | 毛玻璃背景模糊；传 `true` 默认 `12px`，也可指定具体模糊半径 |
| `immersive` | `boolean` | `false` | 是否开启滚动渐显沉浸模式 |
| `scrollTop` | `number` | `0` | 沉浸模式下外部页面当前纵向滚动距离（`px`） |
| `scrollThreshold` | `number` | `120` | 沉浸模式下背景完全不透明的滚动阈值（`px`） |
| `immersiveColor` | `string` | `'#ffffff'` | 沉浸顶部透明阶段的前景色 |
| `background` | `string` | `''` | 自定义背景（支持纯色与三参数 `linear-gradient`） |
| `color` | `string` | `''` | 统一前景色（作用于标题与左右图标/文案） |
| `titleColor` | `string` | `''` | 主标题自定义颜色（优先级高于 `color`） |
| `leftColor` | `string` | `''` | 左侧图标与文案自定义颜色（优先级高于 `color`） |
| `rightColor` | `string` | `''` | 右侧图标与文案自定义颜色（优先级高于 `color`） |
| `hoverStayTime` | `number` | `70` | 按钮按压反馈停留时长（`ms`） |
| `customClass` | `string` | `''` | 导航栏根节点外部样式类 |
| `customTitleClass` | `string` | `''` | 主标题文本外部样式类 |
| `customLeftClass` | `string` | `''` | 左侧容器外部样式类 |
| `customRightClass` | `string` | `''` | 右侧容器外部样式类 |

## 事件

| 事件 | 说明 | 参数 |
| --- | --- | --- |
| `click-left` | 点击左侧返回区域时触发 | `event: UniPointerEvent` |
| `click-home` | 点击首页按钮时触发 | `event: UniPointerEvent` |
| `click-title` | 点击主标题 / 副标题区域时触发 | `event: UniPointerEvent` |
| `click-right` | 点击右侧操作区域时触发 | `event: UniPointerEvent` |
| `layout` | 导航栏高度、状态栏或小程序胶囊尺寸变化时触发 | `metrics: NavbarMetrics` |

## 插槽

| 插槽名 | 作用域参数 | 说明 |
| --- | --- | --- |
| `left` | `{ metrics, immersiveProgress, isImmersiveLight }` | 自定义左侧区域 |
| `title` | `{ title, subtitle, metrics, immersiveProgress, isImmersiveLight }` | 自定义中间标题区域（如嵌入搜索框） |
| `right` | `{ metrics, immersiveProgress, isImmersiveLight }` | 自定义右侧操作区域 |
| `bottom` | `{ metrics, immersiveProgress, isImmersiveLight }` | 导航主体下方扩展区（如挂载 `vp-tabs`，与导航栏同步吸顶并计入占位） |

## 方法

通过模板 `ref` 调用：

| 方法名 | 参数 | 返回值 | 说明 |
| --- | --- | --- | --- |
| `getMetrics` | — | `NavbarMetrics` | 获取当前导航栏布局尺寸副本（`statusBarHeight` / `barHeight` / `bottomHeight` / `totalHeight` / `capsuleWidth` / `capsuleRightInset`） |
| `refresh` | — | `NavbarMetrics` | 重新读取状态栏、小程序胶囊与固定占位高度 |

## 跨端与主题说明

- **微信小程序端**：在 `pages.json` 中为页面配置 `"navigationStyle": "custom"` 后，开启默认的 `avoid-capsule` 与 `safe-area-inset-top` 即可自动读取 `uni.getMenuButtonBoundingClientRect()` 避让右上角胶囊并同步对称收缩居中标题区域，避免遮挡与重叠。
- **App 蒸汽模式**：支持深浅色自动切换，左右操作按钮按压采用前景不透明度反馈（浅色 `0.45` / 深色及沉浸态 `0.55`），双键胶囊按压态采用独立顶层深色类避免深色模式下按下闪浅色底；背景渐变自动映射至 `background-image`，并遵循三参数 `linear-gradient` 规范。
- **主题定制**：支持 `--vp-navbar-bg`、`--vp-navbar-blur-bg`、`--vp-navbar-title-color`、`--vp-navbar-subtitle-color`、`--vp-navbar-action-color`、`--vp-navbar-disabled-color`、`--vp-navbar-border-color`、`--vp-navbar-hover-bg`、`--vp-navbar-capsule-bg`、`--vp-navbar-capsule-border` 及对应 `-dark` 变量，详见 [主题定制](/guide/theming)。
