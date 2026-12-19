/**
 * vp-tabbar 底部标签栏类型定义
 */

/** 标签栏外观形态：通栏贴底 / 悬浮胶囊岛 */
export type TabbarShape = 'default' | 'floating'

/** 激活指示器样式：无 / 柔和胶囊背板 / 底部小圆点 */
export type TabbarIndicator = 'none' | 'pill' | 'dot'

/** 内置路由跳转方式 */
export type TabbarOpenType = 'switchTab' | 'navigateTo' | 'redirectTo' | 'reLaunch'

/** 底部标签项数据结构 */
export type TabbarItem = {
	/** 标签文案（为空时可呈现纯图标或纯凸起按钮形态） */
	text? : string
	/** 绑定值，与 v-model / change 交互；未传时默认回退为当前索引 */
	value? : number | string
	/** 未选中态内置图标名（vp-icon 图标名） */
	icon? : string
	/** 选中态内置图标名（未传时沿用 icon） */
	activeIcon? : string
	/** 未选中态自定义图片地址（与 icon 同时存在时优先展示图片） */
	image? : string
	/** 选中态自定义图片地址（未传时沿用 image） */
	activeImage? : string
	/** 徽标内容（数字或短文字；数字超过 badgeMax 时自动显示 max+） */
	badge? : string | number
	/** 单项徽标数字上限，未传时继承组件 badgeMax */
	badgeMax? : number
	/** 是否显示小红点（存在有效 badge 时优先显示 badge） */
	dot? : boolean
	/** 是否禁用该标签项 */
	disabled? : boolean
	/** 是否渲染为中间凸起大按钮（如发布 / 扫码 / 点单入口） */
	midButton? : boolean
	/** 凸起大按钮自定义背景色或三参数 linear-gradient */
	midButtonBg? : string
	/** 凸起大按钮前景图标色（默认 #ffffff） */
	midButtonColor? : string
	/** 可选跳转路径（开启 route 或点击时触发页面跳转） */
	url? : string
	/** 路由跳转方式，默认 switchTab */
	openType? : TabbarOpenType
}

/** 切换前的同步或异步拦截钩子；返回 false 时阻止本次切换 */
export type TabbarBeforeChange = (
	value : number | string,
	index : number,
	item : TabbarItem
) => boolean | Promise<boolean>

/** 底部标签栏实时布局尺寸 */
export type TabbarMetrics = {
	/** 主体栏高度（px，不含底部安全区） */
	barHeight : number
	/** 底部安全区高度（px） */
	safeAreaBottom : number
	/** 悬浮胶囊模式下底栏距屏幕底边/安全区的额外悬浮间距（px），通栏模式下为 0 */
	floatingOffset : number
	/** 底部标签栏实际占用总高度（px） */
	totalHeight : number
}

/** 组件实例对外暴露的方法集合 */
export type TabbarInstance = {
	/** 读取当前底部标签栏尺寸快照 */
	getMetrics : () => TabbarMetrics
	/** 重新读取底部安全区并测量容器尺寸，同时同步 layout 事件 */
	refresh : () => TabbarMetrics
}
