/**
 * 文件上传 / 下载封装（uni.uploadFile / uni.downloadFile）
 *
 * 与 request.ts 共享同一套实例配置（baseURL / params / headers / timeout / validateStatus）
 * 与中断语义（Promise 上 abort() / getTask()），区别只在底层原生 API：
 *   - 下载：成功返回 tempFilePath（指定 filePath 时同时返回本地路径）；
 *   - 上传：成功返回服务端字符串（需要 JSON 时自行 JSON.parse）。
 *
 * 注意：拦截器只作用于 uni.request，不参与上传 / 下载 —— 与 axios 的取舍一致，
 * 需要在传输前处理公共头时，直接写进实例 defaults.headers 或单次 config.headers。
 */

import type { DownloadConfig, DownloadPromise, DownloadResponse, HttpHeaders, HttpResponse, RequestConfig, UploadConfig, UploadPromise, UploadResponse } from './types'
import { toAbortError } from './abort'
import { RequestError } from './error'
import { attachControls, bindAbortToken, createNetworkError, createTaskHolder, releaseHolder } from './task'
import { buildURL, getStatusText, mergeConfig, normalizeHeaderValues } from './utils'

/** 官方上传 / 下载的默认超时；通过实例调用时通常已被实例 timeout（库默认 60000）覆盖 */
const TRANSFER_TIMEOUT = 120000

/** 非 2xx 时拼一个最小响应，让 error.status / error.response 与请求模块保持一致 */
function buildErrorResponse(data : any, status : number, profile : any, config : any) : HttpResponse {
	return {
		data : data,
		status : status,
		statusText : getStatusText(status),
		headers : {},
		cookies : null,
		exception : null,
		profile : profile,
		config : config
	}
}

/** formData 的值统一转字符串：原生侧按 multipart 文本字段处理，数字 / 布尔直接传会转换失败 */
function normalizeFormData(formData : Record<string, any> | null | undefined) : UTSJSONObject | null {
	if (formData == null) return null
	const result : HttpHeaders = {}
	for (const key in formData) {
		const value = formData[key]
		if (value != null) result[key] = String(value)
	}
	return result as UTSJSONObject
}

/**
 * 下载文件
 *
 * @param config 单次下载配置，会先与实例 defaults 合并（含 baseURL、headers、params、timeout、validateStatus）
 * @param defaults 实例默认配置
 */
export function downloadTransfer(config : DownloadConfig, defaults : RequestConfig) : DownloadPromise {
	const merged = mergeConfig(defaults, config) as DownloadConfig
	const holder = createTaskHolder()
	holder.config = merged

	let releaseToken : (() => void) | null = null
	const cleanup = function() : void {
		if (releaseToken != null) {
			const fn = releaseToken
			releaseToken = null
			fn()
		}
		releaseHolder(holder)
	}

	const rawPromise = new Promise<DownloadResponse>(function(resolve, reject) {
		let settled = false
		holder.reject = reject
		holder.isSettled = function() : boolean {
			return settled
		}
		holder.markSettled = function() : void {
			settled = true
		}

		if (merged.url == null || merged.url == '') {
			settled = true
			cleanup()
			reject(new RequestError('url is required', merged, null, 'INVALID_URL'))
			return
		}

		const headers = normalizeHeaderValues(merged.headers != null ? merged.headers : {})
		// 回写归一后的头：response.config / error.config 里看到的就是真正发出去的值
		merged.headers = headers
		const validate = merged.validateStatus

		// 中断令牌与请求模块保持同一语义；结算后解绑，避免令牌长期持有本任务的 config / reject
		releaseToken = bindAbortToken(holder, merged.abortToken)
		if (holder.abortRequested) {
			settled = true
			cleanup()
			reject(toAbortError(holder.abortReason, merged))
			return
		}

		const onSuccess = function(res : any) : void {
			if (settled) return
			settled = true
			const status = res.statusCode != null ? res.statusCode : 0
			const response : DownloadResponse = {
				tempFilePath : res.tempFilePath != null ? res.tempFilePath : '',
				filePath : res.filePath != null ? res.filePath : null,
				status : status,
				statusText : getStatusText(status),
				profile : res.profile != null ? res.profile : null,
				config : merged
			}
			// 与 uni.request 封装保持一致：默认只认 2xx，避免把错误页当成文件
			if (validate != null && !validate(status)) {
				const errorResponse = buildErrorResponse(response.tempFilePath, status, response.profile, merged)
				reject(new RequestError('Download failed with status code ' + status, merged, errorResponse, 'HTTP_STATUS_' + status))
				return
			}
			resolve(response)
		}

		const onFail = function(err : any) : void {
			if (settled) return
			settled = true
			reject(createNetworkError(err, merged))
		}

		const onComplete = function() : void {
			cleanup()
		}

		try {
			// 仅在可选字段非空时写入：微信小程序 wx.downloadFile 对 filePath: null 会直接报参数错误
			const options : DownloadFileOptions = {
				url : buildURL(merged),
				header : headers as UTSJSONObject,
				timeout : merged.timeout != null ? merged.timeout : TRANSFER_TIMEOUT,
				success : onSuccess,
				fail : onFail,
				complete : onComplete
			}
			if (merged.filePath != null) options.filePath = merged.filePath

			const task = uni.downloadFile(options)
			holder.task = task
			const onProgress = merged.onProgress
			if (onProgress != null && task != null) {
				try {
					task.onProgressUpdate(function(res : any) : void {
						if (settled) return
						const callback = merged.onProgress
						if (callback != null) {
							callback({
								progress : res.progress,
								totalBytesWritten : res.totalBytesWritten,
								totalBytesExpectedToWrite : res.totalBytesExpectedToWrite
							})
						}
					})
				} catch (e) {
					console.error('[download] onProgressUpdate 注册失败', e)
				}
			}
		} catch (e) {
			if (!settled) {
				settled = true
				cleanup()
				const detail = e != null ? String(e) : ''
				const message = detail != '' ? 'Download init failed: ' + detail : 'Download init failed'
				reject(new RequestError(message, merged, null, 'TRANSFER_INIT_FAILED', e))
			} else {
				cleanup()
			}
		}
	})

	// 链尾兜底清理：即使底层 task.abort() 未触发 complete 回调，也立即解绑 abortToken 与 holder 引用
	const promise = rawPromise.then(
		function(value : DownloadResponse) : DownloadResponse {
			cleanup()
			return value
		},
		function(error : any) : Promise<never> {
			cleanup()
			return Promise.reject(error)
		}
	)

	return attachControls(promise, holder)
}

/**
 * 上传文件
 *
 * @param config 单次上传配置，会先与实例 defaults 合并（含 baseURL、headers、params、timeout、validateStatus）
 * @param defaults 实例默认配置
 */
export function uploadTransfer(config : UploadConfig, defaults : RequestConfig) : UploadPromise {
	const merged = mergeConfig(defaults, config) as UploadConfig
	const holder = createTaskHolder()
	holder.config = merged

	let releaseToken : (() => void) | null = null
	const cleanup = function() : void {
		if (releaseToken != null) {
			const fn = releaseToken
			releaseToken = null
			fn()
		}
		releaseHolder(holder)
	}

	const rawPromise = new Promise<UploadResponse>(function(resolve, reject) {
		let settled = false
		holder.reject = reject
		holder.isSettled = function() : boolean {
			return settled
		}
		holder.markSettled = function() : void {
			settled = true
		}

		if (merged.url == null || merged.url == '') {
			settled = true
			cleanup()
			reject(new RequestError('url is required', merged, null, 'INVALID_URL'))
			return
		}

		const headers = normalizeHeaderValues(merged.headers != null ? merged.headers : {})
		// 回写归一后的头：response.config / error.config 里看到的就是真正发出去的值
		merged.headers = headers
		const validate = merged.validateStatus

		// 中断令牌与请求模块保持同一语义；结算后解绑，避免令牌长期持有本任务的 config / reject
		releaseToken = bindAbortToken(holder, merged.abortToken)
		if (holder.abortRequested) {
			settled = true
			cleanup()
			reject(toAbortError(holder.abortReason, merged))
			return
		}

		const onSuccess = function(res : any) : void {
			if (settled) return
			settled = true
			const status = res.statusCode != null ? res.statusCode : 0
			const response : UploadResponse = {
				data : res.data != null ? String(res.data) : '',
				status : status,
				statusText : getStatusText(status),
				profile : res.profile != null ? res.profile : null,
				config : merged
			}
			if (validate != null && !validate(status)) {
				const errorResponse = buildErrorResponse(response.data, status, response.profile, merged)
				reject(new RequestError('Upload failed with status code ' + status, merged, errorResponse, 'HTTP_STATUS_' + status))
				return
			}
			resolve(response)
		}

		const onFail = function(err : any) : void {
			if (settled) return
			settled = true
			reject(createNetworkError(err, merged))
		}

		const onComplete = function() : void {
			cleanup()
		}

		try {
			// 仅在可选字段非空时写入：微信小程序 wx.uploadFile 对 null 值会直接报参数类型错误
			const options : UploadFileOptions = {
				url : buildURL(merged),
				header : headers as UTSJSONObject,
				timeout : merged.timeout != null ? merged.timeout : TRANSFER_TIMEOUT,
				success : onSuccess,
				fail : onFail,
				complete : onComplete
			}
			if (merged.filePath != null) options.filePath = merged.filePath
			if (merged.name != null) options.name = merged.name
			if (merged.files != null) options.files = merged.files as any
			const normalizedFormData = normalizeFormData(merged.formData)
			if (normalizedFormData != null) options.formData = normalizedFormData

			const task = uni.uploadFile(options)
			holder.task = task
			const onProgress = merged.onProgress
			if (onProgress != null && task != null) {
				try {
					task.onProgressUpdate(function(res : any) : void {
						if (settled) return
						const callback = merged.onProgress
						if (callback != null) {
							callback({
								progress : res.progress,
								totalBytesSent : res.totalBytesSent,
								totalBytesExpectedToSend : res.totalBytesExpectedToSend
							})
						}
					})
				} catch (e) {
					console.error('[upload] onProgressUpdate 注册失败', e)
				}
			}
		} catch (e) {
			if (!settled) {
				settled = true
				cleanup()
				const detail = e != null ? String(e) : ''
				const message = detail != '' ? 'Upload init failed: ' + detail : 'Upload init failed'
				reject(new RequestError(message, merged, null, 'TRANSFER_INIT_FAILED', e))
			} else {
				cleanup()
			}
		}
	})

	// 链尾兜底清理：即使底层 task.abort() 未触发 complete 回调，也立即解绑 abortToken 与 holder 引用
	const promise = rawPromise.then(
		function(value : UploadResponse) : UploadResponse {
			cleanup()
			return value
		},
		function(error : any) : Promise<never> {
			cleanup()
			return Promise.reject(error)
		}
	)

	return attachControls(promise, holder)
}
