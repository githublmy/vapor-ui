---
pageClass: has-phone-preview
---

# Tabbar 底部标签栏

面向 App、微信小程序与 Web 的跨端自定义底部标签栏组件：支持经典通栏贴底与悬浮胶囊岛（`shape="floating"`）两种形态、底部安全区自动占位、`fixed` 固定定位与零抖动文档流占位、选中/未选中双态图标与自定义图片、数字上限截断角标与小红点、中间凸起大按钮（`midButton`）、毛玻璃模糊（`blur`）、柔和胶囊/圆点激活指示器、同步/异步切换拦截钩子及内置路由跳转。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="tabbar" title="Tabbar 底部标签栏" />

## 基础用法

通过 `items` 传入标签列表，配合 `v-model` 双向绑定当前选中项的值（优先匹配 `item.value`，未传时按索引匹配）；配置 `icon` 与 `activeIcon` 可在选中时自动切换空心 / 实心双态图标：

```html
<vp-tabbar
	v-model="active"
	fixed
	placeholder
	:items="items"
	@change="onChange"
/>
```

```ts
import { ref } from 'vue'
import type { TabbarItem } from '@/uni_modules/vapor-ui/components/vp-tabbar/types'

const active = ref<string>('home')

const items : TabbarItem[] = [
	{ value: 'home', text: '首页', icon: 'home', activeIcon: 'home-fill' },
	{ value: 'category', text: '分类', icon: 'appstore', activeIcon: 'appstore-fill' },
	{ value: 'message', text: '消息', icon: 'message', activeIcon: 'message-fill', badge: 12 },
	{ value: 'mine', text: '我的', icon: 'user', activeIcon: 'user' }
]
```

## 徽标与小红点

- 每项可配置 `badge`（数字或短文字）或 `dot`（小红点）；同时传入时优先显示 `badge`。
- 数字超过 `badge-max`（默认 `99`）时自动截断为 `99+`，数值 `<= 0` 默认隐藏（可通过 `show-zero-badge` 显示 `0`）。

```ts
const items : TabbarItem[] = [
	{ value: 'home', text: '首页', icon: 'home', activeIcon: 'home-fill' },
	{ value: 'hot', text: '活动', icon: 'fire', activeIcon: 'fire-fill', badge: '新' },
	{ value: 'chat', text: '消息', icon: 'message', activeIcon: 'message-fill', badge: 128 },
	{ value: 'bell', text: '通知', icon: 'bell', activeIcon: 'bell-fill', dot: true }
]
```

## 中间凸起发布按钮

在目标项上开启 `midButton: true`，即可渲染突破栏顶悬浮的圆形大按钮（适合「发布」「扫码」「点单」等高频主入口）。点击凸起按钮时会派发 `mid-click` 与 `click-item` 事件，不干扰其余标签项的选中态：

```html
<vp-tabbar v-model="active" fixed placeholder :items="items" @mid-click="onPublish" />
```

```ts
const items : TabbarItem[] = [
	{ value: 'home', text: '首页', icon: 'home', activeIcon: 'home-fill' },
	{ value: 'discover', text: '发现', icon: 'compass', activeIcon: 'compass-fill' },
	{
		value: 'publish',
		text: '发布',
		icon: 'plus',
		midButton: true,
		midButtonBg: 'linear-gradient(to right, #2563eb, #0ea5e9)'
	},
	{ value: 'fav', text: '收藏', icon: 'star', activeIcon: 'star-fill', badge: 6 },
	{ value: 'mine', text: '我的', icon: 'user', activeIcon: 'user' }
]
```

## 悬浮胶囊岛、指示器与毛玻璃

- 设置 `shape="floating"` 切换为圆角悬浮胶囊岛形态，四周留白并自带柔和阴影，底部安全区自动落在胶囊下方。
- 设置 `indicator="pill"` 为选中图标增加柔和胶囊背板，`indicator="dot"` 在选中项下方展示极简圆点。
- 开启 `blur` 启用半透明毛玻璃背景（背景层与内容层独立分离，图标和文字始终保持锐利清晰）。

```html
<vp-tabbar
	v-model="active"
	fixed
	placeholder
	shape="floating"
	indicator="pill"
	blur
	:items="items"
/>
```

## 禁用项与异步切换拦截

单一项设置 `disabled: true` 即可禁用点击；传入 `before-change` 钩子可在切换前执行同步或异步校验（返回 `false` 取消切换，适合未登录拦截、表单未保存确认等场景）：

```html
<vp-tabbar v-model="active" :items="items" :before-change="beforeChange" />
```

```ts
async function beforeChange(value : number | string) : Promise<boolean> {
	if (value === 'mine' && !isLoggedIn.value) {
		uni.showToast({ title: '请先登录', icon: 'none' })
		return false
	}
	return true
}
```

## 内置路由与重复点击回顶

- 开启 `route` 并为各项配置 `url`（及可选 `openType`，默认 `switchTab`）后，点击将自动执行页面跳转。
- `click-item` 会在每次点击非禁用项时触发（包含重复点击当前已选中项），便于实现「再次点击首页回到顶部或刷新列表」。

## 自定义插槽

提供 `#item`、`#icon`、`#text`、`#badge` 四个作用域插槽，满足个性化图标动效、图片样式或完全自定义单项结构的需求：

```html
<vp-tabbar v-model="active" :items="items" background="linear-gradient(to right, #0f172a, #1e293b)" active-color="#38bdf8" inactive-color="#94a3b8" :border="false">
	<template #icon="{ item, active, color, size }">
		<vp-icon :name="active && item.activeIcon ? item.activeIcon : item.icon" :size="size" :color="color" />
	</template>
</vp-tabbar>
```

## API

### Props

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `v-model` / `modelValue` | 当前选中项的绑定值（优先匹配 `item.value`，否则按索引） | `number \| string` | `0` |
| `items` | 标签项列表 | `TabbarItem[]` | `[]` |
| `shape` | 外观形态：`default` 通栏贴底 / `floating` 悬浮胶囊岛 | `'default' \| 'floating'` | `'default'` |
| `indicator` | 激活指示器：`none` 无 / `pill` 图标胶囊背板 / `dot` 底部小圆点 | `'none' \| 'pill' \| 'dot'` | `'none'` |
| `fixed` | 是否固定定位在页面底部 | `boolean` | `false` |
| `placeholder` | 开启 `fixed` 时是否在文档流中保留等高占位 | `boolean` | `false` |
| `zIndex` | 固定定位时的层叠顺序 | `number` | `900` |
| `height` | 主体栏高度（不含底部安全区），数字按 `px` 处理，默认对齐原生 `50px` | `number \| string` | `50` |
| `safeAreaInsetBottom` | 是否开启底部安全区适配 | `boolean` | `true` |
| `safeAreaBottom` | 手动覆盖底部安全区高度（数字按 `px`，传 `0` 显式归零，传 `null` 跟随系统） | `number \| string \| null` | `null` |
| `round` | 通栏贴底模式下是否开启顶部双圆角（`18px`） | `boolean` | `false` |
| `border` | 是否显示边框（通栏为顶部分割线，微圆角/悬浮为外描边） | `boolean` | `true` |
| `shadow` | 是否显示阴影（`null` 时悬浮模式默认开启、通栏默认关闭） | `boolean \| null` | `null` |
| `blur` | 是否开启毛玻璃半透明背景（`true` 默认 `12px`，可传像素值） | `boolean \| number \| string` | `false` |
| `background` | 自定义背景（支持纯色与三参数 `linear-gradient`） | `string` | `''` |
| `activeColor` | 选中态前景色 | `string` | `''` |
| `inactiveColor` | 未选中态前景色 | `string` | `''` |
| `iconSize` | 默认图标尺寸，数字按 `px` 处理 | `number \| string` | `22` |
| `midButtonSize` | 中间凸起按钮直径，数字按 `px` 处理 | `number \| string` | `46` |
| `midButtonOffset` | 中间凸起按钮向上凸出距离，数字按 `px` 处理 | `number \| string` | `14` |
| `badgeMax` | 数字徽标截断上限，`0` 表示不限制 | `number` | `99` |
| `showZeroBadge` | 数值为 `0` 时是否仍显示角标 | `boolean` | `false` |
| `beforeChange` | 切换前同步/异步拦截钩子，返回 `false` 取消切换 | `(value, index, item) => boolean \| Promise<boolean>` | `null` |
| `route` | 是否在点击带 `url` 的项时自动路由跳转 | `boolean` | `false` |
| `hoverStayTime` | 按压反馈停留时长（`ms`） | `number` | `70` |
| `customClass` | 根节点外部样式类 | `string` | `''` |
| `customItemClass` | 单个标签项外部样式类 | `string` | `''` |

### TabbarItem

| 字段 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `text` | 标签文字（留空时可呈纯图标或纯凸起按钮） | `string` | `''` |
| `value` | 绑定值；未传时回退为当前索引 | `number \| string` | — |
| `icon` | 未选中态 `vp-icon` 图标名 | `string` | `''` |
| `activeIcon` | 选中态 `vp-icon` 图标名（未传时沿用 `icon`） | `string` | `''` |
| `image` | 未选中态自定义图片 URL（优先于 `icon`） | `string` | `''` |
| `activeImage` | 选中态自定义图片 URL（未传时沿用 `image`） | `string` | `''` |
| `badge` | 角标数字或短文字 | `string \| number` | — |
| `badgeMax` | 单项数字角标上限覆盖 | `number` | — |
| `dot` | 是否显示小红点（存在 `badge` 时优先显示 `badge`） | `boolean` | `false` |
| `disabled` | 是否禁用点击 | `boolean` | `false` |
| `midButton` | 是否渲染为中间凸起大按钮 | `boolean` | `false` |
| `midButtonBg` | 凸起按钮背景色或三参数 `linear-gradient` | `string` | `''` |
| `midButtonColor` | 凸起按钮图标颜色 | `string` | `'#ffffff'` |
| `url` | 跳转路径（配合 `route` 使用） | `string` | `''` |
| `openType` | 跳转方式：`switchTab` / `navigateTo` / `redirectTo` / `reLaunch` | `TabbarOpenType` | `'switchTab'` |

### Events

| 事件名 | 说明 | 参数 |
| --- | --- | --- |
| `update:modelValue` | 选中值变化时触发 | `value: number \| string` |
| `change` | 切换到新的标签项时触发 | `(value, index, item)` |
| `click-item` | 点击任意非禁用项时触发（包含重复点击当前项） | `(value, index, item)` |
| `mid-click` | 点击 `midButton: true` 凸起按钮时额外触发 | `(item, index)` |
| `layout` | 底栏主体高度、安全区或悬浮间距变化时触发 | `metrics: TabbarMetrics` |

### Slots

| 插槽名 | 说明 | 作用域参数 |
| --- | --- | --- |
| `item` | 完全自定义单个标签项 | `{ item, index, active }` |
| `icon` | 自定义图标区域 | `{ item, index, active, color, size }` |
| `text` | 自定义文字区域 | `{ item, index, active, color }` |
| `badge` | 自定义角标区域 | `{ item, index, active, text, dot }` |

### 实例方法（ref）

| 方法名 | 说明 | 返回值 |
| --- | --- | --- |
| `getMetrics()` | 获取当前底栏尺寸快照（`barHeight` / `safeAreaBottom` / `floatingOffset` / `totalHeight`） | `TabbarMetrics` |
| `refresh()` | 重新读取安全区并测量占位高度，同步派发 `layout` 事件 | `TabbarMetrics` |

### 主题变量

| 变量名 | 说明 |
| --- | --- |
| `--vp-tabbar-bg` / `--vp-tabbar-blur-bg` | 底栏背景色与毛玻璃半透明背景色 |
| `--vp-tabbar-border-color` / `--vp-tabbar-floating-border` | 通栏顶部分割线与悬浮胶囊外描边色 |
| `--vp-tabbar-active-color` / `--vp-tabbar-inactive-color` | 选中与未选中项文字/指示器颜色 |
| `--vp-tabbar-disabled-color` / `--vp-tabbar-hover-bg` | 禁用项文字色与按压态背景色 |
| `--vp-tabbar-pill-bg` / `--vp-tabbar-badge-bg` | 胶囊指示器浅底色与角标气泡背景色 |
| `--vp-tabbar-mid-bg` / `--vp-tabbar-mid-ring` | 中间凸起按钮底色与外圈描边色 |
| `--vp-tabbar-*-dark` | 上述全部变量的深色模式版本 |
