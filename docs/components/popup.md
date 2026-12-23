---
pageClass: has-phone-preview
---

# Popup 弹出层

通用弹层与抽屉容器，基于 `vp-overlay` 遮罩层构建，支持上、下、左、右、居中五个弹出方向，内置圆角、遮罩、可选标题栏、关闭按钮与安全区适配，同时作为 `vp-action-sheet`、`vp-picker`、`vp-datetime-picker` 的底层弹层。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="popup" title="Popup 弹出层" />

## 基础用法

```html
<template>
  <vp-button @click="visible = true">底部弹出</vp-button>

  <vp-popup v-model="visible" position="bottom" round title="筛选条件" closeable>
    <view class="content">弹出层内容</view>
  </vp-popup>
</template>
```

通过 `position` 切换方向：`bottom`（默认）/ `top` / `left` / `right` / `center`。开启 `round` 后，组件会按弹出方向自动应用对应边的圆角。

## 抽屉与自定义尺寸

左右抽屉默认宽度 `280px`，可通过 `width` / `height` 自定义：

```html
<vp-popup v-model="visible" position="right" :width="260" round title="菜单" closeable>
  <view class="drawer">抽屉内容</view>
</vp-popup>
```

## API

### Props

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | boolean | `false` | 是否显示 |
| `position` | `bottom \| top \| left \| right \| center` | `'bottom'` | 弹出位置 |
| `round` | boolean | `false` | 是否按弹出方向启用圆角 |
| `mask` | boolean | `true` | 是否显示背景遮罩 |
| `maskClosable` | boolean | `true` | 点击遮罩是否关闭 |
| `title` | string | `''` | 标题栏文案，留空且无 `header` 插槽时不占高度 |
| `closeable` | boolean | `false` | 是否显示关闭按钮（无标题栏时悬浮在面板右上角） |
| `closeIcon` | string | `'close'` | 关闭按钮图标名，取自 `vp-icon` |
| `width` | number \| string | `''` | 面板宽度，数字按 px 处理 |
| `height` | number \| string | `''` | 面板高度，数字按 px 处理 |
| `zIndex` | number | `9200` | 弹层层级（低于 `vp-modal` 9300、`vp-select` 9400 与 `vp-toast` 9600） |
| `safeAreaInsetBottom` | boolean | `true` | 是否适配底部安全区（`bottom` / `left` / `right` 生效） |
| `safeAreaInsetTop` | boolean | `false` | 是否适配顶部安全区（`top` / `left` / `right` 生效） |
| `lockScroll` | boolean | `true` | 打开时是否锁定背景页面滚动（Web 端生效） |
| `customClass` | string | `''` | 弹层根节点样式类 |
| `customPanelClass` | string | `''` | 面板容器样式类 |

### Events

| 事件 | 参数 | 说明 |
| --- | --- | --- |
| `open` | — | 开始打开时触发 |
| `opened` | — | 入场过渡结束时触发 |
| `close` | — | 开始关闭时触发 |
| `closed` | — | 退场过渡结束时触发 |
| `click-mask` | — | 点击遮罩时触发 |

### Slots

| 插槽 | 作用域 | 说明 |
| --- | --- | --- |
| `default` | — | 弹层主体内容 |
| `header` | `{ title }` | 自定义顶部标题栏 |
| `footer` | — | 自定义底部操作栏 |

## 样式定制

| CSS 变量 | 说明 |
| --- | --- |
| `--vp-popup-mask` / `--vp-popup-mask-dark` | 遮罩颜色 |
| `--vp-popup-bg` / `--vp-popup-bg-dark` | 面板背景色 |
| `--vp-popup-radius` | 边缘弹出方向的圆角大小（默认 `16px`） |
| `--vp-popup-center-radius` | 居中弹出的圆角大小（默认 `12px`） |
| `--vp-popup-title-color` / `--vp-popup-title-color-dark` | 标题文字色 |
| `--vp-popup-divider-color` / `--vp-popup-divider-color-dark` | 标题栏底部分隔线颜色 |
