/**
 * vp-table 轻量数据表格类型定义
 * 采用拍平式列配置（columns 数组），无需嵌套 <vp-table-column> 子组件。
 */

/** 列内容对齐方式 */
export type TableAlign = 'left' | 'center' | 'right'

/** 排序方向 */
export type TableSortOrder = 'asc' | 'desc' | ''

/** 表格尺寸密度 */
export type TableSize = 'small' | 'medium' | 'large'

/** 行选择模式：checkbox 多选 / radio 单选 */
export type TableSelectionType = 'checkbox' | 'radio'

/** 行唯一键 */
export type TableRowKey = string | number

/** 单行数据记录 */
export type TableRow = Record<string, any>

/** 单列扁平配置 */
export type TableColumn = {
	/** 数据字段标识（支持点路径如 'user.name'），同时作为列唯一键 */
	field : string
	/** 表头标题 */
	title : string
	/** 固定列宽（数字按 px，支持 '120px' / '25%'）；未传则作为弹性列自适应铺满 */
	width? : number | string
	/** 最小列宽（px），默认 80 */
	minWidth? : number
	/** 单元格对齐方式，默认 'left' */
	align? : TableAlign
	/** 表头对齐方式，未传时继承 align */
	headerAlign? : TableAlign
	/** 冻结位置：true / 'left' 冻结在左侧，'right' 冻结在右侧 */
	fixed? : boolean | 'left' | 'right'
	/** 是否支持点击表头排序（asc → desc → 无序循环） */
	sortable? : boolean
	/** 自定义本地排序比较函数（sortable=true 且 remoteSort=false 时生效） */
	sortMethod? : (a : TableRow, b : TableRow) => number
	/** 是否启用单行超长省略；未传时继承表格 ellipsis（默认 false 允许自动换行，冻结列自动同步行高；虚拟滚动与 spanMethod 合并层强制单行） */
	ellipsis? : boolean
	/** 纯文本格式化函数（保留 flatten 拍平性能；空值返回 ''） */
	formatter? : (row : TableRow, column : TableColumn, value : any, rowIndex : number) => string | number | null | undefined
	/** 是否由 #cell 作用域插槽自定义渲染该列（未标记的列自动走 flatten 拍平纯文本渲染） */
	customCell? : boolean
	/** 是否由 #header 作用域插槽自定义渲染该列表头 */
	customHeader? : boolean
	/** 开启 showSummary 且未传 summaryMethod 时，该列是否参与自动数值求和，默认 true */
	summable? : boolean
	/** 附加在单元格文本上的自定义样式类 */
	cellClass? : string
	/** 是否隐藏该列，默认 false */
	hidden? : boolean
	/** 表头横向合并列数（默认 1；仅合并表头，表体仍按原列渲染；超出所在分区时自动截断到分区末尾） */
	colSpan? : number
}

/** 表头单元格（按 colSpan 合并后的渲染单元，覆盖到的后续列不再单独渲染表头） */
export type TableHeaderCell = {
	/** 合并起点列 */
	col : ResolvedTableColumn
	/** 实际合并列数（在所属分区内截断后） */
	span : number
	/** 合并后的总宽度（px） */
	spanWidth : number
	/** 是否为所属分区的最后一个表头单元格 */
	isLast : boolean
}

/** 表体合并返回格式：{ rowSpan, colSpan } / [rowSpan, colSpan] / 单数字 colSpan */
export type TableBodySpanResult =
	| { rowSpan? : number; colSpan? : number }
	| [number, number]
	| number
	| null
	| undefined

/** 表体合并回调载荷 */
export type TableSpanPayload = {
	row : TableRow
	rowIndex : number
	column : TableColumn
	colIndex : number
}

/** 表体合并方法：返回从当前单元格起向下跨行数与向右跨列数 */
export type TableSpanMethod = (payload : TableSpanPayload) => TableBodySpanResult

/** 表体合并单元格（坐标为所属分区内 px，样式渲染由 TableBodyMergeCell 驱动） */
export type TableBodyMergeCell = {
	/** 起始行下标 */
	rowIndex : number
	/** 起始列 */
	column : ResolvedTableColumn
	/** 向下跨行数（在分区与数据范围内截断后） */
	rowSpan : number
	/** 向右跨列数（在分区内截断后） */
	colSpan : number
	/** 分区内左偏移（px） */
	left : number
	/** 合并后总宽度（px） */
	width : number
	/** 是否为所属分区末列（控制右边框） */
	isLast : boolean
}

/** 表体合并区域渲染上下文（由 vp-table 传入合并层子组件） */
export type TableMergeZoneContext = {
	/** 分区总宽（px） */
	zoneWidth : number
	/** 固定行高（px） */
	rowHeight : number
	/** 密度档位 */
	size : TableSize
	/** 是否显示网格边框 */
	border : boolean
	/** 是否斑马纹 */
	stripe : boolean
	/** 是否启用行按压态 */
	clickable : boolean
	/** 是否高亮当前行 */
	highlightCurrentRow : boolean
	/** 当前高亮行键 */
	currentRowKey : TableRowKey | null
	/** 是否在分区内显示选择列 */
	showSelection : boolean
	/** 是否在分区内显示序号列 */
	showIndex : boolean
	/** 选择列宽（px） */
	selectionWidth : number
	/** 序号列宽（px） */
	indexWidth : number
	/** 行选择模式 */
	selectionType : TableSelectionType
}

/** 合并层单元格点击载荷 */
export type TableMergeCellClickPayload = {
	rowIndex : number
	cell : TableBodyMergeCell
}

/** 内部解析后的规范化列对象（携带像素宽度、起始偏移与区域归属） */
export type ResolvedTableColumn = TableColumn & {
	/** 在原始可见列中的全局索引 */
	colIndex : number
	/** 规范化后的对齐方式 */
	resolvedAlign : TableAlign
	/** 规范化后的表头对齐方式 */
	resolvedHeaderAlign : TableAlign
	/** 是否冻结在左侧 */
	isFixedLeft : boolean
	/** 是否冻结在右侧 */
	isFixedRight : boolean
	/** 是否强制单行省略 */
	resolvedEllipsis : boolean
	/** 计算后的最终像素宽度（px） */
	computedWidth : number
	/** 在所属区域（左固定区 / 中间滚动区 / 右固定区）内的左起始偏移（px，用于 flatten 拍平单元格坐标反算） */
	zoneOffsetLeft : number
}

/** 分区后的列布局结果 */
export type TableColumnLayout = {
	/** 所有可见列（左固定列在前、中间可滚动列居中、右固定列在后） */
	allColumns : ResolvedTableColumn[]
	/** 左侧冻结列集合 */
	fixedColumns : ResolvedTableColumn[]
	/** 中间可滚动列集合（无固定列时为全部可见列） */
	scrollColumns : ResolvedTableColumn[]
	/** 右侧冻结列集合 */
	fixedRightColumns : ResolvedTableColumn[]
	/** 是否存在左侧冻结列 */
	hasFixedLeft : boolean
	/** 是否存在右侧冻结列 */
	hasFixedRight : boolean
	/** 左侧冻结区总宽（含冻结态序号列，px） */
	fixedTotalWidth : number
	/** 右侧冻结区总宽（px） */
	fixedRightTotalWidth : number
	/** 中间可滚动区总宽（无固定列时含序号列，px） */
	scrollTotalWidth : number
	/** 整表总宽（px） */
	totalWidth : number
	/** 内容总宽是否超出容器宽（是否需要横向滚动） */
	canScrollX : boolean
	/** 序号列实际像素宽（未启用时为 0） */
	indexColWidth : number
	/** 序号列是否归属左固定区 */
	indexInFixed : boolean
	/** 选择列实际像素宽（未启用时为 0） */
	selectionColWidth : number
	/** 选择列是否归属左固定区 */
	selectionInFixed : boolean
	/** 展开列实际像素宽（未启用时为 0） */
	expandColWidth : number
	/** 展开列是否归属左固定区 */
	expandInFixed : boolean
}

/** 行点击事件载荷 */
export type TableRowClickPayload = {
	row : TableRow
	rowIndex : number
	rowKey : string | number
}

/** 单元格点击事件载荷 */
export type TableCellClickPayload = {
	row : TableRow
	column : TableColumn
	value : any
	rowIndex : number
	colIndex : number
}

/** 排序变化事件载荷 */
export type TableSortChangePayload = {
	field : string
	order : TableSortOrder
	column : TableColumn | null
}

/** 自定义汇总函数 */
export type TableSummaryMethod = (columns : TableColumn[], data : TableRow[]) => Record<string, string | number | null | undefined>

/** 行唯一键提取配置 */
export type TableRowKeyProp = string | ((row : TableRow, index : number) => string | number)

/** 单行是否允许勾选判定函数 */
export type TableRowSelectableFn = (row : TableRow, rowIndex : number) => boolean

/** 单行是否允许展开判定函数 */
export type TableRowExpandableFn = (row : TableRow, rowIndex : number) => boolean

/** 选中集合变化事件载荷 */
export type TableSelectionChangePayload = {
	keys : TableRowKey[]
	rows : TableRow[]
}

/** 单行勾选/取消勾选事件载荷 */
export type TableSelectPayload = {
	row : TableRow
	rowIndex : number
	rowKey : TableRowKey
	selected : boolean
	keys : TableRowKey[]
	rows : TableRow[]
}

/** 全选/取消全选事件载荷 */
export type TableSelectAllPayload = {
	selected : boolean
	keys : TableRowKey[]
	rows : TableRow[]
}

/** 展开行切换事件载荷 */
export type TableExpandChangePayload = {
	row : TableRow
	rowIndex : number
	rowKey : TableRowKey
	expanded : boolean
	expandedKeys : TableRowKey[]
}

/** 纵向虚拟滚动窗口切片结果 */
export type TableVirtualRange = {
	/** 当前是否处于虚拟切片激活态 */
	active : boolean
	/** 渲染起始行下标（含） */
	startIndex : number
	/** 渲染结束行下标（不含） */
	endIndex : number
	/** 顶部占位高度（px） */
	topSpacerHeight : number
	/** 底部占位高度（px） */
	bottomSpacerHeight : number
	/** 表体逻辑总高度（px） */
	totalHeight : number
}

/** 固定槽位环形池条目（按 poolIdx = rowIndex % poolSize 原地复用，仅增量更新离屏槽位） */
export type TableVirtualPoolSlot = {
	/** 固定槽位索引（0 .. poolSize - 1） */
	poolIdx : number
	/** 当前承载的逻辑行下标 */
	rowIndex : number
	/** 相对表体轨道顶部的精确纵向偏移（px） */
	top : number
}

/** 树形表格字段映射配置 */
export type TableTreeProps = {
	/** 子节点数组字段名，默认 'children' */
	children? : string
	/** 懒加载场景标记是否存在子节点的布尔字段名，默认 'hasChildren' */
	hasChildren? : string
}

/** 底部汇总行统计口径（树形模式默认 'root' 避免父子节点重复累加，普通模式默认 'all'） */
export type TableSummaryScope = 'root' | 'leaf' | 'all'

/** 树形表格异步懒加载子节点函数 */
export type TableLoadChildrenFn = (row : TableRow, rowIndex : number, rowKey : TableRowKey) => Promise<TableRow[]>

/** 树节点展开/收起事件载荷 */
export type TableTreeExpandChangePayload = {
	row : TableRow
	rowIndex : number
	rowKey : TableRowKey
	level : number
	expanded : boolean
	expandedKeys : TableRowKey[]
}

/** 拍平后的树形可见行条目 */
export type FlattenedTableTreeItem = {
	row : TableRow
	rowKey : TableRowKey
	level : number
	parentKey : TableRowKey | null
	hasChildren : boolean
	isLeaf : boolean
	expanded : boolean
	loading : boolean
}

/** 树形结构全量索引（包含已折叠子树，用于父子联动勾选、半选态计算与跨折叠区 getSelectionRows） */
export type TableTreeIndex = {
	allRows : TableRow[]
	allKeys : TableRowKey[]
	rootRows : TableRow[]
	leafRows : TableRow[]
	rowByKey : Map<TableRowKey, TableRow>
	parentByKey : Map<TableRowKey, TableRowKey | null>
	childrenKeysByKey : Map<TableRowKey, TableRowKey[]>
	selectableByKey : Map<TableRowKey, boolean>
	expandableKeys : TableRowKey[]
}
