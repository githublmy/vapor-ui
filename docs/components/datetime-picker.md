---
pageClass: has-phone-preview
---

# DatetimePicker 日期时间选择器

基于 `vp-picker` 构建的日期与时间滚轮选择器，支持 `date`、`datetime`、`time`、`year-month`、`year` 五种模式，自动处理闰年 2 月天数、上下界范围钳制与分钟步长，并自动联动 `vp-form-item` 校验。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="datetime-picker" title="DatetimePicker 日期时间选择器" />

## 基础用法

```html
<template>
  <vp-cell title="出生日期" :value="birthday" is-link @click="show = true" />

  <vp-datetime-picker
    v-model="birthday"
    v-model:show="show"
    mode="date"
    title="选择日期"
    min-date="1950-01-01"
    max-date="2026-12-31"
  />
</template>
```

## 预约时间（分钟步长）与精确到秒

```html
<!-- 分钟步长 -->
<vp-datetime-picker
  v-model="time"
  v-model:show="show"
  mode="time"
  :min-hour="9"
  :max-hour="18"
  :minute-step="15"
/>

<!-- 开启秒列与秒步长（datetime / time 模式生效） -->
<vp-datetime-picker
  v-model="datetimeWithSec"
  v-model:show="secShow"
  mode="datetime"
  show-second
  :second-step="5"
  min-date="2025-01-01 08:00:00"
  max-date="2028-12-31 20:00:55"
/>
```

## API

### Props

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | `string \| number \| null` | `''` | 绑定值（按 `valueFormat` 格式化的字符串或时间戳） |
| `v-model:show` | boolean | `false` | 弹窗显隐状态（非 `inline` 模式） |
| `mode` | `date \| datetime \| time \| year-month \| year` | `'date'` | 选择器模式 |
| `minDate` / `maxDate` | `string \| number \| Date` | 前后 10 年 | 可选日期范围 |
| `minHour` / `maxHour` | number | `0` / `23` | 可选小时范围（`time` 模式） |
| `minMinute` / `maxMinute` | number | `0` / `59` | 可选分钟范围（`time` 模式） |
| `showSecond` | boolean | `false` | 是否展示秒列（`datetime` 与 `time` 模式生效，开启后默认格式自动切换为 `YYYY-MM-DD HH:mm:ss` / `HH:mm:ss`） |
| `minSecond` / `maxSecond` | number | `0` / `59` | 可选秒范围（`time` 模式且 `showSecond=true` 时生效） |
| `minuteStep` | number | `1` | 分钟步长（1-30） |
| `secondStep` | number | `1` | 秒步长（1-30，`showSecond=true` 时生效） |
| `valueFormat` | string | 按模式默认 | 输出模板（如 `YYYY/MM/DD`），传 `'timestamp'` 输出毫秒时间戳 |
| `formatter` | `(type, value) => string` | 默认中文单位 | 自定义各列显示文案 |
| `inline` | boolean | `false` | 是否内嵌展示 |
| `title` | string | `''` | 顶部标题 |
| `confirmText` / `cancelText` | string | `'确定'` / `'取消'` | 工具栏按钮文案 |
| `showToolbar` | boolean | `true` | 是否显示顶部工具栏 |
| `round` | boolean | `true` | 弹窗顶部圆角 |
| `maskClosable` | boolean | `true` | 点击遮罩是否关闭 |
| `loading` | boolean | `false` | 是否显示加载遮罩 |
| `itemHeight` | number | `44` | 单行高度（px） |
| `visibleItemCount` | number | `5` | 可见行数 |
| `safeAreaInsetBottom` | boolean | `true` | 底部安全区适配 |
| `zIndex` | number | `9200` | 弹层层级 |
| `customClass` | string | `''` | 根节点样式类 |

### Events

| 事件 | 参数 | 说明 |
| --- | --- | --- |
| `confirm` | `payload: DatetimePickerPayload` | 点击确定时触发，含 `{ value, timestamp, date, parts }` |
| `cancel` | — | 点击取消或遮罩关闭时触发 |
| `change` | `payload: DatetimePickerPayload` | 滚动切换时触发 |

### Methods

| 方法 | 说明 |
| --- | --- |
| `getSelected()` | 返回当前选中的 `DatetimePickerPayload` |

## 样式定制

本组件基于 `vp-picker` 构建，样式变量沿用 `vp-picker` 的 `--vp-picker-*` 与 `--vp-picker-*-dark` 系列变量，参见 [Picker 样式定制](/components/picker#样式定制)。
