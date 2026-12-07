/**
 * 请求模块类型定义
 *
 * 只声明类型，不依赖平台 API；可被 request / validate / interceptors 等文件复用。
 */

/** 请求方法：任意大小写均可（get / Get / GET / post ...），内部统一转大写后传给 uni.request */
export type VpMethod = string

/** 请求头 */
export type VpRequestHeaders = Record<string, any>

/** URL 查询参数 */
export type VpRequestParams = Record<string, any>

/**
 * 平台专属字段说明
 *
 * uni-app x 的 `RequestOptions` 是强类型（utssdk/interface.uts），目前**没有任何**额外的平台透传键：
 * enableHttp2 / enableHttpDNS / httpDNSServiceId / redirect / enableCache / enableProfile
 * 等字段只在微信基础库或 App-vue 里存在，塞进 uni-app x 的 RequestOptions 会被忽略，
 * 切到 VDOM 强类型模式还会直接编译失败。因此这里不提供 native 透传口子，
 * 需要新平台字段时应在 request.ts 的 options 里显式增补，并同步官方 interface.uts。

/** 查询参数序列化器，返回的字符串不再带 ? */
export type VpParamsSerializer = (params : VpRequestParams) => string

/** 状态码校验函数，返回 false 时按错误处理 */
export type VpValidateStatus = (status : number) => boolean

/** 转换器：处理请求数据 */
export type VpTransformRequest = (data : any, headers : VpRequestHeaders) => any

/** 转换器：处理响应数据 */
export type VpTransformResponse = (data : any, response : VpResponse) => any

/** 中断令牌：由 createAbortSource() 创建 */
export type VpAbortToken = {
	/** 中断时 resolve 出中断原因的 Promise */
	promise : Promise<any>
	/** 当前中断原因，未中断时为 null */
	reason : any
	/**
	 * 注册中断监听，返回解绑函数（可选，手写的令牌可以不实现）
	 *
	 * 内部优先用它代替 `promise.then()`，请求结算后即可解绑；未实现时回退到 promise。
	 */
	subscribe? : (listener : (reason : any) => void) => () => void
}

/** 中断令牌来源 */
export type VpAbortSource = {
	token : VpAbortToken
	/** 中断请求，可传自定义原因；与 RequestTask.abort() 同名 */
	abort(reason? : string) : void
}

/** 请求配置 */
export type VpRequestConfig = {
	/** 请求地址，可为相对路径（配合 baseURL）或完整 URL */
	url? : string
	/** 基础地址，与相对 url 拼接 */
	baseURL? : string
	/** 请求方法，任意大小写，默认 GET */
	method? : VpMethod
	/** 请求体数据；GET 请改用 params（App 端 data 会被官方拼到 query，格式与 params 不同） */
	data? : any
	/** URL 查询参数，默认按 key=value&key=value 序列化，数组使用 key[]=value */
	params? : VpRequestParams | null
	/** 自定义查询参数序列化，返回的字符串不再带 ? */
	paramsSerializer? : VpParamsSerializer | null
	/** 请求头，合并时按大小写不敏感处理 */
	headers? : VpRequestHeaders | null
	/**
	 * `headers` 的兼容别名，等价写法
	 *
	 * 官方 uni.request 的字段名是 `header`（单数），从官方示例里直接粘贴配置时很容易照抄。
	 * 两者同时存在时以 `headers` 为准，合并后只保留 `headers`，`config.header` 不会出现在响应里。
	 */
	header? : VpRequestHeaders | null
	/** 超时毫秒数，默认 60000 */
	timeout? : number
	/** uni.request 的 dataType，默认 json；DELETE / 204 等空响应体接口建议设为 text，否则 App 端 JSON 解析会失败 */
	dataType? : string
	/** uni.request 的 responseType，如 arraybuffer / text */
	responseType? : string
	/** 校验 HTTPS 证书，默认 true */
	sslVerify? : boolean
	/** 跨域请求是否携带凭证 */
	withCredentials? : boolean
	/** iOS 是否优先使用 IPv4 */
	firstIpv4? : boolean
	/** 是否开启分片响应；需配合 onChunkReceived 使用 */
	enableChunked? : boolean
	/** 分片响应回调，每收到一段 chunk 调用一次（需同时 enableChunked 且服务端返回 ArrayBuffer） */
	onChunkReceived? : ((res : any) => void) | null
	/** 响应头回调，拿到响应头/状态码时触发一次（对应 RequestTask.onHeadersReceived） */
	onHeadersReceived? : ((res : any) => void) | null
	/** 是否开启 QUIC / HTTP3 */
	enableQuic? : boolean
	/** 请求数据转换，数组按顺序执行；传 null 或空数组可关闭默认转换 */
	transformRequest? : VpTransformRequest[] | null
	/** 响应数据转换，数组按顺序执行；传 null 可关闭 */
	transformResponse? : VpTransformResponse[] | null
	/** 状态码校验，返回 false 时按错误处理；默认仅 2xx 通过，传 null 表示不校验（全部视为成功） */
	validateStatus? : VpValidateStatus | null
	/** 中断令牌，配合 createAbortSource() 使用 */
	abortToken? : VpAbortToken | null
}

/** 内部任务状态：保存 RequestTask 与中断状态，使 abort() 在 Task 创建前调用也生效 */
export type VpTaskHolder = {
	task : any
	/** 本次请求的最终配置（不含内部字段，可直接序列化） */
	config : VpRequestConfig | null
	abortRequested : boolean
	abortReason : any
	reject : ((error : any) => void) | null
	isSettled : (() => boolean) | null
	markSettled : (() => void) | null
}

/** 统一响应结构 */
export type VpResponse<T = any> = {
	/** 响应数据，已应用 transformResponse */
	data : T
	/** HTTP 状态码 */
	status : number
	/** 状态码文本 */
	statusText : string
	/** 响应头 */
	headers : VpRequestHeaders
	/** 服务端 cookies，uni.request 原样返回 */
	cookies : string[] | null
	/**
	 * 底层异常信息，无则为 null
	 *
	 * 官方 uni-app x 的 RequestSuccess（utssdk/interface.uts）只有 data / statusCode / header / cookies，
	 * 这两个是微信小程序基础库的字段，在 App / Web 上恒为 null，保留只为跨端形状统一。
	 */
	exception? : any
	/** 性能调试信息，无则为 null（同上，仅微信小程序有值） */
	profile? : any
	/** 本次请求最终使用的配置（已剔除内部字段，可直接 JSON.stringify） */
	config : VpRequestConfig
}

/** 带中断能力的 Promise */
export type VpRequestPromise<T = any> = Promise<VpResponse<T>> & {
	/** 中断请求，与 RequestTask.abort() 同名；可传自定义原因，发起前调用同样有效 */
	abort(reason? : string) : void
	/** 获取当前 RequestTask；请求发起前或完成后返回 null */
	getTask() : any
}

/** 单个拦截器 */
export type VpInterceptor<T> = {
	id : number
	fulfilled : (value : T) => any
	rejected : ((error : any) => any) | null
}

/** 拦截器链节点（请求/响应拦截器与真正发起请求按此顺序串成 Promise 链） */
export type VpInterceptorChainItem = {
	fulfilled : (value : any) => any
	rejected : ((error : any) => any) | null
}

/** 拦截器管理器 */
export type VpInterceptorManager<T> = {
	/** 注册拦截器，返回 id，可用于 eject */
	use(fulfilled : (value : T) => any, rejected? : ((error : any) => any) | null) : number
	/** 按 id 移除拦截器 */
	eject(id : number) : void
	/** 清空全部拦截器 */
	clear() : void
	/** 遍历当前拦截器（按注册顺序） */
	forEach(callback : (handler : VpInterceptor<T>) => void) : void
}

/** axios 风格实例 */
export type VpAxiosInstance = {
	/** 直接传配置对象发起请求：http({ method, url, data, params }) */
	<T = any>(config : VpRequestConfig) : VpRequestPromise<T>
	/** 实例默认配置，可直接修改 */
	defaults : VpRequestConfig
	/** 请求与响应拦截器 */
	interceptors : {
		request : VpInterceptorManager<VpRequestConfig>
		response : VpInterceptorManager<VpResponse>
	}
	request<T = any>(config : VpRequestConfig) : VpRequestPromise<T>
	get<T = any>(url : string, config? : VpRequestConfig) : VpRequestPromise<T>
	get<T = any>(config : VpRequestConfig) : VpRequestPromise<T>
	delete<T = any>(url : string, config? : VpRequestConfig) : VpRequestPromise<T>
	delete<T = any>(config : VpRequestConfig) : VpRequestPromise<T>
	head<T = any>(url : string, config? : VpRequestConfig) : VpRequestPromise<T>
	head<T = any>(config : VpRequestConfig) : VpRequestPromise<T>
	options<T = any>(url : string, config? : VpRequestConfig) : VpRequestPromise<T>
	options<T = any>(config : VpRequestConfig) : VpRequestPromise<T>
	post<T = any>(url : string, data? : any, config? : VpRequestConfig) : VpRequestPromise<T>
	post<T = any>(config : VpRequestConfig) : VpRequestPromise<T>
	put<T = any>(url : string, data? : any, config? : VpRequestConfig) : VpRequestPromise<T>
	put<T = any>(config : VpRequestConfig) : VpRequestPromise<T>
	patch<T = any>(url : string, data? : any, config? : VpRequestConfig) : VpRequestPromise<T>
	patch<T = any>(config : VpRequestConfig) : VpRequestPromise<T>
	/** 基于当前实例 defaults 创建一个新实例（拦截器不继承） */
	create(config? : VpRequestConfig) : VpAxiosInstance
	/** 与 Promise.all 相同 */
	all<T>(promises : Array<Promise<T>>) : Promise<T[]>
	/** 把 Promise.all 的结果展开传给回调 */
	spread<T, R>(callback : (...args : any[]) => R) : (array : any[]) => R
}
