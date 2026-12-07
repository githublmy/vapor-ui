---
pageClass: has-phone-preview
---

# Button 按钮

按钮，5 档语义色 × 5 种变体（实心 / 朴素 / 虚线 / 柔和 / 文字）× 4 档尺寸，支持图标、胶囊圆角、宽度撑满、禁用、加载态与按压态反馈。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="button" title="Button 按钮" />

## 基础用法

```html
<vp-button type="primary">按钮</vp-button>
<vp-button type="success">按钮</vp-button>
<vp-button type="warning">按钮</vp-button>
<vp-button type="danger">按钮</vp-button>
<vp-button type="info">按钮</vp-button>
```

## 带图标

图标取 `vp-icon` 的图标名，配图配色自动跟随按钮变体：`plain` / `dashed` / `text` / `soft` 变体用类型色（与文字同色），`solid` 变体用「压在品牌色块上的前景色」。

```html
<vp-button icon="search">搜索</vp-button>
<vp-button icon="delete" type="danger" variant="soft">删除</vp-button>
<vp-button icon="bell" :icon-size="24">自定义尺寸</vp-button>
```

图标尺寸默认跟随按钮字号档位，但比同档文字大一档（mini 14 / small 15 / medium 19 / large 22）。需要另定时用 `iconSize`。

## 变体

```html
<vp-button variant="solid">实心</vp-button>
<vp-button variant="plain">朴素</vp-button>
<vp-button variant="dashed">虚线</vp-button>
<vp-button variant="soft">柔和</vp-button>
<vp-button variant="text">文字</vp-button>
```

## 属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `text` | `string` | `''` | 按钮文字；未传入默认插槽内容时生效 |
| `type` | `'primary' \| 'success' \| 'info' \| 'warning' \| 'danger'` | `'primary'` | 按钮类型（配色） |
| `variant` | `'solid' \| 'plain' \| 'dashed' \| 'soft' \| 'text'` | `'solid'` | 按钮变体 |
| `size` | `'mini' \| 'small' \| 'medium' \| 'large'` | `'medium'` | 按钮尺寸 |
| `round` | `boolean` | `false` | 是否为胶囊圆角 |
| `block` | `boolean` | `false` | 是否宽度撑满父容器 |
| `disabled` | `boolean` | `false` | 是否禁用（不触发 `click`，无点击态） |
| `loading` | `boolean` | `false` | 是否展示加载态（不触发 `click`） |
| `icon` | `string` | `''` | 按钮图标名，取值为 `vp-icon` 的图标名；加载态下不显示 |
| `iconSize` | `number \| string` | `''` | 图标尺寸，留空跟随按钮字号档位；数字按 px，带单位原样透传 |
| `customClass` | `string` | `''` | 根节点附加样式类 |
| `hover` | `boolean` | `true` | 是否展示点击按压态反馈 |
| `hoverStayTime` | `number` | `60` | 松开后点击态保留时间（毫秒） |

## 事件

| 事件 | 说明 | 参数 |
| --- | --- | --- |
| `click` | 点击按钮，仅在未禁用、未加载时派发 | `UniPointerEvent` |

## 插槽

`default`（按钮内容），作用域 props：`text` / `type` / `variant` / `size` / `disabled` / `loading`。

## 覆盖配色

`customClass` 覆盖背景/文字配色的注意点：组件的变体配色由复合类（如 `.vp-button--solid.vp-button--primary`）控制，CSS 权重高于单个自定义类，直接在自定义类里写 `background-color` 会被压过。蒸汽模式禁用后代选择器，也无法靠 `.parent .custom` 提权重。改背景/文字色请覆盖对应主题变量（如 `--vp-button-primary-bg`），见[主题定制](/guide/theming)。
