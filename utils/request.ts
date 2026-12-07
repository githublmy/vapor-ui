/**
 * 业务请求封装：axios 风格实例 + 全局拦截器 + token / baseURL 管理
 *
 * api 目录下的接口文件只写接口函数，request 从这里引入：
 *   import request from '@/utils/request'
 *
 *   // 修改代码生成信息
 *   export function updateGenTable(data) {
 *     return request({
 *       url: '/tool/gen',
 *       method: 'put',
 *       data: data
 *     })
 *   }
 *
 * 后端约定见 scripts/mock-api.js：
 *   code = 0 成功，data 为业务数据；code != 0 失败，message 为错误文案。
 */

import { createId, createVpRequest, VpRequestError } from '../uni_modules/vapor-ui/utils';
import type { VpAxiosInstance, VpRequestConfig, VpResponse } from '../uni_modules/vapor-ui/utils';

/** 后端统一响应包 */
export type ApiResult<T = any> = {
	code: number;
	message: string;
	data: T;
};

/** 请求返回的 Promise，额外带 abort() / getTask() */
export type ApiPromise<T = any> = Promise<T> & {
	abort(reason?: string): void;
	getTask(): any;
};

/** 默认接口地址：电脑的局域网 IP，手机 / 模拟器 / 浏览器都能直接访问；换网络后改这里或页面上切 */
const DEFAULT_HOST = 'http://192.168.1.10:3000';
const TOKEN_KEY = 'vapor_demo_token';

/** 业务实例：所有请求都经过下面的全局拦截器 */
export const http: VpAxiosInstance = createVpRequest({
	baseURL: DEFAULT_HOST,
	timeout: 15000,
	headers: { 'X-Client': 'vapor-ui-demo' }
});

/** 读取当前接口地址 */
export function getBaseURL(): string {
	return http.defaults.baseURL != null ? http.defaults.baseURL : DEFAULT_HOST;
}

/** 运行时切换接口地址（真机可填局域网 IP） */
export function setBaseURL(url: string): void {
	const value = url != null ? url.trim() : '';
	http.defaults.baseURL = value != '' ? value : DEFAULT_HOST;
}

/** 读取本地 token */
export function getToken(): string {
	const value = uni.getStorageSync(TOKEN_KEY);
	return value != null && value != '' ? String(value) : '';
}

/** 保存 token，后续请求由请求拦截器自动带上 */
export function setToken(token: string): void {
	uni.setStorageSync(TOKEN_KEY, token);
}

/** 清除 token */
export function clearToken(): void {
	uni.removeStorageSync(TOKEN_KEY);
}

// ============ 全局请求拦截器 ============
// 只干一件事：往 header 里补公共字段（请求 id + token）
http.interceptors.request.use(function (config: VpRequestConfig) {
	const headers = config.headers != null ? config.headers : {};

	headers['X-Request-Id'] = createId('req-', 12);
	console.log('[request interceptor] X-Request-Id', headers['X-Request-Id']);

	const token = getToken();
	if (token != '') {
		headers['X-Token'] = token;
		headers['Authorization'] = 'Bearer ' + token;
		console.log('[request interceptor] token', token);
	} else {
		console.log('[request interceptor] 无 token');
	}

	config.headers = headers;
	console.log('[request interceptor] config', config);
	return config;
});

// ============ 全局响应拦截器 ============
// 错误统一用 Promise.reject 返回：拦截器返回值会进下一个 then，reject 与 throw 等价，
// 且在 uni-app x 里以值的形式传递错误对象，比 throw 自定义对象更稳
http.interceptors.response.use(
	function (response: VpResponse) {
		console.log('[response interceptor]', response);

		const body = response.data as ApiResult | null;
		if (body != null && typeof body == 'object' && 'code' in body && body.code != 0) {
			console.error('[response interceptor] 业务错误', body);
			return Promise.reject(new VpRequestError(body.message, response.config, response, 'BUSINESS_' + body.code));
		}
		return response;
	},
	function (error: any) {
		console.error('[error interceptor]', error);
		return Promise.reject(error);
	}
);

/** 请求入口：返回响应体，业务码错误已由拦截器转成 reject */
export function request<T = any>(config: VpRequestConfig): Promise<T> {
	return http.request<T>(config).then(function (res: VpResponse<T>): T {
		return res.data;
	});
}

/** 带中断能力的请求：返回的 Promise 额外带 abort() / getTask() */
export function requestWithAbort<T = any>(config: VpRequestConfig): ApiPromise<T> {
	const promise = http.request<T>(config);
	const wrapped: any = promise.then(function (res: VpResponse<T>): T {
		return res.data;
	});
	wrapped.abort = function (reason?: string): void {
		promise.abort(reason);
	};
	wrapped.getTask = function (): any {
		return promise.getTask();
	};
	return wrapped as ApiPromise<T>;
}

export default request;
