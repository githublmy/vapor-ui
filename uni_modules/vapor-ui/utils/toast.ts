/**
 * vapor-ui 全局轻提示
 *
 * 用法：
 *   import { toast } from '@/uni_modules/vapor-ui/utils'
 *   toast.show('保存成功')
 *   toast.success('提交成功', 'top')
 *
 * 说明：
 *   - App.uvue 没有 template，无法在应用级挂载组件；
 *     需要在页面根节点放置一次 <vp-toast /> 作为渲染宿主，所有页面共享下面这份模块级状态。
 *   - 宿主放在页面根节点末尾即可，组件自身是 fixed 定位，不会占用文档流。
 */

import { ref } from 'vue'

/** 提示类型，决定左侧图标 */
export type ToastType = 'none' | 'success' | 'error' | 'warning' | 'info'

/** 展示位置 */
export type ToastPosition = 'top' | 'center' | 'bottom'

/** 提示参数 */
export type ToastOptions = {
	/** 提示文字 */
	message : string
	/** 提示类型，默认 none（只显示文字） */
	type? : ToastType
	/** 展示位置，默认 center */
	position? : ToastPosition
	/** 展示时长（毫秒），≤0 表示不自动关闭，默认 1500 */
	duration? : number
	/**
	 * 自定义图标名称，取值为 vp-icon 的 name（图标映射表中的键名），优先级高于 type 的默认图标；
	 * 名称不存在时不显示图标
	 */
	icon? : string
	/** 图标尺寸，规则同 vp-icon 的 size：数字按 px，带单位的字符串原样透传，默认 16 */
	iconSize? : number | string
}

/** 默认展示时长（毫秒） */
export const TOAST_DEFAULT_DURATION = 1500

/** 淡出动画时长，需与 vp-toast 的 index.scss 保持一致 */
const LEAVE_DURATION = 150

/** 默认图标尺寸（px）：字形墨迹约 0.88em，16px 与 14px 文字视觉等高 */
export const TOAST_DEFAULT_ICON_SIZE = 16

/** 以下状态由 vp-toast 组件消费，业务侧请通过 toast API 操作 */
export const toastVisible = ref<boolean>(false)
export const toastLeaving = ref<boolean>(false)
export const toastMessage = ref<string>('')
export const toastType = ref<ToastType>('none')
export const toastPosition = ref<ToastPosition>('center')
export const toastIcon = ref<string>('')
export const toastIconSize = ref<number | string>(TOAST_DEFAULT_ICON_SIZE)
/** 当前活跃（可见）的 vp-toast 宿主编号：避免路由栈中隐藏页冗余渲染 */
export const activeToastHostId = ref<number>(0)

let nextToastHostId = 1
const activeHostStack : number[] = []
/** 当前正在展示的提示是否属于常驻（duration <= 0）及归属宿主 */
let currentPersistent = false
let currentOwnerHostId = 0

let hideTimer : ReturnType<typeof setTimeout> | null = null
let leaveTimer : ReturnType<typeof setTimeout> | null = null
/** 无活跃宿主时的短延迟清理定时器：规避路由切换间隙（旧页隐藏到新页显示之间）误杀刚弹出的普通提示 */
let orphanClearTimer : ReturnType<typeof setTimeout> | null = null

function clearOrphanTimer() : void {
	if (orphanClearTimer != null) {
		clearTimeout(orphanClearTimer)
		orphanClearTimer = null
	}
}

function clearTimers() : void {
	if (hideTimer != null) {
		clearTimeout(hideTimer)
		hideTimer = null
	}
	if (leaveTimer != null) {
		clearTimeout(leaveTimer)
		leaveTimer = null
	}
	clearOrphanTimer()
}

/** 立即清空提示与定时器（页面隐藏/卸载常驻提示清理用） */
export function resetToastImmediate() : void {
	clearTimers()
	currentPersistent = false
	currentOwnerHostId = 0
	toastLeaving.value = false
	toastVisible.value = false
}

/** 注册并激活一个页面级 vp-toast 宿主，返回其唯一 id */
export function registerToastHost() : number {
	const id = nextToastHostId++
	activateToastHost(id)
	return id
}

/** 页面可见时将该页宿主置顶为当前活跃渲染宿主 */
export function activateToastHost(id : number) : void {
	clearOrphanTimer()
	const index = activeHostStack.indexOf(id)
	if (index >= 0) {
		activeHostStack.splice(index, 1)
	}
	activeHostStack.push(id)
	activeToastHostId.value = id
	// 若页面在 setup/onLoad 早于子组件 <vp-toast /> 挂载时触发了常驻提示，首宿主激活时认领归属
	if (toastVisible.value && currentPersistent && currentOwnerHostId == 0) {
		currentOwnerHostId = id
	}
}

/** 页面隐藏或卸载时停用宿主：常驻提示归属页离开立即清理；普通提示留出路由切换窗口避免跨页误杀 */
export function deactivateToastHost(id : number) : void {
	const index = activeHostStack.indexOf(id)
	if (index >= 0) {
		activeHostStack.splice(index, 1)
	}
	activeToastHostId.value = activeHostStack.length > 0 ? activeHostStack[activeHostStack.length - 1] : 0
	if (!toastVisible.value) {
		return
	}
	if (currentPersistent && currentOwnerHostId == id) {
		resetToastImmediate()
		return
	}
	if (activeHostStack.length == 0) {
		clearOrphanTimer()
		orphanClearTimer = setTimeout(() => {
			orphanClearTimer = null
			if (activeHostStack.length == 0 && toastVisible.value) {
				resetToastImmediate()
			}
		}, 160)
	}
}

/** 显示提示：重复调用会立即覆盖上一条并重新计时 */
export function showToast(options : ToastOptions | string) : void {
	if (options == null) {
		return
	}
	const opts : ToastOptions = typeof options == 'string' ? { message: options } : options
	const message = opts.message != null ? String(opts.message) : ''
	if (message == '') {
		return
	}
	clearTimers()
	toastMessage.value = message
	toastType.value = opts.type ?? 'none'
	toastPosition.value = opts.position ?? 'center'
	toastIcon.value = opts.icon ?? ''
	toastIconSize.value = opts.iconSize ?? TOAST_DEFAULT_ICON_SIZE
	toastLeaving.value = false
	toastVisible.value = true

	const rawDuration = opts.duration ?? TOAST_DEFAULT_DURATION
	const duration = typeof rawDuration == 'number' && isFinite(rawDuration) ? rawDuration : TOAST_DEFAULT_DURATION
	currentPersistent = duration <= 0
	currentOwnerHostId = activeToastHostId.value
	if (duration > 0) {
		hideTimer = setTimeout(() => {
			hideTimer = null
			hideToast()
		}, duration)
	}
	// 无活跃宿主时仅开放 160ms 挂载认领窗口（兼容同页 setup/onLoad 先于子组件注册），
	// 超时仍无宿主则清空状态，防止在无 <vp-toast /> 页面调用后泄漏到后续页面弹出
	if (activeHostStack.length == 0) {
		orphanClearTimer = setTimeout(() => {
			orphanClearTimer = null
			if (activeHostStack.length == 0 && toastVisible.value) {
				resetToastImmediate()
			}
		}, 160)
	}
}

/** 关闭提示（带淡出动画）；未显示或已处于淡出阶段时调用无副作用 */
export function hideToast() : void {
	if (!toastVisible.value || toastLeaving.value) {
		return
	}
	clearTimers()
	currentPersistent = false
	toastLeaving.value = true
	leaveTimer = setTimeout(() => {
		leaveTimer = null
		// 只置隐藏，不回退 leaving：
		// 回退会让 body 的动画类被移除、入场动画在卸载前重放，出现「消失后又弹一次」
		toastVisible.value = false
	}, LEAVE_DURATION)
}

/** 提示 API：show / hide 以及常用类型快捷方法 */
export const toast = {
	show: showToast,
	hide: hideToast,
	success(message : string, position? : ToastPosition) : void {
		showToast({ message, type: 'success', position })
	},
	error(message : string, position? : ToastPosition) : void {
		showToast({ message, type: 'error', position })
	},
	warning(message : string, position? : ToastPosition) : void {
		showToast({ message, type: 'warning', position })
	},
	info(message : string, position? : ToastPosition) : void {
		showToast({ message, type: 'info', position })
	}
}
