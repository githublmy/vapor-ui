/** 回到顶部视觉主题风格：中性表面 / 品牌实心 / 深墨半透明 */
export type BackTopType = 'default' | 'primary' | 'dark'

/** 回到顶部尺寸档位 */
export type BackTopSize = 'small' | 'medium' | 'large'

/** 回到顶部按钮形状：正圆（长文案自动延展为胶囊）/ 圆角方形 */
export type BackTopShape = 'circle' | 'square'

/** 视口宽度与底部安全区快照 */
export type BackTopViewport = {
	windowWidth : number
	safeBottom : number
}

/** 编程式回顶配置 */
export type BackTopScrollOptions = {
	/** 目标滚动位置（px），默认沿用组件 targetTop 属性 */
	top? : number
	/** 滚动动画时长（ms），默认沿用组件 duration 属性 */
	duration? : number
}

/** vp-back-top 暴露实例方法类型 */
export type BackTopInstance = {
	/** 触发回到顶部（或滚动至指定目标位置） */
	scrollToTop : (options? : BackTopScrollOptions) => void
	/** 获取当前是否处于可见状态 */
	isVisible : () => boolean
	/** 获取当前记录的滚动距离（px） */
	getScrollTop : () => number
}
