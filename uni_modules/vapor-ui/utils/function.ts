/**
 * vapor-ui 函数控制工具：防抖与节流
 *
 * 跨端约束：
 *   - 只使用 setTimeout / clearTimeout / Date.now，不依赖 DOM 或 Vue 生命周期；
 *   - 保留原函数的 this 与参数，可直接包装组件方法；
 *   - 返回的函数附带 cancel / flush / pending，组件卸载时可主动清理。
 */

/** 任意函数类型 */
export type AnyFunction = (...args : any[]) => any

/** 防抖 / 节流包装后的函数：原函数签名 + 控制方法 */
export type ControlledFunction<T extends AnyFunction> = T & {
	/** 取消尚未执行的一次调用，并重置内部状态 */
	cancel() : void
	/** 立即执行尚未执行的一次调用；没有待执行调用时什么也不做 */
	flush() : void
	/** 是否存在等待中的调用 */
	pending() : boolean
}

/** 防抖选项 */
export type DebounceOptions = {
	/** 是否在等待周期开始时立即执行一次，默认 false */
	leading? : boolean
	/** 是否在等待周期结束时执行最后一次调用，默认 true */
	trailing? : boolean
}

/** 节流选项 */
export type ThrottleOptions = {
	/** 是否在周期开始时立即执行，默认 true */
	leading? : boolean
	/** 是否在周期结束时补执行最后一次调用，默认 true */
	trailing? : boolean
}

/**
 * 防抖：连续调用只在停止调用 wait 毫秒后执行一次。
 *
 * @param fn      需要包装的函数
 * @param wait    等待时间，单位毫秒
 * @param options leading 首次立即执行；trailing 结束时执行最后一次（默认）
 */
export function debounce<T extends AnyFunction>(fn : T, wait : number = 300, options : DebounceOptions = {}) : ControlledFunction<T> {
	const delay = typeof wait == 'number' && isFinite(wait) && wait > 0 ? wait : 0
	const leading = options.leading === true
	const trailing = options.trailing !== false
	const disabled = !leading && !trailing
	let timer : number | null = null
	let lastArgs : any[] | null = null
	let lastThis : any = null
	let invoked = false
	let result : any = undefined

	function invoke(thisArg : any, args : any[]) : any {
		result = fn.apply(thisArg, args)
		return result
	}

	function onTimeout() : void {
		timer = null
		// 先取走待执行参数再调用，避免原函数内部再次触发防抖时把新参数清掉
		const args = lastArgs
		const thisArg = lastThis
		lastArgs = null
		lastThis = null
		invoked = false
		if (trailing && args != null) {
			invoke(thisArg, args)
		}
	}

	const wrapped : any = function(this : any, ...args : any[]) : any {
		if (disabled) {
			return result
		}

		if (timer != null) {
			// 仅 leading 模式：等待窗口内的调用直接忽略，不延长窗口
			if (!trailing) {
				return result
			}
			clearTimeout(timer)
		} else if (leading && !invoked) {
			invoked = true
			// 先挂定时器再执行，原函数内部再次调用时能正确接管这个周期
			timer = setTimeout(onTimeout, delay)
			return invoke(this, args)
		}

		lastArgs = args
		lastThis = this
		timer = setTimeout(onTimeout, delay)
		return result
	}

	wrapped.cancel = function() : void {
		if (timer != null) {
			clearTimeout(timer)
			timer = null
		}
		lastArgs = null
		lastThis = null
		invoked = false
	}

	wrapped.flush = function() : void {
		// 没有等待执行的 trailing 调用时什么也不做，避免误清 leading 冷却窗口
		if (timer == null || !trailing || lastArgs == null) {
			return
		}
		clearTimeout(timer)
		timer = null
		const args = lastArgs
		const thisArg = lastThis
		lastArgs = null
		lastThis = null
		invoked = false
		invoke(thisArg, args)
	}

	wrapped.pending = function() : boolean {
		// 只有存在等待执行的 trailing 调用时才算 pending
		return timer != null && lastArgs != null
	}

	return wrapped as ControlledFunction<T>
}

/**
 * 节流：在 wait 毫秒内最多执行一次。
 *
 * @param fn      需要包装的函数
 * @param wait    节流间隔，单位毫秒
 * @param options leading 周期开始立即执行（默认）；trailing 周期结束补执行最后一次（默认）
 */
export function throttle<T extends AnyFunction>(fn : T, wait : number = 300, options : ThrottleOptions = {}) : ControlledFunction<T> {
	const delay = typeof wait == 'number' && isFinite(wait) && wait > 0 ? wait : 0
	const leading = options.leading !== false
	const trailing = options.trailing !== false
	const disabled = !leading && !trailing
	let timer : number | null = null
	let lastArgs : any[] | null = null
	let lastThis : any = null
	let lastInvokeTime = 0
	let started = false
	let result : any = undefined

	function invoke(thisArg : any, args : any[]) : any {
		lastInvokeTime = Date.now()
		result = fn.apply(thisArg, args)
		return result
	}

	function onTimeout() : void {
		timer = null
		// 先取走待执行参数再调用，避免原函数内部再次触发节流时把新参数清掉
		const args = lastArgs
		const thisArg = lastThis
		lastArgs = null
		lastThis = null
		if (trailing && args != null) {
			invoke(thisArg, args)
		}
	}

	const wrapped : any = function(this : any, ...args : any[]) : any {
		if (disabled) {
			return result
		}
		const now = Date.now()

		if (!started) {
			started = true
			if (leading) {
				return invoke(this, args)
			}
			// leading 关闭时，从首次调用开始计算等待窗口，统一走 trailing
			lastInvokeTime = now
		}

		const elapsed = now - lastInvokeTime
		const clockMovedBack = elapsed < 0
		const remainingTime = clockMovedBack ? 0 : delay - elapsed
		if (clockMovedBack && !leading) {
			lastInvokeTime = now
		}
		if (leading && remainingTime <= 0) {
			// 到达新的节流窗口（或系统时钟回拨）且允许 leading 时立即执行
			if (timer != null) {
				clearTimeout(timer)
				timer = null
			}
			lastArgs = null
			lastThis = null
			return invoke(this, args)
		}

		if (trailing) {
			lastArgs = args
			lastThis = this
			if (timer == null) {
				// leading 关闭或时钟回拨时，补足一个完整窗口再执行
				timer = setTimeout(onTimeout, remainingTime > 0 ? remainingTime : delay)
			}
		}
		return result
	}

	wrapped.cancel = function() : void {
		if (timer != null) {
			clearTimeout(timer)
			timer = null
		}
		lastArgs = null
		lastThis = null
		lastInvokeTime = 0
		started = false
	}

	wrapped.flush = function() : void {
		if (timer == null || !trailing || lastArgs == null) {
			return
		}
		clearTimeout(timer)
		timer = null
		const args = lastArgs
		const thisArg = lastThis
		lastArgs = null
		lastThis = null
		invoke(thisArg, args)
	}

	wrapped.pending = function() : boolean {
		// 只有存在等待执行的 trailing 调用时才算 pending
		return timer != null && lastArgs != null
	}

	return wrapped as ControlledFunction<T>
}
