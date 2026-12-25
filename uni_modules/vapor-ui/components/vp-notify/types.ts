/** 通知语义类型 */
export type NotifyType = 'primary' | 'success' | 'warning' | 'danger'

/** 通知弹出位置 */
export type NotifyPosition = 'top' | 'bottom'

/** 命令式调用参数 */
export type NotifyOptions = {
	/** 通知文案 */
	message : string
	/** 语义类型，默认 primary */
	type? : NotifyType
	/** 自动关闭时长（ms），<=0 表示不自动关闭，默认 3000 */
	duration? : number
	/** 弹出位置：top / bottom，默认 top */
	position? : NotifyPosition
	/** 额外顶/底偏移量（数字按 px，支持带单位字符串），默认 0 */
	offset? : number | string
	/** 顶部模式是否自动适配状态栏/刘海安全区（自定义导航栏全屏页开启），默认 false */
	safeAreaInsetTop? : boolean
	/** 底部模式是否自动适配底部手势条安全区，默认 true */
	safeAreaInsetBottom? : boolean
	/** 左侧图标名：留空按 type 取默认图标，传 'none' 隐藏图标 */
	icon? : string
	/** 是否显示右侧关闭按钮，默认 false */
	closeable? : boolean
	/** 自定义文字颜色 */
	color? : string
	/** 自定义背景色或线性渐变 */
	background? : string
	/** 是否以浮动圆角卡片样式呈现，默认 false（通栏横幅） */
	card? : boolean
	/** 层级，默认 9650 */
	zIndex? : number
	/** 点击通知内容回调 */
	onClick? : () => void
	/** 主动关闭或定时关闭回调 */
	onClose? : () => void
	/** 展开过渡完成回调 */
	onOpened? : () => void
	/** 收起过渡完成回调 */
	onClosed? : () => void
}

/** 内部规范化状态 */
export type NotifyState = {
	message : string
	type : NotifyType
	duration : number
	position : NotifyPosition
	offset : number | string
	safeAreaInsetTop : boolean
	safeAreaInsetBottom : boolean
	icon : string
	closeable : boolean
	color : string
	background : string
	card : boolean
	zIndex : number
	onClick : (() => void) | null
	onClose : (() => void) | null
	onOpened : (() => void) | null
	onClosed : (() => void) | null
}
