---
pageClass: has-phone-preview
---

# Table 数据表格

面向 uni-app x 蒸汽（Vapor）模式的双层拍平轻量数据表格，支持扁平列配置、表头吸顶、左右列冻结、横向滚动、点击排序、底部汇总行、行多选/单选、展开行、大表纵向虚拟滚动、树形表格（含父子联动勾选与懒加载）、按列自定义插槽及深浅色自适应。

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

> 启用任一侧冻结列时，若存在多行换行单元格，会自动批量测量左固定、中间滚动与右固定三区行高并按最大值逐行齐平；若希望紧凑单行展示，可设置 `ellipsis`（`true`）开启全表单行省略。

## 表头合并（`colSpan`）

在合并起点的列上设置 `colSpan` 即可把紧随其后的若干列的表头合并为一个单元格，合并格宽度自动取被合并列的宽度之和，被覆盖的列不再单独渲染表头；表体仍按原列逐格渲染，数据列配置与取数方式不变：

```ts
const mergeColumns : TableColumn[] = [
  { field: 'dept', title: '部门 / 负责人', colSpan: 2, align: 'center' },
  { field: 'owner', title: '负责人', width: 80, align: 'center' },
  { field: 'revenue', title: '业绩指标', colSpan: 2, align: 'center' },
  { field: 'rate', title: '达成率', width: 80, align: 'right' }
]
```

- 合并仅在**同一分区**内生效：左侧冻结列、中间滚动列、右侧冻结列各自独立合并，`colSpan` 超出所在分区时自动截断到分区末尾。
- 合并格的标题、对齐与排序沿用起点列配置（`title` / `headerAlign` / `sortable`）；`#header` 插槽同样作用于合并格。
- 合并只影响表头，`cell-click` 与行内单元格结构保持原样。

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

## 行选择（多选 / 单选）

开启 `selectable` 后自动在表格最左侧展示选择列（存在左固定列时随左固定区一并冻结），通过 `selection-type` 切换复选框多选（`'checkbox'`，表头自带全选/半选态）与单选（`'radio'`），并通过 `row-selectable` 禁用特定行：

```html
<vp-table
  ref="selectTableRef"
  :columns="columns"
  :data="rows"
  row-key="id"
  border
  selectable
  selection-type="checkbox"
  v-model:selected-row-keys="selectedKeys"
  :row-selectable="(row) => !row.locked"
  @selection-change="onSelectionChange"
/>
```

## 展开行（`#expand` 插槽与手风琴）

开启 `expandable` 并提供 `#expand` 作用域插槽即可在行下方展开结构化详情；支持 `accordion` 手风琴互斥、`row-expandable` 按行控制可展开性、`expand-row-by-click` 点击整行切换以及 `expandAll()` / `collapseAll()` 实例方法：

```html
<vp-table
  :columns="columns"
  :data="rows"
  row-key="id"
  border
  expandable
  accordion
  v-model:expanded-row-keys="expandedKeys"
  :row-expandable="(row) => row.hasDetail !== false"
>
  <template #expand="{ row }">
    <view class="detail-box">
      <text>负责人：{{ row.owner }} ｜ 备注：{{ row.remark }}</text>
    </view>
  </template>
</vp-table>
```

> 当展开行与左右冻结列或虚拟滚动组合使用时，展开区将按 `expandHeight`（默认 `120px`）统一锁定高度以保障三区对齐与偏移计算精确；普通表格（无冻结列与虚拟滚动且 `expandHeight="0"`）则按内容自然撑开。

## 大表纵向虚拟滚动

数据量达到数百至数千行时，开启 `virtual` 配合 `max-height`（未传 `max-height` 时自动按 `360px` 启用纵滚容器），表体采用固定槽位环形池原地复用与方向前瞻缓冲机制，滚动过程中零节点创建/销毁、仅增量更新离屏槽位，大幅降低快速滑动时的短暂白屏概率；同时完整兼容左右冻结列、表头全选、点击排序、底部汇总行与 `scrollToRow(index)` 精准跳转：

```html
<vp-table
  ref="virtualTableRef"
  :columns="wideColumns"
  :data="bigRows"
  row-key="id"
  max-height="260"
  virtual
  :virtual-threshold="40"
  :virtual-buffer="16"
  selectable
  v-model:selected-row-keys="selectedKeys"
  show-index
  show-summary
  border
  stripe
/>
```

## 树形表格（父子联动勾选）

开启 `tree` 后自动解析嵌套 `children` 子节点（可通过 `tree-props` 自定义字段名），在首列（或 `tree-field` 指定列）渲染层级缩进与折叠箭头，其余普通列继续保留 `flatten` 拍平渲染；支持：

- **父子联动勾选**（默认 `check-strictly="false"`）：勾选父节点自动级联选中所有可选后代（跳过 `row-selectable` 禁用的行），子节点部分选中时祖先自动呈现行级半选态 `-`，全部可选子节点勾选后自动晋升父节点；设为 `check-strictly` 可切换为父子独立勾选。
- **树内同级排序与防重复汇总**：本地排序按层级逐层对兄弟节点排序，不打散父子关系；开启 `show-summary` 时默认按 `summary-scope="root"` 仅汇总顶层根节点（也可切换为 `'leaf'` 或 `'all'`），避免父子节点重复累加。
- **异步懒加载**：配置 `lazy` 与 `load-children` 并在行数据标记 `hasChildren: true`，点击箭头时按需加载子节点并在加载完成后自动衔接父子勾选态。

```html
<vp-table
  ref="treeTableRef"
  :columns="treeColumns"
  :data="treeRows"
  row-key="id"
  tree
  border
  selectable
  :check-strictly="false"
  v-model:selected-row-keys="treeSelectedKeys"
  v-model:tree-expanded-keys="treeExpandedKeys"
  show-summary
/>
```

## 多行自动换行（冻结列自动对齐）

表格默认允许单元格多行自动换行（`ellipsis` 默认为 `false`），按内容长短自然撑开行高：

- **默认全表自动换行**：无需额外配置即自动换行；个别列如需单行截断，可在列配置上单独设置 `columns[i].ellipsis = true`。
- **切换全表单行省略**：在 `<vp-table>` 上设置 `ellipsis`（即 `:ellipsis="true"`）可开启全表单行省略，个别列仍可通过 `columns[i].ellipsis = false` 单独允许换行。
- **长串断行与显式换行符**：自动支持无空格长单号 / URL 断行以及文案中的 `\n` 显式换行。
- **左右冻结列动态行高同步**：普通表、吸顶限高表（`max-height`）与树形表在启用左/右 `fixed` 冻结列时，会自动测量左固定区、中间滚动区与右固定区的每行自然高度并按最大值逐行齐平；排序、展开树节点、数据更新或容器宽度变化时自动重算（若在隐藏标签页内首次渲染，切换显示后可调用 `refreshLayout()` 触发重算）。
- **单行限制场景**：开启 `virtual` 虚拟滚动或 `spanMethod` 表体合并层时，为保证固定偏移定位与合并网格对齐，仍强制单行省略。

```html
<vp-table
  :columns="[
    { field: 'orderNo', title: '单号', width: 98, fixed: 'left' },
    { field: 'desc', title: '变更说明', width: 156 },
    { field: 'tag', title: '备注(单行)', width: 92, ellipsis: true },
    { field: 'review', title: '审批意见', width: 96, fixed: 'right' }
  ]"
  :data="rows"
  row-key="id"
  border
/>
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
| `ellipsis` | `boolean` | `false` | 全表默认是否单行超长省略；默认 `false` 允许自动换行，设为 `true` 开启单行省略（单列可通过 `columns[i].ellipsis` 单独覆盖；冻结列自动同步行高；虚拟滚动与 `spanMethod` 合并层强制单行） |
| `showIndex` | `boolean` | `false` | 是否显示自动序号列（有左固定列时自动冻结在最左） |
| `indexTitle` | `string` | `'#'` | 序号列表头标题 |
| `indexWidth` | `number` | `48` | 序号列宽度（px） |
| `selectable` | `boolean` | `false` | 是否开启行选择列（有左固定列时随左固定区冻结） |
| `selectionType` | `'checkbox' \| 'radio'` | `'checkbox'` | 行选择模式：复选框多选 / 单选 |
| `selectedRowKeys` | `Array<string \| number>` | `[]` | 已选中行键集合，支持 `v-model:selectedRowKeys` |
| `selectionWidth` | `number` | `44` | 选择列宽度（px） |
| `rowSelectable` | `(row, rowIndex) => boolean` | `null` | 控制单行是否允许勾选，返回 `false` 禁用该行选择控件 |
| `expandable` | `boolean` | `false` | 是否开启展开行功能，配合 `#expand` 插槽展示展开内容 |
| `expandedRowKeys` | `Array<string \| number>` | `[]` | 已展开行键集合，支持 `v-model:expandedRowKeys` |
| `expandWidth` | `number` | `40` | 展开控制列宽度（px） |
| `expandHeight` | `number` | `0` | 展开区固定高度（px）；`0` 时普通表自然撑开，冻结列/虚拟滚动模式默认按 `120px` 锁定对齐 |
| `accordion` | `boolean` | `false` | 展开行是否启用手风琴互斥模式 |
| `rowExpandable` | `(row, rowIndex) => boolean` | `null` | 控制单行是否允许展开，返回 `false` 隐藏该行展开箭头 |
| `expandRowByClick` | `boolean` | `false` | 点击行主体时是否同步切换展开/收起 |
| `tree` | `boolean` | `false` | 是否开启树形表格模式（解析嵌套子节点，支持缩进展开、树内同级排序与父子联动勾选） |
| `treeProps` | `{ children?: string; hasChildren?: string }` | `{ children: 'children', hasChildren: 'hasChildren' }` | 树形数据子节点与懒加载标识字段映射 |
| `treeField` | `string` | `''` | 承载树形缩进与折叠箭头的列 `field`；留空默认落到首列（左固定列优先） |
| `treeIndent` | `number` | `16` | 树形每层级缩进像素（px，内置移动端窄屏深层上限保护） |
| `treeExpandedKeys` | `Array<string \| number>` | `[]` | 已展开树节点键集合，支持 `v-model:treeExpandedKeys` |
| `defaultExpandAll` | `boolean` | `false` | 树形模式初始化是否默认展开全部有子节点的行（未传非空 `treeExpandedKeys` 时生效） |
| `checkStrictly` | `boolean` | `false` | 树形多选时是否取消父子联动勾选（`false` 联动含行级半选态，`true` 独立勾选） |
| `lazy` | `boolean` | `false` | 是否开启树形子节点异步懒加载 |
| `loadChildren` | `(row, rowIndex, rowKey) => Promise<TableRow[]>` | `null` | 树形异步加载子节点函数（需配合 `lazy` 与行上 `hasChildren: true`） |
| `summaryScope` | `'root' \| 'leaf' \| 'all' \| ''` | `''` | 底部汇总统计口径：留空时树表默认 `'root'`（防父子重复累加）、普通表默认 `'all'` |
| `maxHeight` | `number \| string` | `''` | 表体最大高度，设置后开启表头吸顶与表体纵向滚动 |
| `virtual` | `boolean` | `false` | 是否开启大表纵向虚拟滚动（未传 `maxHeight` 时自动按 `360px` 启用） |
| `virtualThreshold` | `number` | `40` | 虚拟滚动启用行数阈值，超过该值才启用窗口切片 |
| `virtualBuffer` | `number` | `16` | 虚拟滚动视口上下缓冲行数（结合方向前瞻与环形槽位池防快速滑动白屏） |
| `rowHeight` | `number` | `0` | 显式行高（px），`0` 表示按 `size` 自动计算（`38` / `44` / `52`） |
| `spanMethod` | `({ row, rowIndex, column, colIndex }) => { rowSpan, colSpan } \| [rowSpan, colSpan] \| number` | `null` | 表体合并回调（分区内生效，仅平表 `tree` / `expandable` 关闭时可用） |
| `summarySpanMethod` | 同 `spanMethod`（`row` 为汇总行数据对象） | `null` | 合计行单元格合并回调，需配合 `show-summary` 使用 |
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
| `ellipsis` | `boolean` | 继承表格 `ellipsis`（默认 `false`） | 是否单行省略；设为 `true` 开启单行截断，默认自动换行（支持左右冻结列自动行高对齐；虚拟滚动与 `spanMethod` 合并层强制单行） |
| `formatter` | `(row, column, value, rowIndex) => string \| number \| null \| undefined` | — | 纯文本格式化函数（保持 `flatten` 拍平渲染） |
| `customCell` | `boolean` | `false` | 标记该列使用 `#cell` 插槽渲染，未标记列继续 `flatten` 拍平 |
| `customHeader` | `boolean` | `false` | 标记该列表头使用 `#header` 插槽渲染 |
| `summable` | `boolean` | `true` | 默认汇总模式下是否参与自动数值求和 |
| `cellClass` | `string` | `''` | 附加在单元格文本上的自定义样式类 |
| `hidden` | `boolean` | `false` | 是否隐藏该列 |
| `colSpan` | `number` | `1` | 表头横向合并列数（仅合并表头，表体仍按原列渲染；跨分区自动截断到分区末尾） |

## 表体合并（`spanMethod`）

传入 `spanMethod` 可按行列动态合并表体单元格，规则与 Element Plus / el-table 一致：回调接收 `{ row, rowIndex, column, colIndex }`，返回 `{ rowSpan, colSpan }`、`[rowSpan, colSpan]` 或单个数字（等价 `colSpan`），默认 `[1, 1]`：

```ts
function spanMethod({ row, rowIndex, column } : TableSpanPayload) : [number, number] {
  if (column.field == 'group') {
    if (rowIndex > 0 && rows[rowIndex - 1].group == row.group) return [1, 1]
    let span = 1
    while (rowIndex + span < rows.length && rows[rowIndex + span].group == row.group) span++
    return [span, 1]
  }
  return [1, 1]
}
```

```html
<vp-table :columns="columns" :data="rows" row-key="id" border :span-method="spanMethod" />
```

- `spanMethod` 仅对合并起点的单元格调用，被跨行 / 跨列覆盖的单元格不再调用；`rowSpan` / `colSpan` 会按剩余行数与所属分区剩余列数自动截断。
- 合并只在所属分区（左冻结 / 中间滚动 / 右冻结）内生效，跨分区会自动截断；表头 `colSpan` 与表体 `spanMethod` 互不影响，可同时使用。
- 合并后的网格采用绝对定位渲染，行高统一取 `size` / `rowHeight`；支持冻结列、横向 / 纵向滚动、虚拟滚动、行选择列、序号列、`#cell` 插槽、行点击与单元格点击事件。
- 暂不支持与 `tree`、`expandable` 同时使用（同时传入时 `spanMethod` 不生效，按普通平表渲染）。
- 若合计行也需要合并，可额外传 `summarySpanMethod`（载荷与 `spanMethod` 相同，`row` 为汇总行数据对象），例如让「合计」跨前两列显示：`if (column.field == 'group') return [1, 2]`（配合 `show-summary` 与 `summary-method` 使用）。

## 事件

| 事件名 | 载荷 | 说明 |
| --- | --- | --- |
| `row-click` | `{ row, rowIndex, rowKey }` | 点击数据行时触发 |
| `cell-click` | `{ row, column, value, rowIndex, colIndex }` | 点击数据单元格时触发（拍平单元格通过行内坐标反算命中列） |
| `sort-change` | `{ field, order, column }` | 排序列或方向变化时触发 |
| `update:sortBy` | `string` | `v-model:sortBy` 同步事件 |
| `update:sortOrder` | `'asc' \| 'desc' \| ''` | `v-model:sortOrder` 同步事件 |
| `update:currentRowKey` | `string \| number \| null` | `v-model:currentRowKey` 同步事件 |
| `update:selectedRowKeys` | `Array<string \| number>` | `v-model:selectedRowKeys` 同步事件 |
| `selection-change` | `{ keys, rows }` | 选中集合变化时触发 |
| `select` | `{ row, rowIndex, rowKey, selected, keys, rows }` | 手动勾选或取消勾选单行时触发 |
| `select-all` | `{ selected, keys, rows }` | 点击表头全选复选框时触发 |
| `update:expandedRowKeys` | `Array<string \| number>` | `v-model:expandedRowKeys` 同步事件 |
| `expand-change` | `{ row, rowIndex, rowKey, expanded, expandedKeys }` | 展开或收起某行时触发 |
| `update:treeExpandedKeys` | `Array<string \| number>` | `v-model:treeExpandedKeys` 同步事件 |
| `tree-expand-change` | `{ row, rowIndex, rowKey, level, expanded, expandedKeys }` | 展开或收起树节点时触发 |

## 插槽

| 插槽名 | 作用域参数 | 说明 |
| --- | --- | --- |
| `cell` | `{ row, column, value, rowIndex, colIndex }` | 单元格自定义内容（建议配合 `column.customCell: true` 按列启用） |
| `header` | `{ column, colIndex }` | 表头自定义内容（可配合 `column.customHeader: true` 按列启用） |
| `expand` | `{ row, rowIndex, rowKey }` | 展开行自定义详情内容 |
| `empty` | — | 自定义空态内容 |
| `loading` | — | 自定义加载态内容 |

## 方法

通过 `ref` 调用组件暴露方法：

| 方法名 | 参数 | 说明 |
| --- | --- | --- |
| `clearSort` | — | 清空当前排序状态 |
| `sort` | `(field: string, order: TableSortOrder)` | 编程式设置排序列与方向 |
| `setCurrentRow` | `(rowKey: string \| number \| null)` | 设置或取消当前高亮行 |
| `toggleRowSelection` | `(rowKey: string \| number, selected?: boolean)` | 切换或指定单行选中状态 |
| `toggleAllSelection` | — | 切换当前数据全选状态（`checkbox` 模式） |
| `clearSelection` | — | 清空全部已选行 |
| `getSelectionRows` | — | 返回当前数据中命中的已选行数组 |
| `toggleRowExpansion` | `(rowKey: string \| number, expanded?: boolean)` | 切换或指定单行展开状态 |
| `expandAll` | — | 展开全部可展开行（手风琴模式下展开首条） |
| `collapseAll` | — | 收起全部已展开行 |
| `toggleTreeExpansion` | `(rowKey: string \| number, expanded?: boolean)` | 切换或指定树节点展开状态 |
| `expandAllTree` | — | 展开树形表格全部可展开节点 |
| `collapseAllTree` | — | 收起树形表格全部已展开节点 |
| `scrollToRow` | `(rowIndex: number)` | 纵向滚动定位至指定下标行（兼容虚拟滚动与展开行） |
| `scrollToTop` | — | 表体纵向滚动回顶部（`maxHeight` / `virtual` 模式下生效） |
| `scrollToLeft` | — | 表体横向滚动回最左侧 |
| `refreshLayout` | — | 重新测量容器宽度、刷新列宽分配并重算冻结列换行行高 |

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
| `--vp-table-selected-bg` / `--vp-table-selected-bg-dark` | 行选择勾选态底色 |
| `--vp-table-current-bg` / `--vp-table-current-bg-dark` | 当前高亮行底色 |
| `--vp-table-checkbox-border` / `--vp-table-checkbox-border-dark` | 选择列未选中框边框色 |
| `--vp-table-checkbox-active` / `--vp-table-checkbox-active-dark` | 选择列激活态填充与单选圆点色 |
| `--vp-table-checkbox-disabled-bg` / `--vp-table-checkbox-disabled-bg-dark` | 选择列禁用态复选框/单选框底色 |
| `--vp-table-checkbox-disabled-border` / `--vp-table-checkbox-disabled-border-dark` | 选择列禁用态复选框/单选框边框色 |
| `--vp-table-expand-bg` / `--vp-table-expand-bg-dark` | 展开详情区底色 |
| `--vp-table-hover-bg` / `--vp-table-hover-bg-dark` | 行 / 排序表头按压态底色 |
| `--vp-table-border-color` / `--vp-table-border-color-dark` | 外框、表头、纵向网格与汇总线色 |
| `--vp-table-row-border-color` / `--vp-table-row-border-color-dark` | 行间横分割线色 |
| `--vp-table-fixed-divider` / `--vp-table-fixed-divider-dark` | 固定列滚出投影时的分隔线色 |
| `--vp-table-summary-bg` / `--vp-table-summary-bg-dark` | 底部汇总行底色 |
| `--vp-table-summary-color` / `--vp-table-summary-color-dark` | 底部汇总行文字色 |
| `--vp-table-empty-color` / `--vp-table-empty-color-dark` | 空态提示文字色 |
| `--vp-table-loading-bg` / `--vp-table-loading-bg-dark` | 已有数据时的加载遮罩底色 |
