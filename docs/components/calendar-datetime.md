---
pageClass: has-phone-preview
---

# CalendarDatetime 日历日期时间选择器

组合 `vp-popup`、`vp-calendar`（单选月历）与 `vp-picker`（紧凑时/分/秒滚轮）构建的**单选日期时间选择器**，在一屏内同时完成年月日与时间选择；支持通过 `showTime`、`showHour`、`showMinute`、`showSecond` 灵活控制时、分、秒显示，支持精确到时分秒的上下界范围、分/秒步长、农历节气、底部弹窗与 `inline` 内嵌双形态，并自动联动 `vp-form-item` 表单校验与国际化。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="calendar-datetime" title="CalendarDatetime 日历日期时间选择器" />

## 基础用法（默认时:分:秒）

默认显示年/月/日日历面板与下方紧凑 3 行「时 / 分 / 秒」滚轮，顶栏左侧提供「清空」按钮、右侧提供「确定」按钮，时间条实时预览当前完整时间：

```html
<template>
  <vp-cell title="结束时间" :value="endTime" is-link hover @click="show = true" />

  <vp-calendar-datetime
    v-model="endTime"
    v-model:show="show"
    title="选择结束时间"
    @confirm="onConfirm"
    @clear="onClear"
  />
</template>

<script setup lang="ts">
import type { CalendarDatetimePayload } from '@/uni_modules/vapor-ui/components/vp-calendar-datetime/types'

const show = ref(false)
const endTime = ref('2026-12-31 15:58:00')

function onConfirm(payload: CalendarDatetimePayload) {
  console.log(payload.value, payload.dateKey, payload.timeText, payload.timestamp)
}

function onClear() {
  console.log('已清空')
}
</script>
```

## 控制时 / 分 / 秒显隐

通过 `show-hour`、`show-minute`、`show-second` 或总开关 `show-time` 按需组合时间列，默认输出格式与实时预览会自动跟随可见列切换，隐藏列在 `parts` 与 `timestamp` 中自动归 `0`：

```html
<!-- 仅显示时、分（隐藏秒，默认输出 YYYY-MM-DD HH:mm） -->
<vp-calendar-datetime
  v-model="hmVal"
  v-model:show="hmShow"
  title="选择结束时间"
  :show-second="false"
  default-time="23:59:00"
/>

<!-- 仅显示小时（整点预约，默认输出 YYYY-MM-DD HH） -->
<vp-calendar-datetime
  v-model="hourVal"
  v-model:show="hourShow"
  title="选择整点时段"
  :show-minute="false"
  :show-second="false"
  :min-hour="8"
  :max-hour="22"
/>

<!-- 隐藏整个时间区（仅选年月日，默认输出 YYYY-MM-DD） -->
<vp-calendar-datetime
  v-model="dateVal"
  v-model:show="dateShow"
  title="选择日期"
  :show-time="false"
  :clearable="false"
/>
```

## 范围限制与分 / 秒步长

`min-date` 与 `max-date` 支持精确到时分秒，切换到边界日期时会自动收敛可选的时、分、秒范围；配合 `minute-step` / `second-step` 可用于预约时段选择：

```html
<vp-calendar-datetime
  v-model="slotVal"
  v-model:show="slotShow"
  title="预约时间窗"
  min-date="2026-12-31 09:30:00"
  max-date="2027-01-07 18:15:30"
  :minute-step="15"
  :second-step="10"
/>
```

## 内嵌模式（`inline`）

设置 `inline` 可直接平铺在页面或卡片内，点选日期或滚动时间滚轮时实时同步 `v-model` 并触发 `change`：

```html
<vp-calendar-datetime
  v-model="inlineVal"
  inline
  :show-second="false"
/>
```

## API

### Props

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | `string \| number \| null` | `''` | 绑定日期时间值（按 `valueFormat` 格式化的字符串或时间戳） |
| `v-model:show` | boolean | `false` | 弹窗显隐状态（非 `inline` 模式） |
| `inline` | boolean | `false` | 是否内嵌展示（不包裹 `vp-popup`） |
| `showTime` | boolean | `true` | 是否显示时间选择区（`false` 时隐藏时间条与全部时间列） |
| `showHour` | boolean | `true` | 是否显示「时」列 |
| `showMinute` | boolean | `true` | 是否显示「分」列 |
| `showSecond` | boolean | `true` | 是否显示「秒」列 |
| `showTimeBar` | boolean | `true` | 是否在时间滚轮上方显示时间信息条 |
| `showPreview` | boolean | `true` | 是否在时间信息条右侧实时显示当前选中日期时间预览 |
| `timeLabel` | `string \| null` | 语言包默认 | 时间信息条左侧文案（默认「选择时间」） |
| `title` | `string \| null` | 语言包默认 | 弹窗顶部标题（默认「选择日期时间」） |
| `showHeader` | boolean | `true` | 弹窗模式下是否显示顶部操作栏 |
| `clearable` | boolean | `true` | 顶栏左侧显示「清空」按钮；设为 `false` 时显示「取消」按钮 |
| `clearText` / `cancelText` / `confirmText` | `string \| null` | 语言包默认 | 顶栏清空 / 取消 / 确定按钮文案 |
| `minDate` / `maxDate` | `string \| number \| Date` | `''` | 可选日期时间上下界（支持 `YYYY` / `YYYY-MM` / `YYYY-MM-DD[ HH:mm[:ss]]` / 时间戳 / `Date`） |
| `defaultDate` | `string \| number \| Date` | `''` | 未绑定 `modelValue` 时的默认定位日期 |
| `defaultTime` | string | `''` | 未绑定 `modelValue` 时的默认初始时间（如 `'09:00:00'` / `'23:59:59'`，留空取当前时刻） |
| `minHour` / `maxHour` | number | `0` / `23` | 每日可选小时范围 |
| `minMinute` / `maxMinute` | number | `0` / `59` | 每日可选分钟范围 |
| `minSecond` / `maxSecond` | number | `0` / `59` | 每日可选秒范围 |
| `minuteStep` / `secondStep` | number | `1` / `1` | 分钟与秒步长（1–30） |
| `valueFormat` | string | 按可见列默认 | 输出模板（如 `YYYY/MM/DD HH:mm:ss`）；传 `'timestamp'` 输出毫秒时间戳 |
| `timeFormatter` | `(type, value) => string` | 默认语言包单位 | 自定义时间列显示文案 |
| `timeItemHeight` | number | `38` | 时间滚轮单行高度（px） |
| `timeVisibleItemCount` | number | `3` | 时间滚轮可见行数 |
| `showShortcuts` / `shortcuts` | boolean / `CalendarShortcut[] \| null` | `false` / `null` | 是否显示日历快捷选择栏及自定义快捷项 |
| `firstDayOfWeek` | `0 \| 1` | `1` | 星期首列：`1` 周一起，`0` 周日起 |
| `showOtherMonth` | boolean | `true` | 是否显示前后月份补位日期 |
| `showTodayBadge` | boolean | `true` | 是否在今天下方显示圆点标注 |
| `showMonthMark` | boolean | `true` | 是否在日历网格背景显示浅色月份数字水印 |
| `showLunar` / `showFestival` | boolean | `false` / `true` | 是否显示中国农历及节气/节日（开启后事件载荷附带 `lunar`） |
| `showYearSwitch` | boolean | `true` | 是否显示上一年 / 下一年双箭头按钮 |
| `allowMonthPicker` | boolean | `true` | 是否允许点击年月标题展开年月速选面板 |
| `swipeable` | boolean | `true` | 是否开启左右滑动切月 |
| `disabledDate` | `(date: Date, dateKey: string) => boolean` | `null` | 自定义日期禁用回调 |
| `markers` | `Record<string, CalendarDayMarker>` | `null` | 静态日期标注映射（键为 `YYYY-MM-DD`） |
| `dayFormatter` | `(day: CalendarDay) => Partial<CalendarDay>` | `null` | 日历单元格自定义格式化钩子 |
| `round` | boolean | `true` | 弹窗顶部是否圆角 |
| `maskClosable` | boolean | `true` | 点击遮罩是否关闭弹窗 |
| `safeAreaInsetBottom` | boolean | `true` | 是否开启底部安全区适配 |
| `zIndex` | number | `9200` | 弹层层级 |
| `customClass` | string | `''` | 根节点外部样式类 |

### Events

| 事件 | 参数 | 说明 |
| --- | --- | --- |
| `change` | `payload: CalendarDatetimePayload` | 点选日期或滚动时间变化时触发，含 `{ value, dateKey, timeText, timestamp, date, parts, lunar? }` |
| `confirm` | `payload: CalendarDatetimePayload` | 点击确定时触发 |
| `clear` | — | 点击清空时触发 |
| `cancel` | — | 点击取消或遮罩关闭时触发 |
| `month-change` | `{ year, month }` | 切换日历展示月份时触发 |

### Methods

| 方法 | 说明 |
| --- | --- |
| `getSelected()` | 返回当前选中的 `CalendarDatetimePayload`（未选日期时返回 `null`） |
| `goToMonth(year, month)` | 跳转日历展示到指定年月 |
| `goToToday()` | 跳转日历展示到今天所在月份 |
| `clear()` | 清空当前选中值 |

## 样式定制

支持以下 CSS 变量（深色模式变量加 `-dark` 后缀）；日历网格与时间滚轮内部样式分别沿用 [Calendar 样式定制](/components/calendar#样式定制) 与 [Picker 样式定制](/components/picker#样式定制)：

| 变量 | 用途 |
| --- | --- |
| `--vp-calendar-datetime-bg` | 面板背景色 |
| `--vp-calendar-datetime-divider` | 顶栏底部与时间区分隔线颜色 |
| `--vp-calendar-datetime-hover-bg` | 顶栏操作按钮按压底色 |
| `--vp-calendar-datetime-title-color` | 顶栏标题文字色 |
| `--vp-calendar-datetime-cancel-color` | 顶栏左侧清空/取消按钮文字色 |
| `--vp-calendar-datetime-confirm-color` | 顶栏右侧确定按钮文字色 |
| `--vp-calendar-datetime-time-label-color` | 时间信息条左侧文案颜色 |
| `--vp-calendar-datetime-preview-color` | 时间信息条右侧预览值高亮色 |
