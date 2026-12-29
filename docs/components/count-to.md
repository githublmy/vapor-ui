---
pageClass: has-phone-preview
---

# CountTo 数字滚动

数字动态滚动展示组件，常用于成交额、指标看板、收益统计与大屏计数等场景；支持数值插值计数（`count`）与逐位纵向滚轮（`roll`）双动画模式、纯文本与数字色块双展示形态，内置千分位、小数精度、正负数、前后缀、自定义格式化函数、多种缓动曲线、动态目标值无缝衔接与完整实例控制。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="count-to" title="CountTo 数字滚动" />

## 基础用法

传入目标值 `endVal`，挂载后默认在 `1500ms` 内从 `0` 平滑滚动至目标值：

```html
<vp-count-to :end-val="2026" bold />
```

## 金额、小数与千分位

通过 `decimals`、`separator`、`prefix` 与 `suffix` 组合展示金额、增长率或反向递减负数：

```html
<vp-count-to :end-val="128640.85" :decimals="2" separator="," prefix="¥" type="primary" size="large" bold />
<vp-count-to :end-val="38.6" :decimals="1" prefix="+" suffix="%" type="success" size="large" bold />
<vp-count-to :start-val="120" :end-val="-45.25" :decimals="2" type="danger" bold />
```

## 逐位纵向滚轮

设置 `mode="roll"` 切换为机械里程表式逐位上下滚动，仅发生变化的数位按增减方向平滑滚动，未变化的高位保持静止：

```html
<vp-count-to :end-val="amount" :decimals="2" separator="," prefix="¥" mode="roll" size="xlarge" type="primary" bold />
```

`mode="roll"` 依赖固定槽高计算纵向偏移，调整字号时请通过 `size` 或 `fontSize` 属性设置。

## 数字色块

设置 `variant="block"` 将每个数字渲染为独立等宽圆角底块，可自由组合 `mode="roll"`、`type` 与 `size`：

```html
<vp-count-to :end-val="36420" separator="," mode="roll" variant="block" size="large" suffix="单" />
<vp-count-to :end-val="9580" separator="," variant="block" type="primary" />
<vp-count-to :end-val="98.6" :decimals="1" mode="roll" variant="block" type="danger" size="small" suffix="%" />
```

## 动态更新与自定义格式化

当 `endVal` 变化时，组件会从当前展示值无缝过渡至新目标值，无需重置回 `startVal`；传入 `formatter` 可覆盖内置小数与千分位格式：

```html
<vp-count-to :end-val="liveCount" :duration="800" separator="," type="primary" bold />
<vp-count-to :end-val="128500" :formatter="formatWan" type="success" bold />
```

```ts
function formatWan(val : number) : string {
  return Math.abs(val) >= 10000 ? (val / 10000).toFixed(2) + ' 万' : String(Math.round(val))
}
```

## 手动控制

将 `autoStart` 设为 `false`，通过 ref 调用 `start` / `pause` / `resume` / `reset` / `restart` 控制动画：

```html
<vp-count-to
  ref="countRef"
  :end-val="5000"
  :duration="3000"
  :auto-start="false"
  :decimals="2"
  separator=","
  prefix="¥"
  @finish="onFinish"
/>
```

```ts
import type { CountToInstance } from '@/uni_modules/vapor-ui/components/vp-count-to/types'

const countRef = ref<CountToInstance | null>(null)

countRef.value?.start()
countRef.value?.pause()
countRef.value?.resume()
countRef.value?.reset()
countRef.value?.restart()
```

## 自定义插槽

默认插槽透传实时数值与拆分后的正负号、整数和小数部分，适合金融大整数配小字号小数排版；也可单独使用 `#prefix` 与 `#suffix` 插入图标或标签：

```html
<vp-count-to :end-val="86420.58" :decimals="2" separator=",">
  <template #default="{ sign, integer, decimal, decimalSymbol }">
    <view class="amount">
      <text class="currency">¥</text>
      <text class="int">{{ sign }}{{ integer }}</text>
      <text class="dec">{{ decimalSymbol }}{{ decimal }}</text>
    </view>
  </template>
</vp-count-to>
```

组件内部通过全局共享帧时钟合批驱动，并在 App 蒸汽模式的 `list-view`（含 `vp-page-list`）回收复用时自动退订与重新校准，多卡片同屏展示无额外定时器开销。

## 属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `startVal` | `number` | `0` | 起始数值 |
| `endVal` | `number` | `0` | 目标数值；变化时从当前显示值平滑过渡至新目标值 |
| `duration` | `number` | `1500` | 滚动动画时长（ms），传 `0` 关闭动画直接到位 |
| `autoStart` | `boolean` | `true` | 挂载或重置时是否自动开始滚动 |
| `decimals` | `number` | `0` | 保留小数位数（`0 ~ 10`） |
| `decimal` | `string` | `'.'` | 小数点字符 |
| `separator` | `string` | `''` | 千分位分隔符，如 `','`（留空不分组） |
| `prefix` | `string` | `''` | 前缀文本 |
| `suffix` | `string` | `''` | 后缀文本 |
| `mode` | `'count' \| 'roll'` | `'count'` | 滚动模式：`count` 数值插值计数 / `roll` 逐位纵向滚轮 |
| `variant` | `'text' \| 'block'` | `'text'` | 展示形态：`text` 纯文本 / `block` 数字色块 |
| `type` | `'default' \| 'primary' \| 'success' \| 'warning' \| 'danger' \| 'info'` | `'default'` | 语义配色（兼容 `'error'` 映射至 `'danger'`） |
| `size` | `'small' \| 'medium' \| 'large' \| 'xlarge'` | `'medium'` | 尺寸档位 |
| `bold` | `boolean` | `false` | 是否加粗字体 |
| `color` | `string` | `''` | 自定义文字颜色，优先级高于 `type`（色块形态作用于数字文字） |
| `fontSize` | `number \| string` | `''` | 自定义字号，数字按 px 处理，支持带单位字符串（如 `'32px'` / `'56rpx'`） |
| `easing` | `'easeOutExpo' \| 'easeOutCubic' \| 'easeOutQuad' \| 'linear'` | `'easeOutExpo'` | 缓动曲线 |
| `formatter` | `(value: number) => string` | `undefined` | 自定义数值格式化函数，覆盖内置小数与千分位格式 |
| `customClass` | `string` | `''` | 根节点附加样式类 |
| `customTextClass` | `string` | `''` | 数字文字或数字色块样式类 |
| `customAffixClass` | `string` | `''` | 前缀与后缀样式类 |

## 事件

| 事件 | 参数 | 说明 |
| --- | --- | --- |
| `change` | `(value: number, formatted: string)` | 展示文本变化时触发 |
| `finish` | `(value: number, formatted: string)` | 滚动到达目标值时触发 |
| `click` | `(event: UniPointerEvent)` | 点击组件时触发 |

## 方法

| 方法 | 说明 |
| --- | --- |
| `start()` | 开始滚动；暂停中则继续；已到达终点时自动从 `startVal` 重新滚动 |
| `pause()` | 暂停滚动，保留当前中间值与进度 |
| `resume()` | 从暂停态继续滚动 |
| `reset()` | 重置回 `startVal`；`autoStart` 为 `true` 时自动重新开始 |
| `restart()` | 强制从 `startVal` 重新开始滚动（忽略 `autoStart`） |
| `getCurrent()` | 获取当前实时数值 |

## 插槽

| 插槽 | 作用域参数 | 说明 |
| --- | --- | --- |
| `default` | `{ value, formatted, text, sign, integer, decimal, decimalSymbol, prefix, suffix }` | 自定义完整数字排版 |
| `prefix` | — | 自定义前缀内容 |
| `suffix` | — | 自定义后缀内容 |

## 主题变量

`<type>` 取 `default` / `primary` / `success` / `warning` / `danger` / `info`，深色模式变量追加 `-dark` 后缀：

| 变量 | 说明 |
| --- | --- |
| `--vp-count-to-<type>-text` | 文本、前后缀与色块分隔符颜色 |
| `--vp-count-to-<type>-block-bg` | 数字色块底色 |
| `--vp-count-to-<type>-block-text` | 数字色块文字色 |
| `--vp-count-to-<type>-block-border` | 数字色块描边色 |
