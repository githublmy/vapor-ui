---
pageClass: has-phone-preview
---

# Modal 模态框

居中模态对话框，内置标题、内容与确定 / 取消按钮，支持声明式（`v-model` + 插槽）与命令式（`modal.confirm` / `modal.alert`）双模式，内置确定按钮语义色与同步 / 异步 `beforeClose` 关闭拦截，各端表现一致。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="modal" title="Modal 模态框" />

## 基础用法

```html
<template>
  <vp-button @click="visible = true">删除</vp-button>

  <vp-modal
    v-model="visible"
    title="删除确认"
    content="删除后不可恢复，确定继续吗？"
    confirm-text="删除"
    confirm-type="danger"
    @confirm="onConfirm"
  />
</template>
```

`v-model` 控制显隐。点击确定、取消（或开启 `mask-closable` 后点击遮罩）时，若未配置拦截钩子或拦截放行，组件会先把 `v-model` 回写为 `false`，再派发 `confirm` / `cancel`，因此在事件里不需要再手动关闭。

只有一个按钮时传 `:show-cancel="false"`：

```html
<vp-modal v-model="visible" title="提示" content="这是一条提示。" :show-cancel="false" />
```

默认点击遮罩不关闭，避免误触；需要时传 `mask-closable`，点击遮罩按取消处理：

```html
<vp-modal v-model="visible" title="删除确认" content="删除后不可恢复。" mask-closable @cancel="onCancel" />
```

## 命令式调用

在页面根节点末尾放置一次**不绑定 `v-model`** 的 `<vp-modal />` 作为渲染宿主（与 `<vp-toast />` 相同，不影响同页内其他声明式 `<vp-modal v-model="..." />`），即可在任意脚本中通过 `modal` API 以 `async / await` 方式唤起弹窗：

```html
<template>
  <view class="page">
    <vp-button type="danger" @click="remove">删除</vp-button>

    <!-- 页面根节点末尾放置一次作为命令式渲染宿主 -->
    <vp-modal />
  </view>
</template>

<script setup lang="ts">
  import { modal } from '@/uni_modules/vapor-ui/utils'

  async function remove() {
    const res = await modal.confirm({
      title: '删除确认',
      content: '删除后不可恢复，确定继续吗？',
      confirmText: '删除',
      confirmType: 'danger',
      maskClosable: true
    })
    if (res.confirm) {
      // 执行删除
    }
  }
</script>
```

- `modal.confirm(options | string)`：双按钮确认弹窗（默认 `showCancel: true`）。
- `modal.alert(options | string)`：单按钮提示弹窗（默认 `showCancel: false`）。
- `modal.show(options | string)`：通用命令式弹窗。
- `modal.close()`：代码手动关闭当前命令式弹窗。

Promise 始终 `resolve` 为 `{ confirm, cancel, action }`（`action` 取值 `'confirm' | 'cancel' | 'mask' | 'close'`），用户点击取消不会 `reject`，无需额外包裹 `try / catch`。

### 命令式连续确认

使用命令式 API 可直接通过 `await` 顺序串联多次确认，无需声明多个弹窗状态或手动等待退场动画：

```ts
const first = await modal.confirm({
  title: '删除确认',
  content: '删除后不可恢复，是否继续？',
  confirmText: '继续'
})
if (!first.confirm) return

const second = await modal.confirm({
  title: '再次确认',
  content: '确认删除「示例项目」吗？',
  confirmText: '确认删除',
  confirmType: 'danger'
})
if (second.confirm) {
  // 执行最终删除
}
```

## 异步关闭拦截

通过 `before-close`（或命令式配置中的 `beforeClose`）在弹窗关闭前执行同步校验或异步请求，回调接收触发来源 `action`（`'confirm' | 'cancel' | 'mask'`）：

- 返回 `true` / `undefined`（或 `Promise` 兑现为非 `false` 值）：允许关闭。
- 返回 `false`（或 `Promise<false>` / 抛出异常 / reject）：阻止关闭，弹窗保持打开。
- 返回 `Promise` 等待期间，触发按钮自动展示加载指示器，并锁定确定按钮、取消按钮与遮罩点击，防止重复提交；同步返回时零闪烁直接处理。

```html
<template>
  <vp-modal
    v-model="visible"
    title="注销账号"
    content="确认提交注销申请吗？"
    confirm-text="确认注销"
    confirm-type="danger"
    mask-closable
    :before-close="onBeforeClose"
    @confirm="onConfirm"
  />
</template>

<script setup lang="ts">
  import type { ModalAction } from '@/uni_modules/vapor-ui/utils'

  function onBeforeClose(action: ModalAction): boolean | Promise<boolean> {
    if (action !== 'confirm') return true
    return submitDeleteRequest().then((ok) => ok)
  }
</script>
```

命令式调用同样支持 `beforeClose`：

```ts
const res = await modal.confirm({
  title: '提交审核',
  content: '确认提交当前资料进行审核吗？',
  confirmText: '立即提交',
  beforeClose: async (action) => {
    if (action !== 'confirm') return true
    const ok = await submitAudit()
    if (!ok) {
      toast.error('网络繁忙，请重试')
      return false
    }
    return true
  }
})
```

如果不想使用 `beforeClose` 而希望自行控制按钮加载态，也可以直接传入 `confirm-loading` 属性。

## 自定义内容与页脚

默认插槽替换 `content` 文字，页脚插槽替换整排默认按钮：

```html
<vp-modal v-model="visible" title="通知方式" @confirm="onConfirm">
  <vp-checkbox-group v-model="channels" direction="column">
    <vp-checkbox value="sms" label="短信通知" />
    <vp-checkbox value="email" label="邮件通知" />
  </vp-checkbox-group>
</vp-modal>
```

页脚插槽里可以自行组合 `vp-button`，需要完全自定义按钮样式或排布时可按需控制 `loading` 与 `v-model`：

```html
<vp-modal v-model="visible" title="开通会员" content="首月 9.9 元，随时可取消。">
  <template #footer>
    <view class="modal-footer">
      <view class="modal-footer__item">
        <vp-button variant="text" block @click="visible = false">稍后</vp-button>
      </view>
      <view class="modal-footer__item">
        <vp-button type="warning" block :loading="submitting" @click="subscribe">立即开通</vp-button>
      </view>
    </view>
  </template>
</vp-modal>
```

```css
.modal-footer {
  flex: 1;
  flex-direction: row;
  padding: 12px;
}

.modal-footer__item {
  flex: 1;
}
```

页脚插槽的内容直接放进页脚容器（横向排列），容器本身用 `flex: 1` 撑满面板宽度，每个按钮外层用 `flex: 1` 等分。

## 连续弹窗（声明式）

使用声明式实例且确认后紧接着弹第二个时，用两个独立的 `vp-modal` 实例；前一个关闭并播完退场动画后再打开第二个（间隔约 `200ms`），避免两层遮罩交叉叠加。更推荐直接使用上文的「命令式连续确认」。

```html
<vp-modal v-model="first" title="删除确认" content="删除后不可恢复，是否继续？" confirm-text="继续" @confirm="openSecond" />
<vp-modal v-model="second" title="再次确认" content="确认删除「示例项目」吗？" confirm-text="确认删除" confirm-type="danger" @confirm="onConfirm" />
```

## 长内容滚动

面板不会自动滚动，内容超出一屏时在默认插槽里放 `scroll-view` 并显式指定高度，让内容在固定区域内滚动，避免底部按钮被顶出屏幕：

```html
<vp-modal v-model="visible" title="用户协议" confirm-text="我已阅读">
  <scroll-view class="modal-scroll">
    <text class="modal-paragraph">一、服务说明：……</text>
    <text class="modal-paragraph">二、使用规范：……</text>
  </scroll-view>
</vp-modal>
```

```css
.modal-scroll {
  width: 100%;
  height: 240px;
}

.modal-paragraph {
  margin-bottom: 12px;
  font-size: 14px;
  line-height: 22px;
}
```

## 列表场景

从长列表点开弹窗后，在遮罩上拖动不会带动页面滚动：

```html
<vp-cell-group>
  <vp-cell v-for="item in records" :key="item" :title="item" value="删除" :hover="true" :is-link="true" @click="openDelete(item)" />
</vp-cell-group>

<vp-modal v-model="visible" title="删除确认" :content="'确定删除「' + current + '」吗？'" confirm-text="删除" confirm-type="danger" mask-closable @confirm="onConfirm" />
```

## API

### Props

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | `boolean \| null` | `null` | 是否显示；传入布尔值时为声明式受控，不传时自动注册为命令式渲染宿主 |
| `title` | `string` | `''` | 标题，未提供 `header` 插槽时生效 |
| `content` | `string` | `''` | 内容文字，未提供默认插槽时生效 |
| `showCancel` | `boolean` | `true` | 是否显示取消按钮 |
| `cancelText` | `string \| null` | `null` | 取消按钮文字，未传时跟随语言包默认文案 |
| `confirmText` | `string \| null` | `null` | 确定按钮文字，未传时跟随语言包默认文案 |
| `confirmType` | `'primary' \| 'danger' \| 'warning' \| 'success'` | `'primary'` | 确定按钮语义配色 |
| `confirmLoading` | `boolean` | `false` | 外部受控的确定按钮加载态，开启时展示加载指示器并锁定按钮与遮罩点击 |
| `beforeClose` | `(action: ModalAction) => boolean \| void \| Promise<boolean \| void>` | `null` | 关闭前拦截钩子，返回 `false` 或 `Promise<false>`（或 reject）阻止关闭；异步等待期间自动展示按钮加载态 |
| `maskClosable` | `boolean` | `false` | 点击遮罩是否关闭（按取消处理） |
| `zIndex` | `number` | `9300` | 弹窗层级 |
| `customClass` | `string` | `''` | 弹窗根节点样式类 |

### Events

| 事件 | 参数 | 说明 |
| --- | --- | --- |
| `confirm` | — | 点击确定并通过关闭拦截后触发，此时 `v-model` 已回写为 `false` |
| `cancel` | — | 点击取消或遮罩并通过关闭拦截后触发，此时 `v-model` 已回写为 `false` |
| `update:modelValue` | `boolean` | 显隐变化时同步绑定值 |
| `open` | — | 开始打开时触发 |
| `opened` | — | 入场过渡结束时触发 |
| `close` | — | 开始关闭时触发 |
| `closed` | — | 退场过渡结束时触发 |

### Methods（组件 ref）

| 方法 | 参数 | 说明 |
| --- | --- | --- |
| `close` | — | 程序强制关闭当前弹窗（跳过 `beforeClose`） |

### 命令式方法（`modal`）

从 `@/uni_modules/vapor-ui/utils` 导入 `modal`（或具名导出 `showModal`、`confirmModal`、`alertModal`、`closeModal`）：

| 方法 | 参数 | 返回值 | 说明 |
| --- | --- | --- | --- |
| `modal.confirm` | `string \| ModalOptions` | `Promise<ModalResult>` | 双按钮确认弹窗（默认 `showCancel: true`） |
| `modal.alert` | `string \| ModalOptions` | `Promise<ModalResult>` | 单按钮提示弹窗（默认 `showCancel: false`） |
| `modal.show` | `string \| ModalOptions` | `Promise<ModalResult>` | 通用命令式弹窗 |
| `modal.close` | — | `void` | 关闭当前命令式弹窗，挂起的 Promise 结算为 `{ confirm: false, cancel: true, action: 'close' }` |

#### ModalOptions

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `title` | `string` | `''` | 标题 |
| `content` | `string` | `''` | 内容文字（传字符串简写时等价于只传 `content`） |
| `showCancel` | `boolean` | `true`（`alert` 为 `false`） | 是否显示取消按钮 |
| `cancelText` | `string \| null` | `null` | 取消按钮文字 |
| `confirmText` | `string \| null` | `null` | 确定按钮文字 |
| `confirmType` | `'primary' \| 'danger' \| 'warning' \| 'success'` | `'primary'` | 确定按钮语义配色 |
| `maskClosable` | `boolean` | `false` | 点击遮罩是否关闭 |
| `zIndex` | `number` | `9300` | 弹窗层级 |
| `beforeClose` | `ModalBeforeClose \| null` | `null` | 关闭前拦截钩子，支持同步与异步 `Promise` |

#### ModalResult

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `confirm` | `boolean` | 用户是否点击确定并通过 `beforeClose` 拦截 |
| `cancel` | `boolean` | 是否以取消、遮罩关闭或程序关闭结束 |
| `action` | `'confirm' \| 'cancel' \| 'mask' \| 'close'` | 具体结束动作来源 |

### Slots

| 插槽 | 作用域 | 说明 |
| --- | --- | --- |
| `default` | `title`、`content` | 内容区，替代 `content` 文字 |
| `header` | `title` | 页头区，替代标题文字 |
| `footer` | `title`、`loading` | 页脚区，替代默认按钮，默认按钮不再渲染 |

## 样式定制

| CSS 变量 | 说明 |
| --- | --- |
| `--vp-modal-width` | 面板宽度（默认 `300px`） |
| `--vp-modal-mask` / `--vp-modal-mask-dark` | 遮罩底色 |
| `--vp-modal-bg` / `--vp-modal-bg-dark` | 面板底色 |
| `--vp-modal-title-color` / `--vp-modal-title-color-dark` | 标题文字色 |
| `--vp-modal-text-color` / `--vp-modal-text-color-dark` | 内容文字色 |
| `--vp-modal-divider-color` / `--vp-modal-divider-color-dark` | 按钮分隔线颜色 |
| `--vp-modal-cancel-color` / `--vp-modal-cancel-color-dark` | 取消按钮文字色 |
| `--vp-modal-confirm-color` / `--vp-modal-confirm-color-dark` | 默认（`primary`）确定按钮文字色 |
| `--vp-modal-confirm-danger-color` / `--vp-modal-confirm-danger-color-dark` | `danger` 确定按钮文字色 |
| `--vp-modal-confirm-warning-color` / `--vp-modal-confirm-warning-color-dark` | `warning` 确定按钮文字色 |
| `--vp-modal-confirm-success-color` / `--vp-modal-confirm-success-color-dark` | `success` 确定按钮文字色 |
| `--vp-modal-button-active-bg` / `--vp-modal-button-active-bg-dark` | 按钮按下态底色 |

## 实现说明

- 遮罩与面板是同级节点：点击面板内部不会触发遮罩的 click，无需额外阻止冒泡。
- 节点常驻、关闭态通过 `display: none` 隐藏（不反复销毁/重建 `position: fixed` 弹层，规避 App 端残留触摸层）；入场通过 CSS `transition` 实现遮罩渐显 + 面板缩放（`180ms`）；关闭时立即设为 `pointer-events: none` 并反向过渡 `180ms`，播完后再切回 `display: none`。
- 命令式宿主按页面归属隔离：页面切后台再返回时弹窗保持展示，跳转到新页面不会串页显示，归属页面卸载时自动关闭并结算挂起的 Promise。若当前页面忘记放置 `<vp-modal />`，超时后自动输出控制台提醒并降级调用 `uni.showModal`，确保 Promise 不会永久挂起。
- 面板宽度默认 `300px`（可通过 `--vp-modal-width` 覆盖）；最大高度按视口高度 `82%` 动态计算，长内容请在默认插槽里放 `scroll-view` 并显式设置高度。
- 遮罩拦截 `touchmove`，防止拖动遮罩时页面跟随滚动；面板只拦截冒泡，保留插槽内 `scroll-view` 的滚动。H5 额外锁定页面 `overflow`，页面切走时自动释放、切回时恢复。
- 默认层级为 `9300`，高于 `vp-popup`（`9200`）、低于 `vp-select`（`9400`）与 `vp-toast`（`9600`），弹窗内嵌下拉选择与轻提示均不会被遮挡。
- 深色模式下遮罩加深、面板换成比页面底色更亮一档的填充色，文字、按钮语义色、加载指示器与分隔线同步切换。

## 注意事项

- Android 实体返回键不会自动关闭弹窗，需要关闭时在页面里自行监听返回键并调用 `modal.close()` 或改写 `v-model`。
- 长内容务必放进 `scroll-view` 并显式设置高度，否则面板可能高过屏幕、底部按钮不可见。
