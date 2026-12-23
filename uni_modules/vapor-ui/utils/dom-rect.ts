/**
 * vapor-ui 跨端元素几何矩形测量工具
 *
 * 统一封装全库反复出现的三端节点矩形测量兜底链路：
 *   1. Web 端优先同步读取 `domNode.getBoundingClientRect()`（可选与 `scrollHeight` 取最大值，消除首帧异步延迟）；
 *   2. App / 支持异步测量的端走 `el.getBoundingClientRectAsync()`；
 *   3. 微信小程序等端兜底走 `uni.createSelectorQuery().in(instance.proxy).select(selector).boundingClientRect()`。
 */

export type DomRectInfo = {
	left : number
	top : number
	right : number
	bottom : number
	width : number
	height : number
}

export type MeasureElementRectOptions = {
	/** 模板 ref 对应的组件或原生元素引用 */
	el : any
	/** `getCurrentInstance()` 返回的组件实例，用于小程序 `createSelectorQuery().in(proxy)` */
	instance : any
	/** 小程序端兜底查询选择器（如 `#vp-xxx` 或 `.vp-select__field`） */
	selector : string
	/** Web 端是否与 `domNode.scrollHeight` 取较大值作为 `height`（适用于折叠面板展开测量） */
	useScrollHeightFallback? : boolean
	/** 可选的结果校验函数，返回 false 时视为未就绪（Web 端继续回退，异步端回传 null） */
	accept? : (rect : DomRectInfo) => boolean
}

function finiteOrZero(raw : any) : number {
	return typeof raw == 'number' && Number.isFinite(raw) ? raw : 0
}

/** 归一化任意平台返回的 BoundingClientRect 对象 */
export function normalizeDomRect(raw : any) : DomRectInfo | null {
	if (raw == null) {
		return null
	}
	const left = finiteOrZero(raw.left)
	const top = finiteOrZero(raw.top)
	const width = finiteOrZero(raw.width)
	const height = finiteOrZero(raw.height)
	const right = typeof raw.right == 'number' && Number.isFinite(raw.right) ? raw.right : left + width
	const bottom = typeof raw.bottom == 'number' && Number.isFinite(raw.bottom) ? raw.bottom : top + height
	return { left, top, right, bottom, width, height }
}

/** 判断矩形是否具备正宽高 */
export function isPositiveRect(rect : DomRectInfo | null) : boolean {
	return rect != null && rect.width > 0 && rect.height > 0
}

/** 解包 Web 端 ref 对应的真实 DOM 节点 */
export function resolveWebDomNode(elRef : any) : any {
	if (elRef == null) {
		return null
	}
	return elRef.$el != null ? elRef.$el : elRef
}

/** 仅 Web 端同步读取元素矩形（非 Web 端恒返回 null） */
export function readWebDomRectSync(elRef : any, useScrollHeightFallback : boolean = false) : DomRectInfo | null {
	// #ifdef WEB
	const domNode = resolveWebDomNode(elRef)
	if (domNode == null) {
		return null
	}
	let rect : DomRectInfo | null = null
	if (typeof domNode.getBoundingClientRect == 'function') {
		rect = normalizeDomRect(domNode.getBoundingClientRect())
	}
	if (useScrollHeightFallback) {
		const scrollH = typeof domNode.scrollHeight == 'number' && Number.isFinite(domNode.scrollHeight)
			? domNode.scrollHeight
			: 0
		if (rect != null) {
			if (scrollH > rect.height) {
				rect = {
					left: rect.left,
					top: rect.top,
					right: rect.right,
					bottom: rect.top + scrollH,
					width: rect.width,
					height: scrollH
				}
			}
			return rect
		}
		if (scrollH > 0) {
			return { left: 0, top: 0, right: 0, bottom: scrollH, width: 0, height: scrollH }
		}
	}
	return rect
	// #endif
	return null
}

/**
 * 跨端测量单个元素的几何矩形（回调版：Web 端命中时同步触发，App / 小程序异步触发）
 */
export function measureElementRect(
	options : MeasureElementRectOptions,
	callback : (rect : DomRectInfo | null) => void
) : void {
	const accept = options.accept

	// #ifdef WEB
	const syncRect = readWebDomRectSync(options.el, options.useScrollHeightFallback == true)
	if (syncRect != null && (accept == null || accept(syncRect))) {
		callback(syncRect)
		return
	}
	// #endif

	const el = options.el
	if (el != null && typeof el.getBoundingClientRectAsync == 'function') {
		const pending = el.getBoundingClientRectAsync()
		if (pending != null) {
			pending
				.then((raw : any) => {
					const rect = normalizeDomRect(raw)
					callback(rect != null && (accept == null || accept(rect)) ? rect : null)
				})
				.catch(() => callback(null))
			return
		}
	}

	const instance = options.instance
	if (
		options.selector != '' &&
		typeof uni.createSelectorQuery == 'function' &&
		instance != null &&
		instance.proxy != null
	) {
		try {
			uni.createSelectorQuery()
				.in(instance.proxy)
				.select(options.selector)
				.boundingClientRect((raw : any) => {
					const rect = normalizeDomRect(raw)
					callback(rect != null && (accept == null || accept(rect)) ? rect : null)
				})
				.exec()
			return
		} catch (_e) {}
	}

	callback(null)
}

/** 跨端测量单个元素的几何矩形（Promise 版） */
export function measureElementRectAsync(options : MeasureElementRectOptions) : Promise<DomRectInfo | null> {
	return new Promise<DomRectInfo | null>((resolve) => {
		measureElementRect(options, resolve)
	})
}
