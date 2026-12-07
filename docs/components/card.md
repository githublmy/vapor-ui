---
pageClass: has-phone-preview
---

# Card 卡片

卡片，标题、副标题、边框、阴影与点击态，提供页头 / 内容区 / 页尾三个插槽。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="card" title="Card 卡片" />

## 基础用法

```html
<vp-card title="标题">
	自定义内容
</vp-card>
```

## 自定义页头 / 页尾

```html
<vp-card title="标题">
	<template #header>
		<text>自定义页头</text>
	</template>
	<template #footer>
		<text>自定义页尾</text>
	</template>
</vp-card>
```

## 属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `title` | `string` | `''` | 卡片标题 |
| `subtitle` | `string` | `''` | 卡片副标题 |
| `border` | `boolean` | `true` | 是否显示边框 |
| `shadow` | `boolean` | `false` | 是否展示阴影 |
| `hover` | `boolean` | `false` | 是否可点击（触发点击态并派发 `click`） |
| `customClass` | `string` | `''` | 卡片根节点样式类 |
| `customTitleClass` | `string` | `''` | 标题样式类 |
| `customSubtitleClass` | `string` | `''` | 副标题样式类 |
| `customBodyClass` | `string` | `''` | 内容区样式类 |
| `hoverStayTime` | `number` | `100` | 松开后点击态保留时间（毫秒） |

## 事件

| 事件 | 说明 | 参数 |
| --- | --- | --- |
| `click` | 点击卡片，仅在 `hover` 为 `true` 时派发 | `UniPointerEvent` |

## 插槽

- `default`（内容区，作用域 props：`title` / `subtitle`）
- `header`（页头，作用域 props：`title` / `subtitle`）
- `footer`（页尾，作用域 props：`title`）
