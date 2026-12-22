/**
 * vapor-ui 跨端视口与安全区读取工具
 *
 * 统一 App / Web / 小程序三端安全区距离与固定定位视口坐标系的读取口径：
 *   - App 端优先读取当前页面 $page.safeAreaInsets / statusBarHeight（自动感知原生导航栏与 tabBar），
 *     其次回退 uni.getWindowInfo()；
 *   - Web 端 fixed 坐标系优先按 documentElement.clientWidth/Height 换算，修正 windowTop / windowBottom 偏差。
 */

import { roundPx } from './style'

export type SafeAreaInsets = {
	top : number
	right : number
	bottom : number
	left : number
	statusBarHeight : number
}

export type ViewportInfo = {
	width : number
	height : number
	screenWidth : number
	screenHeight : number
	statusBarHeight : number
	windowTop : number
	windowBottom : number
	safeAreaInsets : SafeAreaInsets
}

/** 归一化非负像素值，保留两位小数 */
export function toNonNegativePx(raw : any) : number {
	if (typeof raw != 'number' || !isFinite(raw) || raw <= 0) {
		return 0
	}
	return roundPx(raw)
}

/**
 * 归一化系统安全区数据，兼容 UniPage.safeAreaInsets、uni.getWindowInfo().safeAreaInsets
 * 及缺失 safeAreaInsets 时基于 safeArea + screenWidth/screenHeight 的兜底反推。
 */
export function normalizeSafeAreaInsets(
	rawInsets : any,
	rawSafeArea? : any,
	screenWidth? : number,
	screenHeight? : number,
	statusBarHeight? : number
) : SafeAreaInsets {
	const sb = toNonNegativePx(statusBarHeight)
	if (rawInsets != null && typeof rawInsets == 'object') {
		const hasAnyField =
			typeof rawInsets.top == 'number' ||
			typeof rawInsets.right == 'number' ||
			typeof rawInsets.bottom == 'number' ||
			typeof rawInsets.left == 'number'
		if (hasAnyField) {
			return {
				top: toNonNegativePx(rawInsets.top),
				right: toNonNegativePx(rawInsets.right),
				bottom: toNonNegativePx(rawInsets.bottom),
				left: toNonNegativePx(rawInsets.left),
				statusBarHeight: sb
			}
		}
	}

	if (rawSafeArea != null && typeof rawSafeArea == 'object') {
		const top = toNonNegativePx(rawSafeArea.top)
		const left = toNonNegativePx(rawSafeArea.left)
		const sw = toNonNegativePx(screenWidth)
		const sh = toNonNegativePx(screenHeight)
		const right =
			sw > 0 && typeof rawSafeArea.right == 'number' && isFinite(rawSafeArea.right)
				? toNonNegativePx(sw - rawSafeArea.right)
				: 0
		const bottom =
			sh > 0 && typeof rawSafeArea.bottom == 'number' && isFinite(rawSafeArea.bottom)
				? toNonNegativePx(sh - rawSafeArea.bottom)
				: 0
		return { top, right, bottom, left, statusBarHeight: sb }
	}

	return { top: 0, right: 0, bottom: 0, left: 0, statusBarHeight: sb }
}

export function cloneSafeAreaInsets(insets : SafeAreaInsets) : SafeAreaInsets {
	return {
		top: insets.top,
		right: insets.right,
		bottom: insets.bottom,
		left: insets.left,
		statusBarHeight: insets.statusBarHeight
	}
}

export function areSameSafeAreaInsets(a : SafeAreaInsets, b : SafeAreaInsets) : boolean {
	return (
		a.top == b.top &&
		a.right == b.right &&
		a.bottom == b.bottom &&
		a.left == b.left &&
		a.statusBarHeight == b.statusBarHeight
	)
}

/** 安全调用 uni.getWindowInfo() */
export function readWindowInfoSafe() : any {
	try {
		if (typeof uni != 'undefined' && typeof uni.getWindowInfo == 'function') {
			return uni.getWindowInfo()
		}
	} catch {}
	return null
}

/**
 * 读取当前系统安全区距离（App 端优先取 $page.safeAreaInsets，与 CSS env() 口径一致）。
 */
export function readSafeAreaInsets(proxy? : any) : SafeAreaInsets {
	let pageInsets : any = null
	let pageStatusBar : number | undefined = undefined

	// #ifdef APP
	try {
		const page : any = proxy != null ? proxy.$page : null
		if (page != null) {
			if (page.safeAreaInsets != null) {
				pageInsets = page.safeAreaInsets
			}
			if (typeof page.statusBarHeight == 'number') {
				pageStatusBar = page.statusBarHeight
			}
		}
	} catch {}
	// #endif

	const winInfo = readWindowInfoSafe()
	const rawInsets = pageInsets != null ? pageInsets : (winInfo != null ? winInfo.safeAreaInsets : null)
	const rawSafeArea = winInfo != null ? winInfo.safeArea : null
	const screenWidth = winInfo != null && typeof winInfo.screenWidth == 'number' ? winInfo.screenWidth : 0
	const screenHeight = winInfo != null && typeof winInfo.screenHeight == 'number' ? winInfo.screenHeight : 0
	const statusBarHeight =
		pageStatusBar !== undefined
			? pageStatusBar
			: (winInfo != null && typeof winInfo.statusBarHeight == 'number' ? winInfo.statusBarHeight : 0)

	return normalizeSafeAreaInsets(rawInsets, rawSafeArea, screenWidth, screenHeight, statusBarHeight)
}

/**
 * 读取当前视口信息与安全区：
 *   - 默认返回 uni.getWindowInfo() 窗口尺寸；
 *   - useFixedCoord=true 时，Web 端切换为 documentElement.clientWidth/Height（与 position: fixed / clientX/Y 同基准）。
 */
export function readViewportInfo(proxy? : any, useFixedCoord : boolean = false) : ViewportInfo {
	const winInfo = readWindowInfoSafe()
	const insets = readSafeAreaInsets(proxy)
	let width = winInfo != null && typeof winInfo.windowWidth == 'number' && winInfo.windowWidth > 0
		? roundPx(winInfo.windowWidth)
		: 375
	let height = winInfo != null && typeof winInfo.windowHeight == 'number' && winInfo.windowHeight > 0
		? roundPx(winInfo.windowHeight)
		: 667
	const screenWidth = winInfo != null && typeof winInfo.screenWidth == 'number' && winInfo.screenWidth > 0
		? roundPx(winInfo.screenWidth)
		: width
	const screenHeight = winInfo != null && typeof winInfo.screenHeight == 'number' && winInfo.screenHeight > 0
		? roundPx(winInfo.screenHeight)
		: height
	const windowTop = toNonNegativePx(winInfo != null ? winInfo.windowTop : 0)
	const windowBottom = toNonNegativePx(winInfo != null ? winInfo.windowBottom : 0)

	// #ifdef WEB
	if (useFixedCoord && typeof document != 'undefined' && document.documentElement != null) {
		const cw = document.documentElement.clientWidth
		const ch = document.documentElement.clientHeight
		if (typeof cw == 'number' && isFinite(cw) && cw > 0) {
			width = roundPx(cw)
		}
		if (typeof ch == 'number' && isFinite(ch) && ch > 0) {
			height = roundPx(ch)
		}
	}
	// #endif

	return {
		width,
		height,
		screenWidth,
		screenHeight,
		statusBarHeight: insets.statusBarHeight,
		windowTop,
		windowBottom,
		safeAreaInsets: insets
	}
}
