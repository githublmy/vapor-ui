/**
 * vp-image-preview 跨端手势与 Web 鼠标/滚轮/键盘交互引擎
 *
 * 支持：单指滑页、放大平移、边缘无缝切图、双指中心捏合缩放、
 * 1x 下拉跟手缩小关闭、单双击定点放大/还原、长按、Web 鼠标拖拽、滚轮缩放与快捷键。
 */

import type { ComputedRef, Ref } from 'vue'
import { roundPx } from '../../utils/style'
import {
	createTouchMouseGuard,
	findTouchById,
	readPointerPoint,
	useWebMouseDrag
} from '../../utils/pointer-drag'
import type {
	ImagePreviewActionPayload,
	ImagePreviewClosePayload,
	NormalizedImagePreviewItem
} from '../../utils/image-preview'
import {
	PREVIEW_DISMISS_THRESHOLD,
	applyRubberBand,
	clampPanOffset,
	computeFocalZoomTransform,
	computePinchMetrics,
	computeSwipeDismissState,
	shouldCommitSlideChange,
	shouldCommitSwipeDismiss
} from './image-preview-logic'
import type { ImagePreviewNavAvailability, ImagePreviewZoomBounds } from './image-preview-logic'

type GestureMode = 'idle' | 'pending' | 'pan' | 'swipe' | 'dismiss' | 'pinch'

export type UseImagePreviewGestureOptions = {
	effectiveVisible : ComputedRef<boolean>
	items : ComputedRef<NormalizedImagePreviewItem[]>
	innerCurrent : Ref<number>
	currentItem : ComputedRef<NormalizedImagePreviewItem | null>
	viewport : Ref<{ width : number; height : number }>
	navAvailability : ComputedRef<ImagePreviewNavAvailability>
	zoomBounds : ComputedRef<ImagePreviewZoomBounds>
	effectiveSwipeToClose : ComputedRef<boolean>
	effectiveDoubleTapZoom : ComputedRef<boolean>
	effectiveCloseOnClickImage : ComputedRef<boolean>
	effectiveRotatable : ComputedRef<boolean>
	getCloseOnEsc : () => boolean

	scale : Ref<number>
	offsetX : Ref<number>
	offsetY : Ref<number>
	rotate : Ref<number>
	zoomAnimating : Ref<boolean>
	trackOffsetX : Ref<number>
	trackAnimating : Ref<boolean>
	dismissX : Ref<number>
	dismissY : Ref<number>
	dismissScale : Ref<number>
	dismissAnimating : Ref<boolean>
	backdropOpacity : Ref<number>
	backdropAnimating : Ref<boolean>
	isDismissDragging : Ref<boolean>
	chromeHidden : Ref<boolean>

	getCurrentDisplayedSize : () => { width : number; height : number }
	getCurrentPanBounds : (targetScale? : number, targetRotate? : number) => { maxX : number; maxY : number }
	getBaseScale : () => number
	setScale : (target : number, focalX? : number, focalY? : number, animate? : boolean) => void
	notifyScale : (nextScale : number) => void
	clearSlideTimer : () => void
	commitSlideStep : (dir : -1 | 1) => void
	prev : () => void
	next : () => void
	zoomIn : () => void
	zoomOut : () => void
	rotateRight : () => void
	resetTransform : () => void
	requestClose : (source : ImagePreviewClosePayload['source']) => void
	onClickItem : (payload : ImagePreviewActionPayload) => void
	onLongpressItem : (payload : ImagePreviewActionPayload) => void
}

export function useImagePreviewGesture(options : UseImagePreviewGestureOptions) {
	const touchGuard = createTouchMouseGuard(500)
	let gestureMode : GestureMode = 'idle'
	let activeTouchId : number | null = null
	let startX = 0
	let startY = 0
	let lastX = 0
	let lastY = 0
	let startTime = 0
	let lastTime = 0
	let startOffsetX = 0
	let startOffsetY = 0
	let vx = 0
	let vy = 0
	let movedDistance = 0
	let longpressFired = false

	// 双指缩放状态
	let pinchStartDist = 1
	let pinchStartMidX = 0
	let pinchStartMidY = 0
	let pinchStartScale = 1
	let pinchStartX = 0
	let pinchStartY = 0
	let pinchNeedsClamp = false

	// 单双击与长按定时器
	let lastTapTime = 0
	let lastTapX = 0
	let lastTapY = 0
	let singleTapTimer : number = 0
	let longpressTimer : number = 0

	// #ifdef WEB
	let keydownBound : boolean = false
	// #endif

	function clearGestureTimers() : void {
		if (singleTapTimer != 0) {
			clearTimeout(singleTapTimer)
			singleTapTimer = 0
		}
		if (longpressTimer != 0) {
			clearTimeout(longpressTimer)
			longpressTimer = 0
		}
	}

	function clearLongpressTimer() : void {
		if (longpressTimer != 0) {
			clearTimeout(longpressTimer)
			longpressTimer = 0
		}
	}

	function resetPinchClamp() : void {
		pinchNeedsClamp = false
	}

	function beginPinch(p1 : { x : number; y : number }, p2 : { x : number; y : number }) : void {
		clearGestureTimers()
		gestureMode = 'pinch'
		pinchNeedsClamp = true
		options.zoomAnimating.value = false
		options.trackAnimating.value = false
		options.dismissAnimating.value = false
		options.backdropAnimating.value = false
		options.isDismissDragging.value = false
		const m = computePinchMetrics(p1, p2)
		pinchStartDist = Math.max(10, m.distance)
		pinchStartMidX = m.midX
		pinchStartMidY = m.midY
		pinchStartScale = options.scale.value
		pinchStartX = options.offsetX.value
		pinchStartY = options.offsetY.value
	}

	function beginSinglePointer(x : number, y : number, touchId : number | null) : void {
		options.clearSlideTimer()
		clearLongpressTimer()
		activeTouchId = touchId
		gestureMode = 'pending'
		startX = x
		startY = y
		lastX = x
		lastY = y
		startTime = Date.now()
		lastTime = startTime
		startOffsetX = options.offsetX.value
		startOffsetY = options.offsetY.value
		vx = 0
		vy = 0
		movedDistance = 0
		longpressFired = false
		options.zoomAnimating.value = false
		options.trackAnimating.value = false
		options.dismissAnimating.value = false
		options.backdropAnimating.value = false

		longpressTimer = setTimeout(() => {
			longpressTimer = 0
			if (gestureMode != 'pending' || movedDistance > 10) return
			const item = options.currentItem.value
			if (item == null) return
			longpressFired = true
			options.onLongpressItem({ index: options.innerCurrent.value, item })
		}, 500)
	}

	function moveSinglePointer(x : number, y : number) : void {
		if (gestureMode == 'idle' || gestureMode == 'pinch' || longpressFired) return
		const now = Date.now()
		const dt = Math.max(1, now - lastTime)
		vx = (x - lastX) / dt
		vy = (y - lastY) / dt
		lastX = x
		lastY = y
		lastTime = now

		const dx = x - startX
		const dy = y - startY
		movedDistance = Math.max(movedDistance, Math.sqrt(dx * dx + dy * dy))

		if (gestureMode == 'pending') {
			if (movedDistance < 8) {
				return
			}
			clearLongpressTimer()
			const panBounds = options.getCurrentPanBounds()
			const isHorizontal = Math.abs(dx) >= Math.abs(dy)
			if (
				options.scale.value > options.getBaseScale() + 0.02 ||
				(isHorizontal && panBounds.maxX > 1) ||
				(!isHorizontal && panBounds.maxY > 1)
			) {
				gestureMode = 'pan'
			} else if (isHorizontal) {
				gestureMode = 'swipe'
			} else if (options.effectiveSwipeToClose.value) {
				gestureMode = 'dismiss'
				options.isDismissDragging.value = true
			} else {
				gestureMode = 'swipe'
			}
		}

		if (gestureMode == 'swipe') {
			const nav = options.navAvailability.value
			if ((dx > 0 && !nav.hasPrev) || (dx < 0 && !nav.hasNext)) {
				options.trackOffsetX.value = applyRubberBand(dx, 0, 0.32)
			} else {
				options.trackOffsetX.value = roundPx(dx)
			}
			return
		}

		if (gestureMode == 'dismiss') {
			options.dismissX.value = roundPx(dx * 0.45)
			options.dismissY.value = roundPx(dy)
			const state = computeSwipeDismissState(dy, options.viewport.value.height)
			options.dismissScale.value = state.scale
			options.backdropOpacity.value = state.backdropOpacity
			return
		}

		if (gestureMode == 'pan') {
			const bounds = options.getCurrentPanBounds()
			const nav = options.navAvailability.value
			const rawX = startOffsetX + dx
			const rawY = startOffsetY + dy

			// 仅纵向可滚动（如竖图放大后宽仍未超出视口）且以纵向拖拽为主时，锁定水平轨道防画面左右晃动
			const lockHorizontalTrack = bounds.maxX == 0 && Math.abs(dy) > Math.abs(dx)
			if (lockHorizontalTrack) {
				options.offsetX.value = 0
				options.trackOffsetX.value = 0
			} else if (rawX > bounds.maxX) {
				const overflow = rawX - bounds.maxX
				options.offsetX.value = bounds.maxX
				options.trackOffsetX.value = nav.hasPrev ? roundPx(overflow) : applyRubberBand(overflow, 0, 0.3)
			} else if (rawX < -bounds.maxX) {
				const overflow = rawX + bounds.maxX
				options.offsetX.value = -bounds.maxX
				options.trackOffsetX.value = nav.hasNext ? roundPx(overflow) : applyRubberBand(overflow, 0, 0.3)
			} else {
				options.offsetX.value = roundPx(rawX)
				options.trackOffsetX.value = 0
			}

			options.offsetY.value = applyRubberBand(rawY, bounds.maxY, 0.32)
		}
	}

	function handleTapAt(x : number, y : number) : void {
		const now = Date.now()
		const isDouble =
			options.effectiveDoubleTapZoom.value &&
			lastTapTime > 0 &&
			now - lastTapTime < 280 &&
			Math.hypot(x - lastTapX, y - lastTapY) < 28

		if (isDouble) {
			if (singleTapTimer != 0) {
				clearTimeout(singleTapTimer)
				singleTapTimer = 0
			}
			lastTapTime = 0
			const base = options.getBaseScale()
			if (options.scale.value > base + 0.05) {
				options.setScale(base, x, y, true)
			} else {
				options.setScale(options.zoomBounds.value.doubleTapScale, x, y, true)
			}
			return
		}

		lastTapTime = now
		lastTapX = x
		lastTapY = y

		const fireSingleTap = () : void => {
			const item = options.currentItem.value
			if (item != null) {
				options.onClickItem({ index: options.innerCurrent.value, item })
			}
			if (options.effectiveCloseOnClickImage.value) {
				options.requestClose('image')
			} else {
				options.chromeHidden.value = !options.chromeHidden.value
			}
		}

		if (!options.effectiveDoubleTapZoom.value) {
			fireSingleTap()
			return
		}
		if (singleTapTimer != 0) {
			clearTimeout(singleTapTimer)
		}
		singleTapTimer = setTimeout(() => {
			singleTapTimer = 0
			fireSingleTap()
		}, 260)
	}

	function clampPinchScaleIfNeeded() : boolean {
		const bounds = options.zoomBounds.value
		const outOfBounds = options.scale.value < bounds.minZoom || options.scale.value > bounds.maxZoom
		if (!pinchNeedsClamp && !outOfBounds) {
			return false
		}
		pinchNeedsClamp = false
		const target = roundPx(Math.max(bounds.minZoom, Math.min(bounds.maxZoom, options.scale.value)))
		options.zoomAnimating.value = true
		if (target <= 1.02 && bounds.minZoom >= 1) {
			options.scale.value = 1
			options.offsetX.value = 0
			options.offsetY.value = 0
			options.notifyScale(1)
		} else {
			options.scale.value = target
			const panBounds = options.getCurrentPanBounds(target)
			const clamped = clampPanOffset(options.offsetX.value, options.offsetY.value, panBounds)
			options.offsetX.value = clamped.x
			options.offsetY.value = clamped.y
			options.notifyScale(target)
		}
		return true
	}

	function finishGesture(endX : number, endY : number) : void {
		clearLongpressTimer()
		const mode = gestureMode
		gestureMode = 'idle'
		activeTouchId = null

		if (mode == 'pinch') {
			clampPinchScaleIfNeeded()
			return
		}

		if (mode == 'dismiss') {
			pinchNeedsClamp = false
			const shouldClose = shouldCommitSwipeDismiss(options.dismissY.value, vy, PREVIEW_DISMISS_THRESHOLD)
			if (shouldClose) {
				options.requestClose('swipe')
			} else {
				options.isDismissDragging.value = false
				options.dismissAnimating.value = true
				options.backdropAnimating.value = true
				options.dismissX.value = 0
				options.dismissY.value = 0
				options.dismissScale.value = 1
				options.backdropOpacity.value = 1
			}
			return
		}

		if (mode == 'swipe' || (mode == 'pan' && options.trackOffsetX.value != 0)) {
			const nav = options.navAvailability.value
			let effectiveVx = vx
			if (mode == 'pan') {
				const panBounds = options.getCurrentPanBounds()
				const startedAtEdge =
					(options.trackOffsetX.value > 0 && startOffsetX >= panBounds.maxX - 2) ||
					(options.trackOffsetX.value < 0 && startOffsetX <= -panBounds.maxX + 2)
				if (!startedAtEdge) {
					effectiveVx = 0
				}
			}
			const dir = shouldCommitSlideChange(
				options.trackOffsetX.value,
				effectiveVx,
				options.viewport.value.width,
				nav.hasPrev,
				nav.hasNext
			)
			if (dir != 0) {
				pinchNeedsClamp = false
				options.commitSlideStep(dir)
				return
			}
			options.trackAnimating.value = true
			options.trackOffsetX.value = 0
			if (mode == 'pan' && !clampPinchScaleIfNeeded()) {
				const panBounds = options.getCurrentPanBounds()
				const clamped = clampPanOffset(options.offsetX.value, options.offsetY.value, panBounds)
				options.zoomAnimating.value = true
				options.offsetX.value = clamped.x
				options.offsetY.value = clamped.y
			}
			return
		}

		if (mode == 'pan') {
			if (!clampPinchScaleIfNeeded()) {
				const panBounds = options.getCurrentPanBounds()
				const clamped = clampPanOffset(options.offsetX.value, options.offsetY.value, panBounds)
				options.zoomAnimating.value = true
				options.offsetX.value = clamped.x
				options.offsetY.value = clamped.y
			}
			return
		}

		if (clampPinchScaleIfNeeded()) {
			return
		}

		if (mode == 'pending' && !longpressFired && movedDistance < 10 && Date.now() - startTime < 350) {
			handleTapAt(endX, endY)
		}
	}

	function onTouchStart(e : any) : void {
		if (!options.effectiveVisible.value) return
		touchGuard.markTouch()
		const touches = e != null ? e.touches : null
		if (touches == null || touches.length == 0) return

		if (touches.length >= 2) {
			const p1 = readPointerPoint(touches[0])
			const p2 = readPointerPoint(touches[1])
			if (p1 != null && p2 != null) {
				beginPinch({ x: p1.clientX, y: p1.clientY }, { x: p2.clientX, y: p2.clientY })
			}
			return
		}

		const first = touches[0]
		const pt = readPointerPoint(first)
		if (pt != null) {
			const id = typeof first.identifier == 'number' ? first.identifier : null
			beginSinglePointer(pt.clientX, pt.clientY, id)
		}
	}

	function onTouchMove(e : any) : void {
		const touches = e != null ? e.touches : null
		if (touches == null || touches.length == 0) return

		if (touches.length >= 2) {
			const p1 = readPointerPoint(touches[0])
			const p2 = readPointerPoint(touches[1])
			if (p1 == null || p2 == null) return
			if (gestureMode != 'pinch') {
				beginPinch({ x: p1.clientX, y: p1.clientY }, { x: p2.clientX, y: p2.clientY })
				return
			}
			const m = computePinchMetrics({ x: p1.clientX, y: p1.clientY }, { x: p2.clientX, y: p2.clientY })
			const bounds = options.zoomBounds.value
			const softMin = bounds.minZoom * 0.72
			const softMax = bounds.maxZoom * 1.28
			const rawScale = pinchStartScale * (m.distance / pinchStartDist)
			const nextScale = roundPx(Math.max(softMin, Math.min(softMax, rawScale)))
			const disp = options.getCurrentDisplayedSize()
			const tf = computeFocalZoomTransform({
				currentScale: pinchStartScale,
				targetScale: nextScale,
				currentX: pinchStartX,
				currentY: pinchStartY,
				focalX: pinchStartMidX,
				focalY: pinchStartMidY,
				viewW: options.viewport.value.width,
				viewH: options.viewport.value.height,
				displayW: disp.width,
				displayH: disp.height,
				rotateDeg: options.rotate.value,
				clamp: false
			})
			options.scale.value = tf.scale
			options.offsetX.value = roundPx(tf.x + (m.midX - pinchStartMidX))
			options.offsetY.value = roundPx(tf.y + (m.midY - pinchStartMidY))
			return
		}

		const target = findTouchById(touches, activeTouchId)
		const pt = readPointerPoint(target)
		if (pt != null) {
			moveSinglePointer(pt.clientX, pt.clientY)
		}
	}

	function onTouchEnd(e : any) : void {
		const remaining = e != null ? e.touches : null
		if (remaining != null && remaining.length > 0) {
			if (gestureMode == 'pinch') {
				const first = remaining[0]
				const pt = readPointerPoint(first)
				if (pt != null) {
					const id = typeof first.identifier == 'number' ? first.identifier : null
					beginSinglePointer(pt.clientX, pt.clientY, id)
					if (options.scale.value > options.getBaseScale() + 0.02) {
						gestureMode = 'pan'
					}
				}
			}
			return
		}
		const changed = e != null ? e.changedTouches : null
		const lastTouch = findTouchById(changed, activeTouchId)
		const pt = readPointerPoint(lastTouch)
		finishGesture(pt != null ? pt.clientX : lastX, pt != null ? pt.clientY : lastY)
	}

	function onTouchCancel() : void {
		finishGesture(lastX, lastY)
	}

	const webMouseDrag = useWebMouseDrag(
		(e : any) => {
			const pt = readPointerPoint(e)
			if (pt != null) {
				moveSinglePointer(pt.clientX, pt.clientY)
			}
		},
		(e? : any) => {
			webMouseDrag.unbind()
			const pt = readPointerPoint(e)
			finishGesture(pt != null ? pt.clientX : lastX, pt != null ? pt.clientY : lastY)
		}
	)

	function onMouseDown(e : any) : void {
		if (!options.effectiveVisible.value) return
		if (touchGuard.shouldIgnoreMouse()) return
		if (e != null && typeof e.button == 'number' && e.button != 0) return
		const pt = readPointerPoint(e)
		if (pt == null) return
		beginSinglePointer(pt.clientX, pt.clientY, null)
		webMouseDrag.bind()
	}

	function onWheel(e : any) : void {
		if (!options.effectiveVisible.value || e == null) return
		const dy = typeof e.deltaY == 'number' ? e.deltaY : 0
		if (dy == 0) return
		const step = dy < 0 ? 0.25 : -0.25
		const fx = typeof e.clientX == 'number' ? e.clientX : options.viewport.value.width / 2
		const fy = typeof e.clientY == 'number' ? e.clientY : options.viewport.value.height / 2
		options.setScale(roundPx(options.scale.value + step), fx, fy, false)
	}

	// #ifdef WEB
	function isEditableKeyTarget(target : any) : boolean {
		if (target == null) return false
		const tag = typeof target.tagName == 'string' ? target.tagName.toUpperCase() : ''
		if (tag == 'INPUT' || tag == 'TEXTAREA' || tag == 'SELECT') return true
		return target.isContentEditable === true
	}

	function onKeyDown(e : KeyboardEvent) : void {
		if (!options.effectiveVisible.value) return
		if (e.ctrlKey || e.metaKey || e.altKey) return
		const key = e.key
		if (key == 'Escape' && options.getCloseOnEsc()) {
			e.preventDefault()
			options.requestClose('esc')
			return
		}
		if (options.items.value.length == 0 || isEditableKeyTarget(e.target)) return
		if (key == 'ArrowLeft') {
			e.preventDefault()
			options.prev()
		} else if (key == 'ArrowRight') {
			e.preventDefault()
			options.next()
		} else if (key == '+' || key == '=') {
			e.preventDefault()
			options.zoomIn()
		} else if (key == '-') {
			e.preventDefault()
			options.zoomOut()
		} else if (key == '0') {
			e.preventDefault()
			options.resetTransform()
		} else if (key == 'r' || key == 'R') {
			e.preventDefault()
			if (options.effectiveRotatable.value) {
				options.rotateRight()
			}
		}
	}

	function bindKeydown() : void {
		if (keydownBound || typeof window == 'undefined') return
		keydownBound = true
		window.addEventListener('keydown', onKeyDown)
	}

	function unbindKeydown() : void {
		if (!keydownBound || typeof window == 'undefined') return
		keydownBound = false
		window.removeEventListener('keydown', onKeyDown)
	}
	// #endif

	function unbindWebListeners() : void {
		// #ifdef WEB
		unbindKeydown()
		webMouseDrag.unbind()
		// #endif
	}

	function bindWebListeners() : void {
		// #ifdef WEB
		bindKeydown()
		// #endif
	}

	return {
		clearGestureTimers,
		resetPinchClamp,
		onTouchStart,
		onTouchMove,
		onTouchEnd,
		onTouchCancel,
		onMouseDown,
		onWheel,
		bindWebListeners,
		unbindWebListeners
	}
}
