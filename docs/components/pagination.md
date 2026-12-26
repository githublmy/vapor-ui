---
pageClass: has-phone-preview
---

# Pagination 分页器

列表分页导航组件。支持「多页码」与「简洁」两种形态：多页码形态在页数较多时自动折叠两端为省略号，且可见按钮数恒定，翻页时宽度不抖动；总页数可由 `total` + `pageSize` 推导或直接指定 `pageCount`。另提供三档尺寸、圆形页码、箭头图标上下页、整体禁用、单页自动隐藏以及上一页 / 下一页 / 页码 / 信息自定义插槽。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="pagination" title="Pagination 分页器" />

## 基础用法

通过 `v-model` 绑定当前页，`total` 与 `pageSize` 决定总页数。

```html
<vp-pagination v-model="page" :total="200" :page-size="10" @change="onChange" />
```

## 更多可见页码

`maxButtons` 控制多页码形态下最多可见的按钮数（含首尾页与省略号），最小 `5`，偶数会自动补为奇数。

```html
<vp-pagination v-model="page" :page-count="50" :max-buttons="7" size="small" />
```

## 简洁模式

`mode="simple"` 仅显示「当前页 / 总页数」，适合窄屏或列表底部。

```html
<vp-pagination v-model="page" mode="simple" :total="95" />
```

## 尺寸、圆形与箭头图标

```html
<vp-pagination v-model="page" :page-count="9" size="small" />
<vp-pagination v-model="page" :page-count="9" round arrow />
<vp-pagination v-model="page" :page-count="9" size="large" round arrow />
```

## 自定义文案与页码插槽

```html
<vp-pagination v-model="page" :page-count="12" prev-text="上翻" next-text="下翻">
  <template #page="{ page, active }">
    <text :class="active ? 'page-active' : 'page'">{{ 'P' + page }}</text>
  </template>
</vp-pagination>
```

::: tip 插槽内文字样式
蒸汽模式下文字样式不继承，自定义插槽内的 `<text>` 需自行设置颜色；激活页底色为主题色，文字建议使用白色（深色模式为深色）。
:::

## 整体禁用与单页隐藏

```html
<vp-pagination v-model="page" :page-count="8" disabled />
<vp-pagination v-model="page" :total="8" hide-on-single-page />
```

## API

### Props

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | `number` | `1` | 当前页码（从 1 开始），超出范围时按 `[1, 总页数]` 钳制显示 |
| `total` | `number` | `0` | 数据总条数，与 `pageSize` 一起推导总页数 |
| `pageSize` | `number` | `10` | 每页条数；小于 1 或非法值回退为 `10` |
| `pageCount` | `number` | `0` | 直接指定总页数；大于 `0` 时优先于 `total` / `pageSize`。总页数至少为 `1` |
| `mode` | `'multi' \| 'simple'` | `'multi'` | 形态：多页码 / 简洁（当前页 / 总页数） |
| `size` | `'small' \| 'medium' \| 'large'` | `'medium'` | 尺寸档位（按钮高度 `28 / 32 / 38px`） |
| `maxButtons` | `number` | `5` | 多页码形态下最多可见按钮数（含首尾页与省略号），范围 `5 ~ 15`，偶数自动补为奇数 |
| `round` | `boolean` | `false` | 按钮是否为圆形胶囊 |
| `arrow` | `boolean` | `false` | 上一页 / 下一页使用箭头图标代替文字 |
| `disabled` | `boolean` | `false` | 是否整体禁用 |
| `hideOnSinglePage` | `boolean` | `false` | 仅有一页时隐藏整个分页器 |
| `prevText` | `string` | `''` | 上一页文案，为空时取当前语言词条（`pagination.prev`） |
| `nextText` | `string` | `''` | 下一页文案，为空时取当前语言词条（`pagination.next`） |
| `customClass` | `string` | `''` | 根节点外部样式类 |

### Events

| 事件 | 参数 | 说明 |
| --- | --- | --- |
| `update:modelValue` | `page: number` | 页码变化同步 |
| `change` | `page: number` | 页码切换生效后触发（点击当前页、禁用状态不触发） |

### Slots

| 插槽 | 作用域 | 说明 |
| --- | --- | --- |
| `prev` | `{ disabled }` | 自定义上一页内容 |
| `next` | `{ disabled }` | 自定义下一页内容 |
| `page` | `{ page, active }` | 自定义页码内容（仅多页码形态） |
| `info` | `{ current, pageCount }` | 自定义「当前页 / 总页数」（仅简洁形态） |

### 方法（ref）

| 方法 | 说明 |
| --- | --- |
| `goTo(page)` | 跳转到指定页（自动钳制并触发事件） |
| `prev()` | 上一页 |
| `next()` | 下一页 |

### 主题变量

| 变量 | 说明 |
| --- | --- |
| `--vp-pagination-bg` / `-border` / `-text-color` | 页码按钮底色、描边与文字色 |
| `--vp-pagination-active-bg` / `-active-color` | 当前页底色与文字色 |
| `--vp-pagination-hover-bg` | 按压态底色 |
| `--vp-pagination-disabled-bg` / `-disabled-color` | 禁用态底色与文字色 |
| `--vp-pagination-ellipsis-color` | 省略号颜色 |
| `--vp-pagination-info-color` / `-info-active-color` | 简洁模式总页数与当前页文字色 |

以上变量均提供 `-dark` 后缀的深色模式版本。
