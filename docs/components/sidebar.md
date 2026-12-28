---
pageClass: has-phone-preview
---

# Sidebar 侧边导航

竖向分类导航栏，由 `vp-sidebar` 与 `vp-sidebar-item` 组合构成，适用于外卖点餐、电商全部分类与双栏设置页；支持声明式子组件与 `items` 数据驱动双模式、左侧激活指示条、无伪元素相邻反弧圆角过渡、定高滚动自动居中、图标与徽标提醒及异步 `beforeChange` 切换拦截。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="sidebar" title="Sidebar 侧边导航" />

## 基础用法

```html
<vp-sidebar v-model="active" :width="92" :height="320" @change="onChange">
  <vp-sidebar-item name="hot" title="热销推荐" icon="fire" :badge="6" />
  <vp-sidebar-item name="coffee" title="现磨咖啡" dot />
  <vp-sidebar-item name="tea" title="鲜果茶饮" />
  <vp-sidebar-item name="soldout" title="季节限定" disabled />
</vp-sidebar>
```

## 数据驱动与异步拦截

```html
<vp-sidebar
  v-model="activeMenu"
  :items="menuItems"
  active-color="#107a45"
  :rounded-corner="false"
  :before-change="onBeforeChange"
/>
```

## API

### Sidebar Props

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | `number \| string` | `0` | 当前选中项的 `name`（未传 `name` 时按索引匹配） |
| `items` | `SidebarItemOption[]` | `[]` | 数据驱动菜单项数组，传入非空数组时自动渲染 |
| `width` | `number \| string` | `88` | 侧边栏宽度（数字按 `px`） |
| `height` | `number \| string` | `''` | 侧边栏高度；传入后自动启用纵向滚动并居中激活项 |
| `activeColor` | `string` | `''` | 自定义选中项文字与指示条颜色 |
| `showLine` | `boolean` | `true` | 是否显示左侧激活指示条 |
| `lineWidth` | `number \| string` | `3` | 指示条宽度 |
| `lineHeight` | `number \| string` | `16` | 指示条高度 |
| `roundedCorner` | `boolean` | `true` | 是否开启相邻项外圆角反弧过渡效果 |
| `scrollWithAnimation` | `boolean` | `true` | 定高滚动自动居中时是否启用平滑动画 |
| `beforeChange` | `(value, payload) => boolean \| Promise<boolean>` | `null` | 切换前同步/异步拦截钩子 |
| `customClass` | `string` | `''` | 根节点外部样式类 |

### Sidebar Events

| 事件 | 参数 | 说明 |
| --- | --- | --- |
| `update:modelValue` | `value: number \| string` | 选中值变化时触发 |
| `change` | `(value, payload)` | 切换生效后触发，`payload` 含 `{ value, index, title, item }` |

### Sidebar 实例方法

| 方法 | 说明 |
| --- | --- |
| `scrollTo(valueOrIndex)` | 定高模式下将指定项平滑滚动到视口居中位置 |
| `getActiveValue()` | 获取当前激活项的有效标识值 |

### SidebarItem Props

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `title` | `string` | `''` | 导航项标题 |
| `name` | `number \| string \| null` | `null` | 唯一标识，未传回退为顺序索引 |
| `icon` | `string` | `''` | 可选前置图标名（来自 `vp-icon`） |
| `badge` | `string \| number` | `''` | 右上角徽标（`0` 与空值默认隐藏） |
| `badgeMax` | `number` | `99` | 数字徽标截断上限，传 `0` 不限 |
| `dot` | `boolean` | `false` | 右上角小红点（与 `badge` 共存时优先 `badge`） |
| `disabled` | `boolean` | `false` | 是否禁用 |
| `customClass` | `string` | `''` | 根节点外部样式类 |

### Slots

| 组件 / 插槽 | 作用域参数 | 说明 |
| --- | --- | --- |
| `vp-sidebar` `#default` | — | 放置一组 `vp-sidebar-item` |
| `vp-sidebar` `#item` | `{ item, index, active, disabled }` | `items` 模式下自定义单项内容 |
| `vp-sidebar-item` `#default` | `{ active, disabled }` | 自定义整个项内容 |
| `vp-sidebar-item` `#title` | `{ active, disabled }` | 自定义标题区域 |

## 样式定制

| CSS 变量 | 说明 |
| --- | --- |
| `--vp-sidebar-bg` / `--vp-sidebar-bg-dark` | 未激活项轨道底色 |
| `--vp-sidebar-active-bg` / `--vp-sidebar-active-bg-dark` | 激活项背景色 |
| `--vp-sidebar-hover-bg` / `--vp-sidebar-hover-bg-dark` | 按压反馈背景色 |
| `--vp-sidebar-text-color` / `--vp-sidebar-text-color-dark` | 默认文字颜色 |
| `--vp-sidebar-active-text-color` / `--vp-sidebar-active-text-color-dark` | 激活文字颜色 |
| `--vp-sidebar-indicator-color` / `--vp-sidebar-indicator-color-dark` | 左侧激活指示条颜色 |
| `--vp-sidebar-badge-bg` / `--vp-sidebar-badge-bg-dark` | 右上角徽标与红点底色 |
