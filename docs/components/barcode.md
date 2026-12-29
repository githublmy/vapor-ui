---
pageClass: has-phone-preview
---

# Barcode 条形码

零外部依赖的国际标准一维条形码独立组件，基于 Canvas 2D 高清绘制，支持 `CODE128`（自动最优 A/B/C 子集切换）、`CODE128A`、`CODE128B`、`CODE128C`、`EAN13`、`EAN8`、`UPCA`、`CODE39`（含 Mod 43 校验）、`ITF14`、`ITF` 与 `CODABAR` 共 11 种码制；支持自动计算与校验 GS1 校验码、商品码经典保护条下探与分组明文排版、窄屏自动等比收缩防裁切，以及导出 DataURL、临时文件路径与一键保存相册。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="barcode" title="Barcode 条形码" />

## 基础用法

默认使用 `CODE128` 码制，支持全部标准 ASCII 字符，遇到连续数字段时自动切换至高密度 C 集压缩条码长度：

```html
<vp-barcode value="VP202612290088" />
```

## 商品条码与自动校验码

切换 `format` 为 `EAN13`、`EAN8` 或 `UPCA` 时，传入缺校验位的数据（如 12 位 EAN-13、7 位 EAN-8、11 位 UPC-A）会自动计算并补齐标准 GS1 校验码；传入完整位数时会严格校验最后一位合法性。默认启用保护条下探与经典分组明文排版，设置 `flat` 可切为等高平齐条纹：

```html
<!-- 12 位自动补算第 13 位校验码 "2" -->
<vp-barcode value="690123456789" format="EAN13" />
<vp-barcode value="9638507" format="EAN8" />
<vp-barcode value="03600029145" format="UPCA" />
```

## 工业与物流码制

支持 `CODE39`（可开启 `mod43` 附加校验字符）、`ITF14`（13 位自动补算第 14 位 GS1 校验码）、`ITF`（偶数位数字）与 `CODABAR`（未带 A-D 起止符时自动补齐）：

```html
<vp-barcode value="VAPOR-39" format="CODE39" mod43 />
<vp-barcode value="1001234567890" format="ITF14" />
<vp-barcode value="A40156-78B" format="CODABAR" />
```

## 配色、明文排版与满宽自适应

支持定制条纹色、背景色、明文位置（`top` / `bottom`）、对齐与覆盖脱敏展示文案（`text` 仅替换视觉文字，不影响条纹编码内容）；设置 `width="100%"` 可随父容器宽度自适应并在窄屏下等比收缩保障完整可扫：

```html
<vp-barcode value="VP-8800-2026" line-color="#1d4ed8" text-position="top" font-weight="bold" />
<vp-barcode value="6228480019283746" text="6228 **** **** 3746" text-color="#0f703f" />
<vp-barcode value="SF1628903456128" width="100%" :height="68" />
```

## 导出与保存图片

通过 ref 调用 `toDataURL()`、`toTempFilePath()` 或 `save()` 导出包含明文数字的高清条形码图片：

```html
<vp-barcode ref="barcodeRef" value="VP202612290088" />
```

```ts
import type { BarcodeInstance } from '@/uni_modules/vapor-ui/components/vp-barcode/types'

const barcodeRef = ref<BarcodeInstance | null>(null)

const dataUrl = await barcodeRef.value?.toDataURL()
const filePath = await barcodeRef.value?.toTempFilePath()
await barcodeRef.value?.save('my-barcode')
```

## 支持的码制规范

| 码制 | 数据要求 | 校验机制 |
| --- | --- | --- |
| `CODE128` | ASCII 0~127（自动 A/B/C 最优切换） | 自动 Mod 103 校验位 |
| `CODE128A` | ASCII 0~95（大写字母、数字、符号与控制符） | 自动 Mod 103 校验位 |
| `CODE128B` | ASCII 32~127（大小写字母、数字与常见符号） | 自动 Mod 103 校验位 |
| `CODE128C` | 偶数位纯数字（双位压缩高密度） | 自动 Mod 103 校验位 |
| `EAN13` | 12 位（自动补校验位）或 13 位纯数字 | GS1 Mod 10 校验位 |
| `EAN8` | 7 位（自动补校验位）或 8 位纯数字 | GS1 Mod 10 校验位 |
| `UPCA` | 11 位（自动补校验位）或 12 位纯数字 | GS1 Mod 10 校验位 |
| `CODE39` | `0-9`、`A-Z` 与 `- . $ / + % 空格`（小写自动转大写） | 可选 `mod43` 校验位 |
| `ITF14` | 13 位（自动补校验位）或 14 位纯数字 | GS1 Mod 10 校验位 |
| `ITF` | 至少 2 位的偶数位纯数字 | — |
| `CODABAR` | `0-9` 与 `- $ : / . +`（起止符 `A-D` 可选，省略时默认补 `A`） | — |

## 属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `value` | `string` | `''` | 条形码数据内容 |
| `format` | `BarcodeFormat` | `'CODE128'` | 码制标准，可选值见上表 |
| `width` | `number \| string` | `''` | 画布宽度；留空按模块数与 `barWidth` 自动计算并限制在视口内，支持 px / rpx / `%`（如 `'100%'`） |
| `height` | `number \| string` | `80` | 条纹区域高度（不含明文与留白），数字按 px 处理 |
| `barWidth` | `number` | `2` | 单模块期望条宽（px，范围 `1 ~ 6`） |
| `lineColor` | `string` | `'#111827'` | 条纹颜色 |
| `backgroundColor` | `string` | `'#ffffff'` | 画布背景与静区底色 |
| `margin` | `number` | `10` | 画布四周留白（px，范围 `0 ~ 48`） |
| `displayValue` | `boolean` | `true` | 是否显示条码明文 |
| `text` | `string` | `''` | 自定义覆盖展示明文（不影响条纹编码内容） |
| `textPosition` | `'bottom' \| 'top'` | `'bottom'` | 明文位置 |
| `textAlign` | `'left' \| 'center' \| 'right'` | `'center'` | 明文水平对齐方式（非保护条分组排版时生效） |
| `textMargin` | `number` | `6` | 明文与条纹间距（px） |
| `fontSize` | `number` | `14` | 明文字号（px，范围 `10 ~ 28`） |
| `fontWeight` | `'normal' \| 'bold'` | `'normal'` | 明文字重 |
| `textColor` | `string` | `''` | 明文颜色，留空跟随 `lineColor` |
| `flat` | `boolean` | `false` | EAN / UPC 保护条是否与数据条等高平齐 |
| `mod43` | `boolean` | `false` | `CODE39` 是否附加 Mod 43 校验字符 |
| `bordered` | `boolean` | `true` | 是否显示外层边框卡片与留白 |
| `customClass` | `string` | `''` | 根节点附加样式类 |

## 事件

| 事件 | 参数 | 说明 |
| --- | --- | --- |
| `ready` | `(payload: { format, width, height, displayText, checkDigit })` | 条形码编码并绘制完成后触发 |
| `error` | `(payload: { code, message, format })` | 数据格式或校验码不合法（`INVALID_VALUE`）或画布不可用（`CANVAS_UNAVAILABLE`）时触发 |
| `click` | `(event: UniPointerEvent)` | 点击组件容器时触发 |

## 方法

| 方法 | 说明 |
| --- | --- |
| `redraw()` | 手动重绘条形码 |
| `toDataURL(type?, quality?)` | 异步导出 Base64 DataURL 图片 |
| `toTempFilePath()` | 异步导出可用于预览或保存的图片路径 |
| `save(fileName?)` | 一键保存图片（Web 触发 PNG 下载，App / 小程序保存至相册） |

## 插槽

| 插槽 | 作用域参数 | 说明 |
| --- | --- | --- |
| `error` | `{ code, message }` | 自定义数据不合法或画布不可用时的错误展示内容 |

## 主题变量

深色模式对应变量追加 `-dark` 后缀：

| 变量 | 说明 |
| --- | --- |
| `--vp-barcode-bg` | 卡片底色（默认深浅模式均保持白底以保障扫码率） |
| `--vp-barcode-border` | 卡片边框色 |
| `--vp-barcode-radius` | 卡片圆角 |
| `--vp-barcode-error-bg` | 错误提示底色 |
| `--vp-barcode-error-text` | 错误提示文字色 |
