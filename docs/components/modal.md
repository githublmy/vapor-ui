---
pageClass: has-phone-preview
---

# Modal 模态框

居中模态对话框，内置标题、内容与确定 / 取消按钮，支持页头、内容、页脚插槽；纯 CSS 实现，各端表现一致，等价 `alert` / `confirm` 两种场景。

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
    @confirm="onConfirm"
  />
</template>
```

`v-model` 控制显隐。点击确定、取消（或开启 `mask-closable` 后点击遮罩）时，组件会先把 `v-model` 回写为 `false`，再派发 `confirm` / `cancel`，因此在事件里不需要再手动关闭。

只有一个按钮时传 `:show-cancel="false"`：

```html
<vp-modal v-model="visible" title="提示" content="这是一条提示。" :show-cancel="false" />
```

默认点击遮罩不关闭，避免误触；需要时传 `mask-closable`，点击遮罩按取消处理：

```html
<vp-modal v-model="visible" title="删除确认" content="删除后不可恢复。" mask-closable @cancel="onCancel" />
```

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

页脚插槽里可以自行组合 `vp-button`，需要异步提交时用它的 `loading` 控制按钮态，完成后再把 `v-model` 置为 `false`：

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

## 连续弹窗

确认后紧接着弹第二个时，用两个独立的 `vp-modal` 实例。前一个关闭（组件已自动回写 `v-model`）并播完退场动画后再打开第二个，间隔约 `200ms`，否则两层遮罩与面板会交叉叠加：

```html
<vp-modal v-model="first" title="删除确认" content="删除后不可恢复，是否继续？" confirm-text="继续" @confirm="openSecond" />
<vp-modal v-model="second" title="再次确认" content="确认删除「示例项目」吗？" confirm-text="确认删除" @confirm="onConfirm" />
```

```ts
let chainTimer: number = 0

function openSecond() {
  chainTimer = setTimeout(() => {
    chainTimer = 0
    second.value = true
  }, 200)
}

onUnmounted(() => {
  if (chainTimer != 0) clearTimeout(chainTimer)
})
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

<vp-modal v-model="visible" title="删除确认" :content="'确定删除「' + current + '」吗？'" confirm-text="删除" mask-closable @confirm="onConfirm" />
```

## API

### Props

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | boolean | `false` | 是否显示 |
| `title` | string | `''` | 标题，未提供 `header` 插槽时生效 |
| `content` | string | `''` | 内容文字，未提供默认插槽时生效 |
| `showCancel` | boolean | `true` | 是否显示取消按钮 |
| `cancelText` | string | `'取消'` | 取消按钮文字 |
| `confirmText` | string | `'确定'` | 确定按钮文字 |
| `maskClosable` | boolean | `false` | 点击遮罩是否关闭（按取消处理） |
| `customClass` | string | `''` | 弹窗根节点样式类 |

### Events

| 事件 | 参数 | 说明 |
| --- | --- | --- |
| `confirm` | — | 点击确定后触发，此时 `v-model` 已回写为 `false` |
| `cancel` | — | 点击取消或遮罩关闭后触发，此时 `v-model` 已回写为 `false` |
| `v-model` 回写 | `boolean` | 显隐变化时同步绑定值 |

### Slots

| 插槽 | 作用域 | 说明 |
| --- | --- | --- |
| `default` | `title`、`content` | 内容区，替代 `content` 文字 |
| `header` | `title` | 页头区，替代标题文字 |
| `footer` | `title` | 页脚区，替代默认按钮，默认按钮不再渲染 |

## 样式定制

| CSS 变量 | 说明 |
| --- | --- |
| `--vp-modal-mask` / `--vp-modal-mask-dark` | 遮罩底色 |
| `--vp-modal-bg` / `--vp-modal-bg-dark` | 面板底色 |
| `--vp-modal-title-color` / `--vp-modal-title-color-dark` | 标题文字色 |
| `--vp-modal-text-color` / `--vp-modal-text-color-dark` | 内容文字色 |
| `--vp-modal-divider-color` / `--vp-modal-divider-color-dark` | 按钮分隔线颜色 |
| `--vp-modal-cancel-color` / `--vp-modal-cancel-color-dark` | 取消按钮文字色 |
| `--vp-modal-confirm-color` / `--vp-modal-confirm-color-dark` | 确定按钮文字色 |
| `--vp-modal-button-active-bg` / `--vp-modal-button-active-bg-dark` | 按钮按下态底色 |

## 实现说明

- 遮罩与面板是同级节点：点击面板内部不会触发遮罩的 click，无需额外阻止冒泡。
- 节点常驻、关闭态通过 `display: none` 隐藏（不反复销毁/重建 `position: fixed` 弹层，规避 App 端残留触摸层）；入场通过 CSS `transition` 实现遮罩渐显 + 面板渐显并从 `0.9` 放大到 `1`（`180ms` ease-out）；关闭时立即设为 `pointer-events: none` 并反向过渡 `180ms`，播完后再切回 `display: none`。
- 退场过渡期间重新打开时，直接从当前中间态平滑过渡回全显，不跳变、不闪烁。
- 面板宽度固定 `300px`；内容过长时面板会随之变高，不会自动滚动，请在默认插槽里放 `scroll-view` 并显式设置高度。
- 遮罩拦截 `touchmove`，防止拖动遮罩时页面跟随滚动；面板只拦截冒泡，保留插槽内 `scroll-view` 的滚动。H5 额外锁定页面 `overflow`，页面切走时自动释放、切回时恢复。
- 默认层级为 `9300`，高于 `vp-popup`（`9200`）、低于 `vp-select`（`9400`）与 `vp-toast`（`9600`），弹窗内嵌下拉选择与轻提示均不会被遮挡。
- 深色模式下遮罩加深、面板换成比页面底色更亮一档的填充色，文字与分隔线同步切换。

## 注意事项

- Android 实体返回键不会自动关闭弹窗，需要关闭时在页面里自行监听返回键并改写 `v-model`。
- 面板宽度固定 `300px`，不会随屏幕宽度变化。
- 多个弹窗同时打开时遮罩会叠加变暗；需要连续弹窗时参考上文「连续弹窗」，等前一个退场播完再打开。
- 长内容务必放进 `scroll-view` 并显式设置高度，否则面板可能高过屏幕、底部按钮不可见。
