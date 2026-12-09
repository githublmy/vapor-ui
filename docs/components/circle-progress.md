---
pageClass: has-phone-preview
---

# CircleProgress 环形进度

环形进度条：以圆环展示 0-100 的进度，支持直径、线宽、进度色与轨道色定制，中心默认显示百分比，也可通过默认插槽自定义内容。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="circle-progress" title="CircleProgress 环形进度" />

## 基础用法

```html
<vp-circle-progress :percentage="40" />
```

进度值为 `number`，不传默认 `0`；低于 `0` 或非数字按 `0` 处理，高于 `100` 按 `100` 处理。

## 尺寸与线宽

`size` 控制圆环直径，`stroke-width` 控制线宽；数字与纯数字字符串按 `px` 处理，带单位的字符串（如 `120rpx`）原样使用：

```html
<vp-circle-progress :percentage="30" :size="72" :stroke-width="4" />
<vp-circle-progress :percentage="60" :size="120" :stroke-width="8" />
<vp-circle-progress :percentage="90" :size="150" :stroke-width="12" />
```

## 自定义颜色

`color` 定制进度环颜色，`track-color` 定制轨道颜色，均留空时走组件库主题色：

```html
<vp-circle-progress :percentage="55" color="#19be6b" track-color="#e8f8ef" />
```

## 中心内容

默认在圆环中心显示百分比；传入默认插槽后改为渲染插槽内容，插槽参数为收敛后的 `percentage`：

```html
<vp-circle-progress :percentage="66" :size="130">
  <view class="center">
    <vp-icon name="thunderbolt" :size="22" type="primary"></vp-icon>
    <text class="center-text">充电中</text>
  </view>
</vp-circle-progress>
```

## 隐藏中心内容

`show-text` 传 `false` 时隐藏中心内容，仅保留圆环：

```html
<vp-circle-progress :percentage="60" :show-text="false" />
```

## 属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `percentage` | `number` | `0` | 进度百分比，取值 0-100，超出自动收敛 |
| `size` | `number \| string` | `120` | 圆环直径，数字按 px 处理，也可传带单位值 |
| `strokeWidth` | `number \| string` | `6` | 圆环线宽，数字按 px 处理，也可传带单位值 |
| `color` | `string` | `''` | 进度环颜色，留空使用组件库主题色 |
| `trackColor` | `string` | `''` | 轨道颜色，留空使用组件库默认色 |
| `showText` | `boolean` | `true` | 是否显示中心内容 |
| `customClass` | `string` | `''` | 根节点样式类 |

## 插槽

| 插槽 | 说明 | 参数 |
| --- | --- | --- |
| `default` | 自定义圆环中心内容 | `percentage: number` |

## 主题变量

| 变量 | 说明 |
| --- | --- |
| `--vp-circle-progress-color` | 进度环颜色 |
| `--vp-circle-progress-track` | 轨道颜色 |
| `--vp-circle-progress-text` | 中心文字颜色 |

深色模式对应 `--vp-circle-progress-color-dark` / `--vp-circle-progress-track-dark` / `--vp-circle-progress-text-dark`。

## 说明

- **不使用 canvas**：蒸汽模式下 canvas 需要异步获取上下文并单独处理高清屏，组件改用纯 CSS 绘制。圆环由「轨道整圆 + 左右两个半圆裁剪窗口」组成，窗口内放一个两倍宽、只给相邻两条边着色的圆，旋转后彩弧进出窗口，露出比例即进度。
- **左右分段**：右侧半圆负责 0-50%，左侧半圆负责 50-100%，进度从 12 点方向顺时针增长。
- **尺寸走内联样式**：直径、线宽、旋转角度随属性变化，统一用内联样式写入，避免为每档尺寸准备一套 class。
- **动画策略**：相邻两次进度差值 ≤ 10 时，两段圆弧带 160ms 的 `transform` 补间，用于平滑递增；差值更大时直接到位，避免左右半圆同时旋转产生的错误中间态（如 0 → 100 会提前显示满环）。需要连贯的加载动画时，建议每帧对绑定值小步递增。
- **颜色定制**：`color` / `trackColor` 以内联样式写入，优先级高于 CSS 变量；未指定时回落到 `--vp-circle-progress-*` 变量。
