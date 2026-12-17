/**
 * H5 页面滚动锁（仅 Web 生效，App / 小程序编译后为空实现）
 * 多个弹层实例（vp-modal / vp-popup / vp-action-sheet / vp-picker 等）共享同一把锁：
 * 按引用计数加锁，避免先关闭的弹层把后打开弹层的锁释放掉。
 */

// #ifdef WEB
let lockCount : number = 0
let previousBodyOverflow : string = ''
let previousHtmlOverflow : string = ''
// #endif

/** 加锁：第一个持有者记录原始 overflow 并隐藏页面滚动 */
export function lockPageScroll() : void {
	// #ifdef WEB
	if (typeof document == 'undefined' || document.body == null) {
		return
	}
	if (lockCount == 0) {
		previousBodyOverflow = document.body.style.overflow
		document.body.style.overflow = 'hidden'
		if (document.documentElement != null) {
			previousHtmlOverflow = document.documentElement.style.overflow
			document.documentElement.style.overflow = 'hidden'
		}
	}
	lockCount++
	// #endif
}

/** 解锁：计数归零时恢复原始 overflow */
export function unlockPageScroll() : void {
	// #ifdef WEB
	if (lockCount == 0) {
		return
	}
	lockCount--
	if (lockCount == 0 && typeof document != 'undefined') {
		if (document.body != null) {
			document.body.style.overflow = previousBodyOverflow
		}
		if (document.documentElement != null) {
			document.documentElement.style.overflow = previousHtmlOverflow
		}
	}
	// #endif
}
