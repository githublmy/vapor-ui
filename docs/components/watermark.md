---
pageClass: has-phone-preview
---

# Watermark 水印

零外部依赖的跨端页面与局部容器防泄密水印组件。支持整页覆盖与局部包裹双模式、单行与多行文本、图片与图文混排、奇偶行错位砖墙排布、任意旋转角度、深浅色主题自适应、图片灰度去色以及 Web 端防篡改自动恢复。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="watermark" title="Watermark 水印" />

## 基础用法

默认开启 `fullPage`，水印固定覆盖当前整个视口且不拦截页面点击与滚动；将 `fullPage` 设为 `false` 时，水印仅覆盖被包裹的局部内容区域：

```html
<!-- 整页水印 -->
<vp-watermark content="vapor-ui 内部资料" />

<!-- 局部容器水印 -->
<vp-watermark :full-page="false" content="vapor-ui 内部资料">
  <view class="doc-card">
    <text>敏感业务文档内容，内部按钮与滚动不受水印阻挡</text>
  </view>
</vp-watermark>
```

## 多行水印与错位排布

`content` 支持传入字符串数组或包含 `\n` 换行符的字符串以渲染多行信息（如姓名工号 + 日期时间）；默认开启 `stagger` 砖墙交错排布，也可通过 `textAlign` 控制多行文字对齐方式：

```html
<vp-watermark
  :full-page="false"
  :content="['林明远 · 工号 0421', '2026-12-29 机密文件']"
  :stagger="true"
  text-align="center"
  :gap-x="36"
  :gap-y="40"
>
  <view class="approval-panel">...</view>
</vp-watermark>
```

## 图片水印与图文混排

传入 `image` 可绘制品牌 Logo 等图片水印；同时传入 `image` 与 `content` 时会自动按图片在上、文字在下的方式组合排布，并可通过 `opacity` 与 `grayscale` 调整透明度与灰度效果：

```html
<vp-watermark
  :full-page="false"
  image="/static/logo.png"
  :image-width="32"
  :image-height="32"
  content="vapor-ui"
  :opacity="0.2"
  :grayscale="true"
>
  <view class="brand-canvas">...</view>
</vp-watermark>
```

## 自定义样式与动态控制

支持按需定制旋转角度、水平/垂直间距、起始偏移、颜色、字号、字重与斜体；通过 `visible` 可在不卸载组件的情况下快速显隐，局部容器内容高度异步变化时可调用实例方法 `refresh()` 主动重测刷新：

```html
<vp-watermark
  ref="wmRef"
  :visible="showWatermark"
  :full-page="false"
  content="vapor-ui 版权所有"
  :rotate="-30"
  :gap-x="48"
  :gap-y="48"
  color="rgba(37, 99, 235, 0.18)"
  :font-size="14"
  font-weight="bold"
  font-style="italic"
>
  <view class="preview-box">...</view>
</vp-watermark>
```

```ts
import type { WatermarkInstance } from '@/uni_modules/vapor-ui/components/vp-watermark/types'

const wmRef = ref<WatermarkInstance | null>(null)

function onAsyncContentLoaded() : void {
  wmRef.value?.refresh()
}
```

## 防篡改守护

Web 端默认开启 `monitor="true"`，使用 `MutationObserver` 监测水印覆盖层节点是否被删除或修改了 `style` / `class` / `hidden` 属性；一旦检测到异常篡改将立即重建水印层并触发 `@tamper` 事件：

```html
<vp-watermark
  content="ID 0421 · 禁止外传"
  :monitor="true"
  @tamper="onTamper"
/>
```

## 属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `content` | `string \| string[]` | `''` | 水印文字内容，支持字符串（可用 `\n` 换行）或字符串数组（多行水印） |
| `image` | `string` | `''` | 图片水印地址（支持本地静态资源、Base64 与网络图片，可与 `content` 组合使用） |
| `imageWidth` | `number` | `0` | 图片水印绘制宽度（px）；`<= 0` 时按比例自动适配 |
| `imageHeight` | `number` | `0` | 图片水印绘制高度（px）；`<= 0` 时按比例自动适配 |
| `width` | `number` | `120` | 单个水印内容区宽度（px，范围 `24 ~ 600`） |
| `height` | `number` | `64` | 单个水印内容区高度（px，范围 `20 ~ 600`） |
| `gapX` | `number` | `60` | 水印水平间距（px，范围 `0 ~ 400`） |
| `gapY` | `number` | `60` | 水印垂直间距（px，范围 `0 ~ 400`） |
| `offsetX` | `number` | `0` | 水印起始 X 轴偏移（px） |
| `offsetY` | `number` | `0` | 水印起始 Y 轴偏移（px） |
| `rotate` | `number` | `-22` | 水印旋转角度（deg，范围 `-180 ~ 180`） |
| `stagger` | `boolean` | `true` | 是否开启奇偶行错位砖墙交错排列 |
| `opacity` | `number` | `1` | 水印整体不透明度（`0 ~ 1`） |
| `color` | `string` | `''` | 水印文字颜色；留空自动跟随浅/深色主题（浅色 `rgba(15, 23, 42, 0.12)`，深色 `rgba(241, 245, 249, 0.14)`） |
| `fontSize` | `number` | `14` | 水印文字字号（px，范围 `10 ~ 48`） |
| `fontWeight` | `'normal' \| 'medium' \| 'bold' \| number` | `'normal'` | 水印文字字重 |
| `fontStyle` | `'normal' \| 'italic'` | `'normal'` | 水印文字字体风格 |
| `fontFamily` | `string` | `'sans-serif'` | 水印文字字体族 |
| `lineHeight` | `number` | `0` | 多行文字行高（px）；`<= 0` 时自动按 `Math.round(fontSize * 1.45)` 计算 |
| `textAlign` | `'left' \| 'center' \| 'right'` | `'center'` | 多行文字水平对齐方式 |
| `imageTextGap` | `number` | `6` | 图文同时存在时图片与文字的垂直间距（px，范围 `0 ~ 40`） |
| `grayscale` | `boolean` | `false` | 图片水印是否灰度去色处理（Web / 微信小程序离屏 Canvas 生效） |
| `fullPage` | `boolean` | `true` | 是否铺满整个页面视口（`fixed`）；设为 `false` 时仅覆盖默认插槽局部区域（`absolute`） |
| `zIndex` | `number` | `880` | 水印遮罩层层叠顺序 `z-index`（默认位于常规内容之上、导航栏与弹层之下；如需覆盖弹窗可调高至 `9700`） |
| `visible` | `boolean` | `true` | 是否显示水印层 |
| `monitor` | `boolean` | `true` | Web 端是否开启 `MutationObserver` 防篡改守护 |
| `customClass` | `string` | `''` | 根节点外部样式类 |

## 事件

| 事件名 | 回调参数 | 说明 |
| --- | --- | --- |
| `ready` | `payload: WatermarkReadyPayload` | 水印生成或刷新完成后触发，包含当前渲染模式 `mode`、周期瓦片宽高与步长 |
| `tamper` | `payload: WatermarkTamperPayload` | Web 端开启 `monitor` 监测到水印被移除（`removed`）或样式被篡改（`attribute`）并自动恢复时触发 |
| `error` | `payload: WatermarkErrorPayload` | 图片水印加载失败或离屏画布降级时触发 |

## 插槽

| 插槽名 | 说明 |
| --- | --- |
| `default` | 被水印覆盖的业务内容（`fullPage="false"` 时必填；`fullPage="true"` 时可留空独立挂载） |

## 实例方法

| 方法名 | 参数 | 返回值 | 说明 |
| --- | --- | --- | --- |
| `refresh` | — | `void` | 重新测量容器尺寸并刷新水印 |
| `getDataURL` | — | `string` | 获取当前生成的平铺瓦片 PNG DataURL（Web 与微信小程序离屏 Canvas 模式返回 DataURL，App 拍平网格模式返回空串） |

## 平台差异说明

- **渲染策略**：Web 端与微信小程序端通过离屏 Canvas 2D 生成无缝周期瓦片并经 CSS `background-image: repeat` 单节点平铺；App 蒸汽模式采用原生 `flatten` 拍平轻量网格瓦片渲染，三端保持一致的锚点坐标、错位砖墙节奏与点击滚动穿透体验。
- **图片水印跨域与灰度**：Web 端网络图片建议开启 CORS 响应头（`Access-Control-Allow-Origin`），以便 Canvas 正常导出与执行 `grayscale` 像素去色；微信小程序端使用网络图片时请在小程序后台配置合法域名。
- **防篡改守护**：`monitor` 属性基于浏览器 `MutationObserver`，仅在 Web 端生效；App 与小程序端不存在开发者工具改 DOM 场景，自动静默跳过。
