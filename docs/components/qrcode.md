---
pageClass: has-phone-preview
---

# Qrcode 二维码

零外部依赖的 ISO/IEC 18004 标准二维码生成组件，基于 Canvas 2D 高清绘制，支持 Version 1~40 与 `L` / `M` / `Q` / `H` 四档纠错等级、自动最优编码（Numeric / Alphanumeric / UTF-8 Byte）、多种数据码点与定位码眼形态、单色与渐变配色、中心 Logo 叠加、状态遮罩刷新，以及导出 DataURL、临时文件路径与一键保存相册。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="qrcode" title="Qrcode 二维码" />

## 基础用法

传入文本或链接 `value` 即可实时生成标准可扫描二维码，完整支持中文、Emoji 等 UTF-8 字符与纯数字压缩编码；微信小程序端自动转为高清静态图展示并原生支持长按识别二维码：

```html
<vp-qrcode value="https://github.com/githublmy/vapor-ui" :size="180" />
```

## 码点、码眼与渐变配色

通过 `dotStyle` 切换数据码点形态（`square` / `rounded` / `dots`），通过 `eyeStyle` 切换三个定位码眼形态（`square` / `rounded` / `circle`）；`color` 支持传入 2~5 个颜色数组绘制对角线性渐变，并可用 `eyeColor` 独立设置定位码眼颜色：

```html
<vp-qrcode
  value="https://github.com/githublmy/vapor-ui"
  :size="184"
  dot-style="rounded"
  eye-style="rounded"
  :color="['#1d4ed8', '#0284c7']"
  eye-color="#1e3a8a"
  error-level="Q"
/>
```

## 中心 Logo

传入 `icon` 图片路径可在二维码中心叠加带圆角白底衬托的 Logo。组件会自动限制遮挡尺寸上限以保障扫码率，建议同时将 `errorLevel` 设为 `'H'`（30% 容错）：

```html
<vp-qrcode
  value="https://github.com/githublmy/vapor-ui"
  :size="184"
  error-level="H"
  dot-style="rounded"
  eye-style="rounded"
  icon="/static/logo.png"
  :icon-size="40"
  :icon-border-radius="8"
/>
```

## 状态遮罩与刷新

通过 `status` 控制二维码覆盖状态，支持 `active`（正常）、`loading`（加载中）、`expired`（已过期，含刷新操作并触发 `refresh` 事件）与 `scanned`（已扫描）；也可通过 `#status` 插槽完全自定义遮罩内容：

```html
<vp-qrcode
  :value="ticketUrl"
  :status="qrStatus"
  @refresh="onRefreshQr"
/>
```

## 导出与保存图片

通过 ref 调用 `toDataURL()`、`toTempFilePath()` 或 `save()` 导出与保存高清二维码图片（Web 端触发 PNG 文件下载，App 与小程序端保存至系统相册）：

```html
<vp-qrcode ref="qrRef" value="https://github.com/githublmy/vapor-ui" />
```

```ts
import type { QrcodeInstance } from '@/uni_modules/vapor-ui/components/vp-qrcode/types'

const qrRef = ref<QrcodeInstance | null>(null)

const dataUrl = await qrRef.value?.toDataURL()
const filePath = await qrRef.value?.toTempFilePath()
await qrRef.value?.save('my-qrcode')
```

## 属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `value` | `string` | `''` | 二维码编码内容（支持 URL、纯文本、中文及 UTF-8 字符） |
| `size` | `number \| string` | `180` | 二维码画布边长，数字或纯数字字符串按 px 处理，支持带单位字符串（如 `'360rpx'`） |
| `errorLevel` | `'L' \| 'M' \| 'Q' \| 'H'` | `'M'` | 纠错等级：`L`(7%) / `M`(15%) / `Q`(25%) / `H`(30%)；嵌入 Logo 时建议设 `'H'` |
| `color` | `string \| string[]` | `'#111827'` | 前景色，支持单色字符串或 2~5 个颜色的渐变数组 |
| `backgroundColor` | `string` | `'#ffffff'` | 背景色（含四周安全静区） |
| `margin` | `number` | `2` | 四周安全静区宽度（模块数，范围 `0 ~ 10`） |
| `dotStyle` | `'square' \| 'rounded' \| 'dots'` | `'square'` | 数据码点形态：`square` 方块 / `rounded` 圆角块 / `dots` 圆点 |
| `eyeStyle` | `'square' \| 'rounded' \| 'circle'` | `'square'` | 三个定位码眼形态：`square` 直角 / `rounded` 圆角 / `circle` 圆形 |
| `eyeColor` | `string` | `''` | 定位码眼自定义颜色，留空跟随 `color` |
| `icon` | `string` | `''` | 中心 Logo 图片路径（本地路径或网络图片） |
| `iconSize` | `number \| string` | `''` | 中心 Logo 尺寸，留空按画布边长 21% 自动计算（上限 26%） |
| `iconBackgroundColor` | `string` | `'#ffffff'` | 中心 Logo 底衬背景色 |
| `iconPadding` | `number` | `4` | 中心 Logo 底衬内边距（px） |
| `iconBorderRadius` | `number` | `6` | 中心 Logo 圆角半径（px） |
| `bordered` | `boolean` | `true` | 是否显示外层边框卡片与留白 |
| `status` | `'active' \| 'loading' \| 'expired' \| 'scanned'` | `'active'` | 状态遮罩类型 |
| `statusText` | `string` | `''` | 自定义非 `active` 状态提示文案，留空读取内置国际化词条 |
| `refreshText` | `string` | `''` | 自定义 `expired` 状态刷新按钮文案，留空读取内置国际化词条 |
| `customClass` | `string` | `''` | 根节点附加样式类 |

## 事件

| 事件 | 参数 | 说明 |
| --- | --- | --- |
| `ready` | `(payload: { size, version, moduleCount })` | 二维码编码并绘制完成后触发 |
| `refresh` | `—` | 在 `expired` 状态下点击刷新操作时触发 |
| `error` | `(payload: { code, message })` | 内容超限（`OVERFLOW`）、Logo 加载失败（`ICON_LOAD_FAILED`）或画布不可用（`CANVAS_UNAVAILABLE`）时触发 |
| `click` | `(event: UniPointerEvent)` | 点击组件容器时触发 |

## 方法

| 方法 | 说明 |
| --- | --- |
| `redraw()` | 手动重绘二维码 |
| `toDataURL(type?, quality?)` | 异步导出 Base64 DataURL 图片 |
| `toTempFilePath()` | 异步导出可用于预览或保存的图片路径（Web 返回 DataURL，App / 小程序返回本地临时文件路径） |
| `save(fileName?)` | 一键保存图片（Web 触发 PNG 下载，App / 小程序保存至相册） |

## 插槽

| 插槽 | 作用域参数 | 说明 |
| --- | --- | --- |
| `status` | `{ status }` | 自定义非 `active` 状态下的遮罩内容 |

## 主题变量

深色模式对应变量追加 `-dark` 后缀：

| 变量 | 说明 |
| --- | --- |
| `--vp-qrcode-bg` | 卡片底色（默认深浅模式均保持白底以保障扫码率） |
| `--vp-qrcode-border` | 卡片边框色 |
| `--vp-qrcode-radius` | 卡片圆角 |
| `--vp-qrcode-overlay-bg` | 状态遮罩背景色 |
| `--vp-qrcode-overlay-text` | 状态遮罩文字色 |
| `--vp-qrcode-action-bg` | 过期刷新按钮底色 |
| `--vp-qrcode-action-color` | 过期刷新按钮文字色 |
| `--vp-qrcode-scanned-bg` | 已扫描对勾徽章底色 |
| `--vp-qrcode-error-bg` | 错误提示底色 |
| `--vp-qrcode-error-text` | 错误提示文字色 |
