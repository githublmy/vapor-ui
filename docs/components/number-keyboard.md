---
pageClass: has-phone-preview
---

# NumberKeyboard 安全数字键盘

虚拟数字键盘组件，适用于支付密码、验证码、金额与身份证号输入，避免系统软键盘弹出顶起页面布局；提供 3 列经典（`default`）与 4 列右侧大动作栏（`custom`）双主题、打开随机乱序防窥、长按连续退格、小数位数限制，可与 `vp-code-input` 无缝联动。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="number-keyboard" title="NumberKeyboard 安全数字键盘" />

## 联动 `vp-code-input`（支付密码场景）

在 `vp-code-input` 上开启 `custom-keyboard` 并绑定 `:focused="showKeyboard"`，即可全程由安全数字键盘接管输入而不拉起系统键盘。

```html
<vp-code-input
  v-model="pin"
  :length="6"
  mask
  custom-keyboard
  :focused="showKeyboard"
  @click="showKeyboard = true"
  @finish="onFinish"
/>

<vp-number-keyboard
  v-model="pin"
  v-model:show="showKeyboard"
  :maxlength="6"
  random-key-order
  show-security
  title="安全数字键盘"
/>
```

## 支付金额键盘（`custom` 主题）

```html
<vp-number-keyboard
  v-model="amount"
  v-model:show="showAmount"
  theme="custom"
  mode="digit"
  :extra-key="['00', '.']"
  :decimal-limit="2"
  close-button-text="确认"
  @confirm="onPay"
/>
```

## API

### Props

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model:show` | `boolean` | `false` | 键盘显隐状态 |
| `v-model` | `string` | `''` | 绑定的输入字符串值 |
| `theme` | `'default' \| 'custom'` | `'default'` | 布局主题：3 列经典 / 4 列带右侧大删除与确认键 |
| `mode` | `'number' \| 'digit' \| 'idcard'` | `'number'` | 输入预设：纯数字 / 小数金额（防多小数点与多前导零）/ 身份证（含 `X` 防重复） |
| `extraKey` | `string \| string[] \| null` | `null` | 自定义扩展键（最多 2 项，如 `'.'`、`'X'`、`['00', '.']`）；不传时随 `mode` 自动推导 |
| `title` | `string` | `''` | 顶栏标题文案 |
| `showSecurity` | `boolean` | `false` | 顶栏标题左侧是否展示安全盾牌图标 |
| `showHeader` | `boolean \| null` | `null` | 是否展示顶栏；未传时 `default` 主题自动显示，`custom` 主题仅在有标题/安全图标/插槽时显示 |
| `closeButtonText` | `string` | 语言包默认 | 顶栏完成文案（`custom` 主题下作为右侧大确认键文案） |
| `showCloseButton` | `boolean` | `true` | 顶栏右侧是否显示完成按钮（`default` 主题生效） |
| `showDeleteKey` | `boolean` | `true` | 是否显示退格删除键（支持长按连续删除） |
| `deleteButtonText` | `string` | `''` | 自定义删除键文字，留空显示退格图标 |
| `randomKeyOrder` | `boolean` | `false` | 每次弹出键盘是否随机打乱 `0 ~ 9` 键位 |
| `maxlength` | `number` | `0` | 最大输入长度（`0` 不限制） |
| `decimalLimit` | `number` | `-1` | 小数位数上限（`-1` 不限制，金额场景推荐 `2`） |
| `mask` | `boolean` | `false` | 是否显示半透明背景遮罩 |
| `maskClosable` | `boolean` | `true` | 开启遮罩时点击遮罩是否自动收起 |
| `closeOnConfirm` | `boolean` | `true` | 点击确认/完成按钮后是否自动收起键盘 |
| `vibrate` | `boolean` | `false` | 按键时是否触发轻震动反馈 |
| `safeAreaInsetBottom` | `boolean` | `true` | 是否自动适配底部手势条安全区 |
| `confirmColor` | `string` | `''` | `custom` 主题右侧确认键自定义背景色 |
| `confirmDisabled` | `boolean` | `false` | `custom` 主题右侧确认键是否禁用 |
| `confirmLoading` | `boolean` | `false` | `custom` 主题右侧确认键是否显示加载态 |
| `zIndex` | `number` | `9250` | 层级（默认高于 `vp-popup` 9200，支持在弹窗内拉起） |
| `customClass` | `string` | `''` | 根节点外部样式类 |

### Events

| 事件 | 参数 | 说明 |
| --- | --- | --- |
| `update:show` | `visible: boolean` | 显隐变化同步 |
| `update:modelValue` | `value: string` | 输入值变化同步 |
| `input` | `key: string` | 按下有效字符键时触发 |
| `delete` | — | 点击或长按删除键时触发 |
| `confirm` | `value: string` | 点击完成/确认键时触发 |
| `close` | — | 收起键盘时触发 |
| `show` / `hide` | — | 弹起 / 退场完成时触发 |

### Slots

| 插槽 | 说明 |
| --- | --- |
| `title` | 自定义顶栏标题区 |
| `extra-left` | 自定义顶栏左侧区域 |

### 方法（ref）

| 方法 | 说明 |
| --- | --- |
| `close()` | 收起键盘 |
| `shuffle()` | 手动重新打乱数字键排列 |
