---
pageClass: has-phone-preview
---

# Input 输入框

单行输入框：支持左侧标签、前后缀、清除按钮、禁用 / 只读、聚焦态、四种外观与四档尺寸。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="input" title="Input 输入框" />

## 基础用法

```html
<vp-input v-model="value" placeholder="请输入内容" clearable></vp-input>
```

## 带标签与后缀

```html
<vp-input v-model="value" label="用户名" label-width="64" suffix="元"></vp-input>
```

## 前后缀图标

图标名取 `vp-icon` 的图标名：

```html
<vp-input v-model="value" prefix-icon="user" prefix="账号"></vp-input>
<vp-input v-model="value" suffix-icon="eye" clearable></vp-input>
```

## 输入类型

`type` 支持 `text` / `number` / `digit` / `idcard` / `tel` / `email` / `url` / `search` / `nickname` / `none` / `safe-password`。`number` 只允许数字，`digit` 允许小数点（Web 端自动带 `inputmode="decimal"` 小数键盘）；`none` 聚焦时不弹键盘；`safe-password` 为安全键盘，需配合 `safePassword*` 系列属性。

## 密码框

`password` 为 `true` 时输入内容以掩码显示（内置 `input` 的 `password` 属性，uni-app x 的 `type` 合法值不含 `password`）。`passwordToggle` 默认开启，显示「明文 / 密文」切换眼睛图标。

```html
<vp-input v-model="pwd" password></vp-input>
```

## 外观样式

`variant` 支持 `outlined`（描边）/ `filled`（浅灰底）/ `underline`（下划线）/ `none`（无边框、无背景、无水平内边距）。**聚焦时边框不换色**——边框颜色全程不变，聚焦反馈由原生光标承担，因此滑动页面、划过输入框都不会误亮闪烁；常态边框色可用 `themeColor` 覆盖（`variant="none"` 时不生效）。

## 属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | `string` | `''` | 绑定值 |
| `name` | `string` | `''` | 表单控件名称，随表单一同提交 |
| `type` | `string` | `'text'` | 输入类型 |
| `password` | `boolean` | `false` | 是否为密码类型（掩码显示） |
| `passwordToggle` | `boolean` | `true` | 是否显示「明文 / 密文」切换眼睛图标 |
| `placeholder` | `string` | `''` | 占位文案 |
| `placeholderStyle` | `string` | `''` | 占位文案内联样式 |
| `placeholderClass` | `string` | `''` | 占位文案样式类（外部样式类） |
| `disabled` | `boolean` | `false` | 是否禁用 |
| `readonly` | `boolean` | `false` | 是否只读：不可编辑，外观保持正常（与 `disabled` 的区别是不置灰） |
| `clearable` | `boolean` | `false` | 是否显示清除按钮（有值且非禁用 / 只读时显示） |
| `maxlength` | `number` | `-1` | 最大输入长度，`-1` 表示不限制 |
| `autoFocus` | `boolean` | `false` | 是否自动获取焦点，只在首次生效 |
| `focus` | `boolean` | `false` | 是否自动聚焦（每次变化都生效） |
| `confirmType` | `string` | `'done'` | 键盘确认按钮文案 |
| `confirmHold` | `boolean` | `false` | 点击键盘确认按钮时是否保持键盘不收起 |
| `cursor` | `number` | `-1` | 聚焦时的光标位置，`-1` 表示不指定 |
| `cursorSpacing` | `number` | `0` | 光标与键盘的距离（px） |
| `selectionStart` | `number` | `-1` | 光标起始位置，自动聚焦时有效 |
| `selectionEnd` | `number` | `-1` | 光标结束位置，自动聚焦时有效 |
| `adjustPosition` | `boolean` | `true` | 软键盘弹出时是否自动上推页面 |
| `holdKeyboard` | `boolean` | `false` | 聚焦后点击页面时是否保持键盘不收起 |
| `cursorColor` | `string` | `''` | 光标颜色，留空使用系统默认 |
| `selectionClass` | `string` | `''` | 选区背景色样式类（外部样式类） |
| `textContentType` | `string` | `''` | 文本区域语义，可选 `oneTimeCode`（一次性验证码） |
| `randomNumber` | `boolean` | `false` | `number` / `digit` / `idcard` 时数字键盘是否随机排列 |
| `controlled` | `boolean` | `false` | 是否为受控组件（内容完全受 `setData` 控制） |
| `alwaysSystem` | `boolean` | `false` | 是否强制使用系统键盘与 WebView input |
| `alwaysEmbed` | `boolean` | `false` | 是否强制 input 保持同层状态（仅 iOS） |
| `safePasswordCertPath` | `string` | `''` | 安全键盘加密公钥路径（仅包内路径） |
| `safePasswordLength` | `number` | `0` | 安全键盘输入密码长度 |
| `safePasswordTimeStamp` | `number` | `0` | 安全键盘加密时间戳 |
| `safePasswordNonce` | `string` | `''` | 安全键盘加密盐值 |
| `safePasswordSalt` | `string` | `''` | 安全键盘计算 hash 的盐值 |
| `safePasswordCustomHash` | `string` | `''` | 安全键盘计算 hash 的算法表达式 |
| `size` | `'mini' \| 'small' \| 'medium' \| 'large'` | `'medium'` | 尺寸档 |
| `variant` | `'outlined' \| 'filled' \| 'underline' \| 'none'` | `'outlined'` | 外观样式：描边 / 浅灰底 / 下划线 / 无样式 |
| `inputAlign` | `'left' \| 'center' \| 'right'` | `'left'` | 输入框内容与占位文案的水平对齐方式 |
| `label` | `string` | `''` | 左侧标签文案 |
| `labelWidth` | `number \| string` | `0` | 标签固定宽度，数字按 px，带单位原样透传；`0` 或空自适应 |
| `prefix` | `string` | `''` | 前缀文本（配合 `prefix` 插槽使用） |
| `prefixIcon` | `string` | `''` | 前缀图标名，取 `vp-icon` 的图标名 |
| `suffix` | `string` | `''` | 后缀文本（配合 `suffix` 插槽使用） |
| `suffixIcon` | `string` | `''` | 后缀图标名，取 `vp-icon` 的图标名 |
| `themeColor` | `string` | `''` | 常态边框颜色，留空使用默认边框色；聚焦时不换色（`variant="none"` 时不生效） |
| `customClass` | `string` | `''` | 根节点样式类 |
| `customInputClass` | `string` | `''` | 输入框样式类 |
| `customLabelClass` | `string` | `''` | 标签样式类 |
| `customPrefixClass` | `string` | `''` | 前缀样式类 |
| `customSuffixClass` | `string` | `''` | 后缀样式类 |
| `customClearClass` | `string` | `''` | 清除按钮样式类 |

## 事件

| 事件 | 说明 | 参数 |
| --- | --- | --- |
| `change` | 值变化（每次输入 / 清除触发，与 `v-model` 同步） | `value: string` |
| `input` | 输入时触发 | `UniInputEvent` |
| `focus` | 获得焦点 | `UniInputFocusEvent` |
| `blur` | 失去焦点 | `UniInputBlurEvent` |
| `confirm` | 点击键盘确认按钮 | `UniInputConfirmEvent` |
| `keyboardheightchange` | 键盘高度变化（弹出 / 收起），`event.detail = { height, duration }` | `UniInputKeyboardHeightChangeEvent` |
| `clear` | 点击清除按钮 | - |

> 组件的 `change` 与原生 `input` 的 `change` 语义不同：原生 `change` 仅在失焦（或确认）时触发，本组件的 `change` 每次输入即触发，便于不使用 `v-model` 时同步取到最新值。

## 插槽

`prefix`（输入框左侧内容）、`suffix`（输入框右侧内容）。

## 组件方法

通过 ref 调用：`focus()`（获取焦点）、`blur()`（失去焦点）、`clear()`（清空输入值）。

## 说明

- **清除按钮与前后缀图标**：清除图标（圆形 `close-circle-fill` 字形）、密码显隐图标与前后缀图标都由 `vp-icon` 渲染，配色走图标的信息色（`--vp-icon-info-color`），不再单独提供 `--vp-input-clear-color` 变量。
- **图标尺寸**：跟随 `size` 档位（前后缀与密码显隐图标 15 / 17 / 19 / 22，圆形清除图标 13 / 15 / 17 / 20，实心圆视觉体量更大，故比同档图标小 2px），比同档文字略大一档。
- **只读实现**：内置 `input` 没有 `readonly` 属性，组件以 `disabled` 实现只读，因此只读态下部分平台仍可能把文字显示为系统禁用色。
- **聚焦态时机**：聚焦态只由原生 `focus` / `blur` 事件驱动。由于聚焦不再改变边框颜色，App 端该事件约 190ms 的派发延迟不再影响视觉反馈。
- **基座依赖**：输入框基于内置 `input` 组件，App 端属 `uni-form` 模块。若提示「uni-form 模块不存在」，需重新制作包含 `uni-form` 的自定义调试基座。
