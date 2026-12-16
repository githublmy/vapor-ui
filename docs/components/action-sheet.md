---
pageClass: has-phone-preview
---

# ActionSheet 动作面板

底部弹出的模态操作菜单，基于 `vp-popup` 构建，支持语义色、图标、二级说明、禁用与加载态。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="action-sheet" title="ActionSheet 动作面板" />

## 基础用法

```html
<template>
  <vp-button @click="visible = true">操作菜单</vp-button>

  <vp-action-sheet
    v-model="visible"
    title="更多操作"
    description="删除后不可恢复"
    :actions="actions"
    @select="onSelect"
  />
</template>
```

```ts
import type { ActionSheetItem } from '@/uni_modules/vapor-ui/components/vp-action-sheet/types'

const visible = ref(false)
const actions: ActionSheetItem[] = [
  { name: '拍摄照片', value: 'camera', icon: 'camera' },
  { name: '从相册选择', value: 'album', icon: 'image' },
  { name: '删除', value: 'delete', type: 'danger', subname: '删除后不可恢复' }
]
```

## API

### Props

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | boolean | `false` | 是否显示 |
| `actions` | `ActionSheetItem[]` | `[]` | 动作项数组 |
| `title` | string | `''` | 顶部标题 |
| `description` | string | `''` | 顶部说明文字 |
| `cancelText` | string | `'取消'` | 底部取消按钮文案，传空字符串隐藏 |
| `round` | boolean | `true` | 顶部是否圆角 |
| `maskClosable` | boolean | `true` | 点击遮罩是否关闭 |
| `closeOnClickAction` | boolean | `true` | 选中选项后是否自动关闭 |
| `safeAreaInsetBottom` | boolean | `true` | 是否适配底部安全区 |
| `zIndex` | number | `9996` | 弹层层级 |
| `customClass` | string | `''` | 根节点样式类 |

### ActionSheetItem

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `name` | string | 选项主文案（必填） |
| `subname` | string | 二级说明文案 |
| `value` | string \| number | 业务标识值 |
| `type` | `default \| primary \| danger \| warning` | 语义色 |
| `color` | string | 自定义颜色，优先级高于 `type` |
| `icon` | string | 左侧图标名，取自 `vp-icon` |
| `disabled` | boolean | 禁用态（不可点击） |
| `loading` | boolean | 加载态（展示旋转圆环，不可点击） |

### Events

| 事件 | 参数 | 说明 |
| --- | --- | --- |
| `select` | `(item, index)` | 点击可用选项时触发 |
| `cancel` | — | 点击取消按钮或遮罩关闭时触发 |
| `close` | — | 面板关闭时触发 |

### Slots

| 插槽 | 说明 |
| --- | --- |
| `default` | 自定义面板内容（替代 `actions` 列表，如分享宫格） |
| `header` | 自定义顶部标题区域 |

## 样式定制

| CSS 变量 | 说明 |
| --- | --- |
| `--vp-action-sheet-bg` / `--vp-action-sheet-bg-dark` | 面板底色 |
| `--vp-action-sheet-divider` / `--vp-action-sheet-divider-dark` | 项分隔线颜色 |
| `--vp-action-sheet-title-color` / `--vp-action-sheet-title-color-dark` | 标题文字色 |
| `--vp-action-sheet-desc-color` / `--vp-action-sheet-desc-color-dark` | 说明文字色 |
| `--vp-action-sheet-item-color` / `--vp-action-sheet-item-color-dark` | 默认选项文字色 |
| `--vp-action-sheet-primary-color` / `--vp-action-sheet-primary-color-dark` | 主色选项文字色 |
| `--vp-action-sheet-danger-color` / `--vp-action-sheet-danger-color-dark` | 危险选项文字色 |
| `--vp-action-sheet-warning-color` / `--vp-action-sheet-warning-color-dark` | 警示选项文字色 |
| `--vp-action-sheet-disabled-color` / `--vp-action-sheet-disabled-color-dark` | 禁用选项文字色 |
| `--vp-action-sheet-subname-color` / `--vp-action-sheet-subname-color-dark` | 二级说明文字色 |
| `--vp-action-sheet-active-bg` / `--vp-action-sheet-active-bg-dark` | 按下态底色 |
| `--vp-action-sheet-gap-bg` / `--vp-action-sheet-gap-bg-dark` | 取消按钮上方间隔条底色 |
| `--vp-action-sheet-cancel-color` / `--vp-action-sheet-cancel-color-dark` | 取消按钮文字色 |
| `--vp-action-sheet-spinner-color` / `--vp-action-sheet-spinner-color-dark` | 加载圆环主色 |
| `--vp-action-sheet-spinner-track` / `--vp-action-sheet-spinner-track-dark` | 加载圆环轨道色 |
