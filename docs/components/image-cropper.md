---
pageClass: has-phone-preview
---

# ImageCropper 图片裁剪

零外部依赖的跨端专业图片裁剪组件。提供全屏暗房弹窗与内嵌面板双形态，支持矩形与透明正圆裁切、多档比例预设切换、8 向拖拽缩放框与松手等比回中、单指拖拽与双指/滚轮定点焦点缩放、90° 旋转、`-45° ~ +45°` 自由微调刻尺以及水平/垂直镜像翻转，并保证三端屏幕预览与高清 Canvas 导出像素级一致。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="image-cropper" title="ImageCropper 图片裁剪" />

## 圆形头像裁剪

设置 `shape="circle"` 自动锁定 1:1 比例并以圆形镂空呈现，配合 `round-output` 导出透明背景正圆 PNG，并可通过 `output-width` / `output-height` 固定输出尺寸：

```html
<vp-image-cropper
  v-model="visible"
  :src="avatarSrc"
  shape="circle"
  :resizable="false"
  :round-output="true"
  :output-width="400"
  :output-height="400"
  show-choose-image
  title="裁剪头像"
  @confirm="onConfirm"
/>
```

```ts
import type { CropperResult } from '@/uni_modules/vapor-ui/components/vp-image-cropper/types'

const visible = ref(false)
const avatarSrc = ref('/static/cropper-sample.png')

function onConfirm(res : CropperResult) : void {
  // res.tempFilePath：Web 为 Base64 DataURL，App / 小程序为本地临时文件路径
  // res.dataUrl：Base64 DataURL
  console.log(res.width, res.height, res.tempFilePath)
}
```

## 多比例预设与自由微调工作台

通过 `aspect-ratios` 传入内置或自定义比例预设即可开启底部快捷比例栏；开启 `show-angle-slider` 可显示 `-45° ~ +45°` 角度刻尺用于拉直倾斜照片（点击角度徽标一键归零）：

```html
<vp-image-cropper
  v-model="studioVisible"
  :src="photoSrc"
  :aspect-ratios="['free', '1:1', '4:3', '16:9', '3:4', 'circle']"
  show-angle-slider
  show-choose-image
  title="专业裁剪"
  @confirm="onStudioConfirm"
/>
```

## 指定规格与 JPEG 压缩导出

证件照、封面图等需要严格输出分辨率与体积控制的场景，可指定 `aspect-ratio`、`output-width`、`output-height` 与 `export-type="jpeg"`（JPEG 下透明背景色自动回退白底 `#ffffff`）：

```html
<vp-image-cropper
  v-model="idVisible"
  :src="photoSrc"
  :aspect-ratio="295 / 413"
  :resizable="false"
  :output-width="295"
  :output-height="413"
  export-type="jpeg"
  :export-quality="0.9"
  background-color="#ffffff"
  title="1寸证件照"
  @confirm="onConfirm"
/>
```

## 内嵌模式与实例方法

将 `popup` 设为 `false` 即可作为内嵌面板直接放入页面或卡片中，结合 `ref` 实例方法自由驱动旋转、翻转、切换比例或命令式执行 `crop()` 导出：

```html
<vp-image-cropper
  ref="cropperRef"
  :popup="false"
  :src="photoSrc"
  height="380px"
  :aspect-ratio="16 / 9"
  :show-toolbar="false"
  @change="onChange"
/>
```

```ts
import type { ImageCropperInstance } from '@/uni_modules/vapor-ui/components/vp-image-cropper/types'

const cropperRef = ref<ImageCropperInstance | null>(null)

async function exportNow() : Promise<void> {
  const res = await cropperRef.value?.crop({ type: 'png', outputWidth: 800 })
  console.log(res)
}
```

## 属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | `boolean` | `false` | 弹窗模式（`popup="true"`）下控制裁剪器显隐 |
| `src` | `string` | `''` | 待裁剪图片地址（本地静态路径、相册临时路径、Base64 或支持 CORS 的网络图） |
| `popup` | `boolean` | `true` | 是否以全屏暗房弹窗打开；`false` 为内嵌裁剪面板 |
| `height` | `number \| string` | `'460px'` | 内嵌模式（`popup="false"`）下的容器高度 |
| `shape` | `'rect' \| 'circle'` | `'rect'` | 裁剪框形状；`circle` 自动锁定 `1:1` 比例 |
| `aspectRatio` | `number` | `0` | 固定宽高比（`width / height`），`<= 0` 为自由比例；`shape="circle"` 时强制为 `1` |
| `aspectRatios` | `(CropperAspectPresetKey \| CropperAspectPreset)[]` | `[]` | 底部快捷比例预设列表，支持 `'free' \| '1:1' \| '4:3' \| '3:4' \| '16:9' \| '9:16' \| '3:2' \| '2:3' \| 'circle'` 或自定义 `{ label, ratio, shape? }` 对象；空数组隐藏 |
| `resizable` | `boolean` | `true` | 是否允许拖拽裁剪框 8 向手柄调整尺寸 |
| `autoCenter` | `boolean` | `true` | 拖拽缩放裁剪框松手后是否平滑等比放大并居中回舞台最佳视区 |
| `autoCover` | `boolean` | `true` | 是否约束图片始终覆盖裁剪框（松手自动回弹不留黑边） |
| `minScale` | `number` | `1` | 最小缩放倍率（开启 `autoCover` 时实际下限不低于覆盖裁剪框所需倍率） |
| `maxScale` | `number` | `5` | 最大缩放倍率 |
| `doubleTapZoom` | `boolean` | `true` | 是否支持双击图片切换放大 / 还原 |
| `rotatable` | `boolean` | `true` | 工具栏是否显示左旋 / 右旋 90° 按钮 |
| `showAngleSlider` | `boolean` | `false` | 是否显示 `-45° ~ +45°` 自由微调旋转刻尺 |
| `flippable` | `boolean` | `true` | 工具栏是否显示水平 / 垂直镜像翻转按钮 |
| `showReset` | `boolean` | `true` | 工具栏是否显示重置按钮 |
| `showChooseImage` | `boolean` | `false` | 工具栏是否显示重新选图按钮 |
| `gridLines` | `'always' \| 'dragging' \| 'none'` | `'always'` | 三分九宫格参考线显示时机 |
| `showSizeBadge` | `boolean` | `true` | 顶栏是否展示预计输出分辨率与当前角度胶囊 |
| `outputWidth` | `number` | `0` | 指定导出宽度（px）；`<= 0` 时按原图裁剪区域分辨率自动推算 |
| `outputHeight` | `number` | `0` | 指定导出高度（px）；`<= 0` 时按裁剪比例自动推算 |
| `maxOutputSize` | `number` | `2048` | 自动推算导出分辨率时的最大单边像素限制（`64 ~ 4096`） |
| `exportType` | `'png' \| 'jpeg'` | `'png'` | 导出图片格式 |
| `exportQuality` | `number` | `0.92` | 导出压缩质量（`0.1 ~ 1`，主要用于 `jpeg`） |
| `backgroundColor` | `string` | `'transparent'` | 导出画布背景色；`jpeg` 格式下透明色自动回退 `'#ffffff'` |
| `roundOutput` | `boolean` | `true` | `shape="circle"` 且 `exportType="png"` 时是否按透明正圆裁切输出 |
| `maskColor` | `string` | `'rgba(0, 0, 0, 0.62)'` | 裁剪框外暗色遮罩颜色 |
| `minCropSize` | `number` | `80` | 裁剪框最小允许边长（px） |
| `padding` | `number` | `24` | 裁剪框与舞台边缘的最小安全内边距（px） |
| `showToolbar` | `boolean` | `true` | 是否显示底部内置控制面板 |
| `closeOnConfirm` | `boolean` | `true` | 弹窗模式下确认导出成功后是否自动关闭弹窗 |
| `closeOnCancel` | `boolean` | `true` | 弹窗模式下点击取消是否自动关闭弹窗 |
| `closeOnEsc` | `boolean` | `true` | Web 端弹窗模式按 `Esc` 键是否取消关闭 |
| `title` | `string` | `''` | 顶部标题文案，留空使用内置国际化词条 |
| `cancelText` | `string` | `''` | 取消按钮文案，留空使用内置国际化词条 |
| `confirmText` | `string` | `''` | 确认按钮文案，留空使用内置国际化词条 |
| `zIndex` | `number` | `9540` | 全屏弹窗层叠顺序 `z-index` |
| `customClass` | `string` | `''` | 根节点外部样式类 |

## 事件

| 事件名 | 回调参数 | 说明 |
| --- | --- | --- |
| `update:modelValue` | `visible: boolean` | 弹窗显隐状态同步 |
| `ready` | `payload: CropperReadyPayload` | 图片加载完成并完成舞台与裁剪框初始布局后触发 |
| `change` | `payload: CropperChangePayload` | 缩放、平移、旋转、翻转或裁剪框尺寸变更时触发 |
| `confirm` | `payload: CropperResult` | 点击完成并成功导出裁剪结果后触发 |
| `cancel` | — | 点击取消、右上角关闭或按 `Esc` 时触发 |
| `choose-image` | `{ path: string }` | 通过内置换图按钮或 `chooseImage()` 切换新图片后触发 |
| `error` | `payload: CropperErrorPayload` | 图片加载失败、跨域画布受限或导出异常时触发 |

## 插槽

| 插槽名 | 作用域参数 | 说明 |
| --- | --- | --- |
| `header` | `{ scope: CropperSlotScope }` | 自定义顶部标题与操作栏 |
| `footer` | `{ scope: CropperSlotScope }` | 自定义底部控制面板 |

## 实例方法

| 方法名 | 参数 | 返回值 | 说明 |
| --- | --- | --- | --- |
| `crop` | `options?: CropperExportOptions` | `Promise<CropperResult>` | 命令式执行裁剪并导出结果（支持临时覆盖格式、质量、宽高与背景色） |
| `rotateLeft` | — | `void` | 逆时针旋转 90° |
| `rotateRight` | — | `void` | 顺时针旋转 90° |
| `setFineRotate` | `deg: number` | `void` | 设置 `-45° ~ +45°` 精细微调角度 |
| `flipX` | — | `void` | 切换水平镜像翻转 |
| `flipY` | — | `void` | 切换垂直镜像翻转 |
| `zoomIn` | `step?: number` | `void` | 以裁剪框中心放大（默认步长 `0.25`） |
| `zoomOut` | `step?: number` | `void` | 以裁剪框中心缩小（默认步长 `0.25`） |
| `setAspectRatio` | `ratio: number, shape?: CropperShape` | `void` | 动态切换目标比例与裁剪形状 |
| `reset` | — | `void` | 重置缩放、平移、旋转、翻转与初始裁剪框 |
| `chooseImage` | — | `Promise<string>` | 唤起系统相册/相机重新选图 |
| `getCropData` | — | `CropperChangePayload` | 获取当前变换参数与预计输出像素尺寸 |

## 平台差异与使用提示

- **导出通道**：Web 端通过独立离屏 DOM Canvas 导出；微信小程序端优先使用 `wx.createOffscreenCanvas` 离屏绘制并自动回退隐藏 `<canvas type="2d">`；App 蒸汽模式（Android / iOS / HarmonyOS）首次导出按需挂载隐藏 `<canvas>` 实例内复用渲染，并在弹窗关闭或组件卸载时回收，导出结果写入应用缓存目录返回 `tempFilePath`。
- **跨域网络图片**：Web 端裁剪远程图片需要图片服务返回 `Access-Control-Allow-Origin` 响应头，否则浏览器安全策略会拦截 Canvas 像素读取并触发 `error`（`code: 'CORS_TAINTED'`）；微信小程序裁剪网络图片需提前配置合法下载域名。
- **Web 桌面端快捷键**：全屏弹窗开启时支持 `Esc` 取消、`Enter` 确认、`R` 右旋 90°、`+`/`-` 缩放、`0` 重置，并支持鼠标拖拽平移与滚轮定点缩放。
