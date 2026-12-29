/**
 * vp-plate-keyboard 车牌号专用键盘类型定义
 */

/** 键盘当前分页：province（省份简称页）/ alnum（数字与字母页） */
export type PlateKeyboardTab = 'province' | 'alnum'

/** 车牌类型识别结果 */
export type PlateType = 'ordinary' | 'new-energy' | 'special' | 'invalid'

/** 键盘单个按键语义类型 */
export type PlateKeyKind = 'province' | 'digit' | 'letter' | 'special' | 'switch' | 'delete'

/** 键盘按键渲染项 */
export type PlateKeyItem = {
	/** 显示文案 */
	text : string
	/** 键值 */
	value : string
	/** 按键类型 */
	kind : PlateKeyKind
	/** 栅格占位权重（默认 1；功能键为 1.5 或 2） */
	span : number
	/** 当前光标位是否按防误触规则禁用 */
	disabled : boolean
}

/** 车牌校验结构化结果 */
export type PlateValidationResult = {
	/** 是否符合中国大陆机动车辆号牌规范 */
	valid : boolean
	/** 归一化后的车牌号（大写、去空格与中点） */
	value : string
	/** 格式化展示文案（如 粤B·D12345） */
	formatted : string
	/** 是否为 8 位新能源车牌 */
	isNewEnergy : boolean
	/** 识别出的车牌类别 */
	plateType : PlateType
}

/** confirm 事件附带的结构化详情 */
export type PlateConfirmDetail = PlateValidationResult

/** 组件 ref 暴露的实例方法 */
export type PlateKeyboardExpose = {
	/** 打开车牌键盘 */
	open : () => void
	/** 收起车牌键盘 */
	close : () => void
	/** 清空当前车牌并将光标复位到第 1 位省份 */
	clear : () => void
	/** 手动切换省份页 / 字母数字页 */
	switchTab : (tab : PlateKeyboardTab) => void
	/** 将光标定位到指定槽位（0 ~ 6 或 0 ~ 7）并按规则自动切页 */
	focusSlot : (index : number) => void
	/** 校验当前车牌并返回结构化结果 */
	validate : () => PlateValidationResult
}
