---
pageClass: has-phone-preview
---

# SafeArea 安全区域

用于全面屏、刘海屏、灵动岛、折叠屏与横屏挖孔设备的跨端安全区域适配组件：无插槽时作为轻量占位块使用，传入默认插槽时自动切换为内容包裹容器；支持四边单选与多边自由组合、系统状态栏占位、最小兜底尺寸、额外留白、动态禁用、贴边固定定位与自动占位、实时安全区距离读取以及深浅色表面底色。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="safe-area" title="SafeArea 安全区域" />

## 基础占位用法

不传默认插槽时为纯占位模式，默认适配底部安全区（`position="bottom"`）；也可指定 `top` / `left` / `right` 用于自定义导航栏顶部或横屏左右挖孔避让：

```html
<!-- 底部安全区占位（默认 position="bottom"） -->
<vp-safe-area />

<!-- 自定义导航栏顶部占位（开启 status-bar 兼容微信小程序状态栏） -->
<vp-safe-area position="top" status-bar />

<!-- 横屏左右安全区占位（放在 flex-direction: row 行容器内） -->
<view class="landscape-row">
	<vp-safe-area position="left" />
	<view class="landscape-main">正文内容</view>
	<vp-safe-area position="right" />
</view>
```

## 包裹内容与多边组合

传入默认插槽后自动作为容器包裹内容，并可通过 `position` 快捷预设（`vertical` / `horizontal` / `all`）或 `edges` 数组自由组合任意安全区边；作用域插槽同时透传当前读取到的 `insets`：

```html
<!-- 四边全适配容器 -->
<vp-safe-area position="all">
	<template #default="{ insets }">
		<text>当前底部安全区：{{ insets.bottom }}px</text>
	</template>
</vp-safe-area>

<!-- 横屏沉浸式场景自由组合（顶部 + 左右） -->
<vp-safe-area :edges="['top', 'left', 'right']">
	<view class="player-controls">控制条</view>
</vp-safe-area>
```

## 最小兜底与额外留白

- `min-size`：设置单边最小尺寸。系统安全区大于 `min-size` 时保持系统值，系统安全区为 `0`（如三键导航 Android 或桌面 Web）时自动兜底，避免操作按钮紧贴屏幕边缘；
- `extra`：在安全区之外叠加固定留白（无需 CSS `calc()`），即使有手势条的设备也会保留额外呼吸空间。

```html
<!-- 无手势条兜底 16px，iPhone 34px 时维持 34px -->
<vp-safe-area :min-size="16" />

<!-- 安全区基础上额外追加 12px 底部留白 -->
<vp-safe-area :extra="12" />
```

## 固定底栏与文档流占位

设置 `fixed` 可将安全区域或包裹的操作栏固定贴合到屏幕边沿，配合 `surface` 自动跟随浅/深色表面底色，配合 `placeholder` 自动在文档流中保留等高/等宽占位，防止页面尾部正文被遮挡：

```html
<vp-safe-area position="bottom" fixed surface placeholder :min-size="12">
	<view class="submit-bar">
		<vp-button block round>提交订单</vp-button>
	</view>
</vp-safe-area>
```

## 动态禁用（如软键盘弹出）

设置 `disabled` 可临时收起安全区留白与 `extra`，包裹模式下的插槽内容与固定定位仍保持正常展示，非常适合聊天输入栏在软键盘弹起时收起底部手势条留白：

```html
<vp-safe-area position="bottom" fixed surface placeholder :disabled="keyboardOpen">
	<view class="chat-composer">输入消息...</view>
</vp-safe-area>
```

## 读取实时安全区距离

通过 `@change` 事件或模板 `ref` 调用 `getInsets()` / `refresh()` 可获取当前页面与设备的实时安全区数值（`top` / `right` / `bottom` / `left` / `statusBarHeight`，单位 `px`）：

```html
<vp-safe-area ref="safeAreaRef" @change="onSafeAreaChange" />
```

```ts
import { ref } from 'vue'
import type { SafeAreaInsets, SafeAreaInstance } from '@/uni_modules/vapor-ui/components/vp-safe-area/types'

const safeAreaRef = ref<SafeAreaInstance | null>(null)

function onSafeAreaChange(insets : SafeAreaInsets) {
	console.log('安全区变化', insets.top, insets.bottom)
}

function reloadInsets() {
	const current = safeAreaRef.value?.refresh()
	console.log('最新读数', current)
}
```

## 属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `position` | `'bottom' \| 'top' \| 'left' \| 'right' \| 'vertical' \| 'horizontal' \| 'all'` | `'bottom'` | 安全区适配方向预设；同时传入 `edges` 数组时，边启用状态以 `edges` 为准 |
| `edges` | `('top' \| 'right' \| 'bottom' \| 'left')[] \| null` | `null` | 自定义激活的安全区边集合；传 `null` 时沿用 `position`，传空数组 `[]` 全部关闭 |
| `disabled` | `boolean` | `false` | 是否临时禁用安全区占位与 `extra` 留白（包裹模式仍正常渲染默认插槽） |
| `statusBar` | `boolean` | `false` | 顶部安全区是否采用 `var(--status-bar-height, 0px)`；自定义导航栏页面在微信小程序与 App 端建议开启 |
| `fixed` | `boolean` | `false` | 是否固定贴边定位（`position: fixed`），支持 `top` / `bottom` / `left` / `right` 单边锚定 |
| `placeholder` | `boolean` | `false` | 开启 `fixed` 时是否在原文档流位置保留等尺寸占位节点，防止固定层遮挡正文 |
| `zIndex` | `number` | `900` | `fixed` 固定定位时的层叠顺序（低于 Web `tabBar` 998 与 `vp-overlay` 9995） |
| `background` | `string` | `''` | 自定义背景色（优先级高于 `surface` 与 CSS 变量）；留空时默认透明 |
| `surface` | `boolean` | `false` | 是否启用深浅色自适应表面底色（浅色 `#ffffff` / 深色 `#161b22`） |
| `extra` | `number \| string` | `0` | 为每个激活边在安全区外额外追加的留白尺寸，数字按 `px` 处理（支持 `px` / `rpx` / `%`） |
| `minSize` | `number \| string` | `0` | 单边安全区的最小兜底尺寸，数字按 `px` 处理（仅支持 `px` / `rpx`，App 端自动忽略百分比） |
| `inset` | `number \| string \| null` | `null` | 手动覆盖系统安全区尺寸（数字按 `px`，传 `0` 显式归零，传 `null` 或空串时使用系统安全区） |
| `customClass` | `string` | `''` | 安全区主容器外部样式类 |
| `customContentClass` | `string` | `''` | 默认插槽内容区外部样式类（包裹模式下生效） |

## 事件

| 事件 | 说明 | 参数 |
| --- | --- | --- |
| `change` | 读取到的系统安全区距离变化时触发 | `insets: { top, right, bottom, left, statusBarHeight }` |

## 插槽

| 插槽名 | 作用域参数 | 说明 |
| --- | --- | --- |
| `default` | `{ insets }` | 可选内容插槽；不传时为纯占位模式，传入时自动切换为包裹容器模式 |

## 方法

通过模板 `ref` 调用：

| 方法名 | 参数 | 返回值 | 说明 |
| --- | --- | --- | --- |
| `getInsets` | — | `SafeAreaInsets` | 获取当前系统安全区距离副本（单位 `px`） |
| `refresh` | — | `SafeAreaInsets` | 重新读取系统安全区距离，并在 `fixed` + `placeholder` 包裹模式下重新测量固定层尺寸 |

## 跨端与主题说明

- **App 端（Android / iOS / HarmonyOS）**：默认四边直接使用 `env(safe-area-inset-*, 0px)`，由框架按当前页面是否配置原生导航栏与 `tabBar` 自动计算，横竖屏切换零延迟跟随；`getInsets()` 优先读取当前 `UniPage.safeAreaInsets`，保持与渲染结果一致。
- **微信小程序端**：底部与左右安全区直接由 `env(safe-area-inset-*, 0px)` 驱动；在 `navigationStyle: "custom"` 自定义导航栏页面中，开启 `status-bar` 可通过 `var(--status-bar-height, 0px)` 稳定适配 Android / iOS 微信状态栏高度。
- **Web 端**：采用设备物理安全区 `env(safe-area-inset-*, 0px)`，不会在普通文档流中重复累加框架模拟的导航栏或底部 `tabBar` 高度。
- **主题定制**：支持 `--vp-safe-area-bg` / `--vp-safe-area-bg-dark`（默认底色，缺省透明）与 `--vp-safe-area-surface-bg` / `--vp-safe-area-surface-bg-dark`（`surface` 表面底色），详见 [主题定制](/guide/theming)。
