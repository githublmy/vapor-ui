---
pageClass: has-phone-preview
---

# Space 间距布局

弹性间距布局容器，由 `vp-space` 与 `vp-space-item` 配合使用，解决 uni-app x 蒸汽模式在 App 端不支持 CSS `gap` 与关系选择器的问题；支持水平单行、水平自动换行（含行列双间距）、纵向堆叠、等分铺满、单项弹性占比与行内文本分隔符。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="space" title="Space 间距布局" />

## 基础用法

推荐使用 `vp-space-item` 包裹子项，确保 App / Web / 微信小程序三端间距表现完全一致：

```html
<vp-space size="medium">
  <vp-space-item><vp-button size="small">主按钮</vp-button></vp-space-item>
  <vp-space-item><vp-button size="small" variant="soft">次按钮</vp-button></vp-space-item>
  <vp-space-item><vp-button size="small" variant="plain">朴素</vp-button></vp-space-item>
</vp-space>
```

## 自动换行与行列双间距

`size` 支持传入 `[水平间距, 垂直间距]` 二元组，配合 `wrap` 实现标签云与筛选芯片流的精确排版：

```html
<vp-space wrap :size="[12, 8]">
  <vp-space-item v-for="tag in tags" :key="tag">
    <vp-tag type="primary" round>{{ tag }}</vp-tag>
  </vp-space-item>
</vp-space>
```

## 纵向堆叠、等分填充与单项弹性

```html
<!-- 纵向铺满 -->
<vp-space direction="vertical" :size="10" fill>
  <vp-space-item><vp-button block>提交</vp-button></vp-space-item>
  <vp-space-item><vp-button block variant="soft" type="info">取消</vp-button></vp-space-item>
</vp-space>

<!-- 输入框自适应 + 按钮定宽 -->
<vp-space :size="8" fill>
  <vp-space-item :flex="1"><vp-input v-model="code" placeholder="输入优惠码" /></vp-space-item>
  <vp-space-item :flex="0"><vp-button>兑换</vp-button></vp-space-item>
</vp-space>
```

## 行内分隔符

```html
<vp-space :size="16" split="|" justify="center">
  <vp-space-item><vp-text type="primary" size="small">用户协议</vp-text></vp-space-item>
  <vp-space-item><vp-text type="primary" size="small">隐私政策</vp-text></vp-space-item>
  <vp-space-item><vp-text type="primary" size="small">帮助中心</vp-text></vp-space-item>
</vp-space>
```

## API

### Space Props

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `direction` | `'horizontal' \| 'vertical'` | `'horizontal'` | 排列方向 |
| `size` | `'mini' \| 'small' \| 'medium' \| 'large' \| number \| string \| Array<number \| string>` | `'small'` | 间距大小（预设 `4 / 8 / 12 / 16px`，支持 `[col, row]` 二元组） |
| `wrap` | `boolean` | `false` | 水平方向是否自动换行 |
| `align` | `'start' \| 'center' \| 'end' \| 'stretch' \| 'baseline' \| ''` | `''` | 交叉轴对齐（留空时水平默认 `center`、垂直默认 `stretch`） |
| `justify` | `'start' \| 'center' \| 'end' \| 'space-between' \| 'space-around' \| 'space-evenly'` | `'start'` | 主轴对齐方式 |
| `fill` | `boolean` | `false` | 是否铺满容器宽度（水平不换行时子项等分占满） |
| `split` | `string` | `''` | 水平不换行时的轻量文本分隔符 |
| `customClass` | `string` | `''` | 根节点外部样式类 |

### SpaceItem Props

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `flex` | `number \| string` | `''` | 单项自定义 `flex` 占比 |
| `customClass` | `string` | `''` | 根节点外部样式类 |

### SpaceItem Slots

| 插槽 | 说明 |
| --- | --- |
| `default` | 子项主体内容 |
| `split` | 自定义行内分隔符（水平不换行且非末项生效） |

## 样式定制

| CSS 变量 | 说明 |
| --- | --- |
| `--vp-space-split-color` / `--vp-space-split-color-dark` | 行内分隔符文字颜色 |
