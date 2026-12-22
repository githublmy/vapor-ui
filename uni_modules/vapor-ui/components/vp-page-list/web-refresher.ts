/**
 * vp-page-list Web 端自定义下拉刷新手势引擎
 *
 * 采用指数阻尼曲线与 GPU 合成层 transform（translate3d），
 * 全程绕过 Vue 响应式逐帧重渲染，实现零 Layout / 零 Paint 流畅跟手与弹性回弹。
 */

import { computed, watch } from 'vue'
import type { ComputedRef, Ref } from 'vue'
import { findTouchById } from '../../utils/pointer-drag'

/** Web 端指数阻尼初始跟手斜率：起步轻快跟手，随距离无穷阶平滑增强阻力 */
const WEB_PULL_SLOPE : number = 0.85
/** 紧极限（maxDrag 接近 threshold）时的有限到达归一化系数 */
const WEB_PULL_TIGHT_REACH : number = 1 - Math.exp(-2.2)
const WEB_TRANSITION_TIMING : string = '0.28s cubic-bezier(0.22, 1, 0.36, 1)'
const WEB_COLLAPSE_DURATION : number = 300

export type UseWebRefresherOptions = {
	stageRef : Ref<any>
	listRef : Ref<any>
	refresherRef : Ref<any>
	refresherInnerRef : Ref<any>
	enabled : ComputedRef<boolean>
	refreshing : Ref<boolean>
	threshold : ComputedRef<number>
	maxDrag : ComputedRef<number>
	background : () => string
	hasCustomSlot : () => boolean
	getCurrentTop : () => number
	isUnmounted : () => boolean
	onPullDistance : (distance : number) => void
	onTriggerRefresh : () => void
}

export type UseWebRefresherReturn = {
	baseStyle : ComputedRef<Record<string, string>>
	innerBaseStyle : ComputedRef<Record<string, string>>
	isPulling : () => boolean
	bind : () => void
	unbind : () => void
	collapse : () => void
	resetImmediate : () => void
	dispose : () => void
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

export function useWebRefresher(options : UseWebRefresherOptions) : UseWebRefresherReturn {
	let webPullY : number = 0
	/** 手势状态：idle 空闲 / pending 判定方向 / pulling 阻尼下拉中 / scrolling 原生滚动 / ignored 横向忽略 */
	let webDragMode : string = 'idle'
	let webTouchId : number = -1
	let webStartX : number = 0
	let webStartY : number = 0
	let webPullStartY : number = 0
	let webCollapseTimer : number = 0
	let webPullRafId : number = 0
	let webExpandRafId : number = 0
	let webOverThreshold : boolean = false
	let webBoundStageEl : any = null
	let webPullListEl : any = null
	let webPullWrapEl : any = null
	let webPullInnerEl : any = null

	function getWebScrollContainer() : any {
		const rootEl = resolveWebDomEl(options.listRef.value)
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

	function ensureWebScrollOverscroll() : void {
		const container = getWebScrollContainer()
		if (container != null && container.style != null && container.style.overscrollBehaviorY != 'contain') {
			container.style.overscrollBehaviorY = 'contain'
		}
	}

	function getWebScrollTop() : number {
		const container = getWebScrollContainer()
		if (container != null && typeof container.scrollTop == 'number' && Number.isFinite(container.scrollTop)) {
			return container.scrollTop as number
		}
		return options.getCurrentTop()
	}

	function calcWebDampedDistance(rawDy : number) : number {
		if (rawDy <= 0) {
			return 0
		}
		const threshold = options.threshold.value
		const maxDrag = options.maxDrag.value
		if (maxDrag > threshold + 4) {
			return maxDrag * (1 - Math.exp(-(WEB_PULL_SLOPE * rawDy) / maxDrag))
		}
		const v = (maxDrag * (1 - Math.exp(-(WEB_PULL_SLOPE * rawDy) / maxDrag))) / WEB_PULL_TIGHT_REACH
		return v > maxDrag ? maxDrag : v
	}

	function clearWebCollapseTimer() : void {
		if (webCollapseTimer != 0) {
			clearTimeout(webCollapseTimer)
			webCollapseTimer = 0
		}
	}

	function cancelWebRaf() : void {
		if (webPullRafId != 0 && typeof cancelAnimationFrame == 'function') {
			cancelAnimationFrame(webPullRafId)
		}
		webPullRafId = 0
		if (webExpandRafId != 0 && typeof cancelAnimationFrame == 'function') {
			cancelAnimationFrame(webExpandRafId)
		}
		webExpandRafId = 0
	}

	function clearWebCachedEls() : void {
		webPullListEl = null
		webPullWrapEl = null
		webPullInnerEl = null
	}

	function setWillChange(els : any[], value : string) : void {
		for (let i = 0; i < els.length; i++) {
			const el = els[i]
			if (el != null && el.style != null) {
				el.style.willChange = value
			}
		}
	}

	function clearWebPrewarm() : void {
		if (webPullY <= 0 && !options.refreshing.value) {
			setWillChange([webPullListEl, webPullWrapEl, webPullInnerEl], '')
		}
		clearWebCachedEls()
	}

	function applyWebPullTransform(y : number, animate : boolean) : void {
		const listEl = webPullListEl != null ? webPullListEl : resolveWebDomEl(options.listRef.value)
		const wrapEl = webPullWrapEl != null ? webPullWrapEl : resolveWebDomEl(options.refresherRef.value)
		const innerEl = webPullInnerEl != null ? webPullInnerEl : resolveWebDomEl(options.refresherInnerRef.value)
		const threshold = options.threshold.value
		const maxDrag = options.maxDrag.value
		const safeY = y > 0 ? Math.round(y * 100) / 100 : 0
		const transition = animate ? 'transform ' + WEB_TRANSITION_TIMING : 'none'
		if (listEl != null && listEl.style != null) {
			listEl.style.willChange = 'transform'
			listEl.style.transition = transition
			listEl.style.transform = 'translate3d(0, ' + safeY.toString() + 'px, 0)'
		}
		if (wrapEl != null && wrapEl.style != null) {
			const wrapY = Math.round((safeY - maxDrag) * 100) / 100
			wrapEl.style.visibility = 'visible'
			wrapEl.style.willChange = 'transform'
			wrapEl.style.transition = transition
			wrapEl.style.transform = 'translate3d(0, ' + wrapY.toString() + 'px, 0)'
		}
		if (innerEl != null && innerEl.style != null) {
			const over = safeY - threshold
			const innerY = over > 0 ? Math.round((-over * 0.5) * 100) / 100 : 0
			innerEl.style.willChange = 'transform'
			innerEl.style.transition = transition
			innerEl.style.transform = 'translate3d(0, ' + innerY.toString() + 'px, 0)'
		}
	}

	function releaseWebPullStyles() : void {
		const listEl = resolveWebDomEl(options.listRef.value)
		const wrapEl = resolveWebDomEl(options.refresherRef.value)
		const innerEl = resolveWebDomEl(options.refresherInnerRef.value)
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

	let lastReportedDistance : number = 0

	function flushWebPullFrame() : void {
		webPullRafId = 0
		if (options.isUnmounted() || webDragMode !== 'pulling') {
			return
		}
		applyWebPullTransform(webPullY, false)
		const rounded = Math.round(webPullY)
		const threshold = options.threshold.value
		if (options.hasCustomSlot()) {
			if (lastReportedDistance !== rounded) {
				lastReportedDistance = rounded
				options.onPullDistance(rounded)
			}
		} else {
			const nextOver = rounded >= threshold
			if (nextOver !== webOverThreshold) {
				webOverThreshold = nextOver
				lastReportedDistance = nextOver ? threshold : 0
				options.onPullDistance(lastReportedDistance)
			}
		}
	}

	function scheduleWebPullRender() : void {
		if (webPullRafId != 0) {
			return
		}
		if (typeof requestAnimationFrame == 'function') {
			webPullRafId = requestAnimationFrame(flushWebPullFrame)
		} else {
			flushWebPullFrame()
		}
	}

	function resetImmediate() : void {
		clearWebCollapseTimer()
		cancelWebRaf()
		clearWebCachedEls()
		webDragMode = 'idle'
		webTouchId = -1
		webPullY = 0
		webOverThreshold = false
		lastReportedDistance = 0
		options.onPullDistance(0)
		releaseWebPullStyles()
	}

	function expandToThreshold() : void {
		clearWebCollapseTimer()
		cancelWebRaf()
		applyWebPullTransform(0, false)
		if (typeof requestAnimationFrame == 'function') {
			webExpandRafId = requestAnimationFrame(() => {
				webExpandRafId = requestAnimationFrame(() => {
					webExpandRafId = 0
					if (!options.isUnmounted() && options.refreshing.value && options.enabled.value) {
						webPullY = options.threshold.value
						applyWebPullTransform(webPullY, true)
					}
				})
			})
		} else {
			webPullY = options.threshold.value
			applyWebPullTransform(webPullY, true)
		}
	}

	function collapse() : void {
		clearWebCollapseTimer()
		cancelWebRaf()
		webDragMode = 'idle'
		webTouchId = -1
		webOverThreshold = false
		lastReportedDistance = 0
		options.onPullDistance(0)
		const hadOffset = webPullY > 0
		webPullY = 0
		if (!hadOffset) {
			clearWebCachedEls()
			releaseWebPullStyles()
			return
		}
		applyWebPullTransform(0, true)
		clearWebCachedEls()
		webCollapseTimer = setTimeout(() => {
			webCollapseTimer = 0
			if (!options.isUnmounted() && !options.refreshing.value && webDragMode !== 'pulling' && webPullY <= 0) {
				releaseWebPullStyles()
			}
		}, WEB_COLLAPSE_DURATION)
	}

	function onWebTouchStart(e : any) : void {
		if (!options.enabled.value || options.refreshing.value || e == null || e.touches == null || e.touches.length !== 1) {
			return
		}
		ensureWebScrollOverscroll()
		const touch = e.touches[0]
		webTouchId = touch.identifier
		webStartX = touch.clientX
		webStartY = touch.clientY
		webPullStartY = touch.clientY
		webDragMode = 'pending'
		if (getWebScrollTop() <= 1) {
			webPullListEl = resolveWebDomEl(options.listRef.value)
			webPullWrapEl = resolveWebDomEl(options.refresherRef.value)
			webPullInnerEl = resolveWebDomEl(options.refresherInnerRef.value)
			setWillChange([webPullListEl, webPullWrapEl, webPullInnerEl], 'transform')
		}
	}

	function onWebTouchMove(e : any) : void {
		if (webDragMode === 'idle' || webDragMode === 'ignored' || webDragMode === 'scrolling') {
			return
		}
		if (!options.enabled.value || options.refreshing.value) {
			resetImmediate()
			return
		}
		const touch = findTouchById(e != null ? e.touches : null, webTouchId)
		if (touch == null) {
			return
		}
		if (webDragMode === 'pending') {
			const dx = touch.clientX - webStartX
			const dy = touch.clientY - webStartY
			if (Math.abs(dx) < 4 && Math.abs(dy) < 4) {
				return
			}
			if (Math.abs(dx) > Math.abs(dy)) {
				webDragMode = 'ignored'
				clearWebPrewarm()
				return
			}
			if (dy <= 0 || getWebScrollTop() > 1) {
				webDragMode = 'scrolling'
				clearWebPrewarm()
				return
			}
			clearWebCollapseTimer()
			cancelWebRaf()
			webDragMode = 'pulling'
			webOverThreshold = false
			webPullStartY = webStartY + 4
			if (webPullListEl == null) webPullListEl = resolveWebDomEl(options.listRef.value)
			if (webPullWrapEl == null) webPullWrapEl = resolveWebDomEl(options.refresherRef.value)
			if (webPullInnerEl == null) webPullInnerEl = resolveWebDomEl(options.refresherInnerRef.value)
		}
		if (webDragMode === 'pulling') {
			const rawDy = touch.clientY - webPullStartY
			if (e.cancelable) {
				e.preventDefault()
			}
			e.stopPropagation()
			webPullY = rawDy > 0 ? calcWebDampedDistance(rawDy) : 0
			scheduleWebPullRender()
		}
	}

	function onWebTouchEnd(e : any) : void {
		if (webDragMode === 'idle') {
			return
		}
		const ended = findTouchById(e != null ? e.changedTouches : null, webTouchId) != null
			|| (e != null && e.touches != null && e.touches.length === 0)
		if (!ended) {
			return
		}
		const wasPulling = webDragMode === 'pulling'
		webDragMode = 'idle'
		webTouchId = -1
		if (!wasPulling) {
			clearWebPrewarm()
			return
		}
		cancelWebRaf()
		const finalY = webPullY
		const threshold = options.threshold.value
		if (e != null && e.type === 'touchend' && options.enabled.value && Math.round(finalY) >= threshold) {
			clearWebCollapseTimer()
			webPullY = threshold
			webOverThreshold = false
			applyWebPullTransform(threshold, true)
			clearWebCachedEls()
			options.onTriggerRefresh()
			if (!options.refreshing.value) {
				collapse()
			}
		} else {
			collapse()
		}
	}

	function unbind() : void {
		if (webBoundStageEl == null) {
			return
		}
		webBoundStageEl.removeEventListener('touchstart', onWebTouchStart)
		webBoundStageEl.removeEventListener('touchmove', onWebTouchMove)
		webBoundStageEl.removeEventListener('touchend', onWebTouchEnd)
		webBoundStageEl.removeEventListener('touchcancel', onWebTouchEnd)
		webBoundStageEl = null
	}

	function bind() : void {
		ensureWebScrollOverscroll()
		const el = resolveWebDomEl(options.stageRef.value)
		if (el == null || el === webBoundStageEl) {
			return
		}
		unbind()
		webBoundStageEl = el
		el.addEventListener('touchstart', onWebTouchStart, { passive: true })
		el.addEventListener('touchmove', onWebTouchMove, { passive: false })
		el.addEventListener('touchend', onWebTouchEnd, { passive: true })
		el.addEventListener('touchcancel', onWebTouchEnd, { passive: true })
	}

	function dispose() : void {
		clearWebCollapseTimer()
		cancelWebRaf()
		clearWebCachedEls()
		unbind()
	}

	const baseStyle = computed<Record<string, string>>(() => ({
		height: options.maxDrag.value.toString() + 'px',
		backgroundColor: options.background()
	}))

	const innerBaseStyle = computed<Record<string, string>>(() => ({
		height: options.threshold.value.toString() + 'px'
	}))

	watch(options.refreshing, (val : boolean) => {
		if (val && options.enabled.value) {
			clearWebCollapseTimer()
			if (webPullY <= 0) {
				expandToThreshold()
			}
		} else {
			collapse()
		}
	})

	watch(options.threshold, (nextThreshold : number) => {
		if (options.refreshing.value && options.enabled.value) {
			webPullY = nextThreshold
			applyWebPullTransform(nextThreshold, true)
		}
	})

	return {
		baseStyle,
		innerBaseStyle,
		isPulling: () => webDragMode === 'pulling' || webPullY > 0,
		bind,
		unbind,
		collapse,
		resetImmediate,
		dispose
	}
}
