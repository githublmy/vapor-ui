---
pageClass: has-phone-preview
---

# Tag 标签

标签，5 档语义色，朴素（浅底彩字）与实心两种风格，支持胶囊圆角、4 档尺寸、前置图标、可关闭（`closable`）与可选中（`checkable`）交互形态。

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

## 可关闭标签

开启 `closable` 后右侧展示关闭按钮，点击关闭按钮时阻止冒泡并触发 `close` 事件与 `update:show(false)`。既可配合 `v-model:show` 直接控制显隐，也可在列表中监听 `@close` 删除对应项：

```html
<!-- 方式一：v-model:show 直接控制显隐 -->
<vp-tag v-model:show="visible" closable>可关闭标签</vp-tag>

<!-- 方式二：配合数组渲染与 @close 事件移除 -->
<vp-tag
  v-for="item in tags"
  :key="item"
  round
  closable
  @close="removeTag(item)"
>{{ item }}</vp-tag>
```

## 可选标签

开启 `checkable` 切换为可选中芯片形态：未选中呈中性浅灰底色，点击后高亮为当前 `type` 与 `plain` 对应的语义配色，适合筛选条件、兴趣标签与规格选择。支持 `v-model:checked` 受控模式与 `default-checked` 非受控模式：

```html
<!-- 受控模式 -->
<vp-tag
  v-model:checked="selected"
  checkable
  round
  @change="onChange"
>推荐</vp-tag>

<!-- 非受控实心高亮 -->
<vp-tag checkable :plain="false" type="success" default-checked>已选</vp-tag>
```

## 前置图标与禁用态

```html
<vp-tag type="success" :plain="false" round icon="star-fill">精选</vp-tag>
<vp-tag checkable disabled default-checked>禁用已选</vp-tag>
```

## 属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `text` | `string` | `''` | 标签文字；未传入默认插槽内容时生效 |
| `type` | `'primary' \| 'success' \| 'warning' \| 'danger' \| 'info'` | `'primary'` | 标签类型 |
| `plain` | `boolean` | `true` | `true` 为浅底彩字朴素风格，`false` 为实心填充风格 |
| `round` | `boolean` | `false` | 是否为胶囊圆角 |
| `size` | `'mini' \| 'small' \| 'medium' \| 'large'` | `'medium'` | 标签尺寸 |
| `show` | `boolean` | `true` | 是否显示标签，支持 `v-model:show` |
| `closable` | `boolean` | `false` | 是否可关闭（右侧展示关闭图标按钮） |
| `closeIcon` | `string` | `'close'` | 关闭按钮图标名（取自 `vp-icon`） |
| `checkable` | `boolean` | `false` | 是否开启可选中模式 |
| `checked` | `boolean \| null` | `null` | 可选模式下的受控选中态（配合 `v-model:checked`）；`null` 时走非受控 |
| `defaultChecked` | `boolean` | `false` | 非受控可选模式下的初始选中态 |
| `disabled` | `boolean` | `false` | 是否禁用（不触发 `click` / `change` / `close`） |
| `icon` | `string` | `''` | 可选左侧前置图标名（取自 `vp-icon`） |
| `customClass` | `string` | `''` | 根节点附加样式类 |
| `customTextClass` | `string` | `''` | 标签内部文字样式类 |
| `customCloseClass` | `string` | `''` | 关闭按钮附加样式类 |

## 事件

| 事件 | 回调参数 | 说明 |
| --- | --- | --- |
| `click` | `(event: UniPointerEvent)` | 点击标签本体时触发（点击关闭按钮不会冒泡触发） |
| `close` | `(event: UniPointerEvent)` | 点击关闭按钮时触发 |
| `change` | `(checked: boolean)` | 可选模式下切换选中态时触发 |

## 插槽

`default`（标签内容），作用域 props：`text` / `type` / `plain` / `round` / `size` / `checked` / `closable` / `disabled`。

## 样式定制

支持以下 CSS 变量（深色模式变量加 `-dark` 后缀）：

| 变量 | 用途 |
| --- | --- |
| `--vp-tag-{type}-bg` / `--vp-tag-{type}-border` / `--vp-tag-{type}-text` | 朴素标签背景、边框与文字色 |
| `--vp-tag-{type}-solid` / `--vp-tag-{type}-on-solid` | 实心标签背景与反色文字 |
| `--vp-tag-unchecked-bg` / `--vp-tag-unchecked-border` / `--vp-tag-unchecked-text` | 可选标签未选中态中性底色、边框与文字色 |
