---
pageClass: has-phone-preview
---

# LineProgress 线性进度

线性进度条：以条形展示 0-100 的进度，支持高度、进度色与轨道色定制，可选在右侧显示百分比。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="line-progress" title="LineProgress 线性进度" />

## 基础用法

```html
<vp-line-progress :percentage="40" />
```

进度值为 `number`，不传默认 `0`；低于 `0` 或非数字按 `0` 处理，高于 `100` 按 `100` 处理。

## 高度

`height` 控制进度条高度，数字与纯数字字符串按 `px` 处理，带单位的字符串（如 `8rpx`）原样使用：

```html
<vp-line-progress :percentage="60" :height="4" />
<vp-line-progress :percentage="60" :height="8" />
<vp-line-progress :percentage="60" :height="12" />
```

## 自定义颜色

`color` 定制进度条颜色，`track-color` 定制轨道颜色，均留空时走组件库主题色：

```html
<vp-line-progress :percentage="55" color="#19be6b" track-color="#e8f8ef" />
```

## 隐藏百分比

`show-text` 传 `false` 时只保留进度条：

```html
<vp-line-progress :percentage="45" :show-text="false" />
```

## 属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `percentage` | `number` | `0` | 进度百分比，取值 0-100，超出自动收敛 |
| `height` | `number \| string` | `6` | 进度条高度，数字按 px 处理，也可传带单位值 |
| `strokeWidth` | `number \| string` | `''` | 进度条线宽（`height` 的同义别名，与 `vp-circle-progress` 对齐）；传入有效值时优先于 `height` |
| `color` | `string` | `''` | 进度条颜色，留空使用组件库主题色 |
| `trackColor` | `string` | `''` | 轨道颜色，留空使用组件库默认色 |
| `showText` | `boolean` | `true` | 是否在右侧显示百分比或默认插槽 |
| `customClass` | `string` | `''` | 根节点样式类 |
| `customTextClass` | `string` | `''` | 右侧百分比文字样式类 |

## 插槽

| 插槽 | 作用域参数 | 说明 |
| --- | --- | --- |
| `default` | `{ percentage: number }` | 自定义右侧进度内容（`showText` 为 `true` 时生效） |

## 主题变量

| 变量 | 说明 |
| --- | --- |
| `--vp-line-progress-color` | 进度条颜色 |
| `--vp-line-progress-track` | 轨道颜色 |
| `--vp-line-progress-text` | 右侧百分比文字颜色 |

深色模式对应 `--vp-line-progress-color-dark` / `--vp-line-progress-track-dark` / `--vp-line-progress-text-dark`。

## 说明

- **结构**：根节点横向排列「轨道 + 百分比文字」，轨道占满剩余宽度，填充条按 `percentage` 设置宽度百分比，两端均为胶囊圆角。
- **动画**：填充条的 `width` 声明了 160ms 过渡，进度变化时平滑推进。与环形不同，线性进度的宽度插值本身就是正确的中间态，因此大跳变也可以安全补间。
- **尺寸走内联样式**：高度、填充宽度随属性变化，统一用内联样式写入。
- **颜色定制**：`color` / `trackColor` 以内联样式写入，优先级高于 CSS 变量；未指定时回落到 `--vp-line-progress-*` 变量。
