/**
 * vapor-ui 跨端 Canvas 2D 通用绘图与导出工具
 *
 * 供 vp-qrcode、vp-barcode 等画布类独立组件复用，避免重复维护多端条件编译细节：
 *   - HiDPI 设备像素比同步与清晰缩放；
 *   - 全端兼容的圆角矩形路径（App 端 Canvas2D 不支持 roundRect）；
 *   - 导出 Base64 DataURL、本地临时文件路径与保存至相册 / 浏览器下载。
 */

import { readWindowInfoSafe } from './viewport'

let tempFileSeq = 0

export type CanvasHiDpiState = {
	width : number
	height : number
	dpr : number
}

/** 安全读取设备像素比（限制在 1 ~ 4 避免超大离屏缓冲） */
export function readCanvasDpr() : number {
	const win = readWindowInfoSafe()
	if (win != null && typeof win.pixelRatio == 'number' && isFinite(win.pixelRatio) && win.pixelRatio > 0) {
		return Math.min(4, Math.max(1, win.pixelRatio))
	}
	try {
		if (typeof uni != 'undefined' && typeof uni.getDeviceInfo == 'function') {
			const dev : any = uni.getDeviceInfo()
			if (dev != null && typeof dev.devicePixelRatio == 'number' && isFinite(dev.devicePixelRatio) && dev.devicePixelRatio > 0) {
				return Math.min(4, Math.max(1, dev.devicePixelRatio))
			}
		}
	} catch {}
	return 1
}

/**
 * 同步 Canvas 物理像素缓冲尺寸与 DPR 缩放矩阵
 * 仅在逻辑尺寸或 DPR 变化时重设物理宽高避免闪烁；
 * 每次绘制前若支持 setTransform 则幂等重设 DPR 矩阵，防止 App 原生 CanvasView
 * 在动态调整 CSS 尺寸触发 onSizeChanged 后将矩阵重置为 1x。
 */
export function syncCanvasHiDpi(
	canvasEl : any,
	ctx : any,
	logicalWidth : number,
	logicalHeight : number,
	prev : CanvasHiDpiState
) : CanvasHiDpiState {
	if (canvasEl == null || ctx == null) {
		return prev
	}
	const dpr = readCanvasDpr()
	const targetW = Math.max(1, Math.round(logicalWidth * dpr))
	const targetH = Math.max(1, Math.round(logicalHeight * dpr))
	const sizeChanged = targetW != prev.width || targetH != prev.height || dpr != prev.dpr
	if (sizeChanged) {
		try {
			canvasEl.width = targetW
			canvasEl.height = targetH
		} catch {}
	}
	if (typeof ctx.setTransform == 'function') {
		try {
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
		} catch {
			if (sizeChanged) {
				try {
					ctx.scale(dpr, dpr)
				} catch {}
			}
		}
	} else if (sizeChanged) {
		try {
			ctx.scale(dpr, dpr)
		} catch {}
	}
	return { width: targetW, height: targetH, dpr }
}

/**
 * 跨端圆角矩形路径（不使用 App 端未支持的 ctx.roundRect）
 */
export function traceRoundedRectPath(
	ctx : any,
	x : number,
	y : number,
	width : number,
	height : number,
	radius : number
) : void {
	const r = Math.max(0, Math.min(radius, width / 2, height / 2))
	ctx.beginPath()
	if (r <= 0.01) {
		ctx.rect(x, y, width, height)
		ctx.closePath()
		return
	}
	ctx.moveTo(x + r, y)
	ctx.lineTo(x + width - r, y)
	ctx.arcTo(x + width, y, x + width, y + r, r)
	ctx.lineTo(x + width, y + height - r)
	ctx.arcTo(x + width, y + height, x + width - r, y + height, r)
	ctx.lineTo(x + r, y + height)
	ctx.arcTo(x, y + height, x, y + height - r, r)
	ctx.lineTo(x, y + r)
	ctx.arcTo(x, y, x + r, y, r)
	ctx.closePath()
}

/** 拼接目录与文件名，避免出现双斜杠或缺失斜杠 */
export function joinSafeDir(dir : string, fileName : string) : string {
	const cleanDir = dir.replace(/[\\/]+$/, '')
	const cleanName = fileName.replace(/^[\\/]+/, '')
	return cleanDir != '' ? `${cleanDir}/${cleanName}` : cleanName
}

/** 从 data:image/...;base64,XXXX 中提取纯 base64 字符串 */
export function extractBase64Payload(dataUrl : string) : string {
	const commaIdx = dataUrl.indexOf(',')
	return commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl
}

/** 校验是否为携带有效图像载荷的 Base64 DataURL（拦截 Android CanvasView 未就绪返回的 "data:image/png;base64,"） */
export function isValidImageDataUrl(url : any) : boolean {
	if (typeof url != 'string' || !/^data:image\/[a-z0-9.+-]+;base64,/i.test(url)) {
		return false
	}
	return extractBase64Payload(url).length >= 32
}

/** 从 Canvas 上下文导出 Base64 DataURL */
export function exportCanvasToDataURL(
	canvasCtx : any,
	canvasEl : any,
	type : string = 'image/png',
	quality : number = 1
) : Promise<string> {
	return new Promise<string>((resolve, reject) => {
		const isDefaultPng = type == '' || type == 'image/png'
		const callToDataURL = (target : any) : string => {
			if (target == null || typeof target.toDataURL != 'function') {
				return ''
			}
			if (isDefaultPng) {
				try {
					const url = target.toDataURL()
					if (isValidImageDataUrl(url)) return url
				} catch {}
			}
			try {
				const url = target.toDataURL(type, quality)
				if (isValidImageDataUrl(url)) return url
			} catch {}
			try {
				const url = target.toDataURL()
				if (isValidImageDataUrl(url)) return url
			} catch {}
			return ''
		}

		const result = callToDataURL(canvasCtx) || callToDataURL(canvasEl)
		if (result != '') {
			resolve(result)
		} else {
			reject(new Error('Canvas toDataURL failed or context is not ready'))
		}
	})
}

/** 根据 MIME 或扩展名推导安全文件后缀（png / jpg） */
function resolveImageExtension(typeOrExt : string = 'png') : string {
	const lower = String(typeOrExt).toLowerCase()
	if (lower.includes('jpeg') || lower.includes('jpg')) {
		return 'jpg'
	}
	return 'png'
}

/** 将 DataURL 写入本地沙盒缓存目录并返回路径（App / 小程序） */
export function writeDataUrlToTempFile(
	dataUrl : string,
	filePrefix : string = 'vp_canvas',
	fileExt : string = 'png'
) : Promise<string> {
	return new Promise<string>((resolve, reject) => {
		if (typeof uni == 'undefined' || typeof uni.getFileSystemManager != 'function') {
			reject(new Error('FileSystemManager is unavailable'))
			return
		}
		const fsm : any = uni.getFileSystemManager()
		if (fsm == null || typeof fsm.writeFile != 'function') {
			reject(new Error('FileSystemManager.writeFile is unavailable'))
			return
		}
		const env : any = (uni as any).env || {}
		const baseDir : string = (typeof env.CACHE_PATH == 'string' && env.CACHE_PATH != '')
			? env.CACHE_PATH
			: (typeof env.USER_DATA_PATH == 'string' && env.USER_DATA_PATH != '' ? env.USER_DATA_PATH : '')
		if (baseDir == '') {
			reject(new Error('No writable sandbox directory found'))
			return
		}
		tempFileSeq += 1
		// 避免使用 DCloud- / uni- 等保留前缀
		const safePrefix = filePrefix.replace(/[^a-zA-Z0-9_-]/g, '_') || 'vp_canvas'
		const ext = resolveImageExtension(fileExt)
		const filePath = joinSafeDir(baseDir, `${safePrefix}_${Date.now()}_${tempFileSeq}.${ext}`)
		const base64Data = extractBase64Payload(dataUrl)
		try {
			fsm.writeFile({
				filePath,
				data: base64Data,
				encoding: 'base64',
				success: () => resolve(filePath),
				fail: (err : any) => reject(err || new Error('writeFile failed'))
			})
		} catch (e) {
			reject(e)
		}
	})
}

/**
 * 将已生成的 Base64 DataURL 转为跨端可用临时路径：
 * - Web：直接返回 DataURL
 * - App / 小程序：写入沙盒缓存目录返回本地路径
 */
export function dataUrlToTempFilePath(
	dataUrl : string,
	filePrefix : string = 'vp_canvas',
	fileExt : string = 'png'
) : Promise<string> {
	if (typeof dataUrl != 'string' || dataUrl == '') {
		return Promise.reject(new Error('Empty dataUrl'))
	}
	// #ifdef WEB
	return Promise.resolve(dataUrl)
	// #endif
	// #ifndef WEB
	return writeDataUrlToTempFile(dataUrl, filePrefix, fileExt)
	// #endif
}

/**
 * 将已生成的 Base64 DataURL 保存到相册（Web 端触发下载）
 */
export function saveDataUrlToAlbum(
	dataUrl : string,
	filePrefix : string = 'vp_canvas',
	fileName : string = '',
	fileExt : string = 'png'
) : Promise<string> {
	if (typeof dataUrl != 'string' || dataUrl == '') {
		return Promise.reject(new Error('Empty dataUrl'))
	}
	const ext = resolveImageExtension(fileExt)
	const safeName = (fileName != '' ? fileName : filePrefix).replace(/[^a-zA-Z0-9._-]/g, '_')
	const downloadName = /\.(png|jpe?g)$/i.test(safeName) ? safeName : `${safeName}.${ext}`

	// #ifdef WEB
	if (typeof document != 'undefined') {
		const link = document.createElement('a')
		link.href = dataUrl
		link.download = downloadName
		document.body.appendChild(link)
		link.click()
		document.body.removeChild(link)
	}
	return Promise.resolve(dataUrl)
	// #endif

	// #ifndef WEB
	return writeDataUrlToTempFile(dataUrl, filePrefix, ext).then((filePath) => {
		return new Promise<string>((resolve, reject) => {
			if (typeof uni == 'undefined' || typeof uni.saveImageToPhotosAlbum != 'function') {
				reject(new Error('saveImageToPhotosAlbum is unavailable'))
				return
			}
			uni.saveImageToPhotosAlbum({
				filePath,
				success: () => resolve(filePath),
				fail: (err : any) => reject(err || new Error('saveImageToPhotosAlbum failed'))
			})
		})
	})
	// #endif
}

/**
 * 导出 Canvas 为可用于预览或保存的图片路径
 * - Web：返回 Base64 DataURL
 * - 小程序：优先 uni.canvasToTempFilePath，失败回退写沙盒临时文件
 * - App：经 toDataURL 写入应用缓存目录返回本地路径
 */
export function exportCanvasToTempFilePath(
	canvasCtx : any,
	canvasEl : any,
	filePrefix : string = 'vp_canvas'
) : Promise<string> {
	// #ifdef WEB
	return exportCanvasToDataURL(canvasCtx, canvasEl, 'image/png', 1)
	// #endif

	// #ifndef WEB
	return new Promise<string>((resolve, reject) => {
		const fallbackByDataUrl = () : void => {
			exportCanvasToDataURL(canvasCtx, canvasEl, 'image/png', 1)
				.then((dataUrl) => writeDataUrlToTempFile(dataUrl, filePrefix))
				.then(resolve)
				.catch(reject)
		}

		// #ifdef MP-WEIXIN || MP-ALIPAY
		if (canvasEl != null && typeof uni != 'undefined' && typeof uni.canvasToTempFilePath == 'function') {
			try {
				uni.canvasToTempFilePath({
					canvas: canvasEl,
					fileType: 'png',
					quality: 1,
					success: (res : any) => {
						if (res != null && typeof res.tempFilePath == 'string' && res.tempFilePath != '') {
							resolve(res.tempFilePath)
						} else {
							fallbackByDataUrl()
						}
					},
					fail: () => {
						fallbackByDataUrl()
					}
				})
				return
			} catch {}
		}
		// #endif

		fallbackByDataUrl()
	})
	// #endif
}

/**
 * 一键保存 Canvas 图像
 * - Web：触发浏览器下载 PNG 文件
 * - App / 小程序：导出临时文件并调用 uni.saveImageToPhotosAlbum 保存至相册
 */
export function saveCanvasToAlbum(
	canvasCtx : any,
	canvasEl : any,
	filePrefix : string = 'vp_canvas',
	fileName : string = ''
) : Promise<string> {
	const safeName = (fileName != '' ? fileName : filePrefix).replace(/[^a-zA-Z0-9._-]/g, '_')
	const downloadName = /\.png$/i.test(safeName) ? safeName : `${safeName}.png`

	// #ifdef WEB
	return exportCanvasToDataURL(canvasCtx, canvasEl, 'image/png', 1).then((dataUrl) => {
		if (typeof document != 'undefined') {
			const link = document.createElement('a')
			link.href = dataUrl
			link.download = downloadName
			document.body.appendChild(link)
			link.click()
			document.body.removeChild(link)
		}
		return dataUrl
	})
	// #endif

	// #ifndef WEB
	return exportCanvasToTempFilePath(canvasCtx, canvasEl, filePrefix).then((filePath) => {
		return new Promise<string>((resolve, reject) => {
			if (typeof uni == 'undefined' || typeof uni.saveImageToPhotosAlbum != 'function') {
				reject(new Error('saveImageToPhotosAlbum is unavailable'))
				return
			}
			uni.saveImageToPhotosAlbum({
				filePath,
				success: () => resolve(filePath),
				fail: (err : any) => reject(err || new Error('saveImageToPhotosAlbum failed'))
			})
		})
	})
	// #endif
}
