---
pageClass: has-phone-preview
---

# Loading 加载指示器

独立加载状态组件，支持圆环旋转（`circular`）与三点脉冲（`dots`）两种动效、水平/垂直布局及基于 `vp-overlay` 的全屏遮罩卡片模式。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="loading" title="Loading 加载指示器" />

## 基础用法

```html
<vp-loading text="加载中…" />
<vp-loading mode="dots" type="success" text="同步中" />
<vp-loading vertical text="正在读取数据…" />
<vp-loading :show="submitting" overlay text="提交中，请稍候…" />
```

## API

### Props

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `show` | boolean | `true` | 是否显示 |
| `mode` | `circular \| dots` | `'circular'` | 动效样式：圆环旋转 / 三点脉冲 |
| `type` | `primary \| success \| warning \| danger \| info` | `'primary'` | 配色类型 |
| `size` | `small \| medium \| large \| number \| string` | `'medium'` | 尺寸（预设 16 / 24 / 36 px，或传具体数值/带单位） |
| `color` | string | `''` | 自定义指示器颜色，优先级高于 `type` |
| `text` | string | `''` | 提示文案 |
| `textSize` | number \| string | `''` | 提示文字字号 |
| `textColor` | string | `''` | 提示文字颜色 |
| `vertical` | boolean | `false` | 图标与文案垂直排列 |
| `overlay` | boolean | `false` | 全屏遮罩卡片模式 |
| `zIndex` | number | `9500` | 全屏遮罩层级 |
| `customClass` | string | `''` | 根节点样式类 |

### Slots

| 插槽 | 说明 |
| --- | --- |
| `default` | 自定义提示文案内容 |

## 样式定制

| CSS 变量 | 说明 |
| --- | --- |
| `--vp-loading-color` / `--vp-loading-color-dark` | 默认指示器主色 |
| `--vp-loading-track-color` / `--vp-loading-track-color-dark` | 圆环轨道色 |
| `--vp-loading-primary-color` / `--vp-loading-primary-color-dark` | `primary` 指示器色 |
| `--vp-loading-success-color` / `--vp-loading-success-color-dark` | `success` 指示器色 |
| `--vp-loading-warning-color` / `--vp-loading-warning-color-dark` | `warning` 指示器色 |
| `--vp-loading-danger-color` / `--vp-loading-danger-color-dark` | `danger` 指示器色 |
| `--vp-loading-info-color` / `--vp-loading-info-color-dark` | `info` 指示器色 |
| `--vp-loading-text-color` / `--vp-loading-text-color-dark` | 提示文字色 |
| `--vp-loading-overlay-bg` / `--vp-loading-overlay-bg-dark` | 全屏遮罩背景色 |
| `--vp-loading-card-bg` / `--vp-loading-card-bg-dark` | 全屏遮罩卡片底色 |
| `--vp-loading-overlay-text-color` / `--vp-loading-overlay-text-color-dark` | 全屏遮罩提示文字色 |
