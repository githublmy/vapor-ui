/**
 * 请求模块内部工具
 *
 * 包含配置合并、URL/查询参数处理、header 合并与默认数据转换。
 * 不直接调用 uni.request，便于复用与单独测试。
 */

import type { ParamsSerializer, RequestConfig, HttpHeaders, HttpParams, ValidateStatus } from './types'
import { isAbsoluteURL, isBinaryData } from './validate'
import { t } from '../../locale/core'

/**
 * 状态码文本
 *
 * 官方 RequestSuccess 只有 data / statusCode / header / cookies，不返回状态码文本，
 * 所以这张表得自己维护。条目对齐 app-android/network/StatusCode.uts（100~511），
 * 仅订正官方两处笔误：506 = Variant Also Negotiates、507 = Insufficient Storage（官方把 507 也写成了 Variant Also Negotiates），
 * 并补上官方漏收、服务端却常用的 422 / 423 / 424 / 425 / 451。
 */
const STATUS_TEXT : Record<number, string> = {
	100 : 'Continue',
	101 : 'Switching Protocol',
	200 : 'OK',
	201 : 'Created',
	202 : 'Accepted',
	203 : 'Non-Authoritative Information',
	204 : 'No Content',
	205 : 'Reset Content',
	206 : 'Partial Content',
	300 : 'Multiple Choice',
	301 : 'Moved Permanently',
	302 : 'Found',
	303 : 'See Other',
	304 : 'Not Modified',
	305 : 'Use Proxy',
	306 : 'unused',
	307 : 'Temporary Redirect',
	308 : 'Permanent Redirect',
	400 : 'Bad Request',
	401 : 'Unauthorized',
	402 : 'Payment Required',
	403 : 'Forbidden',
	404 : 'Not Found',
	405 : 'Method Not Allowed',
	406 : 'Not Acceptable',
	407 : 'Proxy Authentication Required',
	408 : 'Request Timeout',
	409 : 'Conflict',
	410 : 'Gone',
	411 : 'Length Required',
	412 : 'Precondition Failed',
	413 : 'Payload Too Large',
	414 : 'URI Too Long',
	415 : 'Unsupported Media Type',
	416 : 'Requested Range Not Satisfiable',
	417 : 'Expectation Failed',
	418 : "I'm a teapot",
	421 : 'Misdirected Request',
	422 : 'Unprocessable Entity',
	423 : 'Locked',
	424 : 'Failed Dependency',
	425 : 'Too Early',
	426 : 'Upgrade Required',
	428 : 'Precondition Required',
	429 : 'Too Many Requests',
	431 : 'Request Header Fields Too Large',
	451 : 'Unavailable For Legal Reasons',
	500 : 'Internal Server Error',
	501 : 'Not Implemented',
	502 : 'Bad Gateway',
	503 : 'Service Unavailable',
	504 : 'Gateway Timeout',
	505 : 'HTTP Version Not Supported',
	506 : 'Variant Also Negotiates',
	507 : 'Insufficient Storage',
	511 : 'Network Authentication Required'
}

/** 获取状态码文本，未知状态码返回空串 */
export function getStatusText(status : number) : string {
	const text = STATUS_TEXT[status]
	return text != null ? text : ''
}

/** uni.request 失败错误码 → 语言包键（对齐官方 uni-network/utssdk/unierror.uts） */
const REQUEST_ERROR_KEY : Record<string, string> = {
	'5' : 'request.timeout',
	'1000' : 'request.serverError',
	'100001' : 'request.parseJsonFailed',
	'100002' : 'request.parseErrorJsonFailed',
	'100003' : 'request.jsonTypeError',
	'600003' : 'request.networkBroken',
	'600008' : 'request.invalidData',
	'600009' : 'request.invalidUrl',
	'600010' : 'request.cronetFailed',
	'602001' : 'request.systemError'
}

/** 把 errCode 转成当前语言的可读文案，未收录的错误码返回空串 */
export function getRequestErrorText(code : string) : string {
	const key = REQUEST_ERROR_KEY[code]
	return key != null ? t(key) : ''
}

/** 拼接 baseURL 与相对 url */
export function joinURL(base : string, url : string) : string {
	let left = base
	let right = url
	while (left.length > 0 && left.charAt(left.length - 1) == '/') {
		left = left.slice(0, left.length - 1)
	}
	while (right.length > 0 && right.charAt(0) == '/') {
		right = right.slice(1)
	}
	return left + '/' + right
}

/** 读取请求头（大小写不敏感） */
export function getHeader(headers : HttpHeaders | null, name : string) : any {
	if (headers == null) return null
	const lower = name.toLowerCase()
	for (const key in headers) {
		if (key.toLowerCase() == lower) return headers[key]
	}
	return null
}

/** 写入请求头：同名（忽略大小写）覆盖，否则新增 */
export function setHeader(headers : HttpHeaders, name : string, value : any) : void {
	const lower = name.toLowerCase()
	for (const key in headers) {
		if (key.toLowerCase() == lower) {
			headers[key] = value
			return
		}
	}
	headers[name] = value
}

/** 合并多个 header 对象，后者覆盖前者；返回新对象（null / undefined 源直接跳过） */
export function mergeHeaders(...sources : Array<HttpHeaders | null | undefined>) : HttpHeaders {
	const result : HttpHeaders = {}
	for (let i = 0; i < sources.length; i++) {
		const source = sources[i]
		if (source == null) continue
		for (const key in source) {
			setHeader(result, key, source[key])
		}
	}
	return result
}

/** 已声明的配置字段，未列出的键按「自定义字段」原样透传（loading / retry / meta 等） */
const CONFIG_KEYS : Record<string, boolean> = {
	url : true,
	baseURL : true,
	method : true,
	data : true,
	params : true,
	paramsSerializer : true,
	headers : true,
	// 官方 uni.request 的字段名，本封装里只是 headers 的别名：合并后不再单独保留
	header : true,
	timeout : true,
	dataType : true,
	responseType : true,
	sslVerify : true,
	withCredentials : true,
	firstIpv4 : true,
	enableChunked : true,
	onChunkReceived : true,
	onHeadersReceived : true,
	enableQuic : true,
	transformRequest : true,
	transformResponse : true,
	validateStatus : true,
	abortToken : true
}

function isConfigKey(key : string) : boolean {
	return CONFIG_KEYS[key] == true
}

/** 从 override 取值，空值回退到 base */
export function pick<T>(base : RequestConfig, override : RequestConfig, key : string) : T {
	const value = (override as any)[key]
	return (value != null ? value : (base as any)[key]) as T
}

/** 只有 undefined 才回退 base：null 是显式语义（关闭默认转换 / 关闭状态校验） */
export function pickExplicit<T>(base : RequestConfig, override : RequestConfig, key : string) : T {
	const value = (override as any)[key]
	if (value !== undefined) return value as T
	return (base as any)[key] as T
}

/** 是否已经提示过 header 别名：迁移期的提示刷屏没有意义，一次就够 */
let headerAliasWarned = false

/**
 * 取出 `header` 别名的值
 *
 * 官方 uni.request 的字段名是 `header`（单数），本封装统一用 `headers`。直接丢弃会让
 * 「按官方示例粘贴」的配置静默失效（请求头一个都不发），所以这里按别名合并，并提示一次。
 */
function pickHeaderAlias(config : RequestConfig) : HttpHeaders | null {
	const alias = config.header
	if (alias == null) return null
	if (!headerAliasWarned) {
		headerAliasWarned = true
		console.warn('[request] 检测到 header 字段：本封装统一用 headers（复数），已按别名合并，请改用 headers')
	}
	return alias as HttpHeaders
}

/**
 * 复制数组：避免多个实例共用同一个 transform 数组，push 时互相污染
 *
 * undefined 必须原样返回：它是「本次没传」，下一层合并还要能回退到默认值；
 * 只有 null 才是「显式关闭」。
 */
function cloneList<T>(list : T[] | null | undefined) : T[] | null | undefined {
	if (list === undefined) return undefined
	if (list == null) return null
	const copy : T[] = []
	for (let i = 0; i < list.length; i++) {
		copy.push(list[i])
	}
	return copy
}

/** 复制自定义字段，供请求/响应拦截器消费 */
function copyExtraFields(source : RequestConfig, target : RequestConfig) : void {
	for (const key in source) {
		if (!Object.prototype.hasOwnProperty.call(source, key) || isConfigKey(key)) continue
		const val = (source as any)[key]
		if (val === undefined) continue
		;(target as any)[key] = val
	}
}

/** 浅拷贝普通对象：避免拦截器修改 config.params 时污染实例 defaults.params */
function clonePlainParams(params : HttpParams | null | undefined) : HttpParams | null | undefined {
	if (params == null || typeof params != 'object' || Array.isArray(params)) return params
	const copy : HttpParams = {}
	for (const key in params) {
		copy[key] = params[key]
	}
	return copy
}

/**
 * 合并配置：override 覆盖 base，未声明的自定义字段原样透传
 *
 * 空值语义按字段用途分两套，混用会出「设了没生效」或「想清空清不掉」两类问题：
 *   - 值语义字段（data / params / paramsSerializer / transform* / validateStatus / abortToken）：
 *     只有 undefined 回退，null 是显式语义 —— `params: null` 就是不传查询参数、`validateStatus: null` 就是不校验状态码；
 *   - 描述性字段（url / baseURL / method / timeout / dataType / responseType / sslVerify ... 以及回调）：
 *     null 与 undefined 都回退到 base，避免 `{ timeout: null }` 这种写法把实例默认值抹掉。
 *
 * 历史坑：早先全部用 pick()，导致单次请求无法用 `data: null` / `params: null` 覆盖实例 defaults。
 */
export function mergeConfig(base : RequestConfig, override : RequestConfig) : RequestConfig {
	const result : RequestConfig = {
		url : pick<string>(base, override, 'url'),
		baseURL : pick<string>(base, override, 'baseURL'),
		method : pick<any>(base, override, 'method'),
		data : pickExplicit<any>(base, override, 'data'),
		params : clonePlainParams(pickExplicit<HttpParams | null>(base, override, 'params')),
		paramsSerializer : pickExplicit<ParamsSerializer | null>(base, override, 'paramsSerializer'),
		// header 是 headers 的别名：同层以 headers 为准，override 层整体覆盖 base 层
		headers : mergeHeaders(pickHeaderAlias(base), base.headers, pickHeaderAlias(override), override.headers),
		timeout : pick<number>(base, override, 'timeout'),
		dataType : pick<string>(base, override, 'dataType'),
		responseType : pick<string>(base, override, 'responseType'),
		sslVerify : pick<boolean>(base, override, 'sslVerify'),
		withCredentials : pick<boolean>(base, override, 'withCredentials'),
		firstIpv4 : pick<boolean>(base, override, 'firstIpv4'),
		enableChunked : pick<boolean>(base, override, 'enableChunked'),
		onChunkReceived : pick<any>(base, override, 'onChunkReceived'),
		onHeadersReceived : pick<any>(base, override, 'onHeadersReceived'),
		enableQuic : pick<boolean>(base, override, 'enableQuic'),
		transformRequest : null,
		transformResponse : null,
		validateStatus : pickExplicit<ValidateStatus | null>(base, override, 'validateStatus'),
		abortToken : pickExplicit<any>(base, override, 'abortToken')
	}
	// transform 数组单独处理：既保留 null 语义，又做一次拷贝
	result.transformRequest = cloneList<any>(pickExplicit<any>(base, override, 'transformRequest'))
	result.transformResponse = cloneList<any>(pickExplicit<any>(base, override, 'transformResponse'))
	copyExtraFields(base, result)
	copyExtraFields(override, result)
	return result
}

/** 序列化单个查询/表单值：Date 转 ISO（非法 Date 跳过）、普通对象 JSON 化、基础类型转字符串 */
function serializeSingleValue(value : any) : string | null {
	if (value == null) return null
	if (value instanceof Date) {
		return isNaN(value.getTime()) ? null : value.toISOString()
	}
	if (typeof value == 'object') {
		return JSON.stringify(value)
	}
	return String(value)
}

/** 默认查询参数序列化：数组用 key[]=，普通对象按 JSON 序列化，避免出现 [object Object] */
export function serializeParams(params : HttpParams | null) : string {
	if (params == null) return ''
	const parts : string[] = []
	for (const key in params) {
		const value = params[key]
		if (value == null) continue
		if (Array.isArray(value)) {
			for (let i = 0; i < value.length; i++) {
				const serialized = serializeSingleValue(value[i])
				if (serialized != null) {
					parts.push(encodeURIComponent(key) + '[]=' + encodeURIComponent(serialized))
				}
			}
		} else {
			const serialized = serializeSingleValue(value)
			if (serialized != null) {
				parts.push(encodeURIComponent(key) + '=' + encodeURIComponent(serialized))
			}
		}
	}
	return parts.join('&')
}

/** 拼接 baseURL 与查询参数 */
export function buildURL(config : RequestConfig) : string {
	let url = config.url != null ? config.url : ''
	const base = config.baseURL
	if (base != null && base != '' && !isAbsoluteURL(url)) {
		url = joinURL(base, url)
	}
	const params = config.params
	if (params == null) return url
	const serializer = config.paramsSerializer
	const query = serializer != null ? serializer(params) : serializeParams(params)
	if (query == null || query == '') return url
	// hash 必须留在最后：query 拼到 # 之后不会发给服务端
	const hashIndex = url.indexOf('#')
	const hash = hashIndex >= 0 ? url.substring(hashIndex) : ''
	const path = hashIndex >= 0 ? url.substring(0, hashIndex) : url
	let joiner = '?'
	if (path.indexOf('?') >= 0) {
		const last = path.charAt(path.length - 1)
		joiner = (last == '?' || last == '&') ? '' : '&'
	}
	return path + joiner + query + hash
}

/** 判断 Content-Type 是否以指定类型开头（忽略大小写与 charset 等参数），值可为 null */
export function isContentType(contentType : any, type : string) : boolean {
	if (contentType == null) return false
	const text = String(contentType).trim().toLowerCase()
	const target = type.trim().toLowerCase()
	return text == target || text.indexOf(target + ';') == 0 || text.indexOf(target + ' ') == 0
}

/**
 * 表单序列化：对象转 k=v&k=v，key / value 都做 encodeURIComponent
 *
 * 数组按「重复 key」展开（a=1&a=2），与表单 / PHP / Java 的默认解析一致；空值直接跳过。
 * 不自己编码的话，官方 Android 侧的 application/x-www-form-urlencoded 分支只是
 * `key=value` 硬拼（值里有 & = 空格就会解析错位），所以这里必须编码后再交给原生。
 */
export function serializeFormData(data : any) : string {
	if (data == null) return ''
	if (typeof data != 'object') return String(data)
	const source = data as HttpParams
	const parts : string[] = []
	for (const key in source) {
		const value = source[key]
		if (value == null) continue
		if (Array.isArray(value)) {
			for (let i = 0; i < value.length; i++) {
				const serialized = serializeSingleValue(value[i])
				if (serialized != null) {
					parts.push(encodeURIComponent(key) + '=' + encodeURIComponent(serialized))
				}
			}
		} else {
			const serialized = serializeSingleValue(value)
			if (serialized != null) {
				parts.push(encodeURIComponent(key) + '=' + encodeURIComponent(serialized))
			}
		}
	}
	return parts.join('&')
}

/**
 * 默认请求数据转换
 *
 *   - 已是字符串 / 二进制：原样透传；
 *   - Content-Type 为 application/x-www-form-urlencoded：对象转 k=v&k=v（补上原生缺的编码）；
 *   - 其余情况：JSON.stringify，未声明 Content-Type 时补 application/json。
 *
 * app-android 的 data 只接受 UTSJSONObject / string / ArrayBuffer，普通对象必须转成字符串，
 * 否则原生侧会直接以 600008（data 参数类型不合法）失败。
 */
export function defaultTransformRequest(data : any, headers : HttpHeaders) : any {
	if (data == null) return data
	if (typeof data == 'string') return data
	if (isBinaryData(data)) return data
	const contentType = getHeader(headers, 'Content-Type')
	// 表单不走 JSON：官方 Android 本来就有表单分支，但拿到字符串后会原样发送，必须在这里先编码
	if (isContentType(contentType, 'application/x-www-form-urlencoded')) {
		return serializeFormData(data)
	}
	if (contentType == null) {
		setHeader(headers, 'Content-Type', 'application/json;charset=utf-8')
	}
	return JSON.stringify(data)
}

/** header 值归一为字符串：uni.request 的 header 是 UTSJSONObject，值必须是字符串 */
export function normalizeHeaderValues(headers : HttpHeaders) : HttpHeaders {
	const result : HttpHeaders = {}
	for (const key in headers) {
		const value = headers[key]
		if (value != null) result[key] = String(value)
	}
	return result
}
