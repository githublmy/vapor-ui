---
pageClass: has-phone-preview
---

# Table 数据表格

面向 uni-app x 蒸汽（Vapor）模式的双层拍平轻量数据表格，支持扁平列配置、表头吸顶、左侧列冻结、横向滚动、点击排序、底部汇总行、按列自定义插槽及深浅色自适应。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="table" title="Table 数据表格" />

## 双层拍平设计

1. **API 拍平**：单组件 `<vp-table :columns="columns" :data="rows" />` 数据驱动，无需嵌套 `<vp-table-column>` 子组件；自定义渲染通过统一的 `#cell` / `#header` 作用域插槽完成。
2. **渲染层 `flatten` 拍平**：纯展示数据单元格、不可排序表头单元格与汇总行单元格均按「父子 + 兄弟成组」方式静态开启 `flatten` 拍平（同时满足 Android / iOS / HarmonyOS 拍平优化条件），显著降低多行多列场景下的原生节点数；行容器承担单次点击事件，并在点击拍平单元格时通过列宽偏移表自动反算命中列派发 `cell-click`。
3. **按列隔离插槽**：在需要自定义渲染的列上配置 `customCell: true` 后，仅该列使用非拍平容器承载 `#cell` 插槽（保证插槽内的 `vp-button` / `vp-tag` / `vp-switch` 等交互组件事件完整可用），其余普通列继续保留 `flatten` 拍平渲染。

## 基础用法

```html
<template>
  <vp-table
    :columns="columns"
    :data="rows"
    row-key="id"
    highlight-current-row
    v-model:current-row-key="selectedKey"
    @row-click="onRowClick"
    @cell-click="onCellClick"
  />
</template>

<script setup lang="ts">
  import type { TableColumn, TableRow } from '@/uni_modules/vapor-ui/components/vp-table/types'

  const selectedKey = ref<string | number | null>('d1')

  const columns : TableColumn[] = [
    { field: 'dept', title: '部门', minWidth: 88 },
    { field: 'owner', title: '负责人', width: 76, align: 'center' },
    { field: 'revenue', title: '营收(万)', width: 84, align: 'right' },
    { field: 'rate', title: '达成率', width: 78, align: 'right' }
  ]

  const rows : TableRow[] = [
    { id: 'd1', dept: '政企研发部', owner: '林致远', revenue: 428.5, rate: '112%' },
    { id: 'd2', dept: '商业增长部', owner: '周清禾', revenue: 316.0, rate: '98%' }
  ]
</script>
```

> 空值（`null`、`undefined` 或空白字符串）默认保持留空不填占位符，`0` 与 `false` 正常展示；如需格式化文案请通过列的 `formatter` 返回。

## 排序与底部汇总行

在列配置上设置 `sortable: true` 即可点击表头按「升序 → 降序 → 默认」循环排序；设置 `show-summary` 开启底部汇总行（默认对每列有限数值自动求和，对单价/比率等不适合求和的列可设 `summable: false` 或传入自定义 `summaryMethod`）：

```html
<vp-table
  :columns="sortColumns"
  :data="salesRows"
  row-key="id"
  border
  stripe
  show-summary
  v-model:sort-by="sortBy"
  v-model:sort-order="sortOrder"
  @sort-change="onSortChange"
/>
```

服务端排序场景可开启 `remote-sort`，组件将仅更新排序指示状态并派发 `sort-change`，不在本地重排 `data`。

## 左右冻结列与表头吸顶

在列配置上设置 `fixed: 'left'`（或 `fixed: true`）即可将该列冻结在左侧，设置 `fixed: 'right'` 冻结在右侧，左右可同时冻结；向中间滚动区滑动查看其余列时，固定区靠中间一侧的边缘自动浮现柔和阴影分隔线；设置 `max-height` 后自动固定吸顶表头与吸底汇总行，表体区域支持双向滚动：

```html
<vp-table
  :columns="wideColumns"
  :data="longRows"
  row-key="id"
  max-height="220"
  border
  stripe
  show-index
  show-summary
/>
```

> 启用任一侧冻结列时，各区会自动采用统一显式行高与单行省略，保障三端逐行严格对齐；未启用冻结列时可在指定列上设置 `ellipsis: false` 允许自动折行撑高。

## 拍平 `#cell` 按列自定义插槽

在需要自定义的列上标记 `customCell: true`，在 `#cell` 中通过 `column.field` 分发渲染内容；普通列无需在插槽中手写兜底，自动由组件以 `flatten` 拍平方式渲染：

```html
<vp-table :columns="approvalColumns" :data="approvalRows" row-key="id" border>
  <template #cell="{ row, column, value }">
    <vp-tag
      v-if="column.field == 'status' && value != null && value != ''"
      size="small"
      :type="row.statusType"
    >{{ value }}</vp-tag>
    <view v-else-if="column.field == 'action'" @click.stop>
      <vp-button
        size="mini"
        variant="soft"
        type="primary"
        @click="onView(row)"
      >查看</vp-button>
    </view>
  </template>
</vp-table>
```

## 配合分页器（`vp-pagination`）

与 [`vp-pagination`](/components/pagination) 组合实现异步分页加载；翻页期间开启表格 `loading` 遮罩并禁用分页操作，避免重复请求：

```html
<template>
  <vp-table
    :columns="columns"
    :data="pagedRows"
    row-key="id"
    size="small"
    :loading="loading"
    stripe
    border
  />
  <vp-pagination
    v-model="page"
    :total="total"
    :page-size="pageSize"
    :disabled="loading"
    size="small"
    @change="fetchPage"
  />
</template>

<script setup lang="ts">
  const page = ref<number>(1)
  const pageSize = ref<number>(5)
  const total = ref<number>(23)
  const loading = ref<boolean>(false)
  const pagedRows = ref<TableRow[]>([])

  async function fetchPage(nextPage : number) {
    loading.value = true
    try {
      const res = await queryOrders(nextPage, pageSize.value)
      pagedRows.value = res.list
      total.value = res.total
    } finally {
      loading.value = false
    }
  }
</script>
```

## 属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `columns` | `TableColumn[]` | `[]` | 扁平列配置数组 |
| `data` | `TableRow[]` | `[]` | 表格行数据数组 |
| `rowKey` | `string \| ((row, index) => string \| number)` | `''` | 行唯一键字段名或提取函数，未传自动取 `row.id` / `row.key` / 行索引 |
| `size` | `'small' \| 'medium' \| 'large'` | `'medium'` | 表格密度档位 |
| `stripe` | `boolean` | `false` | 斑马纹交替行背景 |
| `border` | `boolean` | `false` | 完整网格边框与外框线 |
| `round` | `boolean` | `true` | 外框圆角 |
| `showHeader` | `boolean` | `true` | 是否显示表头 |
| `showIndex` | `boolean` | `false` | 是否显示自动序号列（有左固定列时自动冻结在最左） |
| `indexTitle` | `string` | `'#'` | 序号列表头标题 |
| `indexWidth` | `number` | `48` | 序号列宽度（px） |
| `maxHeight` | `number \| string` | `''` | 表体最大高度，设置后开启表头吸顶与表体纵向滚动 |
| `rowHeight` | `number` | `0` | 显式行高（px），`0` 表示按 `size` 自动计算（`38` / `44` / `52`） |
| `headerHeight` | `number` | `0` | 显式表头高度（px），`0` 表示按 `size` 自动计算（`38` / `42` / `48`） |
| `highlightCurrentRow` | `boolean` | `false` | 点击行是否高亮当前选中行 |
| `currentRowKey` | `string \| number \| null` | `null` | 当前高亮行唯一键，支持 `v-model:currentRowKey` |
| `clickable` | `boolean` | `true` | 行是否启用按压态反馈 |
| `sortBy` | `string` | `''` | 当前排序列 `field`，支持 `v-model:sortBy` |
| `sortOrder` | `'asc' \| 'desc' \| ''` | `''` | 当前排序方向，支持 `v-model:sortOrder` |
| `remoteSort` | `boolean` | `false` | 远程排序模式，开启后不在本地重排 `data` |
| `showSummary` | `boolean` | `false` | 是否显示底部汇总行 |
| `summaryText` | `string` | `''` | 汇总行首列标题，留空时读取语言包 `table.summary` |
| `summaryMethod` | `(columns, data) => Record<string, any>` | `null` | 自定义汇总行计算函数 |
| `loading` | `boolean` | `false` | 是否显示加载状态 |
| `loadingText` | `string` | `''` | 加载文案，留空时读取语言包 `table.loading` |
| `emptyText` | `string` | `''` | 空数据文案，留空时读取语言包 `table.empty` |
| `showScrollbar` | `boolean` | `false` | 滚动区是否显示滚动条 |
| `customClass` | `string` | `''` | 根节点外部样式类 |

## TableColumn 列配置

| 字段 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `field` | `string` | — | 字段标识（支持点路径如 `'user.name'`），同时作为列唯一键 |
| `title` | `string` | — | 表头标题 |
| `width` | `number \| string` | — | 固定列宽（数字按 px，支持 `'120px'` / `'200rpx'` / `'25%'`）；未传时为弹性列 |
| `minWidth` | `number` | `80` | 弹性列最小宽度（px） |
| `align` | `'left' \| 'center' \| 'right'` | `'left'` | 单元格对齐方式 |
| `headerAlign` | `'left' \| 'center' \| 'right'` | — | 表头对齐方式，未传继承 `align` |
| `fixed` | `boolean \| 'left' \| 'right'` | `false` | 冻结位置（`true` / `'left'` 冻结左侧，`'right'` 冻结右侧） |
| `sortable` | `boolean` | `false` | 是否支持点击表头排序 |
| `sortMethod` | `(a, b) => number` | — | 本地排序自定义比较函数 |
| `ellipsis` | `boolean` | `true` | 是否单行省略（无固定列时可设为 `false` 允许自动折行） |
| `formatter` | `(row, column, value, rowIndex) => string \| number \| null \| undefined` | — | 纯文本格式化函数（保持 `flatten` 拍平渲染） |
| `customCell` | `boolean` | `false` | 标记该列使用 `#cell` 插槽渲染，未标记列继续 `flatten` 拍平 |
| `customHeader` | `boolean` | `false` | 标记该列表头使用 `#header` 插槽渲染 |
| `summable` | `boolean` | `true` | 默认汇总模式下是否参与自动数值求和 |
| `cellClass` | `string` | `''` | 附加在单元格文本上的自定义样式类 |
| `hidden` | `boolean` | `false` | 是否隐藏该列 |

## 事件

| 事件名 | 载荷 | 说明 |
| --- | --- | --- |
| `row-click` | `{ row, rowIndex, rowKey }` | 点击数据行时触发 |
| `cell-click` | `{ row, column, value, rowIndex, colIndex }` | 点击数据单元格时触发（拍平单元格通过行内坐标反算命中列） |
| `sort-change` | `{ field, order, column }` | 排序列或方向变化时触发 |
| `update:sortBy` | `string` | `v-model:sortBy` 同步事件 |
| `update:sortOrder` | `'asc' \| 'desc' \| ''` | `v-model:sortOrder` 同步事件 |
| `update:currentRowKey` | `string \| number \| null` | `v-model:currentRowKey` 同步事件 |

## 插槽

| 插槽名 | 作用域参数 | 说明 |
| --- | --- | --- |
| `cell` | `{ row, column, value, rowIndex, colIndex }` | 单元格自定义内容（建议配合 `column.customCell: true` 按列启用） |
| `header` | `{ column, colIndex }` | 表头自定义内容（可配合 `column.customHeader: true` 按列启用） |
| `empty` | — | 自定义空态内容 |
| `loading` | — | 自定义加载态内容 |

## 方法

通过 `ref` 调用组件暴露方法：

| 方法名 | 参数 | 说明 |
| --- | --- | --- |
| `clearSort` | — | 清空当前排序状态 |
| `sort` | `(field: string, order: TableSortOrder)` | 编程式设置排序列与方向 |
| `setCurrentRow` | `(rowKey: string \| number \| null)` | 设置或取消当前高亮行 |
| `scrollToTop` | — | 表体纵向滚动回顶部（`maxHeight` 模式下生效） |
| `scrollToLeft` | — | 表体横向滚动回最左侧 |
| `refreshLayout` | — | 重新测量容器宽度并刷新列宽分配 |

## 样式定制

| CSS 变量 | 说明 |
| --- | --- |
| `--vp-table-bg` / `--vp-table-bg-dark` | 表格与常规行底色 |
| `--vp-table-radius` | 开启 `round` 时的外框圆角（默认 `4px`） |
| `--vp-table-header-bg` / `--vp-table-header-bg-dark` | 表头背景色 |
| `--vp-table-header-color` / `--vp-table-header-color-dark` | 表头文字色 |
| `--vp-table-sort-active-color` / `--vp-table-sort-active-color-dark` | 排序激活态表头文字色 |
| `--vp-table-text-color` / `--vp-table-text-color-dark` | 单元格正文文字色 |
| `--vp-table-index-color` / `--vp-table-index-color-dark` | 序号列文字色 |
| `--vp-table-stripe-bg` / `--vp-table-stripe-bg-dark` | 斑马纹偶行底色 |
| `--vp-table-current-bg` / `--vp-table-current-bg-dark` | 当前高亮行底色 |
| `--vp-table-hover-bg` / `--vp-table-hover-bg-dark` | 行 / 排序表头按压态底色 |
| `--vp-table-border-color` / `--vp-table-border-color-dark` | 外框、表头、纵向网格与汇总线色 |
| `--vp-table-row-border-color` / `--vp-table-row-border-color-dark` | 行间横分割线色 |
| `--vp-table-fixed-divider` / `--vp-table-fixed-divider-dark` | 固定列滚出投影时的分隔线色 |
| `--vp-table-summary-bg` / `--vp-table-summary-bg-dark` | 底部汇总行底色 |
| `--vp-table-summary-color` / `--vp-table-summary-color-dark` | 底部汇总行文字色 |
| `--vp-table-empty-color` / `--vp-table-empty-color-dark` | 空态提示文字色 |
| `--vp-table-loading-bg` / `--vp-table-loading-bg-dark` | 已有数据时的加载遮罩底色 |
