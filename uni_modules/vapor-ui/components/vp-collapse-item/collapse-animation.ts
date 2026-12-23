/**
 * vp-collapse-item 折叠面板高度动画控制器
 *
 * 将 WAAPI（`UniElement.animate`）关键帧驱动、CSS `height` 过渡双帧兜底、
 * 打断折返实时高度估算与跨端内容高度测量集中封装，与组件模板、表单/样式逻辑解耦：
 *   - App / Web 端优先使用 `UniElement.animate` 显式起止高度关键帧，消除首帧无过渡与双闪；
 *   - 小程序等端自动回退 CSS `height` 双帧过渡；
 *   - 展开完成后自动回写 `height: auto` 适配动态内容与嵌套折叠面板，并缓存实测高度供二次展开 0ms 起步。
 */

import { computed, nextTick, ref, type ComputedRef, type Ref } from 'vue'
import { measureElementRect, resolveWebDomNode } from '../../utils/dom-rect'
import {
	DEFAULT_COLLAPSE_DURATION,
	evaluateCollapseEase,
	normalizeCollapseHeight,
	type CollapsePanelPhase
} from '../vp-collapse/collapse-logic'

const PANEL_DURATION = DEFAULT_COLLAPSE_DURATION
const RETRY_DELAY = 16
const FINISH_BUFFER = 24
const MAX_MEASURE_RETRY = 2

export type CollapsePanelControllerOptions = {
	initialExpanded : boolean
	getPanelEl : () => any
	getInnerEl : () => any
	panelDomId : string
	innerDomId : string
	instance : any
	isExpanded : () => boolean
	isAnimated : () => boolean
	isLazyRender : () => boolean
	isDestroyOnClose : () => boolean
}

export type CollapsePanelController = {
	hasOpened : Ref<boolean>
	panelPhase : Ref<CollapsePanelPhase>
	panelHeight : Ref<string>
	panelDuration : Ref<number>
	useCssTransition : Ref<boolean>
	arrowExpanded : Ref<boolean>
	arrowReady : Ref<boolean>
	shouldMountBody : ComputedRef<boolean>
	startExpand : () => void
	startCollapse : () => void
	onMounted : () => void
	destroy : () => void
}

export function createCollapsePanelController(
	options : CollapsePanelControllerOptions
) : CollapsePanelController {
	/** 是否曾经展开过（供 lazyRender 首次展开挂载并保持状态） */
	const hasOpened = ref<boolean>(options.initialExpanded)
	/** 面板高度过渡状态机：初始展开直接 auto，避免首屏闪烁与高度为 0 问题 */
	const panelPhase = ref<CollapsePanelPhase>(options.initialExpanded ? 'open' : 'closed')
	const panelHeight = ref<string>(options.initialExpanded ? 'auto' : '0px')
	const panelDuration = ref<number>(0)
	/** 是否使用 CSS transition 驱动高度（小程序端或不支持 UniElement.animate 的环境自动启用） */
	const useCssTransition = ref<boolean>(false)
	// #ifdef MP
	useCssTransition.value = true
	// #endif
	/** 视觉箭头展开态：与面板高度过渡严格同帧启动，确保箭头与面板开合完全同步 */
	const arrowExpanded = ref<boolean>(options.initialExpanded)
	/** 挂载首帧后再启用箭头过渡，避免默认展开项首屏误播旋转动画 */
	const arrowReady = ref<boolean>(false)

	const shouldMountBody = computed<boolean>(() => {
		if (options.isDestroyOnClose()) {
			// 收起动画进行期间保留内容挂载，动画收尾后再卸载
			return options.isExpanded() || panelPhase.value != 'closed'
		}
		if (options.isLazyRender()) {
			return hasOpened.value || options.isExpanded()
		}
		return true
	})

	let animSeq : number = 0
	let lastMeasuredHeight : number = 0
	let activeAnimation : any = null
	let animStartTime : number = 0
	let animFromHeight : number = 0
	let animToHeight : number = 0
	let animTotalDuration : number = 0
	let frameTimer : number = 0
	let rafHandle : number = 0
	let rafHandle2 : number = 0
	let finishTimer : number = 0
	let cleanupAnimTimer : number = 0
	let arrowTimer : number = 0
	let unmounted : boolean = false

	function cancelFrameHandle(handle : number) : void {
		if (handle == 0) {
			return
		}
		// #ifndef MP-WEIXIN
		if (typeof cancelAnimationFrame == 'function') {
			cancelAnimationFrame(handle)
			return
		}
		// #endif
		clearTimeout(handle)
	}

	function cancelActiveAnimation() : void {
		if (cleanupAnimTimer != 0) {
			clearTimeout(cleanupAnimTimer)
			cleanupAnimTimer = 0
		}
		if (activeAnimation != null) {
			const prev = activeAnimation
			activeAnimation = null
			try {
				prev.onfinish = null
				prev.oncancel = null
				prev.cancel()
			} catch (_e) {}
		}
	}

	function clearPanelTimers() : void {
		if (frameTimer != 0) {
			clearTimeout(frameTimer)
			frameTimer = 0
		}
		if (rafHandle != 0) {
			cancelFrameHandle(rafHandle)
			rafHandle = 0
		}
		if (rafHandle2 != 0) {
			cancelFrameHandle(rafHandle2)
			rafHandle2 = 0
		}
		if (finishTimer != 0) {
			clearTimeout(finishTimer)
			finishTimer = 0
		}
		if (cleanupAnimTimer != 0) {
			clearTimeout(cleanupAnimTimer)
			cleanupAnimTimer = 0
		}
	}

	function getPanelAnimateNode() : any {
		// #ifdef MP
		return null
		// #endif
		const node = resolveWebDomNode(options.getPanelEl())
		if (node != null && typeof node.animate == 'function') {
			return node
		}
		return null
	}

	function estimateCurrentAnimatedHeight() : number {
		if (animTotalDuration <= 0 || animStartTime <= 0) {
			return normalizeCollapseHeight(animToHeight)
		}
		const elapsed = Math.max(0, Date.now() - animStartTime)
		const progress = Math.min(1, elapsed / animTotalDuration)
		const eased = evaluateCollapseEase(progress)
		return normalizeCollapseHeight(animFromHeight + (animToHeight - animFromHeight) * eased)
	}

	function playWaapiHeightAnimation(
		seq : number,
		fromHeight : number,
		toHeight : number,
		phase : 'expanding' | 'collapsing'
	) : boolean {
		const node = getPanelAnimateNode()
		if (node == null) {
			return false
		}
		cancelActiveAnimation()
		const safeFrom = normalizeCollapseHeight(fromHeight)
		const safeTo = normalizeCollapseHeight(toHeight)
		let anim : any = null
		try {
			anim = node.animate(
				{
					height: [`${safeFrom}px`, `${safeTo}px`]
				},
				{
					duration: PANEL_DURATION,
					easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
					fill: 'forwards'
				}
			)
		} catch (_e) {
			return false
		}
		if (anim == null) {
			return false
		}

		useCssTransition.value = false
		activeAnimation = anim
		animFromHeight = safeFrom
		animToHeight = safeTo
		animTotalDuration = PANEL_DURATION
		animStartTime = Date.now()
		arrowExpanded.value = phase == 'expanding'
		panelDuration.value = 0
		panelPhase.value = phase

		let settled = false
		const onDone = () => {
			if (settled || unmounted || seq != animSeq) {
				return
			}
			settled = true
			if (finishTimer != 0) {
				clearTimeout(finishTimer)
				finishTimer = 0
			}
			if (phase == 'expanding') {
				arrowExpanded.value = true
				panelDuration.value = 0
				panelHeight.value = 'auto'
				panelPhase.value = 'open'
			} else {
				arrowExpanded.value = false
				panelDuration.value = 0
				panelHeight.value = '0px'
				panelPhase.value = 'closed'
			}
			const finishedAnim = anim
			nextTick(() => {
				if (unmounted || seq != animSeq) {
					return
				}
				cleanupAnimTimer = setTimeout(() => {
					cleanupAnimTimer = 0
					if (activeAnimation == finishedAnim) {
						activeAnimation = null
					}
					try {
						finishedAnim.onfinish = null
						finishedAnim.oncancel = null
						finishedAnim.cancel()
					} catch (_e) {}
				}, RETRY_DELAY)
			})
		}

		try {
			anim.onfinish = () => {
				onDone()
			}
		} catch (_e) {}

		finishTimer = setTimeout(() => {
			finishTimer = 0
			onDone()
		}, PANEL_DURATION + FINISH_BUFFER)

		return true
	}

	/**
	 * 双帧调度：确保起始像素高度与 transition-duration 至少经历一次完整绘制提交，
	 * 彻底避免单次 rAF 落在当帧绘制之前导致起始值与目标值被合并、偶发无动画的问题。
	 */
	function scheduleAfterPaint(callback : () => void) : void {
		// #ifdef MP-WEIXIN
		rafHandle = setTimeout(() => {
			rafHandle = 0
			rafHandle2 = setTimeout(() => {
				rafHandle2 = 0
				callback()
			}, RETRY_DELAY)
		}, RETRY_DELAY)
		// #endif
		// #ifndef MP-WEIXIN
		if (typeof requestAnimationFrame == 'function') {
			rafHandle = requestAnimationFrame(() => {
				rafHandle = 0
				rafHandle2 = requestAnimationFrame(() => {
					rafHandle2 = 0
					callback()
				})
			})
		} else {
			rafHandle = setTimeout(() => {
				rafHandle = 0
				rafHandle2 = setTimeout(() => {
					rafHandle2 = 0
					callback()
				}, RETRY_DELAY)
			}, RETRY_DELAY)
		}
		// #endif
	}

	function forceWebReflow() : void {
		// #ifdef WEB
		const domNode = resolveWebDomNode(options.getPanelEl())
		if (domNode != null) {
			void domNode.offsetHeight
		}
		// #endif
	}

	function measureHeight(
		elRef : any,
		domId : string,
		useScrollFallback : boolean,
		callback : (height : number) => void
	) : void {
		measureElementRect(
			{
				el: elRef,
				instance: options.instance,
				selector: '#' + domId,
				useScrollHeightFallback: useScrollFallback
			},
			(rect) => {
				callback(normalizeCollapseHeight(rect != null ? rect.height : 0))
			}
		)
	}

	function finishExpand(seq : number) : void {
		if (unmounted || seq != animSeq) {
			return
		}
		cancelActiveAnimation()
		arrowExpanded.value = true
		panelDuration.value = 0
		panelHeight.value = 'auto'
		panelPhase.value = 'open'
	}

	function finishCollapse(seq : number) : void {
		if (unmounted || seq != animSeq) {
			return
		}
		cancelActiveAnimation()
		arrowExpanded.value = false
		// CSS 过渡兜底路径保持 transition-duration 预热就位；WAAPI 路径保持 0ms 避免双重动画干扰
		panelDuration.value = useCssTransition.value && options.isAnimated() ? PANEL_DURATION : 0
		panelHeight.value = '0px'
		panelPhase.value = 'closed'
	}

	function applyExpandTransition(seq : number, targetHeight : number, fromHeight : number = 0) : void {
		if (unmounted || seq != animSeq) {
			return
		}
		if (targetHeight <= 0) {
			finishExpand(seq)
			return
		}
		lastMeasuredHeight = targetHeight
		if (playWaapiHeightAnimation(seq, fromHeight, targetHeight, 'expanding')) {
			return
		}
		useCssTransition.value = true
		arrowExpanded.value = true
		panelDuration.value = PANEL_DURATION
		panelHeight.value = `${targetHeight}px`
		panelPhase.value = 'expanding'
		finishTimer = setTimeout(() => {
			finishTimer = 0
			finishExpand(seq)
		}, PANEL_DURATION + FINISH_BUFFER)
	}

	/** 同步展开后静默校验最新内容高度，适配收起期间动态内容或屏幕旋转导致的高度变化 */
	function verifyExpandedHeight(seq : number, predictedHeight : number) : void {
		measureHeight(options.getInnerEl(), options.innerDomId, true, (latestH : number) => {
			if (unmounted || seq != animSeq || panelPhase.value != 'expanding') {
				return
			}
			if (latestH <= 0) {
				finishExpand(seq)
				return
			}
			lastMeasuredHeight = latestH
			if (Math.abs(latestH - predictedHeight) > 0.5) {
				if (activeAnimation != null) {
					const curH = estimateCurrentAnimatedHeight()
					playWaapiHeightAnimation(seq, curH, latestH, 'expanding')
				} else {
					panelHeight.value = `${latestH}px`
				}
			}
		})
	}

	function measureAndExpand(seq : number, attempt : number, needStartFrame : boolean) : void {
		if (unmounted || seq != animSeq) {
			return
		}
		measureHeight(options.getInnerEl(), options.innerDomId, true, (h : number) => {
			if (unmounted || seq != animSeq) {
				return
			}
			if (h <= 0 && attempt < MAX_MEASURE_RETRY) {
				frameTimer = setTimeout(() => {
					frameTimer = 0
					measureAndExpand(seq, attempt + 1, needStartFrame)
				}, RETRY_DELAY)
				return
			}
			if (h <= 0) {
				finishExpand(seq)
				return
			}
			// 支持 WAAPI 时显式指定 0px -> h 关键帧，无需等待跨帧锁帧，0ms 立刻开播
			if (getPanelAnimateNode() != null) {
				applyExpandTransition(seq, h, 0)
				return
			}
			if (needStartFrame) {
				// CSS 过渡兜底：预先就位 transition-duration，再跨过一次真实绘制帧仅修改 height，避免跨端同帧合并丢动画
				useCssTransition.value = true
				panelDuration.value = PANEL_DURATION
				nextTick(() => {
					if (unmounted || seq != animSeq) {
						return
					}
					forceWebReflow()
					scheduleAfterPaint(() => {
						applyExpandTransition(seq, h, 0)
					})
				})
				return
			}
			applyExpandTransition(seq, h, 0)
		})
	}

	function startExpand() : void {
		animSeq++
		const seq = animSeq
		clearPanelTimers()
		const wasMounted = shouldMountBody.value
		hasOpened.value = true

		if (!options.isAnimated()) {
			finishExpand(seq)
			return
		}

		if (panelPhase.value == 'open') {
			arrowExpanded.value = true
			return
		}

		// 收起准备帧尚未真正收缩，直接取消收起回到自适应高度
		if (panelPhase.value == 'leaving-prep') {
			finishExpand(seq)
			return
		}

		// 收起中途被打断：估算当前实时高度 0ms 反向平滑展开，后台静默校验最新高度
		if (panelPhase.value == 'collapsing') {
			const curH = activeAnimation != null ? estimateCurrentAnimatedHeight() : 0
			if (lastMeasuredHeight > 0) {
				applyExpandTransition(seq, lastMeasuredHeight, curH)
				verifyExpandedHeight(seq, lastMeasuredHeight)
				return
			}
			measureAndExpand(seq, 0, false)
			return
		}

		// 已挂载且处于 closed（height: 0px 稳态）并有缓存高度时：0ms 同步启动，彻底消除起手延迟
		if (wasMounted && panelPhase.value == 'closed' && lastMeasuredHeight > 0) {
			applyExpandTransition(seq, lastMeasuredHeight, 0)
			verifyExpandedHeight(seq, lastMeasuredHeight)
			return
		}

		cancelActiveAnimation()
		panelDuration.value = 0
		panelHeight.value = '0px'
		panelPhase.value = 'entering'

		nextTick(() => {
			measureAndExpand(seq, 0, true)
		})
	}

	function runCollapseFromHeight(seq : number, currentHeight : number) : void {
		if (unmounted || seq != animSeq) {
			return
		}
		if (currentHeight <= 0) {
			finishCollapse(seq)
			return
		}

		lastMeasuredHeight = currentHeight
		// App / Web 优先通过 UniElement.animate 显式指定 currentHeight -> 0px 关键帧，彻底消除首屏 height: auto 首次收起丢动画问题
		if (playWaapiHeightAnimation(seq, currentHeight, 0, 'collapsing')) {
			return
		}

		// 小程序等不支持 WAAPI forwards 的端走 CSS transition 双帧锁高兜底
		useCssTransition.value = true
		panelDuration.value = PANEL_DURATION
		panelHeight.value = `${currentHeight}px`
		panelPhase.value = 'leaving-prep'

		nextTick(() => {
			if (unmounted || seq != animSeq) {
				return
			}
			forceWebReflow()
			scheduleAfterPaint(() => {
				if (unmounted || seq != animSeq) {
					return
				}
				arrowExpanded.value = false
				panelDuration.value = PANEL_DURATION
				panelHeight.value = '0px'
				panelPhase.value = 'collapsing'
				finishTimer = setTimeout(() => {
					finishTimer = 0
					finishCollapse(seq)
				}, PANEL_DURATION + FINISH_BUFFER)
			})
		})
	}

	function startCollapse() : void {
		animSeq++
		const seq = animSeq
		clearPanelTimers()

		if (!options.isAnimated()) {
			finishCollapse(seq)
			return
		}

		if (panelPhase.value == 'closed' || panelPhase.value == 'entering') {
			finishCollapse(seq)
			return
		}

		// 展开中途被打断：直接从当前实时高度反向收起到 0px
		if (panelPhase.value == 'expanding') {
			if (activeAnimation != null) {
				const curH = estimateCurrentAnimatedHeight()
				if (curH <= 0) {
					finishCollapse(seq)
					return
				}
				if (playWaapiHeightAnimation(seq, curH, 0, 'collapsing')) {
					return
				}
			}
			useCssTransition.value = true
			arrowExpanded.value = false
			panelDuration.value = PANEL_DURATION
			panelHeight.value = '0px'
			panelPhase.value = 'collapsing'
			finishTimer = setTimeout(() => {
				finishTimer = 0
				finishCollapse(seq)
			}, PANEL_DURATION + FINISH_BUFFER)
			return
		}

		measureHeight(options.getPanelEl(), options.panelDomId, false, (panelH : number) => {
			if (unmounted || seq != animSeq) {
				return
			}
			if (panelH > 0) {
				runCollapseFromHeight(seq, panelH)
				return
			}
			measureHeight(options.getInnerEl(), options.innerDomId, true, (innerH : number) => {
				runCollapseFromHeight(seq, innerH > 0 ? innerH : lastMeasuredHeight)
			})
		})
	}

	function onMounted() : void {
		nextTick(() => {
			arrowTimer = setTimeout(() => {
				arrowTimer = 0
				if (!unmounted) {
					arrowReady.value = true
					// 首屏渲染稳定后，仅为走 CSS 过渡的常驻 closed 态面板预热 transition-duration
					if (useCssTransition.value && panelPhase.value == 'closed' && options.isAnimated()) {
						panelDuration.value = PANEL_DURATION
					}
				}
			}, RETRY_DELAY)
			// 非懒渲染且默认收起时预测量一次高度，使首次点击也能 0ms 同步起步
			if (!options.isLazyRender() && !options.isExpanded()) {
				measureHeight(options.getInnerEl(), options.innerDomId, true, (h : number) => {
					if (!unmounted && h > 0) {
						lastMeasuredHeight = h
					}
				})
			}
		})
	}

	function destroy() : void {
		unmounted = true
		animSeq++
		clearPanelTimers()
		cancelActiveAnimation()
		if (arrowTimer != 0) {
			clearTimeout(arrowTimer)
			arrowTimer = 0
		}
	}

	return {
		hasOpened,
		panelPhase,
		panelHeight,
		panelDuration,
		useCssTransition,
		arrowExpanded,
		arrowReady,
		shouldMountBody,
		startExpand,
		startCollapse,
		onMounted,
		destroy
	}
}
