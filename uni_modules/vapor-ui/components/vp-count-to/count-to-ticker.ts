/**
 * vp-count-to 全局共享帧时钟（单例 Ticker）
 *
 * 整页多个数字滚动实例共用唯一一条帧循环：
 *   - App / Web 优先走 requestAnimationFrame 与屏幕刷新率同步；
 *   - 微信小程序等缺少全局 requestAnimationFrame 的环境自动回退单一定时器合批（16ms）；
 *   - 所有活跃实例在同一帧收到同一份当前时间戳 now，队列清空时立即停表，零空转。
 */

export type CountToTickTask = {
	/** 每一帧由共享时钟传入当前时间戳（ms） */
	onFrame : (now : number) => void
}

type FrameHandle = any

export type CountToFrameClock = {
	now : () => number
	requestFrame : (cb : () => void) => FrameHandle
	cancelFrame : (handle : FrameHandle) => void
}

export type CountToTicker = {
	subscribe : (task : CountToTickTask) => void
	unsubscribe : (task : CountToTickTask) => void
	size : () => number
}

const FALLBACK_FRAME_MS = 16

/** 创建独立帧时钟实例（单元测试可注入假时钟验证合批与零空转） */
export function createCountToTicker(clock : CountToFrameClock) : CountToTicker {
	const tasks = new Set<CountToTickTask>()
	let handle : FrameHandle = null
	let running = false

	function stop() : void {
		running = false
		if (handle != null) {
			try {
				clock.cancelFrame(handle)
			} catch {}
			handle = null
		}
	}

	function schedule() : void {
		if (!running || tasks.size == 0) {
			stop()
			return
		}
		handle = clock.requestFrame(runFrame)
	}

	function runFrame() : void {
		handle = null
		if (!running || tasks.size == 0) {
			stop()
			return
		}
		const now = clock.now()
		const snapshot = Array.from(tasks)
		for (let i = 0; i < snapshot.length; i++) {
			const task = snapshot[i]
			if (tasks.has(task)) {
				task.onFrame(now)
			}
		}
		if (running && tasks.size > 0) {
			schedule()
		} else {
			stop()
		}
	}

	return {
		subscribe(task : CountToTickTask) : void {
			tasks.add(task)
			if (!running && tasks.size > 0) {
				running = true
				schedule()
			}
		},
		unsubscribe(task : CountToTickTask) : void {
			if (tasks.delete(task) && tasks.size == 0) {
				stop()
			}
		},
		size() : number {
			return tasks.size
		}
	}
}

/** 模块级全局共享帧时钟单例 */
export const sharedCountToTicker : CountToTicker = createCountToTicker({
	now: () => Date.now(),
	requestFrame: (cb : () => void) : FrameHandle => {
		if (typeof requestAnimationFrame == 'function') {
			return {
				isRaf: true,
				id: requestAnimationFrame(() => {
					cb()
				})
			}
		}
		return {
			isRaf: false,
			id: setTimeout(cb, FALLBACK_FRAME_MS)
		}
	},
	cancelFrame: (handle : FrameHandle) : void => {
		if (handle == null) {
			return
		}
		if (handle.isRaf === true && typeof cancelAnimationFrame == 'function') {
			cancelAnimationFrame(handle.id)
		} else {
			clearTimeout(handle.id)
		}
	}
})
