/**
 * vp-modal 模态框类型定义
 */

/** 触发关闭的交互动作来源 */
export type ModalAction = 'confirm' | 'cancel' | 'mask'

/** 命令式调用最终结算的动作来源（含程序调用 modal.close 或页面卸载导致的被动关闭） */
export type ModalResultAction = ModalAction | 'close'

/** 确定按钮语义配色类型 */
export type ModalConfirmType = 'primary' | 'danger' | 'warning' | 'success'

/**
 * 关闭前拦截钩子
 * 返回 false 或 Promise<false>（或抛出异常/reject）时阻止关闭并保持弹窗打开；
 * 返回 true / undefined（或 resolve 非 false）时允许关闭。
 */
export type ModalBeforeClose = (
	action : ModalAction
) => boolean | void | Promise<boolean | void>

/** 命令式模态框 Promise 结算结果 */
export type ModalResult = {
	/** 用户是否点击了确定并通过关闭拦截 */
	confirm : boolean
	/** 是否以取消、点击遮罩或程序关闭的方式结束 */
	cancel : boolean
	/** 具体结束动作来源 */
	action : ModalResultAction
}

/** 命令式调用配置项 */
export type ModalOptions = {
	/** 标题，默认 "" */
	title? : string
	/** 内容文字，默认 "" */
	content? : string
	/** 是否显示取消按钮，confirm/show 默认 true，alert 默认 false */
	showCancel? : boolean
	/** 取消按钮文字，未传时跟随语言包默认文案 */
	cancelText? : string | null
	/** 确定按钮文字，未传时跟随语言包默认文案 */
	confirmText? : string | null
	/** 确定按钮语义配色，默认 "primary" */
	confirmType? : ModalConfirmType
	/** 点击遮罩是否关闭（按取消处理），默认 false */
	maskClosable? : boolean
	/** 弹窗层级，默认 9300 */
	zIndex? : number
	/** 关闭前拦截钩子（支持同步与异步 Promise，异步等待期间按钮自动展示加载态） */
	beforeClose? : ModalBeforeClose | null
}

/** 归一化后的命令式弹窗配置 */
export type NormalizedModalOptions = {
	title : string
	content : string
	showCancel : boolean
	cancelText : string | null
	confirmText : string | null
	confirmType : ModalConfirmType
	maskClosable : boolean
	zIndex : number
	beforeClose : ModalBeforeClose | null
}

/** vp-modal 组件 ref 实例暴露方法 */
export type ModalInstance = {
	/** 触发关闭（等同点击取消/程序关闭；不经过 beforeClose，直接回写关闭态） */
	close : () => void
}
