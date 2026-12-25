/**
 * vp-modal 纯函数逻辑模块
 * 抽离参数归一化、确定按钮类型收敛、同步/异步 beforeClose 拦截调度与窗口高度计算，
 * 便于组件与命令式模块共享，同时支持 Node 端独立回归测试。
 */

import { VP_Z_INDEX } from '../../utils/style'
import type {
	ModalAction,
	ModalBeforeClose,
	ModalConfirmType,
	ModalOptions,
	ModalResult,
	ModalResultAction,
	NormalizedModalOptions
} from './types'

export const MODAL_CONFIRM_TYPES : readonly ModalConfirmType[] = [
	'primary',
	'danger',
	'warning',
	'success'
]

/** 将非法或空 confirmType 收敛为 primary */
export function resolveModalConfirmType(type : string | null | undefined) : ModalConfirmType {
	if (type == 'danger' || type == 'warning' || type == 'success' || type == 'primary') {
		return type
	}
	return 'primary'
}

/** 创建默认归一化配置 */
export function createDefaultModalOptions(showCancel : boolean = true) : NormalizedModalOptions {
	return {
		title: '',
		content: '',
		showCancel,
		cancelText: null,
		confirmText: null,
		confirmType: 'primary',
		maskClosable: false,
		zIndex: VP_Z_INDEX.modal,
		beforeClose: null
	}
}

/** 将字符串或配置对象归一化为完整弹窗配置 */
export function normalizeModalOptions(
	input : ModalOptions | string | null | undefined,
	defaults? : Partial<ModalOptions>
) : NormalizedModalOptions {
	const baseShowCancel = defaults != null && typeof defaults.showCancel == 'boolean'
		? defaults.showCancel
		: true
	const base = createDefaultModalOptions(baseShowCancel)

	const opts : ModalOptions = typeof input == 'string'
		? { content: input }
		: (input != null && typeof input == 'object' ? input : {})

	const mergedTitle = opts.title !== undefined ? opts.title : defaults?.title
	const mergedContent = opts.content !== undefined ? opts.content : defaults?.content
	const mergedShowCancel = opts.showCancel !== undefined ? opts.showCancel : defaults?.showCancel
	const mergedCancelText = opts.cancelText !== undefined ? opts.cancelText : defaults?.cancelText
	const mergedConfirmText = opts.confirmText !== undefined ? opts.confirmText : defaults?.confirmText
	const mergedConfirmType = opts.confirmType !== undefined ? opts.confirmType : defaults?.confirmType
	const mergedMaskClosable = opts.maskClosable !== undefined ? opts.maskClosable : defaults?.maskClosable
	const mergedZIndex = opts.zIndex !== undefined ? opts.zIndex : defaults?.zIndex
	const mergedBeforeClose = opts.beforeClose !== undefined ? opts.beforeClose : defaults?.beforeClose

	const rawZIndex = typeof mergedZIndex == 'number' && isFinite(mergedZIndex)
		? mergedZIndex
		: VP_Z_INDEX.modal

	return {
		title: mergedTitle != null ? String(mergedTitle) : base.title,
		content: mergedContent != null ? String(mergedContent) : base.content,
		showCancel: typeof mergedShowCancel == 'boolean' ? mergedShowCancel : base.showCancel,
		cancelText: mergedCancelText != null && String(mergedCancelText) != '' ? String(mergedCancelText) : null,
		confirmText: mergedConfirmText != null && String(mergedConfirmText) != '' ? String(mergedConfirmText) : null,
		confirmType: resolveModalConfirmType(mergedConfirmType),
		maskClosable: typeof mergedMaskClosable == 'boolean' ? mergedMaskClosable : base.maskClosable,
		zIndex: rawZIndex,
		beforeClose: typeof mergedBeforeClose == 'function' ? mergedBeforeClose : null
	}
}

/** 构造命令式调用结算对象 */
export function buildModalResult(action : ModalResultAction) : ModalResult {
	const confirmed = action == 'confirm'
	return {
		confirm: confirmed,
		cancel: !confirmed,
		action
	}
}

/** 判断返回值是否为 Promise / Thenable */
export function isPromiseLike(value : unknown) : value is PromiseLike<unknown> {
	if (value == null) {
		return false
	}
	const t = typeof value
	if (t != 'object' && t != 'function') {
		return false
	}
	return typeof (value as PromiseLike<unknown>).then == 'function'
}

export type BeforeCloseHooks = {
	onPendingStart? : () => void
	onPendingEnd? : () => void
	isStale? : () => boolean
}

export type BeforeCloseRunResult =
	| { pending : false; allowed : boolean }
	| { pending : true; promise : Promise<boolean> }

/**
 * 执行关闭前拦截钩子：
 * - 无钩子或同步返回时立即返回 { pending: false, allowed }，避免异步微任务造成按钮一帧加载闪烁；
 * - 返回 Promise 时同步触发 onPendingStart，待结束且未过期时触发 onPendingEnd 并返回是否允许关闭；
 * - 同步抛出异常或 Promise reject 时均视为阻止关闭（allowed: false），防止未捕获异常或加载态死锁。
 */
export function runModalBeforeClose(
	beforeClose : ModalBeforeClose | null | undefined,
	action : ModalAction,
	hooks? : BeforeCloseHooks
) : BeforeCloseRunResult {
	if (typeof beforeClose != 'function') {
		return { pending: false, allowed: true }
	}
	let ret : boolean | void | Promise<boolean | void>
	try {
		ret = beforeClose(action)
	} catch {
		return { pending: false, allowed: false }
	}
	if (!isPromiseLike(ret)) {
		return { pending: false, allowed: ret !== false }
	}
	if (hooks != null && typeof hooks.onPendingStart == 'function') {
		hooks.onPendingStart()
	}
	const promise = Promise.resolve(ret).then(
		(res) => {
			if (hooks != null && typeof hooks.isStale == 'function' && hooks.isStale()) {
				return false
			}
			return res !== false
		},
		() => {
			return false
		}
	).finally(() => {
		const stale = hooks != null && typeof hooks.isStale == 'function' && hooks.isStale()
		if (!stale && hooks != null && typeof hooks.onPendingEnd == 'function') {
			hooks.onPendingEnd()
		}
	})
	return { pending: true, promise }
}

/** 窗口最大面板高度（px）：App 端 max-height 不支持百分比，按视口高度 82% 计算 */
export function resolveModalMaxHeight(windowHeight : number | null | undefined) : number {
	if (typeof windowHeight == 'number' && isFinite(windowHeight) && windowHeight > 0) {
		return Math.max(200, Math.round(windowHeight * 0.82))
	}
	return 560
}
