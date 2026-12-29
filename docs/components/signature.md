---
pageClass: has-phone-preview
---

# Signature 手写签名

零外部依赖的跨端 Canvas 2D 手写电子签名组件，支持二次贝塞尔曲线平滑插值、速度感应动态笔锋、多步撤销与重做、画笔色板与粗细切换、辅助签字基线与方格参考线、防伪平铺水印、透明底与去白边自动裁剪导出、横屏大画板签字（自动逆时针旋正 90°）、矢量笔迹回显以及一键保存相册。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="signature" title="Signature 手写签名" />

## 基础用法

默认内置签字基线、速度感应笔锋以及撤销、重做、清空、确认操作栏，确认后通过 `confirm` 事件获取高清 PNG 图像与尺寸信息：

```html
<vp-signature :height="200" @confirm="onConfirm" />
```

```ts
import type { SignatureExportResult } from '@/uni_modules/vapor-ui/components/vp-signature/types'

function onConfirm(res : SignatureExportResult) : void {
  console.log(res.dataUrl, res.tempFilePath, res.width, res.height)
}
```

## 画笔色板与粗细切换

开启 `showPenPicker` 可在画布与操作栏之间显示颜色与粗细快捷切换条，并通过 `penColors` / `penWidths` 自定义可选色板与笔触档位；`guideLine` 可切换 `baseline`（签字基线）、`grid`（方格辅助）或 `none`（无参考线）：

```html
<vp-signature
  :height="190"
  show-pen-picker
  guide-line="grid"
  :pen-colors="['#111827', '#1d4ed8', '#dc2626', '#0f766e']"
  :pen-widths="[2, 3.5, 6]"
/>
```

## 透明底导出、去白边裁剪与防伪水印

通过 `exportBackgroundColor="transparent"` 可在白底画布上书写并导出透明 PNG 签名（方便叠加到合同或 PDF 落款处）；开启 `exportTrim` 会基于矢量笔迹自动裁剪四周留白；传入 `watermark` 可展示斜向防伪水印，按需通过 `exportWatermark` 决定是否随导出图一起输出：

```html
<vp-signature
  :height="190"
  export-background-color="transparent"
  export-trim
  :trim-padding="10"
  watermark="仅用于本合同签署 · vapor-ui"
  :export-watermark="false"
  @confirm="onConfirm"
/>
```

## 横屏签字模式与自动旋正

开启 `landscape` 模式可将操作栏与画笔条侧置并旋转 90°，贴合横握手机书写习惯；导出时默认按顺时针 `270°`（逆时针 90°）自动旋正为正向横向签名图，常搭配 `vp-popup` 实现全屏横签：

```html
<vp-popup v-model="showLandscape" position="right" width="100%" title="横屏手写签名" closeable>
  <vp-signature
    v-if="showLandscape"
    landscape
    show-pen-picker
    export-trim
    :height="520"
    @confirm="onLandscapeConfirm"
  />
</vp-popup>
```

## 矢量草稿回显与只读态

通过实例方法 `getStrokes()` / `setStrokes()` 可读写纯 JSON 矢量笔迹数据，用于跨画板同步、草稿持久化或配合 `readonly` 做只读展示；也可调用 `toDataURL()`、`toTempFilePath()`、`save()` 与 `confirm()` 完成按需导出与保存：

```ts
import type { SignatureInstance } from '@/uni_modules/vapor-ui/components/vp-signature/types'

const sigRef = ref<SignatureInstance | null>(null)

const strokes = sigRef.value?.getStrokes() ?? []
const pngUrl = await sigRef.value?.toDataURL({ backgroundColor: 'transparent', trim: true })
await sigRef.value?.save('contract-signature')
```

## 属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `width` | `number \| string` | `'100%'` | 组件整体宽度，数字按 px 处理，支持百分比与 `rpx` |
| `height` | `number \| string` | `''` | 画布区域高度（横签模式下为组件整体高度），留空时常规默认 `220px`、横签默认 `420px` |
| `penColor` | `string` | `'#111827'` | 默认画笔颜色 |
| `lineWidth` | `number` | `3` | 画笔基础粗细（px，范围 `1 ~ 24`） |
| `pressure` | `boolean` | `true` | 是否开启速度感应动态笔锋（慢写粗、快写细） |
| `minWidth` | `number` | `0` | 笔锋最小线宽（px），`<= 0` 时按 `lineWidth * 0.45` 自动计算 |
| `maxWidth` | `number` | `0` | 笔锋最大线宽（px），`<= 0` 时按 `lineWidth * 1.45` 自动计算 |
| `minDistance` | `number` | `2` | 最小采样点间距（px，范围 `0.5 ~ 16`），用于去抖滤波 |
| `backgroundColor` | `string` | `'#ffffff'` | 画布展示背景色；传 `'transparent'` 显示透明棋盘格底纹 |
| `exportBackgroundColor` | `string` | `''` | 导出图片背景色；留空跟随 `backgroundColor`，传 `'transparent'` 导出透明底 PNG |
| `exportType` | `'png' \| 'jpeg'` | `'png'` | 导出图片格式（`jpeg` 自动补白底） |
| `exportQuality` | `number` | `1` | 导出压缩质量（`0.1 ~ 1`，主要用于 `jpeg`） |
| `exportTrim` | `boolean` | `false` | 导出时是否自动裁剪四周空白，仅保留有效墨迹区域 |
| `trimPadding` | `number` | `12` | 自动裁剪四周留白内边距（px，范围 `0 ~ 80`） |
| `exportRotate` | `0 \| 90 \| 180 \| 270` | `undefined` | 导出顺时针旋转角度；未传时横签模式默认 `270`，常规默认 `0` |
| `placeholder` | `string` | `''` | 画布空白时的引导提示文案，留空读取内置国际化词条 |
| `guideLine` | `'none' \| 'baseline' \| 'grid'` | `'baseline'` | 书写参考辅助线（仅预览辅助，不写入导出图像） |
| `watermark` | `string` | `''` | 画布斜向平铺防伪水印文案 |
| `watermarkColor` | `string` | `'rgba(15, 23, 42, 0.08)'` | 水印文字颜色 |
| `exportWatermark` | `boolean` | `false` | 导出图像时是否一并写入水印 |
| `landscape` | `boolean` | `false` | 横签模式（操作栏侧置旋转 90°，默认导出 270° 旋正为正向横向图） |
| `bordered` | `boolean` | `true` | 是否显示外层边框与圆角容器 |
| `disabled` | `boolean` | `false` | 是否禁用书写与工具栏操作 |
| `readonly` | `boolean` | `false` | 是否只读（保持笔迹展示，禁止手写与修改） |
| `maxHistory` | `number` | `50` | 最大撤销历史步数（`1 ~ 200`） |
| `showToolbar` | `boolean` | `true` | 是否显示内置操作栏 |
| `showPenPicker` | `boolean` | `false` | 是否显示画笔颜色与粗细快捷切换条 |
| `penColors` | `string[]` | `['#111827', '#1d4ed8', '#dc2626', '#0f766e']` | 画笔色板选项 |
| `penWidths` | `number[]` | `[2, 3.5, 6]` | 画笔粗细档位 |
| `showUndo` / `showRedo` / `showClear` / `showConfirm` | `boolean` | `true` | 控制内置操作栏对应按钮显隐 |
| `undoText` / `redoText` / `clearText` / `confirmText` | `string` | `''` | 自定义操作栏按钮文案，留空读取内置国际化词条 |
| `customClass` | `string` | `''` | 根节点外部样式类 |

## 事件

| 事件 | 参数 | 说明 |
| --- | --- | --- |
| `ready` | `(payload: { width, height })` | 画布初始化完成并完成首帧绘制后触发 |
| `start` | `(payload: { strokeCount, pointCount })` | 落笔开始新笔画时触发 |
| `drawing` | `(payload: { strokeCount, pointCount })` | 手写移动采集新采样点时触发 |
| `end` | `(payload: { strokeCount, pointCount })` | 抬笔结束当前笔画时触发 |
| `change` | `(payload: { isEmpty, strokeCount, canUndo, canRedo })` | 笔画历史增删变更（落笔 / 撤销 / 重做 / 清空 / 导入）时触发 |
| `undo` | `(payload: SignatureChangePayload)` | 执行撤销后触发 |
| `redo` | `(payload: SignatureChangePayload)` | 执行重做后触发 |
| `clear` | `—` | 清空画布后触发 |
| `confirm` | `(payload: SignatureExportResult)` | 点击确认或调用 `confirm()` 完成导出后触发 |
| `empty` | `—` | 调用 `confirm()` 但画布为空时触发 |
| `error` | `(payload: { code, message })` | 画布不可用（`CANVAS_UNAVAILABLE`）或导出异常（`EXPORT_FAILED`）时触发 |

## 插槽

| 插槽 | 作用域参数 | 说明 |
| --- | --- | --- |
| `placeholder` | `—` | 自定义空白态画布居中提示内容（不传时由 Canvas 2D 原生绘制默认铅笔图标与提示文案） |
| `toolbar` | `{ isEmpty, canUndo, canRedo, strokeCount, penColor, lineWidth, undo, redo, clear, confirm, setPenColor, setLineWidth }` | 完全自定义操作栏 |

## 方法

通过 `ref` 获取组件实例后调用：

| 方法 | 参数 | 返回值 | 说明 |
| --- | --- | --- | --- |
| `undo` | `—` | `boolean` | 撤销最后一笔 |
| `redo` | `—` | `boolean` | 重做一笔 |
| `clear` | `—` | `void` | 清空全部笔画与历史栈 |
| `isEmpty` | `—` | `boolean` | 判断画布当前是否为空 |
| `redraw` | `—` | `void` | 强制重新同步 HiDPI 缓冲并重绘 |
| `getStrokes` | `—` | `SignatureStroke[]` | 获取当前矢量笔画深拷贝 |
| `setStrokes` | `(strokes: SignatureStroke[])` | `void` | 导入矢量笔画数据并重绘 |
| `setPenColor` | `(color: string)` | `void` | 动态切换当前画笔颜色 |
| `setLineWidth` | `(width: number)` | `void` | 动态切换当前画笔粗细 |
| `toDataURL` | `(options?: SignatureExportOptions)` | `Promise<string>` | 导出 Base64 DataURL（可按次覆盖裁剪、旋转、透明底、水印与格式） |
| `toTempFilePath` | `(options?: SignatureExportOptions)` | `Promise<string>` | 导出本地临时文件路径（Web 端返回 DataURL） |
| `save` | `(fileName?: string, options?: SignatureExportOptions)` | `Promise<string>` | 保存签名图片至相册（Web 端触发下载） |
| `confirm` | `(options?: SignatureExportOptions)` | `Promise<SignatureExportResult>` | 触发确认导出流程并发出 `confirm`（空白时发出 `empty`） |

## 主题变量

| 变量 | 说明 |
| --- | --- |
| `--vp-signature-bg` / `--vp-signature-border` / `--vp-signature-radius` | 外层容器背景色、边框色与圆角 |
| `--vp-signature-board-bg` / `--vp-signature-placeholder` | 画布区域背景色与自定义占位文字色 |
| `--vp-signature-toolbar-bg` / `--vp-signature-divider` | 操作栏与画笔条底色及分隔线颜色 |
| `--vp-signature-active-ring` / `--vp-signature-chip-bg` / `--vp-signature-chip-active-bg` / `--vp-signature-dot-color` | 色板高亮环、笔粗档位底色与圆点颜色 |
| `--vp-signature-action-bg` / `--vp-signature-action-border` / `--vp-signature-action-color` / `--vp-signature-action-disabled` | 撤销/重做/清空按钮背景、描边与文字颜色 |
| `--vp-signature-confirm-bg` | 确认主按钮背景色 |
| `--vp-signature-error-bg` / `--vp-signature-error-text` | 画布不可用错误层底色与文字颜色 |
| `--vp-signature-*-dark` | 上述变量的深色模式版本 |
