---
pageClass: has-phone-preview
---

# Calendar 日历选择器

通用日历选择器组件，支持 **单选（`single`）**、**区间选择（`range`）** 与 **多选（`multiple`）** 三种模式，提供底部弹窗与 `inline` 内嵌双形态、内置及自定义快捷选择、3 槽循环左右滑动切月、面板内年月快速跳转、中国农历与二十四节气/传统节日展示、日期上下界与自定义禁用、静态标注与打点，并自动联动 `vp-form-item` 表单校验与多语言切换。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="calendar" title="Calendar 日历选择器" />

## 基础单选

默认以底部弹窗形式展开，自带「今天 / 昨天 / 明天 / 一周前 / 一周后」五个快捷选项与年月速选视图：

```html
<template>
  <vp-cell title="选择日期" :value="date || '请选择'" is-link hover @click="show = true" />

  <vp-calendar
    v-model="date"
    v-model:show="show"
    title="选择日程日期"
    @confirm="onConfirm"
  />
</template>

<script setup lang="ts">
import type { CalendarPayload } from '@/uni_modules/vapor-ui/components/vp-calendar/types'

const show = ref(false)
const date = ref('2026-12-18')

function onConfirm(payload: CalendarPayload) {
  console.log(payload.value, payload.dateKey)
}
</script>
```

## 区间选择（`mode="range"`）

设置 `mode="range"` 开启连续日期区间选择，`v-model` 绑定长度为 2 的有序数组 `[start, end]`，内置「近7天 / 近30天 / 本周 / 本月」快捷项。支持 `allow-same-day`（允许起止同日）、`max-range`（最大跨度天数）、`allow-disabled-in-range`（是否允许跨越禁用日）及 `range-start-text` / `range-end-text` 自定义起止标签：

```html
<template>
  <vp-calendar
    v-model="range"
    v-model:show="show"
    mode="range"
    title="选择入住与离店日期"
    :max-range="7"
    range-start-text="入住"
    range-end-text="离店"
    @over-range="onOverRange"
    @range-disabled="onRangeDisabled"
    @confirm="onRangeConfirm"
  />
</template>

<script setup lang="ts">
import type { CalendarRangePayload } from '@/uni_modules/vapor-ui/components/vp-calendar/types'

const show = ref(false)
const range = ref<string[]>(['2026-12-18', '2026-12-21'])

function onRangeConfirm(payload: CalendarRangePayload) {
  console.log(payload.dateKeys, payload.days)
}
</script>
```

## 多选模式（`mode="multiple"`）

设置 `mode="multiple"` 开启多日期点选（点击已选日期可取消选中），`v-model` 绑定按日期升序去重后的数组，支持 `max-count` 限制最多可选天数、`allow-empty` 控制空选确认与自定义数组快捷项：

```html
<vp-calendar
  v-model="dates"
  v-model:show="show"
  mode="multiple"
  title="选择排班日期"
  :max-count="5"
  @over-range="onOverRange"
  @confirm="onMultiConfirm"
/>
```

## 自定义快捷选择（点选即关）

通过 `shortcuts` 传入自定义快捷项（`value` 在单选下为单个日期，在 `range` / `multiple` 下为日期数组，均支持工厂函数），设置 `:show-confirm="false"` 后在单选或区间选齐时立即确认并关闭：

```html
<template>
  <vp-calendar
    v-model="date"
    v-model:show="show"
    :shortcuts="shortcuts"
    :show-confirm="false"
    @shortcut="onShortcut"
  />
</template>

<script setup lang="ts">
import { createDate } from '@/uni_modules/vapor-ui/utils'
import type { CalendarShortcut } from '@/uni_modules/vapor-ui/components/vp-calendar/types'

const shortcuts: CalendarShortcut[] = [
  { label: '今天', value: () => createDate().format('YYYY-MM-DD') },
  { label: '本月初', value: () => createDate().startOfMonth().format('YYYY-MM-DD') },
  { label: '本月末', value: () => createDate().endOfMonth().format('YYYY-MM-DD') },
  { label: '30天后', value: () => createDate().add(30, 'day').format('YYYY-MM-DD') }
]
</script>
```

## 范围限制、禁用与日期标注

超出 `minDate` / `maxDate` 或命中 `disabledDate` 的日期不可点击，对应快捷项也会自动置灰禁用：

```html
<vp-calendar
  v-model="date"
  v-model:show="show"
  min-date="2026-12-01"
  max-date="2026-12-31"
  :disabled-date="(d) => d.getDay() === 0 || d.getDay() === 6"
  :markers="{ '2026-12-20': { topText: '惠', bottomText: '¥199', dot: true } }"
  value-format="YYYY/MM/DD"
/>
```

## 内嵌模式（`inline`）

设置 `inline` 直接平铺在页面或卡片内，点选日期或快捷项时实时更新 `v-model`（区间模式在选齐起止后回写）：

```html
<vp-calendar v-model="range" mode="range" inline />
```

## 农历与节气节日

设置 `show-lunar` 开启中国农历显示（内置 1900–2100 年 GB/T 33661-2017 压缩码表与二十四节气表，零第三方依赖，App / 小程序 / Web 端表现一致）。默认同时展示传统节日、公历常见节日与 24 节气并用主色高亮，可通过 `:show-festival="false"` 关闭节日仅显示纯农历月/日；事件载荷 `payload.lunar` 也会自动附带完整农历信息：

```html
<vp-calendar
  v-model="date"
  v-model:show="show"
  title="农历日历"
  show-lunar
  @confirm="onConfirm"
/>
```

> 底部副文案优先级：`formatter` 返回值 > `markers[dateKey].bottomText` > 区间默认起止文案（`range` 模式） > 传统节日 / 公历节日 / 24 节气（`showFestival=true`） > 农历初一月份名 > 农历日。更多独立农历换算 API 详见 [农历工具 solarToLunar](/tools/lunar)。

## API

### Props

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | `string \| number \| Array<string \| number> \| null` | `''` | 绑定日期值；`single` 为标量，`range` / `multiple` 为数组 |
| `mode` | `'single' \| 'range' \| 'multiple'` | `'single'` | 选择模式：单选 / 日期区间 / 多选 |
| `v-model:show` | boolean | `false` | 弹窗显隐状态（非 `inline` 模式） |
| `inline` | boolean | `false` | 是否内嵌展示（直接渲染日历面板，不包裹 `vp-popup`） |
| `title` | `string \| null` | 语言包默认 | 弹窗顶部标题 |
| `confirmText` | `string \| null` | 语言包默认 | 底部确定按钮文案 |
| `showHeader` | boolean | `true` | 弹窗模式下是否显示顶部标题栏 |
| `showConfirm` | boolean | `true` | 弹窗模式下是否显示底部确认按钮（`single` / `range` 设为 `false` 时选齐立即确认并关闭） |
| `showShortcuts` | boolean | `true` | 是否显示快捷选择条 |
| `shortcuts` | `CalendarShortcut[] \| null` | `null` | 自定义快捷项；未传时 `single` 内置单日 5 项，`range` 内置「近7天/近30天/本周/本月」 |
| `minDate` / `maxDate` | `string \| number \| Date` | `''` | 可选日期上下界（支持 `YYYY` / `YYYY-MM` / `YYYY-MM-DD` / 时间戳 / `Date`） |
| `defaultDate` | `string \| number \| Date` | `''` | 未绑定 `modelValue` 时的默认展示月份定位日期 |
| `allowSameDay` | boolean | `false` | `range` 模式下是否允许起止选择同一天 |
| `maxRange` | number | `0` | `range` 模式下最大可选跨度天数（含起止两天，`0` 不限制） |
| `allowDisabledInRange` | boolean | `false` | `range` 模式下是否允许跨度包含禁用日期（`false` 时拦截并自动以点击日重置起点，派发 `range-disabled`） |
| `rangeStartText` / `rangeEndText` / `rangeSameDayText` | `string \| null` | 语言包默认 | `range` 模式起止与同日格默认底文，传空串 `""` 隐藏 |
| `maxCount` | number | `0` | `multiple` 模式下最多可选天数（`0` 不限制） |
| `allowEmpty` | boolean | `false` | `multiple` 模式下未选中任何日期时是否允许点击确定按钮 |
| `firstDayOfWeek` | `0 \| 1` | `1` | 星期首列：`1` 为周一起，`0` 为周日起 |
| `showOtherMonth` | boolean | `true` | 是否显示前后月份补位日期（点击可跳转并选中） |
| `showTodayBadge` | boolean | `true` | 是否在今天下方显示圆点标注 |
| `showMonthMark` | boolean | `true` | 是否在日历网格背景显示浅色月份数字水印 |
| `showLunar` | boolean | `false` | 是否在日期下方显示中国农历（覆盖 1900–2100 年），开启后事件载荷附带 `lunar` |
| `showFestival` | boolean | `true` | 开启 `showLunar` 时，是否优先显示并高亮传统节日、公历常见节日与二十四节气 |
| `showYearSwitch` | boolean | `true` | 是否显示上一年 / 下一年双箭头按钮 |
| `allowMonthPicker` | boolean | `true` | 是否允许点击年月标题展开年月速选面板 |
| `swipeable` | boolean | `true` | 是否开启左右滑动切月 |
| `valueFormat` | string | `''` | 输出格式（默认 `YYYY-MM-DD`）；传 `'timestamp'` 输出当天 `00:00:00` 毫秒时间戳 |
| `disabledDate` | `(date: Date, dateKey: string) => boolean` | `null` | 自定义日期禁用回调 |
| `markers` | `Record<string, CalendarDayMarker>` | `null` | 静态日期标注映射（键为 `YYYY-MM-DD`，支持 `topText` / `bottomText` / `dot` / `disabled`） |
| `formatter` | `(day: CalendarDay) => Partial<CalendarDay>` | `null` | 单元格自定义格式化钩子 |
| `round` | boolean | `true` | 弹窗顶部是否圆角 |
| `maskClosable` | boolean | `true` | 点击遮罩是否关闭弹窗 |
| `safeAreaInsetBottom` | boolean | `true` | 是否开启底部安全区适配 |
| `zIndex` | number | `9200` | 弹层层级 |
| `customClass` | string | `''` | 根节点外部样式类 |

### Events

| 事件 | 参数 | 说明 |
| --- | --- | --- |
| `select` | `CalendarPayload \| CalendarRangePayload \| CalendarMultiplePayload` | 点击任意可选日期格或快捷项时触发 |
| `change` | 同上 | 选中结果实际发生变化时触发 |
| `shortcut` | `CalendarShortcutPayload` | 点击快捷项时额外触发，附带 `label` 与 `index` |
| `confirm` | 同 `select` | 点击确定按钮（或 `single` / `range` 设 `showConfirm=false` 选齐）后触发 |
| `over-range` | `{ mode: 'range' \| 'multiple', max: number, count: number }` | 区间跨度超出 `maxRange` 或多选数量超出 `maxCount` 时触发 |
| `range-disabled` | `{ start: string, end: string, disabledKey: string }` | 区间跨度包含禁用日期被拦截时触发 |
| `cancel` | — | 点击关闭按钮或遮罩关闭时触发 |
| `month-change` | `{ year, month }` | 切换当前展示月份时触发 |

### Methods

| 方法 | 说明 |
| --- | --- |
| `goToMonth(year, month)` | 跳转展示到指定年月 |
| `goToToday()` | 跳转展示到今天所在月份 |
| `selectDate(date)` | 编程式选中指定日期或日期数组并跳转到对应月份（合法且通过校验返回 `true`） |
| `clear()` | 清空当前选中日期 |
| `getSelected()` | 返回当前选中载荷（未选返回 `null`） |

## 样式定制

支持以下 CSS 变量（深色模式变量加 `-dark` 后缀）：

| 变量 | 用途 |
| --- | --- |
| `--vp-calendar-bg` | 日历面板背景色 |
| `--vp-calendar-divider` | 标题栏与页脚分隔线颜色 |
| `--vp-calendar-title-color` | 标题与年月文字色 |
| `--vp-calendar-shortcut-bg` / `--vp-calendar-shortcut-color` | 快捷选项默认底色与文字色 |
| `--vp-calendar-shortcut-active-bg` / `--vp-calendar-shortcut-active-border` / `--vp-calendar-shortcut-active-color` | 快捷选项激活态配色 |
| `--vp-calendar-weekday-color` | 星期标题文字色 |
| `--vp-calendar-mark-color` | 背景月份数字水印颜色 |
| `--vp-calendar-day-color` / `--vp-calendar-weekend-color` | 普通与周末日期文字色 |
| `--vp-calendar-festival-color` | 农历节日与二十四节气副文案高亮色 |
| `--vp-calendar-today-bg` / `--vp-calendar-today-color` | 今天未选中态浅底与文字色 |
| `--vp-calendar-active-bg` / `--vp-calendar-active-color` | 选中日期（含区间起止）实心底色与文字色 |
| `--vp-calendar-range-bg` / `--vp-calendar-range-color` | 区间中间连贯色带背景与文字色 |
| `--vp-calendar-dot-color` | 底部标记圆点颜色 |
| `--vp-calendar-confirm-bg` / `--vp-calendar-confirm-color` | 底部确认按钮背景色与文字色 |
