---
pageClass: has-phone-preview
---

# Cascader 级联选择器

用于省市区、组织架构、多级商品分类等层级树形数据的步进选择。提供底部弹窗（`v-model:show`）与内嵌（`inline`）两种形态，支持末级值或完整路径数组绑定、自定义字段映射、任意中间层级确认（`checkStrictly`）、异步子节点懒加载（`lazy` + `load`）及失败重试，并自动联动 `vp-form-item` 表单校验。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="cascader" title="Cascader 级联选择器" />

## 弹窗基础用法

```html
<vp-cell title="所在地区" :value="regionText" is-link @click="show = true" />
<vp-cascader
  v-model="regionCode"
  v-model:show="show"
  title="选择所在地区"
  :options="regionOptions"
  @finish="onFinish"
/>
```

## 完整路径与任意层级确认

```html
<vp-cascader
  v-model="deptPath"
  v-model:show="showDept"
  emit-path
  check-strictly
  active-color="#107a45"
  :options="deptOptions"
/>
```

## 异步懒加载子节点

```html
<vp-cascader
  v-model="path"
  v-model:show="showLazy"
  emit-path
  lazy
  :load="loadChildren"
  :options="rootOptions"
/>
```

## 内嵌展示

```html
<vp-cascader v-model="val" inline :list-height="220" :options="options" />
```

## API

### Props

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | `string \| number \| Array \| null` | `null` | 选中值；`emitPath=false` 绑定末级值，`emitPath=true` 绑定完整路径数组 |
| `v-model:show` | `boolean` | `false` | 弹窗模式下控制显隐 |
| `inline` | `boolean` | `false` | 是否内嵌展示（不包裹 `vp-popup`） |
| `options` | `CascaderOption[]` | `[]` | 树形选项数据 |
| `emitPath` | `boolean` | `false` | 是否以路径数组形式绑定与回传 |
| `checkStrictly` | `boolean` | `false` | 是否允许选择任意中间层级并由顶部「确定」按钮提交 |
| `lazy` | `boolean` | `false` | 是否开启异步懒加载子节点 |
| `load` | `(node, level) => Promise<CascaderOption[]>` | `null` | 懒加载子节点函数 |
| `title` | `string \| null` | `null` | 顶部标题（未传跟随语言包） |
| `placeholder` | `string \| null` | `null` | 未选层级 Tab 占位文案（未传跟随语言包） |
| `confirmText` | `string \| null` | `null` | `checkStrictly` 模式下确认按钮文案 |
| `showHeader` / `closeable` / `closeOnFinish` | `boolean` | `true` | 是否显示标题栏 / 右上角关闭按钮 / 选完自动关闭弹窗 |
| `activeColor` | `string` | `''` | 激活态文字、勾选图标与 Tab 指示条主题色 |
| `listHeight` | `number` | `320` | 选项滚动区高度（`px`） |
| `round` / `maskClosable` / `safeAreaInsetBottom` / `zIndex` | — | `true` / `true` / `true` / `9200` | 透传至 `vp-popup` 的弹窗配置 |
| `labelKey` / `valueKey` / `childrenKey` / `disabledKey` / `leafKey` / `descKey` | `string` | `'label'` / `'value'` / `'children'` / `'disabled'` / `'isLeaf'` / `'desc'` | 自定义数据源字段名 |
| `customClass` | `string` | `''` | 根节点外部样式类 |

### Events

| 事件 | 参数 | 说明 |
| --- | --- | --- |
| `update:modelValue` | `value` | 完成选择时同步绑定值 |
| `update:show` | `show: boolean` | 弹窗显隐同步 |
| `change` | `{ value, tabIndex, selectedOptions, values, labels }` | 点击任意层级选项时触发 |
| `finish` | `{ value, values, selectedOptions, labels }` | 选完叶子节点或 `checkStrictly` 确认时触发 |
| `close` | — | 弹窗关闭时触发 |

### Slots 与方法

- 插槽：`header({ title })`、`option({ option, selected, index })`、`empty`。
- 方法（ref）：`reset()` 清空临时路径并回到首级。
