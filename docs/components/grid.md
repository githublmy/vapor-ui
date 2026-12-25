---
pageClass: has-phone-preview
---

# Grid 宫格

均分网格布局容器，由 `vp-grid` 与 `vp-grid-item` 组合而成，常用于首页金刚区、个人中心功能入口与数据看板；支持 1–8 列配置、无重叠网格线 / 间距卡片双形态、正方形格子、图标彩色底块、数字徽标与小红点提醒、路由跳转及三处自定义插槽。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="grid" title="Grid 宫格" />

## 基础用法

```html
<vp-grid :column-num="4" :radius="12">
  <vp-grid-item icon="shopping" text="商城" :badge="6" />
  <vp-grid-item icon="wallet" text="钱包" dot />
  <vp-grid-item icon="gift" text="礼券" :badge="120" />
  <vp-grid-item icon="star" text="收藏" />
</vp-grid>
```

## 金刚区彩色底块与间距卡片

设置 `gutter` 后自动切换为独立卡片宫格，搭配 `icon-bg` 可快速构建金刚区入口。

```html
<vp-grid :column-num="4" :gutter="10" :radius="12" :icon-size="20">
  <vp-grid-item
    icon="home"
    icon-color="#ffffff"
    icon-bg="linear-gradient(to bottom, #3b82f6, #2563eb)"
    text="首页"
  />
  <vp-grid-item
    icon="fire"
    icon-color="#ffffff"
    icon-bg="linear-gradient(to bottom, #f97316, #ea580c)"
    text="热门"
    badge="Hot"
  />
</vp-grid>
```

## 正方形与横向排布

```html
<!-- 3 列正方形宫格 -->
<vp-grid :column-num="3" :gutter="10" :radius="12" square>
  <vp-grid-item icon="camera" text="拍照" />
  <vp-grid-item icon="calendar" text="日程" dot />
  <vp-grid-item icon="mail" text="邮件" :badge="12" />
</vp-grid>

<!-- 2 列横向左对齐 -->
<vp-grid :column-num="2" :gutter="10" direction="horizontal" :center="false">
  <vp-grid-item icon="thunderbolt" icon-color="#2563eb" text="极速审批" />
  <vp-grid-item icon="bulb" icon-color="#b45309" text="智能助手" />
</vp-grid>
```

## API

### Grid Props

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `columnNum` | `number` | `4` | 列数（`1 ~ 8`） |
| `iconSize` | `number \| string` | `24` | 统一下发的图标尺寸（数字按 `px`） |
| `gutter` | `number \| string` | `0` | 格子间距；大于 `0` 时切换为独立卡片模式 |
| `border` | `boolean` | `true` | 是否显示边框（无间距为网格细线，有间距为单格描边） |
| `center` | `boolean` | `true` | 是否居中对齐格子内容 |
| `square` | `boolean` | `false` | 是否将每个格子固定为正方形 |
| `clickable` | `boolean` | `true` | 是否开启点击按压反馈 |
| `direction` | `'vertical' \| 'horizontal'` | `'vertical'` | 图标与文字的排列方向 |
| `reverse` | `boolean` | `false` | 是否调换图标与文字顺序 |
| `bgColor` | `string` | `''` | 自定义格子背景色 |
| `radius` | `number \| string` | `''` | 圆角大小（无间距作用于外容器，有间距作用于每个卡片） |
| `customClass` | `string` | `''` | 根节点外部样式类 |

### GridItem Props

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `text` | `string` | `''` | 文字内容（留空不渲染） |
| `icon` | `string` | `''` | 内置图标名称（来自 `vp-icon`） |
| `iconColor` | `string` | `''` | 图标颜色 |
| `iconSize` | `number \| string` | `''` | 单项图标尺寸，覆盖父级 `iconSize` |
| `iconBg` | `string` | `''` | 图标圆角底色（支持色值与三参数线性渐变） |
| `badge` | `string \| number` | `''` | 图标右上角徽标内容（`0` 与空值默认不渲染） |
| `badgeMax` | `number` | `99` | 数字徽标截断上限，传 `0` 不限 |
| `dot` | `boolean` | `false` | 图标右上角小红点（与 `badge` 共存时优先 `badge`） |
| `disabled` | `boolean` | `false` | 是否禁用 |
| `url` | `string` | `''` | 点击后自动跳转的页面路径 |
| `linkType` | `'navigateTo' \| 'redirectTo' \| 'switchTab' \| 'reLaunch'` | `'navigateTo'` | 路由跳转方式 |
| `customClass` | `string` | `''` | 根节点外部样式类 |

### GridItem Events

| 事件 | 参数 | 说明 |
| --- | --- | --- |
| `click` | `{ index: number, text: string, url: string }` | 点击格子时触发（禁用态不触发） |

### GridItem Slots

| 插槽 | 说明 |
| --- | --- |
| `default` | 完全自定义格子内容 |
| `icon` | 自定义图标区域 |
| `text` | 自定义文字区域 |

### Grid 方法（ref）

| 方法 | 说明 |
| --- | --- |
| `measure()` | 重新测量容器宽度并刷新 `square` 正方形高度 |
