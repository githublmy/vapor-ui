/**
 * vp-segmented 分段控制器纯逻辑模块
 *
 * 负责选项归一化、严格值索引匹配、滑块几何坐标计算及同步/异步 beforeChange 拦截执行。
 */

import { resolveEnum, roundPx } from '../../utils/style'
import type {
	NormalizedSegmentedOption,
	SegmentedBeforeChange,
	SegmentedOptionInput,
	SegmentedSize
} from './types'

const VALID_SIZES : readonly SegmentedSize[] = ['small', 'medium', 'large']

/** 归一化尺寸档位 */
export function resolveSegmentedSize(raw : any) : SegmentedSize {
	return resolveEnum(raw, VALID_SIZES, 'medium')
}

/** 归一化选项列表，兼容 string / number 简写与对象配置 */
export function normalizeSegmentedOptions(raw : SegmentedOptionInput[] | null | undefined) : NormalizedSegmentedOption[] {
	if (!Array.isArray(raw)) {
		return []
	}
	const result : NormalizedSegmentedOption[] = []
	for (let i = 0; i < raw.length; i++) {
		const item = raw[i]
		if (item == null) {
			continue
		}
		if (typeof item == 'string' || typeof item == 'number') {
			result.push({
				label: String(item),
				value: item,
				icon: '',
				disabled: false,
				badge: '',
				dot: false
			})
		} else if (typeof item == 'object' && item.value !== undefined && item.value !== null) {
			const label = item.label != null && String(item.label) != '' ? String(item.label) : String(item.value)
			result.push({
				label,
				value: item.value,
				icon: typeof item.icon == 'string' ? item.icon.trim() : '',
				disabled: item.disabled === true,
				badge: item.badge != null ? item.badge : '',
				dot: item.dot === true
			})
		}
	}
	return result
}

/** 按严格相等查找当前激活项索引，未匹配返回 -1 */
export function findSegmentedActiveIndex(
	options : NormalizedSegmentedOption[],
	modelValue : string | number | null | undefined
) : number {
	if (modelValue === undefined || modelValue === null || options.length == 0) {
		return -1
	}
	for (let i = 0; i < options.length; i++) {
		if (options[i].value === modelValue) {
			return i
		}
	}
	return -1
}

/**
 * 计算滑块几何定位（全端统一使用实测 px + transform 单通道，避免 App 端百分比 left 与 px transform 叠加漂移）
 */
export function computeSegmentedThumbGeometry(params : {
	activeIndex : number
	count : number
	block : boolean
	measuredPositions : Array<{ left : number; width : number }>
}) : { visible : boolean; left : number; width : number } {
	const { activeIndex, count, measuredPositions } = params
	if (count <= 0 || activeIndex < 0 || activeIndex >= count) {
		return { visible: false, left: 0, width: 0 }
	}
	if (measuredPositions.length == count) {
		const target = measuredPositions[activeIndex]
		if (target != null && target.width > 0) {
			return {
				visible: true,
				left: roundPx(target.left),
				width: roundPx(target.width)
			}
		}
	}
	return { visible: false, left: 0, width: 0 }
}

/** 执行同步或异步 beforeChange 钩子 */
export function runSegmentedBeforeChange(
	hook : SegmentedBeforeChange | null | undefined,
	value : string | number,
	option : NormalizedSegmentedOption
) : { pending : false; allowed : boolean } | { pending : true; promise : Promise<boolean> } {
	if (typeof hook != 'function') {
		return { pending: false, allowed: true }
	}
	let ret : any
	try {
		ret = hook(value, option)
	} catch {
		return { pending: false, allowed: false }
	}
	if (ret != null && typeof ret.then == 'function') {
		const promise = Promise.resolve(ret).then(
			(res) => res !== false,
			() => false
		)
		return { pending: true, promise }
	}
	return { pending: false, allowed: ret !== false }
}
