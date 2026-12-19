---
pageClass: has-phone-preview
---

# CountDown 倒计时

倒计时展示组件，支持自定义格式模板、毫秒级渲染、截止时间戳、纯文本与数字色块两种形态，并可通过实例方法开始、暂停与重置。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="count-down" title="CountDown 倒计时" />

## 基础用法

`time` 传入倒计时总时长（毫秒），默认按 `HH:mm:ss` 展示：

```html
<vp-count-down :time="30 * 60 * 60 * 1000" />
```

## 自定义格式

通过 `format` 设置模板，支持以下占位符：

| 占位符 | 说明 |
| --- | --- |
| `DD` | 天数 |
| `HH` | 小时 |
| `mm` | 分钟 |
| `ss` | 秒数 |
| `S` | 毫秒（1 位） |
| `SS` | 毫秒（2 位） |
| `SSS` | 毫秒（3 位） |

模板中未出现的较大单位会自动折算进下一级单位，例如 `format="mm:ss"` 时剩余 1 小时 5 分显示为 `65:00`。

```html
<vp-count-down :time="time" format="DD 天 HH 时 mm 分 ss 秒" />
```

## 毫秒级渲染

开启 `millisecond` 后约每 30ms 刷新一次，配合毫秒占位符使用：

```html
<vp-count-down :time="time" millisecond format="HH:mm:ss:SS" />
```

## 数字色块

`variant="block"` 时每段数字渲染为独立色块，可搭配 `type` 与 `size`：

```html
<vp-count-down :time="time" variant="block" />
<vp-count-down :time="time" variant="block" type="danger" format="DD 天 HH:mm:ss" />
<vp-count-down :time="time" variant="block" type="danger" size="large" />
```

## 截止时间

传入 `endTime`（毫秒时间戳）时优先于 `time`，按「截止时间 − 当前时间」计算剩余时长，适合活动截止、订单超时以及长列表（如配合 `vp-page-list`）场景：

```html
<vp-count-down :end-time="deadline" variant="block" type="warning" />
```

组件内部默认通过全局共享时钟对同类倒计时统一合批驱动，并在 App 蒸汽模式的 `list-view`（含 `vp-page-list`）回收复用时自动停表与重新校准；长列表场景建议传 `endTime`、保持默认秒级（不开 `millisecond`）并优先使用 `variant="text"`。

## 手动控制

`autoStart` 设为 `false` 后通过 ref 调用实例方法控制：

```html
<vp-count-down ref="countDownRef" :time="3000" :auto-start="false" millisecond format="ss:SSS" @finish="onFinish" />
```

```ts
import type { CountDownInstance } from '@/uni_modules/vapor-ui/components/vp-count-down/types'

const countDownRef = ref<CountDownInstance | null>(null)

countDownRef.value?.start()
countDownRef.value?.pause()
countDownRef.value?.reset()
```

## 自定义内容

默认插槽透传拆分后的剩余时间 `current` 与格式化文本 `formatted`：

```html
<vp-count-down :time="time">
  <template #default="{ current }">
    <view class="custom">
      <text class="num">{{ current.hours }}</text>
      <text class="unit">时</text>
      <text class="num">{{ current.minutes }}</text>
      <text class="unit">分</text>
      <text class="num">{{ current.seconds }}</text>
      <text class="unit">秒</text>
    </view>
  </template>
</vp-count-down>
```

## 属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `time` | `number` | `0` | 倒计时总时长，单位毫秒 |
| `endTime` | `number` | `0` | 截止时间戳（毫秒），大于 0 时优先于 `time` |
| `format` | `string` | `'HH:mm:ss'` | 时间格式模板 |
| `autoStart` | `boolean` | `true` | 是否自动开始倒计时 |
| `millisecond` | `boolean` | `false` | 是否开启毫秒级渲染 |
| `variant` | `'text' \| 'block'` | `'text'` | 展示形态：纯文本 / 数字色块 |
| `type` | `'default' \| 'primary' \| 'success' \| 'warning' \| 'danger'` | `'default'` | 语义配色 |
| `size` | `'small' \| 'medium' \| 'large'` | `'medium'` | 尺寸 |
| `customClass` | `string` | `''` | 根节点附加样式类 |
| `customTextClass` | `string` | `''` | 文字样式类（文本形态作用于整段文字，色块形态作用于每个色块） |

`time` 或 `endTime` 变化时会自动重置倒计时。

## 事件

| 事件 | 参数 | 说明 |
| --- | --- | --- |
| `change` | `current: CountDownTimeData` | 剩余时间变化时触发 |
| `finish` | — | 倒计时结束时触发 |

`CountDownTimeData`：`{ total, days, hours, minutes, seconds, milliseconds }`。

## 方法

| 方法 | 说明 |
| --- | --- |
| `start()` | 开始倒计时；已归零且初始时长大于 0 时自动恢复初始时长重新开始 |
| `pause()` | 暂停倒计时 |
| `reset()` | 重置为初始时长，`autoStart` 为 `true` 时自动重新开始 |
| `getRemain()` | 获取当前剩余毫秒数 |

## 插槽

`default`（自定义内容），作用域 props：`current`（`CountDownTimeData`）/ `formatted`（格式化后的文本）。

## 主题变量

`<type>` 取 `default` / `primary` / `success` / `warning` / `danger`，深色模式变量追加 `-dark` 后缀：

| 变量 | 说明 |
| --- | --- |
| `--vp-count-down-<type>-text` | 文本形态文字色与色块分隔符颜色 |
| `--vp-count-down-<type>-block-bg` | 色块底色 |
| `--vp-count-down-<type>-block-text` | 色块文字色 |
