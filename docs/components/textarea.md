---
pageClass: has-phone-preview
---

# Textarea 文本域

多行输入框：支持字数统计、长度限制、自动增高、禁用 / 只读、四种外观与四档尺寸。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="textarea" title="Textarea 文本域" />

## 基础用法

```html
<vp-textarea v-model="value" placeholder="请输入内容"></vp-textarea>
```

## 字数统计与长度限制

`maxlength` 限制最大输入长度（`-1` 不限制），`showCount` 显示计数。有上限时显示「当前/上限」，无上限只显示当前字数；超出上限（如粘贴 / 程序化赋值绕过原生限制）时计数字标红。

```html
<vp-textarea v-model="value" :maxlength="20" show-count></vp-textarea>
<vp-textarea v-model="value" show-count></vp-textarea>
```

## 自动增高

`autoHeight` 为 `true` 时输入框随内容增高，固定 `height` 不生效，用 `minHeight` / `maxHeight` 控制范围：

```html
<vp-textarea v-model="value" auto-height></vp-textarea>
<vp-textarea v-model="value" auto-height :min-height="60" :max-height="140"></vp-textarea>
```

## 外观样式

`variant` 支持 `outlined`（描边）/ `filled`（浅灰底）/ `underline`（下划线）/ `none`（无边框、无背景、无内边距）。**聚焦时边框不换色**，常态边框色可用 `themeColor` 覆盖（`variant="none"` 时不生效）。

## 属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | `string` | `''` | 绑定值 |
| `placeholder` | `string` | `''` | 占位文案 |
| `maxlength` | `number` | `-1` | 最大输入长度，`-1` 表示不限制 |
| `showCount` | `boolean` | `false` | 是否显示字数统计 |
| `disabled` | `boolean` | `false` | 是否禁用 |
| `readonly` | `boolean` | `false` | 是否只读：不可编辑，外观保持正常（与 `disabled` 的区别是不置灰） |
| `focus` | `boolean` | `false` | 是否自动聚焦 |
| `autoHeight` | `boolean` | `false` | 是否自动增高，设置后固定 `height` 不生效 |
| `height` | `number \| string` | `0` | 固定高度（非自动增高）；数字按 px，带单位原样透传；`0` 按 `size` 档位默认（约 3 行） |
| `minHeight` | `number \| string` | `0` | 自动增高时的最小高度；`0` 按 `size` 档位默认（约 2 行） |
| `maxHeight` | `number \| string` | `0` | 自动增高时的最大高度；`0` 不限制 |
| `confirmType` | `string` | `'return'` | 键盘确认按钮文案 |
| `cursorColor` | `string` | `''` | 光标颜色，留空使用系统默认 |
| `cursorSpacing` | `number` | `0` | 光标与键盘的距离，单位 px |
| `adjustPosition` | `boolean` | `true` | 软键盘弹出时是否自动上推页面 |
| `size` | `'mini' \| 'small' \| 'medium' \| 'large'` | `'medium'` | 尺寸档 |
| `variant` | `'outlined' \| 'filled' \| 'underline' \| 'none'` | `'outlined'` | 外观样式：描边 / 浅灰底 / 下划线 / 无样式 |
| `themeColor` | `string` | `''` | 常态边框颜色，留空使用默认边框色；聚焦时不换色（`variant="none"` 时不生效） |
| `customClass` | `string` | `''` | 根节点样式类 |
| `customInputClass` | `string` | `''` | 输入框样式类 |
| `customCountClass` | `string` | `''` | 字数统计样式类 |

## 事件

| 事件 | 说明 | 参数 |
| --- | --- | --- |
| `change` | 值变化（每次输入触发，与 `v-model` 同步） | `value: string` |
| `input` | 输入时触发 | `UniInputEvent` |
| `focus` | 获得焦点 | `UniTextareaFocusEvent` |
| `blur` | 失去焦点 | `UniTextareaBlurEvent` |
| `confirm` | 点击键盘确认按钮 | `UniInputConfirmEvent` |
| `linechange` | 输入框行数变化 | `UniTextareaLineChangeEvent` |
| `keyboardheightchange` | 键盘高度变化 | `UniInputKeyboardHeightChangeEvent` |

## 组件方法

通过 ref 调用：`focus()`（获取焦点）、`blur()`（失去焦点）。

## 说明

- **字数统计**：由 `v-model` 绑定值的长度驱动，粘贴、清空、程序化赋值都会计入，不依赖键盘事件；`maxlength` 由原生 `textarea` 拦截，超出上限仅出现在程序化赋值的场景。
- **只读实现**：内置 `textarea` 没有 `readonly` 属性，组件以 `disabled` 实现只读，因此只读态下部分平台仍可能把文字显示为系统禁用色。
- **基座依赖**：多行输入框基于内置 `textarea` 组件，App 端属 `uni-form` 模块。若提示「uni-form 模块不存在」，需重新制作包含 `uni-form` 的自定义调试基座。
