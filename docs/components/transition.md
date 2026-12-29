---
pageClass: has-phone-preview
---

# Transition 过渡动画

跨端统一的进出场过渡动画容器，内置 12 种常用动效预设与数组自由组合模式。支持入/退场差异化时长、延迟（错峰交错入场）、缓动曲线、自定义位移距离与变换原点、外部自定义 6 阶段过渡类名、首屏 `appear` 入场、懒渲染与关闭销毁，并在高频快速切换时支持中途无缝打断回弹。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="transition" title="Transition 过渡动画" />

## 基础用法

通过 `show` 控制内容显隐，`name` 指定内置过渡预设（默认为 `fade`）：

```html
<template>
  <vp-button @click="visible = !visible">切换显隐</vp-button>

  <vp-transition :show="visible" name="fade-up">
    <view class="card">
      <text>从下方柔和淡入的卡片</text>
    </view>
  </vp-transition>
</template>

<script setup lang="ts">
  const visible = ref(false)
</script>
```

## 内置动画预设

| 预设名 | 动效说明 |
| --- | --- |
| `fade` | 纯透明度淡入淡出 |
| `fade-up` | 从下方微移（默认 `20px`）并淡入 |
| `fade-down` | 从上方微移并淡入 |
| `fade-left` | 从左侧微移并淡入 |
| `fade-right` | 从右侧微移并淡入 |
| `slide-up` | 从底部 `100%` 全幅滑入 |
| `slide-down` | 从顶部 `-100%` 全幅滑入 |
| `slide-left` | 从左侧 `-100%` 全幅滑入 |
| `slide-right` | 从右侧 `100%` 全幅滑入 |
| `zoom` | 由 `0.86` 放大至 `1` 并淡入 |
| `zoom-out` | 由 `1.16` 缩回至 `1` 并淡入 |
| `bounce` | 由 `0.8` 配合弹性贝塞尔曲线弹出并淡入 |

## 组合动画与自定义距离

`name` 支持传入预设名数组，将多个维度（透明度、水平/垂直位移、缩放）组合为同一条同构 `transform` 序列；`distance` 用于调整 `fade-*` 的位移距离：

```html
<vp-transition :show="visible" :name="['fade', 'slide-up']" :duration="300">
  <view class="sheet">淡入 + 底部全幅滑入</view>
</vp-transition>

<vp-transition :show="visible" name="fade-up" :distance="40">
  <view class="card">自定义 40px 浮入距离</view>
</vp-transition>
```

## 差异化时长、缓动曲线与变换原点

- `duration` 与 `timing-function` 均支持传入 `{ enter, leave }` 对象，实现“入场舒缓、退场干脆”的节奏差异；
- `timing-function` 内置 `ease` / `ease-in` / `ease-out` / `ease-in-out` / `linear` / `spring` / `snappy` 别名，并支持任意合法 `cubic-bezier(...)`；
- `origin` 控制 `transform-origin`，搭配 `zoom` 可实现从右上角或按钮锚点展开的气泡菜单效果：

```html
<vp-transition
  :show="menuVisible"
  name="zoom"
  origin="top right"
  timing-function="spring"
  :duration="{ enter: 360, leave: 160 }"
>
  <view class="popover-menu">从右上角弹出的菜单</view>
</vp-transition>
```

## 错峰交错入场（`delay` + `appear`）

结合 `appear`（初始 `show` 为 `true` 时自动播放入场动画）与按索引递增的 `delay`，可轻松实现列表卡片的波浪交错浮现：

```html
<vp-transition
  v-for="(item, index) in list"
  :key="item.id"
  :show="visible"
  name="fade-up"
  appear
  :delay="{ enter: index * 70, leave: (list.length - 1 - index) * 40 }"
>
  <view class="list-card">{{ item.title }}</view>
</vp-transition>
```

## 自定义过渡类名（`name="custom"`）

将 `name` 设为 `custom` 并传入外部过渡样式类，即可完全接管起止与过程样式（如旋转、缩放、配色等）：

```html
<template>
  <vp-transition
    :show="visible"
    name="custom"
    :duration="340"
    enter-class="my-enter"
    enter-active-class="my-active"
    enter-to-class="my-enter-to"
    leave-class="my-leave"
    leave-active-class="my-active"
    leave-to-class="my-leave-to"
  >
    <view class="badge-card">自定义旋转缩放入场</view>
  </vp-transition>
</template>

<style>
  .my-enter {
    opacity: 0;
    transform: rotate(-14deg) scale(0.76);
  }
  .my-active {
    transition-property: opacity, transform;
    transition-duration: 340ms;
    transition-timing-function: cubic-bezier(0.34, 1.56, 0.64, 1);
  }
  .my-enter-to,
  .my-leave {
    opacity: 1;
    transform: rotate(0deg) scale(1);
  }
  .my-leave-to {
    opacity: 0;
    transform: rotate(14deg) scale(0.76);
  }
</style>
```

> 若只传入 `enter-class` / `enter-to-class` / `leave-to-class` 而不传 `enter-active-class` / `leave-active-class`，组件仍会自动按 `duration`、`delay`、`timing-function` 补全过渡时间与缓动参数。

## 懒渲染与关闭销毁

- 默认 `lazy-render` 为 `true`：初始 `show` 为 `false` 时不会提前渲染插槽 DOM，首次展示时再挂载；
- 默认 `destroy-on-close` 为 `false`：退场结束后保留插槽节点并切换 `display: none`，再次展示保留内部状态；设为 `true` 时则在退场动画结束后销毁插槽内容，下次显示重新挂载。

```html
<vp-transition :show="visible" name="fade-up" destroy-on-close>
  <heavy-panel />
</vp-transition>
```

> **小程序跨端提示**：Web 与 App 蒸汽模式下，`lazy-render` 和 `destroy-on-close` 由组件内部自动控制插槽内容的挂载与销毁；微信小程序受原生静态 `<slot>` 机制限制，插槽子组件会随父模板初始化，如需在小程序端同样严格懒挂载并在退场后销毁子组件实例，可配合 `@mounted-change` 在父模板子节点上绑定 `v-if`：
>
> ```html
> <vp-transition :show="visible" name="fade-up" destroy-on-close @mounted-change="mounted = $event">
>   <heavy-panel v-if="mounted" />
> </vp-transition>
> ```

## API

### Props

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `show` | boolean | `false` | 是否展示内容并触发进出场过渡 |
| `name` | `TransitionName \| TransitionName[]` | `'fade'` | 过渡预设名或预设名数组；设为 `'custom'` 时由自定义类名控制 |
| `duration` | `number \| { enter?: number; leave?: number }` | `220` | 过渡时长（ms），传 `0` 禁用动画 |
| `delay` | `number \| { enter?: number; leave?: number }` | `0` | 过渡延迟（ms），支持入/退场分别配置 |
| `timingFunction` | `string \| { enter?: string; leave?: string }` | `''` | 缓动曲线，留空使用默认曲线（`bounce` 入场默认弹性曲线）；支持 `ease` / `ease-in` / `ease-out` / `ease-in-out` / `linear` / `spring` / `snappy` 或自定义 `cubic-bezier(...)` |
| `distance` | `number \| string` | `20` | `fade-up` / `fade-down` / `fade-left` / `fade-right` 的位移距离，数字按 `px` 处理，支持 `px` / `rpx` / `%` |
| `origin` | string | `''` | 变换基点 `transform-origin`（如 `'top right'`、`'50% 0%'`） |
| `appear` | boolean | `false` | 初始渲染时若 `show` 为 `true`，是否播放入场动画 |
| `lazyRender` | boolean | `true` | 初始 `show` 为 `false` 时是否延迟挂载插槽内容 |
| `destroyOnClose` | boolean | `false` | 退场动画结束后是否销毁插槽内容 |
| `customClass` | string | `''` | 根节点自定义样式类 |
| `customStyle` | string | `''` | 根节点附加内联样式（如 `position: fixed; z-index: 9200;`），不会覆盖过渡核心属性 |
| `enterClass` | string | `''` | 入场起始帧样式类 |
| `enterActiveClass` | string | `''` | 入场过渡过程样式类 |
| `enterToClass` | string | `''` | 入场目标状态样式类 |
| `leaveClass` | string | `''` | 退场起始帧样式类 |
| `leaveActiveClass` | string | `''` | 退场过渡过程样式类 |
| `leaveToClass` | string | `''` | 退场目标状态样式类 |

### Events

| 事件 | 参数 | 说明 |
| --- | --- | --- |
| `before-enter` | — | 进入过渡开始前触发 |
| `enter` | — | 进入过渡开始执行时触发 |
| `after-enter` | — | 进入过渡完全结束后触发 |
| `before-leave` | — | 离开过渡开始前触发 |
| `leave` | — | 离开过渡开始执行时触发 |
| `after-leave` | — | 离开过渡完全结束后触发 |
| `mounted-change` | `mounted: boolean` | 插槽挂载状态变化时触发（可用于微信小程序配合 `v-if` 严格懒挂载与销毁重建） |
| `click` | — | 点击可见过渡容器时触发 |

### Slots

| 插槽 | 作用域 | 说明 |
| --- | --- | --- |
| `default` | `{ mounted: boolean; phase: TransitionPhase; display: boolean }` | 需要执行过渡动效的内容 |

### Methods

通过 `ref` 获取组件实例后可调用以下方法：

| 方法 | 参数 | 返回值 | 说明 |
| --- | --- | --- | --- |
| `getPhase` | — | `'hidden' \| 'enter-from' \| 'enter-active' \| 'entered' \| 'leave-from' \| 'leave-active'` | 获取当前过渡状态机所处阶段 |
