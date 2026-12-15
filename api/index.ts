/**
 * 业务请求统一出口
 *
 *   import { getHello, login } from '@/api'
 */

export {
	http,
	request,
	requestWithAbort,
	getBaseURL,
	setBaseURL,
	getToken,
	setToken,
	clearToken
} from '@/utils/request'
export type { ApiResult, ApiPromise } from '@/utils/request'

export { getHello, getUsers, postEcho, login, downloadDemo, uploadDemo, getPageList } from './http'
