/**
 * vp-dropdown-menu / vp-dropdown-item 纯函数核心逻辑与全局互斥协调
 *
 * 与视图层解耦，便于独立单测（tools/verify-dropdown-menu.mjs）。
 */

import {
	VP_Z_INDEX,
	clampInt,
	clampNumber,
	resolveEnum,
	resolveZIndex,
	roundPx
} from '../../utils/style'
import type {
	DropdownDirection,
	DropdownLayerGeometry,
	DropdownNormalizedOption,
	DropdownOption,
	DropdownRect,
	DropdownValue,
	DropdownViewport
} from './types'

/** 默认层叠：位于 vp-overlay (9100) 与 vp-popup (9200) 之间，低于 modal (9300) 与 toast (9600) */
export const DEFAULT_DROPDOWN_Z_INDEX = VP_Z_INDEX.overlay + 50
export const DEFAULT_DROPDOWN_DURATION = 200
export const DEFAULT_DROPDOWN_MAX_HEIGHT = 360

const DROPDOWN_DIRECTIONS : readonly DropdownDirection[] = ['down', 'up']

export function resolveDropdownDirection(raw : any) : DropdownDirection {
	return resolveEnum<DropdownDirection>(raw, DROPDOWN_DIRECTIONS, 'down')
}

export function resolveDropdownZIndex(raw : number | null | undefined) : number {
	return resolveZIndex(raw, DEFAULT_DROPDOWN_Z_INDEX, 'floor')
}

export function resolveDropdownDuration(raw : number | null | undefined) : number {
	return clampInt(raw, 0, 1000, DEFAULT_DROPDOWN_DURATION, 'round')
}

export function resolveDropdownMaxHeight(raw : number | null | undefined) : number {
	return roundPx(clampNumber(raw, 120, 960, DEFAULT_DROPDOWN_MAX_HEIGHT))
}

export function isValidDropdownValue(val : any) : val is DropdownValue {
	return typeof val == 'string' || (typeof val == 'number' && Number.isFinite(val))
}

export function dropdownValueKey(val : DropdownValue) : string {
	return `${typeof val}:${String(val)}`
}

/**
 * 归一化下拉选项列表：
 * - 同时兼容 label 与 text 字段；
 * - 严格按 typeof + value 去重，保留首次出现项，0 与 '0' 互不混淆。
 */
export function normalizeDropdownOptions(options : DropdownOption[] | null | undefined) : DropdownNormalizedOption[] {
	if (!Array.isArray(options) || options.length == 0) {
		return []
	}
	const result : DropdownNormalizedOption[] = []
	const seen = new Set<string>()
	for (let i = 0; i < options.length; i++) {
		const raw = options[i]
		if (raw == null || typeof raw != 'object' || !isValidDropdownValue(raw.value)) {
			continue
		}
		const key = dropdownValueKey(raw.value)
		if (seen.has(key)) {
			continue
		}
		seen.add(key)
		const primaryLabel = raw.label != null && String(raw.label).trim() != ''
			? String(raw.label)
			: (raw.text != null && String(raw.text).trim() != '' ? String(raw.text) : String(raw.value))
		result.push({
			label: primaryLabel,
			value: raw.value,
			desc: typeof raw.desc == 'string' ? raw.desc.trim() : '',
			icon: typeof raw.icon == 'string' ? raw.icon.trim() : '',
			disabled: raw.disabled === true,
			raw
		})
	}
	return result
}

/**
 * 计算菜单条上显示的标题：
 * - lockTitle=true 时始终展示显式 title；
 * - 否则若当前 modelValue 在 options 中命中，展示命中项 label，未命中时回退 title。
 */
export function resolveDropdownDisplayTitle(
	title : string,
	options : DropdownNormalizedOption[],
	modelValue : DropdownValue | null | undefined,
	lockTitle : boolean = false
) : string {
	const safeTitle = typeof title == 'string' ? title.trim() : ''
	if (!lockTitle && isValidDropdownValue(modelValue)) {
		for (let i = 0; i < options.length; i++) {
			if (options[i].value === modelValue) {
				return options[i].label
			}
		}
	}
	return safeTitle
}

/**
 * 计算下拉菜单的分层几何：
 * - stage 裁剪区紧贴菜单条下边（down）或上边（up），保证菜单条自身永远可点击切换且不被遮罩压暗；
 * - guard 透明点击拦截区覆盖菜单条另一侧页面，点击菜单外任意位置均可收起；
 * - 自动限制面板最大高度不超过可视剩余空间的 80% 与传入 maxHeight 的较小值。
 */
export function computeDropdownGeometry(
	barRect : DropdownRect | null,
	viewport : DropdownViewport,
	options : {
		direction? : DropdownDirection
		maxHeight? : number
		zIndex? : number
	} = {}
) : DropdownLayerGeometry | null {
	if (
		barRect == null ||
		barRect.height <= 0 ||
		viewport.width <= 0 ||
		viewport.height <= 0
	) {
		return null
	}
	const safeTop = Math.max(0, viewport.safeTop)
	const safeBottom = Math.max(0, viewport.safeBottom)
	const visibleBottom = Math.max(safeTop, viewport.height - safeBottom)

	// 菜单条已完全滑出可视区时不展开
	if (barRect.bottom <= safeTop || barRect.top >= visibleBottom) {
		return null
	}

	const direction = resolveDropdownDirection(options.direction)
	const desiredMax = resolveDropdownMaxHeight(options.maxHeight)
	const zIndex = resolveDropdownZIndex(options.zIndex)

	if (direction == 'up') {
		const stageTop = roundPx(safeTop)
		const stageBottom = roundPx(Math.max(0, viewport.height - barRect.top))
		const available = Math.max(0, barRect.top - safeTop)
		const maxPanelHeight = roundPx(Math.max(100, Math.min(desiredMax, available * 0.85)))
		const guardTop = roundPx(Math.max(0, barRect.bottom))
		return {
			direction: 'up',
			stageTop,
			stageBottom,
			guardTop,
			guardBottom: 0,
			guardHeight: null,
			maxPanelHeight,
			zIndex
		}
	}

	const stageTop = roundPx(Math.max(safeTop, barRect.bottom))
	const stageBottom = 0
	const available = Math.max(0, visibleBottom - stageTop)
	const maxPanelHeight = roundPx(Math.max(100, Math.min(desiredMax, available * 0.85)))
	const guardHeight = roundPx(Math.max(0, barRect.top))

	return {
		direction: 'down',
		stageTop,
		stageBottom,
		guardTop: 0,
		guardBottom: null,
		guardHeight,
		maxPanelHeight,
		zIndex
	}
}

/* ------------------------------------------------------------------ */
/* 全局下拉菜单互斥协调：同页同一时刻只保持一个 vp-dropdown-menu 展开    */
/* ------------------------------------------------------------------ */

type ActiveDropdownMenuEntry = {
	id : number
	close : () => void
}

let dropdownMenuSeq = 0
let activeDropdownMenu : ActiveDropdownMenuEntry | null = null

export function registerActiveDropdownMenu(close : () => void) : number {
	if (activeDropdownMenu != null) {
		const prev = activeDropdownMenu
		activeDropdownMenu = null
		prev.close()
	}
	const id = ++dropdownMenuSeq
	activeDropdownMenu = { id, close }
	return id
}

export function unregisterActiveDropdownMenu(id : number) : void {
	if (activeDropdownMenu != null && activeDropdownMenu.id == id) {
		activeDropdownMenu = null
	}
}
