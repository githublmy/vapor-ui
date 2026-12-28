/**
 * vp-select 遮罩层防误触与滑动/长按/滚轮收起状态机
 */

import type { ComputedRef, Ref } from 'vue'

/** 遮罩滑动关闭位移阈值（px）：略大于轻点微抖，避免点击瞬间提前隐藏造成底层穿透 */
const MASK_SWIPE_CLOSE_DISTANCE : number = 8
/** 遮罩长按兜底时间（ms）：长按原地松手不派发 click 时，由 touchend 延时收口 */
const MASK_LONG_PRESS_MS : number = 250

export type UseSelectMaskOptions = {
	visible : Ref<boolean>
	overlayVisible : ComputedRef<boolean>
	isUnmounted : () => boolean
	close : (triggerBlur? : boolean) => void
}

function pickMaskTouch(event : any) : any {
	if (event == null) {
		return null
	}
	const touches = event.touches
	if (touches != null && touches.length > 0) {
		return touches[0]
	}
	const changed = event.changedTouches
	if (changed != null && changed.length > 0) {
		return changed[0]
	}
	return null
}

export function useSelectMask(options : UseSelectMaskOptions) {
	let maskTouchActive : boolean = false
	let maskTouchMoved : boolean = false
	let maskTouchStartX : number = 0
	let maskTouchStartY : number = 0
	let maskTouchStartTime : number = 0
	let maskTouchCloseTimer : any = 0

	function clearMaskTouchState() : void {
		maskTouchActive = false
		maskTouchMoved = false
		maskTouchStartX = 0
		maskTouchStartY = 0
		maskTouchStartTime = 0
		if (maskTouchCloseTimer != 0) {
			clearTimeout(maskTouchCloseTimer)
			maskTouchCloseTimer = 0
		}
	}

	function onMaskClick() : void {
		options.close(true)
	}

	function onMaskTouchStart(event : any) : void {
		if (!options.overlayVisible.value) {
			return
		}
		clearMaskTouchState()
		maskTouchActive = true
		maskTouchStartTime = Date.now()
		const touch = pickMaskTouch(event)
		if (touch != null) {
			const x = Number(touch.clientX != null ? touch.clientX : touch.pageX)
			const y = Number(touch.clientY != null ? touch.clientY : touch.pageY)
			if (Number.isFinite(x) && Number.isFinite(y)) {
				maskTouchStartX = x
				maskTouchStartY = y
			}
		}
	}

	function onMaskTouchMove(event : any) : void {
		if (!options.overlayVisible.value) {
			return
		}
		if (!maskTouchActive) {
			options.close(true)
			return
		}
		maskTouchMoved = true
		const touch = pickMaskTouch(event)
		if (touch == null) {
			options.close(true)
			return
		}
		const x = Number(touch.clientX != null ? touch.clientX : touch.pageX)
		const y = Number(touch.clientY != null ? touch.clientY : touch.pageY)
		if (!Number.isFinite(x) || !Number.isFinite(y)) {
			options.close(true)
			return
		}
		if (
			Math.abs(x - maskTouchStartX) >= MASK_SWIPE_CLOSE_DISTANCE ||
			Math.abs(y - maskTouchStartY) >= MASK_SWIPE_CLOSE_DISTANCE
		) {
			options.close(true)
		}
	}

	function onMaskTouchEnd() : void {
		if (!options.overlayVisible.value || !maskTouchActive) {
			clearMaskTouchState()
			return
		}
		const moved = maskTouchMoved
		const elapsed = Date.now() - maskTouchStartTime
		maskTouchActive = false
		// 轻点交由紧随其后的 click 关闭（防提前隐藏导致穿透）；
		// 长按松手或微滑被系统取消 click 时，60ms 后兜底收起
		if (moved || elapsed >= MASK_LONG_PRESS_MS) {
			if (maskTouchCloseTimer != 0) {
				clearTimeout(maskTouchCloseTimer)
			}
			maskTouchCloseTimer = setTimeout(() => {
				maskTouchCloseTimer = 0
				if (!options.isUnmounted() && options.visible.value) {
					options.close(true)
				}
			}, 60)
		}
	}

	function onMaskTouchCancel() : void {
		if (options.overlayVisible.value && maskTouchActive) {
			options.close(true)
			return
		}
		clearMaskTouchState()
	}

	function onMaskWheel() : void {
		if (options.overlayVisible.value) {
			options.close(true)
		}
	}

	return {
		clearMaskTouchState,
		onMaskClick,
		onMaskTouchStart,
		onMaskTouchMove,
		onMaskTouchEnd,
		onMaskTouchCancel,
		onMaskWheel
	}
}
