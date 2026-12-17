/**
 * vp-picker 纯函数核心逻辑
 *
 * 抽离列模式识别、选项归一化、级联展开、索引钳制、禁用项跳过与值反查，
 * 与平台无关，便于独立单元测试和在 vp-datetime-picker 中复用。
 */

import type {
	NormalizedPickerOption,
	PickerColumnItem,
	PickerColumnsMode,
	PickerFieldKeys,
	PickerPayload,
	PickerValue
} from './types'

export const DEFAULT_PICKER_KEYS : PickerFieldKeys = {
	labelKey: 'label',
	valueKey: 'value',
	childrenKey: 'children'
}

/** 判断两个选项值是否严格相等（区分 1 与 '1'） */
export function isSamePickerValue(a : any, b : any) : boolean {
	if (a === b) return true
	if (typeof a == 'number' && typeof b == 'number' && isNaN(a) && isNaN(b)) {
		return true
	}
	return false
}

/** 将单个原始项归一化为标准选项对象 */
export function normalizeOption(
	item : PickerColumnItem,
	keys : PickerFieldKeys = DEFAULT_PICKER_KEYS
) : NormalizedPickerOption {
	if (typeof item == 'string' || typeof item == 'number') {
		return {
			label: String(item),
			value: item,
			disabled: false,
			children: [],
			raw: item
		}
	}
	const obj = item as Record<string, any>
	const rawLabel = obj != null ? obj[keys.labelKey] : ''
	const label = rawLabel != null ? String(rawLabel) : ''
	const hasValue = obj != null && Object.prototype.hasOwnProperty.call(obj, keys.valueKey) && obj[keys.valueKey] != null
	const value : PickerValue = hasValue ? obj[keys.valueKey] : label
	const rawChildren = obj != null ? obj[keys.childrenKey] : null
	const children : PickerColumnItem[] = Array.isArray(rawChildren) ? rawChildren : []
	return {
		label,
		value,
		disabled: obj != null && obj.disabled === true,
		children,
		raw: item
	}
}

/** 识别 columns 的结构模式：单列 / 多列 / 级联 */
export function detectColumnsMode(
	columns : any[],
	keys : PickerFieldKeys = DEFAULT_PICKER_KEYS
) : PickerColumnsMode {
	if (!Array.isArray(columns) || columns.length == 0) {
		return 'single'
	}
	// 只要第一项是数组，即视为多列二维数组
	if (Array.isArray(columns[0])) {
		return 'multi'
	}
	// 检查是否存在任一项带非空 children 数组（叶子节点附带空 children: [] 不应误判为级联模式）
	for (let i = 0; i < columns.length; i++) {
		const item = columns[i]
		if (item != null && typeof item == 'object' && Array.isArray(item[keys.childrenKey]) && item[keys.childrenKey].length > 0) {
			return 'cascade'
		}
	}
	return 'single'
}

/** 在单列中找到距离 targetIndex 最近的非禁用下标；若全禁用则钳制到合法范围 */
export function findNearestEnabledIndex(
	options : NormalizedPickerOption[],
	targetIndex : number
) : number {
	const len = options.length
	if (len == 0) {
		return 0
	}
	let idx = Math.floor(isFinite(targetIndex) ? targetIndex : 0)
	if (idx < 0) idx = 0
	if (idx >= len) idx = len - 1
	if (!options[idx].disabled) {
		return idx
	}
	// 优先向下找，再向上找
	for (let step = 1; step < len; step++) {
		if (idx + step < len && !options[idx + step].disabled) {
			return idx + step
		}
		if (idx - step >= 0 && !options[idx - step].disabled) {
			return idx - step
		}
	}
	return idx
}

export type ResolvedPickerState = {
	mode : PickerColumnsMode
	columns : NormalizedPickerOption[][]
	indexes : number[]
}

/**
 * 根据 columns 与期望下标数组展开规范化列并钳制下标。
 * 级联模式下逐层展开 children，确保每层下标均有效且跳过禁用项。
 */
export function resolvePickerByIndexes(
	rawColumns : any[],
	desiredIndexes : number[],
	keys : PickerFieldKeys = DEFAULT_PICKER_KEYS
) : ResolvedPickerState {
	const mode = detectColumnsMode(rawColumns, keys)
	const resolvedColumns : NormalizedPickerOption[][] = []
	const resolvedIndexes : number[] = []

	if (!Array.isArray(rawColumns) || rawColumns.length == 0) {
		return { mode, columns: [], indexes: [] }
	}

	if (mode == 'single') {
		const col = rawColumns.map((item) => normalizeOption(item, keys))
		const idx = findNearestEnabledIndex(col, desiredIndexes[0] ?? 0)
		resolvedColumns.push(col)
		resolvedIndexes.push(idx)
		return { mode, columns: resolvedColumns, indexes: resolvedIndexes }
	}

	if (mode == 'multi') {
		for (let c = 0; c < rawColumns.length; c++) {
			const rawCol = Array.isArray(rawColumns[c]) ? rawColumns[c] : []
			const col = rawCol.map((item : PickerColumnItem) => normalizeOption(item, keys))
			const idx = findNearestEnabledIndex(col, desiredIndexes[c] ?? 0)
			resolvedColumns.push(col)
			resolvedIndexes.push(idx)
		}
		return { mode, columns: resolvedColumns, indexes: resolvedIndexes }
	}

	// cascade 模式：逐级按当前选中节点的 children 展开
	let currentList : PickerColumnItem[] = rawColumns as PickerColumnItem[]
	let depth = 0
	const MAX_DEPTH = 10
	while (Array.isArray(currentList) && currentList.length > 0 && depth < MAX_DEPTH) {
		const col = currentList.map((item) => normalizeOption(item, keys))
		const idx = findNearestEnabledIndex(col, desiredIndexes[depth] ?? 0)
		resolvedColumns.push(col)
		resolvedIndexes.push(idx)
		const picked = col[idx]
		if (picked != null && picked.children.length > 0) {
			currentList = picked.children
			depth++
		} else {
			break
		}
	}

	return { mode, columns: resolvedColumns, indexes: resolvedIndexes }
}

/**
 * 将外部 v-model 值反查为下标数组并展开列。
 * - single 模式支持单值或单元素数组；
 * - multi / cascade 模式支持值数组；
 * - 匹配不到时自动回退到该列第一个可用项。
 */
export function resolvePickerByValue(
	rawColumns : any[],
	modelValue : PickerValue | PickerValue[] | null | undefined,
	keys : PickerFieldKeys = DEFAULT_PICKER_KEYS
) : ResolvedPickerState {
	const mode = detectColumnsMode(rawColumns, keys)
	if (!Array.isArray(rawColumns) || rawColumns.length == 0) {
		return { mode, columns: [], indexes: [] }
	}

	const targetValues : any[] = Array.isArray(modelValue)
		? modelValue
		: (modelValue != null ? [modelValue] : [])

	if (mode == 'single') {
		const col = rawColumns.map((item) => normalizeOption(item, keys))
		let idx = 0
		if (targetValues.length > 0) {
			const found = col.findIndex((o) => isSamePickerValue(o.value, targetValues[0]))
			if (found >= 0) idx = found
		}
		idx = findNearestEnabledIndex(col, idx)
		return { mode, columns: [col], indexes: [idx] }
	}

	if (mode == 'multi') {
		const resolvedColumns : NormalizedPickerOption[][] = []
		const resolvedIndexes : number[] = []
		for (let c = 0; c < rawColumns.length; c++) {
			const rawCol = Array.isArray(rawColumns[c]) ? rawColumns[c] : []
			const col = rawCol.map((item : PickerColumnItem) => normalizeOption(item, keys))
			let idx = 0
			if (c < targetValues.length) {
				const found = col.findIndex((o) => isSamePickerValue(o.value, targetValues[c]))
				if (found >= 0) idx = found
			}
			idx = findNearestEnabledIndex(col, idx)
			resolvedColumns.push(col)
			resolvedIndexes.push(idx)
		}
		return { mode, columns: resolvedColumns, indexes: resolvedIndexes }
	}

	// cascade 模式
	const resolvedColumns : NormalizedPickerOption[][] = []
	const resolvedIndexes : number[] = []
	let currentList : PickerColumnItem[] = rawColumns as PickerColumnItem[]
	let depth = 0
	let matchedChain = true
	const MAX_DEPTH = 10
	while (Array.isArray(currentList) && currentList.length > 0 && depth < MAX_DEPTH) {
		const col = currentList.map((item) => normalizeOption(item, keys))
		let idx = 0
		if (matchedChain && depth < targetValues.length) {
			const found = col.findIndex((o) => isSamePickerValue(o.value, targetValues[depth]))
			if (found >= 0) {
				idx = found
				const resolved = findNearestEnabledIndex(col, idx)
				if (resolved !== found) {
					// 目标项被禁用发生跳过：后续子级不再沿用旧目标值
					matchedChain = false
				}
				idx = resolved
			} else {
				matchedChain = false
				idx = findNearestEnabledIndex(col, 0)
			}
		} else {
			idx = findNearestEnabledIndex(col, 0)
		}
		resolvedColumns.push(col)
		resolvedIndexes.push(idx)
		const picked = col[idx]
		if (picked != null && picked.children.length > 0) {
			currentList = picked.children
			depth++
		} else {
			break
		}
	}

	return { mode, columns: resolvedColumns, indexes: resolvedIndexes }
}

/**
 * 当滚轮某列发生变化时计算新的下标数组：
 * 在级联模式下，找到最左发生变化的列，将其右侧所有列下标重置为 0 再重新展开。
 */
export function applyColumnChange(
	rawColumns : any[],
	prevIndexes : number[],
	nextRawIndexes : number[],
	keys : PickerFieldKeys = DEFAULT_PICKER_KEYS
) : ResolvedPickerState {
	const mode = detectColumnsMode(rawColumns, keys)
	const desired = nextRawIndexes.slice()
	if (mode == 'cascade') {
		let changedCol = -1
		for (let i = 0; i < desired.length; i++) {
			if (desired[i] !== prevIndexes[i]) {
				changedCol = i
				break
			}
		}
		if (changedCol >= 0) {
			for (let j = changedCol + 1; j < desired.length; j++) {
				desired[j] = 0
			}
		}
	}
	return resolvePickerByIndexes(rawColumns, desired, keys)
}

/** 构造对外派发的 PickerPayload */
export function buildPickerPayload(state : ResolvedPickerState) : PickerPayload {
	const values : PickerValue[] = []
	const options : NormalizedPickerOption[] = []
	const indexes : number[] = state.indexes.slice()

	for (let i = 0; i < state.columns.length; i++) {
		const col = state.columns[i]
		const idx = indexes[i] ?? 0
		const opt = col[idx]
		if (opt != null) {
			values.push(opt.value)
			options.push(opt)
		}
	}

	const value : PickerValue | PickerValue[] | null =
		state.mode == 'single'
			? (values.length > 0 ? values[0] : null)
			: values.slice()

	return {
		value,
		values,
		indexes,
		options
	}
}
