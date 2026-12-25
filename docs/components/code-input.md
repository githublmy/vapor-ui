---
pageClass: has-phone-preview
---

# CodeInput 验证码输入

用于手机短信验证码、邀请码与支付密码的分格输入框。提供 `box`（方框）/ `underline`（底线）/ `filled`（浅底）三种外观、`gap="0"` 连体模式、圆点或自定义掩码、字符类型过滤与自动大写、聚焦闪烁光标、系统一次性验证码自动填充，并自动联动 `vp-form-item` 表单校验。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="code-input" title="CodeInput 验证码输入" />

## 基础用法

```html
<vp-code-input v-model="code" @finish="onVerify" />
```

## 外观与场景变体

```html
<!-- 4 位底线样式 -->
<vp-code-input v-model="sms" mode="underline" :length="4" :gap="14" />

<!-- 5 位字母数字自动大写（兑换码/邀请码） -->
<vp-code-input v-model="invite" mode="filled" type="alphanumeric" uppercase :length="5" />

<!-- 6 位连体支付密码掩码 -->
<vp-code-input v-model="pwd" :gap="0" mask @finish="onPay" />
```

## API

### Props

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | `string` | `''` | 输入值 |
| `length` | `number` | `6` | 格子数量（`2 ~ 12`） |
| `mode` | `'box' \| 'underline' \| 'filled'` | `'box'` | 外观模式：独立方框 / 底线 / 浅灰填充块 |
| `type` | `'number' \| 'text' \| 'alphanumeric'` | `'number'` | 字符过滤类型：纯数字 / 任意字符 / 字母数字 |
| `uppercase` | `boolean` | `false` | 是否自动转换为大写字母 |
| `mask` | `boolean` | `false` | 是否启用掩码显示 |
| `maskChar` | `string` | `''` | 自定义掩码字符（如 `'*'`），留空时默认渲染实心圆点 |
| `size` | `'small' \| 'medium' \| 'large'` | `'medium'` | 尺寸档位（`38 / 46 / 54px`） |
| `boxWidth` | `number \| string` | `''` | 自定义单格宽度 |
| `boxHeight` | `number \| string` | `''` | 自定义单格高度 |
| `fontSize` | `number \| string` | `''` | 自定义格内字符字号 |
| `gap` | `number \| string` | `8` | 格子间距；传 `0` 且为 `box` 模式时自动连体并合并相邻边线 |
| `radius` | `number \| string` | `''` | 自定义圆角（`underline` 模式无效） |
| `bold` | `boolean` | `true` | 是否加粗显示字符 |
| `cursor` | `boolean` | `true` | 当前待输入聚焦格是否显示闪烁光标 |
| `autoFocus` | `boolean` | `false` | 挂载后是否自动聚焦 |
| `disabled` | `boolean` | `false` | 是否禁用 |
| `readonly` | `boolean` | `false` | 是否只读 |
| `error` | `boolean` | `false` | 是否展示错误态红框高亮 |
| `activeColor` | `string` | `''` | 自定义聚焦格边框与光标颜色 |
| `adjustPosition` | `boolean` | `true` | 键盘弹起时是否自动上推页面 |
| `holdKeyboard` | `boolean` | `false` | 聚焦时点击页面是否保持键盘不收起 |
| `textContentType` | `string` | `'oneTimeCode'` | 系统输入语义，默认支持短信一次性验证码自动填充 |
| `customKeyboard` | `boolean` | `false` | 由外部虚拟键盘（如 `vp-number-keyboard`）接管输入，不渲染原生输入框也不拉起系统键盘 |
| `focused` | `boolean \| null` | `null` | 外部受控聚焦态（配合 `customKeyboard` 展示高亮边框与闪烁光标） |
| `customClass` | `string` | `''` | 根节点样式类 |
| `customCellClass` | `string` | `''` | 单个格子样式类 |

### Events

| 事件 | 参数 | 说明 |
| --- | --- | --- |
| `v-model` | `value: string` | 值变化同步 |
| `change` | `value: string` | 清洗后的值变化时触发 |
| `finish` | `value: string` | 填满 `length` 位时触发（同一满值不重复触发） |
| `focus` | `event` | 获得焦点时触发 |
| `blur` | `event` | 失去焦点时触发 |
| `click` | — | 点击组件容器时触发（`customKeyboard` 模式用于弹出自定义键盘） |

### Methods

| 方法 | 说明 |
| --- | --- |
| `focus()` | 聚焦并唤起软键盘 |
| `blur()` | 失焦并收起软键盘 |
| `clear()` | 清空输入值并重置 `finish` 触发状态 |

## 样式定制

| CSS 变量 | 说明 |
| --- | --- |
| `--vp-code-input-bg` / `--vp-code-input-bg-dark` | `box` 模式底色 |
| `--vp-code-input-filled-bg` / `--vp-code-input-filled-bg-dark` | `filled` 模式底色 |
| `--vp-code-input-border-color` / `--vp-code-input-border-color-dark` | 常态边框与底线色 |
| `--vp-code-input-active-color` / `--vp-code-input-active-color-dark` | 聚焦态边框色 |
| `--vp-code-input-error-color` / `--vp-code-input-error-color-dark` | 错误态边框色 |
| `--vp-code-input-color` / `--vp-code-input-color-dark` | 格内字符与默认掩码圆点颜色 |
| `--vp-code-input-cursor-color` / `--vp-code-input-cursor-color-dark` | 闪烁光标颜色 |
| `--vp-code-input-disabled-bg` / `-border` / `-color`（及 `-dark`） | 禁用态底色、边框与文字色 |

> 组件基于内置 `input`，App 端属 `uni-form` 模块。
