---
pageClass: has-phone-preview
---

# Skeleton 骨架屏

在数据加载阶段以接近真实排版的灰块骨架占位，减少首屏白屏与布局跳动。提供 `paragraph` / `list` / `card` / `avatar-text` 四种内置预设与多组重复（`repeat`），也支持配合 `<vp-skeleton-item>` 在 `#template` 插槽内自由拼装任意骨架布局。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="skeleton" title="Skeleton 骨架屏" />

## 基础用法

`loading` 为 `true` 时显示骨架，为 `false` 时切换并淡入默认插槽中的真实内容：

```html
<vp-skeleton :loading="loading" avatar title :rows="3">
  <view class="article">真实内容</view>
</vp-skeleton>
```

## 预设布局与列表重复

```html
<!-- 列表首屏加载占位 -->
<vp-skeleton preset="list" :repeat="4" animation="shimmer" />

<!-- 卡片首屏占位 -->
<vp-skeleton preset="card" :rows="2" />
```

## 自定义骨架模板

通过 `#template` 插槽与 `<vp-skeleton-item>` 自由组合，子块自动继承父级 `animated` / `animation` / `round` / `bgColor`：

```html
<vp-skeleton :loading="loading" animation="shimmer">
  <template #template>
    <view style="display: flex; flex-direction: row; align-items: center;">
      <vp-skeleton-item variant="avatar" :size="44" />
      <view style="flex: 1; margin-left: 12px;">
        <vp-skeleton-item variant="title" width="50%" />
        <vp-skeleton-item variant="text" width="80%" style="margin-top: 8px;" />
      </view>
    </view>
  </template>
  <view>加载完成后的真实内容</view>
</vp-skeleton>
```

## API

### vp-skeleton Props

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `loading` | `boolean` | `true` | 是否处于加载中（`true` 显示骨架，`false` 显示默认插槽） |
| `preset` | `'paragraph' \| 'list' \| 'card' \| 'avatar-text'` | `'paragraph'` | 内置骨架预设布局 |
| `repeat` | `number` | `1` | 预设骨架重复渲染组数（`1 ~ 20`） |
| `repeatGap` | `number \| string` | `16` | 多组重复之间的垂直间距 |
| `title` | `boolean` | `true` | 是否显示标题占位行（`paragraph` 预设） |
| `titleWidth` | `number \| string` | `'40%'` | 标题行宽度 |
| `rows` | `number` | `3` | 段落行数（`0 ~ 20`） |
| `rowWidth` | `number \| string \| Array<number \| string>` | `''` | 段落行宽，支持单值或按行数组；缺省时多行末行自动为 `60%` |
| `rowHeight` | `number \| string` | `''` | 段落行高，留空默认 `14px` |
| `rowGap` | `number \| string` | `''` | 段落行间距，留空默认 `10px` |
| `avatar` | `boolean` | `false` | 是否显示头像占位（`paragraph` 预设） |
| `avatarSize` | `number \| string` | `40` | 头像占位尺寸 |
| `avatarShape` | `'circle' \| 'square'` | `'circle'` | 头像占位形状 |
| `round` | `boolean` | `false` | 条状与按钮骨架是否启用胶囊圆角 |
| `animated` | `boolean` | `true` | 是否开启动画 |
| `animation` | `'pulse' \| 'shimmer' \| 'none'` | `'pulse'` | 动画风格：呼吸脉冲 / 扫光 / 无动画 |
| `bgColor` | `string` | `''` | 自定义骨架块底色 |
| `fadeIn` | `boolean` | `true` | 加载完成切换真实内容时是否启用淡入 |
| `customClass` | `string` | `''` | 根节点样式类 |

### vp-skeleton Slots

| 插槽 | 说明 |
| --- | --- |
| `default` | `loading` 为 `false` 时展示的真实内容 |
| `template` | 自定义骨架模板，传入后替代内置预设 |

### vp-skeleton-item Props

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `variant` | `'text' \| 'title' \| 'rect' \| 'circle' \| 'avatar' \| 'image' \| 'button'` | `'text'` | 原子骨架块形态 |
| `width` | `number \| string` | `''` | 自定义宽度 |
| `height` | `number \| string` | `''` | 自定义高度 |
| `size` | `number \| string` | `''` | 圆形或头像快捷等宽高尺寸 |
| `radius` | `number \| string` | `''` | 自定义圆角 |
| `round` | `boolean \| null` | `null` | 是否启用胶囊圆角，未传时继承父级 |
| `animated` | `boolean \| null` | `null` | 是否开启动画，未传时继承父级 |
| `animation` | `'' \| 'pulse' \| 'shimmer' \| 'none'` | `''` | 动画风格，留空时继承父级 |
| `bgColor` | `string` | `''` | 自定义底色，留空时继承父级 |
| `customClass` | `string` | `''` | 根节点样式类 |

## 样式定制

| CSS 变量 | 说明 |
| --- | --- |
| `--vp-skeleton-bg` / `--vp-skeleton-bg-dark` | 骨架块背景色 |
| `--vp-skeleton-radius` | 文本与标题骨架默认圆角 |
| `--vp-skeleton-rect-radius` | 矩形与图片骨架默认圆角 |
| `--vp-skeleton-card-bg` / `--vp-skeleton-card-bg-dark` | `card` 预设外层卡片底色 |
| `--vp-skeleton-card-border` / `--vp-skeleton-card-border-dark` | `card` 预设外层卡片边框色 |
