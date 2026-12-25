---
pageClass: has-phone-preview
---

# SwipeAction 滑动单元格

可左右滑动露出操作按钮的列表项容器，支持数据驱动（`leftActions` / `rightActions`）与自定义插槽（`#left` / `#right`）双模式；内置横纵方向锁定防页面滚动冲突、橡皮筋阻尼、轻扫速度吸附、异步 `beforeClose` 拦截及配合 `<vp-swipe-action-group>` 的手风琴互斥。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="swipe-action" title="SwipeAction 滑动单元格" />

## 基础用法

```html
<vp-swipe-action
  name="row-1"
  :left-actions="[{ text: '已读', type: 'success', icon: 'check' }]"
  :right-actions="[
    { text: '置顶', type: 'primary', icon: 'pushpin' },
    { text: '删除', type: 'danger', icon: 'delete' }
  ]"
  @action-click="onActionClick"
>
  <vp-cell title="左滑或右滑" label="支持双侧操作与点击自动收起" :border="false" is-link />
</vp-swipe-action>
```

## 手风琴互斥组

将多个 `<vp-swipe-action>` 放入 `<vp-swipe-action-group>` 内，默认开启 `accordion`，滑动打开任意一项时自动收起其他项：

```html
<vp-swipe-action-group ref="groupRef">
  <vp-swipe-action v-for="item in list" :key="item.id" :name="item.id" :right-actions="actions">
    <vp-cell :title="item.title" :border="false" />
  </vp-swipe-action>
</vp-swipe-action-group>
```

## 异步关闭拦截

传入 `beforeClose` 可在点击操作按钮或点击内容收起前进行确认或异步请求；返回 `false` 或 `Promise<false>` 阻止关闭：

```html
<vp-swipe-action :right-actions="actions" :before-close="onBeforeClose">
  <vp-cell title="删除前确认" :border="false" />
</vp-swipe-action>
```

## 自定义插槽

传入 `#left` 或 `#right` 插槽时，将替代对应侧的按钮数组并自动测量插槽真实宽度：

```html
<vp-swipe-action>
  <vp-cell title="自定义右侧插槽" :border="false" />
  <template #right>
    <view class="custom-actions">...</view>
  </template>
</vp-swipe-action>
```

## API

### vp-swipe-action Props

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `name` | `string \| number` | `''` | 当前行标识，随事件与 `beforeClose` 回调传出 |
| `leftActions` | `SwipeActionOption[]` | `[]` | 左侧操作按钮列表 |
| `rightActions` | `SwipeActionOption[]` | `[]` | 右侧操作按钮列表 |
| `disabled` | `boolean` | `false` | 是否禁用滑动 |
| `threshold` | `number` | `0.35` | 吸附展开的位移阈值比例（`0.1 ~ 0.9`） |
| `autoClose` | `boolean` | `true` | 点击操作按钮后是否自动收起 |
| `closeOnClickContent` | `boolean` | `true` | 展开态点击主体内容时是否自动收起并拦截 `click` |
| `beforeClose` | `(payload) => boolean \| void \| Promise<boolean \| void>` | `null` | 关闭前拦截钩子，返回 `false` 阻止收起 |
| `customClass` | `string` | `''` | 根节点样式类 |
| `customContentClass` | `string` | `''` | 主体内容区样式类 |

### SwipeActionOption

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `key` | `string \| number` | 可选唯一标识 |
| `text` | `string` | 按钮文案 |
| `type` | `'primary' \| 'success' \| 'warning' \| 'danger' \| 'info'` | 语义配色，默认 `'info'` |
| `color` | `string` | 自定义文字与图标色 |
| `bgColor` | `string` | 自定义背景色（支持三参数渐变） |
| `icon` | `string` | 图标名（取自 `vp-icon`） |
| `iconSize` | `number \| string` | 图标尺寸，默认 `18` |
| `width` | `number \| string` | 单个按钮宽度，默认 `72px` |
| `disabled` | `boolean` | 是否禁用 |
| `loading` | `boolean` | 是否加载中 |
| `customClass` | `string` | 按钮附加样式类 |

### Events

| 事件 | 参数 | 说明 |
| --- | --- | --- |
| `open` | `{ position: 'left' \| 'right', name }` | 展开操作区时触发 |
| `close` | `{ position: 'left' \| 'right' \| 'cell' \| 'outside', name }` | 收起操作区时触发 |
| `action-click` | `{ position, index, action, name }` | 点击数据驱动操作按钮时触发 |
| `click` | `UniPointerEvent` | 关闭态点击主体内容区时触发 |

### Methods

| 方法 | 说明 |
| --- | --- |
| `open(position)` | 程序化展开 `'left'` 或 `'right'` 操作区 |
| `close()` | 程序化收起操作区 |
| `getStatus()` | 返回当前状态 `'close' \| 'left' \| 'right'` |
| `measure()` | 重新测量左右操作区宽度 |

### vp-swipe-action-group Props & Methods

| 属性 / 方法 | 类型 / 说明 | 默认值 |
| --- | --- | --- |
| `accordion` | `boolean`，同时仅允许展开一项 | `true` |
| `disabled` | `boolean`，统一禁用组内所有单元格 | `false` |
| `customClass` | `string`，组根节点样式类 | `''` |
| `closeAll()` | 实例方法，一键收起组内全部已展开项 | — |

## 样式定制

| CSS 变量 | 说明 |
| --- | --- |
| `--vp-swipe-action-bg` / `--vp-swipe-action-bg-dark` | 主体内容层背景色 |
| `--vp-swipe-action-{type}-bg` / `-bg-dark` | 各语义类型按钮底色（`primary` / `success` / `warning` / `danger` / `info`） |
| `--vp-swipe-action-{type}-color` / `-color-dark` | 各语义类型按钮文字色 |
