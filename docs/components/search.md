---
pageClass: has-phone-preview
---

# Search 搜索框

移动端高频搜索栏组件，支持胶囊/方形样式、清除按钮、只读假搜索框跳转、右侧动作按钮及前后扩展插槽。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="search" title="Search 搜索框" />

## 基础用法

```html
<vp-search v-model="keyword" show-action @search="onSearch" @action="onSearch" />
```

## 只读入口（首页跳转搜索页）

```html
<vp-search readonly placeholder="搜索商品或门店" @click-input="goSearchPage" />
```

## API

### Props

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | string | `''` | 搜索关键词 |
| `placeholder` | string | `'请输入搜索关键词'` | 占位提示 |
| `shape` | `round \| square` | `'round'` | 形状：胶囊圆角 / 常规圆角 |
| `size` | `small \| medium \| large` | `'medium'` | 尺寸档位 |
| `background` | string | `''` | 外层容器背景色 |
| `boxBackground` | string | `''` | 内层输入盒背景色 |
| `inputAlign` | `left \| center \| right` | `'left'` | 文字对齐方式 |
| `clearable` | boolean | `true` | 是否显示清除按钮 |
| `disabled` | boolean | `false` | 禁用态 |
| `readonly` | boolean | `false` | 只读态（不弹键盘，点击触发 `click-input`） |
| `focus` | boolean | `false` | 是否自动聚焦 |
| `maxlength` | number | `-1` | 最大长度，`-1` 不限制 |
| `showAction` | boolean | `false` | 是否显示右侧操作按钮 |
| `actionText` | string | `'搜索'` | 右侧操作按钮文案 |
| `leftIcon` | string | `'search'` | 左侧图标名，传空字符串隐藏 |
| `customClass` | string | `''` | 根节点样式类 |

### Events

| 事件 | 参数 | 说明 |
| --- | --- | --- |
| `input` | `value: string` | 输入内容变化时触发 |
| `search` | `value: string` | 键盘确认搜索时触发 |
| `clear` | — | 点击清除按钮时触发 |
| `action` | `value: string` | 点击右侧操作按钮时触发 |
| `click-input` | — | 点击搜索框区域时触发 |
| `focus` / `blur` | 原生事件对象 | 聚焦 / 失焦时触发 |

### Slots

| 插槽名 | 说明 |
| --- | --- |
| `left` | 搜索框外部左侧区域（如城市选择、返回按钮） |
| `left-icon` | 搜索盒内部左侧图标（覆盖默认 `leftIcon`） |
| `right-icon` | 搜索盒内部右侧图标（如扫码、语音；已阻止冒泡，不触发 `click-input`） |
| `action` | 右侧操作按钮区域（提供该插槽时自动展示操作区） |

### Methods

| 方法 | 说明 |
| --- | --- |
| `focus()` | 聚焦输入框 |
| `blur()` | 失焦输入框 |
| `clear()` | 清空输入并派发 `clear` |

## 样式定制

| CSS 变量 | 说明 |
| --- | --- |
| `--vp-search-bg` / `--vp-search-bg-dark` | 外层容器背景色 |
| `--vp-search-box-bg` / `--vp-search-box-bg-dark` | 输入盒底色 |
| `--vp-search-disabled-bg` / `--vp-search-disabled-bg-dark` | 禁用态输入盒底色 |
| `--vp-search-color` / `--vp-search-color-dark` | 输入文字色 |
| `--vp-search-disabled-color` / `--vp-search-disabled-color-dark` | 禁用态文字色 |
| `--vp-search-placeholder-color` / `--vp-search-placeholder-color-dark` | 占位文字色 |
| `--vp-search-action-color` / `--vp-search-action-color-dark` | 右侧操作按钮文字色 |
