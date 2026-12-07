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
 *   - utils.ts       URL / header / 配置合并等内部工具
 *   - request.ts     本文件：发起请求与实例组装
 *   - index.ts       统一出口
 */

import type { VpAxiosInstance, VpInterceptor, VpInterceptorChainItem, VpRequestConfig, VpRequestPromise, VpResponse, VpTaskHolder } from './types'
import { toAbortError } from './abort'
import { VpRequestError } from './error'
import { defaultValidateStatus, isBinaryData } from './validate'
import { createInterceptorManager } from './interceptors'
import { buildURL, defaultTransformRequest, getHeader, getRequestErrorText, getStatusText, mergeConfig, mergeHeaders, normalizeHeaderValues, setHeader } from './utils'

/** 默认配置（每个实例会复制一份） */
const DEFAULT_CONFIG : VpRequestConfig = {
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

/** 执行一次中断：先结算 Promise，再调用 RequestTask.abort()，并以 ERR_ABORTED 拒绝 */
function applyAbort(holder : VpTaskHolder, reason : any) : void {
	holder.abortRequested = true
	holder.abortReason = reason
	const error = toAbortError(reason, holder.config)
	// 先 reject 再动原生 Task：Task 已失效时 abort() 会抛异常，不能让它挡住 Promise 结算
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
function createTaskHolder() : VpTaskHolder {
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
 * 请求结算后释放 holder 上的全部引用
 *
 * holder 被返回 Promise 的 abort() / getTask() 闭包持有，只把 task 置空的话，
 * config、reject 以及 reject 内部捕获的整条响应都会陪跑到 Promise 被回收为止。
 * 清空之后 abort() 自然变成空操作（applyAbort 里每个分支都带 null 判断），不会误伤已完成或已销毁的请求。
 */
function releaseHolder(holder : VpTaskHolder) : void {
	holder.task = null
	holder.config = null
	holder.reject = null
	holder.isSettled = null
	holder.markSettled = null
}

/** 把中断能力挂到 Promise 上（与 RequestTask 同名 abort） */
function attachControls<T>(promise : Promise<VpResponse<T>>, holder : VpTaskHolder) : VpRequestPromise<T> {
	const wrapped : any = promise
	wrapped.abort = function(customReason? : string) : void {
		applyAbort(holder, customReason != null ? customReason : 'Request aborted')
	}
	wrapped.getTask = function() : any {
		return holder.task
	}
	return wrapped as VpRequestPromise<T>
}

/**
 * 创建 axios 风格请求实例
 *
 * @param config 实例默认配置，后续单次请求的配置会覆盖它
 */
export function createVpRequest(config : VpRequestConfig = {}) : VpAxiosInstance {
	const defaults : VpRequestConfig = mergeConfig(DEFAULT_CONFIG, config)
	const requestInterceptors = createInterceptorManager<VpRequestConfig>()
	const responseInterceptors = createInterceptorManager<VpResponse>()

	/** 真正发起请求：调用 uni.request 并把回调转成 Promise */
	function dispatchRequest<T>(config : VpRequestConfig, holder : VpTaskHolder) : Promise<VpResponse<T>> {
		return new Promise<VpResponse<T>>((resolve, reject) => {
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
				reject(new VpRequestError('url is required', config, null, 'INVALID_URL'))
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
						if (next != null) data = next
					}
				} catch (e) {
					settled = true
					reject(new VpRequestError('Request transform failed: ' + String(e), config, null, 'TRANSFORM_REQUEST_FAILED', e))
					return
				}
			}

			// app-android 的 data 只接受 UTSJSONObject / string / ArrayBuffer：
			// 用户关掉默认转换（transformRequest: null / []）仍传普通对象时，这里兜底转成 JSON 字符串
			if (data != null && typeof data != 'string' && !isBinaryData(data)) {
				if (getHeader(headers, 'Content-Type') == null) {
					setHeader(headers, 'Content-Type', 'application/json;charset=utf-8')
				}
				data = JSON.stringify(data)
			}

			const onSuccess = function(res : any) : void {
				if (settled) return
				settled = true
				const status = res.statusCode != null ? res.statusCode : 0
				const response : VpResponse<T> = {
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
							if (next != null) value = next
						}
						response.data = value
					} catch (e) {
						reject(new VpRequestError('Response transform failed: ' + String(e), config, response, 'TRANSFORM_RESPONSE_FAILED', e))
						return
					}
				}

				const validate = config.validateStatus
				if (validate != null && !validate(status)) {
					reject(new VpRequestError('Request failed with status code ' + status, config, response, 'HTTP_STATUS_' + status))
					return
				}
				resolve(response)
			}

			const onFail = function(err : any) : void {
				if (settled) return
				settled = true
				const code = err != null && err.errCode != null ? String(err.errCode) : ''
				const errMsg = err != null && err.errMsg != null ? err.errMsg : ''
				// 官方 RequestFailImpl 一定带英文 errMsg（server system error / invalid URL ...），
				// 所以中文映射必须优先，否则 getRequestErrorText() 永远不会生效
				const text = getRequestErrorText(code)
				let message = 'Request failed'
				if (text != '') {
					message = text
				} else if (errMsg != '') {
					message = errMsg
				} else if (code != '') {
					message = 'Request failed: ' + code
				}
				reject(new VpRequestError(message, config, null, code, err))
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

			// 回写 header：headers 是 mergeHeaders() 造出来的副本，transformRequest 与上面的兜底分支
			// 都会往里补键（典型是 Content-Type）。不回写的话 response.config.headers / error.config.headers
			// 里看不到真正发出去的请求头，排查「Content-Type 到底发的是什么」时会得出错误结论
			config.headers = headers

			// App 端 uni.request 的参数必须是真正的 RequestOptions 强类型对象：
			// 动态拼一个对象再 as any 传进去，平台侧转换失败会直接抛 Request init failed
			const options : RequestOptions<any> = {
				url : buildURL(config),
				method : finalMethod,
				// header 值必须是字符串，数字 / 布尔统一转掉，否则 App 端转换会失败
				header : normalizeHeaderValues(headers) as UTSJSONObject,
				data : data,
				timeout : config.timeout != null ? config.timeout : 60000,
				dataType : config.dataType != null ? config.dataType : 'json',
				responseType : config.responseType != null ? config.responseType : null,
				sslVerify : config.sslVerify != null ? config.sslVerify : null,
				withCredentials : config.withCredentials != null ? config.withCredentials : null,
				firstIpv4 : config.firstIpv4 != null ? config.firstIpv4 : null,
				enableChunked : enableChunked ? true : null,
				enableQuic : config.enableQuic != null ? config.enableQuic : null,
				success : onSuccess,
				fail : onFail,
				complete : onComplete
			}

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
					reject(new VpRequestError(message, config, null, 'REQUEST_INIT_FAILED', e))
				}
			}
		})
	}

	/** 统一请求入口 */
	function request<T = any>(config : VpRequestConfig) : VpRequestPromise<T> {
		const finalConfig = mergeConfig(defaults, config != null ? config : {})
		const holder = createTaskHolder()
		// holder 由闭包直接传给 dispatchRequest，不再挂到 config 上：
		// 否则 response.config / error.config 会出现 config → holder → config 的循环引用，无法 JSON.stringify
		holder.config = finalConfig

		// 结算后解绑中断令牌：令牌通常比单次请求活得久，不解绑会让已完成请求的 config 一直被它持有
		let releaseToken : (() => void) | null = null

		const abortToken = finalConfig.abortToken
		if (abortToken != null) {
			if (abortToken.reason != null) {
				// 令牌已中断：置标记后交给链头守卫统一拒绝（同步短路会绕过响应拦截器，与 abort() 不一致）
				holder.abortRequested = true
				holder.abortReason = abortToken.reason
			} else {
				const subscribe = abortToken.subscribe
				if (subscribe != null) {
					const off = subscribe(function(reason : any) : void {
						applyAbort(holder, reason)
					})
					releaseToken = function() : void {
						off()
					}
				} else {
					// 手写令牌没有 subscribe：回退到 promise，代价是无法解绑
					abortToken.promise.then(function(reason : any) : void {
						applyAbort(holder, reason)
					})
				}
			}
		}

		// 请求拦截器后加先执行（与 axios 一致），响应拦截器按注册顺序执行
		const chain : VpInterceptorChainItem[] = []
		// 链头守卫：链的第一跳就检查中断，提前 abort() 时直接跳过全部请求拦截器。
		// 用 return Promise.reject 而不是 throw：UTS 的 throw 只接受 Error 类型，
		// VpRequestError 不继承 Error（跨端妥协），throw 会编译不过。
		// 返回 rejected promise 与 axios 的 throwIfCancellationRequested 等价，中断错误同样会流过响应拦截器。
		chain.push({
			fulfilled : function(value : any) : any {
				if (holder.abortRequested) {
					return Promise.reject(toAbortError(holder.abortReason, holder.config))
				}
				return value
			},
			rejected : null
		})
		const reqHandlers : Array<VpInterceptor<VpRequestConfig>> = []
		requestInterceptors.forEach(function(handler) {
			reqHandlers.push(handler)
		})
		for (let i = reqHandlers.length - 1; i >= 0; i--) {
			chain.push({ fulfilled : reqHandlers[i].fulfilled as any, rejected : reqHandlers[i].rejected })
		}
		chain.push({
			fulfilled : function(value : any) : any {
				return dispatchRequest(value, holder)
			},
			rejected : null
		})
		const resHandlers : Array<VpInterceptor<VpResponse>> = []
		responseInterceptors.forEach(function(handler) {
			resHandlers.push(handler)
		})
		for (let i = 0; i < resHandlers.length; i++) {
			chain.push({ fulfilled : resHandlers[i].fulfilled as any, rejected : resHandlers[i].rejected })
		}

		let promise : Promise<any> = new Promise<any>(function(resolve) {
			resolve(finalConfig)
		})
		for (let i = 0; i < chain.length; i++) {
			const item = chain[i]
			promise = promise.then(item.fulfilled, item.rejected)
		}

		// 链尾解绑：成功 / 失败 / 中断都会经过这里，两个分支只会执行一个
		const release : (() => void) | null = releaseToken
		if (release != null) {
			promise = promise.then(
				function(value : any) : any {
					release()
					return value
				},
				function(error : any) : any {
					release()
					return Promise.reject(error)
				}
			)
		}

		return attachControls(promise as Promise<VpResponse<T>>, holder)
	}

	/** 快捷方法统一入口：同时兼容 (url, data, config) 与 (config, data?, config?) 两种写法 */
	function methodRequest<T = any>(method : string, urlOrConfig : string | VpRequestConfig, data? : any, config? : VpRequestConfig) : VpRequestPromise<T> {
		if (typeof urlOrConfig == 'string') {
			return request<T>(mergeConfig({ url : urlOrConfig, method : method, data : data }, config != null ? config : {}))
		}
		// 对象入参：第二个参数一律当作请求体，配置只从第三个参数取。
		// 不靠「键名像配置」去猜，否则 body 里出现 data / params / url 这类键会被当成配置，请求被静默改写。
		let merged = mergeConfig(urlOrConfig, { method : method })
		if (config != null) {
			merged = mergeConfig(merged, config)
		}
		if (data != null) {
			merged.data = data
		}
		return request<T>(merged)
	}

	function get<T = any>(urlOrConfig : string | VpRequestConfig, config? : VpRequestConfig) : VpRequestPromise<T> {
		return methodRequest<T>('GET', urlOrConfig, undefined, config)
	}

	function deleteRequest<T = any>(urlOrConfig : string | VpRequestConfig, config? : VpRequestConfig) : VpRequestPromise<T> {
		return methodRequest<T>('DELETE', urlOrConfig, undefined, config)
	}

	function head<T = any>(urlOrConfig : string | VpRequestConfig, config? : VpRequestConfig) : VpRequestPromise<T> {
		return methodRequest<T>('HEAD', urlOrConfig, undefined, config)
	}

	function options<T = any>(urlOrConfig : string | VpRequestConfig, config? : VpRequestConfig) : VpRequestPromise<T> {
		return methodRequest<T>('OPTIONS', urlOrConfig, undefined, config)
	}

	function post<T = any>(urlOrConfig : string | VpRequestConfig, data? : any, config? : VpRequestConfig) : VpRequestPromise<T> {
		return methodRequest<T>('POST', urlOrConfig, data, config)
	}

	function put<T = any>(urlOrConfig : string | VpRequestConfig, data? : any, config? : VpRequestConfig) : VpRequestPromise<T> {
		return methodRequest<T>('PUT', urlOrConfig, data, config)
	}

	function patch<T = any>(urlOrConfig : string | VpRequestConfig, data? : any, config? : VpRequestConfig) : VpRequestPromise<T> {
		return methodRequest<T>('PATCH', urlOrConfig, data, config)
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
	const instance : any = function(config : VpRequestConfig) : VpRequestPromise {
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
	instance.create = function(newConfig : VpRequestConfig = {}) : VpAxiosInstance {
		return createVpRequest(mergeConfig(defaults, newConfig))
	}
	instance.all = all
	instance.spread = spread

	return instance as VpAxiosInstance
}

/** 默认实例 */
export const vaporRequest : VpAxiosInstance = createVpRequest()

/** axios 风格的 create 别名 */
export const create = createVpRequest

export default vaporRequest
