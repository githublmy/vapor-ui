---
pageClass: has-phone-preview
---

# Rate 评分

用于商品评价、服务打分与只读综合评分展示。支持整数与半星选择、触摸与鼠标横向滑动连续评分、再次点击清零、按分值分级变色与文案、自定义图标或字符、只读精确小数展示，并自动联动 `vp-form-item` 表单校验。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="rate" title="Rate 评分" />

## 基础用法

```html
<vp-rate v-model="score" />
<vp-rate v-model="score" allow-half clearable show-score score-template="{value} 分" />
```

## 动态分级配色与文案

```html
<vp-rate
  v-model="score"
  :colors="['#d0271f', '#b45309', '#107a45']"
  :texts="['极差', '失望', '一般', '满意', '惊喜']"
/>
```

## 自定义图标与只读小数

```html
<vp-rate v-model="like" icon="heart-fill" void-icon="heart" color="#d0271f" allow-half />
<vp-rate :model-value="3.7" readonly show-score />
```

## API

### Props

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | `number` | `0` | 当前评分值 |
| `count` | `number` | `5` | 图标总数（`1 ~ 20`） |
| `allowHalf` | `boolean` | `false` | 是否允许半星选择（`0.5` 步进） |
| `clearable` | `boolean` | `false` | 是否允许再次点击当前分值清零 |
| `readonly` | `boolean` | `false` | 只读态（支持精确展示如 `3.7` 的小数填充比例） |
| `disabled` | `boolean` | `false` | 是否禁用 |
| `touchable` | `boolean` | `true` | 是否允许触摸或鼠标横向滑动连续评分 |
| `size` | `'mini' \| 'small' \| 'medium' \| 'large' \| number \| string` | `'medium'` | 图标尺寸（预设 `16 / 20 / 24 / 32px` 或自定义长度） |
| `gutter` | `number \| string` | `6` | 图标间距 |
| `icon` | `string` | `'star-fill'` | 激活态图标名（取自 `vp-icon`） |
| `voidIcon` | `string` | `'star'` | 未激活态图标名 |
| `character` | `string` | `''` | 自定义字符或 emoji，传入后替代图标 |
| `color` | `string` | `''` | 激活态自定义颜色 |
| `voidColor` | `string` | `''` | 未激活态自定义颜色 |
| `disabledColor` | `string` | `''` | 禁用态激活部分颜色 |
| `colors` | `string[] \| Record<number, string> \| null` | `null` | 按分值动态映射激活颜色 |
| `showScore` | `boolean` | `false` | 是否在右侧显示分值 |
| `scoreTemplate` | `string` | `'{value}'` | 分值展示模板，`{value}` 会替换为当前分值 |
| `texts` | `string[]` | `[]` | 分级辅助评价文案（优先于 `showScore`） |
| `customClass` | `string` | `''` | 根节点样式类 |
| `customTextClass` | `string` | `''` | 右侧文案/分值样式类 |

### Events

| 事件 | 参数 | 说明 |
| --- | --- | --- |
| `v-model` | `value: number` | 分值变化同步 |
| `change` | `value: number` | 分值改变时触发 |

### Slots

| 插槽 | 作用域 | 说明 |
| --- | --- | --- |
| `text` | `{ value, text }` | 自定义右侧分值或文案区域 |

## 样式定制

| CSS 变量 | 说明 |
| --- | --- |
| `--vp-rate-active-color` / `--vp-rate-active-color-dark` | 字符模式默认激活色 |
| `--vp-rate-void-color` / `--vp-rate-void-color-dark` | 字符模式未激活色 |
| `--vp-rate-disabled-color` / `--vp-rate-disabled-color-dark` | 禁用态前景色 |
| `--vp-rate-text-color` / `--vp-rate-text-color-dark` | 右侧文案与分数颜色 |
