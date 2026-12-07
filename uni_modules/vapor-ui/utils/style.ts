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
export function joinClasses(classes : string[], customClass : string = '') : string {
	if (customClass == null || customClass == '') {
		return classes.join(' ')
	}
	// 复制一份再追加，避免修改调用方传入的数组
	const result : string[] = classes.slice()
	result.push(customClass)
	return result.join(' ')
}

/**
 * 尺寸归一化
 *
 * - 数字：大于 0 时按 px 输出，否则返回空串；
 * - 纯数字字符串（如 "24"）：按 px 输出，否则返回空串；
 * - 带单位的字符串（如 "24px" / "2rem" / "30rpx"）：原样透传；
 * - 空串：返回空串。
 *
 * 返回空串表示「未提供有效尺寸」，由调用方决定是否回退到默认值。
 */
export function normalizeSize(raw : number | string) : string {
	if (typeof raw == 'number') {
		return raw > 0 ? raw + 'px' : ''
	}
	const text = raw.trim()
	if (text == '') {
		return ''
	}
	// 纯数字按像素处理，兼容 size="24" / icon-size="18" 的写法
	if (/^[0-9]+(\.[0-9]+)?$/.test(text)) {
		const num = parseFloat(text)
		return num > 0 ? num + 'px' : ''
	}
	// 带单位的写法原样透传
	return text
}
