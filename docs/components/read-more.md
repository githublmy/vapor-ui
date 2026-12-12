---
pageClass: has-phone-preview
---

# ReadMore 展开更多

文本超过指定行数时自动折叠并显示「展开更多」，展开后可再次收起；按钮文案、行数、字号、配色与对齐方式均可配置。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.41 | 5.38 | 5.38 | 5.38 | 5.38 |

> Web 的版本要求来自官方说明「Web 蒸汽模式（Vapor）从 HBuilder 5.41 起支持 `max-lines`」。低于 5.41 时组件仍可折叠，但只靠 `max-height` 裁剪，行尾没有省略号。

<PhonePreview name="read-more" title="ReadMore 展开更多" />

## 基础用法

通过 `text` 传入文本，默认折叠到 3 行；超过 3 行时末尾省略并出现「展开更多」：

```html
<vp-read-more :text="content" />
```

> 组件需要复制一份相同文本用于测量行数，因此正文只支持 `text` 字符串，不支持默认插槽。多段富文本建议拆成多个组件，或先用 `vp-text` 自行排版。

## 指定行数 lines

`lines` 控制折叠状态下显示的行数，至少 1 行：

```html
<vp-read-more :text="content" :lines="2" />
```

## 按钮文案

展开与收起状态的文案分别由 `expand-text` / `collapse-text` 控制：

```html
<vp-read-more :text="content" :lines="2" expand-text="展开全文" collapse-text="收起全文" />
```

## 字号与配色

`size` 与 `vp-text` 共用 5 档字号，`type` 提供 5 档语义色，`color` 可覆盖为任意颜色：

```html
<vp-read-more :text="content" :lines="2" size="large" />
<vp-read-more :text="content" :lines="2" type="primary" />
<vp-read-more :text="content" :lines="2" color="#7c4dff" />
```

## 水平对齐

`align` 控制正文的 `text-align`，默认 `justify` 两端对齐，中文长段落左右边缘更整齐：

```html
<vp-read-more :text="content" :lines="2" />                <!-- 默认 justify -->
<vp-read-more :text="content" :lines="2" align="left" />
<vp-read-more :text="content" :lines="2" align="center" />
<vp-read-more :text="content" :lines="2" align="right" />
```

> `justify` 只拉伸中间各行，最后一行保持自然宽度；折叠时最后一行就是被截断的那行，所以不会出现「截断行被拉散」。Android 端 justify 对连续中文不生效（官方已知差异），需要各端一致时改用 `align="left"`。

## 受控展开

传入 `expanded` 后，点击会先更新组件内部状态，再派发 `change`（参数为当前是否展开）；在回调中回写 `expanded` 即可完成受控：

```html
<vp-read-more :text="content" :lines="2" :expanded="expanded" @change="onChange" />
```

```ts
const expanded = ref(false)

function onChange(value: boolean) {
	expanded.value = value
}
```

父级不回写时，组件保持内部状态，行为与不传 `expanded` 一致；此时只需监听 `change` 即可。

## 按钮配置

`toggle-align` 支持 `left` / `center` / `right`（默认右对齐）；`show-icon` 控制箭头图标，`icon-size` 控制图标尺寸，`toggle-color` 覆盖按钮（文字与箭头）颜色：

```html
<vp-read-more :text="content" :lines="2" toggle-align="center" />
<vp-read-more :text="content" :lines="2" :show-icon="false" />
<vp-read-more :text="content" :lines="2" toggle-color="#107a45" />
```

## 短文本自动隐藏

未超过 `lines` 时，文本完整显示且不渲染按钮，无需额外判断：

```html
<vp-read-more text="不超过三行的短文本不会出现展开按钮。" />
```

## 自定义样式类

`custom-class` 作用于根节点与正文节点，`custom-toggle-class` 作用于按钮与按钮文字，建议只放颜色、字号等文字样式：

```html
<vp-read-more
	:text="content"
	:lines="2"
	custom-class="my-read-more"
	custom-toggle-class="my-read-more-toggle"
/>
```

## 属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `text` | `string` | `''` | 文本内容；通过字符串测量行数，不支持默认插槽 |
| `lines` | `number` | `3` | 折叠状态下显示的行数，小于 1 时按 1 行处理 |
| `expanded` | `boolean` | `false` | 是否展开；点击时派发 `change`，在回调中回写即为受控 |
| `expandText` | `string` | `'展开更多'` | 折叠状态的按钮文案 |
| `collapseText` | `string` | `'收起'` | 展开状态的按钮文案 |
| `size` | `'mini' \| 'small' \| 'base' \| 'medium' \| 'large'` | `'medium'` | 正文字号，与 `vp-text` 同档 |
| `type` | `'default' \| 'primary' \| 'success' \| 'warning' \| 'error'` | `'default'` | 正文配色 |
| `color` | `string` | `''` | 自定义正文颜色，优先级高于 `type` |
| `align` | `'left' \| 'center' \| 'right' \| 'justify'` | `'justify'` | 正文水平对齐（`text-align`）；Android 对连续中文不支持 justify |
| `showIcon` | `boolean` | `true` | 按钮是否显示箭头图标 |
| `iconSize` | `number` | `12` | 箭头图标尺寸（px） |
| `toggleAlign` | `'left' \| 'center' \| 'right'` | `'right'` | 按钮对齐方式 |
| `toggleColor` | `string` | `''` | 按钮文字与箭头颜色，为空时使用主题色 |
| `customClass` | `string` | `''` | 根节点与正文节点附加样式类（模板中用 `custom-class`） |
| `customToggleClass` | `string` | `''` | 按钮与按钮文字附加样式类（模板中用 `custom-toggle-class`） |

## 事件

| 事件 | 参数 | 说明 |
| --- | --- | --- |
| `change` | `expanded: boolean` | 展开 / 收起时触发，受控时在回调中回写 `expanded` |

## 方法

通过组件实例调用：

| 方法 | 说明 |
| --- | --- |
| `measure()` | 重新测量文本高度；容器宽度变化（如横竖屏切换）后调用，可重新判定是否超行 |

## 插槽

无。

## 说明

- **行数判定**：组件额外渲染一份同宽、不限行的透明测量副本，测量其自然高度后换算成行数（四舍五入），超过 `lines` 即视为超行；因此展开状态下判定结论也保持不变。
- **裁剪与高度**：折叠态同时用 `max-lines` 裁行和 `max-height = lines × 行高` 保底。个别平台（如微信小程序）`text` 外层有组件包装，`max-lines` 只会影响绘制、不改变元素布局高度，所以裁剪容器额外压了 `min-height: 0`，避免 flex 子项的 `min-height: auto` 锁死高度、把「展开更多」顶到一整行之后。
- **省略号的平台差异**：官方文档写明「超出行数时，Web 默认显示省略号，App 默认直接裁切」，且「Web VDOM 和小程序的 `text` 组件暂未支持 `max-lines`」。组件在 `text` 上同时设了 `max-lines` 与 `text-overflow: ellipsis`，Web 蒸汽模式可正常省略；App 与小程序的最终表现以真机为准。
- **空白字符**：`text` 的 `white-space` 默认值不一致（App / HarmonyOS 为 `keep`，Web 为 `pre-line`），正文里含连续空格或换行时各端排版会不同，需要一致请在 `custom-class` 里显式指定 `white-space`。
- **对齐**：`align` 映射 `text-align`，默认 `justify`，只拉伸中间行；Android 端对连续中文不生效（官方已知差异），需要各端表现统一时用 `align="left"`。
- **按钮间距**：正文末行到「展开更多」的视觉间距固定（默认 10px），不随 `size` 变化——各档位的 `margin-top` 会反向补偿正文末行的半行留白。用 `custom-toggle-class` 改按钮文字的 `font-size` / `line-height` 会打破这个补偿，需要自己重设 `margin-top`。
- **行高与 size 绑定**：折叠高度按 `size` 档位的行高计算（mini 16 / small 18 / base 20 / medium 22 / large 26 px）。通过 `custom-class` 修改 `font-size` 或 `line-height` 会导致裁剪高度与判定阈值不一致，需要自定义字号时请优先使用 `size`。
- **富文本**：正文只接受字符串。需要多段不同样式时，请拆分为多个 `vp-read-more` / `vp-text`，或自行实现展开逻辑。
- **宽度**：折叠行数取决于组件可用宽度。文本、行数与字号变化时组件会自动重新测量；容器宽度变化（如横竖屏切换）后可调用实例上的 `measure()` 刷新判定。
- **隐藏容器**：在 `display:none` 的容器或未激活的 tab 中首次挂载时量不到宽度，判定会失效；容器显示后调用一次 `measure()` 即可恢复正常。
