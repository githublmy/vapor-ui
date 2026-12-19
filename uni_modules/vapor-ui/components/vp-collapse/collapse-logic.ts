/**
 * vp-collapse 核心纯函数逻辑
 *
 * 与 Vue / uni-app 运行时彻底解耦，便于独立单测回归验证：
 *   1. 类型敏感的面板标识校验与判等（严格区分数字 0 与字符串 '0'）；
 *   2. modelValue 归一化与手风琴 / 多开双向格式化；
 *   3. 切换目标状态推导与 toggleAll 批量计算（含禁用项保护与手风琴兜底）；
 *   4. 面板项注册表（自动为缺省 name 分配不冲突序号、维护首末项位置）。
 */

import type {
	CollapseItemEntry,
	CollapseItemPosition,
	CollapseName,
	CollapseToggleAllOptions
} from './types'

/** 校验一个值是否为合法的面板标识（非空字符串或有限数字，数字 0 合法） */
export function isValidCollapseName(raw : unknown) : raw is CollapseName {
	if (typeof raw == 'string') {
		return raw !== ''
	}
	if (typeof raw == 'number') {
		return Number.isFinite(raw)
	}
	return false
}

/**
 * 类型敏感判等：先判类型，再比值。
 * 严格区分数字 0 与字符串 '0'，同时把 +0 / -0 视为相等。
 */
export function isSameCollapseName(a : CollapseName, b : CollapseName) : boolean {
	if (typeof a != typeof b) {
		return false
	}
	return a == b
}

/** 判断标识列表中是否包含目标面板 */
export function hasCollapseName(list : CollapseName[], target : CollapseName) : boolean {
	for (let i = 0; i < list.length; i++) {
		if (isSameCollapseName(list[i], target)) {
			return true
		}
	}
	return false
}

/** 比较两个已展开面板数组是否完全一致（长度、顺序、类型与值均一致） */
export function areSameActiveNames(a : CollapseName[], b : CollapseName[]) : boolean {
	if (a.length != b.length) {
		return false
	}
	for (let i = 0; i < a.length; i++) {
		if (!isSameCollapseName(a[i], b[i])) {
			return false
		}
	}
	return true
}

/**
 * 归一化外部传入的 modelValue 为去重后的面板标识数组。
 * - 非法值、null、undefined、空串均归一为空数组；
 * - 数组项按出现顺序去重并过滤非法项；
 * - 手风琴模式下最多保留第一项。
 */
export function normalizeActiveNames(raw : unknown, accordion : boolean) : CollapseName[] {
	const result : CollapseName[] = []
	if (Array.isArray(raw)) {
		for (let i = 0; i < raw.length; i++) {
			const item = raw[i]
			if (isValidCollapseName(item) && !hasCollapseName(result, item)) {
				result.push(item)
				if (accordion) {
					break
				}
			}
		}
		return result
	}
	if (isValidCollapseName(raw)) {
		result.push(raw)
	}
	return result
}

/**
 * 按当前模式把内部展开数组格式化为对外派发的 modelValue。
 * - 手风琴模式：单值或空串 ''；
 * - 多开模式：浅拷贝新数组。
 */
export function formatCollapseModelValue(activeNames : CollapseName[], accordion : boolean) : CollapseName | CollapseName[] {
	if (accordion) {
		return activeNames.length > 0 ? activeNames[0] : ''
	}
	return activeNames.slice()
}

export type ComputeToggleResult = {
	/** 展开集合是否发生变化 */
	changed : boolean
	/** 目标面板变化后的展开态 */
	expanded : boolean
	/** 变化后的完整展开面板标识列表 */
	nextNames : CollapseName[]
}

/**
 * 计算点击 / 程序化切换单个面板后的下一个展开集合。
 *
 * @param currentNames 当前展开面板数组
 * @param target       目标面板标识
 * @param accordion    是否为手风琴模式
 * @param forceExpanded 显式指定目标状态；传 null / undefined 时取反
 */
export function computeNextActiveNames(
	currentNames : CollapseName[],
	target : CollapseName,
	accordion : boolean,
	forceExpanded : boolean | null = null
) : ComputeToggleResult {
	const normalizedCurrent = normalizeActiveNames(currentNames, accordion)
	const currentlyExpanded = hasCollapseName(normalizedCurrent, target)
	const targetExpanded = forceExpanded != null ? forceExpanded : !currentlyExpanded

	if (!isValidCollapseName(target)) {
		return {
			changed: false,
			expanded: false,
			nextNames: normalizedCurrent
		}
	}

	let nextNames : CollapseName[] = []
	if (accordion) {
		if (targetExpanded) {
			nextNames = [target]
		} else {
			// 若目标未展开且当前展开的是别的面板，关闭目标不应误关其他面板
			for (let i = 0; i < normalizedCurrent.length; i++) {
				if (!isSameCollapseName(normalizedCurrent[i], target)) {
					nextNames.push(normalizedCurrent[i])
				}
			}
		}
	} else {
		if (targetExpanded) {
			nextNames = normalizedCurrent.slice()
			if (!currentlyExpanded) {
				nextNames.push(target)
			}
		} else {
			for (let i = 0; i < normalizedCurrent.length; i++) {
				if (!isSameCollapseName(normalizedCurrent[i], target)) {
					nextNames.push(normalizedCurrent[i])
				}
			}
		}
	}

	const changed = !areSameActiveNames(currentNames, nextNames)
	return {
		changed,
		expanded: hasCollapseName(nextNames, target),
		nextNames
	}
}

export type ComputeToggleAllResult = {
	changed : boolean
	nextNames : CollapseName[]
}

/**
 * 计算 toggleAll 批量操作后的展开集合。
 *
 * 规则：
 *   - skipDisabled 默认 true：跳过禁用项（原本展开的禁用项继续展开，未展开的继续收起）；
 *   - options 未传或 expanded 未传：存在未展开的可操作项则展开，否则收起；
 *   - 手风琴模式：全收起清空可操作展开项；全展开时若当前尚无可操作展开项则展开首个可操作项。
 */
export function computeToggleAllNames(
	currentNames : CollapseName[],
	entries : CollapseItemEntry[],
	accordion : boolean,
	options? : CollapseToggleAllOptions
) : ComputeToggleAllResult {
	let desired : boolean | null = null
	let skipDisabled = true

	if (typeof options == 'boolean') {
		desired = options
	} else if (options != null && typeof options == 'object') {
		if (typeof options.expanded == 'boolean') {
			desired = options.expanded
		}
		if (typeof options.skipDisabled == 'boolean') {
			skipDisabled = options.skipDisabled
		}
	}

	const normalizedCurrent = normalizeActiveNames(currentNames, accordion)
	const actionable : CollapseItemEntry[] = []
	for (let i = 0; i < entries.length; i++) {
		const entry = entries[i]
		if (!skipDisabled || !entry.disabled) {
			actionable.push(entry)
		}
	}

	// 自动反选：只要存在尚未展开的可操作项，就执行展开；否则执行收起
	let targetExpanded : boolean
	if (desired != null) {
		targetExpanded = desired
	} else {
		let hasClosedActionable = false
		for (let i = 0; i < actionable.length; i++) {
			if (!hasCollapseName(normalizedCurrent, actionable[i].name)) {
				hasClosedActionable = true
				break
			}
		}
		if (accordion) {
			// 手风琴模式下：只要有任何可操作项已展开，反选即收起；否则展开首项
			let hasOpenActionable = false
			for (let i = 0; i < actionable.length; i++) {
				if (hasCollapseName(normalizedCurrent, actionable[i].name)) {
					hasOpenActionable = true
					break
				}
			}
			targetExpanded = !hasOpenActionable && actionable.length > 0
		} else {
			targetExpanded = hasClosedActionable
		}
	}

	const nextNames : CollapseName[] = []
	if (accordion) {
		// 手风琴下：若当前已展开的是一个被保护的禁用项，则保持不动
		const currentName = normalizedCurrent.length > 0 ? normalizedCurrent[0] : null
		let currentIsProtectedDisabled = false
		if (currentName != null && skipDisabled) {
			for (let i = 0; i < entries.length; i++) {
				if (isSameCollapseName(entries[i].name, currentName) && entries[i].disabled) {
					currentIsProtectedDisabled = true
					break
				}
			}
		}
		if (currentIsProtectedDisabled && currentName != null) {
			nextNames.push(currentName)
		} else if (targetExpanded) {
			// 若当前已有可操作项展开，保留它；否则展开第一个可操作项
			if (currentName != null) {
				let currentInActionable = false
				for (let i = 0; i < actionable.length; i++) {
					if (isSameCollapseName(actionable[i].name, currentName)) {
						currentInActionable = true
						break
					}
				}
				if (currentInActionable) {
					nextNames.push(currentName)
				} else if (actionable.length > 0) {
					nextNames.push(actionable[0].name)
				}
			} else if (actionable.length > 0) {
				nextNames.push(actionable[0].name)
			}
		}
	} else {
		// 多开模式：按登记顺序依次决定每项状态
		for (let i = 0; i < entries.length; i++) {
			const entry = entries[i]
			const shouldKeepDisabled = skipDisabled && entry.disabled
			const nextOpen = shouldKeepDisabled
				? hasCollapseName(normalizedCurrent, entry.name)
				: targetExpanded
			if (nextOpen && !hasCollapseName(nextNames, entry.name)) {
				nextNames.push(entry.name)
			}
		}
		// 保留外部预先传入、尚未在当前列表中登记的 name（收起全部时除外）
		if (targetExpanded) {
			for (let i = 0; i < normalizedCurrent.length; i++) {
				const existing = normalizedCurrent[i]
				let inEntries = false
				for (let j = 0; j < entries.length; j++) {
					if (isSameCollapseName(entries[j].name, existing)) {
						inEntries = true
						break
					}
				}
				if (!inEntries && !hasCollapseName(nextNames, existing)) {
					nextNames.push(existing)
				}
			}
		}
	}

	const changed = !areSameActiveNames(currentNames, nextNames)
	return { changed, nextNames }
}

/** 归一化 beforeToggle 钩子返回值：仅显式返回 false 时拦截，其余值均放行 */
export function shouldAllowToggle(hookResult : unknown) : boolean {
	return hookResult !== false
}

/** 折叠面板默认高度过渡时长（ms），与箭头旋转严格同频 */
export const DEFAULT_COLLAPSE_DURATION : number = 220

/**
 * 折叠面板内容区动画阶段：
 * - closed：完全收起（height: 0px，无过渡）
 * - entering：首次挂载等待测高与启动展开（height: 0px，无过渡）
 * - expanding：正在向目标像素高度平滑展开
 * - open：完全展开（height: auto，自适应内部动态内容与嵌套面板）
 * - leaving-prep：收起准备帧，先无动画锁定当前像素高度
 * - collapsing：正在向 0px 平滑收起
 */
export type CollapsePanelPhase = 'closed' | 'entering' | 'expanding' | 'open' | 'leaving-prep' | 'collapsing'

/**
 * 归一化节点实测高度（px）：
 * 过滤 NaN / 负数 / 0，保留两位小数避免与 height: auto 切回时出现亚像素跳变。
 */
export function normalizeCollapseHeight(raw : unknown) : number {
	if (typeof raw != 'number' || !Number.isFinite(raw) || raw <= 0) {
		return 0
	}
	return Number(raw.toFixed(2))
}

/** 全局自增 DOM ID 序号，确保多实例与嵌套场景下测量节点 ID 互不冲突 */
let domSeedCounter = 0

/** 生成单个面板项的唯一 DOM ID 序号 */
export function createCollapseDomSeed() : number {
	domSeedCounter++
	return domSeedCounter
}

/**
 * 构建折叠内容外层 panel 的内联样式：
 * 将 transition-duration 置于 height 之前，确保跨端属性应用时序稳定；
 * 展开态显式回写 height: auto，避免 App 端残留上一次像素高度。
 */
export function buildCollapsePanelStyle(height : string, durationMs : number) : string {
	const safeDuration = typeof durationMs == 'number' && Number.isFinite(durationMs) && durationMs > 0
		? Math.floor(durationMs)
		: 0
	const safeHeight = height != '' ? height : 'auto'
	return `transition-duration:${safeDuration}ms;height:${safeHeight};`
}

/**
 * 计算三次贝塞尔曲线 cubic-bezier(0.4, 0, 0.2, 1) 在进度 t ∈ [0, 1] 时的缓动值，
 * 用于展开/收起中途被打断时同步估算当前瞬时高度，确保反向折返零跳变。
 */
export function evaluateCollapseEase(progress : number) : number {
	if (typeof progress != 'number' || !Number.isFinite(progress) || progress <= 0) {
		return 0
	}
	if (progress >= 1) {
		return 1
	}
	// 牛顿迭代求解 B_x(u) = progress（P1=(0.4, 0), P2=(0.2, 1)）
	let u = progress
	for (let i = 0; i < 6; i++) {
		const inv = 1 - u
		const x = 3 * inv * inv * u * 0.4 + 3 * inv * u * u * 0.2 + u * u * u
		const dx = 3 * inv * inv * 0.4 + 6 * inv * u * (0.2 - 0.4) + 3 * u * u * (1 - 0.2)
		if (Math.abs(dx) < 1e-6) {
			break
		}
		u = Math.min(1, Math.max(0, u - (x - progress) / dx))
	}
	const inv = 1 - u
	return 3 * inv * u * u + u * u * u
}

/** 内部原始登记记录 */
type RawCollapseRecord = {
	uid : number
	explicitName : CollapseName | null
	disabled : boolean
}

export type CollapseRegistry = {
	register(uid : number, explicitName : CollapseName | null, disabled : boolean) : void
	update(uid : number, explicitName : CollapseName | null, disabled : boolean) : void
	unregister(uid : number) : void
	getEntries() : CollapseItemEntry[]
	resolveName(uid : number) : CollapseName
	getPosition(uid : number) : CollapseItemPosition
}

/**
 * 面板项注册表：
 *   - 追踪子项的模板挂载顺序，用于计算首末位置（分隔线与卡片间距）；
 *   - 为未显式传 name 的面板项分配稳定的非负整数序号，并自动避开已被显式占用的数字标识，防止混用串台。
 */
export function createCollapseRegistry() : CollapseRegistry {
	const records : RawCollapseRecord[] = []

	function findIndexByUid(uid : number) : number {
		for (let i = 0; i < records.length; i++) {
			if (records[i].uid == uid) {
				return i
			}
		}
		return -1
	}

	function computeResolvedEntries() : CollapseItemEntry[] {
		// 先收集所有显式指定的合法 name，供匿名项避让冲突
		const explicitNames : CollapseName[] = []
		for (let i = 0; i < records.length; i++) {
			const raw = records[i].explicitName
			if (isValidCollapseName(raw)) {
				explicitNames.push(raw)
			}
		}

		const usedNames : CollapseName[] = []
		const entries : CollapseItemEntry[] = []

		for (let i = 0; i < records.length; i++) {
			const rec = records[i]
			let resolved : CollapseName
			if (isValidCollapseName(rec.explicitName)) {
				resolved = rec.explicitName
			} else {
				// 优先使用当前下标 i；若与显式数字名或已分配名冲突，顺延至首个未占用非负整数
				let candidate = i
				while (hasCollapseName(explicitNames, candidate) || hasCollapseName(usedNames, candidate)) {
					candidate++
				}
				resolved = candidate
			}
			usedNames.push(resolved)
			entries.push({
				uid: rec.uid,
				name: resolved,
				disabled: rec.disabled
			})
		}

		return entries
	}

	return {
		register(uid : number, explicitName : CollapseName | null, disabled : boolean) : void {
			const idx = findIndexByUid(uid)
			const normalizedExplicit = isValidCollapseName(explicitName) ? explicitName : null
			if (idx != -1) {
				records[idx].explicitName = normalizedExplicit
				records[idx].disabled = disabled
				return
			}
			records.push({
				uid,
				explicitName: normalizedExplicit,
				disabled
			})
		},

		update(uid : number, explicitName : CollapseName | null, disabled : boolean) : void {
			const idx = findIndexByUid(uid)
			const normalizedExplicit = isValidCollapseName(explicitName) ? explicitName : null
			if (idx == -1) {
				records.push({
					uid,
					explicitName: normalizedExplicit,
					disabled
				})
				return
			}
			records[idx].explicitName = normalizedExplicit
			records[idx].disabled = disabled
		},

		unregister(uid : number) : void {
			const idx = findIndexByUid(uid)
			if (idx != -1) {
				records.splice(idx, 1)
			}
		},

		getEntries() : CollapseItemEntry[] {
			return computeResolvedEntries()
		},

		resolveName(uid : number) : CollapseName {
			const entries = computeResolvedEntries()
			for (let i = 0; i < entries.length; i++) {
				if (entries[i].uid == uid) {
					return entries[i].name
				}
			}
			return uid
		},

		getPosition(uid : number) : CollapseItemPosition {
			const total = records.length
			const index = findIndexByUid(uid)
			if (index == -1) {
				return {
					index: -1,
					total,
					isFirst: true,
					isLast: true
				}
			}
			return {
				index,
				total,
				isFirst: index == 0,
				isLast: index == total - 1
			}
		}
	}
}
