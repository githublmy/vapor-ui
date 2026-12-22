/**
 * vp-count-down 全局共享时钟（单例 Ticker）
 *
 * 秒级与毫秒级各自维护一条订阅通道（复用同一通道工厂）：
 *   - 整页无论多少个同类倒计时都只运行 1 个 setTimeout，在同一 tick 内同步批量回调；
 *   - 秒级通道以首个订阅者的截止相位为锚点按 1000ms 步进，有实例将先于锚点到期时提前到其精确到期时刻；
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
	function createChannel(useAnchorPhase : boolean) {
		const tasks = new Set<CountDownTickTask>()
		let timer : TimerId | null = null
		let nextAt = 0
		let anchorPhase = -1

		function clearTimer() : void {
			if (timer != null) {
				clock.clearTimeout(timer)
				timer = null
			}
			nextAt = 0
		}

		function computeDelay(now : number) : number {
			let delay = useAnchorPhase
				? computeAnchorDelay(now, anchorPhase >= 0 ? anchorPhase : 0)
				: MILLI_INTERVAL
			tasks.forEach((task) => {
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

		function schedule(now : number) : void {
			clearTimer()
			if (tasks.size == 0) {
				anchorPhase = -1
				return
			}
			const delay = computeDelay(now)
			nextAt = now + delay
			timer = clock.setTimeout(runTick, delay)
		}

		function runTick() : void {
			timer = null
			nextAt = 0
			if (tasks.size == 0) {
				anchorPhase = -1
				return
			}
			const now = clock.now()
			const snapshot = Array.from(tasks)
			for (let i = 0; i < snapshot.length; i++) {
				const task = snapshot[i]
				if (tasks.has(task)) {
					task.onTick(now)
				}
			}
			schedule(clock.now())
		}

		return {
			add(task : CountDownTickTask) : void {
				const wasEmpty = tasks.size == 0
				tasks.add(task)
				const now = clock.now()
				const endAt = task.getEndAt()
				if (useAnchorPhase && wasEmpty) {
					anchorPhase = endAt > 0 ? endAt % SECOND_INTERVAL : now % SECOND_INTERVAL
					schedule(now)
				} else if (timer == null || (endAt > 0 && endAt < nextAt)) {
					schedule(now)
				}
			},
			remove(task : CountDownTickTask) : void {
				if (tasks.delete(task) && tasks.size == 0) {
					clearTimer()
					anchorPhase = -1
				}
			},
			size() : number {
				return tasks.size
			}
		}
	}

	const secondChannel = createChannel(true)
	const milliChannel = createChannel(false)

	return {
		subscribe(task : CountDownTickTask, millisecond : boolean) : void {
			if (millisecond) {
				secondChannel.remove(task)
				milliChannel.add(task)
			} else {
				milliChannel.remove(task)
				secondChannel.add(task)
			}
		},
		unsubscribe(task : CountDownTickTask) : void {
			secondChannel.remove(task)
			milliChannel.remove(task)
		},
		getCounts() : { second : number; milli : number } {
			return {
				second: secondChannel.size(),
				milli: milliChannel.size()
			}
		}
	}
}

/** 模块级全局共享时钟单例 */
export const sharedCountDownTicker : CountDownTicker = createCountDownTicker({
	now: () => Date.now(),
	setTimeout: (fn, delay) => setTimeout(fn, delay),
	clearTimeout: (id) => clearTimeout(id)
})
