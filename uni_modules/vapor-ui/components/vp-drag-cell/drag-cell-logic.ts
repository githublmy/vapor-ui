/**
 * vp-drag-cell 可拖拽排序单元格纯逻辑模块
 *
 * 将网格列数归一化、预览顺序计算、碰撞目标索引推导、缩放矩形与底部删除区命中判断、
 * 样式字符串拼装等纯计算逻辑与组件视图解耦，便于单元测试与跨端一致性维护。
 */

import { clampInt, clampNumber, VP_Z_INDEX } from '../../utils/style'
import type {
	DragCellContainerLayout,
	DragCellGridAxis,
	DragCellItemLayout,
	DragCellRect
} from './types'

/** 默认长按触发拖拽延迟（ms） */
export const DEFAULT_LONG_PRESS_DURATION = 350

/** 长按判定期间允许手指抖动的最大距离（px），超出取消长按以免误触滚动 */
export const DEFAULT_PRESS_CANCEL_DISTANCE = 10

/** 长按拖拽态默认放大倍率 */
export const DEFAULT_DRAG_ACTIVE_SCALE = 1.12

/** 其他项预览位移动画默认时长（ms） */
export const DEFAULT_TRANSITION_DURATION = 200

/** 底部删除栏默认主体高度（px，不含底部安全区） */
export const DEFAULT_DELETE_BAR_HEIGHT = 56

/** 底部删除栏与悬浮代理层默认层级基数 */
export const DEFAULT_DRAG_CELL_Z_INDEX = VP_Z_INDEX.floating

/**
 * 归一化网格列数
 * - 0 / 负数 / 非法值均返回 0（横向流式折行排布）
 * - 正数向下取整（等宽多列网格排布）
 */
export function normalizeColumnCount(raw : number | string | null | undefined) : number {
	if (raw == null) {
		return 0
	}
	let num : number = 0
	if (typeof raw == 'number') {
		num = raw
	} else if (typeof raw == 'string') {
		const trimmed = raw.trim()
		if (!/^[+-]?(\d+(\.\d+)?|\.\d+)$/.test(trimmed)) {
			return 0
		}
		num = parseFloat(trimmed)
	} else {
		return 0
	}
	if (!isFinite(num) || num <= 0) {
		return 0
	}
	return Math.floor(num)
}

/** 归一化长按延迟时间（ms），非法值回退默认 350ms，最小值 0 */
export function normalizeLongPressDuration(raw : number | null | undefined) : number {
	return typeof raw == 'number' && isFinite(raw) && raw >= 0
		? Math.round(raw)
		: DEFAULT_LONG_PRESS_DURATION
}

/**
 * 归一化拖拽激活项缩放倍率
 * - 显式传入有效正数时优先使用（限制在 0.5 ~ 2 之间）
 * - 未显式传入（null / undefined）时：手柄模式为 1（避免单列裁剪），长按模式为 1.12
 */
export function normalizeActiveScale(
	raw : number | null | undefined,
	handleModeEnabled : boolean
) : number {
	if (typeof raw == 'number' && isFinite(raw) && raw > 0) {
		return clampNumber(raw, 0.5, 2, DEFAULT_DRAG_ACTIVE_SCALE)
	}
	return handleModeEnabled ? 1 : DEFAULT_DRAG_ACTIVE_SCALE
}

/** 归一化预览位移动画时长（ms） */
export function normalizeTransitionDuration(raw : number | null | undefined) : number {
	return typeof raw == 'number' && isFinite(raw) && raw >= 0
		? Math.round(raw)
		: DEFAULT_TRANSITION_DURATION
}

/** 归一化底部删除栏主体高度（px），最小 40px */
export function normalizeDeleteBarHeight(raw : number | null | undefined) : number {
	if (typeof raw != 'number' || !isFinite(raw) || raw <= 0) {
		return DEFAULT_DELETE_BAR_HEIGHT
	}
	return clampInt(raw, 40, Number.MAX_SAFE_INTEGER, DEFAULT_DELETE_BAR_HEIGHT, 'round')
}

/** 归一化层级基数 */
export function normalizeDragCellZIndex(raw : number | null | undefined) : number {
	if (typeof raw != 'number' || !isFinite(raw) || raw < 1) {
		return DEFAULT_DRAG_CELL_Z_INDEX
	}
	return Math.floor(raw)
}

/** 生成 [0, 1, ..., length - 1] 恒等顺序数组 */
export function createIdentityOrder(length : number) : number[] {
	const count = Math.max(0, Math.floor(length))
	const order : number[] = []
	for (let i = 0; i < count; i++) {
		order.push(i)
	}
	return order
}

/**
 * 生成拖拽预览顺序：将 from 位置的项临时移动到 to 位置
 * 返回的新数组元素仍为原索引，表示「预览第 i 个槽位当前应放置原第 order[i] 项」
 */
export function buildPreviewOrder(length : number, from : number, to : number) : number[] {
	const order = createIdentityOrder(length)
	if (length <= 1 || from < 0 || from >= length || to < 0 || to >= length || from == to) {
		return order
	}
	order.splice(from, 1)
	order.splice(to, 0, from)
	return order
}

/** 提交排序：返回将 from 位置元素移至 to 位置后的新数组（不修改原数组） */
export function applyListReorder<T>(list : T[], from : number, to : number) : T[] {
	const next = list.slice()
	if (from < 0 || from >= next.length || to < 0 || to >= next.length || from == to) {
		return next
	}
	const moved = next.splice(from, 1)[0]
	next.splice(to, 0, moved)
	return next
}

/** 提交删除：返回移除 index 位置元素后的新数组（不修改原数组） */
export function applyListDelete<T>(list : T[], index : number) : T[] {
	const next = list.slice()
	if (index < 0 || index >= next.length) {
		return next
	}
	next.splice(index, 1)
	return next
}

/** 浅比较两个数组是否长度与每一项引用均一致（用于防止外部同步误重刷） */
export function isSameListShallow(a : any[] | null | undefined, b : any[] | null | undefined) : boolean {
	if (a === b) {
		return true
	}
	if (!Array.isArray(a) || !Array.isArray(b)) {
		return false
	}
	if (a.length != b.length) {
		return false
	}
	for (let i = 0; i < a.length; i++) {
		if (a[i] !== b[i]) {
			return false
		}
	}
	return true
}

/** 从已测量的所有子项布局中预计算网格的列中心与行中心坐标 */
export function computeGridAxisCenters(
	layouts : DragCellItemLayout[],
	columns : number
) : DragCellGridAxis {
	const columnCenters : number[] = []
	const rowCenters : number[] = []
	const length = layouts.length
	if (columns > 0 && length > 0) {
		const actualColumns = Math.min(columns, length)
		for (let i = 0; i < actualColumns; i++) {
			columnCenters.push(layouts[i].centerX)
		}
		for (let i = 0; i < length; i += actualColumns) {
			rowCenters.push(layouts[i].centerY)
		}
	}
	return { columnCenters, rowCenters }
}

/** 在一维中心坐标列表中查找距 value 最近的索引 */
export function findNearestAxisIndex(centers : number[], value : number) : number {
	if (centers.length == 0) {
		return 0
	}
	let nearestIndex = 0
	let nearestDistance = -1
	for (let i = 0; i < centers.length; i++) {
		const distance = Math.abs(centers[i] - value)
		if (nearestDistance < 0 || distance < nearestDistance) {
			nearestDistance = distance
			nearestIndex = i
		}
	}
	return nearestIndex
}

/**
 * 网格模式下根据当前指针/触点坐标推导目标落点索引
 * 末行不满时自动钳制到末行最后一项
 */
export function computeGridHoverIndex(
	touchX : number,
	touchY : number,
	length : number,
	columns : number,
	columnCenters : number[],
	rowCenters : number[],
	fallbackIndex : number
) : number {
	if (columns <= 0 || length <= 0 || columnCenters.length == 0 || rowCenters.length == 0) {
		return fallbackIndex
	}
	const actualColumns = Math.min(columns, length)
	const columnIndex = findNearestAxisIndex(columnCenters, touchX)
	const rowIndex = findNearestAxisIndex(rowCenters, touchY)
	const rowStart = rowIndex * actualColumns
	const rowEnd = Math.min(rowStart + actualColumns, length)
	let targetIndex = rowStart + columnIndex
	if (targetIndex >= rowEnd) {
		targetIndex = rowEnd - 1
	}
	if (targetIndex < 0) {
		return fallbackIndex
	}
	return targetIndex
}

/**
 * 流式模式下根据当前拖拽项实时中心点，按二维欧氏距离平方寻找最近槽位索引
 */
export function computeFlowHoverIndex(
	centerX : number,
	centerY : number,
	layouts : DragCellItemLayout[],
	fallbackIndex : number
) : number {
	if (layouts.length == 0) {
		return fallbackIndex
	}
	let nearestIndex = fallbackIndex
	let nearestDistance = -1
	for (let i = 0; i < layouts.length; i++) {
		const layout = layouts[i]
		const deltaX = layout.centerX - centerX
		const deltaY = layout.centerY - centerY
		const distance = deltaX * deltaX + deltaY * deltaY
		if (nearestDistance < 0 || distance < nearestDistance) {
			nearestDistance = distance
			nearestIndex = i
		}
	}
	return nearestIndex
}

/**
 * 按中心缩放（transform-origin: center center）计算拖动内容放大后的真实边界矩形
 */
export function computeScaledDragRect(
	baseLeft : number,
	baseTop : number,
	width : number,
	height : number,
	scale : number
) : DragCellRect {
	if (scale == 1) {
		return {
			left: baseLeft,
			top: baseTop,
			width,
			height,
			right: baseLeft + width,
			bottom: baseTop + height
		}
	}
	const halfW = width / 2
	const halfH = height / 2
	const left = baseLeft + halfW - halfW * scale
	const top = baseTop + halfH - halfH * scale
	return {
		left,
		top,
		width: width * scale,
		height: height * scale,
		right: baseLeft + halfW + halfW * scale,
		bottom: baseTop + halfH + halfH * scale
	}
}

/**
 * 判断拖拽内容底部边缘是否已触达屏幕底部删除栏
 */
export function isOverDeleteZone(
	dragRect : DragCellRect,
	webWindowTopOffset : number,
	windowHeight : number,
	deleteBarHeight : number,
	safeAreaBottom : number = 0
) : boolean {
	if (windowHeight <= 0) {
		return false
	}
	const safeBottom = safeAreaBottom > 0 ? safeAreaBottom : 0
	const normalizedContentBottom = dragRect.bottom - webWindowTopOffset
	const barTop = windowHeight - (deleteBarHeight + safeBottom)
	return normalizedContentBottom >= barTop
}

/**
 * 判断长按等待期间手指移动距离是否超过取消阈值
 */
export function shouldCancelPendingPress(
	startX : number,
	startY : number,
	currentX : number,
	currentY : number,
	cancelDistance : number = DEFAULT_PRESS_CANCEL_DISTANCE
) : boolean {
	const dx = currentX - startX
	const dy = currentY - startY
	return dx * dx + dy * dy > cancelDistance * cancelDistance
}

/** 计算网格百分比宽度字符串（保留 6 位小数去尾零，避免多列累加越界） */
export function formatColumnWidthPercent(columns : number) : string {
	if (columns <= 0) {
		return 'auto'
	}
	if (columns == 1) {
		return '100%'
	}
	if (columns == 2) {
		return '50%'
	}
	if (columns == 4) {
		return '25%'
	}
	if (columns == 5) {
		return '20%'
	}
	const raw = (100 / columns).toFixed(6).replace(/\.?0+$/, '')
	return `${raw}%`
}

/** 构造容器拖拽锁定高度样式 */
export function buildContainerStyle(
	dragging : boolean,
	containerLayout : DragCellContainerLayout | null
) : string {
	if (dragging && containerLayout != null && containerLayout.height > 0) {
		return `height: ${containerLayout.height}px;`
	}
	return ''
}

/** 构造末尾 append 插槽的宽度样式 */
export function buildAppendStyle(columns : number) : string {
	if (columns > 0) {
		return `width: ${formatColumnWidthPercent(columns)};`
	}
	return 'width: auto;'
}

/** 构造 App 端删除拖拽代理浮层样式 */
export function buildDeleteProxyStyle(params : {
	visible : boolean
	sourceLayout : DragCellItemLayout | null
	activeViewLeft : number
	activeViewTop : number
	dragOffsetX : number
	dragOffsetY : number
	activeScale : number
	zIndex : number
	overDeleteBar? : boolean
}) : string {
	if (!params.visible || params.sourceLayout == null) {
		return 'display: none;'
	}
	const { sourceLayout, activeViewLeft, activeViewTop, dragOffsetX, dragOffsetY, activeScale, zIndex, overDeleteBar } = params
	const opacityStyle = overDeleteBar == true ? ' opacity: 0.72;' : ''
	return `position: fixed; left: ${activeViewLeft}px; top: ${activeViewTop}px; width: ${sourceLayout.width}px; height: ${sourceLayout.height}px; z-index: ${zIndex + 10};${opacityStyle} transform: translateX(${dragOffsetX}px) translateY(${dragOffsetY}px) scale(${activeScale});`
}

/** 构造底部删除栏样式（含高度、层级与底部安全区留白） */
export function buildDeleteBarStyle(
	barHeight : number,
	safeAreaBottom : number,
	zIndex : number
) : string {
	const safeBottom = safeAreaBottom > 0 ? Math.round(safeAreaBottom) : 0
	const totalHeight = barHeight + safeBottom
	return `height: ${totalHeight}px; padding-bottom: ${safeBottom}px; z-index: ${zIndex};`
}

export type BuildItemStyleOptions = {
	index : number
	columns : number
	dragging : boolean
	settling : boolean
	activeIndex : number
	showClose : boolean
	useDeleteProxy : boolean
	disableTransition : boolean
	transitionDuration : number
	containerLayout : DragCellContainerLayout | null
	layouts : DragCellItemLayout[]
	itemIds : number[]
	previewItemIds : number[]
	activeViewLeft : number
	activeViewTop : number
	dragOffsetX : number
	dragOffsetY : number
	activeScale : number
	zIndex : number
	overDeleteBar? : boolean
}

/** 在预览 id 列表中查找指定 itemId 对应的预览槽位 */
export function findPreviewPosition(previewItemIds : number[], itemId : number) : number {
	for (let i = 0; i < previewItemIds.length; i++) {
		if (previewItemIds[i] == itemId) {
			return i
		}
	}
	return -1
}

/** 构造单个可拖拽单元项的完整内联样式 */
export function buildDragItemStyle(options : BuildItemStyleOptions) : string {
	const {
		index,
		columns,
		dragging,
		settling,
		activeIndex,
		showClose,
		useDeleteProxy,
		disableTransition,
		transitionDuration,
		containerLayout,
		layouts,
		itemIds,
		previewItemIds,
		activeViewLeft,
		activeViewTop,
		dragOffsetX,
		dragOffsetY,
		activeScale,
		zIndex,
		overDeleteBar
	} = options

	let widthStyle = columns > 0 ? `width: ${formatColumnWidthPercent(columns)};` : 'width: auto;'
	let positionStyle = ''
	let zIndexStyle = 'z-index: 1;'
	let transitionStyle = (disableTransition || settling)
		? 'transition-duration: 0ms;'
		: `transition-duration: ${transitionDuration}ms;`
	let transformStyle = 'translateX(0px) translateY(0px)'

	if (dragging && index >= 0 && index < layouts.length && containerLayout != null) {
		const sourceLayout = layouts[index]
		const baseLeft = sourceLayout.left - containerLayout.left
		const baseTop = sourceLayout.pageTop - containerLayout.pageTop
		widthStyle = ''

		if (activeIndex == index) {
			transitionStyle = 'transition-duration: 0ms;'
			if (showClose) {
				if (useDeleteProxy) {
					return `position: absolute; left: ${baseLeft}px; top: ${baseTop}px; width: ${sourceLayout.width}px; height: ${sourceLayout.height}px; z-index: 0; transition-duration: 0ms; opacity: 0; transform: translateX(0px) translateY(0px);`
				}
				const opacityStyle = overDeleteBar == true ? ' opacity: 0.72;' : ''
				return `position: fixed; left: ${activeViewLeft}px; top: ${activeViewTop}px; width: ${sourceLayout.width}px; height: ${sourceLayout.height}px; z-index: ${zIndex + 10}; transition-duration: 0ms;${opacityStyle} transform: translateX(${dragOffsetX}px) translateY(${dragOffsetY}px) scale(${activeScale});`
			}
			positionStyle = `position: absolute; left: ${baseLeft}px; top: ${baseTop}px; width: ${sourceLayout.width}px; height: ${sourceLayout.height}px;`
			zIndexStyle = `z-index: ${zIndex + 10};`
			transformStyle = `translateX(${dragOffsetX}px) translateY(${dragOffsetY}px) scale(${activeScale})`
		} else {
			positionStyle = `position: absolute; left: ${baseLeft}px; top: ${baseTop}px; width: ${sourceLayout.width}px; height: ${sourceLayout.height}px;`
			if (index < itemIds.length) {
				const currentItemId = itemIds[index]
				const targetPosition = findPreviewPosition(previewItemIds, currentItemId)
				if (targetPosition >= 0 && targetPosition < layouts.length) {
					const targetLayout = layouts[targetPosition]
					const deltaX = targetLayout.left - sourceLayout.left
					const deltaY = targetLayout.pageTop - sourceLayout.pageTop
					transformStyle = `translateX(${deltaX}px) translateY(${deltaY}px)`
				}
			}
		}
	} else if (index !== activeIndex) {
		transitionStyle = 'transition-duration: 0ms;'
	}

	return `${widthStyle}${positionStyle}${zIndexStyle}${transitionStyle}transform: ${transformStyle};`
}
