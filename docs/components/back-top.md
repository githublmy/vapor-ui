---
pageClass: has-phone-preview
---

# BackTop 回到顶部

返回页面顶部的悬浮操作按钮。页面向下滚动达到阈值后自动淡入显现，点击后平滑滚回顶部或指定位置；支持中性表面 / 品牌主色 / 深墨半透明三种视觉风格、圆形与圆角方形、三档尺寸、图标与短文案组合、自定义渐变配色、全面屏底部安全区避让以及局部 `scroll-view` 联动。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="back-top" title="BackTop 回到顶部" />

## 基础用法

在页面中直接放置 `<vp-back-top />`，默认以 `position: fixed` 停靠在视口右下角，页面滚动超过 `400px` 后自动显现，点击平滑滚回顶部并自动避让底部安全区：

```html
<vp-back-top />
```

::: tip 微信小程序端页面滚动说明
微信小程序默认关闭页面 `onPageScroll` 派发以节省性能。若未手动传入 `:scroll-top`，请在宿主页面脚本中添加一行 `onPageScroll(() => {})`，子组件即可自动监听页面滚动。
:::

## 主题风格、形状与尺寸

提供 `default`（中性表面）/ `primary`（品牌实心）/ `dark`（深墨半透明）三种风格，`circle`（正圆）/ `square`（圆角方形）两种形状，以及 `small` / `medium` / `large` 三档尺寸；设置 `:fixed="false"` 可用于普通容器内联展示：

```html
<vp-back-top type="primary" />
<vp-back-top type="dark" shape="square" size="large" />
<vp-back-top :fixed="false" type="primary" size="small" />
```

## 短文案、自定义图标与渐变定制

传入 `text` 在图标下方展示简短文字（短词保持正圆/方形，长词平滑延展为胶囊）；传入 `icon=""` 可展示纯文字按钮；`background` 支持纯色与三参数 `linear-gradient(...)` 渐变：

```html
<vp-back-top text="顶部" />
<vp-back-top shape="square" type="dark" icon="arrowup" text="顶部" />
<vp-back-top
  icon="rocket"
  background="linear-gradient(to right, #2563eb, #0ea5e9)"
  color="#ffffff"
/>
<vp-back-top icon="" text="TOP" type="primary" />
```

## 定位停靠与触发阈值

通过 `right` / `bottom` 调整右下角边距，传入 `left` 可改为左下角停靠；`offset` 控制触发显示的滚动距离（传 `0` 始终显示），`target-top` 可指定回滚目标位置，`duration` 控制动画时长（传 `0` 立即跳转）：

```html
<vp-back-top :left="16" :bottom="80" :offset="200" :duration="250" />
<vp-back-top :offset="0" :target-top="120" />
```

## 自定义内容插槽

默认插槽透传 `{ scrollTop, visible }`，可自由定制胶囊形态或滚动进度展示：

```html
<vp-back-top type="primary">
  <view class="custom-pill">
    <vp-icon name="totop" :size="15" on-bg />
    <text class="custom-pill-text">回到顶部</text>
  </view>
</vp-back-top>
```

::: tip 插槽内文字样式
蒸汽模式下文字样式不继承，自定义插槽内的 `<text>` 需自行设置颜色；`type="primary"` 在浅色模式底色为品牌蓝（建议白字），深色模式底色为亮蓝（建议深底字 `#0f1216`）。
:::

## 配合局部 scroll-view 使用

当滚动发生在局部 `<scroll-view>` 或 `<list-view>` 内时，传入外部 `:scroll-top` 驱动显隐，并将 `:auto-scroll="false"` 关闭默认整页回滚，在 `@click` 中控制目标容器回到顶部：

```html
<view class="box-wrap">
  <scroll-view
    id="my-scroll-box"
    class="scroll-box"
    direction="vertical"
    :scroll-top="boxScrollTop"
    :scroll-with-animation="true"
    @scroll="onBoxScroll"
  >
    <!-- 列表内容 -->
  </scroll-view>
  <view class="box-anchor">
    <vp-back-top
      :fixed="false"
      :scroll-top="boxCurrentTop"
      :offset="120"
      :auto-scroll="false"
      size="small"
      type="primary"
      @click="scrollBoxToTop"
    />
  </view>
</view>
```

```ts
const instance = getCurrentInstance()
const boxScrollTop = ref(0)
const boxCurrentTop = ref(0)

function onBoxScroll(e: UniScrollEvent) {
  boxCurrentTop.value = Math.max(0, Math.round(e.detail.scrollTop))
}

function scrollBoxToTop() {
  // #ifdef MP-WEIXIN
  // 微信小程序增强型 scroll-view（enhanced）推荐直接调用 ScrollViewContext.scrollTo
  const proxy: any = instance?.proxy
  const scope: any = proxy?.$scope ?? proxy
  if (scope != null) {
    uni.createSelectorQuery()
      .in(scope)
      .select('#my-scroll-box')
      .node((res: any) => {
        if (res?.node?.scrollTo) {
          res.node.scrollTo({ top: 0, duration: 300, animated: true })
        }
      })
      .exec()
    return
  }
  // #endif
  boxScrollTop.value = boxCurrentTop.value > 0 ? boxCurrentTop.value : 1
  setTimeout(() => {
    boxScrollTop.value = 0
  }, 32)
}
```

## 实例方法控制

通过 ref 获取 `BackTopInstance` 实例，可编程式触发回顶或读取当前显隐与滚动距离：

```ts
import type { BackTopInstance } from '@/uni_modules/vapor-ui/components/vp-back-top/types'

const backTopRef = ref<BackTopInstance | null>(null)

backTopRef.value?.scrollToTop()
backTopRef.value?.scrollToTop({ top: 0, duration: 200 })
const visible = backTopRef.value?.isVisible()
const top = backTopRef.value?.getScrollTop()
```

## API

### Props

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `scrollTop` | `number \| null` | `null` | 外部传入的当前滚动距离（px）；不传时自动监听页面滚动，传入后由该值驱动显隐 |
| `offset` | `number` | `400` | 滚动超过或等于该距离（px）后显示按钮；设为 `0` 始终显示 |
| `targetTop` | `number` | `0` | 点击回顶时滚动的目标位置（px） |
| `duration` | `number` | `300` | 回到顶部滚动动画时长（ms），范围 `0 ~ 3000`，传 `0` 立即跳转 |
| `autoScroll` | `boolean` | `true` | 点击时是否自动调用 `uni.pageScrollTo` 回到顶部；驱动局部容器时设为 `false` |
| `visible` | `boolean \| null` | `null` | 手动受控显隐；传入布尔值时优先级高于滚动阈值判定，传 `null` 恢复自动判定 |
| `fixed` | `boolean` | `true` | 是否固定悬浮在视口（`position: fixed`）；传 `false` 可内联放置于容器中 |
| `right` | `number \| string` | `16` | 固定模式下距屏幕右侧距离（数字按 px，支持 `px` / `rpx`）；传入有效 `left` 时忽略 |
| `left` | `number \| string` | `''` | 固定模式下距屏幕左侧距离（数字按 px，支持 `px` / `rpx`）；传入有效值时靠左停靠 |
| `bottom` | `number \| string` | `24` | 固定模式下距屏幕底部（或安全区）距离（数字按 px，支持 `px` / `rpx`） |
| `safeAreaInsetBottom` | `boolean` | `true` | 固定模式下是否自动避让底部安全区与 Web 底部栏 |
| `zIndex` | `number` | `920` | 固定悬浮层级 |
| `type` | `'default' \| 'primary' \| 'dark'` | `'default'` | 主题风格：中性表面 / 品牌实心 / 深墨半透明 |
| `size` | `'small' \| 'medium' \| 'large'` | `'medium'` | 尺寸档位（纯图标 `38 / 44 / 52px`，含文案 `44 / 50 / 58px`） |
| `shape` | `'circle' \| 'square'` | `'circle'` | 形状：正圆（长文案自动扩展为胶囊）/ 圆角方形 |
| `icon` | `string` | `'totop'` | 内置 `vp-icon` 图标名，传空串且有 `text` 时仅展示文字 |
| `iconSize` | `number \| string` | `''` | 自定义图标尺寸（数字按 px，支持带单位字符串；留空随 `size` 自动匹配） |
| `text` | `string` | `''` | 图标下方展示的简短文案（如「顶部」「Top」） |
| `background` | `string` | `''` | 自定义背景色或三参数 `linear-gradient(...)` 渐变 |
| `color` | `string` | `''` | 自定义前景（图标与文字）颜色 |
| `shadow` | `boolean` | `true` | 是否展示悬浮阴影 |
| `hover` | `boolean` | `true` | 是否启用点击按压反馈 |
| `disabled` | `boolean` | `false` | 是否禁用点击 |
| `customClass` | `string` | `''` | 按钮本体外部样式类 |
| `customIconClass` | `string` | `''` | 图标外部样式类 |
| `customTextClass` | `string` | `''` | 文案外部样式类 |

### Events

| 事件 | 参数 | 说明 |
| --- | --- | --- |
| `click` | `event: UniPointerEvent` | 点击按钮时触发 |
| `change` | `visible: boolean` | 按钮显隐状态变化时触发 |

### Slots

| 插槽 | 作用域 | 说明 |
| --- | --- | --- |
| `default` | `{ scrollTop, visible }` | 自定义按钮内部内容 |

### 方法（ref）

| 方法 | 说明 |
| --- | --- |
| `scrollToTop(options?)` | 编程式触发回到顶部，支持传入 `{ top?, duration? }` 覆盖默认目标与时长 |
| `isVisible()` | 返回按钮当前是否可见 |
| `getScrollTop()` | 返回当前记录的滚动距离（px） |

### 主题变量

| 变量 | 说明 |
| --- | --- |
| `--vp-back-top-default-bg` / `-border` / `-color` / `-hover-bg` | `type="default"` 中性表面底色、描边、前景色与按压底色 |
| `--vp-back-top-primary-bg` / `-color` / `-hover-bg` | `type="primary"` 品牌实心底色、前景色与按压底色 |
| `--vp-back-top-dark-bg` / `-color` / `-border-dark` | `type="dark"` 深墨半透明底色、前景色与深色描边 |
| `--vp-back-top-shadow` | 悬浮阴影 |

以上变量均提供 `-dark` 后缀的深色模式版本。
