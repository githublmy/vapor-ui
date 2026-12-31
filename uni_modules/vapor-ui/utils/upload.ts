/**
 * vp-upload 公共数据结构与纯函数
 *
 * 组件只负责选择、上传与展示；文件项的构造、回显归一化、
 * 后缀过滤与响应解析集中在这里，便于组件与演示页使用同一份口径。
 *
 * 约定：
 *   - size 一律存放字节数（chooseVideo / chooseMedia 返回的 KB 在组件层换算）；
 *   - path 是本地临时路径，url 是上传成功后的远端地址，二者不共用字段；
 *   - 外部传入的 v-model 项按「已上传」回显，除非显式给出 status。
 */

/** 单个文件的上传状态 */
export type VpUploadStatus = 'ready' | 'uploading' | 'success' | 'fail'

/** 列表中的文件项 */
export type VpUploadFile = {
	/** 组件内部唯一标识，删除 / 中断都按它定位 */
	key : string
	/** 文件名，含扩展名 */
	name : string
	/** 本地临时路径或已上传的远端地址 */
	path : string
	/** 上传成功后的远端地址，未上传时为空 */
	url : string
	/** 文件字节数 */
	size : number
	/** image / video / audio / file */
	fileType : string
	/** 视频缩略图路径，图片取自身路径 */
	thumb : string
	/** 上传状态 */
	status : VpUploadStatus
	/** 0-100 */
	progress : number
	/** 服务端原始响应文本 */
	response : string
	/** 失败原因 */
	errorMessage : string
}

/** 进度事件参数 */
export type VpUploadProgress = {
	file : VpUploadFile
	progress : number
	totalBytesSent : number
	totalBytesExpectedToSend : number
}

/** beforeRead 钩子附带上下文 */
export type VpUploadBeforeReadDetail = {
	/** 当前文件在本次选中批次中的下标 */
	index : number
	/** 本次选中的原始文件列表 */
	files : VpUploadFile[]
}

/** beforeRead 钩子返回值：false 拦截，返回新文件项可替换（如压缩后），true / 空值放行 */
export type VpUploadBeforeReadResult = boolean | VpUploadFile | null | undefined

/** 文件入列前校验 / 转换钩子（支持同步或异步 Promise） */
export type VpUploadBeforeRead = (
	file : VpUploadFile,
	detail : VpUploadBeforeReadDetail
) => VpUploadBeforeReadResult | Promise<VpUploadBeforeReadResult>

/** beforeUpload 可动态覆盖的单次上传参数（适用于按文件签发 OSS/STS 凭证或直传地址） */
export type VpUploadRequestOverride = {
	action? : string
	name? : string
	header? : Record<string, any>
	formData? : Record<string, any>
	timeout? : number
	filePath? : string
}

/** beforeUpload 钩子返回值：false 取消本次上传并保持 ready，返回对象则覆盖本次请求参数 */
export type VpUploadBeforeUploadResult = boolean | VpUploadRequestOverride | null | undefined | void

/** 发起单文件上传前校验 / 改参钩子（支持同步或异步 Promise） */
export type VpUploadBeforeUpload = (
	file : VpUploadFile
) => VpUploadBeforeUploadResult | Promise<VpUploadBeforeUploadResult>

/** 删除前校验 / 确认钩子（支持同步或异步 Promise；返回 false 或 reject 阻止删除） */
export type VpUploadBeforeDelete = (
	file : VpUploadFile,
	index : number
) => boolean | null | undefined | void | Promise<boolean | null | undefined | void>

/** 自定义上传器可选返回的中断句柄 */
export type VpUploadCustomUploadTask = {
	abort : () => void
}

/** 自定义上传器成功结果（支持远端 URL 字符串或 { url, response } 对象） */
export type VpUploadCustomUploadResult =
	| {
			url? : string
			response? : string
		}
	| string
	| null
	| undefined
	| void

/** 自定义上传器入参 */
export type VpUploadCustomUploadOptions = {
	/** 当前文件项 */
	file : VpUploadFile
	/** 可读本地文件路径（Android content:// 已自动落地为本地缓存文件） */
	filePath : string
	/** 合并后的上传接口地址 */
	action : string
	/** 表单文件字段名 */
	name : string
	/** 合并后的请求头 */
	header : Record<string, any>
	/** 合并后的附加表单字段 */
	formData : Record<string, any>
	/** 超时时间（ms） */
	timeout : number
	/** 上报上传进度（0-100） */
	onProgress : (progress : number, totalBytesSent? : number, totalBytesExpectedToSend? : number) => void
	/** 标记上传成功（也可通过返回 Promise resolve） */
	onSuccess : (result? : VpUploadCustomUploadResult) => void
	/** 标记上传失败（也可通过返回 Promise reject） */
	onError : (error? : any) => void
	/** 注册中断回调（组件调用 abort / delete / clear / 卸载时触发） */
	onAbort : (handler : () => void) => void
}

/** 自定义上传器函数：支持回调 + { abort } 与 async Promise 两种写法 */
export type VpUploadCustomUploader = (
	options : VpUploadCustomUploadOptions
) => VpUploadCustomUploadTask | Promise<VpUploadCustomUploadResult> | void

/** 单次上传合并后的请求参数 */
export type VpUploadResolvedRequest = {
	action : string
	name : string
	header : Record<string, any>
	formData : Record<string, any>
	timeout : number
	filePath : string
}

/** 从路径里取文件名，兼容 content:// 查询串与 URL */
export function fileNameFromPath(path : string) : string {
	const text = path == null ? '' : path
	const clean = text.split('?')[0].split('#')[0]
	const slash = Math.max(clean.lastIndexOf('/'), clean.lastIndexOf('\\'))
	return slash >= 0 ? clean.substring(slash + 1) : clean
}

/** 取小写扩展名，不含点；没有扩展名返回空串 */
export function fileExtOf(nameOrPath : string) : string {
	const name = fileNameFromPath(nameOrPath == null ? '' : nameOrPath)
	const dot = name.lastIndexOf('.')
	if (dot < 0 || dot == name.length - 1) {
		return ''
	}
	return name.substring(dot + 1).toLowerCase()
}

/** 图片 / 视频 / 音频常见后缀，用于跨端兜底判定媒体类型 */
const IMAGE_EXTS = ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp', 'svg', 'heic', 'avif', 'tif', 'tiff']
const VIDEO_EXTS = ['mp4', 'mov', 'm4v', 'avi', 'mkv', 'webm', 'flv', 'wmv', '3gp']
const AUDIO_EXTS = ['mp3', 'wav', 'aac', 'm4a', 'flac', 'ogg', 'wma']

/**
 * 按文件名后缀推断媒体类型，识别不了时回落到 fallback。
 * chooseFile 的 tempFiles.type 只有 App 端保证返回 image/video/audio/file，
 * H5 / 小程序端可能返回 MIME、all 或 file，不能作为唯一依据；
 * 后缀是跨端一致的客观信号，优先用它判定才能保证图片出缩略图。
 * content:// 等无后缀路径取不到扩展名，此时用 API 返回的 type 兜底。
 */
export function mediaTypeOf(nameOrPath : string, fallback : string) : string {
	const ext = fileExtOf(nameOrPath == null ? '' : nameOrPath)
	let result = ''
	if (ext != '') {
		if (IMAGE_EXTS.indexOf(ext) >= 0) {
			result = 'image'
		} else if (VIDEO_EXTS.indexOf(ext) >= 0) {
			result = 'video'
		} else if (AUDIO_EXTS.indexOf(ext) >= 0) {
			result = 'audio'
		}
	}
	if (result != '') {
		return result
	}
	return fallback == '' ? 'file' : fallback
}

/** file-extname 支持数组与逗号分隔字符串，统一转成小写、无点的数组 */
export function parseExtnames(raw : string | string[]) : string[] {
	const result : string[] = []
	if (typeof raw == 'string') {
		const parts = raw.split(',')
		for (let i = 0; i < parts.length; i++) {
			const ext = parts[i].trim().toLowerCase().replace(/^\.+/, '')
			if (ext != '' && result.indexOf(ext) < 0) {
				result.push(ext)
			}
		}
		return result
	}
	if (raw == null) {
		return result
	}
	for (let i = 0; i < raw.length; i++) {
		const ext = String(raw[i]).trim().toLowerCase().replace(/^\.+/, '')
		if (ext != '' && result.indexOf(ext) < 0) {
			result.push(ext)
		}
	}
	return result
}

/**
 * 后缀白名单：空数组表示不过滤。
 * App 系统相册可能返回 content:// 地址，路径里没有扩展名；此时无法判定格式，
 * 按「放行」处理，避免把用户选中的图片全部误杀。真正的格式校验交给系统选择器。
 */
export function matchExt(nameOrPath : string, exts : string[]) : boolean {
	if (exts.length == 0) {
		return true
	}
	const ext = fileExtOf(nameOrPath)
	return ext == '' || exts.indexOf(ext) >= 0
}

/** 构造一个新文件项 */
export function createUploadFile(key : string, name : string, path : string, size : number, fileType : string, thumb : string) : VpUploadFile {
	return {
		key: key,
		name: name == '' ? fileNameFromPath(path) : name,
		path: path,
		url: '',
		size: size > 0 ? size : 0,
		fileType: fileType == '' ? 'file' : fileType,
		thumb: thumb == '' && fileType == 'image' ? path : thumb,
		status: 'ready',
		progress: 0,
		response: '',
		errorMessage: ''
	}
}

/** 读取对象上的字符串字段，缺字段时返回空串 */
function stringField(raw : any, key : string) : string {
	const value = raw[key]
	if (value == null) {
		return ''
	}
	return String(value)
}

/**
 * 字符串散列（31 进制滚动取模），把任意长度的身份字段折叠成定长短串。
 * 只求「同一输入恒定输出」，不追求加密强度，也不依赖平台随机数。
 */
function hashText(text : string) : string {
	let hash = 0
	for (let i = 0; i < text.length; i++) {
		// 每步取模保证中间值不超过 2^31，避免大数精度丢失
		hash = (hash * 131 + text.charCodeAt(i)) % 2147483647
	}
	return hash.toString(36)
}

/**
 * 由外部项的身份字段推导稳定 key。
 *
 * 外部只给 url / path 而不带 key 时，如果每次都生成随机 key，同一份数据被重新归一化
 * 会被 sameFiles 判成「换了一批数据」，进而中断正在进行的上传任务。
 * 这里按「地址 + 文件名 + 大小」算出确定性结果，重复归一化得到的 key 完全一致。
 * 取不到地址（非法项）时返回空串，由调用方退回随机 key。
 */
export function deriveUploadKey(raw : any) : string {
	if (raw == null || typeof raw != 'object') {
		return ''
	}
	const url = stringField(raw, 'url')
	const path = stringField(raw, 'path')
	const tempPath = stringField(raw, 'tempFilePath')
	const filePath = stringField(raw, 'filePath')
	// 与 normalizeUploadFile 保持一致：优先取本地 path，避免并发上传首个文件回写 url 后生成新 key 触发 sameFiles 误判中断其余任务
	const source = path != '' ? path : (tempPath != '' ? tempPath : (filePath != '' ? filePath : url))
	if (source == '') {
		return ''
	}
	const size = Number(raw.size)
	const bytes = isFinite(size) && size > 0 ? Math.floor(size) : 0
	// 用 \u0001 分隔，避免「a|b」与「a」「|b」这类拼接歧义撞出同一个 key
	const seed = source + '\u0001' + stringField(raw, 'name') + '\u0001' + bytes.toString()
	return 'vpu-ext-' + hashText(seed)
}

/** 把外部 v-model 项归一化成组件内部文件项，非法项返回 null */
export function normalizeUploadFile(raw : any, key : string) : VpUploadFile | null {
	if (raw == null || typeof raw != 'object') {
		return null
	}
	const url = stringField(raw, 'url')
	const path = stringField(raw, 'path')
	const tempPath = stringField(raw, 'tempFilePath')
	const filePath = stringField(raw, 'filePath')
	// 优先保留本地原始 path，避免并发上传时首个文件回写 url 导致 path 被改写、触发 sameFiles 误判
	const resolvedPath = path != '' ? path : (tempPath != '' ? tempPath : (filePath != '' ? filePath : url))
	if (resolvedPath == '') {
		return null
	}
	const rawStatus = stringField(raw, 'status')
	let status : VpUploadStatus = 'success'
	if (rawStatus == 'ready' || rawStatus == 'uploading' || rawStatus == 'fail' || rawStatus == 'success') {
		status = rawStatus
	}
	const size = Number(raw.size)
	const rawProgress = Number(raw.progress)
	let progress = status == 'success' ? 100 : 0
	if (status == 'uploading' && isFinite(rawProgress)) {
		progress = Math.min(100, Math.max(0, Math.round(rawProgress)))
	}
	const declaredType = stringField(raw, 'fileType') != '' ? stringField(raw, 'fileType') : stringField(raw, 'type')
	const rawName = stringField(raw, 'name')
	// 外部没声明类型时优先借 name 扩展名推断（兼容无后缀接口 URL 回显），再退回路径后缀
	const fileType = declaredType != '' ? declaredType : mediaTypeOf(rawName != '' ? rawName : resolvedPath, 'file')
	const thumb = stringField(raw, 'thumb') != '' ? stringField(raw, 'thumb') : stringField(raw, 'thumbTempFilePath')
	return {
		key: stringField(raw, 'key') != '' ? stringField(raw, 'key') : key,
		name: rawName != '' ? rawName : fileNameFromPath(resolvedPath),
		path: resolvedPath,
		url: url,
		size: isFinite(size) && size > 0 ? size : 0,
		fileType: fileType,
		thumb: thumb,
		status: status,
		progress: progress,
		response: stringField(raw, 'response'),
		errorMessage: stringField(raw, 'errorMessage')
	}
}

/** 人类可读的文件大小 */
export function formatFileSize(size : number) : string {
	const bytes = size > 0 ? size : 0
	if (bytes < 1024) {
		return bytes + ' B'
	}
	if (bytes < 1024 * 1024) {
		return (Math.round(bytes / 102.4) / 10) + ' KB'
	}
	return (Math.round(bytes / 104857.6) / 10) + ' MB'
}

/**
 * 从上传响应里取远端地址：先按 urlKey 解析 JSON，解析失败时原样返回文本。
 * 不假设后端一定返回 JSON，也不强制任何业务字段结构。
 */
export function parseUploadUrl(data : string, urlKey : string) : string {
	const text = data == null ? '' : data
	if (text == '') {
		return ''
	}
	let isJSON = false
	try {
		const parsed = JSON.parse(text)
		isJSON = true
		if (parsed != null && typeof parsed == 'object') {
			const hit = parsed[urlKey]
			if (hit != null && String(hit) != '') {
				return String(hit)
			}
			// 常见包裹结构：{ data: { url: "..." } }
			const wrapped = parsed['data']
			if (wrapped != null && typeof wrapped == 'object') {
				const inner = wrapped[urlKey]
				if (inner != null && String(inner) != '') {
					return String(inner)
				}
			}
		}
	} catch (e) {
		// 非 JSON 响应按纯文本 URL 处理
	}
	// JSON 响应没带约定字段时不把整段 JSON 当 URL，原始报文仍保留在 response 里
	return isJSON ? '' : text
}

/** 判断文件字节数是否超出单文件上限（maxSize <= 0 或无效值表示不限制） */
export function isUploadFileOversize(file : { size : number } | null | undefined, maxSize : number) : boolean {
	if (file == null || typeof maxSize != 'number' || !isFinite(maxSize) || maxSize <= 0) {
		return false
	}
	return typeof file.size == 'number' && isFinite(file.size) && file.size > maxSize
}

/** 从任意错误对象或字符串中提取可读失败文案 */
export function extractUploadErrorMessage(error : any, fallback : string = '') : string {
	if (error == null) {
		return fallback
	}
	if (typeof error == 'string') {
		return error.trim() != '' ? error.trim() : fallback
	}
	if (typeof error == 'object') {
		if (typeof error.message == 'string' && error.message.trim() != '') {
			return error.message.trim()
		}
		if (typeof error.errMsg == 'string' && error.errMsg.trim() != '') {
			return error.errMsg.trim()
		}
	}
	return fallback
}

/** 合并组件基础请求参数与 beforeUpload 返回的单次覆盖参数 */
export function mergeUploadRequestOptions(
	base : VpUploadResolvedRequest,
	override : VpUploadRequestOverride | null | undefined
) : VpUploadResolvedRequest {
	const mergedHeader : Record<string, any> = { ...(base.header != null ? base.header : {}) }
	const mergedFormData : Record<string, any> = { ...(base.formData != null ? base.formData : {}) }
	if (override == null || typeof override != 'object') {
		return {
			action: base.action,
			name: base.name,
			header: mergedHeader,
			formData: mergedFormData,
			timeout: base.timeout,
			filePath: base.filePath
		}
	}
	if (override.header != null && typeof override.header == 'object') {
		const keys = Object.keys(override.header)
		for (let i = 0; i < keys.length; i++) {
			mergedHeader[keys[i]] = override.header[keys[i]]
		}
	}
	if (override.formData != null && typeof override.formData == 'object') {
		const keys = Object.keys(override.formData)
		for (let i = 0; i < keys.length; i++) {
			mergedFormData[keys[i]] = override.formData[keys[i]]
		}
	}
	const timeout = typeof override.timeout == 'number' && isFinite(override.timeout) && override.timeout > 0
		? override.timeout
		: base.timeout
	return {
		action: typeof override.action == 'string' && override.action != '' ? override.action : base.action,
		name: typeof override.name == 'string' && override.name != '' ? override.name : base.name,
		header: mergedHeader,
		formData: mergedFormData,
		timeout,
		filePath: typeof override.filePath == 'string' && override.filePath != '' ? override.filePath : base.filePath
	}
}

/** 解析自定义上传器返回的结果为规范的 { url, response } */
export function resolveCustomUploadOutcome(
	result : VpUploadCustomUploadResult,
	urlKey : string = 'url'
) : { url : string; response : string } {
	if (result == null) {
		return { url: '', response: '' }
	}
	if (typeof result == 'string') {
		const parsed = parseUploadUrl(result, urlKey)
		return {
			url: parsed != '' ? parsed : result,
			response: result
		}
	}
	if (typeof result == 'object') {
		const rawResp = (result as any).response
		let responseText = ''
		if (typeof rawResp == 'string') {
			responseText = rawResp
		} else if (rawResp != null) {
			try {
				responseText = JSON.stringify(rawResp)
			} catch (_e) {
				responseText = String(rawResp)
			}
		}
		const explicitUrl = typeof (result as any).url == 'string' ? (result as any).url : ''
		const derivedUrl = explicitUrl != '' ? explicitUrl : (responseText != '' ? parseUploadUrl(responseText, urlKey) : '')
		return {
			url: derivedUrl,
			response: responseText != '' ? responseText : derivedUrl
		}
	}
	return { url: '', response: '' }
}

/** 执行入列前校验 / 转换钩子（beforeRead），支持同步或异步 Promise */
export async function runUploadBeforeRead(
	hook : VpUploadBeforeRead | null | undefined,
	file : VpUploadFile,
	detail : VpUploadBeforeReadDetail
) : Promise<{ accepted : boolean; file : VpUploadFile; reason : string }> {
	if (typeof hook != 'function') {
		return { accepted: true, file, reason: '' }
	}
	try {
		const result = await hook(file, detail)
		if (result === false) {
			return { accepted: false, file, reason: file.name }
		}
		if (result != null && typeof result == 'object') {
			const merged : VpUploadFile = {
				...file,
				...(result as Partial<VpUploadFile>),
				key: file.key
			}
			if (merged.name == '') {
				merged.name = fileNameFromPath(merged.path)
			}
			if (merged.fileType == 'image' && merged.thumb == '') {
				merged.thumb = merged.path
			}
			return { accepted: true, file: merged, reason: '' }
		}
		return { accepted: true, file, reason: '' }
	} catch (err) {
		return {
			accepted: false,
			file,
			reason: extractUploadErrorMessage(err, file.name)
		}
	}
}

/** 执行单文件上传前校验 / 改参钩子（beforeUpload），支持同步或异步 Promise */
export async function runUploadBeforeUpload(
	hook : VpUploadBeforeUpload | null | undefined,
	file : VpUploadFile
) : Promise<{ proceed : boolean; failed : boolean; errorMessage : string; override : VpUploadRequestOverride | null }> {
	if (typeof hook != 'function') {
		return { proceed: true, failed: false, errorMessage: '', override: null }
	}
	try {
		const result = await hook(file)
		if (result === false) {
			return { proceed: false, failed: false, errorMessage: '', override: null }
		}
		if (result != null && typeof result == 'object') {
			return { proceed: true, failed: false, errorMessage: '', override: result as VpUploadRequestOverride }
		}
		return { proceed: true, failed: false, errorMessage: '', override: null }
	} catch (err) {
		return {
			proceed: false,
			failed: true,
			errorMessage: extractUploadErrorMessage(err, ''),
			override: null
		}
	}
}

/** 执行删除前确认钩子（beforeDelete），支持同步或异步 Promise */
export async function runUploadBeforeDelete(
	hook : VpUploadBeforeDelete | null | undefined,
	file : VpUploadFile,
	index : number
) : Promise<boolean> {
	if (typeof hook != 'function') {
		return true
	}
	try {
		const result = await hook(file, index)
		return result !== false
	} catch (_err) {
		return false
	}
}
