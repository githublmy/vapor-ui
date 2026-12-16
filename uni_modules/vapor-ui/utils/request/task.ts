/**
 * 请求 / 上传 / 下载共用的任务状态与中断逻辑
 *
 * request.ts（uni.request）与 transfer.ts（uni.uploadFile / uni.downloadFile）
 * 的 Promise 结算、abort 语义完全一致，统一放在这里，避免三份拷贝逐渐走样。
 */

import type { AbortToken, ControlledPromise, TaskHolder } from './types'
import { toAbortError } from './abort'
import { RequestError } from './error'
import { getRequestErrorText } from './utils'

/**
 * 执行一次中断：先结算 Promise，再调用原生 Task.abort()，并以 ERR_ABORTED 拒绝
 *
 * 先 reject 再动原生 Task：Task 已失效时 abort() 会抛异常，不能让它挡住 Promise 结算。
 */
export function applyAbort(holder : TaskHolder, reason : any) : void {
	if (!holder.abortRequested) {
		holder.abortRequested = true
		holder.abortReason = reason
	}
	const error = toAbortError(holder.abortReason, holder.config)
	if (holder.reject != null && (holder.isSettled == null || !holder.isSettled())) {
		holder.reject(error)
		if (holder.markSettled != null) holder.markSettled()
	}
	// 取出后立刻置空：避免重复 abort() / getTask() 再碰已销毁的原生对象
	const task = holder.task
	holder.task = null
	if (task != null) {
		try {
			task.abort()
		} catch (e) {
			console.error('[request] task.abort failed', e)
		}
	}
}

/** 创建空的 TaskHolder */
export function createTaskHolder() : TaskHolder {
	return {
		task : null,
		config : null,
		abortRequested : false,
		abortReason : null,
		reject : null,
		isSettled : null,
		markSettled : null
	}
}

/**
 * 任务结算后释放 holder 上的全部引用
 *
 * holder 被返回 Promise 的 abort() / getTask() 闭包持有，只把 task 置空的话，
 * config、reject 以及 reject 内部捕获的整条响应都会陪跑到 Promise 被回收为止。
 * 清空之后 abort() 自然变成空操作（applyAbort 里每个分支都带 null 判断），不会误伤已完成或已销毁的任务。
 */
export function releaseHolder(holder : TaskHolder) : void {
	holder.task = null
	holder.config = null
	holder.reject = null
	holder.isSettled = null
	holder.markSettled = null
}

/** 把中断能力挂到 Promise 上（与原生 Task 同名 abort） */
export function attachControls<R>(promise : Promise<R>, holder : TaskHolder) : ControlledPromise<R> {
	const wrapped : any = promise
	wrapped.abort = function(customReason? : string) : void {
		applyAbort(holder, customReason != null ? customReason : 'Request aborted')
	}
	wrapped.getTask = function() : any {
		return holder.task
	}
	return wrapped as ControlledPromise<R>
}

/**
 * 绑定中断令牌，返回解绑函数（无令牌 / 已中断时返回 null）
 *
 * 已中断的令牌只置标记，由调用方在发起前统一拒绝；未中断的走 subscribe（结算后可解绑），
 * 手写令牌没有 subscribe 时回退到 promise（代价是无法解绑）。
 */
export function bindAbortToken(holder : TaskHolder, token : AbortToken | null | undefined) : (() => void) | null {
	if (token == null) return null
	if (token.reason != null) {
		holder.abortRequested = true
		holder.abortReason = token.reason
		return null
	}
	const subscribe = token.subscribe
	if (subscribe != null) {
		return subscribe(function(reason : any) : void {
			applyAbort(holder, reason)
		})
	}
	token.promise.then(function(reason : any) : void {
		applyAbort(holder, reason)
	})
	return null
}

/**
 * 网络失败统一转 RequestError
 *
 * 官方 fail 一定带英文 errMsg（server system error / invalid URL ...），
 * 所以中文映射必须优先，否则 getRequestErrorText() 永远不会生效。
 */
export function createNetworkError(err : any, config : any) : RequestError {
	const code = err != null && err.errCode != null ? String(err.errCode) : ''
	const errMsg = err != null && err.errMsg != null ? err.errMsg : ''
	const text = getRequestErrorText(code)
	let message = 'Request failed'
	if (text != '') {
		message = text
	} else if (errMsg != '') {
		message = errMsg
	} else if (code != '') {
		message = 'Request failed: ' + code
	}
	return new RequestError(message, config, null, code, err)
}
