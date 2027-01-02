---
pageClass: has-phone-preview
---

# Code 验证码倒计时

短信、邮箱验证码的「获取验证码」按钮与倒计时状态机。内置「待获取 → 发送中 → 倒计时 → 重新获取」四态自动流转，支持异步 `beforeSend` 前置拦截、切页与刷新后保留倒计时、四种按钮外观、嵌入 `vp-input` 后缀的分隔线形态，以及默认插槽完全自定义 UI。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="code" title="Code 验证码倒计时" />

## 基础用法

点击后自动开始倒计时，结束后文案变为「重新获取」：

```html
<vp-code :seconds="60" />
```

## 外观与尺寸

`variant` 支持 `text` / `plain` / `soft` / `solid`，`type` 支持五档语义色，`size` 支持四档尺寸：

```html
<vp-code variant="soft" />
<vp-code variant="solid" type="warning" size="large" round />
```

## 异步前置拦截

`beforeSend` 返回 `false`、`Promise<false>` 或 reject 时不会启动倒计时。执行期间按钮进入「发送中」状态且不可重复点击，适合「先校验手机号、再请求短信接口」的场景：

```html
<vp-input v-model="phone" placeholder="请输入手机号">
  <template #suffix>
    <vp-code show-divider :before-send="sendSms" />
  </template>
</vp-input>
```

```ts
async function sendSms() : Promise<boolean> {
  if (!/^1\d{10}$/.test(phone.value)) {
    toast.show('请输入正确的手机号')
    return false
  }
  await request.post('/sms/send', { phone: phone.value })
  return true
}
```

## 切页保留倒计时

开启 `keepRunning` 后，倒计时截止时间会按 `uniqueKey` 持久化到本地存储。切换页面、刷新或重新进入页面时自动恢复剩余时间，避免用户通过刷新绕过冷却限制。不同业务场景使用不同的 `uniqueKey`：

```html
<vp-code keep-running unique-key="login" />
<vp-code keep-running unique-key="reset-password" />
```

## 手动控制

`autoStart` 设为 `false` 后，点击仅派发 `click` 事件，由业务在接口成功后调用 `start()`：

```html
<vp-code ref="codeRef" :auto-start="false" @click="onClick" />
```

```ts
import type { CodeInstance } from '@/uni_modules/vapor-ui/components/vp-code/types'

const codeRef = ref<CodeInstance | null>(null)

async function onClick() {
  await sendSms()
  codeRef.value?.start()
}
```

## 自定义文案

`changeText` 支持 `{seconds}` 或 `X` 占位符：

```html
<vp-code start-text="发送邮件验证码" change-text="X 秒后可重发" end-text="再次发送" />
```

## 自定义插槽

默认插槽透传 `status`、`seconds`、`text`、`canGetCode`、`disabled`、`loading`：

```html
<vp-code :seconds="60">
  <template #default="{ text, canGetCode }">
    <text :class="canGetCode ? 'on' : 'off'">{{ text }}</text>
  </template>
</vp-code>
```

## API

### Props

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `seconds` | `number` | `60` | 倒计时总秒数（`1 ~ 86400`） |
| `startText` | `string` | `''` | 待获取文案，留空取国际化词条 |
| `changeText` | `string` | `''` | 倒计时文案模板，支持 `{seconds}` / `X` 占位符 |
| `endText` | `string` | `''` | 倒计时结束后的重新获取文案 |
| `loadingText` | `string` | `''` | 异步发送中文案 |
| `variant` | `'text' \| 'plain' \| 'soft' \| 'solid'` | `'text'` | 按钮外观 |
| `type` | `'primary' \| 'success' \| 'warning' \| 'danger' \| 'info'` | `'primary'` | 语义配色 |
| `size` | `'mini' \| 'small' \| 'medium' \| 'large'` | `'medium'` | 尺寸档位 |
| `round` | `boolean` | `false` | 胶囊圆角（`text` 变体无效） |
| `block` | `boolean` | `false` | 撑满父容器宽度 |
| `showDivider` | `boolean` | `false` | 左侧显示竖向分隔线，嵌入 `vp-input` 后缀时使用 |
| `disabled` | `boolean` | `false` | 是否禁用 |
| `loading` | `boolean` | `false` | 外部受控加载态 |
| `autoStart` | `boolean` | `true` | 通过 `beforeSend` 后是否自动开始倒计时 |
| `keepRunning` | `boolean` | `false` | 是否持久化截止时间，切页与刷新后恢复倒计时 |
| `uniqueKey` | `string` | `'default'` | 持久化唯一标识，区分不同业务场景 |
| `beforeSend` | `() => boolean \| void \| Promise<boolean \| void>` | `null` | 发送前钩子，返回 `false` 或 reject 时取消 |
| `hover` | `boolean` | `true` | 是否启用按压态 |
| `hoverStayTime` | `number` | `60` | 松手后按压态保持时长（ms） |
| `customClass` / `customTextClass` | `string` | `''` | 根节点 / 文案样式类 |

### Events

| 事件 | 参数 | 说明 |
| --- | --- | --- |
| `click` | `event` | 可获取状态下被点击时触发 |
| `start` | — | 倒计时启动时触发 |
| `change` | `seconds: number` | 剩余秒数变化时触发 |
| `end` | — | 倒计时自然结束时触发 |
| `status-change` | `status: CodeStatus` | 状态流转时触发（`idle` / `loading` / `counting` / `reacquire`） |

### Methods

| 方法 | 说明 |
| --- | --- |
| `start(seconds?)` | 启动倒计时，可传入临时秒数；已在倒计时中返回 `false` |
| `reset()` | 重置为待获取状态并清除持久化记录 |
| `pause()` / `resume()` | 暂停 / 恢复倒计时 |
| `getRemain()` | 获取当前剩余秒数 |
| `getCanGetCode()` | 当前是否允许获取验证码 |
| `getStatus()` | 获取当前状态 |

### 插槽

`default`（作用域 props：`status` / `seconds` / `text` / `canGetCode` / `disabled` / `loading`）。

## 样式定制

`<type>` 取 `primary` / `success` / `warning` / `danger` / `info`，深色模式变量追加 `-dark` 后缀：

| CSS 变量 | 说明 |
| --- | --- |
| `--vp-code-<type>-text` | `text` / `plain` / `soft` 变体文字色 |
| `--vp-code-<type>-bg` | `solid` 变体底色 |
| `--vp-code-<type>-soft-bg` | `soft` 变体底色 |
| `--vp-code-<type>-border` | `plain` 变体描边色 |
| `--vp-code-divider-color` | `showDivider` 分隔线颜色 |
