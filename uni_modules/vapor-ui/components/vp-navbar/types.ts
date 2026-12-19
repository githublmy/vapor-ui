/**
 * vp-navbar 导航栏组件公共类型定义
 */

/** 标题对齐方式 */
export type NavbarTitleAlign = 'center' | 'left'

/** 首页按钮跳转方式 */
export type NavbarHomeOpenType = 'reLaunch' | 'switchTab' | 'redirectTo'

/** 返回前异步/同步拦截钩子（返回 false 时取消自动返回） */
export type NavbarBeforeBack = () => boolean | Promise<boolean>

/** 微信小程序右上角胶囊几何信息（单位：px） */
export type NavbarCapsuleRect = {
	width : number
	height : number
	top : number
	right : number
	bottom : number
	left : number
}

/** 导航栏实时布局尺寸（单位：px） */
export type NavbarMetrics = {
	/** 顶部状态栏占位高度（px） */
	statusBarHeight : number
	/** 导航主体栏高度（px） */
	barHeight : number
	/** 底部扩展插槽高度（px） */
	bottomHeight : number
	/** 导航栏整体高度（状态栏 + 主体栏 + 底部扩展区，px） */
	totalHeight : number
	/** 小程序胶囊宽度（非小程序端为 0，px） */
	capsuleWidth : number
	/** 小程序右侧安全避让宽度（非小程序端或关闭避让时为 0，px） */
	capsuleRightInset : number
}

/** 组件通过 defineExpose 暴露的实例方法 */
export type NavbarInstance = {
	/** 获取当前导航栏布局尺寸副本（单位：px） */
	getMetrics : () => NavbarMetrics
	/** 重新读取状态栏、小程序胶囊与固定占位高度 */
	refresh : () => NavbarMetrics
}
