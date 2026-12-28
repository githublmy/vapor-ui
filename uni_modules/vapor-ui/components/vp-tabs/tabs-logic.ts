/**
 * vp-tabs 标签栏纯逻辑模块（零框架依赖）
 *
 * 抽离绑定值匹配与兜底索引解析、标签/下划线几何计算、居中滚动目标范围钳制
 * 与标题/徽标变化指纹生成，供组件本体与回归测试共用。
 */

export type TabItemLike = {
	title : string
	value? : number | string
	badge? : string
	dot? : boolean
}

/** 自适应模式下标签的左右内边距合计（px） */
export const AUTO_TAB_PADDING = 24
/** 自适应模式下未测量时的默认标签兜底宽度（px） */
export const DEFAULT_AUTO_TAB_WIDTH = 88

/** 标签实际的绑定值：传了 value 用它，否则回退为索引 */
export function resolveTabValue(items : TabItemLike[], index : number) : number | string {
	if (index < 0 || index >= items.length) {
		return index
	}
	const item = items[index]
	if (item.value == null) {
		return index
	}
	return item.value
}

/** 绑定值统一转字符串，便于与 modelValue 比对 */
export function tabValueKey(value : number | string) : string {
	if (typeof value == 'string') {
		return value
	}
	return `${value}`
}

/**
 * 解析当前选中下标：
 *   1. 按绑定值字符串精确匹配；
 *   2. 匹配不到时仅在传入有限数字或纯整数字符串时按索引兜底并夹紧到 [0, count - 1]；
 *   3. 拒绝 "2_deleted" 这类带尾随字符的无效键误解析为索引 2。
 */
export function resolveActiveTabIndex(items : TabItemLike[], modelValue : number | string) : number {
	const count = items.length
	if (count == 0) {
		return 0
	}
	const key = tabValueKey(modelValue)
	for (let i = 0; i < count; i++) {
		if (tabValueKey(resolveTabValue(items, i)) == key) {
			return i
		}
	}
	if (typeof modelValue == 'number' && isFinite(modelValue)) {
		const index = Math.floor(modelValue)
		if (index <= 0) return 0
		return index >= count ? count - 1 : index
	}
	if (/^-?\d+$/.test(key)) {
		const index = parseInt(key, 10)
		if (index <= 0) return 0
		return index >= count ? count - 1 : index
	}
	return 0
}

/** 生成标签文案与徽标变化指纹，用于触发重新测量 */
export function buildTabsTitleKey(items : TabItemLike[]) : string {
	let key = ''
	for (let i = 0; i < items.length; i++) {
		const item = items[i]
		key += item.title + '|'
		key += (item.badge == null ? '' : item.badge) + '|'
		key += (item.dot == true ? '1' : '0') + '|'
	}
	return key
}

export type TabsGeometryInput = {
	count : number
	scrollable : boolean
	viewportWidth : number
	tabWidth : number
	indicatorWidthFixed : number
	contentWidth : number
	textXs : number[]
	textWidths : number[]
}

/** 第 index 个标签的宽度（等分 / 固定宽 / 自适应文字宽） */
export function computeTabWidthAt(input : TabsGeometryInput, index : number) : number {
	if (input.count <= 0) {
		return 0
	}
	if (!input.scrollable) {
		return input.viewportWidth / input.count
	}
	if (input.tabWidth > 0) {
		return input.tabWidth
	}
	if (index < input.textWidths.length && input.textWidths[index] > 0) {
		return input.textWidths[index] + AUTO_TAB_PADDING
	}
	return DEFAULT_AUTO_TAB_WIDTH
}

/** 第 index 个标签在滚动内容中的起始位置（测量前兜底） */
export function computeTabXAt(input : TabsGeometryInput, index : number) : number {
	let x = 0
	for (let i = 0; i < index; i++) {
		x += computeTabWidthAt(input, i)
	}
	return x
}

/** 下划线宽度：固定宽度优先（不超过标签宽度），否则取文字实测宽度 */
export function computeIndicatorWidthAt(input : TabsGeometryInput, index : number) : number {
	const max = computeTabWidthAt(input, index)
	if (input.indicatorWidthFixed > 0) {
		return input.indicatorWidthFixed > max ? max : input.indicatorWidthFixed
	}
	if (index < input.textWidths.length && input.textWidths[index] > 0) {
		return input.textWidths[index] > max ? max : input.textWidths[index]
	}
	return max
}

/** 下划线左偏移：居中于选中文字，未测量时按标签中心兜底 */
export function computeIndicatorXAt(input : TabsGeometryInput, index : number, width : number) : number {
	if (index < input.textXs.length && index < input.textWidths.length) {
		return input.textXs[index] + (input.textWidths[index] - width) / 2
	}
	return computeTabXAt(input, index) + (computeTabWidthAt(input, index) - width) / 2
}

/** 横向滚动内容总宽度：实测值优先，未测量到时按标签宽度累加兜底 */
export function computeTabsContentWidth(input : TabsGeometryInput) : number {
	if (input.count <= 0) {
		return 0
	}
	if (input.contentWidth > 0) {
		return input.contentWidth
	}
	return computeTabXAt(input, input.count - 1) + computeTabWidthAt(input, input.count - 1)
}

/** 选中标签居中所需的目标 scrollLeft，首尾限制在 [0, maxScroll] */
export function computeTargetScrollLeft(input : TabsGeometryInput, index : number) : number {
	let target = 0
	if (index < input.textXs.length && index < input.textWidths.length && input.textWidths[index] > 0) {
		target = input.textXs[index] + input.textWidths[index] / 2 - input.viewportWidth / 2
	} else {
		target = computeTabXAt(input, index) + computeTabWidthAt(input, index) / 2 - input.viewportWidth / 2
	}
	const max = computeTabsContentWidth(input) - input.viewportWidth
	if (max <= 0) {
		return 0
	}
	if (target > max) {
		target = max
	}
	return target > 0 ? target : 0
}
