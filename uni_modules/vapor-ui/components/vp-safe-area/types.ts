/**
 * vp-safe-area 安全区域组件公共类型定义
 */

/** 单条安全区边方向 */
export type SafeAreaEdge = 'top' | 'right' | 'bottom' | 'left'

/** 快捷位置预设（单边或多边组合） */
export type SafeAreaPosition = 'top' | 'right' | 'bottom' | 'left' | 'vertical' | 'horizontal' | 'all'

/** 固定定位停靠边（仅支持四条单边） */
export type SafeAreaFixedAnchor = SafeAreaEdge

/** 四个方向安全区启用状态 */
export type SafeAreaActiveEdges = {
	top : boolean
	right : boolean
	bottom : boolean
	left : boolean
}

/** 运行时读取到的系统安全区插入距离（单位：px） */
export type SafeAreaInsets = {
	top : number
	right : number
	bottom : number
	left : number
	/** 系统状态栏高度（px） */
	statusBarHeight : number
}

/** 组件通过 defineExpose 暴露的实例方法 */
export type SafeAreaInstance = {
	/** 获取当前读取到的安全区距离副本（单位：px） */
	getInsets : () => SafeAreaInsets
	/** 重新读取系统安全区距离，并在 fixed + placeholder 模式下重新测量固定层尺寸 */
	refresh : () => SafeAreaInsets
}
