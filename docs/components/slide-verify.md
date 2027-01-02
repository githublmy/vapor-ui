---
pageClass: has-phone-preview
---

# SlideVerify 滑动验证

人机行为验证组件，提供「拼图滑块」与「滑动解锁条」两种模式，支持内嵌与居中弹窗两种形态。内置 6 套零依赖 Canvas 2D 矢量场景底图，开箱即用；也可传入业务图片，或接入服务端下发的「带缺口背景图 + 拼图块」双图。拖动过程中采集耗时与行为轨迹，并通过 `verify` 回调对接服务端风控。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="slide-verify" title="SlideVerify 滑动验证" />

## 拼图滑块

默认 `mode="puzzle"`：拖动底部滑块，将拼图块对齐背景缺口。误差在 `tolerance` 内视为通过，失败时抖动回弹并自动刷新图案：

```html
<vp-slide-verify v-model="verified" @success="onSuccess" @fail="onFail" />
```

## 滑动解锁条

`mode="bar"` 仅保留轨道，滑块拖到尽头即通过，适合轻量防误触场景：

```html
<vp-slide-verify v-model="unlocked" mode="bar" />
```

## 弹窗形态

`popup` 开启后基于 `vp-popup` 居中弹出，配合 `v-model:show` 控制显隐。验证通过后默认自动关闭（`closeOnSuccess`，延迟 `closeDelay`）：

```html
<vp-button @click="show = true">点击验证</vp-button>
<vp-slide-verify v-model:show="show" v-model="verified" popup @success="submitLogin" />
```

## 服务端校验

传入 `verify` 回调后，组件不再做本地判定，而是把拖拽结果交给业务：

```html
<vp-slide-verify :verify="serverVerify" />
```

```ts
async function serverVerify(payload : SlideVerifyResultPayload) {
  const res = await request.post('/captcha/verify', {
    ratio: payload.ratio,
    offsetX: payload.offsetX,
    duration: payload.duration,
    trail: payload.trail
  })
  return { pass: res.data.ok, message: res.data.ok ? '' : '请重试' }
}
```

`payload` 中的 `ratio`（0 ~ 1）为归一化滑动比例，服务端可按自己生成的缺口位置还原判定；`trail` 与 `yVariance` 可用于识别机器人轨迹。

## 自定义图片与服务端双图

```html
<!-- 单张 / 多张背景图（刷新时随机轮换），图片加载失败自动回退内置场景 -->
<vp-slide-verify image="/static/captcha.jpg" />
<vp-slide-verify :images="imageList" />

<!-- 服务端下发带缺口底图与拼图块，puzzleY 为拼图块纵坐标 -->
<vp-slide-verify
  :server-bg-image="bgUrl"
  :server-puzzle-image="pieceUrl"
  :puzzle-y="52"
  :server-piece-width="48"
  :server-piece-height="48"
  :verify="serverVerify"
  @refresh="loadNewPuzzle"
/>
```

服务端双图模式下点击刷新或失败自动刷新时仅派发 `refresh` 事件，由业务重新拉取图片。

## 防瞬移轨迹检查

`checkTrail` 开启后，本地校验额外要求耗时不低于 `minDuration` 且轨迹采样点不少于 3 个：

```html
<vp-slide-verify check-trail :min-duration="200" />
```

## API

### Props

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | `boolean` | `false` | 是否已验证通过 |
| `mode` | `'puzzle' \| 'bar'` | `'puzzle'` | 验证模式 |
| `popup` | `boolean` | `false` | 是否使用居中弹窗形态 |
| `show` | `boolean` | `false` | 弹窗显隐（`v-model:show`） |
| `title` | `string` | `''` | 弹窗标题，留空取国际化词条 |
| `overlayClosable` | `boolean` | `true` | 点击遮罩是否关闭弹窗 |
| `closeOnSuccess` | `boolean` | `true` | 弹窗模式下通过后是否自动关闭 |
| `closeDelay` | `number` | `550` | 自动关闭延迟（ms） |
| `width` | `number \| string` | `''` | 组件宽度，留空自适应父容器（弹窗默认 `316px`） |
| `stageHeight` | `number` | `156` | 拼图舞台高度（`110 ~ 300`） |
| `pieceSize` | `number` | `44` | 拼图块主体边长 |
| `barHeight` | `number` | `44` | 滑动轨道高度（`34 ~ 64`） |
| `radius` | `number \| string` | `8` | 圆角 |
| `image` / `images` | `string` / `string[]` | `''` / `[]` | 自定义背景图 / 图片池 |
| `serverBgImage` / `serverPuzzleImage` | `string` | `''` | 服务端双图模式的底图与拼图块图 |
| `puzzleY` | `number` | `0` | 服务端拼图块纵坐标 |
| `serverPieceWidth` / `serverPieceHeight` | `number` | `0` | 服务端拼图块显示尺寸，留空取 `pieceSize` |
| `tolerance` | `number` | `6` | 本地判定像素容差（`1 ~ 30`） |
| `checkTrail` | `boolean` | `false` | 启用防瞬移轨迹检查 |
| `minDuration` | `number` | `120` | 启用 `checkTrail` 时的最短耗时（ms） |
| `hintText` / `successText` / `failText` / `verifyingText` | `string` | `''` | 各状态文案，留空取国际化词条 |
| `showDuration` | `boolean` | `true` | 成功文案是否附带耗时 |
| `showRefresh` | `boolean` | `true` | 是否显示刷新按钮 |
| `autoRefreshOnFail` | `boolean` | `true` | 失败后是否自动刷新拼图 |
| `failResetDelay` | `number` | `580` | 失败后回弹复位延迟（ms） |
| `disabled` | `boolean` | `false` | 是否禁用 |
| `verify` | `(payload) => boolean \| { pass, message? } \| Promise<...>` | `null` | 自定义同步 / 异步校验 |
| `customClass` | `string` | `''` | 根节点样式类 |

### Events

| 事件 | 参数 | 说明 |
| --- | --- | --- |
| `update:modelValue` | `boolean` | 验证状态变化 |
| `update:show` | `boolean` | 弹窗显隐变化 |
| `success` | `payload` | 验证通过 |
| `fail` | `payload` | 验证失败 |
| `refresh` | — | 刷新拼图（服务端模式由业务重新拉取图片） |
| `drag-start` / `drag-move` / `drag-end` | — / `{ offsetX, ratio }` / `{ offsetX, ratio, duration }` | 拖拽过程 |
| `close` | — | 弹窗关闭 |

`payload`：`{ mode, offsetX, targetX, diff, ratio, duration, trail, yVariance, message }`。

### Methods

| 方法 | 说明 |
| --- | --- |
| `reset()` | 重置为未验证状态 |
| `refresh()` | 刷新图案并重置 |
| `open()` / `close()` | 打开 / 关闭弹窗（仅 `popup` 有效） |
| `getVerified()` | 是否已通过 |
| `getStatus()` | 当前状态：`idle` / `dragging` / `verifying` / `success` / `fail` |

## 样式定制

| CSS 变量 | 说明 |
| --- | --- |
| `--vp-slide-verify-track-bg` / `-dark` | 轨道底色 |
| `--vp-slide-verify-active-color` / `-dark` | 拖拽与校验中的主色 |
| `--vp-slide-verify-success-color` / `-dark` | 通过态颜色 |
| `--vp-slide-verify-fail-color` / `-dark` | 失败态颜色 |
| `--vp-slide-verify-thumb-bg` / `-dark` | 滑块手柄底色 |
| `--vp-slide-verify-hint-color` / `-dark` | 提示文案颜色 |

> 环境缺少 `canvas` 模块时自动降级为纯视图拼图，仍可完成验证。
