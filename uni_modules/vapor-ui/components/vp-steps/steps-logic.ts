/**
 * vp-steps / vp-step 核心纯函数逻辑
 *
 * 与 Vue / uni-app 运行时彻底解耦，便于独立单测回归验证：
 *   1. active 索引归一化与 next / prev / go 导航边界计算；
 *   2. 步骤状态推导（单项 status 显式覆盖 > active 自动映射）；
 *   3. 图标与快捷标签类型自动映射；
 *   4. 逻辑位置与 reverse 倒序下的视觉首末项计算；
 *   5. 横向/纵向、正序/倒序全组合的连接线显隐与高亮着色推导；
 *   6. 子组件注册表（增删改稳定追踪顺序与相邻状态）。
 */

import type {
	StepDirection,
	StepLineStyle,
	StepLinesState,
	StepPosition,
	StepRegistryEntry,
	StepStatus,
	StepTagType
} from './types'

const VALID_STATUSES : StepStatus[] = ['wait', 'process', 'finish', 'success', 'warning', 'error']

/** 判断是否为合法的步骤状态值 */
export function isValidStepStatus(raw : unknown) : raw is StepStatus {
	if (typeof raw != 'string') {
		return false
	}
	for (let i = 0; i < VALID_STATUSES.length; i++) {
		if (VALID_STATUSES[i] == raw) {
			return true
		}
	}
	return false
}

/**
 * 归一化 active 索引：
 * - 非数字 / NaN / Infinity 归一为 0；
 * - 负数保留（如 -1 表示全部未开始/均为 wait）；
 * - 正小数向下取整，确保与步骤整数下标严格对齐。
 */
export function normalizeStepActive(raw : unknown) : number {
	if (typeof raw != 'number' || !Number.isFinite(raw)) {
		return 0
	}
	return Math.floor(raw)
}

/**
 * 推导单个步骤的最终生效状态：
 * - 若步骤自身显式传入合法 status，则优先以单项 status 为准（适合审批流中任意节点标记驳回/告警/跳过）；
 * - 否则按逻辑索引与 active 对比：
 *   - index < active  -> finishStatus（默认 'finish'）
 *   - index === active -> activeStatus（默认 'process'）
 *   - index > active  -> 'wait'
 */
export function resolveStepStatus(
	index : number,
	active : number,
	itemStatus : StepStatus | '' | null | undefined,
	activeStatus : StepStatus = 'process',
	finishStatus : StepStatus = 'finish'
) : StepStatus {
	if (isValidStepStatus(itemStatus)) {
		return itemStatus
	}
	const safeActive = normalizeStepActive(active)
	const safeActiveStatus : StepStatus = isValidStepStatus(activeStatus) ? activeStatus : 'process'
	const safeFinishStatus : StepStatus = isValidStepStatus(finishStatus) ? finishStatus : 'finish'

	if (index < safeActive) {
		return safeFinishStatus
	}
	if (index == safeActive) {
		return safeActiveStatus
	}
	return 'wait'
}

/** 判断某状态是否视为「已完成/已通过」（驱动连接线着色） */
export function isStepCompletedStatus(status : StepStatus) : boolean {
	return status == 'finish' || status == 'success'
}

/** 判断某状态是否视为「已到达」（含进行中、已完成、成功、告警、异常） */
export function isStepReachedStatus(status : StepStatus) : boolean {
	return status != 'wait'
}

/**
 * 推导步骤节点应展示的图标名：
 * - 返回非空字符串时渲染对应 vp-icon；
 * - 返回空串时在非圆点模式下渲染步骤序号（index + 1），在圆点模式下渲染纯圆点。
 */
export function resolveStepIconName(
	status : StepStatus,
	itemIcon : string,
	defaults : {
		active : string
		finish : string
		inactive : string
		error : string
		warning : string
	}
) : string {
	const custom = typeof itemIcon == 'string' ? itemIcon.trim() : ''
	if (custom != '') {
		return custom
	}
	if (status == 'finish' || status == 'success') {
		return defaults.finish.trim()
	}
	if (status == 'error') {
		return defaults.error.trim()
	}
	if (status == 'warning') {
		return defaults.warning.trim()
	}
	if (status == 'process') {
		return defaults.active.trim()
	}
	return defaults.inactive.trim()
}

/** 根据步骤状态映射标题右侧快捷状态胶囊语义色 */
export function resolveStepTagType(status : StepStatus, explicitTagType : StepTagType | '' | null | undefined) : StepTagType {
	if (
		explicitTagType == 'primary' ||
		explicitTagType == 'success' ||
		explicitTagType == 'warning' ||
		explicitTagType == 'danger' ||
		explicitTagType == 'info'
	) {
		return explicitTagType
	}
	if (status == 'finish' || status == 'success') {
		return 'success'
	}
	if (status == 'process') {
		return 'primary'
	}
	if (status == 'warning') {
		return 'warning'
	}
	if (status == 'error') {
		return 'danger'
	}
	return 'info'
}

/**
 * 计算步骤在容器中的逻辑位置与视觉位置（兼容 reverse 倒序布局）。
 * - 正序：index 0 为视觉首项，index total-1 为视觉末项；
 * - 倒序：容器使用 row-reverse / column-reverse，index total-1 在最前（视觉首项），index 0 在最后（视觉末项）。
 */
export function resolveStepPosition(index : number, total : number, reverse : boolean) : StepPosition {
	if (total <= 0 || index < 0 || index >= total) {
		return {
			index,
			total: Math.max(0, total),
			isFirst: true,
			isLast: true,
			isVisualFirst: true,
			isVisualLast: true
		}
	}
	const isFirst = index == 0
	const isLast = index == total - 1
	return {
		index,
		total,
		isFirst,
		isLast,
		isVisualFirst: reverse ? isLast : isFirst,
		isVisualLast: reverse ? isFirst : isLast
	}
}

/**
 * 推导当前步骤前段线与后段线的显隐、高亮着色及虚线样式：
 *
 * 约定边关系：任意相邻两个逻辑步骤 (k, k+1) 之间的连线段，当且仅当步骤 k 已完成
 * （finish / success）且步骤 k+1 已到达（非 wait），或者直接当步骤 k 已完成时高亮。
 * 具体地，当步骤 k 为 finish/success 时，连向 k+1 的边已经走过，呈高亮态；
 * 若当前步就是 error/warning 且前一步已完成，前段边仍高亮，后段边不高亮，清晰指示卡点所在！
 *
 * - 横向模式（horizontal）：
 *   - 视觉上每个步骤左右各有一条半段线（before 在左，after 在右）；
 *   - 正序（0 -> 1 -> 2）：before 连向 index - 1，after 连向 index + 1；
 *   - 倒序（row-reverse，视觉 2 -> 1 -> 0）：
 *     DOM 节点内部依然是 [before | node | after]，视觉上左邻是 index + 1、右邻是 index - 1，
 *     因此 before 负责 (index, index + 1) 段（视觉首项即 index=total-1 时隐藏），
 *     after 负责 (index - 1, index) 段（视觉末项即 index=0 时隐藏）。
 *
 * - 纵向模式（vertical）：
 *   - 仅使用节点下方的 after 竖线（before 不渲染）；
 *   - 正序（上 0 -> 下 total-1）：after 连接 (index, index + 1)，视觉末项（index=total-1）隐藏；
 *   - 倒序（column-reverse，上 total-1 -> 下 0）：
 *     视觉上 index 的下方邻居是 index - 1，因此 after 连接 (index - 1, index)，视觉末项（index=0）隐藏。
 */
export function resolveStepLinesState(params : {
	position : StepPosition
	direction : StepDirection
	reverse : boolean
	lineStyle : StepLineStyle
	currentStatus : StepStatus
	prevStatus : StepStatus | null
	nextStatus : StepStatus | null
}) : StepLinesState {
	const { position, direction, reverse, lineStyle, currentStatus, prevStatus, nextStatus } = params
	const isDashedGlobal = lineStyle == 'dashed'

	if (direction == 'vertical') {
		if (position.isVisualLast || position.total <= 1) {
			return {
				before: { visible: false, active: false, dashed: isDashedGlobal },
				after: { visible: false, active: false, dashed: isDashedGlobal }
			}
		}
		// 正序：连接 current(k) -> next(k+1)，边状态取决于 k 已完成；
		// 倒序：下方邻居是 prev(k-1)，连接 prev(k-1) -> current(k)，边状态取决于 k-1 已完成。
		const edgeActive = reverse
			? (prevStatus != null && isStepCompletedStatus(prevStatus))
			: isStepCompletedStatus(currentStatus)

		return {
			before: { visible: false, active: false, dashed: isDashedGlobal },
			after: {
				visible: true,
				active: edgeActive,
				dashed: isDashedGlobal
			}
		}
	}

	// 横向模式
	if (position.total <= 1) {
		return {
			before: { visible: false, active: false, dashed: isDashedGlobal },
			after: { visible: false, active: false, dashed: isDashedGlobal }
		}
	}

	if (!reverse) {
		// 正序：before 连 (index-1, index)，after 连 (index, index+1)
		const beforeVisible = !position.isVisualFirst
		const afterVisible = !position.isVisualLast
		const beforeActive = beforeVisible && prevStatus != null && isStepCompletedStatus(prevStatus)
		const afterActive = afterVisible && isStepCompletedStatus(currentStatus)
		return {
			before: { visible: beforeVisible, active: beforeActive, dashed: isDashedGlobal },
			after: { visible: afterVisible, active: afterActive, dashed: isDashedGlobal }
		}
	}

	// 倒序（row-reverse）：视觉左侧邻居是 index + 1（对应 DOM 的 before），右侧邻居是 index - 1（对应 DOM 的 after）
	const beforeVisible = !position.isVisualFirst
	const afterVisible = !position.isVisualLast
	const beforeActive = beforeVisible && isStepCompletedStatus(currentStatus)
	const afterActive = afterVisible && prevStatus != null && isStepCompletedStatus(prevStatus)
	// 防止 unused nextStatus 告警，并保持签名对称
	void nextStatus
	return {
		before: { visible: beforeVisible, active: beforeActive, dashed: isDashedGlobal },
		after: { visible: afterVisible, active: afterActive, dashed: isDashedGlobal }
	}
}

/** 计算下一步索引（上限为 total，表示全部已完成） */
export function computeNextStep(currentActive : number, total : number) : number {
	const safeTotal = Math.max(0, Math.floor(total))
	const safeCurrent = normalizeStepActive(currentActive)
	if (safeTotal == 0) {
		return 0
	}
	const next = safeCurrent + 1
	if (next < 0) {
		return 0
	}
	return next > safeTotal ? safeTotal : next
}

/** 计算上一步索引（下限为 0） */
export function computePrevStep(currentActive : number, total : number) : number {
	const safeTotal = Math.max(0, Math.floor(total))
	const safeCurrent = normalizeStepActive(currentActive)
	if (safeTotal == 0) {
		return 0
	}
	const clampedCurrent = safeCurrent > safeTotal ? safeTotal : safeCurrent
	const prev = clampedCurrent - 1
	return prev < 0 ? 0 : prev
}

/** 计算跳转到指定索引的合法边界值（[0, total]） */
export function computeGoStep(targetIndex : number, total : number) : number {
	const safeTotal = Math.max(0, Math.floor(total))
	if (safeTotal == 0) {
		return 0
	}
	const safeTarget = normalizeStepActive(targetIndex)
	if (safeTarget < 0) {
		return 0
	}
	if (safeTarget > safeTotal) {
		return safeTotal
	}
	return safeTarget
}

export type StepsRegistry = {
	register(uid : number, status : StepStatus | '', disabled : boolean, explicitIndex? : number | null) : void
	update(uid : number, status : StepStatus | '', disabled : boolean, explicitIndex? : number | null) : void
	unregister(uid : number) : void
	getEntries() : StepRegistryEntry[]
	getTotal() : number
	findIndex(uid : number) : number
	getEntryAt(index : number) : StepRegistryEntry | null
}

/**
 * 步骤项注册表：
 * 追踪所有子级 vp-step 的顺序、单项显式 status 与禁用态，
 * 当传入 explicitIndex（如 items 模式动态头部插入）时自动按索引排序，保证逻辑序号与相邻连线状态始终精准。
 */
export function createStepsRegistry() : StepsRegistry {
	const records : StepRegistryEntry[] = []

	function findRawIndex(uid : number) : number {
		for (let i = 0; i < records.length; i++) {
			if (records[i].uid == uid) {
				return i
			}
		}
		return -1
	}

	function normalizeExplicitIndex(raw : number | null | undefined) : number | null {
		if (typeof raw == 'number' && Number.isFinite(raw) && raw >= 0) {
			return Math.floor(raw)
		}
		return null
	}

	function getOrderedRecords() : StepRegistryEntry[] {
		let hasExplicit = false
		for (let i = 0; i < records.length; i++) {
			if (records[i].explicitIndex != null) {
				hasExplicit = true
				break
			}
		}
		if (!hasExplicit) {
			return records.slice()
		}
		return records.slice().sort((a, b) => {
			const ai = a.explicitIndex != null ? a.explicitIndex : Number.MAX_SAFE_INTEGER
			const bi = b.explicitIndex != null ? b.explicitIndex : Number.MAX_SAFE_INTEGER
			if (ai != bi) {
				return ai - bi
			}
			return a.uid - b.uid
		})
	}

	function findIndex(uid : number) : number {
		const ordered = getOrderedRecords()
		for (let i = 0; i < ordered.length; i++) {
			if (ordered[i].uid == uid) {
				return i
			}
		}
		return -1
	}

	return {
		register(uid : number, status : StepStatus | '', disabled : boolean, explicitIndex : number | null = null) : void {
			const idx = findRawIndex(uid)
			const safeStatus : StepStatus | '' = isValidStepStatus(status) ? status : ''
			const safeExplicit = normalizeExplicitIndex(explicitIndex)
			if (idx != -1) {
				records[idx].status = safeStatus
				records[idx].disabled = disabled
				records[idx].explicitIndex = safeExplicit
				return
			}
			records.push({
				uid,
				status: safeStatus,
				disabled,
				explicitIndex: safeExplicit
			})
		},

		update(uid : number, status : StepStatus | '', disabled : boolean, explicitIndex : number | null = null) : void {
			const idx = findRawIndex(uid)
			const safeStatus : StepStatus | '' = isValidStepStatus(status) ? status : ''
			const safeExplicit = normalizeExplicitIndex(explicitIndex)
			if (idx == -1) {
				records.push({
					uid,
					status: safeStatus,
					disabled,
					explicitIndex: safeExplicit
				})
				return
			}
			records[idx].status = safeStatus
			records[idx].disabled = disabled
			records[idx].explicitIndex = safeExplicit
		},

		unregister(uid : number) : void {
			const idx = findRawIndex(uid)
			if (idx != -1) {
				records.splice(idx, 1)
			}
		},

		getEntries() : StepRegistryEntry[] {
			return getOrderedRecords()
		},

		getTotal() : number {
			return records.length
		},

		findIndex,

		getEntryAt(index : number) : StepRegistryEntry | null {
			const ordered = getOrderedRecords()
			if (index < 0 || index >= ordered.length) {
				return null
			}
			return ordered[index]
		}
	}
}
