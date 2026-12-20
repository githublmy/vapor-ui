/**
 * vp-drag-cell 可拖拽排序单元格类型定义
 */

/** 单个可拖拽项的测量矩形与中心点（单位 px） */
export type DragCellItemLayout = {
	left : number
	pageTop : number
	width : number
	height : number
	centerX : number
	centerY : number
}

/** 列表容器的测量矩形（单位 px） */
export type DragCellContainerLayout = {
	left : number
	pageTop : number
	width : number
	height : number
}

/** 通用边界矩形（单位 px） */
export type DragCellRect = {
	left : number
	top : number
	width : number
	height : number
	right : number
	bottom : number
}

/** 网格行列中心坐标缓存 */
export type DragCellGridAxis = {
	columnCenters : number[]
	rowCenters : number[]
}

/** 开始拖拽事件载荷 */
export type DragCellDragStartEvent = {
	/** 当前开始拖拽的数据项 */
	item : any
	/** 当前开始拖拽的初始索引 */
	index : number
}

/** 排序变更事件载荷 */
export type DragCellSortEvent = {
	/** 排序后的最新数组 */
	list : any[]
	/** 拖拽前索引 */
	fromIndex : number
	/** 拖拽后索引 */
	toIndex : number
	/** 被移动的数据项 */
	item : any
}

/** 删除事件载荷 */
export type DragCellDeleteEvent = {
	/** 删除后的最新数组 */
	list : any[]
	/** 被删除项的原索引 */
	index : number
	/** 被删除的数据项 */
	item : any
}

/** 拖拽结束事件载荷 */
export type DragCellDragEndEvent = {
	/** 结束时的最新数组 */
	list : any[]
	/** 拖拽起始索引 */
	fromIndex : number
	/** 最终落点索引（被删除时为 -1） */
	toIndex : number
	/** 本次拖拽是否触发了删除 */
	deleted : boolean
	/** 数组顺序或数量是否发生变化 */
	changed : boolean
}

/** 组件实例对外暴露的方法集合 */
export type DragCellInstance = {
	/** 手动重新测量容器与所有子项几何布局 */
	measure : () => Promise<void>
	/** 主动取消当前进行中的拖拽或长按并复位 */
	cancelDrag : () => void
	/** 查询当前是否正处于拖拽态 */
	isDragging : () => boolean
}
