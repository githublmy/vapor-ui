/**
 * vapor-ui 跨端触摸与桌面鼠标拖拽辅助工具
 *
 * 统一封装多指 identifier 追踪、移动端触屏后 500ms 模拟 mouse 事件屏蔽、
 * 以及 Web 端 window 级 mousemove / mouseup / blur 监听注册与卸载清理。
 * 供 vp-fab / vp-slider / vp-drag-cell 复用。
 */

import { onUnmounted } from 'vue'

export type PointerPoint = {
	clientX : number
	clientY : number
}

/** 从 touches / changedTouches 列表中按 identifier 匹配目标触点；无 id 时取首个触点 */
export function findTouchById(list : any, id : number | null) : any {
	if (list == null || typeof list.length != 'number' || list.length <= 0) {
		return null
	}
	if (id == null) {
		return list[0]
	}
	for (let i = 0; i < list.length; i++) {
		const item = list[i]
		if (item != null && item.identifier == id) {
			return item
		}
	}
	return null
}

/** 从触点或鼠标事件中安全提取 clientX / clientY */
export function readPointerPoint(raw : any) : PointerPoint | null {
	if (raw == null) {
		return null
	}
	const x = typeof raw.clientX == 'number' ? raw.clientX : (typeof raw.pageX == 'number' ? raw.pageX : NaN)
	const y = typeof raw.clientY == 'number' ? raw.clientY : (typeof raw.pageY == 'number' ? raw.pageY : NaN)
	if (!isFinite(x) || !isFinite(y)) {
		return null
	}
	return { clientX: x, clientY: y }
}

/**
 * 移动端触屏后短时间内（默认 500ms）屏蔽浏览器派发的兼容 mouse 事件，避免同一次点击触发两遍。
 */
export function createTouchMouseGuard(windowMs : number = 500) {
	let lastTouchAt = 0
	return {
		markTouch() : void {
			lastTouchAt = Date.now()
		},
		shouldIgnoreMouse() : boolean {
			return lastTouchAt > 0 && Date.now() - lastTouchAt < windowMs
		}
	}
}

/**
 * Web 端全局鼠标拖拽监听控制器：拖拽开始时绑定 window 的 mousemove / mouseup / blur，
 * 结束或组件卸载时自动清理，避免拖出元素边界后脱钩或监听泄漏。
 */
export function useWebMouseDrag(
	onMove : (e : any) => void,
	onEnd : (e? : any) => void
) : { bind : () => void; unbind : () => void } {
	let bound = false

	const unbind = () : void => {
		if (!bound) {
			return
		}
		bound = false
		// #ifdef WEB
		if (typeof window != 'undefined') {
			window.removeEventListener('mousemove', onMove)
			window.removeEventListener('mouseup', onEnd)
			window.removeEventListener('blur', onEnd)
		}
		// #endif
	}

	const bind = () : void => {
		if (bound) {
			return
		}
		bound = true
		// #ifdef WEB
		if (typeof window != 'undefined') {
			window.addEventListener('mousemove', onMove)
			window.addEventListener('mouseup', onEnd)
			window.addEventListener('blur', onEnd)
		}
		// #endif
	}

	onUnmounted(() => {
		unbind()
	})

	return { bind, unbind }
}
