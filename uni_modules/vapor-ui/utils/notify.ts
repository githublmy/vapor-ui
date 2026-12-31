/**
 * vapor-ui 全局消息通知（命令式 API）
 *
 * 用法：
 *   import { notify } from '@/uni_modules/vapor-ui/utils'
 *   notify.success('保存成功')
 *   notify.danger({ message: '提交失败，请重试', closeable: true })
 *
 * 在页面根节点末尾放置一次 <vp-notify />（不传 v-model）即可作为命令式宿主。
 */

import { ref } from 'vue'
import { VP_Z_INDEX } from './style'
import {
	NOTIFY_DEFAULT_DURATION,
	resolveNotifyDuration,
	resolveNotifyPosition,
	resolveNotifyType,
	resolveNotifyZIndex
} from '../components/vp-notify/notify-logic'
import type {
	NotifyOptions,
	NotifyPosition,
	NotifyState,
	NotifyType
} from '../components/vp-notify/types'

export { NOTIFY_DEFAULT_DURATION }
export type { NotifyOptions, NotifyPosition, NotifyType }

function createDefaultState() : NotifyState {
	return {
		message: '',
		type: 'primary',
		duration: NOTIFY_DEFAULT_DURATION,
		position: 'top',
		offset: 0,
		safeAreaInsetTop: false,
		safeAreaInsetBottom: true,
		icon: '',
		closeable: false,
		color: '',
		background: '',
		card: false,
		zIndex: VP_Z_INDEX.notify,
		onClick: null,
		onClose: null,
		onOpened: null,
		onClosed: null
	}
}

export const notifyVisible = /*#__PURE__*/ ref<boolean>(false)
export const notifyState = /*#__PURE__*/ ref<NotifyState>(/*#__PURE__*/ createDefaultState())
export const notifySessionId = /*#__PURE__*/ ref<number>(0)
export const activeNotifyHostId = /*#__PURE__*/ ref<number>(0)
export const notifyOwnerHostId = /*#__PURE__*/ ref<number>(0)

let nextNotifyHostId = 1
const activeHostStack : number[] = []
let hideTimer : ReturnType<typeof setTimeout> | null = null
let orphanClearTimer : ReturnType<typeof setTimeout> | null = null

function clearHideTimer() : void {
	if (hideTimer != null) {
		clearTimeout(hideTimer)
		hideTimer = null
	}
}

function clearOrphanTimer() : void {
	if (orphanClearTimer != null) {
		clearTimeout(orphanClearTimer)
		orphanClearTimer = null
	}
}

/** 立即重置通知状态（页面切走或无宿主兜底清理） */
export function resetNotifyImmediate() : void {
	clearHideTimer()
	clearOrphanTimer()
	notifyOwnerHostId.value = 0
	notifyVisible.value = false
}

/** 注册页面级命令式 <vp-notify /> 宿主 */
export function registerNotifyHost() : number {
	const id = nextNotifyHostId++
	activateNotifyHost(id)
	return id
}

/** 激活当前可见页宿主 */
export function activateNotifyHost(id : number) : void {
	clearOrphanTimer()
	if (notifyVisible.value && notifyOwnerHostId.value != 0 && notifyOwnerHostId.value != id) {
		resetNotifyImmediate()
	}
	const idx = activeHostStack.indexOf(id)
	if (idx >= 0) {
		activeHostStack.splice(idx, 1)
	}
	activeHostStack.push(id)
	activeNotifyHostId.value = id
	if (notifyVisible.value && notifyOwnerHostId.value == 0) {
		notifyOwnerHostId.value = id
	}
}

/** 页面隐藏时停用宿主 */
export function deactivateNotifyHost(id : number) : void {
	const idx = activeHostStack.indexOf(id)
	if (idx >= 0) {
		activeHostStack.splice(idx, 1)
	}
	activeNotifyHostId.value = activeHostStack.length > 0 ? activeHostStack[activeHostStack.length - 1] : 0
	if (!notifyVisible.value) {
		return
	}
	if (notifyOwnerHostId.value == id) {
		resetNotifyImmediate()
		return
	}
	if (activeHostStack.length == 0) {
		clearOrphanTimer()
		orphanClearTimer = setTimeout(() => {
			orphanClearTimer = null
			if (activeHostStack.length == 0 && notifyVisible.value) {
				resetNotifyImmediate()
			}
		}, 160)
	}
}

/** 组件卸载时移除宿主 */
export function unregisterNotifyHost(id : number) : void {
	deactivateNotifyHost(id)
}

/** 命令式弹出通知：重复调用会立即覆盖上一条内容并重置计时器 */
export function showNotify(options : NotifyOptions | string) : void {
	if (options == null) {
		return
	}
	const opts : NotifyOptions = typeof options == 'string' ? { message: options } : options
	const message = opts.message != null ? String(opts.message) : ''
	if (message == '') {
		return
	}

	clearHideTimer()
	clearOrphanTimer()

	const duration = resolveNotifyDuration(opts.duration, NOTIFY_DEFAULT_DURATION)
	notifyState.value = {
		message,
		type: resolveNotifyType(opts.type),
		duration,
		position: resolveNotifyPosition(opts.position),
		offset: opts.offset ?? 0,
		safeAreaInsetTop: opts.safeAreaInsetTop === true,
		safeAreaInsetBottom: opts.safeAreaInsetBottom !== false,
		icon: typeof opts.icon == 'string' ? opts.icon : '',
		closeable: opts.closeable === true,
		color: typeof opts.color == 'string' ? opts.color.trim() : '',
		background: typeof opts.background == 'string' ? opts.background.trim() : '',
		card: opts.card === true,
		zIndex: resolveNotifyZIndex(opts.zIndex),
		onClick: typeof opts.onClick == 'function' ? opts.onClick : null,
		onClose: typeof opts.onClose == 'function' ? opts.onClose : null,
		onOpened: typeof opts.onOpened == 'function' ? opts.onOpened : null,
		onClosed: typeof opts.onClosed == 'function' ? opts.onClosed : null
	}
	notifySessionId.value++
	notifyOwnerHostId.value = activeNotifyHostId.value
	notifyVisible.value = true

	if (duration > 0) {
		const sessionSnap = notifySessionId.value
		hideTimer = setTimeout(() => {
			hideTimer = null
			if (notifySessionId.value == sessionSnap && notifyVisible.value) {
				hideNotify()
			}
		}, duration)
	}

	if (activeHostStack.length == 0) {
		orphanClearTimer = setTimeout(() => {
			orphanClearTimer = null
			if (activeHostStack.length == 0 && notifyVisible.value) {
				resetNotifyImmediate()
			}
		}, 160)
	}
}

/** 关闭当前命令式通知 */
export function hideNotify() : void {
	if (!notifyVisible.value) {
		return
	}
	clearHideTimer()
	const onClose = notifyState.value.onClose
	notifyVisible.value = false
	if (onClose != null) {
		try {
			onClose()
		} catch {}
	}
}

function showTypedNotify(type : NotifyType, input : string | Omit<NotifyOptions, 'type'>) : void {
	if (typeof input == 'string') {
		showNotify({ message: input, type })
	} else if (input != null) {
		showNotify({ ...input, type })
	}
}

/** 命令式消息通知 API */
export const notify = {
	show: showNotify,
	hide: hideNotify,
	primary(input : string | Omit<NotifyOptions, 'type'>) : void {
		showTypedNotify('primary', input)
	},
	success(input : string | Omit<NotifyOptions, 'type'>) : void {
		showTypedNotify('success', input)
	},
	warning(input : string | Omit<NotifyOptions, 'type'>) : void {
		showTypedNotify('warning', input)
	},
	danger(input : string | Omit<NotifyOptions, 'type'>) : void {
		showTypedNotify('danger', input)
	}
}
