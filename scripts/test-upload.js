/**
 * vp-upload 上传链路自测（零依赖，Node.js >= 16）
 *
 * 用法：
 *   node scripts/test-upload.js
 *       自带一个本地上传服务，跑完全部用例后自动退出；退出码 0 表示全通过。
 *   node scripts/test-upload.js --url=http://127.0.0.1:3000/api/upload
 *       只测已有服务（例如 scripts/mock-api.js）的连通性与响应解析，跑单个用例。
 *   node scripts/test-upload.js --file=/path/to/a.png --url=...
 *       用真实文件作为上传内容；不传则用内存构造的 256KB 样例数据。
 *
 * 覆盖点对应 vp-upload.uvue 的上传约定：
 *   - multipart 字段名与 formData 是否按 uni.uploadFile 的语义送出
 *   - 响应解析：{ url } / { data: { url } } / 纯文本 URL / JSON 无 url
 *   - HTTP 4xx/5xx 在 uni.uploadFile 里也走 success，组件按 statusCode 判失败
 *   - onProgressUpdate 的进度序列
 *   - abort 中断后不得误判成功
 */
'use strict'

const http = require('http')
const fs = require('fs')

const args = process.argv.slice(2)
function arg(name, fallback) {
	const prefix = '--' + name + '='
	const hit = args.find((item) => item.startsWith(prefix))
	return hit != null ? hit.slice(prefix.length) : fallback
}
const externalUrl = arg('url', '')
const filePath = arg('file', '')

let pass = 0
let fail = 0
function check(name, ok, detail) {
	if (ok) {
		pass++
		console.log('  PASS  ' + name)
	} else {
		fail++
		console.log('  FAIL  ' + name + (detail != '' && detail != null ? '  → ' + detail : ''))
	}
}

/** 与 uni_modules/vapor-ui/utils/upload.ts 的 fileExtOf / mediaTypeOf 口径一致 */
const IMAGE_EXTS = ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp', 'svg', 'heic', 'avif', 'tif', 'tiff']
const VIDEO_EXTS = ['mp4', 'mov', 'm4v', 'avi', 'mkv', 'webm', 'flv', 'wmv', '3gp']
const AUDIO_EXTS = ['mp3', 'wav', 'aac', 'm4a', 'flac', 'ogg', 'wma']
function fileExtOf(nameOrPath) {
	const text = nameOrPath == null ? '' : nameOrPath
	const clean = text.split('?')[0].split('#')[0]
	const slash = Math.max(clean.lastIndexOf('/'), clean.lastIndexOf('\\'))
	const name = slash >= 0 ? clean.substring(slash + 1) : clean
	const dot = name.lastIndexOf('.')
	return dot < 0 || dot == name.length - 1 ? '' : name.substring(dot + 1).toLowerCase()
}
function mediaTypeOf(nameOrPath, fallback) {
	const ext = fileExtOf(nameOrPath)
	let result = ''
	if (ext != '') {
		if (IMAGE_EXTS.indexOf(ext) >= 0) result = 'image'
		else if (VIDEO_EXTS.indexOf(ext) >= 0) result = 'video'
		else if (AUDIO_EXTS.indexOf(ext) >= 0) result = 'audio'
	}
	return result != '' ? result : (fallback == '' ? 'file' : fallback)
}

/** 与 uni_modules/vapor-ui/utils/upload.ts 的 parseUploadUrl 口径一致 */
function parseUploadUrl(data, urlKey) {
	const text = data == null ? '' : data
	if (text == '') return ''
	let isJSON = false
	try {
		const parsed = JSON.parse(text)
		isJSON = true
		if (parsed != null && typeof parsed == 'object') {
			const hit = parsed[urlKey]
			if (hit != null && String(hit) != '') return String(hit)
			const wrapped = parsed['data']
			if (wrapped != null && typeof wrapped == 'object') {
				const inner = wrapped[urlKey]
				if (inner != null && String(inner) != '') return String(inner)
			}
		}
	} catch (e) {
		// 非 JSON 响应按纯文本 URL 处理
	}
	return isJSON ? '' : text
}

/** 组件对 uni.uploadFile success 回调的判定：先看 statusCode，再解析 url */
function judgeSuccess(result, urlKey) {
	if (result.error) return { ok: false, reason: 'request error: ' + result.error }
	const status = result.statusCode
	if (status != 0 && (status < 200 || status >= 300)) {
		return { ok: false, reason: 'HTTP ' + status }
	}
	return { ok: true, url: parseUploadUrl(result.data, urlKey) }
}

function buildMultipart(fields, fileField, fileData, fileName, boundary) {
	const parts = []
	const names = Object.keys(fields)
	for (let i = 0; i < names.length; i++) {
		parts.push(Buffer.from(
			'--' + boundary + '\r\n' +
			'Content-Disposition: form-data; name="' + names[i] + '"\r\n\r\n' +
			String(fields[names[i]]) + '\r\n', 'utf8'))
	}
	parts.push(Buffer.from(
		'--' + boundary + '\r\n' +
		'Content-Disposition: form-data; name="' + fileField + '"; filename="' + fileName + '"\r\n' +
		'Content-Type: application/octet-stream\r\n\r\n', 'utf8'))
	parts.push(fileData)
	parts.push(Buffer.from('\r\n--' + boundary + '--\r\n', 'utf8'))
	return Buffer.concat(parts)
}

/** 最小 multipart 解析，只取字段与文件信息，够断言透传即可 */
function parseMultipart(buffer, contentType) {
	const match = /boundary=(?:"([^"]+)"|([^;]+))/i.exec(contentType || '')
	const fields = {}
	const files = []
	if (match == null) return { fields, files }
	const boundary = '--' + (match[1] != null ? match[1] : match[2])
	const parts = buffer.toString('latin1').split(boundary)
	for (let i = 0; i < parts.length; i++) {
		const part = parts[i]
		if (part.trim() == '' || part.trim() == '--') continue
		const headerEnd = part.indexOf('\r\n\r\n')
		if (headerEnd < 0) continue
		const headerText = part.slice(0, headerEnd)
		const content = part.slice(headerEnd + 4).replace(/\r\n$/, '')
		const nameMatch = /name="([^"]*)"/i.exec(headerText)
		const fileMatch = /filename="([^"]*)"/i.exec(headerText)
		const name = nameMatch != null ? nameMatch[1] : ''
		if (fileMatch != null) {
			files.push({ field: name, filename: fileMatch[1], size: Buffer.byteLength(content, 'latin1') })
		} else {
			fields[name] = content
		}
	}
	return { fields, files }
}

/** 自带上传服务：mode 控制响应形态，delay 控制每块读取间隔（用于进度与中断） */
function createServer() {
	return http.createServer((req, res) => {
		const url = new URL(req.url || '/', 'http://127.0.0.1')
		if (url.pathname != '/api/upload') {
			res.writeHead(404)
			res.end()
			return
		}
		const mode = url.searchParams.get('mode') || 'none'
		const delay = Number(url.searchParams.get('delay') || 0)
		const chunks = []
		let aborted = false
		req.on('aborted', () => { aborted = true })
		req.on('data', (chunk) => {
			chunks.push(chunk)
			if (delay > 0) {
				req.pause()
				setTimeout(() => req.resume(), delay)
			}
		})
		req.on('end', () => {
			if (aborted) return
			const raw = Buffer.concat(chunks)
			const contentType = req.headers['content-type'] || ''
			const parsed = parseMultipart(raw, contentType)
			const send = (status, body, type) => {
				res.writeHead(status, {
					'Content-Type': type || 'application/json; charset=utf-8',
					'Access-Control-Allow-Origin': '*'
				})
				res.end(typeof body == 'string' ? body : JSON.stringify(body))
			}
			if (mode == 'slow') {
				// 请求体已收完但响应迟迟不回：模拟上传任务尚未结束，用来验证中断
				setTimeout(() => {
					if (res.writableEnded || res.destroyed) return
					send(200, { code: 0, message: 'slow ok' })
				}, 5000)
			} else if (mode == '500') {
				send(500, { message: 'server error' })
			} else if (mode == 'text') {
				send(200, 'https://cdn.example.com/raw.txt', 'text/plain; charset=utf-8')
			} else if (mode == 'url') {
				send(200, { url: 'https://cdn.example.com/a.png' })
			} else if (mode == 'wrapped') {
				send(200, { code: 0, data: { url: 'https://cdn.example.com/b.png' } })
			} else {
				// mock-api.js 的同款响应：没有 url 字段
				send(200, {
					code: 0,
					message: 'ok',
					data: {
						receivedBytes: raw.length,
						contentType,
						fields: parsed.fields,
						files: parsed.files,
						authorization: req.headers.authorization || ''
					}
				})
			}
		})
	})
}

/** 模拟 uni.uploadFile：分块写请求体以产生进度，可中断 */
function upload(url, options) {
	const body = options.body
	let abortFn = () => {}
	const promise = new Promise((resolve) => {
		const target = new URL(url)
		const headers = {
			'Content-Type': 'multipart/form-data; boundary=' + options.boundary,
			'Content-Length': body.length
		}
		const extra = options.header || {}
		for (const key in extra) headers[key] = extra[key]
		const req = http.request({
			hostname: target.hostname,
			port: target.port || 80,
			path: target.pathname + target.search,
			method: 'POST',
			headers
		}, (res) => {
			const chunks = []
			res.on('data', (chunk) => chunks.push(chunk))
			res.on('end', () => {
				resolve({ statusCode: res.statusCode, data: Buffer.concat(chunks).toString('utf8') })
			})
		})
		let settled = false
		const finish = (value) => {
			if (settled) return
			settled = true
			resolve(value)
		}
		req.on('error', (error) => finish({ error: error.message }))
		req.on('close', () => {
			if (!settled) finish({ error: 'connection closed before response' })
		})
		if (options.timeout > 0) {
			req.setTimeout(options.timeout, () => req.destroy(new Error('timeout')))
		}
		let offset = 0
		const chunkSize = 16 * 1024
		const pump = () => {
			if (settled) return
			if (offset >= body.length) {
				req.end()
				return
			}
			const end = Math.min(offset + chunkSize, body.length)
			const writable = req.write(body.subarray(offset, end))
			offset = end
			if (options.onProgress) options.onProgress(Math.round(offset * 100 / body.length))
			if (writable) setImmediate(pump)
			else req.once('drain', pump)
		}
		abortFn = () => {
			finish({ aborted: true })
			req.destroy()
		}
		pump()
	})
	return { promise, abort: () => abortFn() }
}

function sampleFile() {
	if (filePath != '') {
		const name = filePath.substring(Math.max(filePath.lastIndexOf('/'), filePath.lastIndexOf('\\')) + 1)
		return { data: fs.readFileSync(filePath), name }
	}
	// 构造一段有体积的数据，让进度回调有多帧
	return { data: Buffer.alloc(256 * 1024, 0x61), name: 'sample.png' }
}

async function main() {
	let baseUrl = externalUrl.replace(/\/$/, '')
	let server = null
	if (baseUrl == '') {
		server = createServer()
		await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
		const port = server.address().port
		baseUrl = 'http://127.0.0.1:' + port + '/api/upload'
		console.log('本地测试服务：' + baseUrl + '\n')
	} else {
		console.log('外部服务：' + baseUrl + '\n')
	}

	const sample = sampleFile()
	console.log('测试文件：' + sample.name + '，' + (sample.data.length / 1024).toFixed(1) + ' KB\n')

	if (externalUrl != '') {
		const result = await upload(baseUrl, {
			body: buildMultipart({ bucket: 'demo' }, 'file', sample.data, sample.name, '----vapor-upload-test'),
			boundary: '----vapor-upload-test',
			timeout: 30000
		}).promise
		const judged = judgeSuccess(result, 'url')
		console.log('statusCode: ' + result.statusCode)
		console.log('response:   ' + String(result.data).substring(0, 300))
		console.log('解析结果:   ' + JSON.stringify(judged))
		check('外部服务连通且响应成功', judged.ok, judged.reason != null ? judged.reason : '')
	} else {
		console.log('[0] 媒体类型判定（H5/小程序 chooseFile 的 type 不可靠，后缀优先）')
		const mediaCases = [
			['jpg + type=file → image', 'a.JPG', 'file', 'image'],
			['png + 空 type → image', 'a.png', '', 'image'],
			['mp4 + type=image → video', 'a.mp4', 'image', 'video'],
			['mp3 + type=file → audio', 'a.mp3', 'file', 'audio'],
			['content:// 无后缀 + type=image → image', 'content://media/123', 'image', 'image'],
			['无后缀 + 空 type → file', 'noext', '', 'file'],
			['pdf + type=file → file', 'a.pdf', 'file', 'file']
		]
		for (let i = 0; i < mediaCases.length; i++) {
			const got = mediaTypeOf(mediaCases[i][1], mediaCases[i][2])
			check(mediaCases[i][0], got == mediaCases[i][3], 'got=' + got)
		}
		console.log('')

		console.log('[1] 响应解析')
		const cases = [
			['{ url } 顶层字段', 'url', 'https://cdn.example.com/a.png'],
			['{ data: { url } } 包裹', 'wrapped', 'https://cdn.example.com/b.png'],
			['纯文本 URL', 'text', 'https://cdn.example.com/raw.txt']
		]
		for (let i = 0; i < cases.length; i++) {
			const result = await upload(baseUrl + '?mode=' + cases[i][1], {
				body: buildMultipart({}, 'file', sample.data, sample.name, '----vapor-upload-test'),
				boundary: '----vapor-upload-test',
				timeout: 30000
			}).promise
			const judged = judgeSuccess(result, 'url')
			check(cases[i][0], judged.ok && judged.url == cases[i][2], JSON.stringify(judged))
		}

		const noUrl = await upload(baseUrl, {
			body: buildMultipart({}, 'file', sample.data, sample.name, '----vapor-upload-test'),
			boundary: '----vapor-upload-test',
			timeout: 30000
		}).promise
		const noUrlJudged = judgeSuccess(noUrl, 'url')
		check('JSON 无 url 字段时留空、原始报文仍在 response',
			noUrlJudged.ok && noUrlJudged.url == '' && noUrl.data.indexOf('receivedBytes') >= 0,
			JSON.stringify(noUrlJudged))

		console.log('\n[2] 状态码与中断')
		const failed = await upload(baseUrl + '?mode=500', {
			body: buildMultipart({}, 'file', sample.data, sample.name, '----vapor-upload-test'),
			boundary: '----vapor-upload-test',
			timeout: 30000
		}).promise
		const failedJudged = judgeSuccess(failed, 'url')
		check('HTTP 500 判失败（uni.uploadFile 仍走 success）',
			!failedJudged.ok && failedJudged.reason == 'HTTP 500', JSON.stringify(failedJudged))

		const abortTask = upload(baseUrl + '?mode=slow', {
			body: buildMultipart({}, 'file', sample.data, sample.name, '----vapor-upload-test'),
			boundary: '----vapor-upload-test',
			timeout: 30000
		})
		setTimeout(() => abortTask.abort(), 300)
		const aborted = await abortTask.promise
		check('abort 后不误判成功', aborted.aborted == true, JSON.stringify(aborted))

		console.log('\n[3] 透传与进度')
		const progress = []
		const echoed = await upload(baseUrl, {
			body: buildMultipart({ bucket: 'demo', note: 'vapor' }, 'file', sample.data, sample.name, '----vapor-upload-test'),
			boundary: '----vapor-upload-test',
			header: { Authorization: 'Bearer test-token' },
			timeout: 30000,
			onProgress: (value) => progress.push(value)
		}).promise
		const echoedBody = JSON.parse(echoed.data)
		check('formData 透传',
			echoedBody.data.fields.bucket == 'demo' && echoedBody.data.fields.note == 'vapor',
			JSON.stringify(echoedBody.data.fields))
		check('header 透传', echoedBody.data.authorization == 'Bearer test-token', echoedBody.data.authorization)
		check('multipart 字段名与文件名',
			echoedBody.data.files.length == 1 && echoedBody.data.files[0].field == 'file' && echoedBody.data.files[0].filename == sample.name,
			JSON.stringify(echoedBody.data.files))
		let monotonic = progress.length > 1 && progress[0] >= 0
		for (let i = 1; i < progress.length; i++) {
			if (progress[i] < progress[i - 1]) monotonic = false
		}
		check('进度单调递增且到达 100',
			monotonic && progress[progress.length - 1] == 100,
			progress.join(','))
	}

	console.log('\n结果：' + pass + ' passed, ' + fail + ' failed')
	if (server != null) server.close()
	process.exitCode = fail > 0 ? 1 : 0
}

main().catch((error) => {
	console.error(error)
	process.exitCode = 1
})
