/**
 * vp-descriptions 描述列表纯逻辑
 *
 * 抽离：
 *   1. 列数/方向/密度/对齐归一化；
 *   2. 严格空值格式化（0 与 false 正常展示，null/undefined/空白串留空不兜底横线）；
 *   3. 支持任意 span 合并列的行网格排布算法（自动换折、自动补齐行尾与末行剩余列、零重叠边框判定）。
 */

import { clampInt, normalizeLength, resolveEnum, roundPx } from '../../utils/style'
import type {
	DescriptionsAlign,
	DescriptionsCellLayout,
	DescriptionsDirection,
	DescriptionsItemRecord,
	DescriptionsSize
} from './types'

export const DEFAULT_DESCRIPTIONS_COLUMN = 1
export const MIN_DESCRIPTIONS_COLUMN = 1
export const MAX_DESCRIPTIONS_COLUMN = 4

const VALID_DIRECTIONS : readonly DescriptionsDirection[] = ['horizontal', 'vertical']
const VALID_SIZES : readonly DescriptionsSize[] = ['small', 'medium', 'large']
const VALID_ALIGNS : readonly DescriptionsAlign[] = ['left', 'center', 'right']

/** 归一化列数（1 ~ 4） */
export function resolveDescriptionsColumn(raw : any) : number {
	return clampInt(raw, MIN_DESCRIPTIONS_COLUMN, MAX_DESCRIPTIONS_COLUMN, DEFAULT_DESCRIPTIONS_COLUMN, 'floor')
}

/** 归一化排布方向 */
export function resolveDescriptionsDirection(raw : any) : DescriptionsDirection {
	return resolveEnum(raw, VALID_DIRECTIONS, 'horizontal')
}

/** 归一化密度档位 */
export function resolveDescriptionsSize(raw : any) : DescriptionsSize {
	return resolveEnum(raw, VALID_SIZES, 'medium')
}

/** 归一化对齐方式 */
export function resolveDescriptionsAlign(raw : any, fallback : DescriptionsAlign = 'left') : DescriptionsAlign {
	return resolveEnum(raw, VALID_ALIGNS, fallback)
}

/** 归一化单项跨度（整数 ≥ 1） */
export function resolveDescriptionsSpan(raw : any) : number {
	return clampInt(raw, 1, MAX_DESCRIPTIONS_COLUMN, 1, 'floor')
}

/** 归一化标签宽度 */
export function resolveDescriptionsLabelWidth(raw : number | string | null | undefined) : string {
	return normalizeLength(raw, { allowZero: false, allowPercent: true })
}

/**
 * 格式化描述项文本值：
 *   - null / undefined / NaN / 空串或纯空白串返回 ""（保持留空，不做横线或占位兜底）；
 *   - 0 / false 等有效值正常转为字符串展示。
 */
export function formatDescriptionsValue(raw : string | number | boolean | null | undefined) : string {
	if (raw == null) {
		return ''
	}
	if (typeof raw == 'number') {
		return isFinite(raw) ? String(raw) : ''
	}
	if (typeof raw == 'boolean') {
		return raw ? 'true' : 'false'
	}
	const str = String(raw)
	return str.trim() == '' ? '' : str
}

/** 按 items 模式透传的 order 稳定重排注册记录（组合式插槽无 order 时保持原登记顺序） */
export function sortDescriptionsRecords(records : DescriptionsItemRecord[]) : DescriptionsItemRecord[] {
	let hasOrder = false
	for (let i = 0; i < records.length; i++) {
		if (typeof records[i].order == 'number' && records[i].order! >= 0) {
			hasOrder = true
			break
		}
	}
	if (!hasOrder) {
		return records
	}
	return records
		.map((record, originalIndex) => ({ record, originalIndex }))
		.sort((a, b) => {
			const oa = typeof a.record.order == 'number' && a.record.order >= 0 ? a.record.order : Number.MAX_SAFE_INTEGER
			const ob = typeof b.record.order == 'number' && b.record.order >= 0 ? b.record.order : Number.MAX_SAFE_INTEGER
			if (oa != ob) {
				return oa - ob
			}
			return a.originalIndex - b.originalIndex
		})
		.map((entry) => entry.record)
}

/**
 * 按行流式计算所有描述项的合并列宽与网格边界：
 *   - 单项 span 超出当前行剩余列时，上一项自动撑满本行剩余列，当前项折至下一行；
 *   - 末行未占满时，最后一项自动撑满剩余列，确保带边框表格四边齐平无缺口。
 */
export function computeDescriptionsGridLayout(
	records : DescriptionsItemRecord[],
	column : number
) : DescriptionsCellLayout[] {
	const safeCol = resolveDescriptionsColumn(column)
	if (records.length == 0) {
		return []
	}

	const layouts : DescriptionsCellLayout[] = []
	let rowIndex = 0
	let used = 0

	for (let i = 0; i < records.length; i++) {
		const reqSpan = Math.min(resolveDescriptionsSpan(records[i].span), safeCol)

		if (used > 0 && used + reqSpan > safeCol) {
			// 上一项自动补满本行剩余列
			const prev = layouts[layouts.length - 1]
			prev.effectiveSpan += safeCol - used
			prev.widthPercent = roundPx((prev.effectiveSpan / safeCol) * 100)
			prev.isRowEnd = true
			rowIndex++
			used = 0
		}

		const colStart = used
		const effectiveSpan = reqSpan
		used += effectiveSpan
		const isRowEnd = used >= safeCol

		layouts.push({
			index: i,
			rowIndex,
			colStart,
			effectiveSpan,
			widthPercent: roundPx((effectiveSpan / safeCol) * 100),
			isRowEnd,
			isLastRow: false
		})

		if (used >= safeCol) {
			rowIndex++
			used = 0
		}
	}

	// 最后一项若未占满所在行，自动扩展补齐该行剩余列
	const last = layouts[layouts.length - 1]
	const lastRowUsed = last.colStart + last.effectiveSpan
	if (lastRowUsed < safeCol) {
		last.effectiveSpan += safeCol - lastRowUsed
		last.widthPercent = roundPx((last.effectiveSpan / safeCol) * 100)
	}
	last.isRowEnd = true

	// 标记末行所有单元格
	const finalRowIndex = last.rowIndex
	for (let i = layouts.length - 1; i >= 0; i--) {
		if (layouts[i].rowIndex == finalRowIndex) {
			layouts[i].isLastRow = true
		} else {
			break
		}
	}

	return layouts
}

/** 根据单元格网格位置判定右/底细边框显隐（零重叠策略） */
export function computeDescriptionsBorderFlags(
	layout : DescriptionsCellLayout,
	border : boolean
) : { showRight : boolean; showBottom : boolean } {
	if (!border) {
		return { showRight: false, showBottom: false }
	}
	return {
		showRight: !layout.isRowEnd,
		showBottom: !layout.isLastRow
	}
}
