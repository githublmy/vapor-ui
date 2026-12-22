---
pageClass: has-phone-preview
---

# Fab 悬浮按钮

悬浮操作按钮（Floating Action Button），常用于页面高频主操作入口、快捷工具菜单与悬浮客服入口。支持固定四角悬浮与内联双形态、语义配色与变体、扩展胶囊文案、角标红点、自由拖拽与智能磁吸贴边，以及按屏幕象限自动展开的 Speed Dial 操作菜单。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="fab" title="Fab 悬浮按钮" />

## 基础用法

默认以 `position: fixed` 悬浮在视口右下角，默认展示内置加号图标（`plus`）并自动避让全面屏安全区：

```html
<vp-fab @click="onCreate" />
```

若需要放入普通文档流或卡片容器中使用，可将 `fixed` 设为 `false`：

```html
<vp-fab :fixed="false" @click="onCreate" />
```

## 语义配色与变体

支持 `primary` / `success` / `warning` / `danger` / `info` / `default`（中性卡片风）六种配色，以及 `solid`（实心）/ `soft`（柔和浅底）/ `plain`（描边表面）三种外观变体：

```html
<vp-fab :fixed="false" type="primary" />
<vp-fab :fixed="false" type="success" variant="soft" icon="scan" />
<vp-fab :fixed="false" type="danger" variant="plain" icon="bell" />
<vp-fab :fixed="false" type="default" icon="totop" />
```

## 尺寸、形状与渐变定制

提供 `small`（44px）/ `medium`（52px）/ `large`（60px）三档尺寸，以及 `circle`（正圆）/ `square`（圆角方形）两种形状；`background` 支持纯色与三参数 `linear-gradient(...)` 渐变：

```html
<vp-fab :fixed="false" size="small" />
<vp-fab :fixed="false" size="large" shape="square" icon="appstore" />
<vp-fab
  :fixed="false"
  icon="rocket"
  background="linear-gradient(to right, #2563eb, #0ea5e9)"
  color="#ffffff"
/>
```

## 扩展胶囊、角标与状态

传入 `text` 后按钮自动横向展开为 Extended FAB 胶囊形态；同时支持 `badge` / `dot` 角标提醒、`loading` 加载态与 `disabled` 禁用态。仅需纯文字胶囊时将 `show-plus` 设为 `false`：

```html
<vp-fab text="新建任务" @click="onCreate" />
<vp-fab type="default" icon="customerservice" text="客服" :badge="12" />
<vp-fab icon="message" :badge="128" />
<vp-fab type="warning" icon="bell" dot />
<vp-fab loading text="提交中" />
<vp-fab :show-plus="false" text="回到顶部" />
```

## 自由拖拽与磁吸贴边

在固定模式（`fixed`）下开启 `draggable` 即可自由拖动（同时支持移动端触摸与桌面端鼠标拖拽）；松手后按 `magnetic` 自动平滑吸边，并严格钳制在 `gap` 与安全区边界内，可通过 `top-inset` / `bottom-inset` 额外避让自定义导航栏或底部栏：

```html
<vp-fab
  draggable
  magnetic="x"
  drag-axis="all"
  :gap="16"
  :top-inset="44"
  :bottom-inset="50"
  @drag-end="onDragEnd"
/>
```

## 操作菜单（Speed Dial）

传入 `actions` 数组后，点击主按钮将展开子操作菜单并附带主图标 45° 旋转动效（默认无遮罩、不压暗页面；如需背景遮罩可显式开启 `overlay`）。`direction` 默认为 `auto`，会根据按钮当前所处屏幕象限（包括拖拽吸边后的实时位置）自动向上或向下展开，且子项文字标签自动置于屏幕内侧避免裁切：

```html
<vp-fab
  v-model:open="menuOpen"
  draggable
  :actions="actions"
  @select="onSelect"
/>
```

```ts
import type { FabAction } from '@/uni_modules/vapor-ui/components/vp-fab/types'

const menuOpen = ref(false)
const actions: FabAction[] = [
  { key: 'edit', icon: 'edit', text: '新建文档', color: '#2979ff' },
  { key: 'scan', icon: 'scan', text: '扫一扫', color: '#0f9950' },
  { key: 'share', icon: 'share', text: '分享页面', color: '#cf8200', dot: true },
  { key: 'service', icon: 'customerservice', text: '在线客服', color: '#d93633', badge: 2 }
]

function onSelect(action: FabAction, index: number) {
  console.log('选中操作:', action.key, index)
}
```

## 实例方法控制

通过 ref 获取 `FabInstance` 实例，可编程控制菜单显隐、读取实时坐标、移动或复位按钮位置：

```ts
import type { FabInstance } from '@/uni_modules/vapor-ui/components/vp-fab/types'

const fabRef = ref<FabInstance | null>(null)

fabRef.value?.open()
fabRef.value?.close()
fabRef.value?.toggle()
const pos = fabRef.value?.getPosition()
fabRef.value?.setPosition(16, 300, true)
fabRef.value?.resetPosition(true)
```

## 属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `open` (`v-model:open`) | `boolean` | `undefined` | 菜单展开状态（不传时组件内部自动切换，传入后受控） |
| `fixed` | `boolean` | `true` | 是否固定悬浮在视口（`position: fixed`）；传 `false` 为内联按钮 |
| `position` | `'right-bottom' \| 'left-bottom' \| 'right-top' \| 'left-top'` | `'right-bottom'` | 固定模式初始停靠角 |
| `offsetX` | `number \| string` | `16` | 水平距边缘偏移（数字按 px，支持 `px` / `rpx`） |
| `offsetY` | `number \| string` | `24` | 垂直距边缘或安全区偏移（数字按 px，支持 `px` / `rpx`） |
| `zIndex` | `number` | `920` | 固定模式层级 |
| `type` | `'primary' \| 'success' \| 'warning' \| 'danger' \| 'info' \| 'default'` | `'primary'` | 语义配色 |
| `variant` | `'solid' \| 'soft' \| 'plain'` | `'solid'` | 外观变体 |
| `size` | `'small' \| 'medium' \| 'large'` | `'medium'` | 尺寸档位（44px / 52px / 60px） |
| `shape` | `'circle' \| 'square'` | `'circle'` | 形状：正圆（含文案时为胶囊）/ 圆角方形 |
| `icon` | `string` | `''` | 主按钮内置 `vp-icon` 图标名 |
| `activeIcon` | `string` | `''` | 菜单展开时替换的主按钮图标名 |
| `image` | `string` | `''` | 主按钮自定义图片地址（优先级高于 `icon`） |
| `iconSize` | `number \| string` | `''` | 主图标或图片尺寸，留空随 `size` 自动匹配 |
| `text` | `string` | `''` | 扩展胶囊文案 |
| `showPlus` | `boolean` | `true` | 未传 `icon` 与 `image` 时是否渲染默认加号图标（`plus`） |
| `background` | `string` | `''` | 自定义背景色或三参数 `linear-gradient(...)` 渐变 |
| `color` | `string` | `''` | 自定义前景（图标 / 加号 / 文字 / 加载器）颜色 |
| `badge` | `string \| number` | `''` | 右上角徽标内容 |
| `badgeMax` | `number` | `99` | 徽标数字上限，传 `0` 不截断 |
| `dot` | `boolean` | `false` | 右上角小红点（有效 `badge` 优先） |
| `shadow` | `boolean` | `true` | 是否显示悬浮阴影 |
| `hover` | `boolean` | `true` | 是否开启按压微缩反馈 |
| `disabled` | `boolean` | `false` | 是否禁用 |
| `loading` | `boolean` | `false` | 是否展示加载态 |
| `draggable` | `boolean` | `false` | 是否开启自由拖拽（仅 `fixed` 为 `true` 时生效） |
| `dragAxis` | `'all' \| 'x' \| 'y'` | `'all'` | 允许拖拽的轴向 |
| `magnetic` | `'x' \| 'y' \| 'none'` | `'x'` | 松手自动磁吸方向：`x` 左右吸边 / `y` 上下吸边 / `none` 自由停留 |
| `gap` | `number \| string` | `16` | 拖拽可移动区域距视口四边最小间距 |
| `safeAreaInsetTop` | `boolean` | `true` | 是否自动避让顶部安全区 |
| `safeAreaInsetBottom` | `boolean` | `true` | 是否自动避让底部安全区 |
| `topInset` | `number \| string` | `0` | 额外顶部避让高度（如固定导航栏高度） |
| `bottomInset` | `number \| string` | `0` | 额外底部避让高度（如固定底部栏高度） |
| `actions` | `FabAction[]` | `[]` | 操作菜单子项列表 |
| `direction` | `'auto' \| 'top' \| 'bottom' \| 'left' \| 'right'` | `'auto'` | 菜单展开方向 |
| `rotateOnOpen` | `boolean` | `true` | 展开时主图标是否旋转 45° |
| `overlay` | `boolean` | `false` | 菜单展开时是否展示背景遮罩（默认不显示） |
| `overlayClosable` | `boolean` | `true` | 点击遮罩是否收起菜单 |
| `closeOnSelect` | `boolean` | `true` | 点击菜单子项后是否自动收起 |
| `customClass` | `string` | `''` | 主按钮自定义样式类 |
| `customIconClass` | `string` | `''` | 图标或内置加号自定义样式类 |
| `customTextClass` | `string` | `''` | 扩展胶囊文案自定义样式类 |

### FabAction 结构

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `key` | `string \| number` | 可选唯一标识 |
| `text` | `string` | 子项展示文案 |
| `icon` | `string` | 内置 `vp-icon` 图标名 |
| `image` | `string` | 自定义图片地址（优先于 `icon`） |
| `color` | `string` | 自定义图标/文字颜色 |
| `background` | `string` | 自定义子按钮背景色或渐变 |
| `badge` | `string \| number` | 子项角标内容 |
| `dot` | `boolean` | 子项小红点 |
| `disabled` | `boolean` | 是否禁用该子项 |

## 事件

| 事件 | 参数 | 说明 |
| --- | --- | --- |
| `update:open` | `open: boolean` | 菜单展开状态变化时触发，配合 `v-model:open` 使用 |
| `click` | `event: UniPointerEvent` | 点击主按钮时触发 |
| `open` | — | 操作菜单展开时触发 |
| `close` | — | 操作菜单收起时触发 |
| `select` | `action: FabAction, index: number` | 点击操作菜单子项时触发 |
| `drag-start` | `position: FabPositionState` | 开始拖拽时触发 |
| `drag-move` | `position: FabPositionState` | 拖拽移动中触发 |
| `drag-end` | `position: FabPositionState` | 拖拽松手并完成磁吸落点计算后触发 |

`FabPositionState`：`{ x: number, y: number, side: 'left' | 'right' | 'top' | 'bottom' }`。

## 方法

| 方法 | 说明 |
| --- | --- |
| `open()` | 展开操作菜单 |
| `close()` | 收起操作菜单 |
| `toggle()` | 切换操作菜单展开与收起 |
| `getPosition()` | 返回当前坐标与停靠侧快照 `FabPositionState` |
| `setPosition(x, y, animate?)` | 编程式设置悬浮坐标（自动钳制在安全边界内） |
| `resetPosition(animate?)` | 重置回初始停靠角位置 |

## 插槽

| 插槽 | 作用域 props | 说明 |
| --- | --- | --- |
| `default` | `open` / `disabled` / `loading` / `dragging` / `type` / `variant` / `size` | 自定义主按钮内部内容 |
| `action` | `action` / `index` / `open` | 自定义操作菜单单个子项内容 |

## 主题变量

`<type>` 取 `primary` / `success` / `warning` / `danger` / `info`，深色模式变量追加 `-dark` 后缀：

| 变量 | 说明 |
| --- | --- |
| `--vp-fab-<type>-bg` / `-bg-active` / `-on-bg` | 实心变体底色、按下态底色与前景色 |
| `--vp-fab-<type>-soft-bg` / `-soft-fg` | 柔和浅底变体底色与前景色 |
| `--vp-fab-plain-bg` / `--vp-fab-<type>-border` / `-fg` | 描边变体底色、边框与前景色 |
| `--vp-fab-default-bg` / `-bg-active` / `-border` / `-fg` | `type="default"` 中性卡片风底色、按下态、边框与前景色 |
| `--vp-fab-shadow` / `--vp-fab-drag-shadow` | 常规阴影与拖拽浮起阴影 |
| `--vp-fab-overlay-bg` | 操作菜单展开背景遮罩色 |
| `--vp-fab-badge-bg` / `-badge-text` / `-badge-border` | 徽标/红点底色、文字与外描边色 |
| `--vp-fab-action-bg` / `-border` / `-fg` / `-shadow` | 操作菜单子按钮底色、描边、缺省字色与阴影 |
| `--vp-fab-action-label-bg` / `-label-color` | 操作菜单子项标签底色与文字色 |
