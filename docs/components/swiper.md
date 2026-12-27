---
pageClass: has-phone-preview
---

# Swiper 轮播图

跨端轮播视图容器。支持数据驱动图片轮播与 `#item` 自定义滑块插槽，内置四种跨端一致的指示器形态（`pill` / `dot` / `line` / `number`）与 9 方位（含不遮挡画面的 `outside` 外部定位）、露边卡片缩放（`previousMargin` / `nextMargin` / `cardScale`）、纵向轮播、底部渐变标题栏、角标标签、左右切换箭头与实例方法控制。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="swiper" title="Swiper 轮播图" />

## 基础用法

传入图片地址数组或对象数组即可直接渲染，支持通过 `v-model` 双向绑定当前索引：

```html
<vp-swiper v-model="current" :list="banners" :height="190" show-title @click="onSlideClick" />
```

```ts
const current = ref(0)
const banners = [
  { url: 'https://example.com/1.jpg', title: '新品首发', badge: 'NEW' },
  { url: 'https://example.com/2.jpg', title: '限时特惠', badge: 'HOT' },
  { url: 'https://example.com/3.jpg', title: '会员专享' }
]
```

## 指示器形态与位置

组件默认关闭原生跨端样式不统一的指示点，内置四套跨端一致的指示器：

- `indicator-type="pill"`（默认）：激活态平滑拉长为胶囊；
- `indicator-type="dot"`：经典等大圆点；
- `indicator-type="line"`：细长短线条；
- `indicator-type="number"`：数字徽章（`1 / 4`）。

`indicator-position` 支持 `bottom` / `bottom-left` / `bottom-right` / `top` / `top-left` / `top-right` / `left` / `right` 以及 `outside`（独立排列在轮播下方，不遮挡画面）：

```html
<vp-swiper :list="banners" indicator-type="number" indicator-position="bottom-right" />
<vp-swiper :list="banners" indicator-type="line" indicator-position="outside" />
```

## 露边卡片与缩放（#item 插槽）

搭配 `previous-margin`、`next-margin`、`item-spacing` 与 `card-scale` 可实现露边卡片缩放轮播；通过 `#item="{ item, index, active }"` 可完全自定义每个滑块内容：

```html
<vp-swiper
  :list="cards"
  :height="156"
  radius="large"
  :previous-margin="28"
  :next-margin="28"
  :item-spacing="10"
  :card-scale="0.9"
  indicator-position="outside"
>
  <template #item="{ item, active }">
    <view class="my-card">
      <text class="my-card-title">{{ item.title }}</text>
    </view>
  </template>
</vp-swiper>
```

::: tip 平台差异说明
`previous-margin` / `next-margin` 露边边距由原生 `<swiper>` 提供，在 App 蒸汽模式与微信小程序端完整露出前后卡片；Web 端原生 `<swiper>` 不支持露边边距，仍会保留 `item-spacing` 间距与 `card-scale` 缩放动效。
:::

## 纵向轮播

设置 `vertical` 开启纵向切换，未显式传 `indicator-position` 时指示器自动停靠右侧：

```html
<vp-swiper :list="notices" :height="120" vertical indicator-type="line" />
```

## 左右箭头与实例控制

开启 `show-arrows` 展示左右半透明切换箭头；通过 ref 获取 `SwiperInstance` 实例调用 `prev()` / `next()` / `goto(index)` / `getCurrent()`：

```html
<vp-swiper ref="swiperRef" :list="banners" show-arrows />
```

```ts
import type { SwiperInstance } from '@/uni_modules/vapor-ui/components/vp-swiper/types'

const swiperRef = ref<SwiperInstance | null>(null)
swiperRef.value?.prev()
swiperRef.value?.next()
swiperRef.value?.goto(2)
```

## 自定义指示器插槽

使用 `#indicator="{ current, total }"` 自由定制指示器外观：

```html
<vp-swiper :list="banners" indicator-position="bottom-right">
  <template #indicator="{ current, total }">
    <view class="custom-badge">
      <text class="custom-badge-text">{{ current + 1 }} / {{ total }}</text>
    </view>
  </template>
</vp-swiper>
```

## API

### Props

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `list` | `(string \| SwiperItemRecord)[]` | `[]` | 轮播数据源（支持 URL 字符串数组或对象数组，对象支持 `url`/`image`/`src`、`title`、`badge`、`background`、`key`/`id`） |
| `v-model` | `number \| null` | `null` | 受控当前滑块索引；不传时由组件内部托管 |
| `initialIndex` | `number` | `0` | 非受控模式下的初始滑块索引 |
| `keyName` | `string` | `'url'` | 对象数据项图片地址字段名（未命中时自动回退 `url` / `image` / `src`） |
| `titleKey` | `string` | `'title'` | 对象数据项标题字段名 |
| `height` | `number \| string` | `180` | 轮播高度（数字按 px，支持 `px` / `rpx` / `%`） |
| `radius` | `'none' \| 'small' \| 'medium' \| 'large' \| number \| string` | `'medium'` | 容器或滑块圆角（露边卡片模式下自动施加到单张卡片） |
| `imageMode` | `SwiperImageMode` | `'aspectFill'` | 图片裁剪缩放模式，与原生 `image` 一致 |
| `background` | `string` | `''` | 容器默认背景色（支持纯色与三参数渐变） |
| `showTitle` | `boolean` | `false` | 是否展示底部渐变标题栏（需数据项含 `title`） |
| `autoplay` | `boolean` | `true` | 是否自动切换（仅 1 项时自动停用） |
| `interval` | `number` | `3500` | 自动切换间隔（ms），范围 `500 ~ 60000` |
| `duration` | `number` | `400` | 切换动画时长（ms），范围 `0 ~ 3000` |
| `circular` | `boolean` | `true` | 是否衔接循环滑动（仅 1 项时自动关闭） |
| `vertical` | `boolean` | `false` | 是否纵向滑动 |
| `disableTouch` | `boolean` | `false` | 是否禁止手势滑动（Web / App 生效） |
| `disableBounce` | `boolean` | `false` | 是否禁用首尾越界回弹（App 蒸汽模式生效） |
| `easingFunction` | `'default' \| 'linear' \| 'easeInCubic' \| 'easeOutCubic' \| 'easeInOutCubic'` | `'default'` | 切换缓动动画曲线（App 蒸汽模式 / 微信小程序生效） |
| `previousMargin` | `number \| string` | `0` | 前露边边距（px / rpx） |
| `nextMargin` | `number \| string` | `0` | 后露边边距（px / rpx） |
| `itemSpacing` | `number \| string` | `0` | 滑块间距（px / rpx） |
| `cardScale` | `boolean \| number` | `false` | 非激活滑块缩放（`true` 为 `0.9`，也可传 `0.7 ~ 0.99` 自定义缩放比例） |
| `indicator` | `boolean` | `true` | 是否显示指示器 |
| `indicatorType` | `'pill' \| 'dot' \| 'line' \| 'number'` | `'pill'` | 指示器样式 |
| `indicatorPosition` | `'bottom' \| 'bottom-left' \| 'bottom-right' \| 'top' \| 'top-left' \| 'top-right' \| 'left' \| 'right' \| 'outside'` | `''` | 指示器位置（留空时横向默认 `bottom`，纵向默认 `right`） |
| `indicatorColor` | `string` | `''` | 指示器常态颜色 |
| `indicatorActiveColor` | `string` | `''` | 指示器激活颜色 |
| `indicatorClickable` | `boolean` | `true` | 点击指示点是否跳转到对应滑块 |
| `hideIndicatorOnSingle` | `boolean` | `true` | 仅 1 项时是否隐藏指示器 |
| `showArrows` | `boolean` | `false` | 是否显示左右悬浮切换箭头（横向多图生效） |
| `emptyText` | `string \| null` | `null` | 空数据提示文案，未传时跟随语言包 |
| `customClass` | `string` | `''` | 根节点外部样式类 |
| `customIndicatorClass` | `string` | `''` | 指示器容器外部样式类 |

### Events

| 事件 | 参数 | 说明 |
| --- | --- | --- |
| `update:modelValue` | `index: number` | 当前索引变更，供 `v-model` 使用 |
| `change` | `{ current, source, item }` | 激活滑块切换时触发 |
| `animationfinish` | `{ current, source, item }` | 切换动画结束时触发 |
| `transition` | `{ dx, dy }` | 滑动位移过程中触发 |
| `click` | `{ index, item }` | 点击滑块时触发 |

### Slots

| 插槽 | 作用域 | 说明 |
| --- | --- | --- |
| `item` | `{ item, index, active }` | 自定义每个滑块内容 |
| `indicator` | `{ current, total }` | 自定义指示器 |
| `empty` | — | 空数据占位内容 |

### 方法（ref）

| 方法 | 说明 |
| --- | --- |
| `prev()` | 切换至上一张 |
| `next()` | 切换至下一张 |
| `goto(index)` | 跳转至指定索引 |
| `getCurrent()` | 获取当前激活索引 |

### 主题变量

| 变量 | 说明 |
| --- | --- |
| `--vp-swiper-bg` / `--vp-swiper-bg-dark` | 容器与卡片默认背景色 |
| `--vp-swiper-empty-color` / `-dark` | 空态与加载失败文案颜色 |
| `--vp-swiper-indicator-color` / `-active-color` | 内部指示器常态与激活色 |
| `--vp-swiper-indicator-outside-color` / `-active-color`（含 `-dark`） | 外部指示器（`outside`）常态与激活色 |
| `--vp-swiper-number-bg` / `-color` | 数字指示器胶囊底色与文字色 |
| `--vp-swiper-badge-bg` / `-color` | 右上角标签胶囊底色与文字色 |
| `--vp-swiper-title-color` | 底部标题文字色 |
| `--vp-swiper-arrow-bg` | 左右切换箭头背景色 |
