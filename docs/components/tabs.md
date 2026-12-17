---
pageClass: has-phone-preview
---

# Tabs 标签页

顶部标签切换栏：标签等宽排列，选中项高亮，底部下划线指示器随选中标签滑动。组件只负责标签栏，切换后的内容由使用方根据选中值自行渲染。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="tabs" title="Tabs 标签页" />

## 基础用法

`items` 传入标签数组，`v-model` 绑定当前选中的标签值（标签未传 `value` 时为索引）：

```html
<vp-tabs v-model="active" :items="tabs" />
```

```ts
type TabItem = {
	title : string
	value? : number | string
	badge? : string
	dot? : boolean
}

const tabs : TabItem[] = [
	{ title: '推荐' },
	{ title: '关注' },
	{ title: '热榜' }
]
const active = ref<number>(0)
```

## 自定义绑定值

每个标签可传 `value`（数字或字符串）作为业务标识，`v-model` 与 `change` 都以该值交互；未传 `value` 的标签回退为自身索引，两种写法可混用：

```html
<vp-tabs v-model="active" :items="tabs" />
```

```ts
const tabs : TabItem[] = [
	{ title: '推荐', value: 'recommend' },
	{ title: '关注', value: 'follow' },
	{ title: '热榜', value: 'hot' }
]
const active = ref<string>('recommend')
```

## 内容区自行切换

组件不内置内容容器，根据 `active` 渲染对应内容即可：

```html
<vp-tabs v-model="active" :items="tabs" @change="onChange" />
<view class="panel">
	<text class="panel-text">{{ tabs[active].title }}</text>
</view>
```

## 标签徽标

`items` 支持 `badge`（数字或短文字）与 `dot`（小红点）两个可选字段，徽标跟随标题行内显示；两者同时存在时优先显示 `badge`。徽标为胶囊自适应宽度，三位数及以上（如 `128`、`99+`）完整显示、不裁切；需要上限时由使用方自行格式化（如 `n > 99 ? '99+' : String(n)`）。`scrollable` 下长标签随文字撑开，徽标始终完整显示；等宽或固定宽度下标题过长时省略号截断，徽标不被裁剪。

```ts
const tabs : TabItem[] = [
	{ title: '推荐' },
	{ title: '消息', badge: '5' },
	{ title: '发现', dot: true },
	{ title: '我的' }
]
```

## 自定义徽标（插槽）

内置徽标样式不满足需求时，使用 `badge` 作用域插槽完全自定义每个标签的徽标内容，插槽参数为当前 `item` 与 `index`：

```html
<vp-tabs v-model="active" :items="tabs">
	<template #badge="{ item }">
		<text v-if="item.badge" class="my-badge">{{ item.badge }}</text>
	</template>
</vp-tabs>
```

传入插槽后会替代内置 `badge` / `dot` 的渲染，未传插槽时保持默认样式。

插槽内可放任意内容，例如用 `vp-icon` 渲染图标徽标（`icon` 为使用方自定义字段）：

```ts
const tabs = [
	{ title: '推荐', icon: 'heart' },
	{ title: '精选', icon: 'star' },
	{ title: '直播', icon: '' }
]
```

```html
<vp-tabs v-model="active" :items="tabs">
	<template #badge="{ item }">
		<view v-if="item.icon != ''" class="my-icon">
			<vp-icon :name="item.icon" :size="14" type="warning" />
		</view>
	</template>
</vp-tabs>
```

注意：插槽内传给子组件的可选字段请显式给默认空串（如 `icon: ''`），不要留 `undefined`，蒸汽模式 App 下会把 `undefined` 传给 `vp-icon` 的 `name` 等必填属性，可能导致原生崩溃。

## 值匹配与索引收敛

`v-model` 的值先与各标签的 `value`（未传 `value` 时为索引）比对，匹配到即选中对应标签；匹配不到时再把它当作索引处理并收敛：小于 `0` 按 `0` 处理，大于等于标签数量按最后一个标签处理，避免指示器错位。

## 标签较多时横向滚动

标签多到等宽会挤压文字时，开启 `scrollable`：标签宽度随文字自适应，总宽度超出容器后可左右滑动；选中标签变化时会把标签中心尽量对齐视口中心，首尾标签受滚动边界限制。

```html
<vp-tabs v-model="active" :items="tabs" scrollable />
```

需要统一标签宽度时传入 `tab-width`，支持数字（按 px）或带单位字符串（如 `"96px"`、`"192rpx"`），不传则按文字宽度自适应。

```html
<vp-tabs v-model="active" :items="tabs" scrollable tab-width="96px" />
```

## 自定义下划线宽度

需要固定下划线宽度时传入 `indicator-width`，支持数字（按 px）或带单位字符串（如 `"40px"`、`"80rpx"`）。设置后使用该固定宽度并居中于选中文字，但不会超过对应标签的宽度；不传或传 `0` 时按文字宽度自适应。

```html
<vp-tabs v-model="active" :items="tabs" scrollable tab-width="96px" indicator-width="40px" />
```

## 自定义选中/未选中样式

通过 `active-class` / `inactive-class` 传入样式类，分别自定义选中与未选中标签文字的样式；样式类需定义在使用方页面的样式表中。下划线颜色会跟随 `active-class` 中的 `color`（只取颜色，`font-weight` 等其他属性只作用于文字）。

```html
<vp-tabs v-model="active" :items="tabs" active-class="my-tabs-active" inactive-class="my-tabs-inactive" />
```

```css
.my-tabs-active {
	color: #ff6b00;
	font-weight: 700;
}

.my-tabs-inactive {
	color: #b8bec8;
}
```

注意：自定义样式若改变文字宽度（如加粗、放大字号），在 `scrollable` 自适应模式下可能引起标签位移，建议只调整颜色。`active-class` 中请显式定义 `color`，否则下划线会跟随继承色而非默认激活色。

## 隐藏下划线

不需要底部指示器时，通过 `show-indicator` 关闭，仅保留选中文字的高亮。

```html
<vp-tabs v-model="active" :items="tabs" :show-indicator="false" />
```

## 属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `items` | `TabItem[]` | `[]` | 标签数据，`TabItem` 为 `{ title: string; value?: number \| string; badge?: string; dot?: boolean }` |
| `v-model` | `number \| string` | `0` | 当前选中标签的绑定值：优先匹配 `items` 的 `value`，未传 `value` 的标签回退为索引 |
| `scrollable` | `boolean` | `false` | 是否横向滚动；开启后标签不参与等分，可超出容器滑动 |
| `tabWidth` | `number \| string` | `0` | 滚动模式下单个标签宽度；数字按 px，字符串支持 `"96px"`、`"192rpx"` 等；`0` 表示按文字自适应 |
| `indicatorWidth` | `number \| string` | `0` | 下划线指示器宽度；数字按 px，字符串支持 `"40px"`、`"80rpx"` 等；`0` 表示按文字宽度自适应，设置后不超过标签宽度 |
| `showIndicator` | `boolean` | `true` | 是否显示底部下划线指示器 |
| `customClass` | `string` | `''` | 标签栏根节点样式类 |
| `activeClass` | `string` | `''` | 选中标签文字的样式类，用于自定义激活态 |
| `inactiveClass` | `string` | `''` | 未选中标签文字的样式类 |

## 事件

| 事件 | 参数 | 说明 |
| --- | --- | --- |
| `v-model` | `value: number \| string` | 双向绑定值变化，值为标签的 `value` 或索引 |
| `change` | `value: number \| string`, `index: number`, `item: TabItem` | 选中标签变化时触发，点击当前标签不重复触发 |

## 插槽

| 插槽 | 参数 | 说明 |
| --- | --- | --- |
| `badge` | `item: TabItem`, `index: number` | 自定义标签徽标内容；未使用时按 `badge` / `dot` 渲染默认样式 |

## 方法

通过 `ref` 获取组件实例后调用：

| 方法 | 参数 | 说明 |
| --- | --- | --- |
| `measure` | — | 手动重新测量标签文字与容器尺寸并校准下划线指示器位置（如从隐藏容器切换为可见、或父容器宽度变化后调用） |

## 主题变量

| 变量 | 说明 |
| --- | --- |
| `--vp-tabs-bg` | 标签栏背景色 |
| `--vp-tabs-text` | 未选中文字颜色 |
| `--vp-tabs-active` | 选中文字色与下划线指示器颜色 |
| `--vp-tabs-badge` | 徽标与小红点背景色 |

深色模式对应 `--vp-tabs-bg-dark` / `--vp-tabs-text-dark` / `--vp-tabs-active-dark` / `--vp-tabs-badge-dark`。

## 说明

- **等宽排列**：默认所有标签平分标签栏宽度，不随文字长度变化；标签文字超长时单行省略。
- **横向滚动**：`scrollable` 开启后标签宽度随文字自适应（或按 `tabWidth` 固定），总宽度超出容器时在 `scroll-view` 内左右滑动，不再压缩文字。
- **指示器实现**：下划线宽度优先取 `indicator-width`（不超过标签宽度），未设置时取选中标签文字的实测宽度并居中对齐，由脚本在同一动画帧写入宽度、位移与滚动位置，切换时带 240ms 缓动；滚动模式同时推进 `scrollLeft` 让选中标签居中，首尾受滚动边界限制。文字宽度在布局变化时重新测量，未测量到时回退为单元格宽度。
- **滚动位置**：`scrollable` 模式在选中项变化时计算 `scrollLeft`，以标签中心对齐视口中心，首尾标签受滚动边界限制；目标位置与当前一致时不会产生位移。
- **标签徽标**：`badge` 渲染为红底白字胶囊，`dot` 渲染为 6px 小红点，均跟随标题行内显示，不参与下划线测量；两者同时存在时优先显示 `badge`。
- **仅标签栏**：组件不渲染内容区，也不内置左右滑动切页；需要内容与标签联动时，由页面根据 `v-model` 的值自行切换。
