---
pageClass: has-phone-preview
---

# Badge 徽标

数字、文字或圆点角标。可独立展示，也可包裹内容定位到右上角；数字超过 `max` 时自动显示「99+」。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="badge" title="Badge 徽标" />

## 基础用法

```html
<vp-badge text="5" />
<vp-badge text="12" />
<vp-badge text="新" />
```

## 最大值

`text` 为纯数字且超过 `max`（默认 99）时显示「max+」，`max` 为 `0` 表示不限制：

```html
<vp-badge text="120" />
<vp-badge text="120" :max="9" />
<vp-badge text="999" :max="0" />
```

## 圆点模式

`dot` 为 `true` 时忽略 `text`，只显示一个小圆点：

```html
<vp-badge dot />
<vp-badge dot type="primary" />
```

## 类型

```html
<vp-badge text="1" type="primary" />
<vp-badge text="2" type="success" />
<vp-badge text="3" type="warning" />
<vp-badge text="4" type="danger" />
<vp-badge text="5" type="info" />
```

## 包裹内容

传入默认插槽后，徽标定位到内容的右上角：

```html
<vp-badge text="8">
	<vp-icon name="notification" :size="20" type="primary" />
</vp-badge>

<vp-badge dot type="success">
	<view class="avatar"></view>
</vp-badge>
```

按钮、文本、标签同样可以直接包裹：

```html
<vp-badge text="3">
	<vp-button type="primary" size="small">按钮</vp-button>
</vp-badge>

<vp-badge dot type="warning">
	<vp-text text="文本示例" />
</vp-badge>

<vp-badge text="新" type="success">
	<vp-tag type="primary">标签</vp-tag>
</vp-badge>
```

## 属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `text` | `string \| number` | `''` | 徽标内容；为纯数字且超过 `max` 时显示「max+」 |
| `dot` | `boolean` | `false` | 圆点模式，忽略 `text` |
| `max` | `number` | `99` | 数字上限，传 `0` 表示不限制 |
| `show` | `boolean` | `true` | 是否显示徽标 |
| `type` | `'primary' \| 'success' \| 'warning' \| 'danger' \| 'info'` | `'danger'` | 徽标配色 |
| `customClass` | `string` | `''` | 徽标气泡附加样式类 |

## 插槽

`default`：被标记的内容；传入后徽标定位到内容的右上角。

## 主题变量

| 变量 | 说明 |
| --- | --- |
| `--vp-badge-{type}-bg` | 徽标背景色 |
| `--vp-badge-{type}-text` | 徽标文字色 |
| `--vp-badge-{type}-bg-dark` / `--vp-badge-{type}-text-dark` | 深色模式配色 |
