---
pageClass: has-phone-preview
---

# Overlay 遮罩层

用于强调特定页面元素、阻止底层交互或承载自定义浮层内容的全屏遮罩容器。支持自定义透明度与背景色、毛玻璃背景模糊（`backdrop-filter`）、过渡时长、嵌入居中或自由排布内容与背景滚动锁定。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="overlay" title="Overlay 遮罩层" />

## 基础用法

通过 `v-model` 控制显隐，默认点击遮罩背景即可自动关闭：

```html
<template>
  <vp-button @click="visible = true">显示遮罩层</vp-button>
  <vp-overlay v-model="visible" />
</template>
```

## 嵌入内容

通过默认插槽在遮罩层之上渲染任意自定义内容。遮罩背景与内容容器为同级节点，点击插槽内容区域**不会**冒泡触发遮罩关闭，无需手动在内容上写 `@click.stop`：

```html
<template>
  <vp-button @click="visible = true">嵌入居中内容</vp-button>

  <vp-overlay v-model="visible">
    <view class="card">
      <text class="card-title">居中内容卡片</text>
      <vp-button size="small" block @click="visible = false">关闭</vp-button>
    </view>
  </vp-overlay>
</template>
```

> 默认 `center` 为 `true`，内容容器会包裹插槽内容并水平垂直居中，建议给卡片设置具体宽度（如 `280px` 或 `600rpx`），或通过 `custom-content-class` 自定义容器宽度。如需新手引导等自由定位场景，传入 `:center="false"` 即可改为从左上角自然排布。

## 透明度、自定义背景与毛玻璃模糊

- `opacity` 仅调整黑色遮罩背景的不透明度（`0 ~ 1`），不影响插槽内容清晰度；
- `background` 支持传入任意背景色值，优先级高于 `opacity`；
- `blur` 开启基于 `backdrop-filter: blur(...)` 的背景高斯模糊，仅模糊遮罩后方页面内容。

```html
<!-- 浅色半透明遮罩 -->
<vp-overlay v-model="visible" :opacity="0.25" />

<!-- 自定义品牌底色 -->
<vp-overlay v-model="visible" background="rgba(30, 58, 138, 0.58)" />

<!-- 背景毛玻璃模糊（8px） -->
<vp-overlay v-model="visible" :opacity="0.32" :blur="8">
  <view class="card">毛玻璃提示卡片</view>
</vp-overlay>
```

## 禁止点击遮罩关闭与过渡时长

将 `mask-closable` 设为 `false` 可阻止点击遮罩自动关闭（仍会派发 `click` 事件）；通过 `duration` 调整淡入淡出时长，传 `0` 可禁用过渡动画：

```html
<vp-overlay v-model="visible" :mask-closable="false" :duration="0" @click="onMaskClick">
  <view class="card">
    <vp-button @click="visible = false">手动关闭</vp-button>
  </view>
</vp-overlay>
```

## API

### Props

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | boolean | `false` | 是否显示遮罩层 |
| `zIndex` | number | `9100` | 遮罩层级（低于 `vp-popup` 9200、`vp-modal` 9300、`vp-select` 9400、`vp-loading` 9500 与 `vp-toast` 9600） |
| `duration` | number | `220` | 入场与退场过渡时长（ms），传 `0` 禁用动画 |
| `opacity` | number \| null | `null` | 黑色遮罩背景不透明度（`0 ~ 1`）；未传时默认浅色 `0.5`、深色 `0.6` 并跟随深色模式 |
| `background` | string | `''` | 自定义遮罩背景色，优先级高于 `opacity` 与默认深浅色背景 |
| `blur` | number \| string | `0` | 背景高斯模糊半径（`backdrop-filter`），数字按 px 处理，`0` 或空串不启用 |
| `center` | boolean | `true` | 是否将默认插槽内容水平垂直居中（传入 `position` 时以 `position` 为准） |
| `position` | `'' \| center \| bottom \| top \| left \| right` | `''` | 内容停靠位置；留空时沿用 `center` 属性 |
| `mask` | boolean | `true` | 是否渲染背景遮罩；关闭后容器按停靠方向收缩不拦截底层交互，且不锁滚动 |
| `contentFade` | boolean | `true` | 内容容器是否跟随遮罩淡入淡出；关闭后保持不透明，便于子面板仅执行位移动效 |
| `contentWidth` | number \| string | `''` | 内容容器显式宽度，数字按 px 处理，支持 `%` 相对视口计算 |
| `contentHeight` | number \| string | `''` | 内容容器显式高度，数字按 px 处理，支持 `%` 相对视口计算 |
| `maskClosable` | boolean | `true` | 点击遮罩背景是否自动关闭 |
| `lockScroll` | boolean | `true` | 打开时是否锁定背景页面滚动（Web 端生效；App / 小程序端由遮罩拦截手势滚动） |
| `customClass` | string | `''` | 遮罩根节点样式类 |
| `customMaskClass` | string | `''` | 遮罩背景层样式类（可用于覆写默认遮罩背景或主题变量） |
| `customContentClass` | string | `''` | 插槽内容容器样式类 |

### Events

| 事件 | 参数 | 说明 |
| --- | --- | --- |
| `click` | — | 点击遮罩背景时触发（`maskClosable` 为 `true` 时会先回写 `v-model` 为 `false`） |
| `open` | — | 开始打开时触发 |
| `opened` | — | 入场过渡结束时触发 |
| `close` | — | 开始关闭时触发 |
| `closed` | — | 退场过渡结束时触发 |
| `active-change` | `active: boolean` | 内部入/退场激活态变化时触发（供 `vp-modal` / `vp-popup` 等上层弹框同步面板动效） |

### Slots

| 插槽 | 作用域 | 说明 |
| --- | --- | --- |
| `default` | — | 嵌入在遮罩层之上的自定义内容（支持内部放置 `scroll-view` 正常滚动） |

## 样式定制

| CSS 变量 | 说明 |
| --- | --- |
| `--vp-overlay-bg` | 浅色模式默认遮罩背景色（默认 `rgba(0, 0, 0, 0.5)`） |
| `--vp-overlay-bg-dark` | 深色模式默认遮罩背景色（默认 `rgba(0, 0, 0, 0.6)`） |
