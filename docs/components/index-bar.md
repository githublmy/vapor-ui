---
pageClass: has-phone-preview
---

# IndexBar 索引栏

用于通讯录、城市选择、汽车/手机品牌列表与国际区号等按字母或类别快速检索的长列表容器。由 `vp-index-bar`（索引栏容器）与 `vp-index-anchor`（分组锚点）配合使用；支持**内置定高 `<scroll-view>` 局部滚动**与**页面级滚动**双模式、吸顶分组标题栏平滑顶推、右侧索引条点击及按住上下连续滑动定位、居中/侧边跟随双形态大字母提示气泡、自定义高亮主色与轻震动反馈。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="index-bar" title="IndexBar 索引栏" />

## 基础用法（内置滚动容器）

传入 `height`（数字按 px，或 `px`/`rpx`/`%`）即可启用内置 `<scroll-view>` 局部滚动与容器顶部平滑顶推吸顶；不传 `index-list` 时右侧索引条会自动跟随当前渲染的 `<vp-index-anchor>` 列表（天然适配搜索过滤动态收窄）：

```html
<vp-index-bar :height="420" scroll-animation @change="onChange" @select="onSelect">
  <view v-for="group in cityGroups" :key="group.index">
    <vp-index-anchor :index="group.index" :title="group.title" />
    <vp-cell
      v-for="city in group.items"
      :key="city"
      :title="city"
      clickable
      @click="onPick(city)"
    />
  </view>
</vp-index-bar>
```

## 侧边跟随气泡与自定义高亮色

设置 `tip-position="side"` 切换为跟随手指纵向移动的侧边水滴浮标，配合 `highlight-color` 定制主题色，也可通过 `ref` 调用 `scrollTo(index)` 主动跳转：

```html
<vp-index-bar
  ref="barRef"
  :height="360"
  tip-position="side"
  highlight-color="#107a45"
  vibrate
>
  <view v-for="group in contacts" :key="group.index">
    <vp-index-anchor :index="group.index" />
    ...
  </view>
</vp-index-bar>
```

```ts
import type { IndexBarInstance } from '@/uni_modules/vapor-ui/components/vp-index-bar/types'

const barRef = ref<IndexBarInstance | null>(null)
barRef.value?.scrollTo('L')
```

## 页面级滚动与弹窗内嵌

- **页面级滚动**：省略 `height` 即可随页面自然滚动，顶部吸顶头自动采用固定定位并在 Web 端避让默认导航栏（可通过 `sticky-offset-top` 叠加自定义偏移），滚出索引栏底边时平滑推出释放。
- **嵌套在 `vp-popup` 底部弹层中**：在弹层的 `@opened` 事件中调用 `barRef.value?.refresh()` 校准一次几何位置即可。

```html
<vp-popup v-model="visible" position="bottom" title="选择城市" round closeable @opened="barRef?.refresh()">
  <vp-index-bar ref="barRef" :height="420">
    <template #sticky="{ title }">
      <text class="custom-sticky">{{ title }}</text>
    </template>
    <template #tip="{ index }">
      <text class="custom-tip">{{ index }}</text>
    </template>
    ...
  </vp-index-bar>
</vp-popup>
```

## API

### vp-index-bar Props

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `indexList` | `(string \| number)[] \| null` | `null` | 自定义右侧索引字符列表；不传（`null`）时自动按已渲染的 `vp-index-anchor` 顺序生成 |
| `height` | `number \| string` | `''` | 容器高度（数字按 px，支持 `px` / `rpx` / `%`）；传入后启用内置 `scroll-view` 局部滚动，留空则随页面滚动 |
| `sticky` | `boolean` | `true` | 是否开启分组标题栏自动吸顶（支持下一分组平滑顶推） |
| `stickyOffsetTop` | `number \| string` | `0` | 页面滚动模式下吸顶距离视口顶部的偏移量（px / rpx） |
| `includeNavBar` | `boolean` | `true` | 页面滚动模式下 Web 端是否自动叠加原生导航栏高度（`windowTop`） |
| `scrollTop` | `number \| null` | `null` | 外部受控滚动位置（px），嵌套在外部 `scroll-view` 中时传入 |
| `highlightColor` | `string` | `''` | 自定义激活态高亮主色（右侧当前字母底色、侧边气泡底色与吸顶锚点文字色） |
| `showTip` | `boolean` | `true` | 点击或滑动索引栏时是否展示大字母提示气泡 |
| `tipPosition` | `'center' \| 'side'` | `'center'` | 提示气泡位置：`center`（居中浮层）/ `side`（跟随手指位于索引栏左侧的水滴浮标） |
| `scrollAnimation` | `boolean` | `false` | 点击索引跳转时是否启用平滑滚动动画（连续拖动过程中自动关闭以保持跟手） |
| `vibrate` | `boolean` | `false` | 滑动切换字母时是否触发轻震动反馈（App / 微信小程序生效） |
| `zIndex` | `number` | `850` | 吸顶标题栏与右侧索引栏层级 |
| `showScrollbar` | `boolean` | `false` | 内置 `scroll-view` 模式下是否显示滚动条 |
| `customClass` | `string` | `''` | 根节点外部样式类 |
| `customSidebarClass` | `string` | `''` | 右侧索引栏外部样式类 |

### vp-index-bar Events

| 事件 | 参数 | 说明 |
| --- | --- | --- |
| `select` | `index: string \| number` | 点击或滑动选中右侧索引字符时触发 |
| `change` | `index: string \| number` | 当前激活的锚点索引变化时触发 |
| `scroll` | `{ scrollTop, activeIndex }` | 滚动过程中触发 |
| `scroll-to` | `{ index, top }` | 外部受控 `scrollTop` 模式下请求跳转时触发，便于业务驱动外层滚动容器 |

### vp-index-bar Slots

| 插槽 | 作用域 | 说明 |
| --- | --- | --- |
| `default` | — | 放置 `vp-index-anchor` 与各分组列表内容 |
| `sticky` | `{ index, title }` | 自定义顶部吸顶分组标题栏内容 |
| `tip` | `{ index, title }` | 自定义大字母提示气泡内容 |

### vp-index-bar 方法（ref）

| 方法 | 说明 |
| --- | --- |
| `scrollTo(index)` | 滚动跳转至指定索引锚点 |
| `refresh()` | 重新测量容器与全部锚点位置（异步数据变更或弹窗打开后调用） |
| `getActiveIndex()` | 获取当前激活的索引值 |

### vp-index-anchor Props & Slots

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `index` | `string \| number` | —（必填） | 锚点索引字符，与 `indexList` 对应 |
| `title` | `string` | `''` | 分组标题文案；留空时默认展示 `String(index)` |
| `customClass` | `string` | `''` | 根节点外部样式类 |

| 插槽 | 作用域 | 说明 |
| --- | --- | --- |
| `default` | `{ index, title, active }` | 自定义分组标题栏内容 |

### 主题变量

| 变量 | 说明 |
| --- | --- |
| `--vp-index-bar-anchor-bg` / `--vp-index-bar-anchor-bg-dark` | 分组锚点标题栏背景色 |
| `--vp-index-bar-anchor-color` / `-dark` | 分组锚点常态文字色 |
| `--vp-index-bar-anchor-active-color` / `-dark` | 分组锚点激活与吸顶文字色 |
| `--vp-index-bar-sticky-bg` / `-border`（含 `-dark`） | 吸顶分组栏底色与底边框色 |
| `--vp-index-bar-sidebar-bg` / `-color`（含 `-dark`） | 右侧索引栏胶囊底色与常态字母色 |
| `--vp-index-bar-active-bg` / `-color`（含 `-dark`） | 右侧激活字母圆点底色与反色文字 |
| `--vp-index-bar-tip-bg` / `-color`（含 `-dark`） | 居中大字母气泡底色与文字色 |
| `--vp-index-bar-side-tip-bg` / `-color`（含 `-dark`） | 侧边跟随水滴气泡底色与文字色 |
