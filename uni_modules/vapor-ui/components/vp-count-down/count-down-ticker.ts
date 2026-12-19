/**
 * vp-count-down 全局共享时钟（单例 Ticker）
 *
 * 解决列表页（如 vp-page-list）存在大量倒计时时的定时器碎片化问题：
 *   - 秒级（millisecond = false）与毫秒级（millisecond = true）各自维护一条订阅队列，
 *     整页无论多少个同类倒计时都只运行 1 个 setTimeout，在同一 tick 内同步批量回调，
 *     由 Vue 合并为单次视图刷新，并让整屏倒计时齐步跳秒。
 *   - 秒级队列以首个订阅者的截止相位为锚点按 1000ms 步进，单实例仍保持整秒等长展示；
 *     当有实例进入最后 1 秒（剩余 < 下次常规步进）时，自动提前到该实例的精确到期时刻，
 *     保证 finish 准点触发不延迟。
 *   - 队列清空时自动清除定时器，无空转开销。
 */

export type CountDownTickTask = {
	/** 返回当前实例的截止时间戳（毫秒），<= 0 表示不在计时 */
	getEndAt : () => number
	/** 共享时钟在每个 tick 传入同一份当前时间戳 now（毫秒） */
	onTick : (now : number) => void
}

type TimerId = ReturnType<typeof setTimeout>

export type CountDownClock = {
	now : () => number
	setTimeout : (fn : () => void, delay : number) => TimerId
	clearTimeout : (id : TimerId) => void
}

const MILLI_INTERVAL = 30
const SECOND_INTERVAL = 1000

/**
 * 计算从 now 到下一个锚点相位（anchorPhase ∈ [0, 999]）的延迟，结果落在 [1, 1000] 毫秒
 */
export function computeAnchorDelay(now : number, anchorPhase : number) : number {
	const phase = ((anchorPhase % SECOND_INTERVAL) + SECOND_INTERVAL) % SECOND_INTERVAL
	const current = ((now % SECOND_INTERVAL) + SECOND_INTERVAL) % SECOND_INTERVAL
	let delay = phase - current
	if (delay <= 0) {
		delay += SECOND_INTERVAL
	}
	return delay
}

export type CountDownTicker = {
	subscribe : (task : CountDownTickTask, millisecond : boolean) => void
	unsubscribe : (task : CountDownTickTask) => void
	getCounts : () => { second : number; milli : number }
}

/** 创建独立时钟实例（默认导出全局单例，单元测试可注入假时钟验证合批与精度） */
export function createCountDownTicker(clock : CountDownClock) : CountDownTicker {
	const secondTasks = new Set<CountDownTickTask>()
	const milliTasks = new Set<CountDownTickTask>()

	let secondTimer : TimerId | null = null
	let secondNextAt = 0
	let secondAnchorPhase = -1

	let milliTimer : TimerId | null = null
	let milliNextAt = 0

	function clearSecondTimer() : void {
		if (secondTimer != null) {
			clock.clearTimeout(secondTimer)
			secondTimer = null
		}
		secondNextAt = 0
	}

	function clearMilliTimer() : void {
		if (milliTimer != null) {
			clock.clearTimeout(milliTimer)
			milliTimer = null
		}
		milliNextAt = 0
	}

	function computeSecondDelay(now : number) : number {
		let delay = computeAnchorDelay(now, secondAnchorPhase >= 0 ? secondAnchorPhase : 0)
		// 若有实例将在下次整秒锚点之前到期，提前到其精确到期时刻以保证 finish 准点
		secondTasks.forEach((task) => {
			const endAt = task.getEndAt()
			if (endAt > 0) {
				const remain = endAt - now
				if (remain <= 0) {
					delay = 1
				} else if (remain < delay) {
					delay = remain
				}
			}
		})
		return delay < 1 ? 1 : delay
	}

	function computeMilliDelay(now : number) : number {
		let delay = MILLI_INTERVAL
		milliTasks.forEach((task) => {
			const endAt = task.getEndAt()
			if (endAt > 0) {
				const remain = endAt - now
				if (remain <= 0) {
					delay = 1
				} else if (remain < delay) {
					delay = remain
				}
			}
		})
		return delay < 1 ? 1 : delay
	}

	function scheduleSecond(now : number) : void {
		clearSecondTimer()
		if (secondTasks.size == 0) {
			secondAnchorPhase = -1
			return
		}
		const delay = computeSecondDelay(now)
		secondNextAt = now + delay
		secondTimer = clock.setTimeout(runSecondTick, delay)
	}

	function scheduleMilli(now : number) : void {
		clearMilliTimer()
		if (milliTasks.size == 0) {
			return
		}
		const delay = computeMilliDelay(now)
		milliNextAt = now + delay
		milliTimer = clock.setTimeout(runMilliTick, delay)
	}

	function runSecondTick() : void {
		secondTimer = null
		secondNextAt = 0
		if (secondTasks.size == 0) {
			secondAnchorPhase = -1
			return
		}
		const now = clock.now()
		const snapshot = Array.from(secondTasks)
		for (let i = 0; i < snapshot.length; i++) {
			const task = snapshot[i]
			if (secondTasks.has(task)) {
				task.onTick(now)
			}
		}
		scheduleSecond(clock.now())
	}

	function runMilliTick() : void {
		milliTimer = null
		milliNextAt = 0
		if (milliTasks.size == 0) {
			return
		}
		const now = clock.now()
		const snapshot = Array.from(milliTasks)
		for (let i = 0; i < snapshot.length; i++) {
			const task = snapshot[i]
			if (milliTasks.has(task)) {
				task.onTick(now)
			}
		}
		scheduleMilli(clock.now())
	}

	function unsubscribe(task : CountDownTickTask) : void {
		if (secondTasks.delete(task)) {
			if (secondTasks.size == 0) {
				clearSecondTimer()
				secondAnchorPhase = -1
			}
		}
		if (milliTasks.delete(task)) {
			if (milliTasks.size == 0) {
				clearMilliTimer()
			}
		}
	}

	function subscribe(task : CountDownTickTask, millisecond : boolean) : void {
		// 先清理另一队列，避免切换 millisecond 时重复订阅
		if (millisecond) {
			if (secondTasks.delete(task) && secondTasks.size == 0) {
				clearSecondTimer()
				secondAnchorPhase = -1
			}
			milliTasks.add(task)
			const now = clock.now()
			const endAt = task.getEndAt()
			if (milliTimer == null || (endAt > 0 && endAt < milliNextAt)) {
				scheduleMilli(now)
			}
		} else {
			if (milliTasks.delete(task) && milliTasks.size == 0) {
				clearMilliTimer()
			}
			const wasEmpty = secondTasks.size == 0
			secondTasks.add(task)
			const now = clock.now()
			const endAt = task.getEndAt()
			if (wasEmpty) {
				secondAnchorPhase = endAt > 0 ? endAt % SECOND_INTERVAL : now % SECOND_INTERVAL
				scheduleSecond(now)
			} else if (secondTimer == null || (endAt > 0 && endAt < secondNextAt)) {
				scheduleSecond(now)
			}
		}
	}

	function getCounts() : { second : number; milli : number } {
		return {
			second: secondTasks.size,
			milli: milliTasks.size
		}
	}

	return {
		subscribe,
		unsubscribe,
		getCounts
	}
}

/** 模块级全局共享时钟单例 */
export const sharedCountDownTicker : CountDownTicker = createCountDownTicker({
	now: () => Date.now(),
	setTimeout: (fn, delay) => setTimeout(fn, delay),
	clearTimeout: (id) => clearTimeout(id)
})
