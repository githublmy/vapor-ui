/**
 * vp-image-cropper 三端高清 Canvas 导出引擎（Web 离屏 DOM / 小程序 OffscreenCanvas / App 隐藏 canvas）
 *
 * 统一负责：绘制路径归一化、各端回退链、错误码语义、隐藏导出画布实例内复用与重试。
 * 与组件视图解耦，通过 getter 回调读取源图地址、实例与卸载状态。
 */

import { ref } from 'vue'
import { createId } from '../../utils/id'
import { roundPx } from '../../utils/style'
import { afterNextTick } from '../../utils/rect'
import {
	exportCanvasToDataURL,
	isValidImageDataUrl,
	readCanvasDpr,
	writeDataUrlToTempFile
} from '../../utils/canvas-export'
import { renderCroppedImageToCanvas } from './cropper-logic'
import type { CropperDrawPlan } from './types'

// 隐藏导出画布上下文创建失败时的重试间隔（毫秒）
const EXPORT_CANVAS_RETRY_DELAYS : number[] = [40, 80, 160, 320]
// 绘制后留给原生 CanvasView 提交绘制缓冲的窗口时长（毫秒）
const EXPORT_NATIVE_FLUSH_DELAY = 56
// 隐藏画布首次挂载或导出尺寸变化后，等待原生 CanvasView 完成重布局的时长（毫秒）
const EXPORT_CANVAS_RESIZE_SETTLE_DELAY = 80
// 导出阶段离屏/隐藏画布加载源图的最大超时保护（毫秒），防止异常路径既不 onload 也不 onerror 导致锁死
const EXPORT_IMAGE_LOAD_TIMEOUT = 15000

const REMOTE_HTTP_URL_RE = /^(https?:)?\/\//i

function cleanupTempFile(filePath : string) : void {
	if (typeof filePath != 'string' || filePath == '') return
	try {
		if (typeof uni != 'undefined' && typeof uni.getFileSystemManager == 'function') {
			const fsm : any = uni.getFileSystemManager()
			if (fsm != null && typeof fsm.unlink == 'function') {
				fsm.unlink({ filePath, fail: () => {} })
			}
		}
	} catch {}
}

type ResolvedNativeDrawable = {
	path : string
	cleanupPath : string
}

export type UseCropperExportOptions = {
	getSourceUrl : () => string
	getDisplayUrl : () => string
	getInstanceProxy : () => any
	isUnmounted : () => boolean
}

export function useCropperExport(options : UseCropperExportOptions) {
	// 非 Web 端隐藏导出 Canvas：实例内固定 id 常驻复用（首次导出挂载，组件卸载回收）
	const exportCanvasId = createId('vp-crop-exp-')
	const exportCanvasMounted = ref<boolean>(false)
	const exportCanvasStyle = ref<string>('')
	let exportCtxObj : any = null
	let exportCtxPromise : Promise<any> | null = null

	/** 供非 Web 端将远程图或 Base64 预处理为原生 Canvas.createImage 稳定可读的路径 */
	function resolveNativeDrawablePath(src : string) : Promise<ResolvedNativeDrawable> {
		const raw = typeof src == 'string' ? src.trim() : ''
		if (raw == '') return Promise.resolve({ path: '', cleanupPath: '' })
		if (/^data:image\//i.test(raw)) {
			// #ifdef APP
			return writeDataUrlToTempFile(raw, 'vp_crop_src', raw.includes('jpeg') ? 'jpg' : 'png')
				.then((filePath) => ({ path: filePath, cleanupPath: filePath }))
				.catch(() => ({ path: raw, cleanupPath: '' }))
			// #endif
			// #ifndef APP
			return Promise.resolve({ path: raw, cleanupPath: '' })
			// #endif
		}
		// #ifdef MP
		// 小程序包内静态资源（/static/...）与本地临时路径（wxfile://、http(s)://tmp/）直接供 createImage 使用；
		// 避免对包内路径调用 uni.getImageInfo 后丢失前导斜杠导致 OffscreenCanvas.createImage 报错
		if (
			raw.startsWith('/') ||
			/^wxfile:\/\//i.test(raw) ||
			/^https?:\/\/tmp\//i.test(raw) ||
			/^file:\/\//i.test(raw)
		) {
			return Promise.resolve({ path: raw, cleanupPath: '' })
		}
		// #endif
		// 仅远程网络图片或 App 端需要借由 uni.getImageInfo 转为本地缓存路径
		if (typeof uni != 'undefined' && typeof uni.getImageInfo == 'function') {
			return new Promise<ResolvedNativeDrawable>((resolve) => {
				uni.getImageInfo({
					src: raw,
					success: (res : any) => {
						const p = res != null && typeof res.path == 'string' ? res.path.trim() : ''
						if (p != '') {
							// 兜底：若原路径以 / 开头且返回相对包路径（无协议无前导 /），补齐前导 /
							if (raw.startsWith('/') && !p.startsWith('/') && !/^[a-z][a-z0-9+.-]*:/i.test(p)) {
								resolve({ path: '/' + p, cleanupPath: '' })
							} else {
								resolve({ path: p, cleanupPath: '' })
							}
						} else {
							resolve({ path: raw, cleanupPath: '' })
						}
					},
					fail: () => resolve({ path: raw, cleanupPath: '' })
				})
			})
		}
		return Promise.resolve({ path: raw, cleanupPath: '' })
	}

	/** Web 端离屏 DOM Canvas 高清裁剪导出 */
	function exportWebCrop(plan : CropperDrawPlan) : Promise<string> {
		// #ifdef WEB
		return new Promise<string>((resolve, reject) => {
			if (typeof document == 'undefined') {
				reject({ code: 'CANVAS_UNAVAILABLE', message: 'Document is unavailable' })
				return
			}
			const primaryUrl = options.getDisplayUrl()
			const fallbackUrl = primaryUrl != options.getSourceUrl() ? options.getSourceUrl() : ''
			let settled = false
			let loadTimer : any = 0
			const clearLoadTimer = () : void => {
				if (loadTimer != 0) {
					clearTimeout(loadTimer)
					loadTimer = 0
				}
			}
			const finishResolve = (url : string) : void => {
				if (settled) return
				settled = true
				clearLoadTimer()
				resolve(url)
			}
			const finishReject = (err : any) : void => {
				if (settled) return
				settled = true
				clearLoadTimer()
				reject(err)
			}

			const loadAndDraw = (targetUrl : string, useCors : boolean, allowFallback : boolean) : void => {
				if (settled) return
				clearLoadTimer()
				const img = new Image()
				if (useCors && REMOTE_HTTP_URL_RE.test(targetUrl)) {
					img.crossOrigin = 'anonymous'
				}
				loadTimer = setTimeout(() => {
					loadTimer = 0
					img.onload = null
					img.onerror = null
					finishReject({ code: 'IMAGE_LOAD_FAILED', message: 'Image load timeout during export: ' + options.getSourceUrl() })
				}, EXPORT_IMAGE_LOAD_TIMEOUT)
				img.onload = () => {
					if (settled) return
					clearLoadTimer()
					try {
						const canvas = document.createElement('canvas')
						canvas.width = plan.outW
						canvas.height = plan.outH
						const ctx = canvas.getContext('2d')
						if (ctx == null) {
							finishReject({ code: 'CANVAS_UNAVAILABLE', message: 'Web 2D context is unavailable' })
							return
						}
						renderCroppedImageToCanvas(ctx, img, plan)
						const dataUrl = canvas.toDataURL(plan.mime, plan.quality)
						if (isValidImageDataUrl(dataUrl)) {
							finishResolve(dataUrl)
						} else {
							finishReject({ code: 'EXPORT_FAILED', message: 'Canvas toDataURL returned empty payload' })
						}
					} catch (err : any) {
						const msg = err != null && err.message ? String(err.message) : 'Canvas export failed'
						if (/tainted|security|cross-origin/i.test(msg)) {
							finishReject({ code: 'CORS_TAINTED', message: 'Cross-origin image cannot be exported without CORS headers' })
						} else {
							finishReject({ code: 'EXPORT_FAILED', message: msg })
						}
					}
				}
				img.onerror = () => {
					if (settled) return
					clearLoadTimer()
					if (useCors && REMOTE_HTTP_URL_RE.test(targetUrl)) {
						loadAndDraw(targetUrl, false, allowFallback)
						return
					}
					if (allowFallback && fallbackUrl != '') {
						loadAndDraw(fallbackUrl, true, false)
						return
					}
					finishReject({ code: 'IMAGE_LOAD_FAILED', message: 'Failed to load image for export: ' + options.getSourceUrl() })
				}
				img.src = targetUrl
			}

			loadAndDraw(primaryUrl, true, true)
		})
		// #endif
		// #ifndef WEB
		return Promise.reject({ code: 'CANVAS_UNAVAILABLE', message: 'Not web runtime' })
		// #endif
	}

	/** 微信小程序优先离屏 OffscreenCanvas 导出 */
	function exportMpOffscreenCrop(plan : CropperDrawPlan) : Promise<string> {
		// #ifdef MP
		const createOffscreen =
			typeof wx != 'undefined' && typeof (wx as any).createOffscreenCanvas == 'function'
				? (wx as any).createOffscreenCanvas
				: (typeof uni != 'undefined' && typeof (uni as any).createOffscreenCanvas == 'function'
					? (uni as any).createOffscreenCanvas
					: null)
		if (createOffscreen == null) {
			return exportViaHiddenCanvas(plan)
		}

		return resolveNativeDrawablePath(options.getSourceUrl()).then((resolved) => {
			const drawablePath = resolved.path
			let extraCleanupPath = ''
			const cleanupAll = () : void => {
				cleanupTempFile(resolved.cleanupPath)
				if (extraCleanupPath != '') {
					cleanupTempFile(extraCleanupPath)
					extraCleanupPath = ''
				}
			}

			return new Promise<string>((resolve, reject) => {
				let offscreen : any = null
				let ctx : any = null
				try {
					offscreen = createOffscreen({ type: '2d', width: plan.outW, height: plan.outH })
					ctx = offscreen != null ? offscreen.getContext('2d') : null
				} catch {
					cleanupAll()
					exportViaHiddenCanvas(plan).then(resolve).catch(reject)
					return
				}
				if (offscreen == null || ctx == null || typeof offscreen.createImage != 'function') {
					cleanupAll()
					exportViaHiddenCanvas(plan).then(resolve).catch(reject)
					return
				}

				let settled = false
				let loadTimer : any = 0
				const clearLoadTimer = () : void => {
					if (loadTimer != 0) {
						clearTimeout(loadTimer)
						loadTimer = 0
					}
				}
				const finishResolve = (url : string) : void => {
					if (settled) return
					settled = true
					clearLoadTimer()
					cleanupAll()
					resolve(url)
				}
				const finishReject = (err : any) : void => {
					if (settled) return
					settled = true
					clearLoadTimer()
					cleanupAll()
					reject(err)
				}
				const fallbackHidden = () : void => {
					if (settled) return
					settled = true
					clearLoadTimer()
					cleanupAll()
					exportViaHiddenCanvas(plan).then(resolve).catch(reject)
				}

				const drawWithPath = (targetPath : string, allowFallback : boolean) : void => {
					if (settled) return
					clearLoadTimer()
					try {
						const img = offscreen.createImage()
						loadTimer = setTimeout(() => {
							loadTimer = 0
							finishReject({ code: 'IMAGE_LOAD_FAILED', message: 'Offscreen canvas image load timeout: ' + targetPath })
						}, EXPORT_IMAGE_LOAD_TIMEOUT)
						img.onload = () => {
							if (settled) return
							clearLoadTimer()
							try {
								renderCroppedImageToCanvas(ctx, img, plan)
								const url = typeof offscreen.toDataURL == 'function'
									? offscreen.toDataURL(plan.mime, plan.quality)
									: ''
								if (isValidImageDataUrl(url)) {
									finishResolve(url)
								} else {
									fallbackHidden()
								}
							} catch (e : any) {
								finishReject({ code: 'EXPORT_FAILED', message: e != null && e.message ? String(e.message) : 'Offscreen draw failed' })
							}
						}
						img.onerror = () => {
							if (settled) return
							clearLoadTimer()
							if (allowFallback && /^data:image\//i.test(targetPath)) {
								writeDataUrlToTempFile(targetPath, 'vp_crop_src', targetPath.includes('jpeg') ? 'jpg' : 'png')
									.then((filePath) => {
										extraCleanupPath = filePath
										drawWithPath(filePath, false)
									})
									.catch(() => finishReject({ code: 'IMAGE_LOAD_FAILED', message: 'Failed to load image in offscreen canvas' }))
								return
							}
							if (allowFallback && options.getSourceUrl() != '' && targetPath != options.getSourceUrl()) {
								drawWithPath(options.getSourceUrl(), false)
								return
							}
							finishReject({ code: 'IMAGE_LOAD_FAILED', message: 'Failed to load image in offscreen canvas: ' + targetPath })
						}
						img.src = targetPath
					} catch (e : any) {
						finishReject({ code: 'EXPORT_FAILED', message: e != null && e.message ? String(e.message) : 'Offscreen createImage failed' })
					}
				}

				drawWithPath(drawablePath, true)
			})
		})
		// #endif
		// #ifndef MP
		return Promise.reject({ code: 'CANVAS_UNAVAILABLE', message: 'Not mini-program runtime' })
		// #endif
	}

	function resetExportCanvasCache() : void {
		exportCtxObj = null
		exportCtxPromise = null
		exportCanvasMounted.value = false
		exportCanvasStyle.value = ''
	}

	function isUsableExportCtx(ctxObj : any) : boolean {
		if (ctxObj == null) return false
		try {
			const ctx2d = ctxObj.getContext('2d')
			return ctx2d != null && ctx2d.canvas != null && typeof ctxObj.createImage == 'function'
		} catch {
			return false
		}
	}

	/** 在已挂载的隐藏画布上创建 2D 上下文（校验可用性），失败以 CANVAS_UNAVAILABLE 拒绝 */
	function createExportCanvasContext() : Promise<any> {
		return new Promise<any>((resolve, reject) => {
			if (options.isUnmounted() || typeof uni == 'undefined' || typeof uni.createCanvasContextAsync != 'function') {
				reject({ code: 'CANVAS_UNAVAILABLE', message: 'createCanvasContextAsync is unavailable' })
				return
			}
			const proxy = options.getInstanceProxy()
			const opts : any = {
				id: exportCanvasId,
				success: (ctxObj : any) => {
					if (options.isUnmounted() || ctxObj == null) {
						reject({ code: 'CANVAS_UNAVAILABLE', message: 'Hidden canvas context unavailable' })
						return
					}
					let ctx2d : any = null
					try {
						ctx2d = ctxObj.getContext('2d')
					} catch (e : any) {
						reject({ code: 'CANVAS_UNAVAILABLE', message: e != null && e.message ? String(e.message) : 'getContext(2d) failed' })
						return
					}
					if (ctx2d == null || ctx2d.canvas == null || typeof ctxObj.createImage != 'function') {
						reject({ code: 'CANVAS_UNAVAILABLE', message: 'Canvas 2D or createImage unavailable' })
						return
					}
					resolve(ctxObj)
				},
				fail: (err : any) => {
					reject({
						code: 'CANVAS_UNAVAILABLE',
						message: err != null && err.errMsg ? String(err.errMsg) : 'createCanvasContextAsync failed'
					})
				}
			}
			// #ifdef MP-WEIXIN
			if (proxy != null) {
				const scope : any = (proxy as any).$scope
				opts.component = scope != null ? scope : proxy
			}
			// #endif
			// #ifndef MP-ALIPAY || MP-WEIXIN
			if (proxy != null) {
				opts.component = proxy
			}
			// #endif
			try {
				uni.createCanvasContextAsync(opts)
			} catch (e : any) {
				reject({ code: 'CANVAS_UNAVAILABLE', message: e != null && e.message ? String(e.message) : 'createCanvasContextAsync threw' })
			}
		})
	}

	/** 获取隐藏画布上下文：已有可用缓存直接复用；否则确保画布挂载并按递增间隔重试创建 */
	function acquireExportCanvasContext() : Promise<any> {
		if (isUsableExportCtx(exportCtxObj)) {
			return Promise.resolve(exportCtxObj)
		}
		if (exportCtxPromise != null) {
			return exportCtxPromise
		}
		exportCtxObj = null
		if (!exportCanvasMounted.value) {
			exportCanvasMounted.value = true
		}
		const pending = afterNextTick().then(() => {
			return new Promise<any>((resolve, reject) => {
				let attempt = 0
				const tryNext = () : void => {
					if (options.isUnmounted()) {
						reject({ code: 'EXPORT_FAILED', message: 'Component unmounted' })
						return
					}
					createExportCanvasContext()
						.then((ctxObj) => {
							exportCtxObj = ctxObj
							resolve(ctxObj)
						})
						.catch((err : any) => {
							if (attempt >= EXPORT_CANVAS_RETRY_DELAYS.length) {
								// 重试耗尽：卸载挂载的画布，下次导出重新挂载
								exportCanvasMounted.value = false
								exportCanvasStyle.value = ''
								reject(err)
								return
							}
							const delay = EXPORT_CANVAS_RETRY_DELAYS[attempt]
							attempt += 1
							setTimeout(tryNext, delay)
						})
				}
				tryNext()
			})
		})
		exportCtxPromise = pending
		const clearPending = () : void => {
			if (exportCtxPromise == pending) exportCtxPromise = null
		}
		pending.then(clearPending, clearPending)
		return pending
	}

	/** App 蒸汽模式与小程序兜底：复用实例内常驻隐藏 <canvas> 执行目标分辨率渲染并导出 */
	function exportViaHiddenCanvas(plan : CropperDrawPlan) : Promise<string> {
		return resolveNativeDrawablePath(options.getSourceUrl()).then((resolved) => {
			const drawablePath = resolved.path
			const dpr = readCanvasDpr()
			// App 原生 CanvasView 内部物理尺寸常由 CSS 尺寸 × DPR 初始化，这里反向缩放 CSS 尺寸使内存可控且像素精确匹配 outW × outH
			const cssW = Math.max(1, roundPx(plan.outW / dpr))
			const cssH = Math.max(1, roundPx(plan.outH / dpr))
			const nextStyle = 'width:' + cssW + 'px;height:' + cssH + 'px;'
			// 首次挂载或导出尺寸变化时，原生 CanvasView 会异步重布局并重置绘制缓冲；
			// 必须等布局落定后再绘制，否则缓冲被清空会导出空白图
			const needResizeSettle = !exportCanvasMounted.value || exportCanvasStyle.value != nextStyle
			if (exportCanvasStyle.value != nextStyle) {
				exportCanvasStyle.value = nextStyle
			}

			return acquireExportCanvasContext()
				.then((ctxObj) => {
					return new Promise<string>((resolve, reject) => {
						let settled = false
						let loadTimer : any = 0
						const clearLoadTimer = () : void => {
							if (loadTimer != 0) {
								clearTimeout(loadTimer)
								loadTimer = 0
							}
						}
						const finishResolve = (url : string) : void => {
							if (settled) return
							settled = true
							clearLoadTimer()
							cleanupTempFile(resolved.cleanupPath)
							resolve(url)
						}
						const finishReject = (err : any) : void => {
							if (settled) return
							settled = true
							clearLoadTimer()
							cleanupTempFile(resolved.cleanupPath)
							reject(err)
						}

						const startDraw = () : void => {
							if (settled) return
							if (options.isUnmounted()) {
								finishReject({ code: 'EXPORT_FAILED', message: 'Component unmounted' })
								return
							}
							let ctx2d : any = null
							try {
								ctx2d = ctxObj.getContext('2d')
							} catch {}
							const offEl = ctx2d != null ? ctx2d.canvas : null
							if (ctx2d == null || offEl == null) {
								resetExportCanvasCache()
								finishReject({ code: 'CANVAS_UNAVAILABLE', message: 'Canvas 2D unavailable' })
								return
							}
							try {
								offEl.width = plan.outW
								offEl.height = plan.outH
								if (typeof ctx2d.setTransform == 'function') {
									ctx2d.setTransform(1, 0, 0, 1, 0, 0)
								}
							} catch {}

							let img : any = null
							try {
								img = ctxObj.createImage()
							} catch (e : any) {
								finishReject({ code: 'EXPORT_FAILED', message: e != null && e.message ? String(e.message) : 'createImage failed' })
								return
							}

							loadTimer = setTimeout(() => {
								loadTimer = 0
								finishReject({ code: 'IMAGE_LOAD_FAILED', message: 'Native canvas image load timeout: ' + drawablePath })
							}, EXPORT_IMAGE_LOAD_TIMEOUT)

							img.onload = () => {
								if (settled) return
								clearLoadTimer()
								if (options.isUnmounted()) {
									finishReject({ code: 'EXPORT_FAILED', message: 'Component unmounted' })
									return
								}
								try {
									// 再次锁定物理像素与单位矩阵，防原生 View 期间重布局重置矩阵
									offEl.width = plan.outW
									offEl.height = plan.outH
									if (typeof ctx2d.setTransform == 'function') {
										ctx2d.setTransform(1, 0, 0, 1, 0, 0)
									}
									renderCroppedImageToCanvas(ctx2d, img, plan)
								} catch (e : any) {
									finishReject({ code: 'EXPORT_FAILED', message: e != null && e.message ? String(e.message) : 'drawImage failed' })
									return
								}
								// 留一帧窗口等待原生 CanvasView 提交绘制缓冲
								setTimeout(() => {
									if (settled) return
									if (options.isUnmounted()) {
										finishReject({ code: 'EXPORT_FAILED', message: 'Component unmounted' })
										return
									}
									exportCanvasToDataURL(ctxObj, offEl, plan.mime, plan.quality)
										.then((url) => {
											finishResolve(url)
										})
										.catch((err : any) => {
											finishReject({
												code: 'EXPORT_FAILED',
												message: err != null && err.message ? String(err.message) : 'Hidden canvas toDataURL failed'
											})
										})
								}, EXPORT_NATIVE_FLUSH_DELAY)
							}
							img.onerror = () => {
								finishReject({ code: 'IMAGE_LOAD_FAILED', message: 'Native canvas failed to load image: ' + drawablePath })
							}
							img.src = drawablePath
						}
						if (needResizeSettle) {
							setTimeout(startDraw, EXPORT_CANVAS_RESIZE_SETTLE_DELAY)
						} else {
							startDraw()
						}
					})
				})
				.catch((err : any) => {
					cleanupTempFile(resolved.cleanupPath)
					return Promise.reject(err)
				})
		})
	}

	return {
		exportCanvasId,
		exportCanvasMounted,
		exportCanvasStyle,
		resetExportCanvasCache,
		exportWebCrop,
		exportMpOffscreenCrop,
		exportViaHiddenCanvas
	}
}
