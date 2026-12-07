/**
 * 请求中断工具（命名与 uni.request 的 RequestTask.abort() 保持一致）
 *
 * 两种中断方式：
 *   1. const p = http.get('/x'); p.abort() —— 直接中断单次请求；
 *   2. const source = createAbortSource(); http.get('/x', { abortToken: source.token }); source.abort() —— 令牌方式。
 *
 * 中断后统一以 VpRequestError 拒绝，code 为 ERR_ABORTED，可用 isAbortError() 判断。
 */

import { VpRequestError } from './error'
import type { VpAbortSource, VpAbortToken, VpRequestConfig } from './types'
import { isVpRequestError } from './validate'

/** 判断错误是否为请求中断 */
export function isAbortError(error : any) : boolean {
	return isVpRequestError(error) && error.code == 'ERR_ABORTED'
}

/** 把任意中断原因转成统一的错误对象；传入 config 时一并记到 error.config 上 */
export function toAbortError(reason : any, config : VpRequestConfig | null = null) : VpRequestError {
	if (isVpRequestError(reason)) return reason as VpRequestError
	let message = 'Request aborted'
	if (typeof reason == 'string' && reason != '') {
		message = reason
	} else if (reason != null && typeof reason == 'object' && reason.message != null) {
		message = String(reason.message)
	}
	return new VpRequestError(message, config != null ? config : ({} as VpRequestConfig), null, 'ERR_ABORTED', reason)
}

/** 中断监听（用 id 判等而不是比较闭包本身：Swift 侧闭包没有 Equatable） */
type VpAbortListener = {
	id : number
	callback : (reason : any) => void
}

/** 创建中断令牌 */
export function createAbortSource() : VpAbortSource {
	let reason : any = null
	let resolvePromise : ((value : any) => void) | null = null
	let nextListenerId = 1
	let listeners : VpAbortListener[] = []
	const promise = new Promise<any>(function(resolve) {
		resolvePromise = resolve
	})

	/** 按 id 移除监听 */
	function removeListener(id : number) : void {
		for (let i = 0; i < listeners.length; i++) {
			if (listeners[i].id == id) {
				listeners.splice(i, 1)
				return
			}
		}
	}

	/**
	 * 注册中断监听，返回解绑函数
	 *
	 * 令牌通常比单次请求活得久，用订阅 + 解绑代替 `token.promise.then(...)`：
	 * 后者无法在请求结束后撤销，一个令牌复用多次会一直累积回调（连同 config 一起留在内存里）。
	 */
	function subscribe(callback : (reason : any) => void) : () => void {
		// 已中断：立即回调，调用方不必再判断
		if (reason != null) {
			callback(reason)
			return function() : void {}
		}
		const id = nextListenerId++
		listeners.push({ id : id, callback : callback })
		return function() : void {
			removeListener(id)
		}
	}

	const token : VpAbortToken = {
		promise : promise,
		reason : null,
		subscribe : subscribe
	}

	function abort(customReason : string = 'Request aborted') : void {
		if (reason != null) return
		const error = toAbortError(customReason)
		reason = error
		token.reason = error
		if (resolvePromise != null) resolvePromise(error)
		// 先整体取出再遍历：监听器回调里可能继续 subscribe
		const current = listeners
		listeners = []
		for (let i = 0; i < current.length; i++) current[i].callback(error)
	}

	return { token : token, abort : abort }
}
