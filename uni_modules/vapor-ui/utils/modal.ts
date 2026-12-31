/**
 * vapor-ui 命令式模态框
 *
 * 用法：
 *   // 1. 在页面根节点末尾放置一次 <vp-modal /> 作为渲染宿主（不绑定 v-model）
 *   // 2. 在任意脚本中按需导入并 await 调用：
 *   import { modal } from '@/uni_modules/vapor-ui/utils'
 *
 *   const res = await modal.confirm({
 *     title: '删除确认',
 *     content: '删除后不可恢复，确定继续吗？',
 *     confirmText: '删除',
 *     confirmType: 'danger',
 *     beforeClose: async (action) => {
 *       if (action !== 'confirm') return true
 *       await apiDelete()
 *       return true
 *     }
 *   })
 *   if (res.confirm) { ... }
 *
 *   await modal.alert('操作已完成')
 *
 * 说明：
 *   - App.uvue 没有 template，无法在应用级挂载组件；
 *     在页面放置不绑定 v-model 的 <vp-modal /> 即可作为命令式宿主，所有页面共享本模块单例状态。
 *   - 与声明式 <vp-modal v-model="visible" /> 完全隔离，同一页面可同时使用两种模式互不干扰。
 *   - Promise 始终 resolve 为 { confirm, cancel, action }，用户取消不会触发 UnhandledPromiseRejection。
 */

import { ref } from 'vue'
import { translate } from '../locale'
import {
	buildModalResult,
	createDefaultModalOptions,
	normalizeModalOptions,
	runModalBeforeClose
} from '../components/vp-modal/modal-logic'
import type {
	ModalAction,
	ModalBeforeClose,
	ModalConfirmType,
	ModalInstance,
	ModalOptions,
	ModalResult,
	ModalResultAction,
	NormalizedModalOptions
} from '../components/vp-modal/types'

export type {
	ModalAction,
	ModalBeforeClose,
	ModalConfirmType,
	ModalInstance,
	ModalOptions,
	ModalResult,
	ModalResultAction
}

/** 无活跃宿主时等待同页 <vp-modal /> 子组件挂载认领的窗口时长（ms） */
export const MODAL_HOST_CLAIM_DELAY = 160

/** 以下状态由宿主模式 <vp-modal /> 消费，业务侧请通过 modal API 操作 */
export const modalVisible = /*#__PURE__*/ ref<boolean>(false)
export const modalSessionId = /*#__PURE__*/ ref<number>(0)
export const modalState = /*#__PURE__*/ ref<NormalizedModalOptions>(/*#__PURE__*/ createDefaultModalOptions(true))
/** 当前活跃（可见）页面的宿主编号 */
export const activeModalHostId = /*#__PURE__*/ ref<number>(0)
/** 当前命令式弹窗归属宿主编号（0 表示尚未认领） */
export const modalOwnerHostId = /*#__PURE__*/ ref<number>(0)

let nextModalHostId = 1
const registeredHostIds = /*#__PURE__*/ new Set<number>()
const activeHostStack : number[] = []

let pendingResolve : ((result : ModalResult) => void) | null = null
let orphanFallbackTimer : ReturnType<typeof setTimeout> | null = null

function clearOrphanTimer() : void {
	if (orphanFallbackTimer != null) {
		clearTimeout(orphanFallbackTimer)
		orphanFallbackTimer = null
	}
}

function settlePending(action : ModalResultAction) : void {
	clearOrphanTimer()
	const resolver = pendingResolve
	pendingResolve = null
	if (resolver != null) {
		resolver(buildModalResult(action))
	}
}

/** 注册并激活一个页面级 <vp-modal /> 宿主，返回其唯一 id */
export function registerModalHost() : number {
	const id = nextModalHostId++
	registeredHostIds.add(id)
	activateModalHost(id)
	return id
}

/** 页面可见时将该页宿主置顶为当前活跃宿主 */
export function activateModalHost(id : number) : void {
	if (!registeredHostIds.has(id)) {
		registeredHostIds.add(id)
	}
	const index = activeHostStack.indexOf(id)
	if (index >= 0) {
		activeHostStack.splice(index, 1)
	}
	activeHostStack.push(id)
	activeModalHostId.value = id
	// 若页面在 setup/onLoad/onShow 早于子组件 <vp-modal /> 挂载时调用了 modal，由首个活跃宿主立即认领
	if (modalVisible.value && modalOwnerHostId.value == 0) {
		clearOrphanTimer()
		modalOwnerHostId.value = id
	}
}

/** 页面隐藏时停用宿主（仅失活不销毁弹窗，切后台或从子页返回时仍可恢复当前页弹窗） */
export function deactivateModalHost(id : number) : void {
	const index = activeHostStack.indexOf(id)
	if (index >= 0) {
		activeHostStack.splice(index, 1)
	}
	activeModalHostId.value = activeHostStack.length > 0 ? activeHostStack[activeHostStack.length - 1] : 0
}

/** 页面卸载时注销宿主；若当前弹窗归属该页则立即关闭并结算 Promise，避免内存与悬空泄漏 */
export function unregisterModalHost(id : number) : void {
	registeredHostIds.delete(id)
	deactivateModalHost(id)
	if (modalOwnerHostId.value == id) {
		closeModal()
	}
}

/** 宿主组件在点击按钮并通过 beforeClose 拦截后调用，同步关闭状态并结算对应会话 Promise */
export function settleImperativeModal(sessionId : number, action : ModalResultAction) : void {
	if (sessionId != modalSessionId.value) {
		return
	}
	modalVisible.value = false
	modalOwnerHostId.value = 0
	settlePending(action)
}

/** 未挂载 <vp-modal /> 宿主时的兜底：打印提示并优先回退至系统 uni.showModal，防止 Promise 永久挂起 */
function fallbackWhenNoHost(sessionId : number, opts : NormalizedModalOptions) : void {
	if (sessionId != modalSessionId.value || !modalVisible.value || modalOwnerHostId.value != 0) {
		return
	}
	modalVisible.value = false
	modalOwnerHostId.value = 0

	if (typeof console != 'undefined' && typeof console.warn == 'function') {
		console.warn('[vapor-ui] 未检测到活跃的 <vp-modal /> 渲染宿主，请在当前页面根节点末尾放置 <vp-modal />。')
	}

	const hasUniShowModal = typeof uni != 'undefined' && uni != null && typeof uni.showModal == 'function'
	if (!hasUniShowModal) {
		settlePending('close')
		return
	}

	const confirmText = opts.confirmText != null && opts.confirmText != ''
		? opts.confirmText
		: translate('modal.confirm')
	const cancelText = opts.cancelText != null && opts.cancelText != ''
		? opts.cancelText
		: translate('modal.cancel')

	uni.showModal({
		title: opts.title,
		content: opts.content,
		showCancel: opts.showCancel,
		cancelText,
		confirmText,
		success: (res) => {
			if (sessionId != modalSessionId.value) {
				return
			}
			const chosen : ModalAction = res != null && res.confirm ? 'confirm' : 'cancel'
			const run = runModalBeforeClose(opts.beforeClose, chosen, {
				isStale: () => sessionId != modalSessionId.value
			})
			if (!run.pending) {
				settlePending(run.allowed ? chosen : 'close')
				return
			}
			run.promise.then((allowed) => {
				if (sessionId != modalSessionId.value) {
					return
				}
				settlePending(allowed ? chosen : 'close')
			})
		},
		fail: () => {
			if (sessionId != modalSessionId.value) {
				return
			}
			settlePending('close')
		}
	})
}

function openImperativeModal(
	options : ModalOptions | string,
	defaults? : Partial<ModalOptions>
) : Promise<ModalResult> {
	// 若已有未决弹窗，先安全结算旧 Promise 为 close，再以新配置打开
	if (pendingResolve != null) {
		settlePending('close')
	} else {
		clearOrphanTimer()
	}

	const normalized = normalizeModalOptions(options, defaults)
	const nextSession = modalSessionId.value + 1
	modalSessionId.value = nextSession
	modalState.value = normalized
	modalOwnerHostId.value = activeModalHostId.value
	modalVisible.value = true

	return new Promise<ModalResult>((resolve) => {
		pendingResolve = resolve
		if (modalOwnerHostId.value == 0) {
			orphanFallbackTimer = setTimeout(() => {
				orphanFallbackTimer = null
				fallbackWhenNoHost(nextSession, normalized)
			}, MODAL_HOST_CLAIM_DELAY)
		}
	})
}

/** 通用命令式弹窗（默认展示取消按钮） */
export function showModal(options : ModalOptions | string) : Promise<ModalResult> {
	return openImperativeModal(options, { showCancel: true })
}

/** 确认弹窗（等价 confirm，默认展示取消与确定双按钮） */
export function confirmModal(options : ModalOptions | string) : Promise<ModalResult> {
	return openImperativeModal(options, { showCancel: true })
}

/** 提示弹窗（等价 alert，默认仅展示确定单按钮） */
export function alertModal(options : ModalOptions | string) : Promise<ModalResult> {
	return openImperativeModal(options, { showCancel: false })
}

/** 代码手动关闭当前命令式弹窗（挂起的 Promise 将结算为 { confirm: false, cancel: true, action: 'close' }） */
export function closeModal() : void {
	clearOrphanTimer()
	modalVisible.value = false
	modalOwnerHostId.value = 0
	// 递增 sessionId，使宿主中尚未返回的异步 beforeClose 立即失效
	modalSessionId.value = modalSessionId.value + 1
	settlePending('close')
}

/** 命令式模态框 API：show / confirm / alert / close */
export const modal = {
	show: showModal,
	confirm: confirmModal,
	alert: alertModal,
	close: closeModal
}
