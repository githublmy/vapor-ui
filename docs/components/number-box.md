---
pageClass: has-phone-preview
---

# NumberBox 数字输入框

带加减按钮的数字输入框：支持 `v-model` 双向绑定、范围约束、整数与小数步长、显示精度与输入宽度，禁用态与四档尺寸。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="number-box" title="NumberBox 数字输入框" />

## 基础用法

用 `v-model` 绑定数值，加减按钮或手动输入都会同步更新：

```html
<vp-number-box v-model="count" />
```

不传 `v-model` 时可用 `value` 指定初始值；两者同时传入以 `v-model` 为准。

## 范围（min / max）

`min` 默认 0；`max` 不传即无上限，只在显式传入时才按上限收敛。到边界后对应按钮置灰，继续点击不派发变更。

```html
<vp-number-box v-model="count" :min="5" :max="20" />
```

手动输入的值在派发与失焦时都会收敛到 `[min, max]`：例如 `max=20` 时输入 100，父组件拿到的是 20。输入过程中显示保留原文便于继续编辑，失焦后显示收敛到边界。

## 步长（step）

`step` 支持整数与小数。小数步长按 `10^n` 在整数域增减，不会累加出 `0.30000000000000004` 这样的浮点尾差：

```html
<vp-number-box v-model="count" :step="5" :min="0" :max="20" />
<vp-number-box v-model="price" :step="0.1" :min="0" :max="2" />
```

## 显示小数位（precision）

不传或传 `-1` 时，`precision` 跟随 `step` 的小数位（`step=0.1` 显示 1 位）。价格等场景可单独指定：

```html
<vp-number-box v-model="price" :step="1" :precision="2" />
```

- 传值小于 `step` 的小数位时，自动按 `step` 精度显示，避免把真实值截断；
- 传入值会取整并夹到 `0 ~ 100`，防止 `toFixed` 超限；
- 显示精度大于 0 时输入框自动切到 `digit` 键盘。

## 输入框宽度（inputWidth）

数字按 px 处理，带单位字符串原样透传；不传或传 0 时用尺寸档默认宽度：

```html
<vp-number-box v-model="count" :input-width="48" />
<vp-number-box v-model="count" input-width="25%" />
```

## 禁用与尺寸

`disabled` 下输入框与加减按钮都不可操作。`size` 支持 `mini` / `small` / `medium` / `large` 四档：

```html
<vp-number-box :value="5" disabled />
<vp-number-box v-model="count" size="large" />
```

## 属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | `number` | — | 绑定值；留空时回退到 `value` |
| `value` | `number` | `1` | 非 `v-model` 场景的初始值 |
| `min` | `number` | `0` | 最小值 |
| `max` | `number` | 无上限 | 最大值；不传时不设上限 |
| `step` | `number` | `1` | 每次点击加 / 减的步长，支持小数 |
| `disabled` | `boolean` | `false` | 是否禁用 |
| `size` | `'mini' \| 'small' \| 'medium' \| 'large'` | `'medium'` | 尺寸档 |
| `precision` | `number` | `-1` | 显示小数位；`-1` 表示跟随 `step` |
| `inputWidth` | `number \| string` | `0` | 输入框宽度；数字按 px，带单位字符串原样透传；0 用档位默认宽度 |
| `customClass` | `string` | `''` | 根节点样式类 |
| `customBtnClass` | `string` | `''` | 加减按钮样式类（两个按钮同时生效） |
| `customInputClass` | `string` | `''` | 输入框样式类 |
| `customIconClass` | `string` | `''` | 加减按钮内部图标样式类 |

## 事件

| 事件 | 说明 | 参数 |
| --- | --- | --- |
| `update:modelValue` | 绑定值变化时触发（v-model） | `value: number` |
| `change` | 值确认变化时触发（失焦或按钮确认） | `value: number` |
| `focus` | 输入框聚焦 | `event: UniInputFocusEvent` |
| `blur` | 输入框失焦 | `event: UniInputBlurEvent` |

## 说明

- **输入实时同步**：聚焦输入合法数字时即时派发 `update:modelValue`，父组件无需等失焦即可读到新值；派发值按 `[min, max]` 收敛并按显示精度归一化，因此始终拿到合法范围内的数字。
- **中间态保留**：`-`、`1.`、空串等输入中间态只在显示层保留、不派发，聚焦期间不会被反向回写打断；失焦时统一收敛并按精度格式化。
- **change 时机**：`change` 只在失焦或加减按钮确认时派发，不会随逐字输入刷屏；`update:modelValue` 则在输入过程中实时派发。
- **按钮边界**：到上限或下限后对应按钮置灰，点击不再派发变更；禁用态下加减按钮都不响应。
- **图标配色**：加减图标走 `vp-icon` 的 `type` 配色通道，到边界或禁用时转 `info` 灰，与按钮底色的禁用态一起给出反馈。
- **Web 端点击**：Web 端按钮用 `pointerdown` 触发，规避部分浏览器版本下 `click` 延迟；App 与小程序端走 `click`。
