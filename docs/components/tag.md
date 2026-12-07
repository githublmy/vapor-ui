---
pageClass: has-phone-preview
---

# Tag 标签

标签，5 档语义色，朴素（浅底彩字）与实心两种风格，支持胶囊圆角与 4 档尺寸。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="tag" title="Tag 标签" />

## 基础用法

```html
<vp-tag type="primary">标签</vp-tag>
<vp-tag type="success">已完成</vp-tag>
<vp-tag type="warning">待处理</vp-tag>
<vp-tag type="danger">已驳回</vp-tag>
<vp-tag type="info">草稿</vp-tag>
```

## 实心风格

`plain` 为 `true`（默认）时是浅底彩字的朴素风格，设为 `false` 切换为实心填充风格：

```html
<vp-tag type="primary" :plain="false">实心标签</vp-tag>
```

## 属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `text` | `string` | `''` | 标签文字；未传入默认插槽内容时生效 |
| `type` | `'primary' \| 'success' \| 'warning' \| 'danger' \| 'info'` | `'primary'` | 标签类型 |
| `plain` | `boolean` | `true` | `true` 为浅底彩字朴素风格，`false` 为实心填充风格 |
| `round` | `boolean` | `false` | 是否为胶囊圆角 |
| `size` | `'mini' \| 'small' \| 'medium' \| 'large'` | `'medium'` | 标签尺寸 |
| `customClass` | `string` | `''` | 根节点附加样式类 |

## 插槽

`default`（标签内容），作用域 props：`text` / `type` / `plain` / `round` / `size`。
