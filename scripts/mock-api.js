/**
 * 本地测试接口（零依赖，Node.js ≥ 16）
 *
 * 启动：
 *   node scripts/mock-api.js              # 默认监听 0.0.0.0:3000，真机可访问
 *   PORT=8080 node scripts/mock-api.js    # 自定义端口
 *   HOST=127.0.0.1 node scripts/mock-api.js  # 只允许本机访问
 *
 * 说明：
 *   - 所有响应统一包一层 { code, message, data }，code = 0 表示业务成功；
 *   - /api/upload 接收 multipart 并在 data.url 里返回一个演示地址，供 vp-upload 解析；
 *     加 ?fail=once 让同名文件首次上传返回 500、再次上传成功（演示失败→重试→成功）；
 *     加 ?fail=always 让所有上传都返回 500（演示持续失败）；
 *   - /api/echo 会原样回显请求头与请求体，用于验证全局拦截器是否生效；
 *   - 已开启 CORS，允许 Authorization / X-Request-Id / X-Token 等自定义头；
 *   - 监听 0.0.0.0 是为了让同 Wi-Fi 的手机/模拟器能访问，启动时会打印可用的局域网地址。
 */

const http = require('http')
const os = require('os')

const PORT = Number(process.env.PORT || 3000)
const HOST = process.env.HOST || '0.0.0.0'

const USERS = [
	{ id: 1, name: 'vapor', role: 'admin' },
	{ id: 2, name: 'uni-app x', role: 'user' },
	{ id: 3, name: 'demo', role: 'user' }
]

/** 分页演示：总条数与标题池 */
const PAGE_TITLES = ['需求评审', '接口联调', '缺陷修复', '版本发布', '数据核对', '方案讨论', '代码评审', '用户反馈']
/** 按 type 维度给出不同总量：供 tab 切换分页、空态演示使用 */
const PAGE_TYPES = [
	{ key: 'all', name: '全部', total: 68 },
	{ key: 'todo', name: '待处理', total: 24 },
	{ key: 'done', name: '已完成', total: 9 },
	{ key: 'empty', name: '空数据', total: 0 }
]
/** fail=once 只让第 3 页失败一次，重试后放行 */
let failedPageOnce = false

/** 统一的业务响应 */
function ok(res, data, extraHeader) {
	send(res, 200, { code: 0, message: 'ok', data }, extraHeader)
}

function fail(res, status, code, message) {
	send(res, status, { code, message, data: null })
}

function send(res, status, body, extraHeader) {
	if (extraHeader != null) {
		for (const key in extraHeader) {
			res.setHeader(key, extraHeader[key])
		}
	}
	res.writeHead(status, {
		'Content-Type': 'application/json; charset=utf-8'
	})
	res.end(JSON.stringify(body))
}

/** 读取请求体（JSON 或纯文本） */
function readBody(req) {
	return new Promise((resolve) => {
		const chunks = []
		let size = 0
		req.on('data', (chunk) => {
			size += chunk.length
			if (size <= 1024 * 1024) chunks.push(chunk)
		})
		req.on('end', () => {
			const text = Buffer.concat(chunks).toString('utf8')
			if (text == '') {
				resolve(null)
				return
			}
			try {
				resolve(JSON.parse(text))
			} catch (e) {
				resolve(text)
			}
		})
	})
}

/**
 * 慢速读取请求体：每收到一块就暂停 delay 毫秒再继续
 *
 * 依赖 TCP 背压让客户端发送变慢，从而在 uni.uploadFile 的进度回调里看到过程；
 * 小文件可能被系统缓冲区一次性收完，进度依旧很快，属于正常现象。
 */
function readThrottledBody(req, delay) {
	return new Promise((resolve) => {
		const chunks = []
		req.on('data', (chunk) => {
			chunks.push(chunk)
			if (delay <= 0) return
			req.pause()
			setTimeout(() => req.resume(), delay)
		})
		req.on('end', () => resolve(Buffer.concat(chunks)))
	})
}

/**
 * 最小 multipart 解析（零依赖）
 *
 * 只取字段名 / 文件名 / 文件字节数，够演示上传链路即可；正式项目请用 busboy 等库。
 */
function parseMultipart(buffer, contentType) {
	const match = /boundary=(?:"([^"]+)"|([^;]+))/i.exec(contentType || '')
	if (match == null) return { fields: {}, files: [] }
	const boundary = '--' + (match[1] != null ? match[1] : match[2])
	const parts = buffer.toString('latin1').split(boundary)
	const fields = {}
	const files = []
	for (let i = 0; i < parts.length; i++) {
		const part = parts[i]
		if (part.trim() == '' || part.trim() == '--') continue
		const headerEnd = part.indexOf('\r\n\r\n')
		if (headerEnd < 0) continue
		const headerText = part.slice(0, headerEnd)
		let content = part.slice(headerEnd + 4).replace(/\r\n$/, '')
		const nameMatch = /name="([^"]*)"/i.exec(headerText)
		const fileMatch = /filename="([^"]*)"/i.exec(headerText)
		const name = nameMatch != null ? nameMatch[1] : ''
		if (fileMatch != null) {
			files.push({ field: name, filename: fileMatch[1], size: Buffer.byteLength(content, 'latin1') })
		} else {
			fields[name] = content
		}
	}
	return { fields: fields, files: files }
}

/**
 * 生成一个演示用的远端地址：组件从 { code, data: { url } } 里取它写入文件项。
 * 不真正落盘，仅用于演示响应解析；用请求自带的 Host 保证真机也能指向本机服务。
 */
function uploadedFileUrl(req, files) {
	const host = req.headers.host || ('127.0.0.1:' + PORT)
	const name = files.length > 0 && files[0].filename != '' ? files[0].filename : 'upload.bin'
	return 'http://' + host + '/uploads/' + Date.now() + '-' + encodeURIComponent(name)
}

/** 查询参数转整数并夹在 [min, max]，非法值取默认值 */
function clampInt(value, fallback, min, max) {
	if (value == null || value === '') return fallback
	const number = Number(value)
	if (!Number.isFinite(number)) return fallback
	return Math.min(Math.max(Math.floor(number), min), max)
}

/** 解析 URL 上的查询参数 */
function parseQuery(url) {
	const query = {}
	const index = url.indexOf('?')
	if (index < 0) return query
	const search = url.slice(index + 1)
	const pairs = search.split('&')
	for (let i = 0; i < pairs.length; i++) {
		if (pairs[i] == '') continue
		const eq = pairs[i].indexOf('=')
		const key = eq < 0 ? pairs[i] : pairs[i].slice(0, eq)
		const value = eq < 0 ? '' : pairs[i].slice(eq + 1)
		try {
			query[decodeURIComponent(key)] = decodeURIComponent(value)
		} catch (e) {
			query[key] = value
		}
	}
	return query
}

/** fail=once 用文件名做 key：同名文件第一次上传失败，重试时放行 */
const failedOnce = new Set()

const server = http.createServer(async (req, res) => {
	const rawUrl = req.url || '/'
	const url = new URL(rawUrl, 'http://' + HOST + ':' + PORT)
	const pathname = url.pathname
	const query = parseQuery(rawUrl)

	// CORS：uni.request 在 Web / 浏览器预览时也会走预检
	res.setHeader('Access-Control-Allow-Origin', '*')
	res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,HEAD,OPTIONS')
	res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization,X-Request-Id,X-Token,X-Client')
	res.setHeader('Access-Control-Expose-Headers', 'X-Server-Time')
	res.setHeader('X-Server-Time', String(Date.now()))

	if (req.method == 'OPTIONS') {
		res.writeHead(204)
		res.end()
		return
	}

	// 上传诊断：把「连接是否建立」和「body 是否传完」分开记录。
	// 之前只在 readBody 之后打印日志，App 端 body 卡住时看起来像请求根本没到。
	if (pathname == '/api/upload') {
		const from = req.socket.remoteAddress || '?'
		const declared = req.headers['content-length']
		const began = Date.now()
		let got = 0
		console.log('[IN  ] ' + req.method + ' ' + rawUrl + '  from=' + from
			+ '  len=' + (declared == null ? 'chunked' : String(declared)))
		req.on('data', (chunk) => { got += chunk.length })
		req.on('end', () => {
			console.log('[END ] ' + rawUrl + '  from=' + from + '  got=' + got + 'B  ' + (Date.now() - began) + 'ms')
		})
		req.on('close', () => {
			if (!req.complete) {
				console.log('[DROP] ' + rawUrl + '  from=' + from + '  got=' + got + 'B  ' + (Date.now() - began) + 'ms  （body 未传完连接就断了）')
			}
		})
	}

	// 上传：必须在 readBody 之前消费请求流，multipart 不能按 JSON 读；delay 控制弱网节奏
	if (pathname == '/api/upload' && req.method == 'POST') {
		const delay = clampInt(query.delay, 300, 0, 3000)
		const raw = await readThrottledBody(req, delay)
		const contentType = req.headers['content-type'] || ''
		const parsed = parseMultipart(raw, contentType)
		const time = new Date().toISOString()
		// 带上来源 IP：真机调试时能一眼看出请求是从哪台设备来的，
		// 没看到这一行就说明请求根本没到达电脑（网络可达性问题）
		const from = req.socket.remoteAddress || '?'
		console.log('[' + time + '] POST /api/upload  from=' + from + '  bytes=' + raw.length + '  files=' + parsed.files.length)
		// 失败演示：once 让同名文件首次失败、重试成功；always 始终失败
		// 组件按 statusCode 判定失败，所以这里用真实 HTTP 500 而不是业务码
		const failMode = query.fail
		if (failMode == 'always' || failMode == 'once') {
			const name = parsed.files[0] ? parsed.files[0].filename : ''
			const shouldFail = failMode == 'always' || !failedOnce.has(name)
			if (failMode == 'once') {
				failedOnce.add(name)
			}
			if (shouldFail) {
				fail(res, 500, 500, '模拟上传失败（' + (failMode == 'always' ? 'always' : 'once') + '）')
				return
			}
		}
		ok(res, {
			url: uploadedFileUrl(req, parsed.files),
			receivedBytes: raw.length,
			contentType: contentType,
			fields: parsed.fields,
			files: parsed.files
		})
		return
	}

	// 下载：分块慢速返回，方便在 App 上看到下载进度（chunks / delay / chunkSize 可调）
	if (pathname == '/api/download' && req.method == 'GET') {
		const name = query.name != null && query.name != '' ? String(query.name) : 'vapor-demo'
		const chunks = clampInt(query.chunks, 50, 1, 500)
		const delay = clampInt(query.delay, 250, 0, 3000)
		const chunkSize = clampInt(query.chunkSize, 4096, 256, 65536)
		const line = 'vapor-ui download demo / ' + name + ' / ' + new Date().toISOString() + '\n'
		let unit = line
		while (unit.length < chunkSize) unit += line
		const chunk = Buffer.from(unit.slice(0, chunkSize), 'utf8')
		res.writeHead(200, {
			'Content-Type': 'text/plain; charset=utf-8',
			'Content-Disposition': 'attachment; filename="' + name + '.txt"',
			// 必须给总长度：uni.downloadFile 的进度百分比按已收字节 / 总字节计算
			'Content-Length': chunk.length * chunks
		})
		let sent = 0
		const timer = setInterval(() => {
			if (res.writableEnded || res.destroyed) {
				clearInterval(timer)
				return
			}
			res.write(chunk)
			sent++
			if (sent >= chunks) {
				clearInterval(timer)
				res.end()
			}
		}, delay)
		return
	}

	const body = await readBody(req)
	const time = new Date().toISOString()
	console.log('[' + time + '] ' + req.method + ' ' + rawUrl + '  authorization=' + (req.headers.authorization ? 'yes' : 'no'))

	// 简单健康检查
	if (pathname == '/api/hello' && req.method == 'GET') {
		ok(res, { message: 'Hello from vapor-ui mock api', now: time })
		return
	}

	// 手机自测页：真机连不上时，用手机浏览器打开这个地址，
	// 能打开说明手机到电脑的链路没问题，打不开就是网络隔离 / 不同网段。
	if (pathname == '/' && req.method == 'GET') {
		const origin = req.socket.remoteAddress || '?'
		const html = `<!DOCTYPE html>
<html lang="zh-CN"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>vapor mock api · 手机自测</title>
<style>
body{font-family:system-ui,-apple-system,"PingFang SC",sans-serif;margin:0;padding:20px;line-height:1.7;background:#f7f8fa;color:#1f2329}
h1{font-size:18px;margin:0 0 4px}
.sub{color:#8a9099;font-size:13px;margin-bottom:16px}
.card{background:#fff;border-radius:12px;padding:14px 16px;margin-bottom:14px;box-shadow:0 1px 3px rgba(0,0,0,.06)}
.row{display:flex;justify-content:space-between;font-size:14px;padding:4px 0;gap:12px}
.row span:last-child{text-align:right;word-break:break-all}
.k{color:#8a9099}
.ok{color:#12a150;font-weight:600}
.bad{color:#e5484d;font-weight:600}
button{width:100%;padding:12px;font-size:15px;border:0;border-radius:10px;background:#1664ff;color:#fff;margin-top:10px}
button:disabled{background:#c7cdd6}
pre{background:#f2f4f7;border-radius:8px;padding:10px;font-size:12px;white-space:pre-wrap;word-break:break-all;margin:10px 0 0;min-height:20px}
.tip{font-size:12px;color:#8a9099;margin-top:8px}
</style></head><body>
<h1>手机已连上电脑 ✅</h1>
<div class="sub">手机能打开这个页面，说明到电脑 ${PORT} 端口的 HTTP 链路是通的</div>
<div class="card">
<div class="row"><span class="k">来源 IP</span><span>${origin}</span></div>
<div class="row"><span class="k">服务端口</span><span>${PORT}</span></div>
<div class="row"><span class="k">接口连通</span><span id="ping" class="k">检测中…</span></div>
</div>
<div class="card">
<div style="font-size:14px;font-weight:600;margin-bottom:8px">上传接口自测</div>
<input id="file" type="file" style="width:100%;font-size:14px">
<button id="go">用浏览器上传试试</button>
<pre id="out">选一个文件后点上面的按钮</pre>
<div class="tip">这段测试走浏览器自己的网络栈。它能上传成功，就说明网络和接口都没问题，问题在 App 侧；它也失败，那就是网络隔离。</div>
</div>
<script>
var pingEl = document.getElementById("ping");
var t0 = Date.now();
fetch("/api/hello").then(function (r) { return r.json(); }).then(function () {
  pingEl.textContent = "正常 (" + (Date.now() - t0) + "ms)";
  pingEl.className = "ok";
}).catch(function (e) {
  pingEl.textContent = "失败：" + e.message;
  pingEl.className = "bad";
});
var out = document.getElementById("out");
document.getElementById("go").onclick = function () {
  var input = document.getElementById("file");
  if (!input.files || input.files.length === 0) {
    out.textContent = "先选一个文件";
    return;
  }
  var file = input.files[0];
  var fd = new FormData();
  fd.append("file", file, file.name);
  var btn = this;
  btn.disabled = true;
  btn.textContent = "上传中…";
  var start = Date.now();
  fetch("/api/upload", { method: "POST", body: fd }).then(function (r) {
    return r.text().then(function (text) {
      return { status: r.status, text: text };
    });
  }).then(function (res) {
    out.textContent = "HTTP " + res.status + " · " + (Date.now() - start) + "ms · " + file.size + " 字节\n" + res.text;
    btn.disabled = false;
    btn.textContent = "再传一次";
  }).catch(function (e) {
    out.textContent = "失败：" + e.message + "\n网络层就没通，检查手机是否和电脑同一 Wi-Fi / 是否开了 VPN / 路由是否开了设备隔离";
    btn.disabled = false;
    btn.textContent = "重试";
  });
};
</script>
</body></html>`
		res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
		res.end(html)
		return
	}

	// 回显：验证请求拦截器注入的 header / query / body
	if (pathname == '/api/echo') {
		ok(res, {
			method: req.method,
			url: rawUrl,
			query: query,
			headers: req.headers,
			body: body
		})
		return
	}

	// 分页列表：供 vp-page-list 演示真实网络请求
	//   page 从 1 开始，size 默认 20；type 区分数据源（all / todo / done / empty），缺省 all 共 68 条
	//   delay 控制响应耗时（演示 loading 态），fail=once 让第 3 页首次返回 HTTP 500（演示重试），
	//   fail=first 让第 1 页始终返回 HTTP 500（演示首屏加载失败的默认样式）
	if (pathname == '/api/page-list' && req.method == 'GET') {
		const page = clampInt(query.page, 1, 1, 9999)
		const size = clampInt(query.size, 20, 1, 100)
		const delay = clampInt(query.delay, 300, 0, 3000)
		const failMode = query.fail
		let type = PAGE_TYPES[0]
		for (let i = 0; i < PAGE_TYPES.length; i++) {
			if (PAGE_TYPES[i].key == query.type) type = PAGE_TYPES[i]
		}
		const total = type.total
		// fail=once：只让第 3 页第一次失败，点重试后放行
		if (failMode == 'once' && page == 3 && !failedPageOnce) {
			failedPageOnce = true
			setTimeout(() => fail(res, 500, 500, '模拟分页请求失败'), delay)
			return
		}
		// fail=first：第 1 页始终失败，用于演示首屏加载失败的默认样式（下拉刷新 / 点重试仍是失败）
		if (failMode == 'first' && page == 1) {
			setTimeout(() => fail(res, 500, 500, '模拟首屏加载失败'), delay)
			return
		}
		const start = (page - 1) * size
		const end = Math.min(start + size, total)
		const list = []
		for (let i = start; i < end; i++) {
			const prefix = type.key == 'all' ? '' : '[' + type.name + '] '
			list.push({
				id: type.key + '-' + (i + 1),
				title: prefix + '第 ' + (i + 1) + ' 条 · ' + PAGE_TITLES[i % PAGE_TITLES.length],
				desc: '这是服务端返回的第 ' + (i + 1) + ' 条数据，用于演示下拉刷新与上滑加载的衔接效果。',
				time: '2026-12-' + (i % 28 + 1 < 10 ? '0' : '') + (i % 28 + 1)
			})
		}
		setTimeout(() => {
			if (res.writableEnded || res.destroyed) return
			// 同时返回 total 与 hasMore，组件按 total 判断更准
			ok(res, { page, size, total, hasMore: end < total, list })
		}, delay)
		return
	}

	// 列表：配合 baseURL + params 演示
	if (pathname == '/api/users' && req.method == 'GET') {
		let list = USERS
		if (query.keyword != null && query.keyword != '') {
			const keyword = String(query.keyword)
			list = USERS.filter((item) => item.name.indexOf(keyword) >= 0)
		}
		ok(res, { total: list.length, list }, { 'X-Server-Time': String(Date.now()) })
		return
	}

	// 登录：返回 token，供全局请求拦截器自动注入
	if (pathname == '/api/login' && req.method == 'POST') {
		const data = body != null && typeof body == 'object' ? body : {}
		if (data.username == '' || data.password == '') {
			fail(res, 200, 1001, '用户名或密码不能为空')
			return
		}
		ok(res, {
			token: 'mock-token-' + Date.now(),
			user: { username: data.username || 'vapor', nickname: '演示用户' }
		})
		return
	}

	// 慢接口：验证 abort()
	if (pathname == '/api/slow') {
		const ms = query.ms != null ? Math.min(Number(query.ms) || 3000, 10000) : 3000
		setTimeout(() => {
			if (res.writableEnded || res.destroyed) return
			ok(res, { waited: ms, message: '慢请求完成' })
		}, ms)
		return
	}

	// HTTP 错误：验证默认 validateStatus（非 2xx 走 reject）
	if (pathname == '/api/error/404') {
		fail(res, 404, 404, '资源不存在')
		return
	}
	if (pathname == '/api/error/500') {
		fail(res, 500, 500, '服务端异常')
		return
	}

	// 业务错误：HTTP 200 但 code != 0，由二次封装的响应拦截器拦截
	if (pathname == '/api/error/business') {
		fail(res, 200, 4001, '业务校验失败：演示业务码错误')
		return
	}

	fail(res, 404, 404, 'Not Found: ' + pathname)
})

server.listen(PORT, HOST, () => {
	console.log('mock api listening on http://' + HOST + ':' + PORT)
	console.log('本机：      http://127.0.0.1:' + PORT + '/api/hello')
	const lanList = lanAddresses()
	for (let i = 0; i < lanList.length; i++) {
		console.log('局域网(' + lanList[i].name + ')：http://' + lanList[i].address + ':' + PORT + '/api/hello')
	}
	if (lanList.length == 0) {
		console.log('没找到局域网地址，真机调试请确认电脑已连 Wi-Fi / 网线')
	}
	console.log('真机/模拟器把 baseURL 换成上面任一局域网地址（手机与电脑要同一 Wi-Fi）')
	console.log('上传失败演示：/api/upload?fail=once  /api/upload?fail=always')
	console.log('endpoints: /api/hello  /api/echo  /api/users  /api/login  /api/slow  /api/download  /api/upload  /api/page-list  /api/error/404  /api/error/500  /api/error/business')
	console.log('分页失败演示：/api/page-list?fail=once  （第 3 页首次 500，重试成功）')
})

/**
 * 列出可用的局域网 IPv4 地址，供真机调试使用。
 * 跳过代理软件的虚拟网卡（Clash 的 198.18.0.0/16 fake-ip 池、
 * 以及 169.254 链路本地地址），这些地址手机物理上访问不到。
 */
function lanAddresses() {
	const result = []
	const ifaces = os.networkInterfaces()
	for (const name in ifaces) {
		const items = ifaces[name]
		if (items == null) continue
		for (let i = 0; i < items.length; i++) {
			const item = items[i]
			if (item.family != 'IPv4' || item.internal) continue
			if (isUnreachableFromPhone(item.address)) continue
			result.push({ name: name, address: item.address })
		}
	}
	return result
}

/** 真机连不上的地址段：198.18/15 代理 fake-ip、169.254 链路本地 */
function isUnreachableFromPhone(address) {
	if (address.indexOf('198.18.') == 0 || address.indexOf('198.19.') == 0) return true
	if (address.indexOf('169.254.') == 0) return true
	return false
}

function shutdown() {
	server.close(() => process.exit(0))
}
process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
