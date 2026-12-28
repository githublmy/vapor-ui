/**
 * vp-image-preview 图片加载状态管理、失败重试与跨端下载保存模块
 */

import { ref } from 'vue'
import type { ImagePreviewActionPayload, NormalizedImagePreviewItem } from '../../utils/image-preview'

export type UseImagePreviewLoaderOptions = {
	onBeforeRetry : () => void
	onDownloadSuccess : (payload : ImagePreviewActionPayload) => void
	onDownloadError : (payload : { index : number; item : NormalizedImagePreviewItem; error : any }) => void
}

export function useImagePreviewLoader(options : UseImagePreviewLoaderOptions) {
	// 状态按 key::url 隔离，自然尺寸按 url 缓存，避免复用 key 污染
	const imgStatusMap = ref<Record<string, 'loading' | 'loaded' | 'error'>>({})
	const imgRetrySeqMap = ref<Record<string, number>>({})
	const imgBlankMap = ref<Record<string, boolean>>({})
	const imgNaturalSizeMap : Record<string, { width : number; height : number }> = {}
	const retryTimers : Record<string, number> = {}

	function getItemToken(item : NormalizedImagePreviewItem) : string {
		return `${item.key}::${item.url}`
	}

	function clearRetryTimers() : void {
		const keys = Object.keys(retryTimers)
		for (let i = 0; i < keys.length; i++) {
			const k = keys[i]
			clearTimeout(retryTimers[k])
			delete retryTimers[k]
		}
	}

	function resetImageLoadStates() : void {
		clearRetryTimers()
		const prev = imgStatusMap.value
		const kept : Record<string, 'loading' | 'loaded' | 'error'> = {}
		const keys = Object.keys(prev)
		for (let i = 0; i < keys.length; i++) {
			const k = keys[i]
			if (prev[k] == 'loaded') {
				kept[k] = 'loaded'
			}
		}
		imgStatusMap.value = kept
		imgBlankMap.value = {}
		imgRetrySeqMap.value = {}
	}

	function getImageStatus(item : NormalizedImagePreviewItem) : 'loading' | 'loaded' | 'error' {
		return imgStatusMap.value[getItemToken(item)] || 'loading'
	}

	function getImageRenderKey(item : NormalizedImagePreviewItem) : string {
		const token = getItemToken(item)
		const seq = imgRetrySeqMap.value[token] || 0
		return `${token}-${seq}`
	}

	function getImageSrc(item : NormalizedImagePreviewItem) : string {
		if (imgBlankMap.value[getItemToken(item)]) {
			return ''
		}
		return item.url
	}

	function getNaturalSize(url : string) : { width : number; height : number } | null {
		return imgNaturalSizeMap[url] != null ? imgNaturalSizeMap[url] : null
	}

	function onImageLoad(item : NormalizedImagePreviewItem, e : any) : void {
		const token = getItemToken(item)
		if (imgBlankMap.value[token]) return
		imgStatusMap.value = { ...imgStatusMap.value, [token]: 'loaded' }
		const detail = e != null ? e.detail : null
		if (detail != null && typeof detail.width == 'number' && typeof detail.height == 'number') {
			if (detail.width > 0 && detail.height > 0) {
				imgNaturalSizeMap[item.url] = { width: detail.width, height: detail.height }
			}
		}
	}

	function onImageError(item : NormalizedImagePreviewItem) : void {
		const token = getItemToken(item)
		if (imgBlankMap.value[token]) return
		imgStatusMap.value = { ...imgStatusMap.value, [token]: 'error' }
	}

	function retryImage(item : NormalizedImagePreviewItem) : void {
		options.onBeforeRetry()
		const token = getItemToken(item)
		if (retryTimers[token] != null) {
			clearTimeout(retryTimers[token])
			delete retryTimers[token]
		}
		imgStatusMap.value = { ...imgStatusMap.value, [token]: 'loading' }
		imgBlankMap.value = { ...imgBlankMap.value, [token]: true }
		imgRetrySeqMap.value = { ...imgRetrySeqMap.value, [token]: (imgRetrySeqMap.value[token] || 0) + 1 }
		retryTimers[token] = setTimeout(() => {
			delete retryTimers[token]
			const nextBlank = { ...imgBlankMap.value }
			delete nextBlank[token]
			imgBlankMap.value = nextBlank
		}, 32)
	}

	function performDownload(item : NormalizedImagePreviewItem, index : number) : void {
		const payload : ImagePreviewActionPayload = { index, item }
		// #ifdef WEB
		try {
			if (typeof document != 'undefined') {
				const a = document.createElement('a')
				a.href = item.url
				a.target = '_blank'
				a.rel = 'noopener'
				a.download = item.title != '' ? item.title : `image-${index + 1}`
				document.body.appendChild(a)
				a.click()
				document.body.removeChild(a)
				options.onDownloadSuccess(payload)
			}
		} catch (error) {
			options.onDownloadError({ index, item, error })
		}
		// #endif
		// #ifndef WEB
		const saveLocal = (filePath : string) : void => {
			if (typeof uni == 'undefined' || typeof uni.saveImageToPhotosAlbum != 'function') {
				options.onDownloadError({ index, item, error: new Error('saveImageToPhotosAlbum unavailable') })
				return
			}
			uni.saveImageToPhotosAlbum({
				filePath,
				success: () => {
					options.onDownloadSuccess(payload)
				},
				fail: (error : any) => {
					options.onDownloadError({ index, item, error })
				}
			})
		}
		if (/^https?:\/\//i.test(item.url) && typeof uni != 'undefined' && typeof uni.downloadFile == 'function') {
			uni.downloadFile({
				url: item.url,
				success: (res : any) => {
					if (res != null && res.statusCode == 200 && res.tempFilePath) {
						saveLocal(res.tempFilePath)
					} else {
						options.onDownloadError({ index, item, error: res })
					}
				},
				fail: (error : any) => {
					options.onDownloadError({ index, item, error })
				}
			})
		} else {
			saveLocal(item.url)
		}
		// #endif
	}

	return {
		clearRetryTimers,
		resetImageLoadStates,
		getImageStatus,
		getImageRenderKey,
		getImageSrc,
		getNaturalSize,
		onImageLoad,
		onImageError,
		retryImage,
		performDownload
	}
}
