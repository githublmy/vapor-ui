---
pageClass: has-phone-preview
---

# Waterfall 瀑布流

跨端多列瀑布流布局容器，支持 `1 ~ 6` 列与 `minColumnWidth` 响应式自适应列数；内置智能最短列同步排布（基于原图尺寸 / 宽高比 / 自定义估算函数零闪烁秒排）、无高度元数据时的真实 DOM 列高渐进平衡、顺序轮询三种模式，原生支持分页增量追加不跳列、原位数据更新、单项删除保序、内置默认卡片、多列交错骨架占位及底部加载状态条集成。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="waterfall" title="Waterfall 瀑布流" />

## 基础用法（自定义卡片插槽）

推荐由后端随列表返回图片原始 `width` / `height` 或 `aspectRatio`（宽 / 高），搭配 `extra-height` 指定卡片文案区域高度，组件在默认 `mode="auto"` 下会自动按单列实际宽度换算 `imageHeight` 并同步落入最短列，首屏零闪烁、滚动零抖动。

```html
<template>
  <vp-waterfall
    :list="feedList"
    :columns="2"
    :column-gap="10"
    :row-gap="10"
    :extra-height="80"
    :load-status="loadStatus"
    @item-click="onCardClick"
    @load-more="loadNextPage"
  >
    <template #default="{ item, columnWidth, imageHeight }">
      <view class="goods-card">
        <vp-image
          :src="item.image"
          mode="aspectFill"
          :style="{ width: columnWidth + 'px', height: imageHeight + 'px' }"
        />
        <view class="goods-body">
          <text class="goods-title" :max-lines="2">{{ item.title }}</text>
          <text class="goods-price">¥{{ item.price }}</text>
        </view>
      </view>
    </template>
  </vp-waterfall>
</template>
```

## 配合 `scroll-view` 实现下拉刷新与上滑自动加载

`vp-waterfall` 为纯流式布局容器，既可放在页面自然流中配合页面生命周期 `onPullDownRefresh` / `onReachBottom`，也可放入定高 `<scroll-view>` 配合原生下拉刷新与 `@scrolltolower` 实现局部瀑布流分页（自定义 `slot="refresher"` 需置于 `<scroll-view>` 末尾并显式声明宽高，兼容 App 三端）。

```html
<template>
  <scroll-view
    class="feed-scroll"
    direction="vertical"
    :refresher-enabled="true"
    :refresher-triggered="refreshing"
    :refresher-threshold="48"
    refresher-default-style="none"
    :lower-threshold="60"
    @refresherpulling="onPulling"
    @refresherrefresh="onRefresh"
    @refresherrestore="onRestore"
    @scrolltolower="onReachBottom"
  >
    <vp-waterfall
      :list="feedList"
      :columns="2"
      :padding="12"
      :extra-height="72"
      :load-status="loadStatus"
      @load-more="onReachBottom"
      @retry="onReachBottom"
    >
      <template #default="{ item, imageHeight }">
        <!-- 自定义卡片 -->
      </template>
    </vp-waterfall>

    <!-- 自定义下拉刷新区：置于 scroll-view 末尾并显式设置宽高 -->
    <view slot="refresher" class="feed-refresher">
      <vp-loading v-if="refreshing" size="small" type="info" :show="true" />
      <text class="feed-refresher-text">{{ refresherText }}</text>
    </view>
  </scroll-view>
</template>
```

## 无宽高元数据实测平衡（`mode="measure"`）

当卡片仅包含不定长文本或无法预先获取尺寸时，组件会自动（或显式设置 `mode="measure"`）测量每列真实渲染高度，逐项补入当前最短列。

```html
<vp-waterfall :list="notes" :columns="2" mode="measure" :add-time="20">
  <template #default="{ item }">
    <view class="note-card">
      <text class="note-title">{{ item.title }}</text>
      <text class="note-body">{{ item.content }}</text>
    </view>
  </template>
</vp-waterfall>
```

## 响应式列数（`min-column-width`）

传入 `min-column-width` 后，组件会根据容器实际宽度与 `column-gap` 自动计算最佳列数（上限由 `max-columns` 约束），窗口尺寸或横竖屏变化时自动重排并触发 `column-change`。

```html
<vp-waterfall
  :list="items"
  :min-column-width="150"
  :max-columns="4"
  :column-gap="10"
  :row-gap="10"
  @column-change="onColumnChange"
>
  <template #default="{ item, imageHeight }">
    <!-- 自定义卡片 -->
  </template>
</vp-waterfall>
```

## 内置默认卡片（零插槽）

不传 `#default` 插槽时，组件会按 `imageKey` / `titleKey` / `descKey` 自动渲染内置圆角卡片，开箱适配深浅色主题与点击按压态。

```html
<vp-waterfall :list="cards" :columns="2" :card-radius="12" card-shadow @item-click="onCardClick" />
```

## 首屏骨架占位与空态

当 `list` 为空且 `loading` 为 `true` 时，组件自动按当前列数与间距渲染交错高度的多列瀑布流骨架，也可通过 `#loading` / `#empty` 插槽完全定制。

```html
<vp-waterfall :list="list" :loading="firstLoading" :skeleton-count="6">
  <template #default="{ item }">
    <!-- 自定义卡片 -->
  </template>
  <template #empty>
    <vp-empty description="暂无推荐内容" />
  </template>
</vp-waterfall>
```

## 增量更新与原位交互约定

- **分页追加**：向 `list` 尾部追加新页数据（`list.value = [...list.value, ...more]` 或 `list.value.push(...more)`）时，组件仅分配新增尾部条目，已有卡片不发生跳列。
- **原位更新**：修改单条数据的点赞、收藏等状态，或以相同键序替换数组时，组件仅原地刷新内容，不触发整表重排。
- **单项删除**：从 `list` 移除部分元素（保序子序列）或调用实例 `remove(key)` 时，仅移除目标卡片，其余列保持稳定；如需立即均衡各列，可调用 `relayout()`。

## API

### Props

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `list` | `any[]` | `[]` | 瀑布流数据源数组 |
| `columns` | `number` | `2` | 列数（`1 ~ 6`）；开启 `minColumnWidth` 时作为测量前兜底列数 |
| `minColumnWidth` | `number \| string` | `0` | 响应式最小列宽（数字按 `px`，支持 `px`/`rpx`）；`> 0` 时自动推导列数 |
| `maxColumns` | `number` | `6` | 响应式列数上限（`1 ~ 6`，仅 `minColumnWidth > 0` 时生效） |
| `columnGap` | `number \| string` | `10` | 列间水平间距（数字按 `px`，支持 `px`/`rpx`） |
| `rowGap` | `number \| string` | `10` | 同列卡片垂直间距（数字按 `px`，支持 `px`/`rpx`） |
| `padding` | `number \| string \| [number \| string, number \| string]` | `0` | 外容器内边距；单值表示四边统一，`[上下, 左右]` 分别指定 |
| `mode` | `'auto' \| 'measure' \| 'order'` | `'auto'` | 排布策略：`auto` 智能最短列、`measure` 始终实测列高、`order` 顺序轮询 |
| `itemKey` | `string \| ((item, index) => string \| number)` | `'id'` | 唯一键字段名（支持点路径如 `'meta.id'`）或提取函数 |
| `widthKey` | `string` | `'width'` | 媒体原始宽度字段名 |
| `heightKey` | `string` | `'height'` | 媒体原始高度（搭配 `widthKey`）或显式高度（`px`）字段名 |
| `aspectRatioKey` | `string` | `'aspectRatio'` | 媒体宽高比（宽 / 高）字段名 |
| `extraHeight` | `number` | `0` | 按比例估算总高时叠加的附加区域高度（`px`） |
| `minImageHeight` | `number` | `0` | 计算 `imageHeight` 的最小钳制高度（`px`，`0` 不限制） |
| `maxImageHeight` | `number` | `0` | 计算 `imageHeight` 的最大钳制高度（`px`，`0` 不限制） |
| `estimateHeight` | `(item, index, columnWidth) => number \| null \| undefined` | — | 自定义高度估算函数（`mode="auto"` 下优先级最高） |
| `addTime` | `number` | `30` | 实测列高模式下逐项插入的等待间隔（`0 ~ 500` ms） |
| `imageKey` | `string` | `'image'` | 默认内置卡片的图片字段名 |
| `titleKey` | `string` | `'title'` | 默认内置卡片的标题字段名 |
| `descKey` | `string` | `'desc'` | 默认内置卡片的说明字段名 |
| `imageMode` | `'' \| 'aspectFill' \| 'widthFix' \| 'aspectFit' \| 'scaleToFill'` | `''` | 默认内置卡片图片裁剪模式（留空时有计算高度取 `aspectFill`，否则取 `widthFix`） |
| `cardRadius` | `number \| string` | `12` | 默认内置卡片与骨架卡片圆角 |
| `cardBorder` | `boolean` | `true` | 默认内置卡片是否显示细描边 |
| `cardShadow` | `boolean` | `false` | 默认内置卡片是否显示轻阴影 |
| `clickable` | `boolean` | `true` | 是否派发 `item-click` 及默认卡片按压反馈 |
| `loading` | `boolean` | `false` | 首屏加载态（`list` 为空时展示多列骨架或 `#loading`） |
| `skeletonCount` | `number` | `6` | 内置多列骨架占位卡片数量（`1 ~ 20`） |
| `showEmpty` | `boolean` | `true` | `list` 为空且非加载态时是否展示空态 |
| `emptyText` | `string` | `''` | 空态提示文案（留空取语言包 `waterfall.empty`） |
| `loadingText` | `string` | `''` | 首屏加载无障碍提示文案（留空取语言包 `waterfall.loading`） |
| `loadStatus` | `'' \| 'loadmore' \| 'loading' \| 'nomore' \| 'error'` | `''` | 底部集成 `vp-load-more` 状态条（非空且有数据时渲染） |
| `safeAreaInsetBottom` | `boolean` | `false` | 底部是否适配全面屏安全区 |
| `customClass` | `string` | `''` | 根节点外部样式类 |
| `customColumnClass` | `string` | `''` | 单列容器外部样式类 |
| `customItemClass` | `string` | `''` | 单项包裹容器外部样式类 |

### Events

| 事件 | 参数 | 说明 |
| --- | --- | --- |
| `item-click` | `{ item, index, column, columnIndex, key }` | 点击卡片条目时触发（`clickable="true"` 时） |
| `layout-complete` | `{ columnCount, columnWidth, columnHeights, totalCount }` | 本批次排布或增量追加完成时触发 |
| `column-change` | `columnCount: number` | 有效列数发生变化时触发 |
| `load-more` | — | 点击底部 `vp-load-more` 加载更多时触发 |
| `retry` | — | 点击底部 `vp-load-more` 失败态重试时触发 |

### Slots

| 插槽 | 作用域参数 | 说明 |
| --- | --- | --- |
| `default` | `{ item, index, column, columnIndex, columnWidth, imageHeight, itemKey }` | 自定义单个瀑布流卡片内容 |
| `header` | — | 顶部通栏区域（位于多列上方） |
| `footer` | — | 底部通栏区域（位于多列下方） |
| `empty` | — | 自定义空态内容 |
| `loading` | — | 自定义首屏加载占位内容 |

### 方法（ref）

| 方法 | 返回值 | 说明 |
| --- | --- | --- |
| `relayout()` | `Promise<void>` | 重新测量容器宽度并对当前 `list` 执行全量重排 |
| `clear()` | `void` | 清空已渲染列与高度记录 |
| `remove(key)` | `boolean` | 按唯一键原地移除指定条目（返回是否命中移除） |
| `measure()` | `Promise<{ containerWidth, columnWidth, columnHeights }>` | 重新测量容器宽、单列宽及各列当前真实高度 |
| `getColumns()` | `WaterfallEntry[][]` | 获取当前各列已分配条目的浅拷贝快照 |
| `getColumnHeights()` | `number[]` | 获取当前各列累计或实测高度快照 |

### 主题变量

支持通过 `--vp-waterfall-card-bg`、`-card-border`、`-card-hover-bg`、`-card-radius`、`-media-bg`、`-title-color`、`-desc-color`、`-empty-color`、`-skeleton-bg`、`-skeleton-card-bg` 及对应 `-dark` 后缀变量定制外观，详见 [主题定制](/guide/theming#瀑布流变量)。
