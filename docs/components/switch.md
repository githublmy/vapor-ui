---
pageClass: has-phone-preview
---

# Switch 开关

开关选择器：两项状态切换，配合 `v-model` 绑定 `boolean`，支持轨道内文案、禁用、四档尺寸与颜色定制。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="switch" title="Switch 开关" />

## 基础用法

```html
<vp-switch v-model="checked" @change="onChange"></vp-switch>
```

## 禁用

```html
<vp-switch :model-value="true" disabled />
<vp-switch :model-value="false" disabled />
```

禁用态下点击不触发事件，轨道与滑块同时置灰。

## 轨道内文案

`onText` / `offText` 在轨道内显示文案，适合需要直接说明当前状态的场景。轨道会按文案长度自动加宽——宽度取 `onText` / `offText` 中更长的那个，切换时不会忽宽忽窄：

```html
<vp-switch v-model="checked" on-text="开" off-text="关" />
```

## 尺寸

`size` 支持 `mini` / `small` / `medium` / `large` 四档，轨道、滑块与文案字号同步变化：

```html
<vp-switch v-model="checked" size="large" />
```

## 颜色定制

`onColor` / `offColor` 定制开启与关闭时的轨道底色，`thumbColor` 定制滑块底色，均留空时走组件库默认色。`disabled` 为真时这三项不生效，轨道与滑块统一置灰：

```html
<vp-switch v-model="checked" on-color="#19be6b" off-color="#c0c4cc" thumb-color="#fdf6ec" />
```

## 变化前钩子

`beforeChange` 在状态提交前调用，参数为**将要切换到的**值。返回 `false` 取消本次切换，返回 `true` 或不返回值则放行；返回 `Promise<boolean>` 可以等待异步结果：

```html
<vp-switch v-model="checked" :before-change="confirmBeforeChange" />
```

```ts
// 异步：先弹确认框，确认后才切换
function confirmBeforeChange(next) {
  return new Promise((resolve) => {
    uni.showModal({
      title: '请确认',
      content: next ? '确定要开启吗？' : '确定要关闭吗？',
      success: (res) => resolve(res.confirm == true),
      fail: () => resolve(false)
    })
  })
}

// 同步：不满足条件直接拦截（这里不允许关闭）
function lockBeforeChange(next) {
  return next
}
```

被拦截时不派发 `update:modelValue` / `change` / `click`，开关保持原状态；钩子抛错或 Promise reject 同样按取消处理，不会把业务异常变成一次静默切换。

弹窗也可以用组件库自带的 `vp-modal`：把上面 `resolve` 存起来，交给弹窗的 `confirm` / `cancel` 去调用即可（演示页即此写法）。

## 属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | `boolean` | `false` | 是否开启 |
| `disabled` | `boolean` | `false` | 是否禁用（禁用时点击不响应，也不执行 `beforeChange`） |
| `beforeChange` | `(next: boolean) => boolean \| Promise<boolean>` | `null` | 变化前钩子，返回 `false` 取消本次切换 |
| `size` | `'mini' \| 'small' \| 'medium' \| 'large'` | `'medium'` | 尺寸档 |
| `offColor` | `string` | `''` | 关闭时轨道颜色，留空使用组件库默认色 |
| `onColor` | `string` | `''` | 开启时轨道颜色，留空使用组件库主题色 |
| `thumbColor` | `string` | `''` | 滑块颜色，留空使用组件库默认色 |
| `onText` | `string` | `''` | 开启时在轨道内显示的文案，留空不显示 |
| `offText` | `string` | `''` | 关闭时在轨道内显示的文案，留空不显示 |
| `customClass` | `string` | `''` | 开关根节点样式类 |
| `customTrackClass` | `string` | `''` | 轨道样式类 |
| `customThumbClass` | `string` | `''` | 滑块样式类 |

## 事件

| 事件 | 说明 | 参数 |
| --- | --- | --- |
| `change` | 开关状态变化时触发 | `value: boolean` |
| `click` | 点击时触发（禁用态不触发） | `value: boolean` |

## 说明

- **滑块位置不依赖绝对定位**：蒸汽模式的布局模型下绝对定位不可靠。这里按状态输出两段子树——关闭时「滑块在前」，开启时「文案在前」，滑块始终落在该状态应在的一侧（关闭靠左、开启靠右，与内置 `switch` 一致），文案落在另一侧，两者互不重叠。
- **轨道底色有过渡**：轨道声明了 `background-color` 的 transition，切换时颜色渐变；滑块本身不做位移动画（两种状态用的是不同子树顺序，没有可供动画的同一节点）。
- **颜色走内联样式**：`onColor` / `offColor` / `thumbColor` 以内联样式写入，优先级高于 CSS 变量，便于按项定制；未指定时回落到 `--vp-switch-*` 变量。
- **禁用态不注入内联颜色**：内联样式优先级高于 `--disabled` 类，若在禁用时仍写入自定义颜色，置灰就会被盖掉。需要自定义禁用色请覆盖 `--vp-switch-disabled-bg` / `--vp-switch-thumb-disabled-bg`。
- **尺寸走内联样式**：轨道宽高、滑块边距随 `size` 档位变化，同样以内联样式给出，避免每档一套 class。
- **轨道宽度随文案自适应**：有 `onText` / `offText` 时，宽度按「滑块 + 左右 padding + 文案槽 + 文案外边距」重算，槽宽取两态中更长的文案；字数越多轨道越宽，不再裁字。槽宽由字符类型估算（汉字按整字宽、字母数字按比例）而非异步测量，因此首帧即稳定，无需等布局。
- **点击不产生半程态**：状态直接取反并立即派发事件，组件内部不另存状态，与 `v-model` 绑定值始终一致。
- **`beforeChange` 的两点约定**：其一，`disabled` 优先——禁用时钩子不执行，避免业务逻辑被误触发；其二，只有**显式返回 `false`** 才拦截，`undefined` / `null` / `true` 都放行，因此「只上报不拦截」的钩子不必写 `return true`。异步等待期间到达的点击会被丢弃，不会弹出第二个确认框；若等待期间绑定值已被父级改成目标值，放行后不再重复派发事件。
- **样式定制**：颜色通过 CSS 变量覆盖，见 [主题定制](/guide/theming)。