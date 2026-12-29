---
pageClass: has-phone-preview
---

# PlateKeyboard 车牌号键盘

面向中国大陆机动车辆号牌的专用虚拟键盘，适用于智慧停车、新能源充电桩、高速 ETC、洗车保养、车险理赔与园区门禁等场景。内置 31 个省级行政区简称、数字与标准 QWERTY 字母键位、7 位普通/特种车牌与 8 位新能源车牌一键切换、按位国标防误触禁用（自动屏蔽 `I` / `O` 及非合法位字符）、自动省份↔字母切页、内置可点选改字的实时车牌槽位预览栏、长按连续退格与国标合规性校验。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="plate-keyboard" title="PlateKeyboard 车牌号键盘" />

## 基础用法

通过 `v-model` 绑定车牌号字符串，`v-model:show` 控制键盘显隐；默认自带实时车牌槽位预览栏，支持点击任意槽位定点改字以及点击第 8 位虚线「新」格一键切换新能源车牌：

```html
<template>
  <vp-button @click="visible = true">{{ plate || '输入车牌号' }}</vp-button>

  <vp-plate-keyboard
    v-model="plate"
    v-model:show="visible"
    @confirm="onConfirm"
  />
</template>

<script setup lang="ts">
  const visible = ref(false)
  const plate = ref('')

  function onConfirm(value : string, detail) {
    console.log('车牌：', value, '格式化：', detail.formatted, '是否有效：', detail.valid)
  }
</script>
```

## 新能源 8 位车牌与双向同步

通过 `v-model:newEnergy` 可在外部业务界面与键盘内部同步切换普通 7 位与新能源 8 位模式；未传 `newEnergy` 时为非受控自适应模式（赋值 8 位车牌自动切为新能源）：

```html
<vp-plate-keyboard
  v-model="plate"
  v-model:show="visible"
  v-model:new-energy="isEv"
/>
```

## 按位防误触规则（`smartDisabled`）

默认开启 `smart-disabled`，依据国标 GA 36-2018 按当前光标位置自动禁用非法按键：

- **第 1 位**：仅允许输入 31 个省级行政区简称，输入后自动切换至数字字母页；退格清空后自动切回省份页；
- **第 2 位（发牌机关代号）**：仅允许英文字母（自动禁用数字 `0-9`、字母 `I` / `O` 与特种尾字）；
- **第 3 ~ 6 位**：允许数字与字母（自动禁用 `I` / `O` 与特种尾字）；
- **第 7 位**：普通 7 位模式允许数字、字母（无 `I` / `O`）及特种尾字（`港 / 澳 / 学 / 警 / 挂 / 领 / 使`，可通过 `:allow-special="false"` 关闭）；新能源 8 位模式禁用特种尾字；
- **第 8 位（新能源）**：允许数字与字母（无 `I` / `O`）。

如需输入园区/内部非标编号，设置 `:smart-disabled="false"` 即可解锁全部键位。

## 严格校验与纯键盘模式

当页面已有自定义车牌输入框时，可关闭内置预览栏（`:show-plate-bar="false"`）；开启 `require-valid` 后，仅当输入满足完整合法国标号牌格式时才允许点击确认按钮：

```html
<vp-plate-keyboard
  v-model="plate"
  v-model:show="visible"
  :show-plate-bar="false"
  :allow-special="false"
  require-valid
  mask
  confirm-text="绑定"
  @confirm="onBind"
/>
```

## API

### Props

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | string | `''` | 当前车牌号字符串（自动归一化为大写并去除空格与分隔点） |
| `v-model:show` | boolean | `false` | 是否展示键盘 |
| `v-model:newEnergy` | `boolean \| null` | `null` | 是否启用 8 位新能源模式；不传为非受控自适应，传入布尔值时受控同步 |
| `allowNewEnergy` | boolean | `true` | 是否允许 8 位新能源车牌 |
| `allowSpecial` | boolean | `true` | 是否允许 7 位特种号牌末位汉字（`港 / 澳 / 学 / 警 / 挂 / 领 / 使`） |
| `smartDisabled` | boolean | `true` | 是否开启按位防误触禁用及 `I` / `O` 屏蔽 |
| `showHeader` | boolean | `true` | 是否展示顶栏（清空 / 标题 / 确认） |
| `showPlateBar` | boolean | `true` | 是否展示内置实时车牌槽位预览与点选栏 |
| `title` | string | `''` | 顶栏标题文案，留空跟随语言包（默认「车牌号键盘」） |
| `confirmText` | string | `''` | 顶栏确认按钮文案，留空跟随语言包（默认「完成」） |
| `showConfirm` | boolean | `true` | 顶栏是否展示确认按钮 |
| `showClear` | boolean | `true` | 顶栏有值时是否展示清空按钮 |
| `deleteButtonText` | string | `''` | 删除键文字，留空默认展示退格图标 |
| `confirmColor` | string | `''` | 确认按钮自定义背景色（支持三参数渐变） |
| `confirmDisabled` | boolean | `false` | 是否禁用确认按钮 |
| `requireValid` | boolean | `false` | 未满足合法完整车牌格式时是否自动禁用确认按钮 |
| `closeOnConfirm` | boolean | `true` | 点击确认按钮后是否自动收起键盘 |
| `autoFinish` | boolean | `true` | 输满目标位数（7 或 8 位）后是否自动派发 `finish` 事件 |
| `mask` | boolean | `false` | 是否展示半透明背景遮罩 |
| `maskClosable` | boolean | `true` | 开启遮罩时点击遮罩是否自动收起键盘 |
| `vibrate` | boolean | `false` | 按键时是否触发轻震动反馈 |
| `safeAreaInsetBottom` | boolean | `true` | 是否自动适配全面屏底部安全区 |
| `zIndex` | number | `9250` | 键盘层级（高于 `vp-popup` 9200、低于 `vp-modal` 9300） |
| `customClass` | string | `''` | 根节点自定义样式类 |

### Events

| 事件 | 参数 | 说明 |
| --- | --- | --- |
| `input` | `key: string` | 按下有效字符键时触发 |
| `delete` | — | 按下退格键或长按连续删除时触发 |
| `clear` | — | 点击清空按钮或调用 `clear()` 时触发 |
| `change` | `value: string` | 车牌值变化时触发 |
| `finish` | `(value: string, detail: PlateConfirmDetail)` | 输满目标位数（7 / 8 位）时触发 |
| `confirm` | `(value: string, detail: PlateConfirmDetail)` | 点击完成/确认按钮时触发 |
| `tab-change` | `tab: 'province' \| 'alnum'` | 省份页与字母数字页切换时触发 |
| `cursor-change` | `cursor: number` | 当前聚焦槽位变化时触发 |
| `show` | — | 弹出动画启动时触发 |
| `hide` | — | 收起动画完全结束时触发 |
| `close` | — | 触发收起键盘时触发 |

> `PlateConfirmDetail` 结构：`{ valid: boolean; value: string; formatted: string; isNewEnergy: boolean; plateType: 'ordinary' | 'new-energy' | 'special' | 'invalid' }`。

### Slots

| 插槽 | 作用域 | 说明 |
| --- | --- | --- |
| `header-left` | — | 自定义顶栏左侧内容（替换默认清空按钮） |
| `title` | — | 自定义顶栏标题区 |
| `header-right` | — | 自定义顶栏右侧内容（替换默认确认按钮） |

### Methods

| 方法 | 参数 | 返回值 | 说明 |
| --- | --- | --- | --- |
| `open` | — | `void` | 打开车牌键盘 |
| `close` | — | `void` | 收起车牌键盘 |
| `clear` | — | `void` | 清空车牌并将光标复位到首位省份页 |
| `switchTab` | `tab: 'province' \| 'alnum'` | `void` | 手动切换省份页 / 数字字母页 |
| `focusSlot` | `index: number` | `void` | 聚焦到指定槽位（`0 ~ 7`）并同步切页 |
| `validate` | — | `PlateValidationResult` | 校验当前车牌号并返回结构化结果 |

## 样式定制

| CSS 变量 | 说明 |
| --- | --- |
| `--vp-plate-keyboard-bg` / `-dark` | 键盘底盘背景色 |
| `--vp-plate-keyboard-header-bg` / `-dark` | 顶栏与预览栏背景色 |
| `--vp-plate-keyboard-key-bg` / `-dark` | 普通键帽背景色 |
| `--vp-plate-keyboard-key-muted-bg` / `-dark` | 功能键（切页/退格）背景色 |
| `--vp-plate-keyboard-key-color` / `-dark` | 键帽文字颜色 |
| `--vp-plate-keyboard-confirm-bg` / `-dark` | 确认按钮背景色 |
| `--vp-plate-keyboard-confirm-color` / `-dark` | 确认按钮文字颜色 |
| `--vp-plate-keyboard-slot-active-border` / `-dark` | 槽位激活态边框色 |
| `--vp-plate-keyboard-ev-bg` / `-dark` | 新能源槽位背景色 |
| `--vp-plate-keyboard-ev-color` / `-dark` | 新能源槽位文字色 |
