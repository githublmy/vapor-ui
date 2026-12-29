/**
 * vp-transition 过渡动画容器纯逻辑引擎
 *
 * 抽离预设组合解析、入/退场时间与缓动归一化、位移距离与变换原点校验、
 * 以及跨端（Web / 微信小程序 / App 蒸汽模式）class 与内联样式生成逻辑。
 */

import { joinClasses, roundPx } from '../../utils/style'
import type {
	TransitionDelay,
	TransitionDuration,
	TransitionName,
	TransitionPhase,
	TransitionPresetName,
	TransitionSpec,
	TransitionTimingFunction
} from './types'

/** 默认过渡时长（ms），与 theme.scss 的 $vp-duration-enter 保持一致 */
export const DEFAULT_TRANSITION_DURATION : number = 220

/** 默认淡入微移距离 */
export const DEFAULT_TRANSITION_DISTANCE : string = '20px'

/** 默认标准缓动曲线，与 theme.scss 的 $vp-ease 保持一致 */
export const DEFAULT_TRANSITION_EASE : string = 'cubic-bezier(0.22, 1, 0.36, 1)'

/** 弹性曲线（用于 bounce 预设入场与 spring 别名） */
export const SPRING_TRANSITION_EASE : string = 'cubic-bezier(0.34, 1.56, 0.64, 1)'

/** 利落曲线（用于 snappy 别名） */
export const SNAPPY_TRANSITION_EASE : string = 'cubic-bezier(0.2, 0, 0, 1)'

/** 内置预设白名单 */
export const TRANSITION_PRESET_NAMES : readonly TransitionPresetName[] = [
	'fade',
	'fade-up',
	'fade-down',
	'fade-left',
	'fade-right',
	'slide-up',
	'slide-down',
	'slide-left',
	'slide-right',
	'zoom',
	'zoom-out',
	'bounce'
]

const STANDARD_TIMING_MAP : Record<string, string> = {
	ease: 'ease',
	'ease-in': 'ease-in',
	'ease-out': 'ease-out',
	'ease-in-out': 'ease-in-out',
	linear: 'linear',
	spring: SPRING_TRANSITION_EASE,
	snappy: SNAPPY_TRANSITION_EASE
}

const ORIGIN_KEYWORDS : readonly string[] = ['top', 'bottom', 'left', 'right', 'center']

function isValidPresetName(raw : string) : raw is TransitionPresetName {
	for (let i = 0; i < TRANSITION_PRESET_NAMES.length; i++) {
		if (TRANSITION_PRESET_NAMES[i] == raw) {
			return true
		}
	}
	return false
}

/**
 * 归一化非负整数毫秒值（允许 0，非法值或负数回退 fallback）
 */
export function resolveTransitionMs(raw : any, fallback : number) : number {
	if (typeof raw == 'number' && Number.isFinite(raw) && raw >= 0) {
		return Math.floor(raw)
	}
	return fallback
}

/**
 * 归一化入场与退场时长（ms）
 */
export function resolveTransitionDuration(
	raw : TransitionDuration | null | undefined,
	fallback : number = DEFAULT_TRANSITION_DURATION
) : { enter : number; leave : number } {
	if (typeof raw == 'number') {
		const ms = resolveTransitionMs(raw, fallback)
		return { enter: ms, leave: ms }
	}
	if (raw != null && typeof raw == 'object') {
		return {
			enter: resolveTransitionMs(raw.enter, fallback),
			leave: resolveTransitionMs(raw.leave, fallback)
		}
	}
	return { enter: fallback, leave: fallback }
}

/**
 * 归一化入场与退场延迟（ms）
 */
export function resolveTransitionDelay(
	raw : TransitionDelay | null | undefined
) : { enter : number; leave : number } {
	return resolveTransitionDuration(raw, 0)
}

/**
 * 归一化单条 CSS 缓动函数字符串：
 *   - 识别标准关键字（ease / ease-in / ease-out / ease-in-out / linear）与内置别名（spring / snappy）；
 *   - 校验并透传合法的 cubic-bezier(x1, y1, x2, y2)；
 *   - 其余非法字符串回退 fallback，避免注入破坏内联样式。
 */
export function resolveSingleTimingFunction(raw : any, fallback : string) : string {
	if (typeof raw != 'string') {
		return fallback
	}
	const text = raw.trim()
	if (text == '') {
		return fallback
	}
	const lower = text.toLowerCase()
	if (Object.prototype.hasOwnProperty.call(STANDARD_TIMING_MAP, lower)) {
		return STANDARD_TIMING_MAP[lower]
	}
	const bezier = /^cubic-bezier\(\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*\)$/i.exec(text)
	if (bezier != null) {
		const x1 = parseFloat(bezier[1])
		const y1 = parseFloat(bezier[2])
		const x2 = parseFloat(bezier[3])
		const y2 = parseFloat(bezier[4])
		if (
			Number.isFinite(x1) && Number.isFinite(y1) &&
			Number.isFinite(x2) && Number.isFinite(y2) &&
			x1 >= 0 && x1 <= 1 && x2 >= 0 && x2 <= 1
		) {
			return `cubic-bezier(${x1}, ${y1}, ${x2}, ${y2})`
		}
	}
	return fallback
}

/**
 * 归一化入场与退场缓动曲线：
 * bounce 预设在未显式覆盖时，入场默认使用弹性曲线，退场保持平滑曲线。
 */
export function resolveTransitionTimingPair(
	raw : TransitionTimingFunction | null | undefined,
	isBounce : boolean = false
) : { enter : string; leave : string } {
	const defaultEnter = isBounce ? SPRING_TRANSITION_EASE : DEFAULT_TRANSITION_EASE
	const defaultLeave = DEFAULT_TRANSITION_EASE
	if (typeof raw == 'string') {
		const resolved = resolveSingleTimingFunction(raw, '')
		if (resolved != '') {
			return { enter: resolved, leave: resolved }
		}
		return { enter: defaultEnter, leave: defaultLeave }
	}
	if (raw != null && typeof raw == 'object') {
		return {
			enter: resolveSingleTimingFunction(raw.enter, defaultEnter),
			leave: resolveSingleTimingFunction(raw.leave, defaultLeave)
		}
	}
	return { enter: defaultEnter, leave: defaultLeave }
}

/**
 * 归一化 fade-up / fade-down / fade-left / fade-right 位移距离（仅正值跨端单位 px / rpx / upx / %）
 */
export function resolveTransitionDistance(
	raw : number | string | null | undefined,
	fallback : string = DEFAULT_TRANSITION_DISTANCE
) : string {
	if (typeof raw == 'number') {
		return Number.isFinite(raw) && raw > 0 ? `${roundPx(raw)}px` : fallback
	}
	if (typeof raw != 'string') {
		return fallback
	}
	const text = raw.trim()
	if (text == '') {
		return fallback
	}
	if (/^(\d+(?:\.\d+)?|\.\d+)$/.test(text)) {
		const num = parseFloat(text)
		return Number.isFinite(num) && num > 0 ? `${roundPx(num)}px` : fallback
	}
	const matched = /^(\d+(?:\.\d+)?|\.\d+)(px|rpx|upx|%)$/i.exec(text)
	if (matched == null) {
		return fallback
	}
	const num = parseFloat(matched[1])
	const unit = matched[2].toLowerCase()
	if (!Number.isFinite(num) || num <= 0) {
		return fallback
	}
	return `${roundPx(num)}${unit}`
}

/** 为长度值生成同单位的 0 值，确保原生与浏览器 transform 插值函数完全同构 */
function zeroForLength(length : string) : string {
	if (length.endsWith('%')) {
		return '0%'
	}
	if (length.endsWith('rpx')) {
		return '0rpx'
	}
	if (length.endsWith('upx')) {
		return '0upx'
	}
	return '0px'
}

/** 对已校验的正长度值取负 */
function negateLength(length : string) : string {
	return `-${length}`
}

/**
 * 归一化 transform-origin：支持 1~2 个方位关键字或跨端长度/百分比值
 */
export function resolveTransitionOrigin(raw : string | null | undefined) : string {
	if (typeof raw != 'string') {
		return ''
	}
	const text = raw.trim()
	if (text == '') {
		return ''
	}
	const tokens = text.split(/\s+/)
	if (tokens.length == 0 || tokens.length > 2) {
		return ''
	}
	const safeTokens : string[] = []
	for (let i = 0; i < tokens.length; i++) {
		const token = tokens[i].toLowerCase()
		if (ORIGIN_KEYWORDS.indexOf(token) >= 0) {
			safeTokens.push(token)
			continue
		}
		if (token == '0') {
			safeTokens.push('0px')
			continue
		}
		const matched = /^([+-]?(?:\d+(?:\.\d+)?|\.\d+))(px|rpx|upx|%)$/i.exec(token)
		if (matched == null) {
			return ''
		}
		const num = parseFloat(matched[1])
		if (!Number.isFinite(num)) {
			return ''
		}
		safeTokens.push(`${roundPx(num)}${matched[2].toLowerCase()}`)
	}
	return safeTokens.join(' ')
}

/**
 * 清理附加内联样式串并补齐尾部分号，防止与后续样式属性粘连
 */
export function normalizeCustomStyle(raw : string | null | undefined) : string {
	if (typeof raw != 'string') {
		return ''
	}
	const trimmed = raw.trim()
	if (trimmed == '') {
		return ''
	}
	return trimmed.endsWith(';') ? trimmed : `${trimmed};`
}

/**
 * 解析过渡名称（支持单个预设、'custom' 或预设名数组组合），输出同构几何与属性规格
 */
export function resolveTransitionSpec(
	name : TransitionName | TransitionName[] | string | string[] | null | undefined,
	distance? : number | string | null
) : TransitionSpec {
	const resolvedDistance = resolveTransitionDistance(distance)

	if (name == 'custom') {
		return {
			isCustom: true,
			hasOpacity: false,
			hasTransform: false,
			fromTransform: '',
			toTransform: '',
			isBounce: false,
			properties: 'all'
		}
	}

	const rawList : string[] = Array.isArray(name)
		? name
		: (typeof name == 'string' ? [name] : ['fade'])

	const presets : TransitionPresetName[] = []
	let explicitlyCustom = false

	for (let i = 0; i < rawList.length; i++) {
		const item = typeof rawList[i] == 'string' ? rawList[i].trim() : ''
		if (item == 'custom') {
			explicitlyCustom = true
			continue
		}
		if (isValidPresetName(item)) {
			presets.push(item)
		}
	}

	if (presets.length == 0) {
		if (explicitlyCustom) {
			return {
				isCustom: true,
				hasOpacity: false,
				hasTransform: false,
				fromTransform: '',
				toTransform: '',
				isBounce: false,
				properties: 'all'
			}
		}
		presets.push('fade')
	}

	let hasOpacity = false
	let translateX = ''
	let translateY = ''
	let scaleVal = ''
	let isBounce = false

	for (let i = 0; i < presets.length; i++) {
		const preset = presets[i]
		switch (preset) {
			case 'fade':
				hasOpacity = true
				break
			case 'fade-up':
				hasOpacity = true
				translateY = resolvedDistance
				break
			case 'fade-down':
				hasOpacity = true
				translateY = negateLength(resolvedDistance)
				break
			case 'fade-left':
				hasOpacity = true
				translateX = negateLength(resolvedDistance)
				break
			case 'fade-right':
				hasOpacity = true
				translateX = resolvedDistance
				break
			case 'slide-up':
				translateY = '100%'
				break
			case 'slide-down':
				translateY = '-100%'
				break
			case 'slide-left':
				translateX = '-100%'
				break
			case 'slide-right':
				translateX = '100%'
				break
			case 'zoom':
				hasOpacity = true
				scaleVal = '0.86'
				break
			case 'zoom-out':
				hasOpacity = true
				scaleVal = '1.16'
				break
			case 'bounce':
				hasOpacity = true
				scaleVal = '0.8'
				isBounce = true
				break
		}
	}

	const fromParts : string[] = []
	const toParts : string[] = []

	if (translateX != '') {
		fromParts.push(`translateX(${translateX})`)
		toParts.push(`translateX(${zeroForLength(translateX)})`)
	}
	if (translateY != '') {
		fromParts.push(`translateY(${translateY})`)
		toParts.push(`translateY(${zeroForLength(translateY)})`)
	}
	if (scaleVal != '') {
		fromParts.push(`scale(${scaleVal})`)
		toParts.push('scale(1)')
	}

	const hasTransform = fromParts.length > 0
	const propParts : string[] = []
	if (hasOpacity) {
		propParts.push('opacity')
	}
	if (hasTransform) {
		propParts.push('transform')
	}

	return {
		isCustom: false,
		hasOpacity,
		hasTransform,
		fromTransform: fromParts.join(' '),
		toTransform: toParts.join(' '),
		isBounce,
		properties: propParts.length > 0 ? propParts.join(', ') : 'opacity'
	}
}

export type TransitionClassOptions = {
	phase : TransitionPhase
	display : boolean
	customClass? : any
	enterClass? : any
	enterActiveClass? : any
	enterToClass? : any
	leaveClass? : any
	leaveActiveClass? : any
	leaveToClass? : any
}

/**
 * 按当前状态机阶段组装根节点类名：
 *   - 隐藏态附加 vp-transition--hidden（display: none）
 *   - 首帧与退场态附加 vp-transition--leaving（禁用穿透点击）
 *   - 自定义 6 阶段类名按精确生命周期挂载
 */
export function buildTransitionClasses(options : TransitionClassOptions) : string {
	const classes : string[] = []

	if (options.phase == 'enter-from') {
		const cls = joinClasses([], options.enterClass)
		if (cls != '') classes.push(cls)
	} else if (options.phase == 'enter-active') {
		const activeCls = joinClasses([], options.enterActiveClass)
		const toCls = joinClasses([], options.enterToClass)
		if (activeCls != '') classes.push(activeCls)
		if (toCls != '') classes.push(toCls)
	} else if (options.phase == 'leave-from') {
		const cls = joinClasses([], options.leaveClass)
		if (cls != '') classes.push(cls)
	} else if (options.phase == 'leave-active') {
		const activeCls = joinClasses([], options.leaveActiveClass)
		const toCls = joinClasses([], options.leaveToClass)
		if (activeCls != '') classes.push(activeCls)
		if (toCls != '') classes.push(toCls)
	}

	const custom = joinClasses([], options.customClass)
	if (custom != '') {
		classes.push(custom)
	}

	if (!options.display || options.phase == 'hidden') {
		classes.push('vp-transition--hidden')
	} else if (
		options.phase == 'enter-from' ||
		options.phase == 'leave-from' ||
		options.phase == 'leave-active'
	) {
		classes.push('vp-transition--leaving')
	}

	return classes.join(' ')
}

export type TransitionStyleOptions = {
	phase : TransitionPhase
	spec : TransitionSpec
	enterDuration : number
	leaveDuration : number
	enterDelay : number
	leaveDelay : number
	enterTiming : string
	leaveTiming : string
	origin : string
	resetOrigin : boolean
	customStyle : string
	hasCustomEnterActive : boolean
	hasCustomLeaveActive : boolean
}

/**
 * 构建跨端过渡内联样式：
 *   - customStyle 置于最前，支持 fixed/z-index 等定位扩展且不覆盖过渡状态；
 *   - enter-from / leave-from / hidden / entered 阶段强制 transition-duration:0ms，避免首帧反向插值与残留延迟；
 *   - entered 稳态将 transform 还原为 none，避免破坏内部 position: fixed 子元素的视口包含块；
 *   - custom 模式下不覆盖 opacity/transform，若用户传了 enterActiveClass/leaveActiveClass 则不覆盖其过渡参数。
 */
export function buildTransitionStyle(options : TransitionStyleOptions) : string {
	const parts : string[] = []

	const extraStyle = normalizeCustomStyle(options.customStyle)
	if (extraStyle != '') {
		parts.push(extraStyle)
	}

	if (options.origin != '') {
		parts.push(`transform-origin:${options.origin};`)
	} else if (options.resetOrigin) {
		parts.push('transform-origin:50% 50%;')
	}

	const { phase, spec } = options

	if (spec.isCustom) {
		// 当用户通过 enterActiveClass / leaveActiveClass 自行声明过渡参数时，
		// 非活跃阶段切勿写入内联 transition-duration:0ms，避免 App 蒸汽模式移除空串时
		// 残留内联 0ms 覆盖外部自定义类的 transition-duration。
		const useClassTransition = options.hasCustomEnterActive || options.hasCustomLeaveActive
		if (phase == 'enter-active') {
			if (!options.hasCustomEnterActive) {
				parts.push(`transition-property:${spec.properties};`)
				parts.push(`transition-duration:${options.enterDuration}ms;`)
				parts.push(`transition-timing-function:${options.enterTiming};`)
				parts.push(`transition-delay:${options.enterDelay}ms;`)
			} else if (options.enterDuration == 0) {
				parts.push('transition-duration:0ms;transition-delay:0ms;')
			}
		} else if (phase == 'leave-active') {
			if (!options.hasCustomLeaveActive) {
				parts.push(`transition-property:${spec.properties};`)
				parts.push(`transition-duration:${options.leaveDuration}ms;`)
				parts.push(`transition-timing-function:${options.leaveTiming};`)
				parts.push(`transition-delay:${options.leaveDelay}ms;`)
			} else if (options.leaveDuration == 0) {
				parts.push('transition-duration:0ms;transition-delay:0ms;')
			}
		} else if (!useClassTransition) {
			parts.push('transition-duration:0ms;transition-delay:0ms;')
		}
		return parts.join('')
	}

	// 内置预设与数组组合模式：统一显式输出 opacity 与 transform，确保动态切换 name 无状态残留
	if (phase == 'hidden' || phase == 'enter-from') {
		parts.push(`opacity:${spec.hasOpacity ? 0 : 1};`)
		parts.push(`transform:${spec.hasTransform ? spec.fromTransform : 'none'};`)
		parts.push(`transition-property:${spec.properties};`)
		parts.push('transition-duration:0ms;')
		parts.push('transition-delay:0ms;')
		return parts.join('')
	}

	if (phase == 'enter-active') {
		parts.push('opacity:1;')
		parts.push(`transform:${spec.hasTransform ? spec.toTransform : 'none'};`)
		parts.push(`transition-property:${spec.properties};`)
		parts.push(`transition-duration:${options.enterDuration}ms;`)
		parts.push(`transition-timing-function:${options.enterTiming};`)
		parts.push(`transition-delay:${options.enterDelay}ms;`)
		return parts.join('')
	}

	if (phase == 'entered') {
		parts.push('opacity:1;')
		parts.push('transform:none;')
		parts.push(`transition-property:${spec.properties};`)
		parts.push('transition-duration:0ms;')
		parts.push('transition-delay:0ms;')
		return parts.join('')
	}

	if (phase == 'leave-from') {
		parts.push('opacity:1;')
		parts.push(`transform:${spec.hasTransform ? spec.toTransform : 'none'};`)
		parts.push(`transition-property:${spec.properties};`)
		parts.push('transition-duration:0ms;')
		parts.push('transition-delay:0ms;')
		return parts.join('')
	}

	// leave-active
	parts.push(`opacity:${spec.hasOpacity ? 0 : 1};`)
	parts.push(`transform:${spec.hasTransform ? spec.fromTransform : 'none'};`)
	parts.push(`transition-property:${spec.properties};`)
	parts.push(`transition-duration:${options.leaveDuration}ms;`)
	parts.push(`transition-timing-function:${options.leaveTiming};`)
	parts.push(`transition-delay:${options.leaveDelay}ms;`)
	return parts.join('')
}
