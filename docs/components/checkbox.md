---
pageClass: has-phone-preview
---

# Checkbox 多选框

多项选择：单项可独立受控，多个放在 `vp-checkbox-group` 内由组统一收集为值数组，支持方形 / 圆形两种形状、禁用、四档尺寸与自定义颜色。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="checkbox" title="Checkbox 多选框" />

## 基础用法

组内每个 `vp-checkbox` 用 `value` 标识自身，组的 `v-model` 绑定已选项的值数组：

```html
<vp-checkbox-group v-model="values">
  <vp-checkbox value="apple" label="苹果" />
  <vp-checkbox value="banana" label="香蕉" />
</vp-checkbox-group>
```

## 横向排列

组容器默认纵向排列，`direction="row"` 切为横向，`wrap` 控制是否换行。`gap` 在蒸汽模式 5.33+ 支持，为兼容低版本，子项间距由使用方给单项补 `margin`（`customClass` 落在组件根节点上，宿主工程的同名 class 即可生效）：

```html
<vp-checkbox-group v-model="values" direction="row">
  <vp-checkbox value="wifi" label="Wi-Fi" custom-class="my-item-gap" />
  <vp-checkbox value="bluetooth" label="蓝牙" />
</vp-checkbox-group>
```

```css
/* 宿主工程样式：作用于组件根节点 */
.my-item-gap {
  margin-right: 12px;
}
```

## 独立使用

不在组内时，`v-model` 直接绑定 `boolean`，选中态由自身绑定值决定：

```html
<vp-checkbox v-model="agreed" label="同意《用户协议》与《隐私政策》"></vp-checkbox>
```

## 右侧选框与只显示对勾

`placement="right"` 将选框靠右对齐，纵向排列或独立使用时自动铺满整行，长文字在左侧自动换行不挤压选框；`type="check-only"` 不绘制外框、仅在选中后显示主题色对勾。`placement`、`type`、`themeColor` 都支持设在 `vp-checkbox-group` 上统一生效，也支持在单项 `vp-checkbox` 上单独覆盖：

```html
<!-- 右侧选框（默认保持方形） -->
<vp-checkbox-group v-model="notices" placement="right">
  <vp-checkbox value="push" label="接收系统通知" />
  <vp-checkbox value="activity" label="接收关注的人动态更新提醒" />
</vp-checkbox-group>

<!-- 右侧只显示对勾（无外框，默认使用组件库主题色，可通过 theme-color 自定义） -->
<vp-checkbox-group v-model="filters" placement="right" type="check-only">
  <vp-checkbox value="free" label="免配送费" />
  <vp-checkbox value="discount" label="满减优惠" />
  <vp-checkbox value="fast" label="极速送达" />
</vp-checkbox-group>
```

## 形状

`shape` 支持 `square`（方形，默认）/ `circle`（圆形）：

```html
<vp-checkbox value="a" label="圆形" shape="circle"></vp-checkbox>
```

## 禁用

单项用 `disabled`，整组禁用用组上的 `disabled`（两者取或）：

```html
<vp-checkbox value="one" label="禁用未选" disabled />
<vp-checkbox-group v-model="values" disabled>
  <vp-checkbox value="two" label="整组禁用" />
</vp-checkbox-group>
```

## 尺寸与颜色

`size` 支持 `mini` / `small` / `medium` / `large` 四档，方框、对勾与文案字号同步变化；`themeColor` 覆盖选中时的填充色：

```html
<vp-checkbox v-model="checked" label="自定义选中色" theme-color="#19be6b" size="large" />
```

## 自定义内容

不传 `label` 时使用默认插槽放任意节点，插槽内容优先于 `label`：

```html
<vp-checkbox v-model="checked">
  <text class="my-text">插槽内容可放任意节点</text>
</vp-checkbox>
```

## vp-checkbox 属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `value` | `string \| number \| boolean` | `null` | 多选框的值，配合组使用时必填；未提供时不登记、不参与组的取值，控制台会告警 |
| `v-model` | `boolean` | `false` | 独立使用（不在组内）时的选中态 |
| `label` | `string` | `''` | 选项文案（未提供默认插槽时生效） |
| `disabled` | `boolean` | `false` | 是否禁用 |
| `shape` | `'square' \| 'circle'` | `'square'` | 形状：方形 / 圆形 |
| `size` | `'mini' \| 'small' \| 'medium' \| 'large'` | `'medium'` | 尺寸档 |
| `type` | `'default' \| 'check-only'` | `''` | 形态：常规选框 / 纯对勾（无外框）；空串（未设置）时跟随所属组的 `type`，显式设置时优先于组 |
| `placement` | `'left' \| 'right'` | `''` | 选框位置：选框在左 / 选框靠右（长文字自动换行）；空串（未设置）时跟随所属组的 `placement`，两者都未设置回落 `left` |
| `themeColor` | `string` | `''` | 选中时的填充色（纯对勾态为图标色）；留空跟随组 `themeColor`，两者均未设置则使用组件库主题色 |
| `customClass` | `string` | `''` | 复选框根节点样式类 |
| `customBoxClass` | `string` | `''` | 方框样式类 |
| `customLabelClass` | `string` | `''` | 文案样式类 |

## vp-checkbox 事件

| 事件 | 说明 | 参数 |
| --- | --- | --- |
| `change` | 选中状态变化。在组内时由组派发（见组的 `change`），独立使用时由自身派发 | `value: FieldValue \| boolean` |
| `click` | 点击时触发（禁用态不触发） | `value: FieldValue \| null` |

## 插槽

`default`（自定义选项内容，优先级高于 `label`）。

## 多选框组（vp-checkbox-group）

组负责收集组内多个复选框的值，并向下提供选中判断与开关能力。

### 基础用法

```html
<vp-checkbox-group v-model="values">
  <vp-checkbox value="apple" label="苹果" />
</vp-checkbox-group>
```

### 属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | `Array<string \| number \| boolean>` | `[]` | 已选项的值数组 |
| `disabled` | `boolean` | `false` | 是否禁用组内全部复选框 |
| `direction` | `'row' \| 'column'` | `'column'` | 排列方向 |
| `wrap` | `boolean` | `true` | 横向排列时是否允许换行 |
| `type` | `'default' \| 'check-only'` | `''` | 组内复选框的形态；单项自身设置 `type` 时以单项为准，组未设置时单项回落到 `default` |
| `placement` | `'left' \| 'right'` | `''` | 组内选框位置（选框在左 / 靠右对齐）；单项自身设置 `placement` 时以单项为准，组未设置时单项回落到 `left` |
| `themeColor` | `string` | `''` | 组内复选框选中时的颜色，留空使用组件库主题色；单项自身设置 `themeColor` 时以单项为准 |
| `customClass` | `string` | `''` | 组容器样式类 |

### 事件

| 事件 | 说明 | 参数 |
| --- | --- | --- |
| `change` | 组内任一复选框选中状态变化时触发 | `value: FieldValue[]`（最新已选项的值数组） |

### 插槽

`default`（放置组内的 `vp-checkbox`）。

## 说明

- **取值按原始值比对**：组内判断「是否已选」按 `value` 的原始类型与值比对，不做字符串化，因此 `1` 与 `'1'` 视为两项，与 `vp-tree` 对外输出节点原始 key 类型的约定一致。
- **选中态只有一份来源**：单项的选中态一律由组的绑定值推导，组件内部不另存状态。外部改数组（含程序化替换）会立刻反映到界面，不存在受控 / 非受控两套来源打架。
- **组与单项的通信**：组通过 `provide` 暴露选中判断、开关回调与组级禁用，单项通过 `inject` 找到所属组；通道名用字符串而非 `Symbol`，因为 uni_modules 插件与宿主工程是两个模块实例，同一个 `.ts` 会被各自解析一份，`Symbol` 身份不通用。
- **组不另存状态**：组的已选项即 `v-model` 绑定的数组，卸载、重建单项都不会残留脏数据。
- **值数组按模板顺序输出**：单项创建时向组登记自己，组据此把已选值排成模板书写顺序后再派发 `change`，与 uni-app x 内置 `checkbox-group` 一致。因此「先勾 C 再勾 A」输出仍是 `[apple, banana]` 里的模板顺序，不会随交互顺序漂移。
- **点击不冒泡**：单项根节点用 `@click.stop` 拦截，点击不会冒泡到外层容器，外层再挂 `@click` 不会被单击一次触发两遍。
- **样式定制**：方框形状、尺寸、文案字号随 `shape` / `size` 档位联动；颜色通过 CSS 变量覆盖，见 [主题定制](/guide/theming)。