/**
 * vapor-ui 跨端节点几何测量与窗口尺寸监听工具
 *
 * 统一封装 Web / App / 微信小程序三端边界矩形测量兜底链与 onWindowResize 订阅清理，
 * 避免各组件重复手写 getBoundingClientRect / getBoundingClientRectAsync / createSelectorQuery。
 */

import { isRef, nextTick, onMounted, onUnmounted } from 'vue'
import { roundPx } from './style'

export type ElementRect = {
	left : number
	right : number
	top : number
	bottom : number
	width : number
	height : number
}

function normalizeRect(raw : any) : ElementRect | null {
	if (raw == null || typeof raw != 'object') {
		return null
	}
	const width = typeof raw.width == 'number' && isFinite(raw.width) ? roundPx(raw.width) : 0
	const height = typeof raw.height == 'number' && isFinite(raw.height) ? roundPx(raw.height) : 0
	const left = typeof raw.left == 'number' && isFinite(raw.left) ? roundPx(raw.left) : 0
	const top = typeof raw.top == 'number' && isFinite(raw.top) ? roundPx(raw.top) : 0
	const right =
		typeof raw.right == 'number' && isFinite(raw.right) ? roundPx(raw.right) : roundPx(left + width)
	const bottom =
		typeof raw.bottom == 'number' && isFinite(raw.bottom) ? roundPx(raw.bottom) : roundPx(top + height)
	return { left, right, top, bottom, width, height }
}

/** 解析 Vue Ref 或直接传入的节点实例，避免误解包带 .value 属性的原生元素（如 UniTextElement / input） */
function unwrapElement(elRef : any) : any {
	return isRef(elRef) ? elRef.value : elRef
}

/** Web 端同步读取节点边界矩形；非 Web 端或节点未就绪返回 null */
export function readElementRectSync(elRef : any) : ElementRect | null {
	// #ifdef WEB
	try {
		const el : any = unwrapElement(elRef)
		const domNode : any = el != null && el.$el != null ? el.$el : el
		if (domNode != null && typeof domNode.getBoundingClientRect == 'function') {
			return normalizeRect(domNode.getBoundingClientRect())
		}
	} catch {}
	// #endif
	return null
}

/**
 * 跨端异步测量节点边界矩形：
 *   1. Web 端优先同步调用 DOM.getBoundingClientRect()；
 *   2. App 端调用 UniElement.getBoundingClientRectAsync()；
 *   3. 微信小程序等兜底调用 uni.createSelectorQuery().in(proxy).select('#' + domId).boundingClientRect()。
 */
export function measureElementRect(
	elRef : any,
	domId : string = '',
	proxy : any = null
) : Promise<ElementRect | null> {
	const syncRect = readElementRectSync(elRef)
	if (syncRect != null) {
		return Promise.resolve(syncRect)
	}

	// #ifndef MP
	const el : any = unwrapElement(elRef)
	if (el != null && typeof el.getBoundingClientRectAsync == 'function') {
		try {
			const pending = el.getBoundingClientRectAsync()
			if (pending != null && typeof pending.then == 'function') {
				return pending
					.then((rect : any) => normalizeRect(rect))
					.catch(() => null)
			}
		} catch {}
	}
	// #endif

	if (domId != '' && typeof uni != 'undefined' && typeof uni.createSelectorQuery == 'function') {
		return new Promise<ElementRect | null>((resolve) => {
			try {
				const query = proxy != null ? uni.createSelectorQuery().in(proxy) : uni.createSelectorQuery()
				query
					.select('#' + domId)
					.boundingClientRect((rect : any) => {
						resolve(normalizeRect(Array.isArray(rect) ? rect[0] : rect))
					})
					.exec()
			} catch {
				resolve(null)
			}
		})
	}

	return Promise.resolve(null)
}

/**
 * 跨端下一渲染拍调度：
 * - Web / App 端直接复用 Vue nextTick()；
 * - 小程序端：uni-app x mp-weixin 运行时 nextTickMP 依赖全局 pendingMPInstances，
 *   当其他页面在 setData 回调前卸载时可能永久挂起；此处改走微信原生 wx.nextTick + 兜底定时器，
 *   既等待本时间片渲染提交，又彻底规避跨页残留导致的死锁。
 */
export function afterNextTick(cb? : () => void) : Promise<void> {
	// #ifdef MP
	const p = new Promise<void>((resolve) => {
		let done = false
		let timer : number = 0
		const finish = () => {
			if (done) return
			done = true
			if (timer != 0) {
				clearTimeout(timer)
				timer = 0
			}
			resolve()
		}
		timer = setTimeout(finish, 32)
		try {
			if (typeof wx != 'undefined' && typeof (wx as any).nextTick == 'function') {
				(wx as any).nextTick(finish)
				return
			}
		} catch {}
		setTimeout(finish, 0)
	})
	return cb != null ? p.then(cb) : p
	// #endif
	// #ifndef MP
	return cb != null ? nextTick().then(cb) : nextTick()
	// #endif
}

/**
 * 订阅窗口尺寸变化并在组件卸载时自动解绑（跨端兼容，不重复残留监听）。
 */
export function useWindowResize(handler : (res? : any) => void) : void {
	let active = false
	const wrapped = (res : any) : void => {
		if (!active) {
			return
		}
		handler(res)
	}

	onMounted(() => {
		active = true
		try {
			if (typeof uni != 'undefined' && typeof uni.onWindowResize == 'function') {
				uni.onWindowResize(wrapped)
			}
		} catch {}
	})

	onUnmounted(() => {
		active = false
		try {
			if (typeof uni != 'undefined' && typeof uni.offWindowResize == 'function') {
				uni.offWindowResize(wrapped)
			}
		} catch {}
	})
}
