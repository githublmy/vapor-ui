/**
 * 示例接口
 *
 * api 文件只写接口函数，request 从 @/utils/request 引入。
 */

import request, { http, setToken } from '@/utils/request'
import type { ApiResult } from '@/utils/request'

export type { ApiResult } from '@/utils/request'

// GET /api/hello
export function getHello() {
	return request<ApiResult>({
		url: '/api/hello',
		method: 'get'
	})
}

// GET /api/users，支持 keyword 查询参数
export function getUsers(keyword : string = '') {
	return request<ApiResult>({
		url: '/api/users',
		method: 'get',
		params: keyword != '' ? { keyword: keyword } : null
	})
}

// POST /api/echo
export function postEcho(data : Record<string, any>) {
	return request<ApiResult>({
		url: '/api/echo',
		method: 'post',
		params: { from: 'vapor-ui' },
		data: data
	})
}

// POST /api/login，成功后保存 token
export function login(username : string, password : string) {	return request<ApiResult>({
		url: '/api/login',
		method: 'post',
		data: { username: username, password: password }
	}).then(function(res : ApiResult) {
		const data = res.data as { token? : string }
		if (data != null && data.token != null && data.token != '') {
			setToken(data.token)
			console.log('[login] token 已保存', data.token)
		}
		return res
	})
}

// GET /api/page-list，分页数据：page 从 1 开始；type 区分数据维度（all / todo / done / empty）
export function getPageList(page : number, size : number, failMode : string = '', type : string = '') {
	const params : Record<string, any> = { page: page, size: size }
	if (failMode != '') {
		params.fail = failMode
	}
	if (type != '') {
		params.type = type
	}
	return request<ApiResult>({
		url: '/api/page-list',
		method: 'get',
		params: params
	})
}

// GET /api/download，返回 DownloadPromise（带 abort / 进度）
export function downloadDemo(onProgress : ((progress : number) => void) | null = null) {
	return http.download({
		url: '/api/download',
		params: { name: 'vapor-demo' },
		onProgress: onProgress != null ? function(res : any) : void {
			onProgress(res.progress)
		} : null
	})
}

// POST /api/upload，返回 UploadPromise（带 abort / 进度）
export function uploadDemo(filePath : string, onProgress : ((progress : number) => void) | null = null) {
	return http.upload({
		url: '/api/upload',
		filePath: filePath,
		name: 'file',
		formData: { from: 'vapor-ui' },
		onProgress: onProgress != null ? function(res : any) : void {
			onProgress(res.progress)
		} : null
	})
}
