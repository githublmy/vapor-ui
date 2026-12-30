---
pageClass: has-phone-preview
---

# Slider 滑块

滑动输入条：支持单值与双滑块区间（`range`）、水平与垂直方向（`vertical`）、整数与小数步长、步长间断点（`showStops`）、可点击刻度标注（`marks`）、拖拽气泡（`showTooltip`）与 `vp-form-item` 表单校验联动。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="slider" title="Slider 滑块" />

## 基础用法

通过 `v-model` 绑定当前数值，`show-value` 可在末端显示数值；拖拽过程中实时触发 `changing`，松手或点击轨道完成变化后触发 `change`：

```html
<vp-slider v-model="value" show-value @changing="onChanging" @change="onChange" />
```

## 步长与间断点

`step` 支持整数与小数（内部按最大小数位归整，避免浮点尾差）；开启 `show-stops` 可在轨道上显示每个步长间断点（总数超过 100 时自动隐藏以保证渲染性能）：

```html
<vp-slider v-model="stepVal" :step="10" show-stops show-value />
<vp-slider v-model="decimalVal" :min="-5" :max="5" :step="0.5" show-stops show-value />
```

## 区间双滑块

开启 `range` 后，`v-model` 绑定二元数组 `[start, end]`。支持把任一手柄平滑拖过另一手柄自动交换区间边界，两手柄重合时向任意方向拖动均可自然分离：

```html
<vp-slider v-model="rangeVal" range :min="0" :max="500" :step="10" show-value />
```

## 气泡提示与数值格式化

`show-tooltip` 控制滑块上方气泡策略：默认 `'dragging'`（拖拽时显示），可设为 `'always'` 常驻显示，或设为 `'never'` / `:show-tooltip="false"` 关闭；`format-tooltip` 同时格式化气泡与末端 `show-value` 文案：

```html
<vp-slider v-model="percent" show-tooltip="always" :format-tooltip="(v) => v + '%'" />
```

## 刻度标注

通过 `marks` 传入「数值 → 文案或 `{ label, color }`」映射表；落在已选区间的刻度会自动高亮，点击任意刻度文案可直接跳转至对应数值：

```html
<vp-slider v-model="temp" :min="0" :max="100" :marks="marks" />
```

```ts
const marks = {
	0: '0°C',
	26: '舒适',
	60: '偏暖',
	100: { label: '100°C', color: '#d0271f' }
}
```

## 尺寸与自定义外观

`size` 提供 `mini` / `small` / `medium` / `large` 四档预设，同时可用 `bar-height`、`thumb-size`、`active-color`、`inactive-color`、`thumb-color` 精细覆盖。`disabled` 为真时自定义颜色自动让位于禁用置灰样式：

```html
<vp-slider v-model="value" size="large" />
<vp-slider
	v-model="value"
	active-color="#0f9950"
	inactive-color="#dbf1e1"
	:bar-height="10"
	:thumb-size="26"
/>
```

## 自定义滑块插槽

使用 `#thumb`（区间模式下终点手柄另提供 `#end-thumb`）可替换默认圆形滑块，插槽作用域提供 `{ value, index, dragging }`：

```html
<vp-slider v-model="value" show-tooltip="never">
	<template #thumb="{ value }">
		<view class="my-pill-thumb">
			<text class="my-pill-thumb-text">{{ value }}</text>
		</view>
	</template>
</vp-slider>
```

## 垂直模式

开启 `vertical` 切换为垂直滑块（底部为 `min`，顶部为 `max`），通过 `height` 指定轨道高度（默认 `200px`），完整支持 `range`、`marks`、`show-value` 与气泡提示：

```html
<vp-slider v-model="volume" vertical :height="180" show-value />
<vp-slider v-model="rangeVal" vertical range :height="180" :step="5" />
```

## 禁用与只读

- `disabled`：整体置灰并禁止交互；
- `readonly`：保留正常主题视觉样式，但不响应拖拽、点击轨道与点击刻度。

```html
<vp-slider v-model="value" disabled show-value />
<vp-slider v-model="value" readonly show-value />
```

## 表单校验联动

放入 `vp-form-item` 中时，拖拽结束或点击切换数值后会自动触发 `blur` 校验，并配合 `v-model` 实时联动 `change` / `submit` 校验规则：

```html
<vp-form v-model="formData" :rules="rules" validate-trigger="blur">
	<vp-form-item label="满意度" prop="score" required>
		<vp-slider v-model="formData.score" show-value />
	</vp-form-item>
</vp-form>
```

## 属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | `number \| [number, number]` | `min`（区间为 `[min, min]`） | 绑定值；单滑块为 `number`，`range` 模式为升序二元数组 |
| `min` | `number` | `0` | 最小值（`min > max` 时内部自动交换） |
| `max` | `number` | `100` | 最大值 |
| `step` | `number` | `1` | 步长，必须大于 0，支持小数 |
| `range` | `boolean` | `false` | 是否开启双滑块区间模式 |
| `vertical` | `boolean` | `false` | 是否垂直展示（下为 `min`，上为 `max`） |
| `height` | `number \| string` | `200` | 垂直模式轨道高度，数字按 `px` 处理 |
| `disabled` | `boolean` | `false` | 是否禁用（置灰且不响应交互） |
| `readonly` | `boolean` | `false` | 是否只读（保留原外观，不响应交互） |
| `size` | `'mini' \| 'small' \| 'medium' \| 'large'` | `'medium'` | 尺寸档位（轨道粗细与滑块直径同步缩放） |
| `barHeight` | `number \| string` | `''` | 自定义轨道粗细，留空跟随 `size` |
| `thumbSize` | `number \| string` | `''` | 自定义滑块直径，留空跟随 `size` |
| `activeColor` | `string` | `''` | 已选轨道颜色，留空跟随主题色（禁用态不生效） |
| `inactiveColor` | `string` | `''` | 未选轨道背景色，留空跟随默认色（禁用态不生效） |
| `thumbColor` | `string` | `''` | 滑块填充色，留空跟随默认色（禁用态不生效） |
| `showValue` | `boolean` | `false` | 是否在末端显示当前数值（水平右侧 / 垂直底部） |
| `showTooltip` | `boolean \| 'dragging' \| 'always' \| 'never'` | `'dragging'` | 气泡显示策略：`true`/`'dragging'` 拖拽显示，`'always'` 常驻，`false`/`'never'` 关闭 |
| `formatTooltip` | `(value: number) => string` | `null` | 自定义气泡与末端数值格式化函数 |
| `showStops` | `boolean` | `false` | 是否显示步长间断点（超过 100 个自动隐藏） |
| `marks` | `Record<string, string \| { label: string; color?: string }>` | `null` | 刻度标注表，支持点击刻度跳转 |
| `customClass` | `string` | `''` | 根节点样式类 |
| `customTrackClass` | `string` | `''` | 背景轨道样式类 |
| `customBarClass` | `string` | `''` | 已选激活条样式类 |
| `customThumbClass` | `string` | `''` | 滑块圆点样式类 |
| `customValueClass` | `string` | `''` | 末端数值文字样式类 |

## 事件

| 事件 | 说明 | 参数 |
| --- | --- | --- |
| `changing` | 拖拽过程中数值实时变化时触发 | `value: number \| [number, number]` |
| `change` | 拖拽结束、点击轨道或点击刻度使最终值变化时触发 | `value: number \| [number, number]` |
| `drag-start` | 开始拖拽时触发 | `value: number \| [number, number]` |
| `drag-end` | 结束拖拽时触发 | `value: number \| [number, number]` |

## 插槽

| 插槽名 | 作用域参数 | 说明 |
| --- | --- | --- |
| `thumb` | `{ value: number, index: number, dragging: boolean }` | 自定义主滑块（区间模式下为起点手柄） |
| `end-thumb` | `{ value: number, index: number, dragging: boolean }` | 自定义区间模式终点手柄 |

## 方法

通过模板 `ref` 调用：

| 方法名 | 返回值 | 说明 |
| --- | --- | --- |
| `measure()` | `Promise<SliderRailRect \| null>` | 手动重新测量轨道几何矩形（外部容器动态改变布局时可按需调用） |

## 说明

- **纯视图跨端实现**：不依赖内置 `<slider>` 与 `uni-form` 原生模块，App（Android / iOS / HarmonyOS）、Web（同步支持触屏与桌面端鼠标拖拽）与微信小程序外观、步长精度与区间交互完全一致。
- **非整除上限吸附**：当 `(max - min)` 不能被 `step` 整除时，滑块移至末段中点以上会自动吸附到精确 `max`，不会出现拖到底却停在前一步长的情况。
- **颜色定制与禁用优先级**：`activeColor` / `inactiveColor` / `thumbColor` 仅在非禁用态注入内联样式；`disabled` 为真时统一走 `--vp-slider-*-disabled-*` 变量，如需自定义禁用色请覆盖对应 CSS 变量，详见 [主题定制](/guide/theming)。
