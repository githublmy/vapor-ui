---
pageClass: has-phone-preview
---

# CircleProgress 环形进度

环形进度条：基于 Canvas 2D 矢量绘制与逐帧插值动画展示 0-100 的进度，支持直径、线宽、端点样式、动画时长、进度色与轨道色定制，中心默认显示百分比，也可通过默认插槽自定义内容。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="circle-progress" title="CircleProgress 环形进度" />

## 基础用法

```html
<vp-circle-progress :percentage="0" :size="88" />
<vp-circle-progress :percentage="65" :size="88" />
<vp-circle-progress :percentage="100" :size="88" />
```

进度值为 `number`，不传默认 `0`；低于 `0` 或非数字按 `0` 处理，高于 `100` 按 `100` 处理。未显式指定颜色时随系统浅/深色主题自动重绘。

## 端点样式

通过 `line-cap` 设置进度弧端点形状，默认 `round`（圆头），也可设为 `butt`（平头）；达到 `100%` 满环时自动采用平口闭合以避免端点重叠凸起：

```html
<vp-circle-progress :percentage="72" :size="104" :stroke-width="10" />
<vp-circle-progress :percentage="72" :size="104" :stroke-width="10" line-cap="butt" />
```

## 尺寸与线宽

`size` 控制圆环直径，`stroke-width` 控制线宽；数字与纯数字字符串按 `px` 处理，带单位的字符串（如 `220rpx`）原样生效，线宽超过圆环半径时自动收敛至半径：

```html
<vp-circle-progress :percentage="35" :size="68" :stroke-width="4" />
<vp-circle-progress :percentage="68" :size="96" :stroke-width="8" />
<vp-circle-progress :percentage="88" size="220rpx" stroke-width="20rpx" />
```

## 自定义颜色

`color` 定制进度环颜色，`track-color` 定制轨道颜色，均留空时使用组件库主题色：

```html
<vp-circle-progress :percentage="55" color="#107a45" track-color="#e2f5e9" />
<vp-circle-progress :percentage="78" color="#b45309" track-color="#fef5e7" />
<vp-circle-progress :percentage="92" color="#d0271f" track-color="#fef0f0" />
```

## 动画时长与动态更新

进度变化默认以 `300ms` 逐帧 `easeOutCubic` 插值平滑过渡，支持任意幅度及跨 `50%` 连续扫过与中途无缝打断，默认中心百分比文字同步滚动。通过 `duration` 可调整过渡时长，传 `0` 关闭动画直接到位：

```html
<vp-circle-progress :percentage="percent" :size="144" :stroke-width="10" :duration="300" />
<vp-circle-progress :percentage="percent" :size="144" :stroke-width="10" :duration="800" />
<vp-circle-progress :percentage="percent" :size="144" :stroke-width="10" :duration="0" />
```

## 中心内容

默认在圆环中心显示百分比；传入默认插槽后改为渲染插槽内容，插槽参数为收敛后的 `percentage`：

```html
<vp-circle-progress :percentage="66" :size="124" :stroke-width="8" color="#107a45">
  <template #default="{ percentage }">
    <view class="center">
      <vp-icon name="thunderbolt-fill" :size="20" type="success"></vp-icon>
      <text class="center-value">{{ percentage }}%</text>
      <text class="center-label">极速充电中</text>
    </view>
  </template>
</vp-circle-progress>
```

## 隐藏内容与文字样式

`show-text` 传 `false` 时隐藏中心内容，仅保留圆环；样式隔离 2.0 下可通过 `custom-text-class` 定制默认中心百分比文字的字号、字重与颜色：

```html
<vp-circle-progress :percentage="60" :show-text="false" />
<vp-circle-progress :percentage="84" color="#7c3aed" custom-text-class="accent-text" />
```

## 属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `percentage` | `number` | `0` | 进度百分比，取值 0-100，超出自动收敛 |
| `size` | `number \| string` | `120` | 圆环直径，数字按 px 处理，也可传带单位值 |
| `strokeWidth` | `number \| string` | `6` | 圆环线宽，数字按 px 处理，也可传带单位值 |
| `lineCap` | `'round' \| 'butt'` | `'round'` | 进度弧端点形状：`round` 圆头 / `butt` 平头 |
| `duration` | `number` | `300` | 进度变化动画时长（ms），传 `0` 关闭过渡动画直接到位 |
| `color` | `string` | `''` | 进度环颜色，留空使用组件库主题色 |
| `trackColor` | `string` | `''` | 轨道颜色，留空使用组件库默认色 |
| `showText` | `boolean` | `true` | 是否显示中心内容（默认百分比或默认插槽） |
| `customClass` | `string` | `''` | 根节点样式类 |
| `customTextClass` | `string` | `''` | 中心百分比文字样式类 |

## 插槽

| 插槽 | 说明 | 参数 |
| --- | --- | --- |
| `default` | 自定义圆环中心内容（`showText` 为 `true` 时显示） | `percentage: number` |

## 主题变量

| 变量 | 说明 |
| --- | --- |
| `--vp-circle-progress-color` | 进度环颜色 |
| `--vp-circle-progress-track` | 轨道颜色 |
| `--vp-circle-progress-text` | 中心文字颜色 |

深色模式对应 `--vp-circle-progress-color-dark` / `--vp-circle-progress-track-dark` / `--vp-circle-progress-text-dark`。

## 说明

- **Canvas 2D 矢量绘制**：组件通过 `uni.createCanvasContextAsync` 获取 2D 上下文一笔绘制完整底轨与进度弧，按设备 `pixelRatio` 自动高清缩放并内收 `0.5px` 抗锯齿边距，消除拼接缝与边缘裁平。
- **连续插值动画**：进度变更采用逐帧 `easeOutCubic` 插值（优先使用 `CanvasContext.requestAnimationFrame`，兼容回退 `setTimeout`），支持任意跨度与跨 `50%` 平滑过渡及中途打断；Web 端开启系统「减弱动态效果」（`prefers-reduced-motion: reduce`）时自动跳过补间。
- **深浅色与颜色优先级**：显式传入的 `color` / `trackColor` 优先级最高；留空时 Web 端优先读取 `--vp-circle-progress-*`（含 `-dark`）CSS 变量，其余平台使用与 `theme.scss` 同源的浅/深色默认令牌，并随系统主题切换自动重绘。
- **基座自动降级**：若当前自定义调试基座未包含 `uni-canvas` 模块导致无法初始化 Canvas 上下文，组件会自动切换至视图圆环兜底并复用同一帧插值动画，避免空白显示。
