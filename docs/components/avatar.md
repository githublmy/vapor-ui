---
pageClass: has-phone-preview
---

# Avatar 头像

用户或实体头像组件，支持图片、文字（可选智能姓名缩写）、图标与自定义插槽四种形态及自动降级，提供圆形/方形、4 档预设尺寸与自定义尺寸、语义实心/朴素色板、确定性随机色、点击大图预览与右下角角标插槽。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="avatar" title="Avatar 头像" />

## 基础用法

```html
<vp-avatar src="/static/logo.png" />
<vp-avatar text="林" type="primary" />
<vp-avatar icon="user" />
```

## 尺寸与形状

内置 `mini`（24px）/ `small`（32px）/ `medium`（40px，默认）/ `large`（56px）四档尺寸，也可直接传数字（px）或带单位长度字符串；`shape` 支持 `circle`（默认）与 `square`。

```html
<vp-avatar size="mini" src="/static/logo.png" />
<vp-avatar size="small" src="/static/logo.png" />
<vp-avatar size="medium" src="/static/logo.png" />
<vp-avatar size="large" src="/static/logo.png" />
<vp-avatar :size="48" shape="square" src="/static/logo.png" />
```

## 文字缩写与降级展示

展示优先级：`default` 插槽 > 有效图片 `src` > `error` 插槽（仅加载失败时）> `text` > `icon`。

开启 `initials` 后会自动按姓名习惯提取 1~2 位缩写（英文多词取首字母大写如 `"Alice Chen"` → `"AC"`，中文超过 2 字取后 2 字如 `"张小明"` → `"小明"`）；配合 `random-bg-color` 可根据文本确定性分配语义色：

```html
<vp-avatar text="张小明" initials random-bg-color />
<vp-avatar text="Alice Chen" initials random-bg-color />
<vp-avatar src="/static/not-exist.png" text="兜底" type="warning" />
```

## 语义配色与朴素风格

```html
<vp-avatar text="P" type="primary" />
<vp-avatar text="S" type="success" />
<vp-avatar text="W" type="warning" />
<vp-avatar text="D" type="danger" />
<vp-avatar text="I" type="info" />

<vp-avatar text="P" type="primary" plain />
<vp-avatar text="S" type="success" plain />
```

## 右下角角标与头像叠放

外层容器默认 `overflow: visible`，图片圆角由内层裁剪，因此通过 `#badge` 插槽放置的在线状态点或角标不会被裁切；开启 `bordered` 可为叠放头像添加表面色外框：

```html
<vp-avatar src="/static/logo.png" size="large">
  <template #badge>
    <view class="online-dot" />
  </template>
</vp-avatar>

<vp-avatar text="陈" type="primary" bordered />
```

## 属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `src` | `string` | `''` | 图片地址，空值或加载失败自动降级展示 `error` 插槽 / `text` / `icon` |
| `mode` | `ImageMode` | `'aspectFill'` | 图片裁剪缩放模式，与原生 `image` 一致 |
| `text` | `string` | `''` | 文字头像内容 |
| `initials` | `boolean` | `false` | 是否按中英文姓名习惯自动提取 1~2 位缩写 |
| `icon` | `string` | `'user'` | 兜底或图标头像名称（取自 `vp-icon`），传空串不显示图标 |
| `iconSize` | `number \| string` | `''` | 图标尺寸，未传时随 `size` 自动缩放 |
| `size` | `'mini' \| 'small' \| 'medium' \| 'large' \| number \| string` | `'medium'` | 头像尺寸（预设 24 / 32 / 40 / 56px 或自定义尺寸） |
| `shape` | `'circle' \| 'square'` | `'circle'` | 头像形状 |
| `radius` | `number \| string` | `''` | 自定义圆角（覆盖 `shape` 默认圆角，支持 `0`） |
| `type` | `'default' \| 'primary' \| 'success' \| 'warning' \| 'danger' \| 'info'` | `'default'` | 语义配色类型 |
| `plain` | `boolean` | `false` | 非 `default` 类型时切换为浅底彩字朴素风格 |
| `randomBgColor` | `boolean` | `false` | `type="default"` 时根据文本/地址确定性分配语义底色 |
| `bgColor` | `string` | `''` | 自定义背景色或三参数 `linear-gradient`（优先级高于 `type`） |
| `color` | `string` | `''` | 自定义文字与图标前景色 |
| `bordered` | `boolean` | `false` | 是否显示 2px 外框描边 |
| `hover` | `boolean` | `false` | 是否开启按压态反馈 |
| `preview` | `boolean` | `false` | 图片加载成功时点击是否调用 `uni.previewImage` 预览大图 |
| `lazyLoad` | `boolean` | `true` | 图片懒加载（仅微信小程序、支付宝小程序、iOS 支持） |
| `fadeShow` | `boolean` | `false` | 图片淡入显示（仅 Android 支持） |
| `alt` | `string` | `''` | Web 端无障碍替代文本（`aria-label`） |
| `customClass` | `string` | `''` | 根节点样式类 |
| `customTextClass` | `string` | `''` | 文字节点样式类 |
| `customBadgeClass` | `string` | `''` | 右下角角标容器样式类 |

## 事件

| 事件 | 回调参数 | 说明 |
| --- | --- | --- |
| `click` | `(event: UniPointerEvent)` | 点击头像时触发 |
| `load` | `(event: ImageLoadEvent)` | 图片加载成功时触发 |
| `error` | `(event: ImageErrorEvent)` | 图片加载失败时触发 |

## 插槽

| 插槽 | 作用域参数 | 说明 |
| --- | --- | --- |
| `default` | `{ size, shape, failed }` | 自定义头像主体内容（最高优先级） |
| `error` | — | 图片加载失败时的自定义占位 |
| `badge` | — | 右下角在线状态点或角标 |

## CSS 变量

| 变量 | 说明 |
| --- | --- |
| `--vp-avatar-bg` / `--vp-avatar-bg-dark` | 默认中性底色 |
| `--vp-avatar-text-color` / `--vp-avatar-text-color-dark` | 默认文字颜色 |
| `--vp-avatar-border-color` / `--vp-avatar-border-color-dark` | `bordered` 外框描边颜色 |
| `--vp-avatar-{type}-bg` / `--vp-avatar-{type}-bg-dark` | 语义实心背景色（`primary / success / warning / danger / info`） |
| `--vp-avatar-{type}-fg` / `--vp-avatar-{type}-fg-dark` | 语义实心前景色 |
| `--vp-avatar-{type}-plain-bg` / `--vp-avatar-{type}-plain-bg-dark` | 语义朴素背景色 |
| `--vp-avatar-{type}-plain-fg` / `--vp-avatar-{type}-plain-fg-dark` | 语义朴素前景色 |
