---
pageClass: has-phone-preview
---

# ImagePreview 图片预览

全屏沉浸式图片查看器。同时支持**声明式（`v-model` + 插槽）**与**命令式（`imagePreview.show()` / `showImagePreview()`）**双模式；基于自研跨端手势引擎与虚拟 3 槽窗口渲染，全端一致提供双指中心捏合缩放、双击定点放大/还原、放大平移与边缘无缝切图、下拉跟手缩小关闭、90° 旋转、图片保存、加载失败点击重试及 Web 端滚轮缩放与键盘快捷键。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="image-preview" title="ImagePreview 图片预览" />

## 声明式用法

通过 `v-model` 控制显隐、`v-model:current` 同步当前图片索引，`images` 支持 URL 字符串数组或带标题/说明的对象数组：

```html
<vp-image-preview
  v-model="visible"
  v-model:current="current"
  :images="images"
  downloadable
  @longpress="onLongpress"
/>
```

```ts
const visible = ref(false)
const current = ref(0)
const images = [
  { url: 'https://example.com/1.jpg', title: '雪山日出', description: '双指捏合或双击可放大查看细节' },
  { url: 'https://example.com/2.jpg', title: '海岸灯塔' }
]
```

## 命令式调用

在页面根节点末尾放置一次**不绑定 `v-model`** 的 `<vp-image-preview />` 作为渲染宿主，即可在任意脚本中直接调用：

```html
<template>
  <view>
    <vp-button @click="open">查看图集</vp-button>
    <vp-image-preview />
  </view>
</template>
```

```ts
import { imagePreview, showImagePreview, closeImagePreview } from '@/uni_modules/vapor-ui/utils'

function open() {
  // 方式一：直接传图片地址数组
  imagePreview.show(['https://example.com/1.jpg', 'https://example.com/2.jpg'])

  // 方式二：完整配置对象
  const ctrl = showImagePreview({
    images: [
      { url: 'https://example.com/1.jpg', title: '第一张' },
      { url: 'https://example.com/2.jpg', title: '第二张' }
    ],
    startPosition: 1,
    showToolbar: true,
    onChange: ({ index }) => console.log('切换到', index),
    onClose: ({ source }) => console.log('关闭来源', source)
  })
  // 需要时手动关闭：ctrl.close() 或 closeImagePreview()
}
```

::: tip 未挂载宿主兜底
若页面未放置 `<vp-image-preview />` 宿主，命令式调用在短等待后会打印控制台提示并自动降级至系统 `uni.previewImage`，不阻塞业务流程。
:::

## 手势与快捷键

| 交互 | 效果 |
| --- | --- |
| 左右滑动 | 切换上一张 / 下一张（支持橡皮筋阻尼与 `loop` 循环） |
| 双指捏合 | 以双指中点为焦点实时缩放，松手自动回弹到 `[minZoom, maxZoom]` |
| 双击图片 | 以点击点为焦点放大至 `doubleTapScale`（默认 `2x`），再次双击还原 `1x` |
| 放大 / 旋转溢出拖动 | 放大或旋转 90° 画面超出视口时自由平移查看细节，贴边继续滑动无缝切换相邻图片 |
| 1x 态纵向拖动 | 图片跟手缩小、背景透明度同步降低，越过阈值松手关闭 |
| 单击图片 | `closeOnClickImage="true"` 时关闭预览；设为 `false` 时切换顶部与底部操作栏沉浸显隐 |
| 长按图片 | 触发 `@longpress` 事件（可联动 `vp-action-sheet` 做保存、转发等菜单） |
| Web 鼠标与键盘 | 滚轮定点缩放、左键拖拽、`←`/`→` 切图、`+`/`-` 缩放、`0` 还原、`R` 旋转、`Esc` 关闭 |

## 自定义插槽

提供 `#header`、`#index`、`#toolbar`、`#footer` 与 `#cover` 五个作用域插槽，均透传 `{ index, total, item, scale, rotate }`，可结合 `ref` 实例方法扩展自定义控制条：

```html
<vp-image-preview ref="previewRef" v-model="visible" :images="images" :show-toolbar="false" :close-on-click-image="false">
  <template #index="{ index, total, scale }">
    <text class="my-index">{{ index + 1 }} / {{ total }} · {{ Math.round(scale * 100) }}%</text>
  </template>
  <template #footer>
    <view class="my-bar">
      <vp-button size="small" @click="previewRef?.zoomOut()">-</vp-button>
      <vp-button size="small" @click="previewRef?.zoomIn()">+</vp-button>
      <vp-button size="small" @click="previewRef?.rotateRight()">旋转</vp-button>
      <vp-button size="small" @click="previewRef?.resetTransform()">还原</vp-button>
    </view>
  </template>
</vp-image-preview>
```

## API

### Props

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | `boolean \| null` | `null` | 是否显示预览；不传（`null`）时作为命令式调用的页面渲染宿主 |
| `images` | `(string \| ImagePreviewItemRecord)[]` | `[]` | 图片列表（字符串 URL 或含 `url`/`src`/`image`、`title`、`description`、`thumb`、`alt`、`key`/`id` 的对象） |
| `v-model:current` | `number \| null` | `null` | 受控当前索引；不传时由组件托管并取 `startPosition` |
| `startPosition` | `number` | `0` | 每次打开时的初始图片索引 |
| `loop` | `boolean` | `true` | 是否允许首尾循环切换（单图自动关闭） |
| `minZoom` | `number` | `1` | 最小缩放倍率（`0.5 ~ 2`） |
| `maxZoom` | `number` | `3` | 最大缩放倍率（`1 ~ 10`） |
| `doubleTapScale` | `number` | `2` | 双击放大的目标倍率 |
| `doubleTapZoom` | `boolean` | `true` | 是否开启双击放大 / 还原 |
| `swipeToClose` | `boolean` | `true` | 1x 态是否支持纵向拖动关闭 |
| `closeOnClickImage` | `boolean` | `true` | 单击图片是否关闭预览（`false` 时单击切换顶/底栏沉浸显隐） |
| `closeOnEsc` | `boolean` | `true` | Web 端按 `Esc` 是否关闭 |
| `showIndex` | `boolean` | `true` | 是否显示顶部页码（`1 / 6`） |
| `showIndicators` | `boolean` | `false` | 是否显示底部圆点指示器 |
| `closeable` | `boolean` | `true` | 是否显示右上角关闭按钮 |
| `showToolbar` | `boolean` | `true` | 是否显示底部缩放 / 旋转 / 下载工具条 |
| `rotatable` | `boolean` | `true` | 工具条是否展示左右 90° 旋转按钮 |
| `downloadable` | `boolean` | `false` | 工具条是否展示保存 / 下载按钮 |
| `autoDownload` | `boolean` | `true` | 点击下载按钮时是否执行内置保存逻辑（设 `false` 可在 `@download` 中自行接管） |
| `showArrows` | `boolean` | `false` | 是否显示左右悬浮切换箭头 |
| `background` | `string` | `'#000000'` | 背景遮罩颜色 |
| `zIndex` | `number` | `9550` | 弹层层级（高于模态框与加载遮罩，低于轻提示 `vp-toast`） |
| `duration` | `number` | `220` | 开关淡入淡出过渡时长（ms），传 `0` 禁用动画 |
| `customClass` | `string` | `''` | 根节点外部样式类 |

### Events

| 事件 | 参数 | 说明 |
| --- | --- | --- |
| `update:modelValue` | `visible: boolean` | 显隐变化，供 `v-model` 使用 |
| `update:current` | `index: number` | 当前索引变化，供 `v-model:current` 使用 |
| `open` / `opened` | — | 开始打开 / 入场过渡完成时触发 |
| `close` | `{ index, item, source }` | 开始关闭时触发（`source`: `button` / `image` / `swipe` / `esc` / `programmatic`） |
| `closed` | — | 退场过渡完成时触发 |
| `change` | `{ index, item }` | 切换图片时触发 |
| `scale` | `{ index, scale }` | 缩放倍率确定时触发 |
| `rotate` | `{ index, rotate }` | 旋转角度变更时触发 |
| `click` | `{ index, item }` | 单击图片时触发 |
| `longpress` | `{ index, item }` | 长按图片时触发 |
| `download` | `{ index, item }` | 点击保存 / 下载按钮时触发 |
| `download-success` | `{ index, item }` | 内置保存 / 下载完成时触发 |
| `download-error` | `{ index, item, error }` | 内置保存 / 下载失败时触发 |

### Slots

| 插槽 | 作用域 | 说明 |
| --- | --- | --- |
| `header` | `{ index, total, item, scale, rotate }` | 自定义整个顶部操作栏 |
| `index` | `{ index, total, item, scale, rotate }` | 自定义顶部页码内容 |
| `toolbar` | `{ index, total, item, scale, rotate }` | 自定义底部操作工具条 |
| `footer` | `{ index, total, item, scale, rotate }` | 自定义整个底部区域（含标题、圆点与工具条） |
| `cover` | `{ index, total, item, scale, rotate }` | 自由前景覆盖层（如水印、角标或自定义按钮） |

### 方法（ref）

| 方法 | 说明 |
| --- | --- |
| `open(index?)` | 打开预览（声明式模式下可选指定起始索引） |
| `close()` | 关闭预览 |
| `prev()` / `next()` | 切换至上一张 / 下一张 |
| `swipeTo(index)` | 跳转至指定索引 |
| `zoomIn()` / `zoomOut()` / `setScale(scale)` | 放大、缩小或设置指定缩放倍率 |
| `rotateLeft()` / `rotateRight()` | 向左 / 向右旋转 90° |
| `resetTransform()` | 重置缩放、平移与旋转角度 |
| `getCurrent()` | 获取当前预览索引 |

### 主题变量

| 变量 | 说明 |
| --- | --- |
| `--vp-image-preview-bg` | 全屏背景遮罩颜色 |
| `--vp-image-preview-toolbar-bg` | 顶部页码、关闭按钮、标题卡片与底部工具条底色 |
| `--vp-image-preview-control-bg` / `-color` | 按钮次级底色与图标/倍率文字色 |
| `--vp-image-preview-text-color` / `-desc-color` | 标题、页码与说明文案颜色 |
| `--vp-image-preview-indicator-color` / `-active-color` | 底部圆点指示器常态与激活色 |
