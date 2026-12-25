---
pageClass: has-phone-preview
---

# Icon 图标

图标，内置 599 个 iconfont 字形（含标准别名共 601 个图标名称），支持尺寸、6 档语义色、自定义颜色，以及压在品牌色块上的前景色。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="icon" title="Icon 图标" />

## 基础用法

```html
<vp-icon name="search"></vp-icon>
<vp-icon name="heart" type="danger" :size="24"></vp-icon>
<vp-icon name="close" color="#909399" @click="onClose"></vp-icon>
```

## 前景色（压在色块上）

除 6 档 `type` 配色外，还有一个「压在品牌色块上」的前景色（浅色模式白字、深色模式深底文字），用于实心按钮里的图标、复选框里的对勾这类场景，通过 `on-bg` 属性开启：

```html
<vp-icon name="check" :size="12" on-bg></vp-icon>
```

## 尺寸写法

数字与纯数字字符串按 px 处理，带单位的字符串原样透传给 CSS：

```html
<vp-icon name="star" :size="24" />     <!-- 24px -->
<vp-icon name="star" size="24" />       <!-- 24px -->
<vp-icon name="star" size="24px" />     <!-- 24px -->
<vp-icon name="star" size="40rpx" />    <!-- rpx -->
<vp-icon name="star" size="1.5rem" />   <!-- rem -->
```

## 属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `name` | `string` | `''` | 图标名称，取值为图标映射表中的键名；名称不存在时不渲染图标 |
| `size` | `number \| string` | `16` | 图标尺寸，数字按 px 处理，带单位原样透传给 CSS |
| `type` | `'default' \| 'primary' \| 'success' \| 'warning' \| 'danger' \| 'info'` | `'default'` | 图标类型（配色） |
| `color` | `string` | `''` | 自定义图标颜色，优先级高于 `type` 配色 |
| `onBg` | `boolean` | `false` | 是否使用「压在色块上的前景色」 |
| `customClass` | `string` | `''` | 根节点附加样式类 |

## 事件

| 事件 | 说明 | 参数 |
| --- | --- | --- |
| `click` | 点击图标 | `UniPointerEvent` |

## 图标来源

图标集来自 iconfont.cn 项目「vapor-ui」，共 599 个字形（含标准别名共 601 个名称），字体族名 `vapor`。完整清单见 `components/vp-icon/icons.ts`，名称取自 iconfont 的 `font_class`。

> **实现说明**：蒸汽模式（App 平台）不支持伪元素，字体图标必须 unicode 直显，因此组件不沿用 iconfont 默认的 Font Class 写法，而是由 `icons.ts` 维护「名称 → 码点」映射后直接渲染进 `text` 节点。
>
> **字体加载**：App 三端使用插件自带的 `static/vp-icons.ttf`（Android 不支持 woff/woff2），Web 使用 `static/vp-icons.woff2`，小程序端因 `@font-face` 无法引用本地字体文件，改用 base64 内嵌 woff2（自包含，不依赖网络）。
>
> **行高**：App 原生 `text` 会按行高裁剪字形，组件在 App 端使用 `line-height: normal`，避免大尺寸图标顶部缺失。

## 全部图标

<IconGallery />

<script setup>
import IconGallery from '../.vitepress/theme/IconGallery.vue'
</script>
