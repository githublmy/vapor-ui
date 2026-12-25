---
pageClass: has-phone-preview
---

# Toast 轻提示

全局轻提示，支持 4 种类型图标、3 个展示位置与自定义时长；通过模块级单例共享状态，可在任意页面/组件中调用。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="toast" title="Toast 轻提示" />

## 为什么需要挂载宿主

`App.uvue` 没有 `<template>`，无法在应用级挂载组件，因此 `vp-toast` 需要在**页面根节点末尾**放置一次作为渲染宿主。组件自身是 `fixed` 定位，不占文档流，也不影响页面布局。

```html
<template>
  <view class="page">
    <text>页面内容</text>

    <!-- 放在页面根节点末尾，每个页面放一次 -->
    <vp-toast />
  </view>
</template>
```

宿主只是渲染入口，状态来自模块级单例，所以多个页面同时挂载也不会互相干扰；页面切换时未过期的提示会跟随继续展示。

## 基础用法

```html
<script setup lang="ts">
  import { toast } from '@/uni_modules/vapor-ui/utils'

  function save() {
    toast.show('保存成功')
  }
</script>
```

快捷方法按类型弹提示：

```ts
toast.success('保存成功')
toast.error('网络异常，请稍后重试')
toast.warning('库存不足')
toast.info('当前为只读模式')
```

## 配置对象

```ts
toast.show({
  message: '提交成功',
  type: 'success',
  position: 'top',
  duration: 3000
})
```

同一时刻只保留一条提示，重复调用会立即覆盖上一条并重新计时。

## 手动关闭

`duration` 设为 `0`（或负数）时不自动关闭，适合需要用户确认结果的场景：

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
| `toast.hide` | — | 关闭当前提示（150ms 淡出） |
| `toast.success` | `message, position?` | 成功类型快捷方法 |
| `toast.error` | `message, position?` | 错误类型快捷方法 |
| `toast.warning` | `message, position?` | 警告类型快捷方法 |
| `toast.info` | `message, position?` | 信息类型快捷方法 |

## ToastOptions

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `message` | `string` | — | 提示文字 |
| `type` | `'none' \| 'success' \| 'error' \| 'warning' \| 'info'` | `'none'` | 提示类型，决定左侧图标；`none` 不显示图标 |
| `position` | `'top' \| 'center' \| 'bottom'` | `'center'` | 展示位置，顶部/底部距页面边缘 12% |
| `duration` | `number` | `1500` | 展示时长（毫秒），`≤0` 不自动关闭 |
| `icon` | `string` | `''` | 自定义图标名（取值为 `vp-icon` 的 `name`），优先级高于 `type` 默认图标；名称不存在时不显示图标 |
| `iconSize` | `number \| string` | `16` | 图标尺寸，规则同 `vp-icon` 的 `size`：数字按 px，带单位（如 `20px`、`30rpx`）原样透传 |

## 自定义图标

`icon` 的取值与 `vp-icon` 的 `name` 一致，可从图标页复制名称；`iconSize` 控制图标尺寸。名称不存在时不会显示图标（只保留文字），也不会回退到 `type` 的默认图标：

```ts
toast.show({ message: '已加入收藏', icon: 'heart', iconSize: 24 })
toast.show({ message: '仅显示文字', icon: 'not-exist' })
```

## 样式定制

默认（`type="none"`）外观为深色半透明底 + 白字，深色模式自动切换为浅色底 + 深色文字。

传入 `type` 时背景切换为对应主题色：`success` / `error`（危险色）/ `warning` / `info` 取主题品牌色，深色模式取对应的亮色档，文字与图标反转为深色。

| CSS 变量 | 说明 |
| --- | --- |
| `--vp-toast-bg` | 默认提示底色（浅色模式） |
| `--vp-toast-text-color` | 默认文字色（浅色模式） |
| `--vp-toast-bg-dark` | 默认提示底色（深色模式） |
| `--vp-toast-text-color-dark` | 默认文字色（深色模式） |
| `--vp-toast-text-on-color-dark` | 类型背景下深色模式的文字色 |
| `--vp-toast-{type}-bg` | 类型背景色，`type` 取 `success` / `error` / `warning` / `info` |
| `--vp-toast-{type}-bg-dark` | 类型背景色（深色模式） |

## 实现说明

- 状态（`toastVisible` / `toastMessage` 等）是模块级 `ref`，所有页面共享同一份。
- 仅保留淡出动画（`@keyframes`，蒸汽模式三端 5.31+ 支持），150ms 与 `utils/toast.ts` 中的 `LEAVE_DURATION` 保持一致；入场不做动画，避免首次挂载时动画在首帧后重放造成闪烁。
- 定位容器只占提示自身高度，弹出期间不会整屏遮挡页面交互。
