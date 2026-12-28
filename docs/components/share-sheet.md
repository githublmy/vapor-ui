---
pageClass: has-phone-preview
---

# ShareSheet 分享面板

底部弹出的多渠道分享面板，基于 `vp-popup` 构建；支持一维单行与二维多行分组横向滚动、内置常用渠道图标与配色预设（微信、朋友圈、QQ、微博、复制链接、生成海报、二维码、下载、更多）、自定义图片与三参数线性渐变底块、右上角徽标、禁用项及微信小程序 `open-type="share"` 原生转发支持。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="share-sheet" title="ShareSheet 分享面板" />

## 基础用法

```html
<vp-share-sheet
  v-model="visible"
  title="立即分享给好友"
  :options="options"
  @select="onSelect"
/>
```

```ts
import type { ShareSheetOption } from '@/uni_modules/vapor-ui/components/vp-share-sheet/types'

const visible = ref(false)
const options: ShareSheetOption[] = [
  { name: '微信', value: 'wechat', icon: 'wechat', openType: 'share' },
  { name: '朋友圈', value: 'moments', icon: 'moments' },
  { name: 'QQ', value: 'qq', icon: 'qq' },
  { name: '微博', value: 'weibo', icon: 'weibo' },
  { name: '复制链接', value: 'link', icon: 'link' }
]
```

## 多行分组与自定义底块

`options` 传入二维数组即可自动渲染多行横向滚动面板，并在行间展示细分隔线：

```ts
const multiOptions: ShareSheetOption[][] = [
  [
    { name: '微信好友', value: 'wechat', icon: 'wechat', badge: '推荐', openType: 'share' },
    { name: '朋友圈', value: 'moments', icon: 'moments' },
    { name: 'QQ', value: 'qq', icon: 'qq' }
  ],
  [
    { name: '生成海报', value: 'poster', icon: 'poster', description: '长图保存' },
    { name: '二维码', value: 'qrcode', icon: 'qrcode' },
    { name: '复制链接', value: 'link', icon: 'link' }
  ]
]
```

## API

### Props

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | `boolean` | `false` | 是否显示 |
| `options` | `ShareSheetOption[] \| ShareSheetOption[][]` | `[]` | 分享渠道配置（一维单行 / 二维多行） |
| `title` | `string` | `''` | 顶部主标题 |
| `description` | `string` | `''` | 顶部副说明文字 |
| `cancelText` | `string \| null` | 语言包默认 | 底部取消按钮文案，传 `""` 隐藏 |
| `round` | `boolean` | `true` | 顶部是否圆角 |
| `maskClosable` | `boolean` | `true` | 点击遮罩是否关闭 |
| `closeOnClickOption` | `boolean` | `true` | 选中渠道后是否自动关闭面板 |
| `safeAreaInsetBottom` | `boolean` | `true` | 是否适配底部安全区 |
| `zIndex` | `number` | `9200` | 弹层层级 |
| `customClass` | `string` | `''` | 根节点外部样式类 |

### ShareSheetOption

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `name` | `string` | 渠道名称（必填） |
| `value` | `string \| number` | 业务标识值 |
| `description` | `string` | 名称下方简短说明 |
| `icon` | `string` | 内置预设键（`wechat` / `moments` / `qq` / `weibo` / `link` / `poster` / `qrcode` / `download` / `more`）或任意 `vp-icon` 名称 |
| `image` | `string` | 自定义圆形图片地址，优先级高于 `icon` |
| `iconColor` | `string` | 自定义图标前景色 |
| `bgColor` | `string` | 自定义圆形底块颜色（支持三参数 `linear-gradient`） |
| `badge` | `string \| number` | 右上角徽标（如 `"推荐"` / `"New"`） |
| `disabled` | `boolean` | 是否禁用 |
| `openType` | `string` | 微信小程序端透传原生按钮 `open-type`（如 `"share"`） |

### Events

| 事件 | 参数 | 说明 |
| --- | --- | --- |
| `update:modelValue` | `visible: boolean` | 显隐变化同步 |
| `select` | `(option, index, rowIndex)` | 点击可用渠道项时触发 |
| `cancel` | — | 点击取消按钮或遮罩关闭时触发 |
| `close` | — | 面板关闭时触发 |

### Slots

| 插槽 | 作用域参数 | 说明 |
| --- | --- | --- |
| `header` / `title` / `description` | — | 自定义顶部标题与说明区域 |
| `option` | `{ option, index, rowIndex }` | 自定义单个渠道项 |
| `footer` | — | 渠道列表与取消按钮之间的扩展区 |

## 样式定制

| CSS 变量 | 说明 |
| --- | --- |
| `--vp-share-sheet-bg` / `--vp-share-sheet-bg-dark` | 面板背景色 |
| `--vp-share-sheet-title-color` / `--vp-share-sheet-title-color-dark` | 标题文字色 |
| `--vp-share-sheet-desc-color` / `--vp-share-sheet-desc-color-dark` | 说明文字色 |
| `--vp-share-sheet-name-color` / `--vp-share-sheet-name-color-dark` | 渠道名称文字色 |
| `--vp-share-sheet-icon-bg` / `--vp-share-sheet-icon-bg-dark` | 默认圆形图标底色 |
| `--vp-share-sheet-divider` / `--vp-share-sheet-divider-dark` | 多行分隔线颜色 |
| `--vp-share-sheet-gap-bg` / `--vp-share-sheet-gap-bg-dark` | 取消按钮上方分隔条背景色 |
| `--vp-share-sheet-cancel-color` / `--vp-share-sheet-cancel-color-dark` | 取消按钮文字色 |
| `--vp-share-sheet-row-height` / `--vp-share-sheet-row-desc-height` | 单行渠道区高度（默认 `106px`，含副说明行默认 `124px`） |
