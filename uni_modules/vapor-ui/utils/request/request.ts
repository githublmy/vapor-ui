/**
 * vapor-ui 网络请求封装（axios 风格，uni-app x / 蒸汽模式适配）
 *
 * 特性：
 *   - 多实例：create() 生成的实例之间 defaults 与拦截器完全隔离；
 *   - 对象调用：http({ method, url, data, params })，get/post 等快捷方法同样接受对象形式；
 *   - 拦截器：请求/响应各支持 use / eject / clear，执行顺序与 axios 一致；
 *   - Promise 化：uni.request 的 success / fail 回调转为 Promise，非 2xx 默认走 reject；
 *   - 可中断：返回的 Promise 附带 abort() / getTask()，与 RequestTask.abort() 同名；也可用 createAbortSource() 令牌中断；
 *   - 配置合并：defaults → 实例 create → 方法快捷调用 → 单次 config，header 按大小写不敏感合并，
 *     未声明的自定义字段（loading / retry / meta 等）原样透传给拦截器。
 *
 * 文件职责：
 *   - types.ts       类型定义
 *   - validate.ts    校验工具
 *   - error.ts       错误类型
 *   - abort.ts       中断令牌与 isAbortError()
 *   - interceptors.ts 拦截器管理器
 *   - task.ts        任务状态与中断 / 失败结算（请求与上传下载共用）
 *   - utils.ts       URL / header / 配置合并等内部工具
 *   - request.ts     本文件：发起请求与实例组装
 *   - transfer.ts    上传 / 下载（uni.uploadFile / uni.downloadFile）
 *   - index.ts       统一出口
 */

import type { DownloadConfig, DownloadPromise, HttpClient, HttpResponse, Interceptor, RequestConfig, RequestPromise, TaskHolder, UploadConfig, UploadPromise } from './types'
import { toAbortError } from './abort'
import { RequestError } from './error'
import { defaultValidateStatus, isBinaryData } from './validate'
import { createInterceptorManager } from './interceptors'
import { attachControls, bindAbortToken, createNetworkError, createTaskHolder, releaseHolder } from './task'
import { downloadTransfer, uploadTransfer } from './transfer'
import { buildURL, defaultTransformRequest, getHeader, getStatusText, mergeConfig, mergeHeaders, normalizeHeaderValues, setHeader } from './utils'

/** 默认配置（每个实例会复制一份） */
const DEFAULT_CONFIG : RequestConfig = {
	method : 'GET',
	headers : {},
	timeout : 60000,
	transformRequest : [defaultTransformRequest],
	transformResponse : [],
	validateStatus : defaultValidateStatus
}

/**
 * 把任意大小写的 method 映射为 uni.request 支持的 RequestMethod
 *
 * 依据官方 utssdk/interface.uts：RequestMethod = GET / POST / PUT / PATCH / DELETE / HEAD / OPTIONS，
 * 正好 7 种。注意同目录下还有一份 interface.types.uts，里面列的是 CONNECT / TRACE 且**没有 PATCH**，
 * 而它没有被任何实现引用（官方文档「method 合法值」的表格也照抄了它）——不要被那份过时拷贝误导。
 *
 * 真实的 app-android（NetworkManager.request）也只有这 7 个分支：未命中的 method 根本不会写进 OkHttp，
 * 会按默认的 GET 发出，请求语义被静默改写，比直接失败更难查。所以这里一律告警后回退 GET。
 */
function normalizeMethod(method : string | null) : RequestMethod {
	if (method == null) return 'GET'
	const upper = method.trim().toUpperCase()
	if (upper == 'GET') return 'GET'
	if (upper == 'POST') return 'POST'
	if (upper == 'PUT') return 'PUT'
	if (upper == 'DELETE') return 'DELETE'
	if (upper == 'PATCH') return 'PATCH'
	if (upper == 'HEAD') return 'HEAD'
	if (upper == 'OPTIONS') return 'OPTIONS'
	if (upper != '') {
		const hint = (upper == 'TRACE' || upper == 'CONNECT')
			? '（TRACE / CONNECT 只出现在过时的 interface.types.uts 和文档表格里，RequestMethod 与各端实现都不支持）'
			: '（仅支持 GET/POST/PUT/PATCH/DELETE/HEAD/OPTIONS）'
		console.error('[request] 不支持的 method "' + method + '"，已回退 GET' + hint)
	}
	return 'GET'
}

/**
 * 创建 axios 风格请求实例
 *
 * @param config 实例默认配置，后续单次请求的配置会覆盖它
 */
export function createRequest(config : RequestConfig = {}) : HttpClient {
	const defaults : RequestConfig = mergeConfig(DEFAULT_CONFIG, config)
	const requestInterceptors = createInterceptorManager<RequestConfig>()
	const responseInterceptors = createInterceptorManager<HttpResponse>()

	/** 真正发起请求：调用 uni.request 并把回调转成 Promise */
	function dispatchRequest<T>(config : RequestConfig, holder : TaskHolder) : Promise<HttpResponse<T>> {
		return new Promise<HttpResponse<T>>((resolve, reject) => {
			let settled = false
			let task : any = null

			holder.reject = reject
			// 覆盖 request() 里存的「拦截器前」config：这样 abort 产生的 error.config
			// 与 HTTP / 网络错误一致，都能看到拦截器注入的 header、改写过的 url
			holder.config = config
			holder.isSettled = function() : boolean {
				return settled
			}
			holder.markSettled = function() : void {
				settled = true
			}

			// 中断发生在拦截器链执行前：直接拒绝，不再发起请求
			if (holder.abortRequested) {
				settled = true
				reject(toAbortError(holder.abortReason, config))
				return
			}

			// url 校验放在这里而不是 request() 里：请求拦截器可以补出 url，
			// 且 INVALID_URL 也会正常流过响应拦截器的 rejected 分支
			if (config.url == null || config.url == '') {
				settled = true
				reject(new RequestError('url is required', config, null, 'INVALID_URL'))
				return
			}

			const finalMethod = normalizeMethod(config.method != null ? config.method : null)

			// GET / HEAD 带 data 是「跑得通但结果不对」的坑：官方 Android 会把 data 解析成 JSON 再拼进 query
			// （数组变成 key=["a","b"]），其它端又各有各的处理；统一提示改用 params，格式才可控
			if ((finalMethod == 'GET' || finalMethod == 'HEAD') && config.data != null) {
				console.warn('[request] ' + finalMethod + ' 请求不应携带 data（官方会拼进 query 且格式与 params 不同），请改用 params')
			}

			const headers = mergeHeaders(config.headers)
			let data = config.data != null ? config.data : null

			const reqTransforms = config.transformRequest
			if (reqTransforms != null) {
				try {
					for (let i = 0; i < reqTransforms.length; i++) {
						const next = reqTransforms[i](data, headers)
						if (next !== undefined) data = next
					}
				} catch (e) {
					settled = true
					reject(new RequestError('Request transform failed: ' + String(e), config, null, 'TRANSFORM_REQUEST_FAILED', e))
					return
				}
			}

			// app-android 的 data 只接受 UTSJSONObject / string / ArrayBuffer：
			// 用户关掉默认转换（transformRequest: null / []）仍传普通对象时，这里兜底转成 JSON 字符串
			if (data != null && typeof data != 'string' && !isBinaryData(data)) {
				if (getHeader(headers, 'Content-Type') == null) {
					setHeader(headers, 'Content-Type', 'application/json;charset=utf-8')
				}
				try {
					data = JSON.stringify(data)
				} catch (e) {
					settled = true
					reject(new RequestError('Request transform failed: ' + String(e), config, null, 'TRANSFORM_REQUEST_FAILED', e))
					return
				}
			}

			const onSuccess = function(res : any) : void {
				if (settled) return
				settled = true
				const status = res.statusCode != null ? res.statusCode : 0
				const response : HttpResponse<T> = {
					data : res.data as T,
					status : status,
					statusText : getStatusText(status),
					headers : res.header != null ? res.header : {},
					cookies : res.cookies != null ? res.cookies : null,
					exception : res.exception != null ? res.exception : null,
					profile : res.profile != null ? res.profile : null,
					config : config
				}

				// 先转换再校验（与 axios 一致）：非 2xx 也能拿到统一处理后的 data
				const resTransforms = config.transformResponse
				if (resTransforms != null) {
					try {
						let value : any = response.data
						for (let i = 0; i < resTransforms.length; i++) {
							const next = resTransforms[i](value, response)
							if (next !== undefined) value = next
						}
						response.data = value
					} catch (e) {
						reject(new RequestError('Response transform failed: ' + String(e), config, response, 'TRANSFORM_RESPONSE_FAILED', e))
						return
					}
				}

				const validate = config.validateStatus
				if (validate != null && !validate(status)) {
					reject(new RequestError('Request failed with status code ' + status, config, response, 'HTTP_STATUS_' + status))
					return
				}
				resolve(response)
			}

			const onFail = function(err : any) : void {
				if (settled) return
				settled = true
				reject(createNetworkError(err, config))
			}

			const onComplete = function() : void {
				// 请求已完成：Task 已被原生侧销毁（iOS 4.25+ 会自动销毁），config / reject 也一并释放
				releaseHolder(holder)
			}

			// 分片响应必须配 responseType: 'arraybuffer'：
			// 一是 chunk 回调恒为 ArrayBuffer（官方仅以字节切片回调，不会帮你解码）；
			// 二是没设时最终响应体会按 dataType 解析，SSE 那段文本一旦 dataType='json' 就直接以 100001 失败，
			// 即使 chunk 收得没问题，整个请求仍然 reject。
			const enableChunked = config.enableChunked != null ? config.enableChunked : false
			const responseType = config.responseType != null ? String(config.responseType).toLowerCase() : ''
			if (enableChunked && responseType != 'arraybuffer') {
				console.warn('[request] enableChunked 建议同时设置 responseType: "arraybuffer"：chunk 回调恒为 ArrayBuffer，且未设置时最终响应体会按 dataType 解析（SSE / 纯文本会以 100001 失败）')
			}
			if (enableChunked && config.onChunkReceived == null) {
				console.warn('[request] enableChunked 已开启但没有提供 onChunkReceived，分片数据会被丢弃（需服务端返回 Transfer-Encoding: chunked）')
			}

			// 回写归一后的 header：response.config.headers / error.config.headers 与真实发出的请求头完全一致
			const normalizedHeaders = normalizeHeaderValues(headers)
			config.headers = normalizedHeaders

			let finalUrl = ''
			try {
				finalUrl = buildURL(config)
			} catch (e) {
				settled = true
				const detail = e != null ? String(e) : ''
				const message = detail != '' ? 'Request init failed: ' + detail : 'Request init failed'
				reject(new RequestError(message, config, null, 'REQUEST_INIT_FAILED', e))
				return
			}

			// 仅在可选字段非空时写入：微信小程序 wx.request 对 null 值会直接报 parameter type error
			const options : RequestOptions<any> = {
				url : finalUrl,
				method : finalMethod,
				// header 值必须是字符串，数字 / 布尔统一转掉，否则 App 端转换会失败
				header : normalizedHeaders as UTSJSONObject,
				timeout : config.timeout != null ? config.timeout : 60000,
				dataType : config.dataType != null ? config.dataType : 'json',
				success : onSuccess,
				fail : onFail,
				complete : onComplete
			}
			if (data != null) options.data = data
			if (config.responseType != null) options.responseType = config.responseType
			if (config.sslVerify != null) options.sslVerify = config.sslVerify
			if (config.withCredentials != null) options.withCredentials = config.withCredentials
			if (config.firstIpv4 != null) options.firstIpv4 = config.firstIpv4
			if (enableChunked) options.enableChunked = true
			if (config.enableQuic != null) options.enableQuic = config.enableQuic

			try {
				task = uni.request<any>(options)
				holder.task = task
				// 分片响应：按需注册 chunk 回调，未配置就不碰，避免无谓的原生调用
				const onChunk = config.onChunkReceived
				if (onChunk != null && task != null) {
					try {
						task.onChunkReceived(function(res : any) : void {
							onChunk(res)
						})
					} catch (e) {
						console.error('[request] onChunkReceived 注册失败（需基础库支持且服务端返回 ArrayBuffer）', e)
					}
				}
				// 响应头回调：可用于读取重定向状态码 / Set-Cookie
				const onHeaders = config.onHeadersReceived
				if (onHeaders != null && task != null) {
					try {
						task.onHeadersReceived(function(res : any) : void {
							onHeaders(res)
						})
					} catch (e) {
						console.error('[request] onHeadersReceived 注册失败（需基础库支持）', e)
					}
				}
			} catch (e) {
				if (!settled) {
					settled = true
					const detail = e != null ? String(e) : ''
					const message = detail != '' ? 'Request init failed: ' + detail : 'Request init failed'
					reject(new RequestError(message, config, null, 'REQUEST_INIT_FAILED', e))
				}
			}
		})
	}

	/** 统一请求入口 */
	function request<T = any>(config : RequestConfig) : RequestPromise<T> {
		const finalConfig = mergeConfig(defaults, config != null ? config : {})
		const holder = createTaskHolder()
		// holder 由闭包直接传给 dispatchRequest，不再挂到 config 上：
		// 否则 response.config / error.config 会出现 config → holder → config 的循环引用，无法 JSON.stringify
		holder.config = finalConfig

		// 结算后解绑中断令牌：令牌通常比单次请求活得久，不解绑会让已完成请求的 config 一直被它持有
		// 已中断的令牌在这里只置标记，交给链头守卫统一拒绝（同步短路会绕过响应拦截器，与 abort() 不一致）
		const releaseToken : (() => void) | null = bindAbortToken(holder, finalConfig.abortToken)

		// 请求拦截器后加先执行（与 axios 一致），响应拦截器按注册顺序执行。
		// 将前置阶段（请求拦截器 + dispatchRequest）与响应拦截器拆成两段，
		// 并在前置阶段套一层 abort 竞速：
		//   1) 发起前已中断：完全跳过所有请求拦截器（含其 rejected 分支），直接进入响应拦截器 rejected；
		//   2) 异步请求拦截器挂起期间调用 abort()：立即拒绝并直接进入响应拦截器 rejected，不再等拦截器完成。
		const reqHandlers : Array<Interceptor<RequestConfig>> = []
		requestInterceptors.forEach(function(handler) {
			reqHandlers.push(handler)
		})
		const resHandlers : Array<Interceptor<HttpResponse>> = []
		responseInterceptors.forEach(function(handler) {
			resHandlers.push(handler)
		})

		let promise : Promise<any> = new Promise<any>(function(resolve, reject) {
			let preSettled = false
			function settleResolve(value : any) : void {
				if (preSettled) return
				preSettled = true
				resolve(value)
			}
			function settleReject(error : any) : void {
				if (preSettled) return
				preSettled = true
				reject(error)
			}

			// 挂载前置阶段的中断出口：异步请求拦截器等待期间调用 abort() 也能立即结算
			holder.reject = settleReject
			holder.isSettled = function() : boolean {
				return preSettled
			}
			holder.markSettled = function() : void {
				preSettled = true
			}

			if (holder.abortRequested) {
				settleReject(toAbortError(holder.abortReason, holder.config))
				return
			}

			let reqChain : Promise<any> = Promise.resolve(finalConfig)
			for (let i = reqHandlers.length - 1; i >= 0; i--) {
				const handler = reqHandlers[i]
				reqChain = reqChain.then(
					function(cfg : any) : any {
						if (holder.abortRequested) {
							return Promise.reject(toAbortError(holder.abortReason, holder.config))
						}
						if (cfg != null && typeof cfg == 'object') {
							holder.config = cfg
						}
						return handler.fulfilled != null ? handler.fulfilled(cfg) : cfg
					},
					handler.rejected != null
						? function(err : any) : any {
							if (holder.abortRequested) {
								return Promise.reject(toAbortError(holder.abortReason, holder.config))
							}
							return handler.rejected!(err)
						}
						: null
				)
			}

			reqChain
				.then(function(cfg : any) : any {
					if (holder.abortRequested) {
						return Promise.reject(toAbortError(holder.abortReason, holder.config))
					}
					return dispatchRequest(cfg, holder)
				})
				.then(settleResolve, settleReject)
		})

		for (let i = 0; i < resHandlers.length; i++) {
			const item = resHandlers[i]
			promise = promise.then(item.fulfilled as any, item.rejected)
		}

		// 链尾统一清理：无论成功、失败、拦截器抛错还是前置中断，都释放令牌监听与 holder 引用
		const release : (() => void) | null = releaseToken
		promise = promise.then(
			function(value : any) : any {
				if (release != null) release()
				releaseHolder(holder)
				return value
			},
			function(error : any) : any {
				if (release != null) release()
				releaseHolder(holder)
				return Promise.reject(error)
			}
		)

		return attachControls(promise as Promise<HttpResponse<T>>, holder)
	}

	/** 快捷方法统一入口：同时兼容 (url, data, config) 与 (config, data?, config?) 两种写法 */
	function methodRequest<T = any>(method : string, urlOrConfig : string | RequestConfig, data? : any, config? : RequestConfig) : RequestPromise<T> {
		if (typeof urlOrConfig == 'string') {
			const explicit : RequestConfig = { url : urlOrConfig, method : method }
			if (data !== undefined) {
				explicit.data = data
			}
			// 快捷方法显式参数优先，防止 config.method / config.url / config.data 反向覆盖
			return request<T>(mergeConfig(config != null ? config : {}, explicit))
		}
		// 对象入参：第二个参数一律当作请求体，配置只从第三个参数取。
		// 不靠「键名像配置」去猜，否则 body 里出现 data / params / url 这类键会被当成配置，请求被静默改写。
		const baseConfig : RequestConfig = urlOrConfig != null ? urlOrConfig : {}
		let merged = config != null ? mergeConfig(baseConfig, config) : mergeConfig(baseConfig, {})
		merged.method = method
		if (data !== undefined) {
			merged.data = data
		}
		return request<T>(merged)
	}

	function get<T = any>(urlOrConfig : string | RequestConfig, config? : RequestConfig) : RequestPromise<T> {
		return methodRequest<T>('GET', urlOrConfig, undefined, config)
	}

	function deleteRequest<T = any>(urlOrConfig : string | RequestConfig, config? : RequestConfig) : RequestPromise<T> {
		return methodRequest<T>('DELETE', urlOrConfig, undefined, config)
	}

	function head<T = any>(urlOrConfig : string | RequestConfig, config? : RequestConfig) : RequestPromise<T> {
		return methodRequest<T>('HEAD', urlOrConfig, undefined, config)
	}

	function options<T = any>(urlOrConfig : string | RequestConfig, config? : RequestConfig) : RequestPromise<T> {
		return methodRequest<T>('OPTIONS', urlOrConfig, undefined, config)
	}

	function post<T = any>(urlOrConfig : string | RequestConfig, data? : any, config? : RequestConfig) : RequestPromise<T> {
		return methodRequest<T>('POST', urlOrConfig, data, config)
	}

	function put<T = any>(urlOrConfig : string | RequestConfig, data? : any, config? : RequestConfig) : RequestPromise<T> {
		return methodRequest<T>('PUT', urlOrConfig, data, config)
	}

	function patch<T = any>(urlOrConfig : string | RequestConfig, data? : any, config? : RequestConfig) : RequestPromise<T> {
		return methodRequest<T>('PATCH', urlOrConfig, data, config)
	}

	/** 下载：同时兼容 (url, config?) 与 (config) 两种写法，配置先与实例 defaults 合并 */
	function download(urlOrConfig : string | DownloadConfig, config? : DownloadConfig) : DownloadPromise {
		if (typeof urlOrConfig == 'string') {
			const finalConfig = mergeConfig(config != null ? config : {}, { url : urlOrConfig }) as DownloadConfig
			return downloadTransfer(finalConfig, defaults)
		}
		const base : DownloadConfig = urlOrConfig != null ? urlOrConfig : {} as DownloadConfig
		const finalConfig = config != null ? mergeConfig(base, config) as DownloadConfig : base
		return downloadTransfer(finalConfig, defaults)
	}

	/** 上传：同时兼容 (url, config?) 与 (config) 两种写法，配置先与实例 defaults 合并 */
	function upload(urlOrConfig : string | UploadConfig, config? : UploadConfig) : UploadPromise {
		if (typeof urlOrConfig == 'string') {
			const finalConfig = mergeConfig(config != null ? config : {}, { url : urlOrConfig }) as UploadConfig
			return uploadTransfer(finalConfig, defaults)
		}
		const base : UploadConfig = urlOrConfig != null ? urlOrConfig : {} as UploadConfig
		const finalConfig = config != null ? mergeConfig(base, config) as UploadConfig : base
		return uploadTransfer(finalConfig, defaults)
	}

	function all<T>(promises : Array<Promise<T>>) : Promise<T[]> {
		return Promise.all(promises)
	}

	function spread<T, R>(callback : (...args : any[]) => R) : (array : any[]) => R {
		return function(array : any[]) : R {
			return callback.apply(null, array)
		}
	}

	// 实例本身可调用：http({ method, url, data, params })
	const instance : any = function(config : RequestConfig) : RequestPromise {
		return request(config)
	}
	instance.defaults = defaults
	instance.interceptors = {
		request : requestInterceptors,
		response : responseInterceptors
	}
	instance.request = request
	instance.get = get
	instance.delete = deleteRequest
	instance.head = head
	instance.options = options
	instance.post = post
	instance.put = put
	instance.patch = patch
	instance.download = download
	instance.upload = upload
	instance.create = function(newConfig : RequestConfig = {}) : HttpClient {
		return createRequest(mergeConfig(defaults, newConfig))
	}
	instance.all = all
	instance.spread = spread

	return instance as HttpClient
}

/** 默认实例 */
export const request : HttpClient = /*#__PURE__*/ createRequest()

/** 用默认实例下载文件：download(url, config?) 或 download(config) */
export function download(urlOrConfig : string | DownloadConfig, config? : DownloadConfig) : DownloadPromise {
	return (request as any).download(urlOrConfig, config)
}

/** 用默认实例上传文件：upload(url, config?) 或 upload(config) */
export function upload(urlOrConfig : string | UploadConfig, config? : UploadConfig) : UploadPromise {
	return (request as any).upload(urlOrConfig, config)
}

/** axios 风格的 create 别名 */
export const create = createRequest

export default request
