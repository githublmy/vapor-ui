/**
 * vp-notice-bar 横向跑马灯共享帧时钟（单例 Ticker）
 *
 * 整页多个横向跑马灯共用唯一一个 requestAnimationFrame 循环（非小程序端），
 * 在每个 VSync 同步传入真实帧间隔 deltaMs，直接驱动原生节点 transform，
 * 避免多实例各自起定时器/动画线程竞争或触发 Vue 响应式重渲染。
 */

export type MarqueeTickHandler = (deltaMs : number, nowMs : number) => void

/** 单帧最大步进夹紧（ms），防止应用切后台恢复后位移突跳 */
const MAX_DELTA_MS = 80

class MarqueeTicker {
	private handlers : Set<MarqueeTickHandler> = new Set()
	private rafId : number = 0
	private lastNow : number = 0
	private running : boolean = false

	subscribe(handler : MarqueeTickHandler) : void {
		this.handlers.add(handler)
		if (!this.running && this.handlers.size > 0) {
			this.start()
		}
	}

	unsubscribe(handler : MarqueeTickHandler) : void {
		this.handlers.delete(handler)
		if (this.handlers.size == 0) {
			this.stop()
		}
	}

	private start() : void {
		if (this.running) {
			return
		}
		this.running = true
		this.lastNow = 0
		this.schedule()
	}

	private stop() : void {
		this.running = false
		this.lastNow = 0
		if (this.rafId != 0) {
			try {
				if (typeof cancelAnimationFrame == 'function') {
					cancelAnimationFrame(this.rafId)
				}
			} catch {}
			this.rafId = 0
		}
	}

	private schedule() : void {
		if (!this.running || this.handlers.size == 0) {
			this.stop()
			return
		}
		if (typeof requestAnimationFrame != 'function') {
			this.stop()
			return
		}
		this.rafId = requestAnimationFrame((timestamp : number) => {
			this.rafId = 0
			if (!this.running || this.handlers.size == 0) {
				this.stop()
				return
			}
			const now = typeof timestamp == 'number' && isFinite(timestamp) && timestamp > 0
				? timestamp
				: Date.now()
			const rawDelta = this.lastNow > 0 ? now - this.lastNow : 16.67
			this.lastNow = now
			const delta = rawDelta > 0 ? (rawDelta > MAX_DELTA_MS ? MAX_DELTA_MS : rawDelta) : 0
			if (delta > 0) {
				const snapshot = Array.from(this.handlers)
				for (let i = 0; i < snapshot.length; i++) {
					const fn = snapshot[i]
					if (this.handlers.has(fn)) {
						fn(delta, now)
					}
				}
			}
			if (this.running && this.handlers.size > 0) {
				this.schedule()
			}
		})
	}
}

export const sharedMarqueeTicker = new MarqueeTicker()
