/**
 * vp-collapse / vp-collapse-item 公共类型与跨组件通信常量
 */

/** 面板唯一标识（严格区分数字 0 与字符串 '0'） */
export type CollapseName = string | number

/** v-model 绑定值：普通多开为数组，手风琴模式为单值（全收起为空串 ''） */
export type CollapseModelValue = CollapseName | CollapseName[] | null

/** 外观变体：default 通栏连续 / inset 内嵌圆角组 / card 独立分块卡片 */
export type CollapseVariant = 'default' | 'inset' | 'card'

/** 折叠箭头所在位置 */
export type CollapseArrowPosition = 'right' | 'left'

/** 展开 / 收起前拦截钩子入参 */
export type CollapseTogglePayload = {
	/** 触发切换的面板标识 */
	name : CollapseName
	/** 即将切换到的目标展开状态 */
	expanded : boolean
	/** 切换前当前已展开的面板标识列表 */
	currentNames : CollapseName[]
}

/** 展开 / 收起前拦截钩子：返回 false 或 rejected Promise 时取消本次切换 */
export type CollapseBeforeToggle = (payload : CollapseTogglePayload) => boolean | Promise<boolean>

/** 单项切换完成事件载荷（vp-collapse 派发的 item-toggle 事件） */
export type CollapseItemToggleEvent = {
	/** 发生变化的面板标识 */
	name : CollapseName
	/** 变化后的展开状态 */
	expanded : boolean
	/** 变化后当前所有已展开的面板标识列表 */
	activeNames : CollapseName[]
}

/** 面板头部点击事件载荷（vp-collapse-item 派发的 click 事件） */
export type CollapseItemClickEvent = {
	/** 面板标识 */
	name : CollapseName
	/** 点击时的当前展开状态 */
	expanded : boolean
	/** 当前项是否禁用 */
	disabled : boolean
	/** 当前项是否只读 */
	readonly : boolean
}

/** toggleAll 方法参数 */
export type CollapseToggleAllOptions = boolean | {
	/** 目标状态：true 全展开，false 全收起；省略时按当前状态自动反选 */
	expanded? : boolean
	/** 是否跳过禁用项（保持禁用项原有展开状态），默认 true */
	skipDisabled? : boolean
}

/** 登记在容器中的面板项元信息 */
export type CollapseItemEntry = {
	/** 组件实例自增编号，用于稳定追踪增删与重排 */
	uid : number
	/** 已解析后的最终面板标识 */
	name : CollapseName
	/** 当前项自身是否禁用 */
	disabled : boolean
}

/** 面板项在容器中的位置信息 */
export type CollapseItemPosition = {
	/** 当前项在登记表中的序号（从 0 开始） */
	index : number
	/** 登记表总项数 */
	total : number
	/** 是否为第一项 */
	isFirst : boolean
	/** 是否为最后一项 */
	isLast : boolean
}

/**
 * provide / inject 通道名
 * 使用字符串而非 Symbol：uni_modules 与宿主工程可能分别解析同一份 .ts，Symbol 身份不通用
 */
export const VAPOR_COLLAPSE_KEY = 'vaporCollapse'

/** vp-collapse 向子级 vp-collapse-item 提供的上下文 */
export type CollapseContext = {
	/** 分配唯一实例编号 */
	createUid() : number
	/** 登记面板项 */
	register(uid : number, explicitName : CollapseName | null, disabled : boolean) : void
	/** 更新面板项的显式 name 或禁用态 */
	update(uid : number, explicitName : CollapseName | null, disabled : boolean) : void
	/** 卸载时注销面板项 */
	unregister(uid : number) : void
	/** 获取已解析的面板标识（未显式传 name 时自动分配稳定序号） */
	resolveName(uid : number) : CollapseName
	/** 获取当前项在组内的顺序位置（首项/末项，用于分隔线与卡片间距） */
	getPosition(uid : number) : CollapseItemPosition
	/** 判断指定面板当前是否展开 */
	isExpanded(name : CollapseName) : boolean
	/** 容器是否整体禁用 */
	isDisabled() : boolean
	/** 容器级边框开关 */
	hasBorder() : boolean
	/** 容器级外观变体 */
	getVariant() : CollapseVariant
	/** 容器级箭头位置 */
	getArrowPosition() : CollapseArrowPosition
	/** 容器级是否展示箭头 */
	getShowArrow() : boolean
	/** 容器级是否开启过渡动效 */
	isAnimated() : boolean
	/** 容器级是否懒渲染 */
	isLazyRender() : boolean
	/** 容器级收起后是否销毁内容 */
	isDestroyOnClose() : boolean
	/** 请求切换指定面板展开态（自动执行手风琴互斥与 beforeToggle 拦截） */
	toggleItem(name : CollapseName, forceExpanded? : boolean | null) : Promise<boolean>
}

/** vp-collapse 实例暴露方法 */
export type CollapseInstance = {
	/** 全部展开 / 全部收起 / 自动反选 */
	toggleAll : (options? : CollapseToggleAllOptions) => void
	/** 展开指定面板 */
	open : (name : CollapseName) => Promise<boolean>
	/** 收起指定面板 */
	close : (name : CollapseName) => Promise<boolean>
	/** 切换指定面板 */
	toggle : (name : CollapseName, expanded? : boolean) => Promise<boolean>
	/** 获取当前全部已展开的面板标识数组 */
	getActiveNames : () => CollapseName[]
}

/** vp-collapse-item 实例暴露方法 */
export type CollapseItemInstance = {
	/** 展开、收起或切换当前面板 */
	toggle : (expanded? : boolean) => Promise<boolean>
}
