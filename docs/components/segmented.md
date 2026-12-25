---
pageClass: has-phone-preview
---

# Segmented 分段控制器

用于多个互斥视图或状态之间切换的分段控件，内置平滑滑动指示块；支持字符串简写与对象数组选项、通栏等宽与紧凑自适应双形态、三档尺寸、胶囊圆角、图标/徽标/红点、单项或整体禁用、同步/异步 `beforeChange` 切换拦截，并自动联动 `vp-form-item`。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="segmented" title="Segmented 分段控制器" />

## 基础用法

```html
<vp-segmented v-model="period" :options="['按日', '按周', '按月']" />
```

## 图标、徽标与自适应宽度

```html
<vp-segmented
  v-model="mode"
  :block="false"
  round
  :options="[
    { label: '卡片', value: 'card', icon: 'appstore' },
    { label: '明细', value: 'table', icon: 'unorderedlist', badge: 5 }
  ]"
/>
```

## 异步切换拦截

```html
<vp-segmented
  v-model="status"
  :options="options"
  :before-change="onBeforeChange"
  active-color="#ffffff"
  active-bg="#2563eb"
  round
/>
```

## API

### Props

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | `string \| number` | `''` | 当前选中值（按严格相等匹配选项 `value`） |
| `options` | `Array<string \| number \| SegmentedOption>` | `[]` | 分段选项列表（对象支持 `label` / `value` / `icon` / `disabled` / `badge` / `dot`） |
| `size` | `'small' \| 'medium' \| 'large'` | `'medium'` | 尺寸档位（高度 `28 / 34 / 40px`） |
| `block` | `boolean` | `true` | 是否通栏等宽；设为 `false` 按选项内容自适应宽度 |
| `round` | `boolean` | `false` | 是否启用胶囊圆角 |
| `disabled` | `boolean` | `false` | 是否整体禁用 |
| `beforeChange` | `(value, option) => boolean \| Promise<boolean>` | `null` | 切换前拦截钩子，返回 `false` 或 Promise reject 时阻止切换 |
| `activeColor` | `string` | `''` | 自定义激活项文字与图标颜色 |
| `activeBg` | `string` | `''` | 自定义滑动底块背景色 |
| `customClass` | `string` | `''` | 根节点外部样式类 |

### Events

| 事件 | 参数 | 说明 |
| --- | --- | --- |
| `update:modelValue` | `value: string \| number` | 选中值变化同步 |
| `change` | `(value, option, index)` | 选项切换生效后触发 |

### Slots

| 插槽 | 作用域 | 说明 |
| --- | --- | --- |
| `item` | `{ option, index, active, disabled }` | 自定义单个分段项内容 |

### 方法（ref）

| 方法 | 说明 |
| --- | --- |
| `measure()` | 重新测量选项宽度并校准滑块位置 |
