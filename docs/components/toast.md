---
pageClass: has-phone-preview
---

# Toast 轻提示

全局轻提示，支持 4 种语义图标、`loading` 加载态（圆环 / 三点脉冲）、`forbidClick` 防穿透遮罩与 `overlay` 暗色蒙层；通过模块级单例共享状态，可在任意页面/组件中调用。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="toast" title="Toast 轻提示" />

## 为什么需要挂载宿主

`App.uvue` 没有 `<template>`，无法在应用级挂载组件，因此 `vp-toast` 需要在**页面根节点末尾**放置一次作为渲染宿主。常规提示下组件自身是 `fixed` 定位，只占提示自身高度，不占文档流，也不遮挡页面交互。

```html
<template>
  <view class="page">
    <text>页面内容</text>

    <!-- 放在页面根节点末尾，每个页面放一次 -->
    <vp-toast />
  </view>
</template>
```

宿主只是渲染入口，状态来自模块级单例，多页面挂载互不干扰；当前归属页面离开或切换到其他页面时会自动清理未消失的提示与防穿透遮罩，防止跨页残留。

## 基础用法

```html
<script setup lang="ts">
  import { toast } from '@/uni_modules/vapor-ui/utils'

  function save() {
    toast.show('保存成功')
  }
</script>
```

快捷方法按类型弹提示，第二个参数可传展示位置或附加配置对象：

```ts
toast.success('保存成功')
toast.error('网络异常，请稍后重试')
toast.warning('库存不足', 'top')
toast.info('当前为只读模式', { duration: 2000, forbidClick: true })
```

## 加载提示 loading

通过 `toast.loading()` 或 `type: 'loading'` 展示竖向加载卡片。`loading` 态默认 `duration: 0`（不自动关闭），适合接口提交、上传等异步等待场景；任务完成后直接调用 `toast.hide()` 或用 `toast.success()` / `toast.error()` 覆盖收尾即可：

```ts
// 无参调用：自动取当前语言包的 common.loading（加载中... / Loading...）
toast.loading()

// 自定义文案与三点脉冲指示器
toast.loading({ message: '同步数据中...', loadingType: 'dots' })

// 纯图标正方形卡片（传空字符串或省略 message）
toast.loading('')
toast.loading({ forbidClick: true })

// 动态更新加载文案，最后覆盖切换为成功提示（自动解除遮罩并按默认时长关闭）
toast.loading('上传中 25%...', { forbidClick: true })
toast.loading('上传中 80%...', { forbidClick: true })
toast.success('上传完成')
```

## 防穿透遮罩 forbidClick 与 overlay

- `forbidClick: true`：渲染透明全屏拦截层，阻止背景点击穿透与页面滚动，同时保持页面通透不变暗；适用于表单提交防连点、支付确认等场景。
- `overlay: true`：在阻止穿透点击与滚动的基础上，额外显示半透明暗色背景遮罩（开启 `overlay` 会自动启用防穿透拦截）。
- 调用 `toast.hide()` 或定时结束进入淡出阶段时，拦截层会立即释放背景交互与页面滚动锁，无需等待淡出完成。

```ts
// 透明防穿透加载
toast.loading({ message: '提交中，请勿重复点击', forbidClick: true })

// 带半透明暗色遮罩的加载
toast.loading({ message: '正在安全支付...', overlay: true })

// 常规提示也可开启防穿透
toast.info('处理中，请稍候', { forbidClick: true, duration: 2000 })
```

## 配置对象与手动关闭

```ts
toast.show({
  message: '提交成功',
  type: 'success',
  position: 'top',
  duration: 3000
})
```

同一时刻只保留一条提示，重复调用会立即覆盖上一条并重新计时。`duration` 设为 `0`（或负数）时不自动关闭：

```ts
toast.show({ message: '正在上传，请稍候', duration: 0 })

// 完成后手动关闭（带淡出动画）
toast.hide()
```

## 属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `customClass` | `string` | `''` | 轻提示根节点样式类，走 `externalClasses` 的 `custom-class` 通道 |

## 方法

| 方法 | 参数 | 说明 |
| --- | --- | --- |
| `toast.show` | `string \| ToastOptions` | 显示提示，传字符串等价于只设置 `message` |
| `toast.loading` | `(options?: string \| Omit<ToastOptions, 'type'>, extra?: ToastShorthandExtra)` | 加载态快捷方法，默认 `duration: 0`；无参自动取国际化 `common.loading`，传 `''` 或省略 `message` 显示纯图标卡片 |
| `toast.hide` | — | 关闭当前提示（150ms 淡出，并立即解除防穿透拦截） |
| `toast.success` | `message, positionOrOptions?` | 成功类型快捷方法，第二参数可传位置字符串或附加配置对象 |
| `toast.error` | `message, positionOrOptions?` | 错误类型快捷方法，第二参数可传位置字符串或附加配置对象 |
| `toast.warning` | `message, positionOrOptions?` | 警告类型快捷方法，第二参数可传位置字符串或附加配置对象 |
| `toast.info` | `message, positionOrOptions?` | 信息类型快捷方法，第二参数可传位置字符串或附加配置对象 |

## ToastOptions

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `message` | `string` | `''` | 提示文字；`type="loading"` 时允许省略或传空字符串，非 `loading` 态留空不弹出 |
| `type` | `'none' \| 'success' \| 'error' \| 'warning' \| 'info' \| 'loading'` | `'none'` | 提示类型；`none` 仅显示文字，`loading` 显示竖向加载卡片 |
| `position` | `'top' \| 'center' \| 'bottom'` | `'center'` | 展示位置，顶部/底部距页面边缘 12% |
| `duration` | `number` | `1500` / `0` | 展示时长（毫秒），`≤0` 不自动关闭；`type="loading"` 未显式传值时默认 `0`，其余类型默认 `1500` |
| `icon` | `string` | `''` | 自定义图标名（取值为 `vp-icon` 的 `name`），优先级高于普通 `type` 默认图标；名称不存在时不显示图标，`type="loading"` 时忽略 |
| `iconSize` | `number \| string` | `16` / `28` | 图标或加载指示器尺寸（数字按 px，带单位字符串原样透传）；普通类型默认 `16`，`loading` 态默认 `28` |
| `loadingType` | `'circular' \| 'dots'` | `'circular'` | 加载指示器样式（仅 `type="loading"` 生效）：`circular` 圆环旋转 / `dots` 三点脉冲 |
| `forbidClick` | `boolean` | `false` | 是否禁止背景点击穿透（渲染透明全屏拦截层并锁定背景滚动） |
| `overlay` | `boolean` | `false` | 是否显示半透明暗色背景遮罩（开启后自动启用防穿透拦截） |

## 自定义图标

`icon` 的取值与 `vp-icon` 的 `name` 一致，可从图标页复制名称；`iconSize` 控制图标尺寸。名称不存在时不会显示图标（只保留文字），也不会回退到 `type` 的默认图标：

```ts
toast.show({ message: '已加入收藏', icon: 'heart', iconSize: 24 })
toast.show({ message: '仅显示文字', icon: 'not-exist' })
```

## 样式定制

默认（`type="none"`）与 `loading` 态采用深色半透明 HUD 底 + 白字，深色模式自动切换为浮层灰底 + 浅色文字。

传入 `success` / `error` / `warning` / `info` 时背景切换为对应主题色，深色模式取对应的亮色档，文字与图标反转为深色。

| CSS 变量 | 说明 |
| --- | --- |
| `--vp-toast-bg` | 默认与加载态提示底色（浅色模式） |
| `--vp-toast-text-color` | 默认与加载态文字色（浅色模式） |
| `--vp-toast-loading-color` | 加载指示器前景色（浅色模式） |
| `--vp-toast-loading-track-color` | 圆环加载器轨道色（浅色模式） |
| `--vp-toast-overlay-bg` | `overlay: true` 半透明遮罩底色（浅色模式） |
| `--vp-toast-bg-dark` | 默认与加载态提示底色（深色模式） |
| `--vp-toast-text-color-dark` | 默认与加载态文字色（深色模式） |
| `--vp-toast-loading-color-dark` | 加载指示器前景色（深色模式） |
| `--vp-toast-loading-track-color-dark` | 圆环加载器轨道色（深色模式） |
| `--vp-toast-overlay-bg-dark` | `overlay: true` 半透明遮罩底色（深色模式） |
| `--vp-toast-text-on-color-dark` | 语义色背景下深色模式的文字色 |
| `--vp-toast-{type}-bg` | 语义色背景，`type` 取 `success` / `error` / `warning` / `info` |
| `--vp-toast-{type}-bg-dark` | 语义色背景（深色模式） |

## 实现说明

- 状态（`toastVisible` / `toastMessage` / `toastForbidClick` 等）是模块级 `ref`，所有页面共享同一份。
- 仅保留淡出动画（`@keyframes`，蒸汽模式三端 5.31+ 支持），150ms 与 `utils/toast.ts` 中的 `LEAVE_DURATION` 保持一致；连续更新 `loading` 文案不会销毁节点或打断加载动画。
- 防穿透遮罩层采用独立常驻节点（隐藏态切换 `display: none`），不影响常规提示的定位与点击透传，并规避 App 端反复挂载固定遮罩的触摸残留问题。
