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
	/** 是否启用单行超长省略，默认 true（无固定列时可设为 false 允许自动折行） */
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
