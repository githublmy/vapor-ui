/**
 * 请求错误类型
 *
 * 不使用 Error 子类，避免 UTS 编译到原生平台后动态属性丢失；
 * 通过 isRequestError() 或 error.name 识别。
 */

import type { RequestConfig, HttpResponse } from './types'

/** 请求错误对象 */
export class RequestError {
	name : string
	message : string
	/** uni.request 的 errCode，HTTP 状态错误时为 HTTP_STATUS_xxx */
	code : string
	/** HTTP 状态码，网络错误时为 0 */
	status : number
	/** 本次请求配置 */
	config : RequestConfig
	/** 有响应但状态码不合法时携带响应 */
	response : HttpResponse | null
	/** 原始错误 */
	cause : any

	constructor(message : string, config : RequestConfig, response : HttpResponse | null = null, code : string = '', cause : any = null) {
		this.name = 'RequestError'
		this.message = message
		this.code = code
		this.status = response != null ? response.status : 0
		this.config = config
		this.response = response
		this.cause = cause
	}
}
