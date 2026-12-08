---
pageClass: has-phone-preview
---

# Cell 单元格

单元格，标题、内容值、说明文字、跳转箭头与点击态，提供标题 / 说明 / 内容值三个具名插槽；配合 `<vp-cell-group>` 可组成带分组标题的列表。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="cell" title="Cell 单元格" />

## 基础用法

```html
<vp-cell title="单元格" value="内容值" is-link></vp-cell>
```

## 自定义标题与内容

```html
<vp-cell title="标题" value="内容值" is-link>
	<template #title>
		<text>自定义标题</text>
	</template>
	<template #value>
		<text>自定义内容</text>
	</template>
</vp-cell>
```

## 分组列表

`vp-cell` 默认显示底部分隔线，放入 `vp-cell-group` 即可形成一组列表；分组默认带顶部外边框，最后一个单元格的底部分隔线兼作分组底边线。

```html
<vp-cell-group title="分组标题">
	<vp-cell title="单元格一" value="内容值" is-link></vp-cell>
	<vp-cell title="单元格二" value="内容值" is-link></vp-cell>
	<vp-cell title="单元格三" value="内容值"></vp-cell>
</vp-cell-group>
```

独立使用的单元格不需要分隔线时，传 `:border="false"`。分组不需要顶部外边框时，给 `vp-cell-group` 传 `:border="false"`。

### vp-cell-group

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `title` | `string` | `''` | 分组标题 |
| `border` | `boolean` | `true` | 是否显示分组顶部外边框 |
| `customClass` | `string` | `''` | 分组容器样式类 |
| `customTitleClass` | `string` | `''` | 分组标题样式类 |

插槽：

- `title`（分组标题，作用域 props：`title`）
- `default`（组内单元格）

## 属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `title` | `string` | `''` | 左侧标题 |
| `value` | `string` | `''` | 右侧内容值 |
| `label` | `string` | `''` | 标题下方的说明文字 |
| `isLink` | `boolean` | `false` | 是否展示右侧箭头 |
| `hover` | `boolean` | `false` | 是否可点击（触发点击态并派发 `click`） |
| `border` | `boolean` | `true` | 是否显示底部分隔线 |
| `customClass` | `string` | `''` | 单元格根节点样式类 |
| `customLeftClass` | `string` | `''` | 左侧区域样式类 |
| `customRightClass` | `string` | `''` | 右侧区域样式类 |
| `customTitleClass` | `string` | `''` | 标题样式类 |
| `customValueClass` | `string` | `''` | 内容值样式类 |
| `customLabelClass` | `string` | `''` | 说明文字样式类 |
| `hoverStayTime` | `number` | `100` | 松开后点击态保留时间（毫秒） |

## 事件

| 事件 | 说明 | 参数 |
| --- | --- | --- |
| `click` | 点击单元格，仅在 `hover` 为 `true` 时派发 | `UniPointerEvent` |

## 插槽

- `title`（标题，作用域 props：`title`）
- `label`（说明文字，作用域 props：`label`）
- `value`（内容值，作用域 props：`value`）

右侧箭头默认色取 `$vp-text-secondary`（对白 4.96:1），可用 `--vp-cell-arrow-color` 覆盖。
