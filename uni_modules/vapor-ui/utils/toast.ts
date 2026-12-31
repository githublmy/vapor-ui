/**
 * vapor-ui 全局轻提示
 *
 * 用法：
 *   import { toast } from '@/uni_modules/vapor-ui/utils'
 *   toast.show('保存成功')
 *   toast.success('提交成功', 'top')
 *   toast.loading({ message: '提交中...', forbidClick: true })
 *   toast.hide()
 *
 * 说明：
 *   - App.uvue 没有 template，无法在应用级挂载组件；
 *     需要在页面根节点放置一次 <vp-toast /> 作为渲染宿主，所有页面共享下面这份模块级状态。
 *   - 宿主放在页面根节点末尾即可，组件自身是 fixed 定位，不会占用文档流。
 */

import { ref } from 'vue'
import { translate } from '../locale'
import {
	TOAST_DEFAULT_DURATION,
	TOAST_DEFAULT_ICON_SIZE,
	TOAST_DEFAULT_LOADING_SIZE,
	normalizeToastOptions
} from '../components/vp-toast/toast-logic'
import type {
	ToastLoadingType,
	ToastOptions,
	ToastPosition,
	ToastType
} from '../components/vp-toast/toast-logic'

export {
	TOAST_DEFAULT_DURATION,
	TOAST_DEFAULT_ICON_SIZE,
	TOAST_DEFAULT_LOADING_SIZE
}
export type {
	ToastType,
	ToastPosition,
	ToastLoadingType,
	ToastOptions
}

/** 快捷提示方法支持的附加选项 */
export type ToastShorthandExtra = Omit<ToastOptions, 'message' | 'type'>

/** 淡出动画时长，需与 vp-toast 的 index.scss 保持一致 */
const LEAVE_DURATION = 150

/** 以下状态由 vp-toast 组件消费，业务侧请通过 toast API 操作 */
export const toastVisible = /*#__PURE__*/ ref<boolean>(false)
export const toastLeaving = /*#__PURE__*/ ref<boolean>(false)
export const toastMessage = /*#__PURE__*/ ref<string>('')
export const toastType = /*#__PURE__*/ ref<ToastType>('none')
export const toastPosition = /*#__PURE__*/ ref<ToastPosition>('center')
export const toastIcon = /*#__PURE__*/ ref<string>('')
export const toastIconSize = /*#__PURE__*/ ref<number | string>(TOAST_DEFAULT_ICON_SIZE)
export const toastLoadingType = /*#__PURE__*/ ref<ToastLoadingType>('circular')
export const toastForbidClick = /*#__PURE__*/ ref<boolean>(false)
export const toastOverlay = /*#__PURE__*/ ref<boolean>(false)
/** 当前活跃（可见）的 vp-toast 宿主编号：避免路由栈中隐藏页冗余渲染 */
export const activeToastHostId = /*#__PURE__*/ ref<number>(0)

let nextToastHostId = 1
const activeHostStack : number[] = []
/** 当前正在展示的提示归属宿主（0 表示尚未认领） */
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

/** 立即清空提示与定时器（页面切换/离开清理用） */
export function resetToastImmediate() : void {
	clearTimers()
	currentOwnerHostId = 0
	toastLeaving.value = false
	toastForbidClick.value = false
	toastOverlay.value = false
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
	// 切换到其他页面宿主时，若当前提示归属于旧页面，立即清空，防止未消失的旧页提示在上一页/新页重新弹出
	if (toastVisible.value && currentOwnerHostId != 0 && currentOwnerHostId != id) {
		resetToastImmediate()
	}
	const index = activeHostStack.indexOf(id)
	if (index >= 0) {
		activeHostStack.splice(index, 1)
	}
	activeHostStack.push(id)
	activeToastHostId.value = id
	// 若页面在 setup/onLoad/onShow 早于子组件 <vp-toast /> 激活时触发了提示，首宿主激活时认领归属
	if (toastVisible.value && currentOwnerHostId == 0) {
		currentOwnerHostId = id
	}
}

/** 页面隐藏或卸载时停用宿主：归属页离开时立即清理当前提示，避免返回上一页或跳新页时重复弹出 */
export function deactivateToastHost(id : number) : void {
	const index = activeHostStack.indexOf(id)
	if (index >= 0) {
		activeHostStack.splice(index, 1)
	}
	activeToastHostId.value = activeHostStack.length > 0 ? activeHostStack[activeHostStack.length - 1] : 0
	if (!toastVisible.value) {
		return
	}
	if (currentOwnerHostId == id) {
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
	const normalized = normalizeToastOptions(options)
	if (normalized == null) {
		return
	}
	clearTimers()
	toastMessage.value = normalized.message
	toastType.value = normalized.type
	toastPosition.value = normalized.position
	toastIcon.value = normalized.icon
	toastIconSize.value = normalized.iconSize
	toastLoadingType.value = normalized.loadingType
	toastForbidClick.value = normalized.forbidClick
	toastOverlay.value = normalized.overlay
	toastLeaving.value = false
	toastVisible.value = true

	currentOwnerHostId = activeToastHostId.value
	if (normalized.duration > 0) {
		hideTimer = setTimeout(() => {
			hideTimer = null
			hideToast()
		}, normalized.duration)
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
	toastLeaving.value = true
	leaveTimer = setTimeout(() => {
		leaveTimer = null
		// 只置隐藏，不回退 leaving：
		// 回退会让 body 的动画类被移除、入场动画在卸载前重放，出现「消失后又弹一次」
		toastForbidClick.value = false
		toastOverlay.value = false
		toastVisible.value = false
	}, LEAVE_DURATION)
}

function showTypedToast(
	type : Exclude<ToastType, 'none' | 'loading'>,
	message : string,
	positionOrOptions? : ToastPosition | ToastShorthandExtra
) : void {
	if (typeof positionOrOptions == 'string') {
		showToast({ message, type, position: positionOrOptions })
		return
	}
	if (positionOrOptions != null) {
		showToast({ ...positionOrOptions, message, type })
		return
	}
	showToast({ message, type })
}

/** 显示加载态轻提示：默认不自动关闭（duration=0），支持字符串、配置对象与无参默认加载文案 */
export function showLoadingToast(
	options? : string | Omit<ToastOptions, 'type'>,
	extra? : ToastShorthandExtra
) : void {
	if (options === undefined) {
		showToast({
			...(extra ?? {}),
			message: translate('common.loading'),
			type: 'loading'
		})
		return
	}
	if (typeof options == 'string') {
		showToast({
			...(extra ?? {}),
			message: options,
			type: 'loading'
		})
		return
	}
	showToast({
		...options,
		type: 'loading'
	})
}

/** 提示 API：show / hide / loading 以及常用类型快捷方法 */
export const toast = {
	show: showToast,
	hide: hideToast,
	loading: showLoadingToast,
	success(message : string, positionOrOptions? : ToastPosition | ToastShorthandExtra) : void {
		showTypedToast('success', message, positionOrOptions)
	},
	error(message : string, positionOrOptions? : ToastPosition | ToastShorthandExtra) : void {
		showTypedToast('error', message, positionOrOptions)
	},
	warning(message : string, positionOrOptions? : ToastPosition | ToastShorthandExtra) : void {
		showTypedToast('warning', message, positionOrOptions)
	},
	info(message : string, positionOrOptions? : ToastPosition | ToastShorthandExtra) : void {
		showTypedToast('info', message, positionOrOptions)
	}
}
