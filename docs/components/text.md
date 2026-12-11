---
pageClass: has-phone-preview
---

# Text 文本

文本，5 档语义色 × 5 档字号，支持加粗、装饰线、自定义颜色、超行省略、文本选择，以及前缀 / 后缀文本。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="text" title="Text 文本" />

## 基础用法

`type` 提供 5 档语义色（`default` / `primary` / `success` / `warning` / `error`），默认 `default`：

```html
<vp-text>默认文本</vp-text>
<vp-text type="primary">主要文本</vp-text>
<vp-text type="success">成功文本</vp-text>
<vp-text type="warning">警告文本</vp-text>
<vp-text type="error">错误文本</vp-text>
```

## 字号

`size` 支持 `mini` / `small` / `base` / `medium` / `large`，默认 `medium`；`base` 与库内次要文字（如 cell 内容值）同一档：

```html
<vp-text size="mini">mini 字号</vp-text>
<vp-text size="small">small 字号</vp-text>
<vp-text size="base">base 字号</vp-text>
<vp-text size="medium">medium 字号</vp-text>
<vp-text size="large">large 字号</vp-text>
```

## 加粗与装饰线

`bold` 控制加粗，`decoration` 支持 `underline`（下划线）/ `line-through`（删除线）：

```html
<vp-text bold>加粗文本</vp-text>
<vp-text decoration="underline">下划线文本</vp-text>
<vp-text decoration="line-through">删除线文本</vp-text>
```

## 自定义颜色

`color` 接受任意颜色值，优先级高于 `type` 配色：

```html
<vp-text color="#7c4dff">紫色自定义文本</vp-text>
```

## 前后缀

`prefix` / `suffix` 在文本前后追加内容：

```html
<vp-text prefix="前缀：" suffix="（后缀）">主体内容</vp-text>
```

## 文本与插槽

内容可通过 `text` 属性或默认插槽传入，默认插槽优先级更高：

```html
<vp-text text="text 属性传入"></vp-text>
<vp-text>默认插槽传入</vp-text>
```

## 超行省略

`lines` 设置最大显示行数（对应内置 `text` 的 `max-lines`），超出部分省略。截断宽度取决于容器，必要时用内联 `style` 限制宽度：

```html
<vp-text style="max-width: 280px;" :lines="2">
	这是一段用于演示最大行数限制的长文本内容，超出两行之后会被截断并显示省略号。
</vp-text>
```

## 文本选择

`user-select` 开启文本可选中；Web 平台会使文本节点显示为 inline-block，App 平台长按弹出「复制」菜单：

```html
<vp-text user-select>长按可复制这段文字内容</vp-text>
```

## 自定义样式类

`custom-class` 给根节点追加样式类；蒸汽模式样式不继承，自定义配色需作用于实际文字节点，因此该类会同时挂到根节点与内部文字节点：

```html
<vp-text custom-class="my-text">自定义样式类文本</vp-text>
```

> 由于前缀、正文、后缀是多段 `<text>`，`custom-class` 会在各段上分别生效；请只放颜色、字号、字重等文字样式，`margin`、`padding`、背景等布局样式会重复生效，布局请用内联 `style` 或外层容器承载。

## 属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `text` | `string` | `''` | 文本内容；未传入默认插槽内容时生效 |
| `type` | `'default' \| 'primary' \| 'success' \| 'warning' \| 'error'` | `'default'` | 文本类型（配色） |
| `size` | `'mini' \| 'small' \| 'base' \| 'medium' \| 'large'` | `'medium'` | 字号 |
| `bold` | `boolean` | `false` | 是否加粗 |
| `decoration` | `'none' \| 'underline' \| 'line-through'` | `'none'` | 文字装饰线 |
| `color` | `string` | `''` | 自定义文字颜色，优先级高于 `type` 配色 |
| `lines` | `number` | `-1` | 最大显示行数（对应 `max-lines`），超出部分省略 |
| `userSelect` | `boolean` | `false` | 是否可选中文本；Web 平台会使文本节点显示为 inline-block，App 平台弹出「复制」菜单 |
| `prefix` | `string` | `''` | 前缀文本 |
| `suffix` | `string` | `''` | 后缀文本 |
| `customClass` | `string` | `''` | 根节点附加样式类（模板中用 `custom-class`） |

## 插槽

`default`（文本内容），作用域 props：`text` / `type` / `size`。

## 说明

`vp-text` 为纯展示组件，无事件与组件方法。
