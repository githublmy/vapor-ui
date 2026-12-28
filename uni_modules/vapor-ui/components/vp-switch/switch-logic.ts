/**
 * vp-switch 开关纯逻辑模块（零框架依赖）
 *
 * 抽离轨道尺寸规格、双态文案宽度估算、布局计算与异步 beforeChange 放行判定，
 * 供组件本体与回归测试共用。
 */

/** 文案左右外边距（px），与 index.scss 中 .vp-switch__text 保持一致 */
export const SWITCH_TEXT_MARGIN : number = 4

export type SwitchLayout = {
	width : number
	height : number
	padding : number
	thumbSide : number
	textSlotWidth : number
	textWidth : number
}

/** 按尺寸档位返回轨道基准规格：[最小宽, 高度, 上下内边距] */
export function resolveSwitchTrackConfig(size : string) : [number, number, number] {
	if (size == 'mini') {
		return [30, 18, 3]
	}
	if (size == 'small') {
		return [38, 22, 3]
	}
	if (size == 'large') {
		return [58, 34, 4]
	}
	return [48, 28, 3]
}

/** 按尺寸档位返回轨道内文案字号（px） */
export function resolveSwitchTextFontSize(size : string) : number {
	if (size == 'mini') {
		return 10
	}
	if (size == 'small') {
		return 11
	}
	if (size == 'large') {
		return 13
	}
	return 12
}

/** 单字符宽度估算（CJK 满宽、数字 0.58、大写 0.75、其余 0.6） */
export function estimateSwitchCharWidth(code : number, font : number) : number {
	if (code >= 0x2E80) {
		return font
	}
	if (code >= 48 && code <= 57) {
		return font * 0.58
	}
	if (code >= 65 && code <= 90) {
		return font * 0.75
	}
	return font * 0.6
}

/** 估算轨道内文案宽度（向上取整并保留 2px 安全余量） */
export function estimateSwitchTextWidth(text : string, font : number) : number {
	if (text == '') {
		return 0
	}
	let width : number = 0
	for (let i = 0; i < text.length; i++) {
		width += estimateSwitchCharWidth(text.charCodeAt(i), font)
	}
	return Math.ceil(width + 2)
}

/** 计算开关整体轨道与文案槽布局（取 onText / offText 较大者避免切换时抖宽） */
export function computeSwitchLayout(size : string, onText : string, offText : string) : SwitchLayout {
	const cfg = resolveSwitchTrackConfig(size)
	const font = resolveSwitchTextFontSize(size)
	const showText = onText != '' || offText != ''
	let textSlotWidth = 0
	if (showText) {
		const onWidth = estimateSwitchTextWidth(onText, font)
		const offWidth = estimateSwitchTextWidth(offText, font)
		textSlotWidth = onWidth > offWidth ? onWidth : offWidth
	}
	const thumbSide = cfg[1] - cfg[2] * 2
	const textBox = textSlotWidth > 0 ? textSlotWidth + SWITCH_TEXT_MARGIN * 2 : 0
	const rawWidth = thumbSide + cfg[2] * 2 + textBox
	const width = rawWidth > cfg[0] ? rawWidth : cfg[0]
	const available = width - cfg[2] * 2 - thumbSide - SWITCH_TEXT_MARGIN * 2
	const textWidth = textSlotWidth > 0 ? (available > textSlotWidth ? available : textSlotWidth) : 0
	return {
		width,
		height: cfg[1],
		padding: cfg[2],
		thumbSide,
		textSlotWidth,
		textWidth
	}
}

/**
 * 执行变化前钩子：
 *   - 严格返回 false 才拦截；0 / '' / [] / undefined / null / true 均放行；
 *   - 同步抛错或 Promise reject 一律按拦截处理。
 */
export async function evaluateSwitchBeforeChange(
	hook : (next : boolean) => any,
	next : boolean
) : Promise<boolean> {
	try {
		const result : any = await hook(next)
		return result !== false
	} catch {
		return false
	}
}
