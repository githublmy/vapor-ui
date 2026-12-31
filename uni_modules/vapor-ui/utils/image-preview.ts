/**
 * vapor-ui 命令式图片预览
 *
 * 用法：
 *   // 1. 在页面根节点末尾放置一次 <vp-image-preview /> 作为渲染宿主（不绑定 v-model）
 *   // 2. 在任意脚本中按需导入调用：
 *   import { imagePreview, showImagePreview, closeImagePreview } from '@/uni_modules/vapor-ui/utils'
 *
 *   imagePreview.show(['https://.../1.jpg', 'https://.../2.jpg'])
 *   showImagePreview({
 *     images: ['https://.../1.jpg', 'https://.../2.jpg'],
 *     startPosition: 1,
 *     showToolbar: true
 *   })
 *
 * 说明：
 *   - 与声明式 <vp-image-preview v-model="visible" :images="images" /> 完全隔离，
 *     同一页面可同时使用两种模式互不干扰；
 *   - 若页面未放置 <vp-image-preview /> 宿主，等待短窗口后将打印提示并自动降级调用 uni.previewImage。
 */

import { ref } from 'vue'
import {
	createDefaultImagePreviewOptions,
	normalizeImagePreviewOptions,
	normalizePreviewImages
} from '../components/vp-image-preview/image-preview-logic'
import type {
	ImagePreviewActionPayload,
	ImagePreviewChangePayload,
	ImagePreviewClosePayload,
	ImagePreviewController,
	ImagePreviewItemInput,
	ImagePreviewItemRecord,
	ImagePreviewOptions,
	ImagePreviewRotatePayload,
	ImagePreviewScalePayload,
	NormalizedImagePreviewItem,
	NormalizedImagePreviewOptions
} from '../components/vp-image-preview/types'

export type {
	ImagePreviewActionPayload,
	ImagePreviewChangePayload,
	ImagePreviewClosePayload,
	ImagePreviewController,
	ImagePreviewItemInput,
	ImagePreviewItemRecord,
	ImagePreviewOptions,
	ImagePreviewRotatePayload,
	ImagePreviewScalePayload,
	NormalizedImagePreviewItem
}

/** 无活跃宿主时等待同页 <vp-image-preview /> 子组件挂载认领的窗口时长（ms） */
export const IMAGE_PREVIEW_HOST_CLAIM_DELAY = 160

/** 以下状态由宿主模式 <vp-image-preview /> 消费，业务侧请通过 imagePreview API 操作 */
export const imagePreviewVisible = /*#__PURE__*/ ref<boolean>(false)
export const imagePreviewSessionId = /*#__PURE__*/ ref<number>(0)
export const imagePreviewState = /*#__PURE__*/ ref<NormalizedImagePreviewOptions>(/*#__PURE__*/ createDefaultImagePreviewOptions())
/** 当前活跃（可见）页面的宿主编号 */
export const activeImagePreviewHostId = /*#__PURE__*/ ref<number>(0)
/** 当前命令式预览归属宿主编号（0 表示尚未认领） */
export const imagePreviewOwnerHostId = /*#__PURE__*/ ref<number>(0)

let nextHostId = 1
const registeredHostIds = /*#__PURE__*/ new Set<number>()
const activeHostStack : number[] = []
let orphanFallbackTimer : ReturnType<typeof setTimeout> | null = null

function clearOrphanTimer() : void {
	if (orphanFallbackTimer != null) {
		clearTimeout(orphanFallbackTimer)
		orphanFallbackTimer = null
	}
}

/** 注册并激活一个页面级 <vp-image-preview /> 宿主，返回唯一 id */
export function registerImagePreviewHost() : number {
	const id = nextHostId++
	registeredHostIds.add(id)
	activateImagePreviewHost(id)
	return id
}

/** 页面可见时将该页宿主置顶为当前活跃宿主 */
export function activateImagePreviewHost(id : number) : void {
	if (!registeredHostIds.has(id)) {
		registeredHostIds.add(id)
	}
	const index = activeHostStack.indexOf(id)
	if (index >= 0) {
		activeHostStack.splice(index, 1)
	}
	activeHostStack.push(id)
	activeImagePreviewHostId.value = id
	if (imagePreviewVisible.value && imagePreviewOwnerHostId.value == 0) {
		clearOrphanTimer()
		imagePreviewOwnerHostId.value = id
	}
}

/** 页面隐藏时停用宿主（仅失活不销毁，切后台或返回时仍可恢复） */
export function deactivateImagePreviewHost(id : number) : void {
	const index = activeHostStack.indexOf(id)
	if (index >= 0) {
		activeHostStack.splice(index, 1)
	}
	activeImagePreviewHostId.value =
		activeHostStack.length > 0 ? activeHostStack[activeHostStack.length - 1] : 0
}

/** 页面卸载时注销宿主；若当前预览归属该页则立即关闭 */
export function unregisterImagePreviewHost(id : number) : void {
	registeredHostIds.delete(id)
	deactivateImagePreviewHost(id)
	if (imagePreviewOwnerHostId.value == id) {
		closeImagePreview()
	}
}

/** 宿主组件关闭预览时调用，同步清理命令式状态 */
export function settleImperativeImagePreview(sessionId : number) : void {
	if (sessionId != imagePreviewSessionId.value) {
		return
	}
	clearOrphanTimer()
	imagePreviewVisible.value = false
	imagePreviewOwnerHostId.value = 0
}

/** 未挂载 <vp-image-preview /> 宿主时的兜底：告警并降级至 uni.previewImage */
function fallbackWhenNoHost(sessionId : number, opts : NormalizedImagePreviewOptions) : void {
	if (
		sessionId != imagePreviewSessionId.value ||
		!imagePreviewVisible.value ||
		imagePreviewOwnerHostId.value != 0
	) {
		return
	}
	imagePreviewVisible.value = false
	imagePreviewOwnerHostId.value = 0

	if (typeof console != 'undefined' && typeof console.warn == 'function') {
		console.warn(
			'[vapor-ui] 未检测到活跃的 <vp-image-preview /> 渲染宿主，请在当前页面根节点末尾放置 <vp-image-preview />，本次将降级调用 uni.previewImage。'
		)
	}

	const normalized = normalizePreviewImages(opts.images)
	if (normalized.length == 0) {
		return
	}
	const urls = normalized.map((item) => item.url)
	const hasUniPreview =
		typeof uni != 'undefined' && uni != null && typeof uni.previewImage == 'function'
	if (!hasUniPreview) {
		return
	}
	uni.previewImage({
		urls,
		current: opts.startPosition,
		loop: opts.loop
	})
}

/** 打开命令式全屏图片预览（支持直接传图片数组或配置对象） */
export function showImagePreview(
	options : ImagePreviewOptions | ImagePreviewItemInput[]
) : ImagePreviewController {
	clearOrphanTimer()
	const normalized = normalizeImagePreviewOptions(options)
	const validItems = normalizePreviewImages(normalized.images)
	if (validItems.length == 0) {
		return { close: () => {} }
	}

	const nextSession = imagePreviewSessionId.value + 1
	imagePreviewSessionId.value = nextSession
	imagePreviewState.value = normalized
	imagePreviewOwnerHostId.value = activeImagePreviewHostId.value
	imagePreviewVisible.value = true

	if (imagePreviewOwnerHostId.value == 0) {
		orphanFallbackTimer = setTimeout(() => {
			orphanFallbackTimer = null
			fallbackWhenNoHost(nextSession, normalized)
		}, IMAGE_PREVIEW_HOST_CLAIM_DELAY)
	}

	return {
		close: () => {
			if (imagePreviewSessionId.value == nextSession) {
				closeImagePreview()
			}
		}
	}
}

/** 关闭当前命令式图片预览 */
export function closeImagePreview() : void {
	clearOrphanTimer()
	imagePreviewVisible.value = false
	imagePreviewOwnerHostId.value = 0
	imagePreviewSessionId.value = imagePreviewSessionId.value + 1
}

/** 命令式图片预览 API：show / close */
export const imagePreview = {
	show: showImagePreview,
	close: closeImagePreview
}
