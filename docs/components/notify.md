---
pageClass: has-phone-preview
---

# Notify 消息通知

顶部或底部滑入式语义通知横幅，同时支持 **命令式调用**（配合 `utils/notify.ts`）与 **声明式受控模式**（`v-model` + 自定义插槽）；内置 `primary` / `success` / `warning` / `danger` 四档语义配色、通栏横幅与圆角浮卡双形态、自动避让状态栏与安全区以及关闭按钮。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="notify" title="Notify 消息通知" />

## 命令式调用（推荐）

在页面根节点末尾放置一次不绑定 `v-model` 的 `<vp-notify />` 作为页面宿主，即可随时通过 `notify` API 弹出通知：

```html
<template>
  <view class="page">
    <vp-button @click="onSave">保存配置</vp-button>
    <vp-notify />
  </view>
</template>

<script setup lang="ts">
import { notify } from '@/uni_modules/vapor-ui/utils'

function onSave() {
  notify.success('配置已保存并即时生效')
}
</script>
```

支持快捷方法与完整配置对象：

```ts
notify.primary('您有一条新的系统通知')
notify.success('保存成功')
notify.warning('当前处于弱网环境')
notify.danger('提交失败，请重试')

notify.show({
  type: 'primary',
  message: '浮动圆角卡片通知',
  card: true,
  closeable: true,
  duration: 0
})

notify.hide()
```

## 声明式与自定义插槽

```html
<vp-notify v-model="show" type="primary" card closeable :duration="4000">
  <view class="custom-banner">
    <vp-icon name="bell" :size="16" on-bg />
    <text class="custom-text">自定义多行图文通知</text>
  </view>
</vp-notify>
```

## API

### Props / NotifyOptions

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | `boolean \| null` | `null` | 声明式显隐控制；不传（`null`）时注册为命令式渲染宿主 |
| `message` | `string` | `''` | 通知文案 |
| `type` | `'primary' \| 'success' \| 'warning' \| 'danger'` | `'primary'` | 语义配色类型 |
| `duration` | `number` | `3000` | 自动关闭时长（`ms`），`<= 0` 表示常驻不自动关闭 |
| `position` | `'top' \| 'bottom'` | `'top'` | 滑入位置：顶部 / 底部 |
| `offset` | `number \| string` | `0` | 额外顶/底偏移量（数字按 `px`） |
| `safeAreaInsetTop` | `boolean` | `false` | 顶部模式是否自动适配状态栏/刘海安全区（自定义导航栏页面开启） |
| `safeAreaInsetBottom` | `boolean` | `true` | 底部模式是否自动适配底部手势条安全区 |
| `icon` | `string` | `''` | 左侧图标名；留空按 `type` 自动匹配，传 `'none'` 隐藏图标 |
| `closeable` | `boolean` | `false` | 是否在右侧显示关闭按钮 |
| `color` | `string` | `''` | 自定义文字与图标颜色 |
| `background` | `string` | `''` | 自定义背景色或三参数线性渐变 |
| `card` | `boolean` | `false` | 是否以圆角浮动卡片形态展示 |
| `zIndex` | `number` | `9650` | 通知层级 |
| `customClass` | `string` | `''` | 根节点外部样式类 |

### Events

| 事件 | 说明 |
| --- | --- |
| `update:modelValue` | 显隐状态同步（声明式模式） |
| `click` | 点击通知条时触发 |
| `close` | 点击关闭按钮或自动关闭时触发 |
| `opened` / `closed` | 滑入完成 / 滑出完成时触发 |

### Slots

| 插槽 | 作用域 | 说明 |
| --- | --- | --- |
| `default` | `{ message: string, type: NotifyType }` | 自定义通知主体内容 |

### 命令式方法

| 方法 | 说明 |
| --- | --- |
| `notify.show(options \| message)` | 弹出通知（重复调用覆盖上一条并重置计时器） |
| `notify.primary / success / warning / danger` | 对应语义类型快捷弹出方法 |
| `notify.hide()` | 关闭当前命令式通知 |
