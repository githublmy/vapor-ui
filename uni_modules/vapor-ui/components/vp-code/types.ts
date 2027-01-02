/**
 * vp-code 短信验证码倒计时组件类型定义
 */

export type CodeStatus = 'idle' | 'loading' | 'counting' | 'reacquire'

export type CodeVariant = 'text' | 'plain' | 'soft' | 'solid'

export type CodeType = 'primary' | 'success' | 'warning' | 'danger' | 'info'

export type CodeSize = 'mini' | 'small' | 'medium' | 'large'

export type CodeBeforeSend = () => boolean | void | Promise<boolean | void>

export type CodeStorageAdapter = {
	get : (key : string) => any
	set : (key : string, value : number) => void
	remove : (key : string) => void
}

export type CodeSlotProps = {
	/** 当前状态：idle 待获取 / loading 发送中 / counting 倒计时中 / reacquire 可重新获取 */
	status : CodeStatus
	/** 当前剩余秒数（非倒计时态为 0） */
	seconds : number
	/** 当前展示文案 */
	text : string
	/** 当前是否允许发起获取验证码 */
	canGetCode : boolean
	/** 当前是否处于禁用态（含外部 disabled 与倒计时冷却） */
	disabled : boolean
	/** 当前是否处于异步发送中 */
	loading : boolean
}

export type CodeInstance = {
	/** 手动启动倒计时（可传入临时秒数覆盖 props.seconds）；已在倒计时中返回 false */
	start : (customSeconds? : number) => boolean
	/** 立即重置回初始态并清除本地持久化记录 */
	reset : () => void
	/** 暂停当前倒计时（保留剩余时长） */
	pause : () => void
	/** 恢复被暂停的倒计时 */
	resume : () => void
	/** 获取当前剩余秒数 */
	getRemain : () => number
	/** 当前是否允许获取验证码 */
	getCanGetCode : () => boolean
	/** 获取当前状态 */
	getStatus : () => CodeStatus
}
