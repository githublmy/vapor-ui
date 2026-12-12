---
pageClass: has-phone-preview
---

# Layout 布局

通过基础的 12 分栏，快速创建栅格布局。由 `vp-row`（行）与 `vp-col`（列）两个组件配合组成。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="layout" title="Layout 布局" />

## 基础用法

用 `span` 指定每栏占据的栏数，一行总计 12 等分：

```html
<vp-row>
	<vp-col :span="3"><view class="bg-purple"></view></vp-col>
	<vp-col :span="4"><view class="bg-purple-light"></view></vp-col>
	<vp-col :span="5"><view class="bg-purple-dark"></view></vp-col>
</vp-row>
```

超过 12 栏时自动换行。

## 分栏间隔

`gutter` 指定每栏之间的间隔，实际作用于每栏的左右各一半，即相邻两栏的可见间距为 `gutter`。支持三种写法，含义一致：

```html
<!-- 数字：按 px 处理 -->
<vp-row :gutter="16">
	<vp-col :span="3">…</vp-col>
	<vp-col :span="9">…</vp-col>
</vp-row>

<!-- 带单位字符串：可直接静态书写，无需冒号 -->
<vp-row gutter="24rpx">
	<vp-col :span="3">…</vp-col>
	<vp-col :span="9">…</vp-col>
</vp-row>

<!-- 带单位字符串：也可用冒号绑定 -->
<vp-row :gutter="'1.2rem'">
	<vp-col :span="3">…</vp-col>
	<vp-col :span="9">…</vp-col>
</vp-row>
```

`gutter` 的尺寸解析与 `vp-icon` / `vp-input` 等组件一致：数字与纯数字字符串按 px，`24rpx` / `1.2rem` / `30%` 等带单位值原样透传，折半后写入每栏的左右 padding。

## 分栏偏移

`offset` 指定左偏移的栏数，计算方式与 `span` 相同：

```html
<vp-row :gutter="16">
	<vp-col :span="3">…</vp-col>
	<vp-col :span="3" :offset="6">…</vp-col>
</vp-row>
```

## 对齐方式

`justify` 控制水平排列，`align` 控制垂直排列：

```html
<vp-row justify="center" align="flex-start">
	<vp-col :span="3">…</vp-col>
	<vp-col :span="3">…</vp-col>
</vp-row>
```

`justify` / `align` 的取值与 uni-app x 官方 CSS 属性 [`justify-content`](https://doc.dcloud.net.cn/uni-app-x/css/justify-content.html) / [`align-items`](https://doc.dcloud.net.cn/uni-app-x/css/align-items.html) 完全一致，组件不做二次转换：

- `justify`：`center`（默认）/ `flex-start` / `flex-end` / `space-between` / `space-around` / `space-evenly`
- `align`：`center`（默认）/ `flex-start` / `flex-end` / `stretch`

取值即最终写入的 CSS 值，仅接受官方 CSS 属性值，不做二次转换。

## 5 列等分与间隙

12 栏无法被 5 整除（12 ÷ 5 = 2.4），没有精确的整数栏等分。用 `span="2"` 五列配合 `justify="space-between"`，剩余 2 栏自动均分成 4 个间隙，五列宽度完全相等且占满整行：

```html
<vp-row justify="space-between">
	<vp-col :span="2"><text>1</text></vp-col>
	<vp-col :span="2"><text>2</text></vp-col>
	<vp-col :span="2"><text>3</text></vp-col>
	<vp-col :span="2"><text>4</text></vp-col>
	<vp-col :span="2"><text>5</text></vp-col>
</vp-row>
```

要点：

- **列宽相等**：5 × 2 = 10 栏（83.33%），余下 2 栏（16.67%）被 `space-between` 均分成 4 个间隙（各约 4.17%），两端贴边、整行占满。
- **不要加 `gutter`**：`span=2` 的列已经较窄，`gutter` 的左右 padding 会进一步挤压内容；间隙交给 `space-between` 即可。
- **换 `space-evenly`** 可让两端也留白（剩余 2 栏均分成 6 份，各约 2.78%），列宽仍然相等。
- 若追求精确 20% 且无间隙，12 栏栅格做不到——需不传 `span`，用 `customClass` 自己写 `width: 20%`。

## 点击事件

`vp-row` 与 `vp-col` 均派发 `click` 事件。`vp-col` 的点击会阻止冒泡到 `vp-row`：

```html
<vp-row @click="onRowClick">
	<vp-col :span="6" @click="onColClick">…</vp-col>
</vp-row>
```

## 实现说明

- 宽度与间隔基于百分比 + 左右 padding 实现，uvue 默认 `box-sizing: border-box`，百分比宽度包含 padding，12 栏之和恒为 100%，不会溢出。
- `gap` 在蒸汽模式 5.33+ 支持；`calc()` 与负 margin 仍不可依赖。为兼容低版本编译器，并让整行外侧各留 gutter/2，组件统一采用 padding 方案。
- `span` / `offset` 是栏数，用 `:` 绑定数字；`gutter` 支持数字、纯数字字符串与带单位字符串，带单位时可直接静态书写 `gutter="24rpx"`（无需冒号）。
- `gutter` 的数字与纯数字字符串按 px 处理，`24rpx` / `1.2rem` 等带单位值保留单位后折半。推荐使用 `rpx` 或 `px`；百分比虽然会被折半写入，但 CSS 的百分比 padding 以父容器宽度为基准，语义与固定间隔不同，不建议用于 gutter。

## Row 属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `gutter` | `number \| string` | `0` | 分栏间隔，每栏左右各占一半；数字按 px，支持 `gutter="24rpx"` 静态带单位写法 |
| `justify` | `string` | `'flex-start'` | 主轴对齐，取值同官方 `justify-content`：center / flex-start / flex-end / space-between / space-around / space-evenly |
| `align` | `string` | `'center'` | 交叉轴对齐，取值同官方 `align-items`：center / flex-start / flex-end / stretch |
| `customClass` | `string` | `''` | 行容器根节点样式类 |

## Col 属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `span` | `number \| string` | `0` | 占据栏数，0-12，`0` 表示宽度随内容 |
| `offset` | `number \| string` | `0` | 左侧偏移栏数，0-12 |
| `customClass` | `string` | `''` | 列节点根节点样式类 |

列内文字对齐请在 `text` 组件上自行设置 `text-align`（蒸汽模式样式不继承，`text-align` 仅适用于 `text` 等文字组件，写在列容器 `view` 上不会影响内部文字）。

## 事件

| 组件 | 事件 | 说明 | 参数 |
| --- | --- | --- | --- |
| `vp-row` | `click` | 点击行 | `UniPointerEvent` |
| `vp-col` | `click` | 点击列，不冒泡到行 | `UniPointerEvent` |

## 插槽

- `vp-row`：`default`（放置 `vp-col`）
- `vp-col`：`default`（作用域 props：`span` / `offset`）
