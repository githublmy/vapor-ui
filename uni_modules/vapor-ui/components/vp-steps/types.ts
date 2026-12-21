/**
 * vp-steps / vp-step 公共类型与跨组件通信常量
 */

/** 步骤条排列方向：horizontal 横向 / vertical 纵向时间轴 */
export type StepDirection = 'horizontal' | 'vertical'

/** 步骤节点状态 */
export type StepStatus = 'wait' | 'process' | 'finish' | 'success' | 'warning' | 'error'

/** 连接线样式：solid 实线 / dashed 虚线 */
export type StepLineStyle = 'solid' | 'dashed'

/** 纵向模式下时间戳展示位置：bottom 描述下方 / right 标题同行右侧 / left 左侧独立时间列 */
export type StepTimePosition = 'bottom' | 'right' | 'left'

/** 标题右侧快捷状态胶囊语义色 */
export type StepTagType = 'primary' | 'success' | 'warning' | 'danger' | 'info'

/** 步骤唯一业务标识 */
export type StepName = string | number

/** 数据驱动模式（items）单项配置 */
export type StepItemOption = {
	/** 步骤业务标识（可选，透传给 click-step 事件） */
	name? : StepName
	/** 步骤标题 */
	title? : string
	/** 步骤描述说明 */
	desc? : string
	/** 时间文本（如 '12-21 14:30' 或 '12-21'） */
	time? : string
	/** 辅助时间（timePosition="left" 时展示在主时间下方，如 '14:30'） */
	subTime? : string
	/** 单独覆盖当前步骤状态，不传则由容器 active 自动推导 */
	status? : StepStatus | ''
	/** 自定义 vp-icon 图标名称 */
	icon? : string
	/** 自定义图标字号 */
	iconSize? : number | string
	/** 单项覆盖激活/高亮色 */
	activeColor? : string
	/** 是否禁用当前步骤（clickable 模式下不可点击） */
	disabled? : boolean
	/** 标题右侧快捷状态标签文案（如 '已同意' / '审批中' / '已驳回'） */
	tag? : string
	/** 快捷状态标签语义类型，不传时随步骤状态自动映射 */
	tagType? : StepTagType | ''
}

/** 点击步骤项事件载荷 */
export type StepClickEvent = {
	/** 步骤顺序索引（从 0 开始） */
	index : number
	/** 步骤业务标识（未传 name 时回退为 index） */
	name : StepName
	/** 当前步骤生效状态 */
	status : StepStatus
	/** 步骤标题 */
	title : string
	/** 当前步骤是否禁用 */
	disabled : boolean
}

/** 步骤在容器中的位置元信息 */
export type StepPosition = {
	/** 当前步骤在序列中的逻辑索引（从 0 开始） */
	index : number
	/** 步骤总数量 */
	total : number
	/** 逻辑首项（index === 0） */
	isFirst : boolean
	/** 逻辑末项（index === total - 1） */
	isLast : boolean
	/** 视觉首项（考虑 reverse 倒序后的最顶部/最左侧项） */
	isVisualFirst : boolean
	/** 视觉末项（考虑 reverse 倒序后的最底部/最右侧项） */
	isVisualLast : boolean
}

/** 连接线计算状态 */
export type StepLineSegmentState = {
	/** 是否可见（首项前段、末项后段在横向透明占位、纵向隐藏） */
	visible : boolean
	/** 该段连线是否处于已到达/高亮着色态 */
	active : boolean
	/** 该段连线是否为虚线 */
	dashed : boolean
}

/** 前后两段连接线的综合计算结果 */
export type StepLinesState = {
	/** 前段线（横向为左侧半线；纵向通常不显示） */
	before : StepLineSegmentState
	/** 后段线（横向为右侧半线；纵向为向下延伸竖线） */
	after : StepLineSegmentState
}

/** 注册表中的步骤元信息 */
export type StepRegistryEntry = {
	uid : number
	status : StepStatus | ''
	disabled : boolean
	explicitIndex : number | null
}

/**
 * provide / inject 通道名
 * 使用字符串而非 Symbol：uni_modules 与宿主工程可能分别解析同一份 .ts，Symbol 身份不通用
 */
export const VAPOR_STEPS_KEY = 'vaporSteps'

/** vp-steps 向子级 vp-step 提供的上下文 */
export type StepsContext = {
	/** 分配唯一实例编号 */
	createUid() : number
	/** 登记步骤项 */
	register(uid : number, status : StepStatus | '', disabled : boolean, explicitIndex? : number | null) : void
	/** 更新步骤项显式状态或禁用态 */
	update(uid : number, status : StepStatus | '', disabled : boolean, explicitIndex? : number | null) : void
	/** 卸载时注销步骤项 */
	unregister(uid : number) : void
	/** 获取当前步骤在容器中的逻辑与视觉位置 */
	getPosition(uid : number) : StepPosition
	/** 获取指定逻辑索引步骤的生效状态 */
	getStatusAt(index : number) : StepStatus
	/** 获取容器当前 active 索引 */
	getActive() : number
	/** 获取排列方向 */
	getDirection() : StepDirection
	/** 是否为圆点模式 */
	isDot() : boolean
	/** 获取当前激活步状态 */
	getActiveStatus() : StepStatus
	/** 获取已完成步状态 */
	getFinishStatus() : StepStatus
	/** 获取连接线样式 */
	getLineStyle() : StepLineStyle
	/** 获取纵向时间位置 */
	getTimePosition() : StepTimePosition
	/** 获取左侧时间列宽度（已归一化带单位） */
	getTimeWidth() : string
	/** 是否倒序展示 */
	isReverse() : boolean
	/** 是否允许点击步骤 */
	isClickable() : boolean
	/** 获取自定义激活色 */
	getActiveColor() : string
	/** 获取自定义已完成色 */
	getFinishColor() : string
	/** 获取自定义未激活色 */
	getInactiveColor() : string
	/** 获取各状态默认图标名 */
	getDefaultIcons() : {
		active : string
		finish : string
		inactive : string
		error : string
		warning : string
	}
	/** 获取自定义步间间距/最小宽 */
	getSpace() : string
	/** 点击某步骤项时回传容器 */
	onStepClick(payload : StepClickEvent) : void
}

/** vp-steps 实例暴露方法 */
export type StepsInstance = {
	/** 前进一步（上限为步骤总数，进入全部完成态） */
	next : () => number
	/** 后退一步（下限为 0） */
	prev : () => number
	/** 跳转到指定步骤索引 */
	go : (index : number) => number
	/** 获取当前步骤总数 */
	getStepCount : () => number
}
