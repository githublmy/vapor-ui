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
