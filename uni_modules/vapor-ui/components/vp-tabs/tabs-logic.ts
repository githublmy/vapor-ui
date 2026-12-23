/**
 * vp-tabs 标签栏纯函数核心逻辑
 *
 * 与视图元素和动画帧解耦，便于独立单元测试：
 *   - 绑定值提取、字符串键化与 activeIndex 安全收敛；
 *   - 尺寸转 px（支持数字 / px / rpx）；
 *   - 等宽、固定宽、文字自适应模式下的标签宽度、位置、下划线尺寸与居中滚动目标计算。
 */

export type TabItem = {
	/** 标签文字 */
	title : string
	/** 标签的绑定值，v-model 与 change 以此值交互；不传时回退为标签索引 */
	value? : number | string
	/** 标签右上角的徽标内容，数字或短文字；为空不显示 */
	badge? : string
	/** 是否显示小红点，存在 badge 时优先显示 badge */
	dot? : boolean
}

/** 自适应模式下标签的左右内边距合计（px） */
export const AUTO_TAB_PADDING = 24
/** 未完成首轮测量时的自适应标签兜底宽度（px） */
export const FALLBACK_AUTO_TAB_WIDTH = 88

/** 标签实际的绑定值：传了 value 用它，否则回退为索引 */
export function resolveTabValueAt(items : TabItem[], index : number) : number | string {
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

/** 收敛索引到有效范围：优先按绑定值匹配，匹配不到时仅对有限数字或纯整数串按索引兜底 */
export function resolveActiveTabIndex(items : TabItem[], modelValue : number | string) : number {
	const count = items.length
	if (count == 0) {
		return 0
	}
	const key = tabValueKey(modelValue)
	for (let i = 0; i < count; i++) {
		if (tabValueKey(resolveTabValueAt(items, i)) == key) {
			return i
		}
	}
	// 仅在传入数字或纯整数字符串时按索引兜底，避免 parseFloat 把 "2_deleted" 误解析成索引 2
	if (typeof modelValue == 'number' && Number.isFinite(modelValue)) {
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

/** 尺寸转 px：数字按 px，字符串严格支持 px / rpx；无法换算的单位返回 0 */
export function tabSizeToPx(raw : number | string, windowWidth : number) : number {
	if (typeof raw == 'number') {
		return Number.isFinite(raw) && raw > 0 ? raw : 0
	}
	if (typeof raw != 'string') {
		return 0
	}
	const text = raw.trim()
	if (text == '') {
		return 0
	}
	const isRpx = /^[0-9]+(\.[0-9]+)?rpx$/i.test(text)
	const isPx = /^[0-9]+(\.[0-9]+)?px$/i.test(text)
	const isNumber = /^[0-9]+(\.[0-9]+)?$/.test(text)
	if (!isPx && !isRpx && !isNumber) {
		return 0
	}
	let num = parseFloat(text)
	if (!Number.isFinite(num) || !(num > 0)) {
		return 0
	}
	if (isRpx) {
		const safeWidth = Number.isFinite(windowWidth) && windowWidth > 0 ? windowWidth : 375
		num = num * safeWidth / 750
	}
	return num
}

export type TabsGeometryState = {
	count : number
	scrollable : boolean
	viewportWidth : number
	tabWidth : number
	indicatorWidthFixed : number
	contentWidth : number
	textXs : number[]
	textWidths : number[]
}

/** 第 index 个标签的宽度：等分、固定宽度或按文字自适应（测量前的兜底） */
export function computeTabWidthAt(state : TabsGeometryState, index : number) : number {
	if (state.count == 0) {
		return 0
	}
	if (!state.scrollable) {
		return state.viewportWidth / state.count
	}
	if (state.tabWidth > 0) {
		return state.tabWidth
	}
	if (index < state.textWidths.length && state.textWidths[index] > 0) {
		return state.textWidths[index] + AUTO_TAB_PADDING
	}
	return FALLBACK_AUTO_TAB_WIDTH
}

/** 第 index 个标签在滚动内容中的起始位置（测量前的兜底） */
export function computeTabXAt(state : TabsGeometryState, index : number) : number {
	let x = 0
	for (let i = 0; i < index; i++) {
		x += computeTabWidthAt(state, i)
	}
	return x
}

/** 下划线宽度：用户固定宽度优先（不超过标签宽度），否则取文字实测宽度 */
export function computeIndicatorWidthAt(state : TabsGeometryState, index : number) : number {
	const max = computeTabWidthAt(state, index)
	if (state.indicatorWidthFixed > 0) {
		return state.indicatorWidthFixed > max ? max : state.indicatorWidthFixed
	}
	if (index < state.textWidths.length && state.textWidths[index] > 0) {
		return state.textWidths[index] > max ? max : state.textWidths[index]
	}
	return max
}

/** 下划线居中于选中文字，未测量时按标签中心兜底 */
export function computeIndicatorXAt(state : TabsGeometryState, index : number, width : number) : number {
	if (index < state.textXs.length && index < state.textWidths.length) {
		return state.textXs[index] + (state.textWidths[index] - width) / 2
	}
	return computeTabXAt(state, index) + (computeTabWidthAt(state, index) - width) / 2
}

/** 横向滚动内容的总宽度；优先用实测值，未测量到时按标签宽度累加兜底 */
export function computeContentWidthAt(state : TabsGeometryState) : number {
	if (state.count == 0) {
		return 0
	}
	if (state.contentWidth > 0) {
		return state.contentWidth
	}
	return computeTabXAt(state, state.count - 1) + computeTabWidthAt(state, state.count - 1)
}

/** 选中标签居中所需的目标滚动位置，首尾受实际可滚动范围限制 */
export function computeTargetScrollLeft(state : TabsGeometryState, index : number) : number {
	let target = 0
	if (index < state.textXs.length && index < state.textWidths.length && state.textWidths[index] > 0) {
		target = state.textXs[index] + state.textWidths[index] / 2 - state.viewportWidth / 2
	} else {
		target = computeTabXAt(state, index) + computeTabWidthAt(state, index) / 2 - state.viewportWidth / 2
	}
	const max = computeContentWidthAt(state) - state.viewportWidth
	if (max <= 0) {
		return 0
	}
	if (target > max) {
		target = max
	}
	return target > 0 ? target : 0
}
