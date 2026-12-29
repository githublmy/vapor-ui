/**
 * vp-transition 过渡动画容器类型定义
 */

/** 内置过渡动画预设名 */
export type TransitionPresetName =
	| 'fade'
	| 'fade-up'
	| 'fade-down'
	| 'fade-left'
	| 'fade-right'
	| 'slide-up'
	| 'slide-down'
	| 'slide-left'
	| 'slide-right'
	| 'zoom'
	| 'zoom-out'
	| 'bounce'

/** 单个过渡名称（内置预设或自定义类名模式） */
export type TransitionName = TransitionPresetName | 'custom'

/** 入场 / 退场独立时间配置（ms） */
export type TransitionDurationObject = {
	enter? : number
	leave? : number
}

/** 过渡时长入参 */
export type TransitionDuration = number | TransitionDurationObject

/** 过渡延迟入参 */
export type TransitionDelay = number | TransitionDurationObject

/** 内置缓动曲线别名 */
export type TransitionTimingPreset =
	| 'ease'
	| 'ease-in'
	| 'ease-out'
	| 'ease-in-out'
	| 'linear'
	| 'spring'
	| 'snappy'

/** 入场 / 退场独立缓动曲线配置 */
export type TransitionTimingObject = {
	enter? : string
	leave? : string
}

/** 缓动曲线入参（支持内置别名或自定义 cubic-bezier(...)） */
export type TransitionTimingFunction = TransitionTimingPreset | TransitionTimingObject | string

/** 过渡状态机当前所处阶段 */
export type TransitionPhase =
	| 'hidden'
	| 'enter-from'
	| 'enter-active'
	| 'entered'
	| 'leave-from'
	| 'leave-active'

/** 解析后的过渡几何与属性规格 */
export type TransitionSpec = {
	/** 是否为纯自定义类名模式 */
	isCustom : boolean
	/** 是否包含透明度过渡 */
	hasOpacity : boolean
	/** 是否包含变换过渡 */
	hasTransform : boolean
	/** 起始 / 退场终态的 transform 字符串（无变换时为空串） */
	fromTransform : string
	/** 激活态的同构恒等 transform 字符串（无变换时为空串） */
	toTransform : string
	/** 是否包含 bounce 弹性预设 */
	isBounce : boolean
	/** CSS transition-property 取值 */
	properties : string
}

/** 组件通过 ref 暴露的实例方法 */
export type TransitionExpose = {
	/** 获取当前过渡状态机阶段 */
	getPhase : () => TransitionPhase
}
