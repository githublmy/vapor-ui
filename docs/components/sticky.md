---
pageClass: has-phone-preview
---

# Sticky 粘性吸顶

跨端粘性吸顶 / 吸底容器，在 App、Web 与微信小程序端统一通过几何测距与固定定位驱动，保持原文档流等高占位不跳动；支持自定义偏移量、指定容器边缘平滑推出、吸顶轻阴影与固定态作用域插槽。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="sticky" title="Sticky 粘性吸顶" />

## 基础用法

```html
<vp-sticky shadow>
  <template #default="{ fixed }">
    <view class="bar">{{ fixed ? '已吸顶' : '向上滚动吸顶' }}</view>
  </template>
</vp-sticky>
```

## 吸顶距离与指定容器限位

```html
<vp-sticky :offset-top="48" shadow>
  <vp-tabs v-model="tab" :items="tabs" />
</vp-sticky>

<view id="section-box">
  <vp-sticky container-selector="#section-box" :offset-top="96" shadow>
    <view class="section-header">滚出容器底部时自动平滑推出</view>
  </vp-sticky>
  <!-- 分区内容 -->
</view>
```

## 在局部 scroll-view 中使用

当 `vp-sticky` 嵌套在独立滚动的 `<scroll-view>` 内部时，传入实时 `scrollTop` 即可同步吸顶：

```html
<scroll-view direction="vertical" @scroll="e => top = e.detail.scrollTop">
  <vp-sticky :scroll-top="top">
    <view class="bar">局部滚动吸顶</view>
  </vp-sticky>
</scroll-view>
```

## API

### Props

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `position` | `'top' \| 'bottom'` | `'top'` | 吸附位置：吸顶 / 吸底 |
| `offsetTop` | `number \| string` | `0` | 吸顶距离视口顶部的偏移量（数字按 `px`，支持 `px` / `rpx`） |
| `offsetBottom` | `number \| string` | `0` | 吸底距离视口底部的偏移量 |
| `zIndex` | `number` | `850` | 固定定位层级（默认位于 `vp-navbar` `900` 与弹层之下） |
| `disabled` | `boolean` | `false` | 是否禁用吸顶/吸底 |
| `scrollTop` | `number \| null` | `null` | 外部滚动距离；普通页面滚动可省略，嵌套 `scroll-view` 时传入 |
| `containerSelector` | `string` | `''` | 限位容器选择器（如 `#box`），滑出容器边界时平滑推出 |
| `containerHeight` | `number \| string` | `''` | 限位容器高度（未传 `containerSelector` 时的快捷限位） |
| `includeNavBar` | `boolean` | `true` | Web 端是否自动叠加原生导航栏高度（`windowTop`），自定义导航栏页可设为 `false` |
| `shadow` | `boolean` | `false` | 吸顶/吸底时是否自动显示底部轻阴影 |
| `background` | `string` | `''` | 自定义背景色或三参数 `linear-gradient` 渐变 |
| `customClass` | `string` | `''` | 根节点外部样式类 |

### Events

| 事件 | 参数 | 说明 |
| --- | --- | --- |
| `change` | `fixed: boolean` | 吸顶/吸底状态变化时触发 |
| `scroll` | `{ scrollTop: number, isFixed: boolean }` | 滚动并更新吸顶计算时触发 |

### Slots

| 插槽 | 作用域 | 说明 |
| --- | --- | --- |
| `default` | `{ fixed: boolean }` | 吸顶内容区 |

### 方法（ref）

| 方法 | 说明 |
| --- | --- |
| `refresh()` | 重新测量吸顶节点与限位容器的位置和尺寸 |
| `isFixed()` | 获取当前是否处于固定状态 |
