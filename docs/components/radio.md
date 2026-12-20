---
pageClass: has-phone-preview
---

# Radio 单选框

单项选择：单项可独立受控，多个放在 `vp-radio-group` 内由组统一收集为单个值，支持禁用、四档尺寸与自定义颜色。与多选框共用一套组通信机制，区别只在取值是单值而非数组。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="radio" title="Radio 单选框" />

## 基础用法

组内每个 `vp-radio` 用 `value` 标识自身，组的 `v-model` 绑定被选项的值：

```html
<vp-radio-group v-model="value">
  <vp-radio value="daily" label="日报" />
  <vp-radio value="weekly" label="周报" />
</vp-radio-group>
```

## 横向排列

组容器默认纵向排列，`direction="row"` 切为横向，`wrap` 控制是否换行。`gap` 在蒸汽模式 5.33+ 支持，为兼容低版本，横向时子项间距同样由使用方给单项补 `margin`：

```html
<vp-radio-group v-model="value" direction="row">
  <vp-radio value="0" label="女" custom-class="my-item-gap" />
  <vp-radio value="1" label="男" />
</vp-radio-group>
```

## 独立使用

不在组内时，`v-model` 直接绑定 `boolean`，选中态由自身绑定值决定。与内置 `radio` 一致：单选只能通过点击另一项切换，**点击已选中的项不会取消选中**，避免出现「单选里没有任何项被选」的状态。

```html
<vp-radio v-model="checked" label="独立单选"></vp-radio>
```

## 右侧选框与对勾形态

`placement="right"` 将选框靠右对齐，纵向排列或独立使用时自动铺满整行，长文字在左侧自动换行不挤压选框；`type="check"` 将选中图标切换为实心圆形对勾，`type="check-only"` 不绘制外框、仅在选中后显示彩色对勾。三者（`placement` / `type` / `themeColor`）都支持设在 `vp-radio-group` 上统一生效，也支持在单项 `vp-radio` 上单独覆盖：

```html
<!-- 右侧圆形对勾 -->
<vp-radio-group v-model="visibility" placement="right" type="check">
  <vp-radio value="self" label="仅自己可见" />
  <vp-radio value="following" label="允许我关注的人查看这条动态" />
  <vp-radio value="public" label="所有人可见" />
</vp-radio-group>

<!-- 右侧只显示对勾（无外框，默认使用组件库主题色，可通过 theme-color 自定义） -->
<vp-radio-group v-model="sort" placement="right" type="check-only">
  <vp-radio value="smart" label="智能排序" />
  <vp-radio value="distance" label="距离最近" />
  <vp-radio value="rating" label="评分最高" />
</vp-radio-group>
```

## 按钮形态

`type="button"` 把整项渲染成一段连体按钮：不画圆环与圆点，选中项填主题色、文案反白。放在 `direction="row"` 的组里即成一段连体按钮组，段与段共用一条描边。

形态可以设在组上，组内单项自动跟随：

```html
<vp-radio-group v-model="value" direction="row" type="button">
  <vp-radio value="daily" label="日报" />
  <vp-radio value="weekly" label="周报" />
  <vp-radio value="monthly" label="月报" />
</vp-radio-group>
```

单项也可以只写在自己身上：

```html
<vp-radio value="daily" label="日报" type="button" />
```

**单项的 `type` 优先于组**：某一项自己写了 `type`，就以它为准，组上的设置只对没写的项生效。因此「整组按钮形态、其中一项保持圆环」直接写就行：

```html
<vp-radio-group v-model="value" direction="row" type="button">
  <vp-radio value="daily" label="日报" type="default" />
  <vp-radio value="weekly" label="周报" />
</vp-radio-group>
```

连体效果靠每段自带的 `-1px` 外边距实现，因此**段必须直接作为组的插槽子项**；若把某一段用外层 `view` 包起来，那一段就退出连体、恢复 1px 间距。

**组级按钮形态不垫轨道背景**：`type="button"` 设在组上时，组容器不垫轨道，分段各自保留自带底色与描边，只有选中段填主题色。单项自己设 `type="button"`（组未设）时同样保持自带底色。

**圆角只落在组的外侧**：首段左上 + 左下圆角、末段右上 + 右下圆角，中间段直角；组里只有一段（或独立使用不在组内）时，四个角都圆。圆角按段的登记顺序（即模板书写顺序）判定，动态增减单项后会自动重算末段。

## 禁用

单项用 `disabled`，整组禁用用组上的 `disabled`（两者取或）：

```html
<vp-radio value="a" label="禁用未选" disabled />
<vp-radio-group v-model="value" disabled>
  <vp-radio value="b" label="整组禁用" />
</vp-radio-group>
```

## 尺寸与颜色

`size` 支持 `mini` / `small` / `medium` / `large` 四档，圆环、圆点与文案字号同步变化；`themeColor` 覆盖选中时的圆环与圆点颜色：

```html
<vp-radio v-model="checked" label="自定义选中色" theme-color="#19be6b" size="large" />
```

## 自定义内容

不传 `label` 时使用默认插槽放任意节点，插槽内容优先于 `label`：

```html
<vp-radio v-model="checked">
  <text class="my-text">插槽内容可放任意节点</text>
</vp-radio>
```

## vp-radio 属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `value` | `string \| number \| boolean` | `null` | 单选框的值，配合组使用时必填；未提供时不登记、不参与组的取值，控制台会告警 |
| `v-model` | `boolean` | `false` | 独立使用（不在组内）时的选中态 |
| `label` | `string` | `''` | 选项文案（未提供默认插槽时生效） |
| `disabled` | `boolean` | `false` | 是否禁用 |
| `size` | `'mini' \| 'small' \| 'medium' \| 'large'` | `'medium'` | 尺寸档 |
| `type` | `'default' \| 'check' \| 'check-only' \| 'button'` | `''` | 形态：圆环圆点 / 圆形对勾 / 纯对勾（无外框）/ 按钮形态；空串（未设置）时跟随所属组的 `type`，显式设置时优先于组 |
| `placement` | `'left' \| 'right'` | `''` | 选框位置：选框在左 / 选框靠右（长文字自动换行）；空串（未设置）时跟随所属组的 `placement`，两者都未设置回落 `left`（对 `button` 形态不生效） |
| `themeColor` | `string` | `''` | 选中时的颜色（圆环描边与圆点、圆形对勾填充底色、纯对勾图标色、按钮形态选中底色）；留空跟随组 `themeColor`，两者均未设置则使用组件库主题色 |
| `customClass` | `string` | `''` | 单选框根节点样式类 |
| `customBoxClass` | `string` | `''` | 圆环样式类（按钮形态无圆环，不生效） |
| `customLabelClass` | `string` | `''` | 文案样式类 |

## vp-radio 事件

| 事件 | 说明 | 参数 |
| --- | --- | --- |
| `change` | 选中状态变化。在组内时由组派发（见组的 `change`），独立使用时由自身派发 | `value: FieldValue \| boolean` |
| `click` | 点击时触发（禁用态不触发） | `value: FieldValue \| null` |

## 插槽

`default`（自定义选项内容，优先级高于 `label`）。

## 单选框组（vp-radio-group）

组负责收集组内多个单选框的值，并向下提供选中判断与开关能力。

### 基础用法

```html
<vp-radio-group v-model="value">
  <vp-radio value="daily" label="日报" />
</vp-radio-group>
```

### 属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | `string \| number \| boolean` | `null` | 被选项的值 |
| `disabled` | `boolean` | `false` | 是否禁用组内全部单选框 |
| `direction` | `'row' \| 'column'` | `'column'` | 排列方向 |
| `wrap` | `boolean` | `true` | 横向排列时是否允许换行 |
| `type` | `'default' \| 'check' \| 'check-only' \| 'button'` | `''` | 组内单选框的形态；单项自身设置 `type` 时以单项为准，组未设置时单项回落到 `default` |
| `placement` | `'left' \| 'right'` | `''` | 组内选框位置（选框在左 / 靠右对齐）；单项自身设置 `placement` 时以单项为准，组未设置时单项回落到 `left` |
| `themeColor` | `string` | `''` | 组内单选框选中时的颜色，留空使用组件库主题色；单项自身设置 `themeColor` 时以单项为准 |
| `customClass` | `string` | `''` | 组容器样式类 |

### 事件

| 事件 | 说明 | 参数 |
| --- | --- | --- |
| `change` | 组内单选框选中项变化时触发 | `value: FieldValue`（最新被选项的值） |

### 插槽

`default`（放置组内的 `vp-radio`）。

## 说明

- **取值按原始值比对**：组内判断「是否被选」按 `value` 的原始类型与值比对，不做字符串化，因此 `1` 与 `'1'` 视为两项，与 `vp-tree` 对外输出节点原始 key 类型的约定一致。
- **选中态只有一份来源**：单项的选中态一律由组的绑定值推导，组件内部不另存状态。外部改绑定值会立刻反映到界面，不存在受控 / 非受控两套来源打架。
- **组与单项的通信**：组通过 `provide` 暴露选中判断、开关回调与组级禁用，单项通过 `inject` 找到所属组；通道名用字符串而非 `Symbol`，因为 uni_modules 插件与宿主工程是两个模块实例，同一个 `.ts` 会被各自解析一份，`Symbol` 身份不通用。
- **与多选框的差异**：两者共用 `utils/form-field.ts` 的组上下文，单选组只保存单值、点击即覆盖，多选组维护数组、点击按「已选则移除，否则追加」更新。
- **单选不可自我取消**：点击已选中的单选不触发任何事件，与 uni-app x 内置 `radio` 一致。要清空选择，改绑定值（`v-model` 赋 `''`）或整组 `disabled`。
- **点击不冒泡**：单项根节点用 `@click.stop` 拦截，点击不会冒泡到外层容器，外层再挂 `@click` 不会被单击一次触发两遍。
- **按钮形态是纯视觉变体**：`type="button"` 只改渲染结构（不画圆环与圆点），取值、组通信、单选不可自我取消等约定与常规形态完全一致。
- **样式定制**：圆环、圆点、文案字号随 `size` 档位联动；颜色通过 CSS 变量覆盖，见 [主题定制](/guide/theming)。