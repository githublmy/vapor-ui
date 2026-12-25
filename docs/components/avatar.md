---
pageClass: has-phone-preview
---

# Avatar 头像

用户或实体头像组件（`vp-avatar`）与叠放头像组容器（`vp-avatar-group`），支持图片、文字（可选智能姓名缩写）、图标与自定义插槽四种形态及自动降级，提供圆形/方形、4 档预设尺寸与自定义尺寸、语义实心/朴素色板、确定性随机色、点击大图预览、右下角角标插槽以及叠放头像截断计数。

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

## 头像组 `vp-avatar-group`

使用 `vp-avatar-group` 自动完成负间距叠放、隔离外框统一控制、`max-count` 截断显示 `+N` 计数块，支持组合式子组件与 `:items` 数据驱动双模式：

```html
<!-- 组合式子组件模式：自动继承 size / shape / bordered 并截断超出项 -->
<vp-avatar-group :max-count="4" @more="onMore">
  <vp-avatar text="陈" type="primary" />
  <vp-avatar text="林" type="success" />
  <vp-avatar text="周" type="warning" />
  <vp-avatar text="吴" type="danger" />
  <vp-avatar text="赵" type="info" />
</vp-avatar-group>

<!-- 数据驱动模式：配合 total 展示真实总人数、left-up 层叠与尾部追加按钮 -->
<vp-avatar-group
  :items="members"
  :max-count="3"
  :total="18"
  size="small"
  cascade="left-up"
  preview
  @item-click="onMemberClick"
  @more="onMore"
>
  <template #append>
    <vp-avatar icon="plus" size="small" type="primary" plain hover @click="onInvite" />
  </template>
</vp-avatar-group>
```

## 右下角角标

外层容器默认 `overflow: visible`，图片圆角由内层裁剪，因此通过 `#badge` 插槽放置的在线状态点或角标不会被裁切：

```html
<vp-avatar src="/static/logo.png" size="large">
  <template #badge>
    <view class="online-dot" />
  </template>
</vp-avatar>
```

## `vp-avatar` 属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `src` | `string` | `''` | 图片地址，空值或加载失败自动降级展示 `error` 插槽 / `text` / `icon` |
| `mode` | `ImageMode` | `'aspectFill'` | 图片裁剪缩放模式，与原生 `image` 一致 |
| `text` | `string` | `''` | 文字头像内容 |
| `initials` | `boolean` | `false` | 是否按中英文姓名习惯自动提取 1~2 位缩写 |
| `icon` | `string` | `'user'` | 兜底或图标头像名称（取自 `vp-icon`），传空串不显示图标 |
| `iconSize` | `number \| string` | `''` | 图标尺寸，未传时随 `size` 自动缩放 |
| `size` | `'mini' \| 'small' \| 'medium' \| 'large' \| number \| string` | `'medium'`（组内继承） | 头像尺寸（预设 24 / 32 / 40 / 56px 或自定义尺寸） |
| `shape` | `'circle' \| 'square'` | `'circle'`（组内继承） | 头像形状 |
| `radius` | `number \| string` | `''` | 自定义圆角（覆盖 `shape` 默认圆角，支持 `0`） |
| `type` | `'default' \| 'primary' \| 'success' \| 'warning' \| 'danger' \| 'info'` | `'default'` | 语义配色类型 |
| `plain` | `boolean` | `false` | 非 `default` 类型时切换为浅底彩字朴素风格 |
| `randomBgColor` | `boolean` | `false` | `type="default"` 时根据文本/地址确定性分配语义底色 |
| `bgColor` | `string` | `''` | 自定义背景色或三参数 `linear-gradient`（优先级高于 `type`） |
| `color` | `string` | `''` | 自定义文字与图标前景色 |
| `bordered` | `boolean \| null` | `false`（组内继承 `true`） | 是否显示 2px 外框描边 |
| `borderColor` | `string` | `''` | 自定义外框描边颜色（`bordered` 开启时生效） |
| `hover` | `boolean` | `false` | 是否开启按压态反馈 |
| `preview` | `boolean` | `false` | 图片加载成功时点击是否调用 `uni.previewImage` 预览大图 |
| `lazyLoad` | `boolean` | `true` | 图片懒加载（仅微信小程序、支付宝小程序、iOS 支持） |
| `fadeShow` | `boolean` | `false` | 图片淡入显示（仅 Android 支持） |
| `alt` | `string` | `''` | Web 端无障碍替代文本（`aria-label`） |
| `customClass` | `string` | `''` | 根节点样式类 |
| `customTextClass` | `string` | `''` | 文字节点样式类 |
| `customBadgeClass` | `string` | `''` | 右下角角标容器样式类 |

## `vp-avatar` 事件与插槽

| 事件 | 回调参数 | 说明 |
| --- | --- | --- |
| `click` | `(event: UniPointerEvent)` | 点击头像时触发 |
| `load` | `(event: ImageLoadEvent)` | 图片加载成功时触发 |
| `error` | `(event: ImageErrorEvent)` | 图片加载失败时触发 |

| 插槽 | 作用域参数 | 说明 |
| --- | --- | --- |
| `default` | `{ size, shape, failed }` | 自定义头像主体内容（最高优先级） |
| `error` | — | 图片加载失败时的自定义占位 |
| `badge` | — | 右下角在线状态点或角标 |

## `vp-avatar-group` 属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `items` | `AvatarGroupItem[]` | `[]` | 数据驱动模式的头像配置数组；未传时使用默认插槽 |
| `maxCount` | `number` | `0` | 最多显示的头像数量（`0` 不限制），超出折叠为 `+N` |
| `total` | `number \| null` | `null` | 外部总人数覆盖（适用于分页仅返回前若干头像的场景） |
| `size` | `AvatarSize` | `'medium'` | 统一下发给子头像的尺寸 |
| `shape` | `'circle' \| 'square'` | `'circle'` | 统一下发给子头像的形状 |
| `radius` | `number \| string` | `''` | 统一下发给子头像的自定义圆角 |
| `gap` | `number \| string \| null` | `null` | 相邻头像间距（负数叠放 / `0` 紧贴 / 正数间隔）；留空自动按尺寸采用约 `-25%` 叠放负间距 |
| `cascade` | `'right-up' \| 'left-up'` | `'right-up'` | 叠放层级方向：`right-up` 后者压在前者之上；`left-up` 前者压在后者之上 |
| `bordered` | `boolean` | `true` | 组内头像默认是否显示 2px 隔离外框 |
| `borderColor` | `string` | `''` | 组内隔离外框自定义颜色 |
| `showMore` | `boolean` | `true` | 存在超出项时是否显示尾部 `+N` 计数块 |
| `moreText` | `string` | `''` | 自定义溢出文案（留空自动展示 `+{count}`） |
| `moreMax` | `number` | `99` | 溢出数字上限（超出显示 `+{moreMax}`，`0` 不限制） |
| `moreBgColor` | `string` | `''` | 溢出计数块自定义背景色 |
| `moreColor` | `string` | `''` | 溢出计数块自定义文字颜色 |
| `preview` | `boolean` | `false` | `items` 模式下点击带图片头像是否调用 `uni.previewImage` 预览整组图片 |
| `customClass` | `string` | `''` | 容器根节点样式类 |
| `customMoreClass` | `string` | `''` | 尾部溢出计数块样式类 |

## `vp-avatar-group` 事件与插槽

| 事件 | 回调参数 | 说明 |
| --- | --- | --- |
| `more` | `{ count: number, total: number }` | 点击尾部 `+N` 溢出计数块时触发 |
| `item-click` | `(item: AvatarGroupItem, index: number, event: UniPointerEvent)` | `items` 模式下点击单个头像时触发 |

| 插槽 | 作用域参数 | 说明 |
| --- | --- | --- |
| `default` | — | 组合式子组件模式，放置一组 `vp-avatar` |
| `more` | `{ count, total, text }` | 自定义尾部 `+N` 溢出计数块 |
| `append` | — | 末尾追加内容（如添加成员按钮） |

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
| `--vp-avatar-group-more-bg` / `--vp-avatar-group-more-bg-dark` | 头像组 `+N` 溢出计数块底色 |
| `--vp-avatar-group-more-color` / `--vp-avatar-group-more-color-dark` | 头像组 `+N` 溢出计数块文字色 |
