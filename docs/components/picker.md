---
pageClass: has-phone-preview
---

# Picker 滚轮选择器

基于原生 `picker-view` 与 `vp-popup` 封装的滚轮选择器，自动识别**单列**、**多列**与**级联（`children`）**三种数据结构，支持底部弹窗与内嵌（`inline`）两种形态，并自动联动 `vp-form-item` 校验。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="picker" title="Picker 滚轮选择器" />

## 基础用法

```html
<template>
  <vp-cell title="选择城市" :value="cityLabel" is-link @click="show = true" />

  <vp-picker
    v-model="city"
    v-model:show="show"
    title="选择城市"
    :columns="columns"
    @confirm="onConfirm"
  />
</template>
```

- `columns` 传入一维数组（字符串、数字或 `{ label, value, disabled }` 对象）时自动按**单列**处理，`v-model` 绑定单值；
- 传入二维数组 `PickerColumnItem[][]` 时按**多列**处理，`v-model` 绑定值数组；
- 传入带 `children` 的树形数组时自动按**级联联动**处理，切换上级列时下级列自动重置到首项。

## 内嵌模式

```html
<vp-picker v-model="plan" inline :show-toolbar="false" :columns="['标准版', '专业版', '企业版']" />
```

## API

### Props

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | `string \| number \| Array \| null` | `null` | 选中值（单列为单值，多列/级联为值数组） |
| `v-model:show` | boolean | `false` | 弹窗显隐状态（非 `inline` 模式） |
| `columns` | `PickerColumnItem[] \| PickerColumnItem[][]` | `[]` | 列选项数据 |
| `inline` | boolean | `false` | 是否内嵌展示（不包裹 `vp-popup`） |
| `labelKey` | string | `'label'` | 展示文案字段名 |
| `valueKey` | string | `'value'` | 选项值字段名 |
| `childrenKey` | string | `'children'` | 级联子节点字段名 |
| `title` | string | `''` | 顶部标题 |
| `confirmText` | string | `'确定'` | 确定按钮文案 |
| `cancelText` | string | `'取消'` | 取消按钮文案 |
| `showToolbar` | boolean | `true` | 是否显示顶部工具栏 |
| `round` | boolean | `true` | 弹窗顶部圆角 |
| `maskClosable` | boolean | `true` | 点击遮罩是否关闭 |
| `loading` | boolean | `false` | 是否显示加载遮罩 |
| `itemHeight` | number | `44` | 单行选项高度（px） |
| `visibleItemCount` | number | `5` | 可见行数 |
| `safeAreaInsetBottom` | boolean | `true` | 是否适配底部安全区 |
| `zIndex` | number | `9996` | 弹层层级 |
| `customClass` | string | `''` | 根节点样式类 |

### Events

| 事件 | 参数 | 说明 |
| --- | --- | --- |
| `confirm` | `payload: PickerPayload` | 点击确定时触发，含 `{ value, values, indexes, options }` |
| `cancel` | — | 点击取消或遮罩关闭时触发 |
| `change` | `payload: PickerPayload` | 滚动切换选项时触发 |

### Methods

| 方法 | 说明 |
| --- | --- |
| `getSelected()` | 返回当前选中的 `PickerPayload` |

## 样式定制

| CSS 变量 | 说明 |
| --- | --- |
| `--vp-picker-bg` / `--vp-picker-bg-dark` | 选择器面板底色 |
| `--vp-picker-divider` / `--vp-picker-divider-dark` | 工具栏底部分隔线颜色 |
| `--vp-picker-btn-active-bg` / `--vp-picker-btn-active-bg-dark` | 工具栏按钮按下态底色 |
| `--vp-picker-cancel-color` / `--vp-picker-cancel-color-dark` | 取消按钮文字色 |
| `--vp-picker-confirm-color` / `--vp-picker-confirm-color-dark` | 确定按钮文字色 |
| `--vp-picker-title-color` / `--vp-picker-title-color-dark` | 顶部标题文字色 |
| `--vp-picker-item-color` / `--vp-picker-item-color-dark` | 普通选项文字色 |
| `--vp-picker-active-color` / `--vp-picker-active-color-dark` | 当前选中项文字色 |
| `--vp-picker-disabled-color` / `--vp-picker-disabled-color-dark` | 禁用项文字色 |
| `--vp-picker-loading-bg` / `--vp-picker-loading-bg-dark` | 加载遮罩底色 |
