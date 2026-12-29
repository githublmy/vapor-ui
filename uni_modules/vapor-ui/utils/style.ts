/**
 * vapor-ui 公共样式工具
 *
 * 组件里反复出现的两类逻辑集中在这里，避免每个组件各写一份：
 *   1. 内部 class 与外部样式类（customClass）的合并；
 *   2. 尺寸入参归一化（数字 / 纯数字字符串 / 带单位字符串）。
 *
 * 说明：
 *   - 样式隔离 2.0 下外部样式类由组件自己挂到内部节点上，
 *     因此 `joinClasses` 只负责拼字符串，不区分平台。
 *   - 尺寸统一按「数字与纯数字字符串视为 px，带单位的字符串原样透传」处理，
 *     与 vp-icon / vp-input 的文档约定保持一致。
 */

/**
 * 合并组件内部类与外部样式类
 *
 * 外部样式类支持空格分隔的多个类名；这里统一转成字符串追加，
 * 既兼容 string，也兼容个别平台以数组形态传入的情况。
 *
 * @param classes 组件内部类列表
 * @param customClass 外部样式类，可为空
 */
export function joinClasses(classes : string[], customClass : any = '') : string {
	const result : string[] = []
	for (let i = 0; i < classes.length; i++) {
		const cls = classes[i]
		if (typeof cls == 'string') {
			const text = cls.trim().replace(/\s+/g, ' ')
			if (text != '') {
				result.push(text)
			}
		}
	}
	if (Array.isArray(customClass)) {
		for (let i = 0; i < customClass.length; i++) {
			const item = customClass[i]
			if (typeof item == 'string') {
				const text = item.trim().replace(/\s+/g, ' ')
				if (text != '') {
					result.push(text)
				}
			}
		}
	} else if (typeof customClass == 'string') {
		const text = customClass.trim().replace(/\s+/g, ' ')
		if (text != '') {
			result.push(text)
		}
	}
	return result.join(' ')
}

/**
 * 尺寸归一化
 *
 * - 数字：大于 0 时按 px 输出，否则返回空串；
 * - 纯数字字符串（如 "24"）：大于 0 时按 px 输出，否则返回空串；
 * - 带合法单位的正值字符串（如 "24px" / "2rem" / "30rpx" / "50%"）或 var()/env()：原样透传；
 * - 0、负数、非法字符串或空串：返回空串。
 *
 * 返回空串表示「未提供有效尺寸」，由调用方决定是否回退到默认值。
 */
export function normalizeSize(raw : number | string | null | undefined) : string {
	if (raw == null) {
		return ''
	}
	if (typeof raw == 'number') {
		return isFinite(raw) && raw > 0 ? raw + 'px' : ''
	}
	if (typeof raw != 'string') {
		return ''
	}
	const text = raw.trim()
	if (text == '') {
		return ''
	}
	// 纯数字按像素处理，兼容 size="24" / icon-size="18" / ".5" / "-10" 的写法
	if (/^[+-]?(\d+(\.\d+)?|\.\d+)$/.test(text)) {
		const num = parseFloat(text)
		return isFinite(num) && num > 0 ? num + 'px' : ''
	}
	// 允许 CSS 变量 / 环境变量
	if (/^(var|env)\(.+\)$/i.test(text)) {
		return text
	}
	// 带单位的长度值：要求数值有限且大于 0、单位合法
	const matched = /^([+-]?(?:\d+(?:\.\d+)?|\.\d+))(px|rpx|upx|%|rem|em|vw|vh|vmin|vmax|pt|cm|mm|in|pc|ch|ex)$/i.exec(text)
	if (matched == null) {
		return ''
	}
	const num = parseFloat(matched[1])
	return isFinite(num) && num > 0 ? text : ''
}

export type NormalizeLengthOptions = {
	/** 是否允许输出 0（默认 false，0 返回空串） */
	allowZero? : boolean
	/** 是否允许百分比单位（默认 true；min-height / min-width / blur 在 App 端应设为 false） */
	allowPercent? : boolean
	/** 负数是否钳制为 "0px"（仅 allowZero=true 时生效，默认 false） */
	clampNegativeToZero? : boolean
	/** 单位白名单模式：'cross-platform' 仅允许 px/rpx/upx(+%)；'all' 兼容 CSS 全单位 */
	units? : 'cross-platform' | 'all'
}

/**
 * 跨端长度值归一化（供 safe-area / navbar / tabbar / fab / overlay 等共用）
 *
 * - 数字与纯数字字符串按 px 处理；
 * - 透传单层 var() / env()，自动阻断 App 不支持的嵌套 var()；
 * - 拦截 NaN / Infinity / 畸形注入字符串。
 */
export function normalizeLength(
	raw : number | string | null | undefined,
	options : NormalizeLengthOptions = {}
) : string {
	const allowZero = options.allowZero === true
	const allowPercent = options.allowPercent !== false
	const clampNegativeToZero = options.clampNegativeToZero === true
	const allUnits = options.units == 'all'

	if (raw == null) {
		return ''
	}

	if (typeof raw == 'number') {
		if (!isFinite(raw)) {
			return ''
		}
		if (raw < 0) {
			return allowZero && clampNegativeToZero ? '0px' : ''
		}
		if (raw == 0) {
			return allowZero ? '0px' : ''
		}
		return `${raw}px`
	}

	if (typeof raw != 'string') {
		return ''
	}

	const text = raw.trim()
	if (text == '') {
		return ''
	}

	// 纯数字字符串按 px 处理
	if (/^[+-]?(\d+(\.\d+)?|\.\d+)$/.test(text)) {
		const num = parseFloat(text)
		if (!isFinite(num)) {
			return ''
		}
		if (num < 0) {
			return allowZero && clampNegativeToZero ? '0px' : ''
		}
		if (num == 0) {
			return allowZero ? '0px' : ''
		}
		return `${num}px`
	}

	// 拒绝 calc(...) 及嵌套 var(...) / env(...)
	if (/calc\s*\(/i.test(text)) {
		return ''
	}
	if (/^(var|env)\(/i.test(text)) {
		const inner = text.slice(text.indexOf('(') + 1, -1)
		if (/\b(?:var|env)\s*\(/i.test(inner)) {
			return ''
		}
		return /^(var|env)\([^()]+\)$/i.test(text) ? text : ''
	}

	const unitPattern = allUnits
		? (allowPercent
			? /^([+-]?(?:\d+(?:\.\d+)?|\.\d+))(px|rpx|upx|%|rem|em|vw|vh|vmin|vmax|pt|cm|mm|in|pc|ch|ex)$/i
			: /^([+-]?(?:\d+(?:\.\d+)?|\.\d+))(px|rpx|upx|rem|em|vw|vh|vmin|vmax|pt|cm|mm|in|pc|ch|ex)$/i)
		: (allowPercent
			? /^([+-]?(?:\d+(?:\.\d+)?|\.\d+))(px|rpx|upx|%)$/i
			: /^([+-]?(?:\d+(?:\.\d+)?|\.\d+))(px|rpx|upx)$/i)
	const matched = unitPattern.exec(text)
	if (matched == null) {
		return ''
	}

	const num = parseFloat(matched[1])
	const unit = matched[2].toLowerCase()
	if (!isFinite(num)) {
		return ''
	}
	if (num < 0) {
		return allowZero && clampNegativeToZero ? `0${unit == '%' ? 'px' : unit}` : ''
	}
	if (num == 0) {
		return allowZero ? `0${unit == '%' ? '%' : 'px'}` : ''
	}
	return `${roundPx(num)}${unit}`
}

/** 保留两位小数，消除浮点尾噪（非有限数回退 0） */
export function roundPx(val : number) : number {
	if (!isFinite(val)) {
		return 0
	}
	return Math.round(val * 100) / 100
}

/**
 * 将数字 / px / rpx / upx 尺寸解析为像素数值；非法、负数（除非 allowNegative）或未知单位返回 null。
 */
export function parseLengthToPx(
	raw : number | string | null | undefined,
	screenWidth : number = 375,
	allowNegative : boolean = false,
	allowRpx : boolean = true
) : number | null {
	if (raw == null) {
		return null
	}
	const sw = typeof screenWidth == 'number' && isFinite(screenWidth) && screenWidth > 0 ? screenWidth : 375
	if (typeof raw == 'number') {
		if (!isFinite(raw)) return null
		if (!allowNegative && raw < 0) return null
		return roundPx(raw)
	}
	if (typeof raw != 'string') {
		return null
	}
	const text = raw.trim()
	if (text == '') {
		return null
	}
	if (/^[+-]?(\d+(\.\d+)?|\.\d+)$/.test(text)) {
		const num = parseFloat(text)
		if (!isFinite(num) || (!allowNegative && num < 0)) return null
		return roundPx(num)
	}
	const unitRe = allowRpx
		? /^([+-]?(?:\d+(?:\.\d+)?|\.\d+))(px|rpx|upx)$/i
		: /^([+-]?(?:\d+(?:\.\d+)?|\.\d+))(px)$/i
	const matched = unitRe.exec(text)
	if (matched == null) {
		return null
	}
	const num = parseFloat(matched[1])
	if (!isFinite(num) || (!allowNegative && num < 0)) {
		return null
	}
	const unit = matched[2].toLowerCase()
	if (unit == 'rpx' || unit == 'upx') {
		return roundPx((num * sw) / 750)
	}
	return roundPx(num)
}

/**
 * vapor-ui 统一层叠阶梯（与 theme.scss 中 $vp-z-* 保持一致）
 *
 * 每层预留充足间隔，避免多层弹窗/下拉框嵌套碰撞：
 *   - chrome (900): 顶部导航栏 / 底部标签栏 / 安全区占位
 *   - floating (920): 悬浮按钮 / 拖拽排序（代理层 +10 = 930）
 *   - overlay (9100): 通用遮罩层
 *   - popup (9200): 抽屉 / 动作面板 / 选择器 / 日历
 *   - modal (9300): 模态对话框
 *   - dropdown (9400): 下拉浮层（高于 popup 与 modal，支持弹窗内嵌下拉）
 *   - loading (9500): 全屏加载遮罩
 *   - imagePreview (9550): 全屏图片预览（高于常规弹层与加载遮罩，低于轻提示便于保存/操作反馈）
 *   - toast (9600): 全局轻提示
 *   - notify (9650): 全局顶部消息通知
 */
export const VP_Z_INDEX = {
	sticky: 850,
	watermark: 880,
	chrome: 900,
	floating: 920,
	overlay: 9100,
	popup: 9200,
	modal: 9300,
	dropdown: 9400,
	loading: 9500,
	imageCropper: 9540,
	imagePreview: 9550,
	toast: 9600,
	notify: 9650
}

/** 归一化整数层叠顺序 z-index，非法值回退默认值 */
export function resolveZIndex(
	raw : number | null | undefined,
	fallback : number,
	mode : 'round' | 'floor' = 'round'
) : number {
	if (typeof raw == 'number' && isFinite(raw)) {
		return mode == 'floor' ? Math.floor(raw) : Math.round(raw)
	}
	return fallback
}

/** 归一化枚举入参，不在白名单内时回退默认值 */
export function resolveEnum<T extends string>(
	raw : any,
	allowed : readonly T[],
	fallback : T
) : T {
	if (typeof raw == 'string') {
		for (let i = 0; i < allowed.length; i++) {
			if (allowed[i] == raw) {
				return allowed[i]
			}
		}
	}
	return fallback
}

/** 钳制有限浮点数到 [min, max]，非法值回退 fallback */
export function clampNumber(raw : any, min : number, max : number, fallback : number) : number {
	if (typeof raw != 'number' || !isFinite(raw)) {
		return fallback
	}
	if (raw < min) return min
	if (raw > max) return max
	return raw
}

/** 钳制有限整数到 [min, max]，非法值回退 fallback */
export function clampInt(
	raw : any,
	min : number,
	max : number,
	fallback : number,
	mode : 'round' | 'floor' = 'round'
) : number {
	if (typeof raw != 'number' || !isFinite(raw)) {
		return fallback
	}
	const n = mode == 'floor' ? Math.floor(raw) : Math.round(raw)
	if (n < min) return min
	if (n > max) return max
	return n
}

/** 归一化 hover-stay-time（非负整数，默认 100ms） */
export function safeHoverStayTime(raw : number | null | undefined, fallback : number = 100) : number {
	if (typeof raw == 'number' && isFinite(raw) && raw >= 0) {
		return Math.round(raw)
	}
	return fallback
}

/** 按尺寸档位从映射表取值（默认回退 medium） */
export function resolveSizeToken<T>(
	size : string | null | undefined,
	table : Record<string, T>,
	fallbackKey : string = 'medium'
) : T {
	if (typeof size == 'string' && Object.prototype.hasOwnProperty.call(table, size)) {
		return table[size]
	}
	return table[fallbackKey]
}

/** 判断背景字符串是否为 CSS 渐变表达式 */
export function isGradientBackground(raw : string | null | undefined) : boolean {
	if (typeof raw != 'string') {
		return false
	}
	return /^(linear|radial|conic|repeating-linear|repeating-radial)-gradient\(/i.test(raw.trim())
}

/**
 * 归一化毛玻璃模糊半径：
 *   - boolean: true 时返回 defaultWhenTrue，false 返回空串；
 *   - number / string: 按跨端长度校验（过滤 %、0 与负数）。
 */
export function resolveBlur(
	raw : boolean | number | string | null | undefined,
	defaultWhenTrue : string = ''
) : string {
	if (raw === true) {
		return defaultWhenTrue
	}
	if (raw === false || raw == null) {
		return ''
	}
	return normalizeLength(raw, {
		allowZero: false,
		allowPercent: false,
		units: 'all'
	})
}

/**
 * 拼装背景色或渐变内联样式：
 * App 蒸汽模式渐变必须走 background-image + background-color: transparent。
 */
export function buildBackgroundStyle(raw : string | null | undefined) : string {
	const bg = typeof raw == 'string' ? raw.trim() : ''
	if (bg == '') {
		return ''
	}
	if (isGradientBackground(bg)) {
		return `background-image:${bg};background-color:transparent;`
	}
	return `background-color:${bg};`
}

/** 拼装 backdrop-filter 毛玻璃内联样式（支持切换回 none 清理旧值） */
export function buildBlurStyle(
	blur : string,
	includeWebkit : boolean = false,
	resetBlur : boolean = false
) : string {
	if (blur != '') {
		return includeWebkit
			? `-webkit-backdrop-filter:blur(${blur});backdrop-filter:blur(${blur});`
			: `backdrop-filter:blur(${blur});`
	}
	if (resetBlur) {
		return includeWebkit
			? '-webkit-backdrop-filter:none;backdrop-filter:none;'
			: 'backdrop-filter:none;'
	}
	return ''
}

/** 格式化数字或文本徽标（超出 max 显示 "${max}+"，0 或负数默认隐藏除非 showZero=true） */
export function formatBadgeText(
	badge : number | string | null | undefined,
	max : number = 99,
	showZero : boolean = false
) : string {
	if (badge == null) {
		return ''
	}
	let text = ''
	let numeric : number | null = null

	if (typeof badge == 'number') {
		if (!isFinite(badge)) {
			return ''
		}
		if (badge <= 0 && !showZero) {
			return ''
		}
		numeric = badge
		text = `${badge}`
	} else {
		text = String(badge).trim()
		if (text == '') {
			return ''
		}
		if (/^[+-]?(\d+(\.\d+)?|\.\d+)$/.test(text)) {
			const parsed = parseFloat(text)
			if (isFinite(parsed)) {
				if (parsed <= 0 && !showZero) {
					return ''
				}
				numeric = parsed
			}
		}
	}

	const safeMax = typeof max == 'number' && isFinite(max) ? Math.floor(max) : 0
	if (numeric != null && numeric >= 0 && safeMax > 0 && numeric > safeMax) {
		return `${safeMax}+`
	}
	return text
}

/** 红点是否应展示（有具体 badge 文案时优先展示文案，不叠加红点） */
export function shouldShowBadgeDot(
	badge : number | string | null | undefined,
	dot : boolean | null | undefined,
	max : number = 99
) : boolean {
	return dot === true && formatBadgeText(badge, max) == ''
}
