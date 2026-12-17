/**
 * 请求模块校验工具
 *
 * 不依赖平台 API，可单独导入使用：
 *   import { defaultValidateStatus, isAbsoluteURL } from '@/uni_modules/vapor-ui/utils/request'
 */

/** 默认状态码校验：仅 2xx 视为成功 */
export function defaultValidateStatus(status : number) : boolean {
	return status >= 200 && status < 300
}

/** 判断 URL 是否为绝对地址：带合法协议头（http/https/ws/data/自定义 scheme）或协议相对地址 */
export function isAbsoluteURL(url : string) : boolean {
	if (url == null) return false
	if (url.indexOf('//') == 0) return true
	const colon = url.indexOf(':')
	if (colon <= 0) return false
	// 冒号必须出现在第一个路径 / 查询 / hash 分隔符之前，否则是相对路径里的字符
	const slash = url.indexOf('/')
	if (slash >= 0 && slash < colon) return false
	const query = url.indexOf('?')
	if (query >= 0 && query < colon) return false
	const hash = url.indexOf('#')
	if (hash >= 0 && hash < colon) return false
	const scheme = url.substring(0, colon)
	const letters = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'
	if (scheme.length == 0 || letters.indexOf(scheme.charAt(0)) < 0) return false
	const allowed = letters + '0123456789+-.'
	for (let i = 1; i < scheme.length; i++) {
		if (allowed.indexOf(scheme.charAt(i)) < 0) return false
	}
	return true
}

/** 判断是否为二进制数据，默认转换不会对其做 JSON.stringify */
export function isBinaryData(data : any) : boolean {
	if (data == null || typeof data != 'object') return false
	if (typeof ArrayBuffer != 'undefined' && (data instanceof ArrayBuffer || ArrayBuffer.isView(data))) {
		return true
	}
	if (typeof SharedArrayBuffer != 'undefined' && data instanceof SharedArrayBuffer) {
		return true
	}
	return false
}

/** 判断是否为请求模块抛出的错误 */
export function isRequestError(error : any) : boolean {
	return error != null && error.name == 'RequestError'
}
