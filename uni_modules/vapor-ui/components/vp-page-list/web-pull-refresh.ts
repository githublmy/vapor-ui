/**
 * vp-page-list Web（H5）端自定义阻尼下拉刷新控制器
 *
 * 仅在 WEB 端编译生效（App / 小程序编译为空壳，不影响包体积与原生行为）：
 *   - 拖拽期间合帧直写 GPU `translate3d`，全程零 Layout / 零 Paint / 零 Vue 频繁重渲染；
 *   - 起步预热合成层、指数阻尼曲线、松手弹性回弹与静止后自动释放 `will-change`；
 *   - 滚动容器注入 `overscroll-behavior-y: contain` 避免触发外层页面下拉。
 */

import {
	WEB_COLLAPSE_DURATION,
	WEB_TRANSITION_TIMING,
	calcWebDampedDistance,
	calcWebPullTransforms
} from './page-list-logic'

export type WebPullRefreshOptions = {
	getStageEl : () => any
	getListEl : () => any
	getRefresherEl : () => any
	getRefresherInnerEl : () => any
	isEnabled : () => boolean
	isRefreshing : () => boolean
	isUnmounted : () => boolean
	getThreshold : () => number
	getMaxDragDistance : () => number
	getFallbackScrollTop : () => number
	hasCustomRefresherSlot : () => boolean
	onPullingDistanceChange : (distance : number) => void
	onTriggerRefresh : () => void
}

export type WebPullRefreshController = {
	bind : () => void
	unbind : () => void
	resetImmediate : () => void
	collapse : () => void
	syncRefreshing : (val : boolean) => void
	syncThreshold : (nextThreshold : number) => void
	isPulling : () => boolean
	destroy : () => void
}

export function createWebPullRefreshController(options : WebPullRefreshOptions) : WebPullRefreshController {
	// #ifdef WEB
	/** Web 端当前阻尼下拉高度（非响应式变量，拖拽全程直写 GPU transform） */
	let pullY : number = 0
	/** Web 端手势状态：idle 空闲 / pending 判定方向 / pulling 阻尼下拉中 / scrolling 原生滚动 / ignored 横向忽略 */
	let dragMode : string = 'idle'
	let touchId : number = -1
	let startX : number = 0
	let startY : number = 0
	let pullStartY : number = 0
	let collapseTimer : number = 0
	let pullRafId : number = 0
	let expandRafId : number = 0
	let overThreshold : boolean = false
	let boundStageEl : any = null
	/** 单次下拉手势期间缓存的真实 DOM 引用，避免 touchmove 阶段重复查询 */
	let pullListEl : any = null
	let pullWrapEl : any = null
	let pullInnerEl : any = null

	function emitDistance(distance : number) : void {
		options.onPullingDistanceChange(distance)
	}

	/** 解析 Web 端 ref 对应的真实 DOM 元素 */
	function resolveWebDomEl(raw : any) : any {
		if (raw == null) {
			return null
		}
		if (typeof raw.addEventListener == 'function') {
			return raw
		}
		if (raw.$el != null && typeof raw.$el.addEventListener == 'function') {
			return raw.$el
		}
		return null
	}

	/** 读取 Web 端 list-view 内部真实滚动容器 */
	function getWebScrollContainer() : any {
		const rootEl = resolveWebDomEl(options.getListEl())
		if (rootEl == null) {
			return null
		}
		if (typeof rootEl.querySelector == 'function') {
			const inner = rootEl.querySelector('.uni-list-view-container')
			if (inner != null) {
				return inner
			}
		}
		return rootEl
	}

	/** 阻止实际滚动容器在顶部下拉时向上冒泡成外层页面滚动或浏览器整页刷新 */
	function ensureWebScrollOverscroll() : void {
		const container = getWebScrollContainer()
		if (container != null && container.style != null && container.style.overscrollBehaviorY != 'contain') {
			container.style.overscrollBehaviorY = 'contain'
		}
	}

	/** 读取 Web 端 list-view 内部真实滚动位置 */
	function getWebScrollTop() : number {
		const container = getWebScrollContainer()
		if (container != null && typeof container.scrollTop == 'number' && Number.isFinite(container.scrollTop)) {
			return container.scrollTop as number
		}
		return options.getFallbackScrollTop()
	}

	function clearCollapseTimer() : void {
		if (collapseTimer != 0) {
			clearTimeout(collapseTimer)
			collapseTimer = 0
		}
	}

	function cancelRaf() : void {
		if (pullRafId != 0 && typeof cancelAnimationFrame == 'function') {
			cancelAnimationFrame(pullRafId)
		}
		pullRafId = 0
		if (expandRafId != 0 && typeof cancelAnimationFrame == 'function') {
			cancelAnimationFrame(expandRafId)
		}
		expandRafId = 0
	}

	function clearCachedEls() : void {
		pullListEl = null
		pullWrapEl = null
		pullInnerEl = null
	}

	/** 清理 touchstart 预热的 will-change（手势未进入下拉刷新时调用，避免残留合成层） */
	function clearPrewarm() : void {
		if (pullY <= 0 && !options.isRefreshing()) {
			if (pullListEl != null && pullListEl.style != null) {
				pullListEl.style.willChange = ''
			}
			if (pullWrapEl != null && pullWrapEl.style != null) {
				pullWrapEl.style.willChange = ''
			}
			if (pullInnerEl != null && pullInnerEl.style != null) {
				pullInnerEl.style.willChange = ''
			}
		}
		clearCachedEls()
	}

	/** 直写 GPU 合成层 transform：拖拽与回弹全程零 Layout / 零 Paint / 零 Vue 组件重渲染 */
	function applyTransform(y : number, animate : boolean) : void {
		const listEl = pullListEl != null ? pullListEl : resolveWebDomEl(options.getListEl())
		const wrapEl = pullWrapEl != null ? pullWrapEl : resolveWebDomEl(options.getRefresherEl())
		const innerEl = pullInnerEl != null ? pullInnerEl : resolveWebDomEl(options.getRefresherInnerEl())
		const threshold = options.getThreshold()
		const maxDrag = options.getMaxDragDistance()
		const coords = calcWebPullTransforms(y, threshold, maxDrag)
		const transition = animate ? 'transform ' + WEB_TRANSITION_TIMING : 'none'
		if (listEl != null && listEl.style != null) {
			listEl.style.willChange = 'transform'
			listEl.style.transition = transition
			listEl.style.transform = 'translate3d(0, ' + coords.safeY.toString() + 'px, 0)'
		}
		if (wrapEl != null && wrapEl.style != null) {
			wrapEl.style.visibility = 'visible'
			wrapEl.style.willChange = 'transform'
			wrapEl.style.transition = transition
			wrapEl.style.transform = 'translate3d(0, ' + coords.wrapY.toString() + 'px, 0)'
		}
		if (innerEl != null && innerEl.style != null) {
			innerEl.style.willChange = 'transform'
			innerEl.style.transition = transition
			innerEl.style.transform = 'translate3d(0, ' + coords.innerY.toString() + 'px, 0)'
		}
	}

	/** 静止后释放合成层与内联 transform，避免长期占用显存或影响 fixed 定位 */
	function releaseStyles() : void {
		const listEl = resolveWebDomEl(options.getListEl())
		const wrapEl = resolveWebDomEl(options.getRefresherEl())
		const innerEl = resolveWebDomEl(options.getRefresherInnerEl())
		if (listEl != null && listEl.style != null) {
			listEl.style.transition = ''
			listEl.style.transform = ''
			listEl.style.willChange = ''
		}
		if (wrapEl != null && wrapEl.style != null) {
			wrapEl.style.transition = 'none'
			wrapEl.style.transform = 'translate3d(0, -100%, 0)'
			wrapEl.style.visibility = 'hidden'
			wrapEl.style.willChange = ''
		}
		if (innerEl != null && innerEl.style != null) {
			innerEl.style.transition = ''
			innerEl.style.transform = ''
			innerEl.style.willChange = ''
		}
	}

	/** 合帧提交一次 GPU 位移，并按需最小化同步 Vue 响应式状态 */
	function flushPullFrame() : void {
		pullRafId = 0
		if (options.isUnmounted() || dragMode !== 'pulling') {
			return
		}
		applyTransform(pullY, false)
		const rounded = Math.round(pullY)
		const threshold = options.getThreshold()
		if (options.hasCustomRefresherSlot()) {
			emitDistance(rounded)
		} else {
			const nextOver = rounded >= threshold
			if (nextOver !== overThreshold) {
				overThreshold = nextOver
				emitDistance(nextOver ? threshold : 0)
			}
		}
	}

	function schedulePullRender() : void {
		if (pullRafId != 0) {
			return
		}
		if (typeof requestAnimationFrame == 'function') {
			pullRafId = requestAnimationFrame(flushPullFrame)
		} else {
			flushPullFrame()
		}
	}

	/** 立即清零 Web 端下拉状态（关闭刷新能力或卸载时使用，无过渡） */
	function resetImmediate() : void {
		clearCollapseTimer()
		cancelRaf()
		clearCachedEls()
		dragMode = 'idle'
		touchId = -1
		pullY = 0
		overThreshold = false
		options.onPullingDistanceChange(0)
		releaseStyles()
	}

	/** 编程触发 refresh() 时从 0 平滑展开到刷新阈值高度 */
	function expandToThreshold() : void {
		clearCollapseTimer()
		cancelRaf()
		applyTransform(0, false)
		if (typeof requestAnimationFrame == 'function') {
			expandRafId = requestAnimationFrame(() => {
				expandRafId = requestAnimationFrame(() => {
					expandRafId = 0
					if (!options.isUnmounted() && options.isRefreshing() && options.isEnabled()) {
						pullY = options.getThreshold()
						applyTransform(pullY, true)
					}
				})
			})
		} else {
			pullY = options.getThreshold()
			applyTransform(pullY, true)
		}
	}

	/** 带弹性过渡收起 Web 端刷新区，动画结束后释放合成层 */
	function collapse() : void {
		clearCollapseTimer()
		cancelRaf()
		dragMode = 'idle'
		touchId = -1
		overThreshold = false
		options.onPullingDistanceChange(0)
		const hadOffset = pullY > 0
		pullY = 0
		if (!hadOffset) {
			clearCachedEls()
			releaseStyles()
			return
		}
		applyTransform(0, true)
		clearCachedEls()
		collapseTimer = setTimeout(() => {
			collapseTimer = 0
			if (!options.isUnmounted() && !options.isRefreshing() && dragMode !== 'pulling' && pullY <= 0) {
				releaseStyles()
			}
		}, WEB_COLLAPSE_DURATION)
	}

	function findTouch(touchList : any, id : number) : any {
		if (touchList == null) {
			return null
		}
		for (let i = 0; i < touchList.length; i++) {
			if (touchList[i].identifier === id) {
				return touchList[i]
			}
		}
		return null
	}

	function onTouchStart(e : any) : void {
		if (!options.isEnabled() || options.isRefreshing() || e == null || e.touches == null || e.touches.length !== 1) {
			return
		}
		ensureWebScrollOverscroll()
		const touch = e.touches[0]
		touchId = touch.identifier
		startX = touch.clientX
		startY = touch.clientY
		pullStartY = touch.clientY
		dragMode = 'pending'
		// 已在顶部时提前缓存 DOM 并预热 GPU 合成层，消除首帧建层造成的轻微顿挫
		if (getWebScrollTop() <= 1) {
			pullListEl = resolveWebDomEl(options.getListEl())
			pullWrapEl = resolveWebDomEl(options.getRefresherEl())
			pullInnerEl = resolveWebDomEl(options.getRefresherInnerEl())
			if (pullListEl != null && pullListEl.style != null) {
				pullListEl.style.willChange = 'transform'
			}
			if (pullWrapEl != null && pullWrapEl.style != null) {
				pullWrapEl.style.willChange = 'transform'
			}
			if (pullInnerEl != null && pullInnerEl.style != null) {
				pullInnerEl.style.willChange = 'transform'
			}
		}
	}

	function onTouchMove(e : any) : void {
		if (dragMode === 'idle' || dragMode === 'ignored' || dragMode === 'scrolling') {
			return
		}
		if (!options.isEnabled() || options.isRefreshing()) {
			resetImmediate()
			return
		}
		const touch = findTouch(e != null ? e.touches : null, touchId)
		if (touch == null) {
			return
		}
		if (dragMode === 'pending') {
			const dx = touch.clientX - startX
			const dy = touch.clientY - startY
			if (Math.abs(dx) < 4 && Math.abs(dy) < 4) {
				return
			}
			if (Math.abs(dx) > Math.abs(dy)) {
				dragMode = 'ignored'
				clearPrewarm()
				return
			}
			if (dy <= 0 || getWebScrollTop() > 1) {
				dragMode = 'scrolling'
				clearPrewarm()
				return
			}
			clearCollapseTimer()
			cancelRaf()
			dragMode = 'pulling'
			overThreshold = false
			// 仅扣除 4px 判定死区，避免快滑首帧吞掉起步位移造成卡顿感
			pullStartY = startY + 4
			if (pullListEl == null) {
				pullListEl = resolveWebDomEl(options.getListEl())
			}
			if (pullWrapEl == null) {
				pullWrapEl = resolveWebDomEl(options.getRefresherEl())
			}
			if (pullInnerEl == null) {
				pullInnerEl = resolveWebDomEl(options.getRefresherInnerEl())
			}
		}
		if (dragMode === 'pulling') {
			const rawDy = touch.clientY - pullStartY
			if (e.cancelable) {
				e.preventDefault()
			}
			e.stopPropagation()
			pullY = rawDy > 0 ? calcWebDampedDistance(rawDy, options.getThreshold(), options.getMaxDragDistance()) : 0
			schedulePullRender()
		}
	}

	function onTouchEnd(e : any) : void {
		if (dragMode === 'idle') {
			return
		}
		const ended = findTouch(e != null ? e.changedTouches : null, touchId) != null
			|| (e != null && e.touches != null && e.touches.length === 0)
		if (!ended) {
			return
		}
		const wasPulling = dragMode === 'pulling'
		dragMode = 'idle'
		touchId = -1
		if (!wasPulling) {
			clearPrewarm()
			return
		}
		cancelRaf()
		const finalY = pullY
		const threshold = options.getThreshold()
		if (e != null && e.type === 'touchend' && options.isEnabled() && Math.round(finalY) >= threshold) {
			clearCollapseTimer()
			pullY = threshold
			overThreshold = false
			applyTransform(threshold, true)
			clearCachedEls()
			options.onTriggerRefresh()
			if (!options.isRefreshing()) {
				collapse()
			}
		} else {
			collapse()
		}
	}

	function bind() : void {
		ensureWebScrollOverscroll()
		const el = resolveWebDomEl(options.getStageEl())
		if (el == null || el === boundStageEl) {
			return
		}
		unbind()
		boundStageEl = el
		el.addEventListener('touchstart', onTouchStart, { passive: true })
		el.addEventListener('touchmove', onTouchMove, { passive: false })
		el.addEventListener('touchend', onTouchEnd, { passive: true })
		el.addEventListener('touchcancel', onTouchEnd, { passive: true })
	}

	function unbind() : void {
		if (boundStageEl == null) {
			return
		}
		boundStageEl.removeEventListener('touchstart', onTouchStart)
		boundStageEl.removeEventListener('touchmove', onTouchMove)
		boundStageEl.removeEventListener('touchend', onTouchEnd)
		boundStageEl.removeEventListener('touchcancel', onTouchEnd)
		boundStageEl = null
	}

	function syncRefreshing(val : boolean) : void {
		if (val && options.isEnabled()) {
			clearCollapseTimer()
			if (pullY <= 0) {
				expandToThreshold()
			}
		} else {
			collapse()
		}
	}

	function syncThreshold(nextThreshold : number) : void {
		if (options.isRefreshing() && options.isEnabled()) {
			pullY = nextThreshold
			applyTransform(nextThreshold, true)
		}
	}

	function isPulling() : boolean {
		return dragMode === 'pulling' || pullY > 0
	}

	function destroy() : void {
		clearCollapseTimer()
		cancelRaf()
		clearCachedEls()
		unbind()
	}

	return {
		bind,
		unbind,
		resetImmediate,
		collapse,
		syncRefreshing,
		syncThreshold,
		isPulling,
		destroy
	}
	// #endif

	// #ifndef WEB
	return {
		bind: () => {},
		unbind: () => {},
		resetImmediate: () => {},
		collapse: () => {},
		syncRefreshing: () => {},
		syncThreshold: () => {},
		isPulling: () => false,
		destroy: () => {}
	}
	// #endif
}
