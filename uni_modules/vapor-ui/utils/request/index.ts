/**
 * 请求模块统一出口
 *
 *   import { request, createRequest } from '@/uni_modules/vapor-ui/utils/request'
 *   // 也可从 utils 统一入口导入
 *   import { request } from '@/uni_modules/vapor-ui/utils'
 */

export { createRequest, create, request, download, upload } from './request'
export { default } from './request'
export { RequestError } from './error'
export { createAbortSource, isAbortError, toAbortError } from './abort'
export { createInterceptorManager } from './interceptors'
export {
	defaultValidateStatus,
	isAbsoluteURL,
	isBinaryData,
	isRequestError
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
	HttpMethod,
	HttpHeaders,
	HttpParams,
	ParamsSerializer,
	ValidateStatus,
	TransformRequest,
	TransformResponse,
	RequestConfig,
	TaskHolder,
	HttpResponse,
	ControlledPromise,
	RequestPromise,
	DownloadConfig,
	DownloadProgress,
	DownloadResponse,
	DownloadPromise,
	UploadConfig,
	UploadProgress,
	UploadFileItem,
	UploadResponse,
	UploadPromise,
	Interceptor,
	InterceptorChainItem,
	InterceptorManager,
	HttpClient,
	AbortToken,
	AbortSource
} from './types'
