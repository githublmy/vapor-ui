---
pageClass: has-phone-preview
---

# Divider 分割线

用于分隔不同内容区块或行内元素的轻量分割线组件，支持水平与垂直两种方向、实线/虚线/点线、0.5px 细线、两端渐隐渐变、左/中/右文字与图标插槽，以及深浅色自适应。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="divider" title="Divider 分割线" />

## 基础用法

默认渲染 0.5px 水平细线（`hairline` 默认开启），可关闭 `hairline` 显示 1px 实线或开启 `fade` 获得两端渐隐效果：

```html
<vp-divider />
<vp-divider :hairline="false" />
<vp-divider fade />
```

## 展示文字与对齐位置

通过 `text` 设置分割线文案，`content-position` 控制文案位于 `center`（默认）/ `left` / `right`；偏置对齐时可用 `side-width` 调整短边长度，传 `0` 可隐藏短边使文案贴边对齐：

```html
<vp-divider text="居中文字" />
<vp-divider text="左侧对齐" content-position="left" />
<vp-divider text="右侧对齐" content-position="right" />
<vp-divider text="贴左无左线" content-position="left" :side-width="0" />
```

## 虚线、点线与图标插槽

```html
<vp-divider dashed text="虚线分割" />
<vp-divider line-style="dotted" text="点线分割" />
<vp-divider icon="star-fill" text="精选推荐" />
<vp-divider>
  <vp-tag type="primary" size="mini" round>自定义标签</vp-tag>
</vp-divider>
```

## 自定义颜色与粗细

实线模式下 `line-color` 同时支持纯色与三参数 `linear-gradient(...)`：

```html
<vp-divider text="品牌蓝 2px" line-color="#2563eb" text-color="#2563eb" :thickness="2" />
<vp-divider text="渐变分割线" line-color="linear-gradient(to right, #2563eb, #107a45)" :thickness="2" />
```

## 垂直分割线

将 `direction` 设为 `vertical` 可在行内横向布局中分隔操作链接：

```html
<view class="inline-actions">
  <text>登录</text>
  <vp-divider direction="vertical" />
  <text>注册账号</text>
  <vp-divider direction="vertical" dashed :height="14" />
  <text>忘记密码</text>
</view>
```

## 属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `text` | `string` | `''` | 水平分割线文案（未传默认插槽时生效） |
| `icon` | `string` | `''` | 文案左侧内置图标名（取自 `vp-icon`） |
| `direction` | `'horizontal' \| 'vertical'` | `'horizontal'` | 分割线方向 |
| `contentPosition` | `'left' \| 'center' \| 'right'` | `'center'` | 水平文案位置 |
| `sideWidth` | `number \| string` | `'32px'` | `left` / `right` 对齐时的短边宽度，`0` 表示隐藏短边 |
| `dashed` | `boolean` | `false` | 是否虚线（便捷开关） |
| `lineStyle` | `'solid' \| 'dashed' \| 'dotted'` | `'solid'` | 线条线型 |
| `hairline` | `boolean` | `true` | 是否启用 0.5px 细线（仅实线且未指定 `thickness` 时生效） |
| `fade` | `boolean` | `false` | 水平实线两端渐隐效果 |
| `thickness` | `number \| string` | `''` | 线条粗细，数字按 px 处理 |
| `lineColor` | `string` | `''` | 线条颜色（实线支持三参数 `linear-gradient`） |
| `textColor` | `string` | `''` | 文字颜色 |
| `textSize` | `number \| string` | `''` | 文字字号，数字按 px 处理 |
| `margin` | `number \| string` | `''` | 外边距：水平控制上下边距（默认 16px），垂直控制左右边距（默认 8px），支持 `0` |
| `height` | `number \| string` | `''` | 垂直分割线高度（默认 12px） |
| `customClass` | `string` | `''` | 根节点样式类 |
| `customLineClass` | `string` | `''` | 线条节点样式类 |
| `customTextClass` | `string` | `''` | 文字节点样式类 |

## 事件

| 事件 | 回调参数 | 说明 |
| --- | --- | --- |
| `click` | `(event: UniPointerEvent)` | 点击分割线时触发 |

## 插槽

| 插槽 | 作用域参数 | 说明 |
| --- | --- | --- |
| `default` | `{ direction, contentPosition }` | 自定义水平分割线中间内容 |

## CSS 变量

| 变量 | 说明 |
| --- | --- |
| `--vp-divider-line-color` / `--vp-divider-line-color-dark` | 分割线线条颜色 |
| `--vp-divider-text-color` / `--vp-divider-text-color-dark` | 分割线文字颜色 |
