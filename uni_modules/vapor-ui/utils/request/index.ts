/**
 * 请求模块统一出口
 *
 *   import { vaporRequest, createVpRequest } from '@/uni_modules/vapor-ui/utils/request'
 *   // 也可从 utils 统一入口导入
 *   import { vaporRequest } from '@/uni_modules/vapor-ui/utils'
 */

export { createVpRequest, create, vaporRequest } from './request'
export { default } from './request'
export { VpRequestError } from './error'
export { createAbortSource, isAbortError, toAbortError } from './abort'
export { createInterceptorManager } from './interceptors'
export {
	defaultValidateStatus,
	isAbsoluteURL,
	isBinaryData,
	isVpRequestError
} from './validate'
export {
	getStatusText,
	getRequestErrorText,
	joinURL,
	getHeader,
	setHeader,
	mergeHeaders,
	mergeConfig,
	serializeParams,
	serializeFormData,
	isContentType,
	buildURL,
	defaultTransformRequest,
	normalizeHeaderValues
} from './utils'
export type {
	VpMethod,
	VpRequestHeaders,
	VpRequestParams,
	VpParamsSerializer,
	VpValidateStatus,
	VpTransformRequest,
	VpTransformResponse,
	VpRequestConfig,
	VpTaskHolder,
	VpResponse,
	VpRequestPromise,
	VpInterceptor,
	VpInterceptorChainItem,
	VpInterceptorManager,
	VpAxiosInstance,
	VpAbortToken,
	VpAbortSource
} from './types'
