/**
 * vp-upload 纯函数核心逻辑
 *
 * 与组件视图与平台 uni API 解耦，便于独立单元测试：
 *   - 初始/外部 v-model 列表归一化、稳定 key 推导与确定性去重；
 *   - 文件外部身份判等、不可变状态补丁构造；
 *   - 跨端选择器返回结果解析（image / video / file / media）；
 *   - 后缀过滤、路径去重与数量上限截断；
 *   - 图片大图预览计划构造、HTTP 状态判定与 Android 临时缓存路径生成。
 */

import {
	createUploadFile,
	deriveUploadKey,
	fileExtOf,
	fileNameFromPath,
	matchExt,
	mediaTypeOf,
	normalizeUploadFile,
	parseExtnames
} from '../../utils/upload'
import type {
	VpUploadAcceptResult,
	VpUploadFile,
	VpUploadImagePreviewPlan,
	VpUploadStatus
} from './types'

/** 最大并发上传数：避开微信小程序 10 并发硬限制与 Android 大文件 OOM 风险 */
export const MAX_UPLOAD_CONCURRENCY = 4

/** 外部项没带 key 时的兜底 key：优先按身份字段推导稳定值，避免重复归一化打断在途上传 */
export function resolveUploadFallbackKey(raw : VpUploadFile, createRandomKey : () => string) : string {
	const derived = deriveUploadKey(raw)
	return derived != '' ? derived : createRandomKey()
}

/** 归一化外部 v-model 文件列表，并对重复 key 采用确定性后缀拆开 */
export function normalizeUploadList(
	val : VpUploadFile[] | null | undefined,
	createRandomKey : () => string
) : VpUploadFile[] {
	const result : VpUploadFile[] = []
	if (val == null) {
		return result
	}
	const usedKeys : string[] = []
	for (let i = 0; i < val.length; i++) {
		const item = normalizeUploadFile(val[i], resolveUploadFallbackKey(val[i], createRandomKey))
		if (item == null) {
			continue
		}
		if (usedKeys.indexOf(item.key) >= 0) {
			item.key = item.key + '-dup-' + i
		}
		usedKeys.push(item.key)
		result.push(item)
	}
	return result
}

/** 只比对外部可见身份；内部上传状态变化不应触发列表重建 */
export function areUploadFilesEquivalent(a : VpUploadFile[], b : VpUploadFile[]) : boolean {
	if (a.length != b.length) {
		return false
	}
	for (let i = 0; i < a.length; i++) {
		if (a[i].key != b[i].key || a[i].path != b[i].path || a[i].url != b[i].url) {
			return false
		}
	}
	return true
}

export function findUploadFileIndexByKey(files : VpUploadFile[], key : string) : number {
	for (let i = 0; i < files.length; i++) {
		if (files[i].key == key) {
			return i
		}
	}
	return -1
}

export function findUploadFileIndexByPath(files : VpUploadFile[], path : string) : number {
	for (let i = 0; i < files.length; i++) {
		if (files[i].path == path) {
			return i
		}
	}
	return -1
}

/** 构造整项替换的新文件对象，response 传 undefined 时保留原值，传 '' 时清空 */
export function buildPatchedUploadFile(
	old : VpUploadFile,
	status : VpUploadStatus,
	progress : number,
	url : string,
	response : string | undefined,
	errorMessage : string
) : VpUploadFile {
	return {
		key: old.key,
		name: old.name,
		path: old.path,
		url: url != '' ? url : old.url,
		size: old.size,
		fileType: old.fileType,
		thumb: old.thumb,
		status: status,
		progress: progress,
		response: response !== undefined ? response : old.response,
		errorMessage: errorMessage
	}
}

export function isImageUploadFile(item : VpUploadFile) : boolean {
	return item.fileType == 'image'
}

export function resolveUploadThumb(item : VpUploadFile) : string {
	return item.thumb != '' ? item.thumb : item.path
}

/** 图片大图预览地址：优先取已上传原图 url，其次本地原图 path，最后才回退缩略图 */
export function resolveUploadPreviewSrc(item : VpUploadFile) : string {
	if (item.url != '') {
		return item.url
	}
	if (item.path != '') {
		return item.path
	}
	return item.thumb
}

export function resolveUploadIconName(item : VpUploadFile) : string {
	return item.fileType == 'video' ? 'video' : 'file'
}

export function clampUploadProgress(progress : number) : number {
	if (progress < 0) {
		return 0
	}
	if (progress > 100) {
		return 100
	}
	return progress
}

/** 判断系统选择器失败是否属于用户主动取消（兼容 App errCode 1101001 与 Web / 小程序 errMsg 含 cancel） */
export function isChooseCancelError(err : any) : boolean {
	if (err == null) return false
	if (err.errCode == 1101001) return true
	const msg = err.errMsg != null ? String(err.errMsg).toLowerCase() : ''
	return msg.indexOf('cancel') >= 0
}

/** 供系统选择器使用的扩展名列表（带前导点，对齐 uni.chooseImage / uni.chooseFile 规范） */
export function toDotExtnames(exts : string[]) : string[] {
	const result : string[] = []
	for (let i = 0; i < exts.length; i++) {
		result.push('.' + exts[i])
	}
	return result
}

/** 判定 HTTP 状态码是否成功（0 视为本地/无状态码放行，2xx 为成功） */
export function isUploadHttpSuccess(statusCode : number) : boolean {
	return statusCode == 0 || (statusCode >= 200 && statusCode < 300)
}

/** 构造 Android content:// 临时落盘缓存文件路径（仅保留安全小写字母数字扩展名） */
export function buildAndroidUploadCachePath(
	cacheRoot : string,
	timestamp : number,
	seq : number,
	name : string,
	path : string
) : string {
	const safeExt = fileExtOf(name != '' ? name : path).replace(/[^a-z0-9]/g, '')
	return cacheRoot + '/vpu-' + timestamp + '-' + seq + (safeExt != '' ? '.' + safeExt : '')
}

/** 把 chooseMedia 返回的 tempFiles 解析为组件文件项 */
export function parseChooseMediaItems(
	res : any,
	isApp : boolean,
	createKey : () => string
) : VpUploadFile[] {
	const picked : VpUploadFile[] = []
	const list : any[] = res != null && Array.isArray(res.tempFiles) ? res.tempFiles : []
	for (let i = 0; i < list.length; i++) {
		const raw = list[i]
		if (raw == null) {
			continue
		}
		const type = raw.fileType == 'video' ? 'video' : 'image'
		let size = Number(raw.byteSize != null ? raw.byteSize : raw.size)
		// App 端无 byteSize 时 size 单位为 KB；微信小程序端 size 单位直接为字节
		if (isApp && raw.byteSize == null) {
			size = size * 1024
		}
		picked.push(createUploadFile(
			createKey(),
			fileNameFromPath(raw.tempFilePath),
			raw.tempFilePath,
			isFinite(size) && size > 0 ? Math.round(size) : 0,
			type,
			type == 'video' ? (raw.thumbTempFilePath != null ? raw.thumbTempFilePath : '') : raw.tempFilePath
		))
	}
	return picked
}

/** 把 chooseImage 返回的 tempFiles / tempFilePaths 解析为组件文件项 */
export function parseChooseImageFiles(res : any, createKey : () => string) : VpUploadFile[] {
	const picked : VpUploadFile[] = []
	const rawFiles = res != null && res.tempFiles != null ? res.tempFiles : []
	if (rawFiles.length > 0) {
		for (let i = 0; i < rawFiles.length; i++) {
			const raw = rawFiles[i]
			picked.push(createUploadFile(
				createKey(),
				raw.name != null ? raw.name : fileNameFromPath(raw.path),
				raw.path,
				Number(raw.size),
				'image',
				raw.path
			))
		}
	} else if (res != null && res.tempFilePaths != null) {
		for (let i = 0; i < res.tempFilePaths.length; i++) {
			const path = res.tempFilePaths[i]
			picked.push(createUploadFile(createKey(), '', path, 0, 'image', path))
		}
	}
	return picked
}

/** 把 chooseVideo 返回结果解析为组件文件项 */
export function parseChooseVideoItem(
	res : any,
	isApp : boolean,
	createKey : () => string
) : VpUploadFile {
	const rawSize = Number(res.size)
	const scaled = isApp ? rawSize * 1024 : rawSize
	const bytes = isFinite(rawSize) && rawSize > 0 ? Math.round(scaled) : 0
	return createUploadFile(
		createKey(),
		fileNameFromPath(res.tempFilePath),
		res.tempFilePath,
		bytes,
		'video',
		''
	)
}

/** 把 chooseFile 返回的 tempFiles / tempFilePaths（鸿蒙兜底）解析为组件文件项 */
export function parseChooseFileItems(res : any, createKey : () => string) : VpUploadFile[] {
	const picked : VpUploadFile[] = []
	const rawFiles : any[] = res != null && res.tempFiles != null ? res.tempFiles : []
	const rawPaths : string[] = res != null && res.tempFilePaths != null ? res.tempFilePaths : []
	if (rawFiles.length > 0) {
		for (let i = 0; i < rawFiles.length; i++) {
			const raw = rawFiles[i]
			const path = raw != null && raw.path != null && raw.path != ''
				? String(raw.path)
				: (i < rawPaths.length && rawPaths[i] != null ? String(rawPaths[i]) : '')
			if (path == '') {
				continue
			}
			const fileName = raw != null && raw.name != null ? String(raw.name) : ''
			const fallback = raw != null && raw.type != null && raw.type != '' ? raw.type : 'file'
			const type = mediaTypeOf(fileName != '' ? fileName : path, fallback)
			const size = raw != null && raw.size != null ? Number(raw.size) : 0
			picked.push(createUploadFile(
				createKey(),
				fileName,
				path,
				isFinite(size) && size > 0 ? size : 0,
				type,
				type == 'image' ? path : ''
			))
		}
	} else if (rawPaths.length > 0) {
		for (let i = 0; i < rawPaths.length; i++) {
			const path = String(rawPaths[i])
			if (path == '') {
				continue
			}
			const type = mediaTypeOf(path, 'file')
			picked.push(createUploadFile(
				createKey(),
				'',
				path,
				0,
				type,
				type == 'image' ? path : ''
			))
		}
	}
	return picked
}

/** 后缀过滤 + 现有列表路径去重 + 数量上限截断 */
export function filterPickedUploadFiles(
	currentFiles : VpUploadFile[],
	picked : VpUploadFile[],
	limit : number,
	fileExtname : string | string[]
) : VpUploadAcceptResult {
	const exts = parseExtnames(fileExtname)
	const rejected : string[] = []
	const added : VpUploadFile[] = []
	let exceeded = false
	for (let i = 0; i < picked.length; i++) {
		const item = picked[i]
		if (!matchExt(item.name != '' ? item.name : item.path, exts)) {
			rejected.push(item.name)
			continue
		}
		if (findUploadFileIndexByPath(currentFiles, item.path) >= 0) {
			continue
		}
		if (currentFiles.length + added.length >= limit) {
			exceeded = true
			break
		}
		added.push(item)
	}
	return { added, rejected, exceeded }
}

/** 构造图片列表的大图预览 URL 集合及当前目标下标 */
export function buildImagePreviewPlan(files : VpUploadFile[], targetKey : string) : VpUploadImagePreviewPlan {
	const urls : string[] = []
	let currentIndex = 0
	for (let i = 0; i < files.length; i++) {
		if (isImageUploadFile(files[i])) {
			const src = resolveUploadPreviewSrc(files[i])
			if (src != '') {
				if (files[i].key == targetKey) {
					currentIndex = urls.length
				}
				urls.push(src)
			}
		}
	}
	return { urls, currentIndex }
}
