---
pageClass: has-phone-preview
---

# Captcha 图形验证码

基于 Canvas 2D 的图形验证码。支持本地生成字母数字字符、算术题两种验证码（默认剔除易混淆字符 `0/O/o/1/I/l`），也支持展示服务端下发的验证码图片。字符带随机旋转、贝塞尔干扰线与噪点，浅深色自动重绘，点击即可刷新。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="captcha" title="Captcha 图形验证码" />

## 基础用法

通过 `ref` 调用 `validate()` 校验用户输入，校验失败时调用 `refresh()` 换一张：

```html
<vp-input v-model="input" placeholder="请输入图形验证码" />
<vp-captcha ref="captchaRef" />
```

```ts
import type { CaptchaInstance } from '@/uni_modules/vapor-ui/components/vp-captcha/types'

const captchaRef = ref<CaptchaInstance | null>(null)

function submit() {
  if (!captchaRef.value?.validate(input.value)) {
    captchaRef.value?.refresh()
    return
  }
}
```

> 本地验证码的答案保存在前端，仅适合防误操作与轻量防刷。涉及安全的场景请使用服务端图片模式，由服务端生成并校验。

## 嵌入输入框后缀

`size="small"` 的高度与 `vp-input` 对齐，可直接放入后缀插槽：

```html
<vp-input v-model="code" placeholder="验证码">
  <template #suffix>
    <vp-captcha size="small" :length="5" char-type="upper" />
  </template>
</vp-input>
```

## 算术题

`mode="math"` 生成加、减、乘算术题，答案恒为非负整数：

```html
<vp-captcha ref="mathRef" mode="math" size="large" />
```

## 难度与字符集

`difficulty` 控制干扰线、噪点与字符旋转幅度；`charType` 与 `charset` 控制候选字符：

```html
<vp-captcha difficulty="easy" char-type="number" />
<vp-captcha difficulty="hard" :length="5" />
<vp-captcha charset="ABCDEF123456" />
```

## 自动过期

设置 `expireSeconds` 后，超时自动展示过期遮罩并派发 `expire` 事件，`validate()` 在过期后恒返回 `false`，点击刷新后恢复：

```html
<vp-captcha :expire-seconds="120" @expire="onExpire" />
```

## 服务端图片模式

传入 `src`（URL 或 Base64）后自动切换为图片模式，点击时只派发 `refresh` 事件，由业务换一张新图。加载失败展示重试遮罩：

```html
<vp-captcha :src="captchaUrl" :width="132" :height="44" @refresh="reloadCaptcha" />
```

## API

### Props

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `mode` | `'alphanumeric' \| 'math' \| 'image'` | `'alphanumeric'` | 验证码模式，传入 `src` 时自动切换为 `image` |
| `value` | `string` | `''` | 字符模式固定文本，留空随机生成 |
| `src` | `string` | `''` | 服务端图片地址或 Base64 |
| `length` | `number` | `4` | 字符长度（`2 ~ 8`） |
| `charType` | `'mixed' \| 'number' \| 'letter' \| 'upper' \| 'lower'` | `'mixed'` | 字符类型 |
| `charset` | `string` | `''` | 自定义候选字符集，优先于 `charType` |
| `difficulty` | `'easy' \| 'medium' \| 'hard'` | `'medium'` | 干扰难度 |
| `interferenceLines` / `interferenceDots` | `number` | `-1` | 显式干扰线 / 噪点数量，`-1` 跟随 `difficulty` |
| `size` | `'small' \| 'medium' \| 'large'` | `'medium'` | 尺寸档位（`92×32` / `112×36` / `132×44`） |
| `width` / `height` | `number \| string` | `''` | 自定义宽高，留空跟随 `size` |
| `bgColor` | `string` | `''` | 背景色，留空随主题自适应 |
| `radius` | `number \| string` | `6` | 圆角 |
| `bordered` | `boolean` | `true` | 是否显示边框 |
| `ignoreCase` | `boolean` | `true` | 校验是否忽略大小写 |
| `clickToRefresh` | `boolean` | `true` | 点击是否刷新 |
| `cooldown` | `number` | `300` | 点击刷新防抖间隔（ms） |
| `showRefreshIcon` | `boolean` | `false` | 右下角显示迷你刷新角标 |
| `expireSeconds` | `number` | `0` | 自动过期秒数，`0` 为不过期 |
| `status` | `'active' \| 'loading' \| 'expired' \| 'error'` | `'active'` | 外部受控状态 |
| `disabled` | `boolean` | `false` | 禁用点击刷新 |
| `customClass` | `string` | `''` | 根节点样式类 |

### Events

| 事件 | 参数 | 说明 |
| --- | --- | --- |
| `change` | `{ code, displayText, mode }` | 验证码生成或变更 |
| `refresh` | `{ code, displayText, mode }` | 点击或调用 `refresh()` 刷新 |
| `expire` | — | 到达 `expireSeconds` 自动过期 |
| `error` | `event` | 服务端图片加载失败 |
| `click` | `event` | 点击容器 |

### Methods

| 方法 | 说明 |
| --- | --- |
| `refresh()` | 重新生成验证码并返回新答案（图片模式返回空串） |
| `validate(input)` | 校验输入是否匹配当前验证码（图片模式恒为 `false`） |
| `getCode()` | 获取当前标准答案 |
| `getDisplayText()` | 获取图形上显示的文案 |
| `toDataURL(type?, quality?)` | 导出图形 Base64 |

### 插槽

`status`：自定义 `loading` / `expired` / `error` 状态遮罩内容。

## 样式定制

| CSS 变量 | 说明 |
| --- | --- |
| `--vp-captcha-bg` / `-dark` | 容器底色 |
| `--vp-captcha-border` / `-dark` | 边框色 |
| `--vp-captcha-overlay-bg` / `-dark` | 状态遮罩底色 |
| `--vp-captcha-overlay-text` / `-dark` | 状态遮罩文字色 |
