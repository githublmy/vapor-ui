/**
 * 请求拦截器管理器
 *
 * 每个实例持有独立的管理器，注册顺序与执行顺序解耦：
 *   请求拦截器：use 后加先执行（与 axios 一致）；
 *   响应拦截器：use 先加先执行。
 * 具体执行顺序由 request.ts 组装 Promise 链时决定。
 */

import type { VpInterceptor, VpInterceptorManager } from './types'

/** 创建拦截器管理器 */
export function createInterceptorManager<T>() : VpInterceptorManager<T> {
	let handlers : Array<VpInterceptor<T>> = []
	let nextId = 1

	function use(fulfilled : (value : T) => any, rejected : ((error : any) => any) | null = null) : number {
		const id = nextId++
		handlers.push({ id : id, fulfilled : fulfilled, rejected : rejected })
		return id
	}

	function eject(id : number) : void {
		for (let i = 0; i < handlers.length; i++) {
			if (handlers[i].id == id) {
				handlers.splice(i, 1)
				return
			}
		}
	}

	function clear() : void {
		handlers = []
	}

	function forEach(callback : (handler : VpInterceptor<T>) => void) : void {
		for (let i = 0; i < handlers.length; i++) {
			callback(handlers[i])
		}
	}

	return { use : use, eject : eject, clear : clear, forEach : forEach }
}
