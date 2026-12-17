#!/usr/bin/env node
/**
 * 请求模块回归测试
 *
 *   node tools/verify-request.mjs
 *
 * 做法：借 docs/node_modules 里的 esbuild 把 utils/request/index.ts 打成 CJS，
 * 再在 Node 里注入一个假的 uni.request 跑断言。不需要装 typescript，也不依赖 HBuilderX。
 *
 * 覆盖的是纯逻辑与链路语义：配置合并、URL / params、默认 transform、错误模型、
 * 中断生命周期、新增的几条护栏告警。真机上的原生差异（证书、chunk 头、cookie 共享）
 * 仍需在 App 上验，这里测不到。
 */

import { createRequire } from 'node:module'
import { mkdtempSync, existsSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')
const sourceEntry = join(root, 'uni_modules/vapor-ui/utils/request/index.ts')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-request] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)

const outDir = mkdtempSync(join(tmpdir(), 'vapor-request-test-'))
const cleanupOutDir = () => {
	try {
		rmSync(outDir, { recursive: true, force: true })
	} catch {}
}
process.on('exit', cleanupOutDir)
const outFile = join(outDir, 'request.cjs')

esbuild.buildSync({
	entryPoints: [sourceEntry],
	bundle: true,
	platform: 'node',
	format: 'cjs',
	target: 'node18',
	logLevel: 'warning',
	outfile: outFile
})

const req = require(outFile)

// ============ 假的 uni.request ============

let captured = null
let lastTask = null
let requestCount = 0
let downloadCaptured = null
let uploadCaptured = null
let lastTransferTask = null

function createTask() {
	return {
		abortCalls: 0,
		chunkListener: null,
		headersListener: null,
		abort() {
			this.abortCalls++
			if (captured != null && captured.fail != null) captured.fail({ errCode: 600003, errMsg: 'abort' })
			if (captured != null && captured.complete != null) captured.complete({})
		},
		onChunkReceived(listener) {
			this.chunkListener = listener
			return 1
		},
		onHeadersReceived(listener) {
			this.headersListener = listener
			return 2
		}
	}
}

function createTransferTask() {
	return {
		abortCalls: 0,
		progressListener: null,
		abort() {
			this.abortCalls++
		},
		onProgressUpdate(listener) {
			this.progressListener = listener
			return 1
		}
	}
}

globalThis.uni = {
	request(options) {
		captured = options
		requestCount++
		const task = createTask()
		lastTask = task
		return task
	},
	downloadFile(options) {
		downloadCaptured = options
		const task = createTransferTask()
		lastTransferTask = task
		return task
	},
	uploadFile(options) {
		uploadCaptured = options
		const task = createTransferTask()
		lastTransferTask = task
		return task
	}
}

/** 等 dispatchRequest 真正调用 uni.request（它在微任务里跑） */
function tick() {
	return new Promise(function(resolve) {
		setTimeout(resolve, 0)
	})
}

/** 模拟一次完整响应：success 之后紧跟 complete */
function respond(body, status, header) {
	const options = captured
	setTimeout(function() {
		if (options == null) return
		if (options.success != null) {
			options.success({
				data: body,
				statusCode: status != null ? status : 200,
				header: header != null ? header : { 'content-type': 'application/json' },
				cookies: ['sid=1']
			})
		}
		if (options.complete != null) options.complete({})
	}, 0)
}

// ============ 断言与日志捕获 ============

const assert = {
	ok(value, message) {
		if (!value) throw new Error(message)
	},
	eq(actual, expected, message) {
		if (actual !== expected) {
			throw new Error(message + '：期望 ' + JSON.stringify(expected) + '，实际 ' + JSON.stringify(actual))
		}
	}
}

const logs = { warn: [], error: [] }
const realWarn = console.warn
const realError = console.error

function captureLogs() {
	logs.warn = []
	logs.error = []
	console.warn = function(message) {
		logs.warn.push(String(message))
	}
	console.error = function(message) {
		logs.error.push(String(message))
	}
}

function restoreLogs() {
	console.warn = realWarn
	console.error = realError
}

function hasLog(list, keyword) {
	for (let i = 0; i < list.length; i++) {
		if (list[i].indexOf(keyword) >= 0) return true
	}
	return false
}

const tests = []
function test(name, fn) {
	tests.push({ name: name, fn: fn })
}

// ============ 纯函数：URL / params / header / transform ============

test('buildURL：baseURL 拼接、数组、Date、空值跳过、hash 留在末尾', function() {
	const url = req.buildURL({
		baseURL: 'https://a.test/v1/',
		url: '/u#h',
		params: { p: 1, ids: [1, 2], at: new Date(Date.UTC(2026, 0, 2)), none: null }
	})
	assert.eq(url, 'https://a.test/v1/u?p=1&ids[]=1&ids[]=2&at=2026-01-02T00%3A00%3A00.000Z#h', 'URL 不一致')
})

test('buildURL：绝对地址不拼 baseURL（ws: / data: / http）', function() {
	assert.eq(req.buildURL({ baseURL: 'https://a.test', url: 'ws://b.test/x' }), 'ws://b.test/x', 'ws 被拼了 baseURL')
	assert.eq(req.buildURL({ baseURL: 'https://a.test', url: 'data:text/plain,x' }), 'data:text/plain,x', 'data 被拼了 baseURL')
	assert.eq(req.buildURL({ baseURL: 'https://a.test', url: 'http://b.test/x' }), 'http://b.test/x', 'http 被拼了 baseURL')
	assert.eq(req.buildURL({ baseURL: 'https://a.test', url: 'a/b:c' }), 'https://a.test/a/b:c', '相对路径里的冒号被误判为协议')
})

test('buildURL：已有 ? 或 & 时用正确的连接符', function() {
	assert.eq(req.buildURL({ url: '/x?a=1', params: { b: 2 } }), '/x?a=1&b=2', '已有参数时连接符错')
	assert.eq(req.buildURL({ url: '/x?', params: { b: 2 } }), '/x?b=2', '问号结尾时连接符错')
})

test('serializeFormData：数组按重复 key 展开，值做 encode', function() {
	assert.eq(req.serializeFormData({ ids: [1, 2], q: 'a b' }), 'ids=1&ids=2&q=a%20b', '表单序列化错')
})

test('defaultTransformRequest：对象转 JSON 并补 Content-Type', function() {
	const headers = {}
	assert.eq(req.defaultTransformRequest({ a: 1 }, headers), '{"a":1}', 'JSON 序列化错')
	assert.eq(req.getHeader(headers, 'content-type'), 'application/json;charset=utf-8', 'Content-Type 没补上')
})

test('defaultTransformRequest：form-urlencoded 走编码而不是 JSON', function() {
	const headers = { 'Content-Type': 'application/x-www-form-urlencoded' }
	assert.eq(req.defaultTransformRequest({ a: 'x y', b: '1&2' }, headers), 'a=x%20y&b=1%262', '表单没编码')
	assert.eq(req.getHeader(headers, 'Content-Type'), 'application/x-www-form-urlencoded', '用户设的 Content-Type 被改写')
})

test('defaultTransformRequest：字符串 / 二进制原样透传', function() {
	assert.eq(req.defaultTransformRequest('raw', {}), 'raw', '字符串被二次序列化')
	const buffer = new ArrayBuffer(4)
	assert.eq(req.defaultTransformRequest(buffer, {}), buffer, 'ArrayBuffer 被序列化')
})

test('mergeHeaders：同名 header 忽略大小写合并，后者覆盖', function() {
	const merged = req.mergeHeaders({ 'content-type': 'a', 'X-Id': 1 }, { 'Content-Type': 'b' })
	const keys = Object.keys(merged)
	assert.eq(keys.length, 2, '同名 header 未合并')
	assert.eq(merged['content-type'], 'b', '覆盖值不对')
	assert.eq(merged['X-Id'], 1, '数字值被丢弃')
})

test('normalizeHeaderValues：值统一转字符串，null 丢弃', function() {
	const normalized = req.normalizeHeaderValues({ a: 1, b: true, c: null })
	assert.eq(normalized.a, '1', '数字未转字符串')
	assert.eq(normalized.b, 'true', '布尔未转字符串')
	assert.eq(Object.keys(normalized).length, 2, 'null 值未丢弃')
})

test('getStatusText：对齐官方状态码表', function() {
	assert.eq(req.getStatusText(204), 'No Content', '204 缺')
	assert.eq(req.getStatusText(418), "I'm a teapot", '418 缺')
	assert.eq(req.getStatusText(422), 'Unprocessable Entity', '422 缺')
	assert.eq(req.getStatusText(507), 'Insufficient Storage', '507 未按正确定义')
	assert.eq(req.getStatusText(511), 'Network Authentication Required', '511 缺')
	assert.eq(req.getStatusText(599), '', '未知状态码应返回空串')
})

// ============ 配置合并的空值语义 ============

test('mergeConfig：params / data 显式 null 能覆盖 base', function() {
	const merged = req.mergeConfig(
		{ params: { a: 1 }, data: { b: 2 } },
		{ params: null, data: null }
	)
	assert.eq(merged.params, null, 'params: null 没生效')
	assert.eq(merged.data, null, 'data: null 没生效')
})

test('mergeConfig：描述性字段的 null 回退到 base', function() {
	const merged = req.mergeConfig({ timeout: 3000, dataType: 'text' }, { timeout: null, dataType: null })
	assert.eq(merged.timeout, 3000, 'timeout: null 不该抹掉默认值')
	assert.eq(merged.dataType, 'text', 'dataType: null 不该抹掉默认值')
})

test('mergeConfig：自定义字段（loading / meta）原样透传', function() {
	const merged = req.mergeConfig({}, { url: '/x', loading: true, meta: { from: 'demo' } })
	assert.eq(merged.loading, true, 'loading 被丢弃')
	assert.eq(merged.meta.from, 'demo', 'meta 被丢弃')
})

test('mergeConfig：transform 数组做拷贝，实例之间不共享', function() {
	const first = req.mergeConfig({}, { transformRequest: [req.defaultTransformRequest] })
	first.transformRequest.push(function(data) {
		return data
	})
	const second = req.mergeConfig({}, { transformRequest: [req.defaultTransformRequest] })
	assert.eq(second.transformRequest.length, 1, 'transform 数组被共享了')
})

// ============ 完整请求链路 ============

test('POST：对象体转 JSON 字符串、method 大写、响应结构完整', async function() {
	const http = req.createRequest({ baseURL: 'https://a.test' })
	const promise = http.post('/api/echo', { a: 1 })
	await tick()

	assert.eq(captured.url, 'https://a.test/api/echo', 'URL 不对')
	assert.eq(captured.method, 'POST', 'method 不对')
	assert.eq(captured.data, '{"a":1}', 'data 没转成 JSON 字符串')
	assert.eq(captured.header['Content-Type'], 'application/json;charset=utf-8', 'Content-Type 不对')
	assert.eq(captured.dataType, 'json', 'dataType 默认值不对')
	assert.eq(captured.timeout, 60000, 'timeout 默认值不对')

	respond('{"ok":true}')
	const res = await promise
	assert.eq(res.status, 200, 'status 不对')
	assert.eq(res.statusText, 'OK', 'statusText 不对')
	assert.eq(res.data, '{"ok":true}', 'data 不对')
	assert.eq(res.cookies[0], 'sid=1', 'cookies 没透出')
	assert.eq(res.config.url, '/api/echo', 'config 没回填')
})

test('GET：params 拼到 URL，data 不参与', async function() {
	const http = req.createRequest({ baseURL: 'https://a.test' })
	const promise = http.get('/api/users', { params: { page: 2 } })
	await tick()
	assert.eq(captured.url, 'https://a.test/api/users?page=2', 'URL 不对')
	assert.ok(captured.data == null, 'GET 不该带 data')
	assert.ok(!('responseType' in captured), '未传可选字段不应写入 null 键')
	respond('[]')
	await promise
})

test('非 2xx：reject 成 RequestError 并带 response', async function() {
	const http = req.createRequest()
	const promise = http.get('/api/missing')
	await tick()
	respond('{"msg":"no"}', 404)

	let error = null
	try {
		await promise
	} catch (e) {
		error = e
	}
	assert.ok(error != null, '404 应该 reject')
	assert.ok(req.isRequestError(error), '错误类型不对')
	assert.eq(error.code, 'HTTP_STATUS_404', 'code 不对')
	assert.eq(error.status, 404, 'status 不对')
	assert.eq(error.response.statusText, 'Not Found', 'statusText 不对')
	assert.eq(error.response.data, '{"msg":"no"}', 'response 没带上')
})

test('validateStatus: null 表示不校验状态码', async function() {
	const http = req.createRequest({ validateStatus: null })
	const promise = http.get('/api/missing')
	await tick()
	respond('oops', 500)
	const res = await promise
	assert.eq(res.status, 500, '500 应该 resolve')
})

test('网络错误：错误码映射成中文文案', async function() {
	const http = req.createRequest()
	const promise = http.get('/api/x')
	await tick()
	captured.fail({ errCode: 600003, errMsg: 'network interrupted error' })
	let error = null
	try {
		await promise
	} catch (e) {
		error = e
	}
	assert.eq(error.message, '网络中断', '中文文案没生效')
	assert.eq(error.code, '600003', 'code 不对')
})

test('网络错误：未收录的 errCode 回退 errMsg', async function() {
	const http = req.createRequest()
	const promise = http.get('/api/x')
	await tick()
	captured.fail({ errCode: 1234, errMsg: 'boom' })
	let error = null
	try {
		await promise
	} catch (e) {
		error = e
	}
	assert.eq(error.message, 'boom', 'errMsg 没用上')
	assert.eq(error.code, '1234', 'code 不对')
})

test('拦截器：请求后加先执行，响应先加先执行', async function() {
	const http = req.createRequest()
	const order = []
	http.interceptors.request.use(function(config) {
		order.push('req-1')
		return config
	})
	http.interceptors.request.use(function(config) {
		order.push('req-2')
		return config
	})
	http.interceptors.response.use(function(res) {
		order.push('res-1')
		return res
	})
	http.interceptors.response.use(function(res) {
		order.push('res-2')
		return res
	})

	const promise = http.get('/api/x')
	await tick()
	respond('{}')
	await promise
	assert.eq(order.join(','), 'req-2,req-1,res-1,res-2', '拦截器顺序不对')
})

test('拦截器：可以补出 url，INVALID_URL 也能流过 rejected 分支', async function() {
	const http = req.createRequest()
	http.interceptors.request.use(function(config) {
		config.url = '/filled'
		return config
	})
	const promise = http.get('')
	await tick()
	assert.eq(captured.url, '/filled', '拦截器补的 url 没生效')
	respond('{}')
	await promise

	const http2 = req.createRequest({ transformRequest: null })
	let rejected = 0
	http2.interceptors.response.use(function(res) {
		return res
	}, function(error) {
		rejected++
		return Promise.reject(error)
	})
	let error = null
	try {
		await http2.request({ url: '' })
	} catch (e) {
		error = e
	}
	assert.eq(error.code, 'INVALID_URL', 'code 不对')
	assert.eq(rejected, 1, 'INVALID_URL 绕过了响应拦截器')
})

// ============ 中断 ============

test('abort()：立即 reject，只 abort 原生 Task 一次', async function() {
	const http = req.createRequest()
	const promise = http.get('/api/slow')
	await tick()
	const task = promise.getTask()
	assert.ok(task != null, 'dispatch 后应能拿到 Task')

	promise.abort('页面主动中断')
	let error = null
	try {
		await promise
	} catch (e) {
		error = e
	}
	assert.ok(req.isAbortError(error), 'isAbortError 判不出来')
	assert.eq(error.message, '页面主动中断', '自定义中断原因没带上')
	assert.eq(error.config.url, '/api/slow', 'error.config 没带上')
	assert.eq(task.abortCalls, 1, '原生 abort 调用次数不对')

	promise.abort()
	assert.eq(task.abortCalls, 1, '重复 abort 又碰了一次原生 Task')
})

test('中断令牌：已中断的令牌不发起请求，但错误仍过响应拦截器', async function() {
	const http = req.createRequest()
	let rejected = 0
	http.interceptors.response.use(function(res) {
		return res
	}, function(error) {
		rejected++
		return Promise.reject(error)
	})

	const source = req.createAbortSource()
	source.abort('提前取消')
	const before = requestCount

	let error = null
	try {
		await http.get('/api/x', { abortToken: source.token })
	} catch (e) {
		error = e
	}
	assert.eq(requestCount, before, '已中断的请求不该发起')
	assert.eq(error.code, 'ERR_ABORTED', 'code 不对')
	assert.eq(rejected, 1, '中断错误绕过了响应拦截器')
})

test('中断令牌：一次令牌复用到多个请求，结算后自动解绑', async function() {
	const source = req.createAbortSource()
	const rawToken = source.token
	let subscribed = 0
	const token = {
		promise: rawToken.promise,
		reason: null,
		subscribe(listener) {
			subscribed++
			const off = rawToken.subscribe(listener)
			return function() {
				subscribed--
				off()
			}
		}
	}

	const http = req.createRequest()
	const first = http.get('/api/1', { abortToken: token })
	await tick()
	respond('{}')
	await first
	assert.eq(subscribed, 0, '请求结算后没有解绑令牌监听')

	const second = http.get('/api/2', { abortToken: token })
	await tick()
	respond('{}')
	await second
	assert.eq(subscribed, 0, '第二个请求结算后没有解绑')
})

// ============ 护栏告警 ============

test('method：任意大小写可用，TRACE 回退 GET 并告警', async function() {
	const http = req.createRequest()
	const promise = http.request({ url: '/api/x', method: 'PoSt' })
	await tick()
	assert.eq(captured.method, 'POST', '大小写归一失败')
	respond('{}')
	await promise

	const trace = http.request({ url: '/api/x', method: 'TRACE' })
	await tick()
	assert.eq(captured.method, 'GET', 'TRACE 应回退 GET')
	assert.ok(hasLog(logs.error, 'TRACE'), 'TRACE 没有告警')
	respond('{}')
	await trace
})

test('GET 带 data 会告警', async function() {
	const http = req.createRequest()
	const promise = http.request({ url: '/api/x', method: 'get', data: { a: 1 } })
	await tick()
	assert.ok(hasLog(logs.warn, '不应携带 data'), '没有提示改用 params')
	respond('{}')
	await promise
})

test('enableChunked：未设 responseType 时告警，设了就不告警', async function() {
	const http = req.createRequest()
	const bad = http.request({
		url: '/api/stream',
		method: 'post',
		data: 'x',
		enableChunked: true,
		onChunkReceived: function() {}
	})
	await tick()
	assert.ok(hasLog(logs.warn, 'responseType'), '缺少 responseType 提示')

	logs.warn = []
	captured.success({ data: '', statusCode: 200, header: {}, cookies: [] })
	captured.complete({})
	await bad

	const good = http.request({
		url: '/api/stream',
		method: 'post',
		data: 'x',
		enableChunked: true,
		responseType: 'arraybuffer',
		onChunkReceived: function() {}
	})
	await tick()
	assert.eq(captured.enableChunked, true, 'enableChunked 没传给 uni.request')
	assert.ok(lastTask.chunkListener != null, 'chunk 回调没注册')
	assert.ok(!hasLog(logs.warn, 'responseType'), '已设 arraybuffer 不该告警')
	respond('', 200)
	await good
})

test('getTask 生命周期：发起前 null → 请求中 Task → 结束后 null', async function() {
	const http = req.createRequest()
	const promise = http.get('/api/x')
	assert.eq(promise.getTask(), null, '发起前应为 null')
	await tick()
	assert.ok(promise.getTask() != null, '请求中应有 Task')
	respond('{}')
	await promise
	assert.eq(promise.getTask(), null, '结束后应释放 Task')
})

test('header 别名：合并进 headers，同层以 headers 为准并提示一次', async function() {
	const http = req.createRequest({ baseURL: 'https://a.test' })
	const promise = http.post('/api/x', { a: 1 }, {
		header: { 'X-Alias': 'yes', 'X-Dup': 'alias' },
		headers: { 'X-Dup': 'real' }
	})
	await tick()
	assert.eq(captured.header['X-Alias'], 'yes', 'header 别名没有被合并')
	assert.eq(captured.header['X-Dup'], 'real', '同层应优先用 headers')
	assert.ok(hasLog(logs.warn, 'headers'), '用了 header 别名却没提示')
	respond('{}')
	await promise
})

test('header 别名：create 默认配置同样生效，且不再重复提示', async function() {
	const http = req.createRequest({ baseURL: 'https://a.test', header: { 'X-Init': 'init' } })
	const promise = http.get('/api/x')
	await tick()
	assert.eq(captured.header['X-Init'], 'init', 'create 默认配置里的别名没生效')
	assert.eq(logs.warn.length, 0, '别名提示应该只出现一次')
	respond('{}')
	await promise
})

test('Content-Type 回写：response.config / error.config 都能看到真正发出的头', async function() {
	const http = req.createRequest({ baseURL: 'https://a.test' })

	const okPromise = http.post('/api/x', { a: 1 })
	await tick()
	respond('{"ok":true}')
	const res = await okPromise
	assert.eq(res.config.headers['Content-Type'], 'application/json;charset=utf-8', 'response.config.headers 缺 Content-Type')
	assert.eq(http.defaults.headers['Content-Type'], undefined, '实例 defaults.headers 被污染了')

	const badPromise = http.post('/api/bad', { a: 1 })
	await tick()
	respond('boom', 500)
	let error = null
	try {
		await badPromise
	} catch (e) {
		error = e
	}
	assert.ok(error != null, '500 应该 reject')
	assert.eq(error.config.headers['Content-Type'], 'application/json;charset=utf-8', 'error.config.headers 缺 Content-Type')

	// 自定义 transform 补的头同样要回写
	const custom = req.createRequest({
		baseURL: 'https://a.test',
		transformRequest: [function(data, headers) {
			headers['X-Trace'] = 'on'
			return data
		}]
	})
	const customPromise = custom.post('/api/y', 'raw')
	await tick()
	assert.eq(captured.header['X-Trace'], 'on', 'transform 补的头没发出去')
	respond('{}')
	const customRes = await customPromise
	assert.eq(customRes.config.headers['X-Trace'], 'on', 'transform 补的头没回写 config')
})

// ============ 下载 / 上传 ============

test('download：baseURL / params / 实例头 / 进度 / 响应结构', async function() {
	const http = req.createRequest({ baseURL: 'https://a.test', headers: { 'X-App': 'vp' } })
	let progress = null
	const promise = http.download('/files/a.pdf', {
		params: { v: 1 },
		onProgress: function(res) {
			progress = res
		}
	})
	await tick()

	assert.eq(downloadCaptured.url, 'https://a.test/files/a.pdf?v=1', 'URL 不对')
	assert.eq(downloadCaptured.header['X-App'], 'vp', '实例默认头没带上')
	assert.eq(downloadCaptured.timeout, 60000, 'timeout 未继承实例默认值')
	assert.ok(promise.getTask() != null, '发起后应能拿到 Task')

	lastTransferTask.progressListener({ progress: 42, totalBytesWritten: 42, totalBytesExpectedToWrite: 100 })
	assert.eq(progress.progress, 42, '进度百分比没映射')
	assert.eq(progress.totalBytesExpectedToWrite, 100, '下载进度字段名不对')

	downloadCaptured.success({ tempFilePath: '/tmp/a.pdf', statusCode: 200, filePath: '/sdcard/a.pdf' })
	downloadCaptured.complete({})
	const res = await promise
	assert.eq(res.tempFilePath, '/tmp/a.pdf', 'tempFilePath 不对')
	assert.eq(res.filePath, '/sdcard/a.pdf', 'filePath 不对')
	assert.eq(res.statusText, 'OK', 'statusText 不对')
	assert.eq(promise.getTask(), null, '结束后应释放 Task')
})

test('download：非 2xx 按 HTTP_STATUS_xxx 拒绝', async function() {
	const http = req.createRequest()
	const promise = http.download('/files/missing')
	await tick()
	downloadCaptured.success({ tempFilePath: '/tmp/missing', statusCode: 404 })
	downloadCaptured.complete({})

	let error = null
	try {
		await promise
	} catch (e) {
		error = e
	}
	assert.ok(req.isRequestError(error), '应 reject RequestError')
	assert.eq(error.code, 'HTTP_STATUS_404', 'code 不对')
	assert.eq(error.status, 404, 'error.status 应取到 HTTP 状态码')
	assert.eq(error.response.status, 404, 'error.response 没带上')
	assert.eq(error.response.statusText, 'Not Found', 'statusText 不对')
})

test('download：abortToken 与请求模块同样生效', async function() {
	const http = req.createRequest()
	const source = req.createAbortSource()
	const promise = http.download({ url: '/files/big.zip', abortToken: source.token })
	await tick()
	const task = promise.getTask()
	source.abort('令牌取消下载')

	let error = null
	try {
		await promise
	} catch (e) {
		error = e
	}
	assert.ok(req.isAbortError(error), '令牌中断没生效')
	assert.eq(error.message, '令牌取消下载', '自定义中断原因没带上')
	assert.eq(task.abortCalls, 1, '原生 abort 调用次数不对')
})

test('download：abort() 立即拒绝并只中断一次原生 Task', async function() {
	const http = req.createRequest()
	const promise = http.download('/files/big.zip')
	await tick()
	const task = promise.getTask()
	promise.abort('取消下载')

	let error = null
	try {
		await promise
	} catch (e) {
		error = e
	}
	assert.ok(req.isAbortError(error), 'isAbortError 判不出来')
	assert.eq(error.message, '取消下载', '自定义中断原因没带上')
	assert.eq(error.config.url, '/files/big.zip', 'error.config 没带上')
	assert.eq(task.abortCalls, 1, '原生 abort 调用次数不对')

	promise.abort()
	assert.eq(task.abortCalls, 1, '重复 abort 又碰了一次原生 Task')
})

test('upload：filePath / name / formData 归一 / 进度 / 响应结构', async function() {
	const http = req.createRequest({ baseURL: 'https://a.test', headers: { 'X-App': 'vp' } })
	let progress = null
	const promise = http.upload({
		url: '/upload',
		filePath: '/tmp/a.png',
		name: 'file',
		formData: { user: 'test', count: 1 },
		onProgress: function(res) {
			progress = res
		}
	})
	await tick()

	assert.eq(uploadCaptured.url, 'https://a.test/upload', 'URL 不对')
	assert.eq(uploadCaptured.filePath, '/tmp/a.png', 'filePath 不对')
	assert.eq(uploadCaptured.name, 'file', 'name 不对')
	assert.eq(uploadCaptured.header['X-App'], 'vp', '实例默认头没带上')
	assert.eq(uploadCaptured.formData.count, '1', 'formData 数字没转字符串')

	lastTransferTask.progressListener({ progress: 50, totalBytesSent: 5, totalBytesExpectedToSend: 10 })
	assert.eq(progress.totalBytesExpectedToSend, 10, '上传进度字段名不对')

	uploadCaptured.success({ data: '{"ok":true}', statusCode: 200 })
	uploadCaptured.complete({})
	const res = await promise
	assert.eq(res.data, '{"ok":true}', 'data 应为原始字符串')
	assert.eq(res.status, 200, 'status 不对')
	assert.eq(res.statusText, 'OK', 'statusText 不对')
})

test('upload：abort() 立即拒绝并只中断一次原生 Task', async function() {
	const http = req.createRequest()
	const promise = http.upload({ url: '/upload', filePath: '/tmp/big.bin', name: 'file' })
	await tick()
	const task = promise.getTask()
	promise.abort('取消上传')

	let error = null
	try {
		await promise
	} catch (e) {
		error = e
	}
	assert.ok(req.isAbortError(error), 'isAbortError 判不出来')
	assert.eq(error.message, '取消上传', '自定义中断原因没带上')
	assert.eq(task.abortCalls, 1, '原生 abort 调用次数不对')

	promise.abort()
	assert.eq(task.abortCalls, 1, '重复 abort 又碰了一次原生 Task')
})

test('upload：网络失败复用错误码中文映射', async function() {
	const http = req.createRequest()
	const promise = http.upload({ url: '/upload', filePath: '/tmp/a.png' })
	await tick()
	uploadCaptured.fail({ errCode: 600003, errMsg: 'network interrupted error' })
	uploadCaptured.complete({})

	let error = null
	try {
		await promise
	} catch (e) {
		error = e
	}
	assert.eq(error.message, '网络中断', '中文文案没生效')
	assert.eq(error.code, '600003', 'code 不对')
})

test('transfer：download / upload 手动 abort() 后释放 abortToken 监听', async function() {
	const http = req.createRequest()
	const dlSource = req.createAbortSource()
	const dlPromise = http.download({ url: '/files/a.zip', abortToken: dlSource.token })
	await tick()
	dlPromise.abort('手动取消下载')
	try { await dlPromise } catch {}
	// 再次触发令牌 abort 不应重复影响已结束的任务，且无未捕获异常
	dlSource.abort('后续令牌通知')

	const ulSource = req.createAbortSource()
	const ulPromise = http.upload({ url: '/upload', filePath: '/tmp/a.bin', abortToken: ulSource.token })
	await tick()
	ulPromise.abort('手动取消上传')
	try { await ulPromise } catch {}
	ulSource.abort('后续令牌通知')
})

test('JSON 请求体含 byteLength 属性时不应被误判为二进制', async function() {
	const http = req.createRequest()
	const promise = http.post('/meta', { name: 'doc.pdf', byteLength: 1024 })
	await tick()
	assert.eq(typeof captured.data, 'string', '含 byteLength 的普通对象仍应序列化为 JSON 字符串')
	assert.eq(captured.data, JSON.stringify({ name: 'doc.pdf', byteLength: 1024 }), 'JSON 内容不对')
	captured.success({ data: { ok: true }, statusCode: 200, header: {} })
	captured.complete({})
	await promise
})

test('配置合并：自定义扩展字段为 undefined 时不应覆盖默认值', async function() {
	const http = req.createRequest({ customFlag: true })
	const promise = http.get('/ping', { customFlag: undefined })
	await tick()
	captured.success({ data: { ok: true }, statusCode: 200, header: {} })
	captured.complete({})
	const res = await promise
	assert.eq(res.config.customFlag, true, 'undefined 扩展字段不应覆盖实例默认扩展字段')
})

test('拦截器与空参：请求拦截器 fulfilled 为 null 及 http.get() 无参调用安全', async function() {
	const http = req.createRequest({ baseURL: 'https://a.test' })
	http.interceptors.request.use(null, (err) => Promise.reject(err))
	// 1. 正常带 url 的请求经过 fulfilled: null 拦截器应正常放行
	const okPromise = http.get('/ping')
	await tick()
	assert.eq(captured.url, 'https://a.test/ping', 'fulfilled 为 null 时应透传 config')
	captured.success({ data: { ok: true }, statusCode: 200, header: {} })
	captured.complete({})
	const res = await okPromise
	assert.eq(res.status, 200, '响应状态应正常')

	// 2. http.get() 无参调用不应抛同步 TypeError，应以 INVALID_URL 异步拒绝
	let emptyErr = null
	try {
		await http.get()
	} catch (e) {
		emptyErr = e
	}
	assert.ok(req.isRequestError(emptyErr) && emptyErr.code === 'INVALID_URL', '无参调用应安全拒绝为 INVALID_URL')
})

// ============ 执行 ============

let passed = 0
const failures = []

for (const item of tests) {
	captureLogs()
	try {
		await item.fn()
		passed++
		console.log('  \u2713 ' + item.name)
	} catch (error) {
		failures.push({ name: item.name, error: error })
		console.log('  \u2717 ' + item.name + '\n      ' + (error != null && error.message != null ? error.message : String(error)))
	} finally {
		restoreLogs()
		captured = null
		lastTask = null
		downloadCaptured = null
		uploadCaptured = null
		lastTransferTask = null
	}
}

cleanupOutDir()

console.log('\n' + passed + ' / ' + tests.length + ' passed')
if (failures.length > 0) {
	process.exitCode = 1
}
