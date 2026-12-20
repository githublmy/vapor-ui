/**
 * vp-fab 悬浮按钮类型定义
 */

/** 语义配色类型（default 为中性卡片表面风，其余对齐全库 5 档语义色） */
export type FabType = 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'default'

/** 外观变体：实心 / 柔和浅底 / 描边表面 */
export type FabVariant = 'solid' | 'soft' | 'plain'

/** 尺寸档位：small(44px) / medium(52px) / large(60px) */
export type FabSize = 'small' | 'medium' | 'large'

/** 按钮形状：正圆（含文案时自动呈胶囊）/ 圆角方形 */
export type FabShape = 'circle' | 'square'

/** 固定悬浮预设停靠角 */
export type FabPosition = 'right-bottom' | 'left-bottom' | 'right-top' | 'left-top'

/** 允许拖拽的轴向 */
export type FabDragAxis = 'all' | 'x' | 'y'

/** 松手磁吸贴边方向 */
export type FabMagnetic = 'x' | 'y' | 'none'

/** 菜单展开方向（auto 按按钮所在象限自动决定向上或向下） */
export type FabDirection = 'auto' | 'top' | 'bottom' | 'left' | 'right'

/** 展开方向解析后的具体值 */
export type FabResolvedDirection = 'top' | 'bottom' | 'left' | 'right'

/** 当前停靠侧 */
export type FabSide = 'left' | 'right' | 'top' | 'bottom'

/** 操作菜单子项数据结构 */
export type FabAction = {
	/** 唯一键（用于列表 key 与业务识别；缺省时回退索引） */
	key? : string | number
	/** 展示文案（横向展开时作为辅助标题，纵向展开时在图标内侧渲染胶囊标签） */
	text? : string
	/** 内置图标名（vp-icon） */
	icon? : string
	/** 自定义图片地址（优先级高于 icon） */
	image? : string
	/** 自定义图标/前景颜色 */
	color? : string
	/** 自定义按钮背景色或三参数 linear-gradient */
	background? : string
	/** 徽标内容（数字自动按 badgeMax 截断） */
	badge? : string | number
	/** 是否显示小红点（存在有效 badge 时优先显示 badge） */
	dot? : boolean
	/** 是否禁用该子项 */
	disabled? : boolean
}

/** 悬浮按钮实时坐标与停靠侧快照 */
export type FabPositionState = {
	/** 相对视口左边缘的距离（px） */
	x : number
	/** 相对视口上边缘的距离（px） */
	y : number
	/** 当前所处水平或磁吸停靠侧 */
	side : FabSide
}

/** 视口与安全区几何快照 */
export type FabViewport = {
	windowWidth : number
	windowHeight : number
	safeTop : number
	safeBottom : number
}

/** 可拖拽边界矩形（按钮左上角可落点的安全范围，单位 px） */
export type FabBounds = {
	minX : number
	maxX : number
	minY : number
	maxY : number
}

/** 组件实例对外暴露的方法集合 */
export type FabInstance = {
	/** 展开操作菜单（有 actions 且非禁用/加载态时生效） */
	open : () => void
	/** 收起操作菜单 */
	close : () => void
	/** 切换操作菜单展开与收起 */
	toggle : () => void
	/** 获取当前悬浮坐标与停靠侧快照 */
	getPosition : () => FabPositionState
	/** 编程式设置悬浮坐标（自动钳制在视口安全边界内） */
	setPosition : (x : number, y : number, animate? : boolean) => FabPositionState
	/** 重置回初始停靠角位置 */
	resetPosition : (animate? : boolean) => FabPositionState
}
