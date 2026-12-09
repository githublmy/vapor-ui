---
pageClass: has-phone-preview
---

# 网络请求 request

`request` 是 axios 形态的 `uni.request` 封装，面向 **uni-app x（蒸汽 / VDOM 模式）**，同样可用于 uni-app Vue3。它把回调接口变成 Promise，补上 `baseURL`、`params`、拦截器与中断能力，并处理掉几处官方行为里容易踩的坑：`data` 只接受字符串或二进制、非 2xx 仍然走 `success`、请求头字段名是单数 `header`。

实现位于 `uni_modules/vapor-ui/utils/request/`，按职责拆成 `types` / `validate` / `error` / `abort` / `interceptors` / `task` / `utils` / `request` / `transfer` / `index` 十个文件，底层不直接依赖 `uni.request` 的部分都可以单独测试。

## 特性

- **Promise 化**：`await http.get('/user')` 直接拿响应，不写 `success` / `fail`。
- **多实例**：`createRequest()` 或实例 `create()` 派生，`defaults` 与拦截器互不影响。
- **拦截器**：请求 / 响应双向，`use` / `eject` / `clear`，顺序与 axios 一致，支持返回 Promise。
- **默认只认 2xx**：其余 `reject`，可用 `validateStatus` 改成自定义口径。
- **可中断**：Promise 上带 `abort()` / `getTask()`，或 `createAbortSource()` 令牌，一个 token 可管多个请求。
- **文件传输**：`download()` / `upload()` 封装 `uni.downloadFile` / `uni.uploadFile`，同样支持进度、中断与实例配置。
- **数据转换**：普通对象自动转 JSON 并补 `Content-Type`，表单自动编码成 `k=v&k=v`。
- **统一错误**：`RequestError` 带 `code` / `status` / `response` / `config` / `cause`。

## 引入

::: code-group

```ts [TypeScript]
import { request, createRequest, isRequestError, isAbortError, createAbortSource } from '@/uni_modules/vapor-ui/utils'
```

```js [JavaScript]
import { request, createRequest, isRequestError, isAbortError, createAbortSource } from '@/uni_modules/vapor-ui/utils'
```

:::

> `request` 是已创建好的默认实例，`createRequest()` 用来建自己的实例。也可以只从请求模块导入：`@/uni_modules/vapor-ui/utils/request`。

<PhonePreview name="request" title="网络请求" path="pages/tool/request" />

## 快速开始

::: code-group

```ts [TypeScript]
import { createRequest } from '@/uni_modules/vapor-ui/utils'
import type { HttpClient, HttpResponse } from '@/uni_modules/vapor-ui/utils'

type User = { id : number, name : string, avatar : string }

const http : HttpClient = createRequest({
	baseURL: 'https://api.example.com',
	timeout: 15000,
	headers: { 'X-Client': 'vp-app' }
})

// 快捷方法：GET 参数用 params
const res = await http.get<User>('/user', { params: { id: 1 } })
console.log(res.data.name, res.status)

// POST：第二个参数是请求体
await http.post('/login', { username: 'admin', password: '123456' })

// 需要完整响应时直接用 request
const detail : HttpResponse<User> = await http.request({ url: '/user/1', method: 'get' })
```

```js [JavaScript]
import { createRequest } from '@/uni_modules/vapor-ui/utils'

const http = createRequest({
	baseURL: 'https://api.example.com',
	timeout: 15000,
	headers: { 'X-Client': 'vp-app' }
})

// 快捷方法：GET 参数用 params
const res = await http.get('/user', { params: { id: 1 } })
console.log(res.data.name, res.status)

// POST：第二个参数是请求体
await http.post('/login', { username: 'admin', password: '123456' })

// 需要完整响应时直接用 request
const detail = await http.request({ url: '/user/1', method: 'get' })
```

:::

## 请求方式

实例本身可调用，三种写法等价：

::: code-group

```ts [TypeScript]
// 1. 快捷方法
await http.get('/user', { params: { id: 1 } })

// 2. 实例当函数调用，传完整配置
await http({ method: 'get', url: '/user', params: { id: 1 } })

// 3. 快捷方法也接受对象
await http.post({ url: '/login', data: { username: 'a' }, params: { from: 'app' } })
```

```js [JavaScript]
// 1. 快捷方法
await http.get('/user', { params: { id: 1 } })

// 2. 实例当函数调用，传完整配置
await http({ method: 'get', url: '/user', params: { id: 1 } })

// 3. 快捷方法也接受对象
await http.post({ url: '/login', data: { username: 'a' }, params: { from: 'app' } })
```

:::

| 方法 | 签名 | 说明 |
| --- | --- | --- |
| `request` | `(config)` | 统一入口 |
| `get` / `delete` / `head` / `options` | `(url, config?)` 或 `(config)` | 无请求体 |
| `post` / `put` / `patch` | `(url, data?, config?)` 或 `(config, data?, config?)` | 有请求体 |
| `create` | `(config?)` | 基于当前 `defaults` 派生实例，拦截器不继承 |
| `all` / `spread` | `(promises)` / `(cb)` | `Promise.all` 及结果展开 |

> 对象入参时，**第二个参数永远是请求体**，配置放第三个参数。否则 body 里出现 `url` / `data` / `params` 这类键会被误当成配置，请求被静默改写。
>
> `method` 不区分大小写，但只有 GET / POST / PUT / PATCH / DELETE / HEAD / OPTIONS 七种；其它值（含 `TRACE` / `CONNECT`）会在控制台报错并回退 GET。

## 上传与下载

`uni.request` 只能收发内存数据，文件传输由 `uni.downloadFile` / `uni.uploadFile` 完成。本库把两者也 Promise 化，并复用实例的 `baseURL`、`params`、`headers`、`timeout`、`validateStatus` 与中断能力：

| 方法 | 签名 | 底层 API |
| --- | --- | --- |
| `download` | `(config)` 或 `(url, config?)` | `uni.downloadFile` |
| `upload` | `(config)` 或 `(url, config?)` | `uni.uploadFile` |

::: code-group

```ts [TypeScript]
// 下载：进度 + 取消
const task = http.download({
	url: '/files/report.pdf',
	params: { month: '2026-12' },
	filePath: '/storage/emulated/0/Download/report.pdf',
	onProgress: (res) => {
		console.log(res.progress, res.totalBytesWritten, res.totalBytesExpectedToWrite)
	}
})
// task.abort('用户取消')

const res = await task
console.log(res.tempFilePath, res.filePath, res.status)

// 上传：单文件
const uploaded = await http.upload({
	url: '/upload',
	filePath: '/tmp/avatar.png',
	name: 'file',
	formData: { userId: 1 }   // 值会统一转成字符串
})
console.log(JSON.parse(uploaded.data))

// 上传：多文件
await http.upload({
	url: '/upload/batch',
	files: [
		{ name: 'file1', uri: '/tmp/a.png' },
		{ name: 'file2', uri: '/tmp/b.png' }
	]
})
```

```js [JavaScript]
// 下载：进度 + 取消
const task = http.download({
	url: '/files/report.pdf',
	params: { month: '2026-12' },
	filePath: '/storage/emulated/0/Download/report.pdf',
	onProgress: (res) => {
		console.log(res.progress, res.totalBytesWritten, res.totalBytesExpectedToWrite)
	}
})
// task.abort('用户取消')

const res = await task
console.log(res.tempFilePath, res.filePath, res.status)

// 上传：单文件
const uploaded = await http.upload({
	url: '/upload',
	filePath: '/tmp/avatar.png',
	name: 'file',
	formData: { userId: 1 }   // 值会统一转成字符串
})
console.log(JSON.parse(uploaded.data))

// 上传：多文件
await http.upload({
	url: '/upload/batch',
	files: [
		{ name: 'file1', uri: '/tmp/a.png' },
		{ name: 'file2', uri: '/tmp/b.png' }
	]
})
```

:::

下载响应：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `tempFilePath` | `string` | 临时文件路径 |
| `filePath` | `string \| null` | 指定 `filePath` 下载时为本地路径，否则为 `null` |
| `status` / `statusText` | `number` / `string` | HTTP 状态码与文本 |
| `profile` | `any` | 性能调试信息，无则为 `null` |
| `config` | `object` | 本次下载最终配置 |

上传响应：`data`（服务端返回的**字符串**，需要 JSON 时自行 `JSON.parse`）、`status` / `statusText`、`profile`、`config`。

四个注意点：

1. 与请求一致，**默认只认 2xx**，其余以 `HTTP_STATUS_xxx` 拒绝；可用 `validateStatus` 放宽或传 `null` 关闭校验。非 2xx 时 `error.status` / `error.response.status` 同样能取到真实状态码。
2. `url` / `baseURL` / `params` / `headers` / `header` / `timeout` / `validateStatus` / `abortToken` 与请求模块同语义，均从实例 `defaults` 继承；超时沿用实例 `timeout`（库默认 60000）。
3. **拦截器只作用于 `uni.request`**，不参与上传 / 下载（axios 同样如此）。需要公共头时写进实例 `defaults.headers` 或单次 `headers`。
4. 请求专属字段（`method` / `data` / `transform*` / `dataType` / `responseType` / `onChunkReceived` 等）对上传 / 下载**不生效**，不要依赖它们处理文件内容。

## 请求配置

| 字段 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `url` | `string` | - | 相对路径或完整 URL；为空时以 `INVALID_URL` 拒绝 |
| `baseURL` | `string` | - | 仅在 `url` 非绝对地址时拼接，自动处理两侧斜杠 |
| `method` | `string` | `'GET'` | 大小写不敏感 |
| `data` | `any` | - | 请求体；GET / HEAD 请改用 `params` |
| `params` | `object \| null` | - | 查询参数，默认 `k=v&k=v`，数组用 `key[]=v` |
| `paramsSerializer` | `(params) => string` | - | 自定义序列化，返回值不带 `?` |
| `headers` | `object \| null` | `{}` | 请求头，合并大小写不敏感 |
| `header` | `object \| null` | - | `headers` 的别名，兼容官方写法 |
| `timeout` | `number` | `60000` | 超时毫秒数 |
| `dataType` | `string` | `'json'` | 响应解析方式；空响应体接口建议 `'text'` |
| `responseType` | `string` | - | 如 `'arraybuffer'` / `'text'` |
| `sslVerify` | `boolean` | - | 是否校验 HTTPS 证书 |
| `withCredentials` | `boolean` | - | 跨域是否携带凭证 |
| `firstIpv4` | `boolean` | - | iOS 是否优先使用 IPv4 |
| `enableChunked` | `boolean` | `false` | 开启分片响应 |
| `enableQuic` | `boolean` | - | 是否开启 QUIC / HTTP3 |
| `onChunkReceived` | `(res) => void` | - | 每收到一段 chunk 回调一次 |
| `onHeadersReceived` | `(res) => void` | - | 拿到响应头 / 状态码时回调一次 |
| `transformRequest` | `fn[] \| null` | 内置一个 | 请求数据转换，`null` / `[]` 关闭 |
| `transformResponse` | `fn[] \| null` | `[]` | 响应数据转换，`null` 关闭 |
| `validateStatus` | `(status) => boolean \| null` | 仅 2xx | 返回 `false` 按错误处理；`null` 不校验 |
| `abortToken` | `AbortToken \| null` | - | 中断令牌 |

## 响应结构

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `data` | `T` | 响应数据，已应用 `transformResponse` |
| `status` | `number` | HTTP 状态码 |
| `statusText` | `string` | 状态码文本（官方不返回，内置 100~511 对照表） |
| `headers` | `object` | 响应头 |
| `cookies` | `string[] \| null` | 服务端 cookies |
| `exception` / `profile` | `any` | 仅微信小程序有值，其它端为 `null` |
| `config` | `object` | 本次请求最终配置，可直接 `JSON.stringify` |

响应对象不含原生 Task，需要中断请用 Promise 上的 `abort()`。

## 请求拦截

拦截器挂在实例上，`use()` 返回 id，可用于 `eject()`。请求拦截器**后加先执行**，响应拦截器**先加先执行**，与 axios 一致。

### 请求拦截器：注入公共请求头

::: code-group

```ts [TypeScript]
import { createId } from '@/uni_modules/vapor-ui/utils'
import type { RequestConfig } from '@/uni_modules/vapor-ui/utils'

http.interceptors.request.use((config : RequestConfig) => {
	const headers = config.headers != null ? config.headers : {}

	// 链路追踪 id
	headers['X-Request-Id'] = createId('req-', 12)

	// token 统一从 storage 取，业务里不用每次手动带
	const token = uni.getStorageSync('token')
	if (token != null && token != '') {
		headers['Authorization'] = 'Bearer ' + String(token)
	}

	config.headers = headers
	return config
})
```

```js [JavaScript]
import { createId } from '@/uni_modules/vapor-ui/utils'

http.interceptors.request.use((config) => {
	const headers = config.headers != null ? config.headers : {}

	// 链路追踪 id
	headers['X-Request-Id'] = createId('req-', 12)

	// token 统一从 storage 取，业务里不用每次手动带
	const token = uni.getStorageSync('token')
	if (token != null && token != '') {
		headers['Authorization'] = 'Bearer ' + String(token)
	}

	config.headers = headers
	return config
})
```

:::

### 请求拦截器：异步处理（刷新 token）

拦截器可以返回 Promise，链上会自动等待：

::: code-group

```ts [TypeScript]
let refreshing : Promise<string> | null = null

function refreshToken() : Promise<string> {
	if (refreshing != null) return refreshing
	refreshing = http.post<{ token : string }>('/auth/refresh', { refreshToken: uni.getStorageSync('refreshToken') })
		.then((res) : string => {
			uni.setStorageSync('token', res.data.token)
			return res.data.token
		})
	return refreshing
}

http.interceptors.request.use((config : RequestConfig) => {
	const token = uni.getStorageSync('token')
	// 已过期：先刷新再继续，注意跳过 refresh 接口本身
	const url = config.url != null ? config.url : ''
	if (token == '' && url.indexOf('/auth/refresh') != 0) {
		return refreshToken().then((fresh : string) : RequestConfig => {
			const headers = config.headers != null ? config.headers : {}
			headers['Authorization'] = 'Bearer ' + fresh
			config.headers = headers
			return config
		})
	}
	return config
})
```

```js [JavaScript]
let refreshing = null

function refreshToken() {
	if (refreshing != null) return refreshing
	refreshing = http.post('/auth/refresh', { refreshToken: uni.getStorageSync('refreshToken') })
		.then((res) => {
			uni.setStorageSync('token', res.data.token)
			return res.data.token
		})
	return refreshing
}

http.interceptors.request.use((config) => {
	const token = uni.getStorageSync('token')
	const url = config.url != null ? config.url : ''
	if (token == '' && url.indexOf('/auth/refresh') != 0) {
		return refreshToken().then((fresh) => {
			const headers = config.headers != null ? config.headers : {}
			headers['Authorization'] = 'Bearer ' + fresh
			config.headers = headers
			return config
		})
	}
	return config
})
```

:::

### 响应拦截器：拆业务包 + 统一错误

后端约定 `{ code, message, data }`，`code === 0` 成功。拦截器里把业务错误转成 `reject`，并把 `data` 换成真正的业务数据：

::: code-group

```ts [TypeScript]
import { RequestError, isRequestError } from '@/uni_modules/vapor-ui/utils'
import type { HttpResponse } from '@/uni_modules/vapor-ui/utils'

type ApiResult<T = any> = { code : number, message : string, data : T }

http.interceptors.response.use(
	(response : HttpResponse) => {
		const body = response.data as ApiResult | null
		if (body != null && typeof body == 'object' && 'code' in body) {
			if (body.code != 0) {
				return Promise.reject(new RequestError(body.message, response.config, response, 'BUSINESS_' + body.code))
			}
			// 直接换成业务数据，页面里拿到的就是 data
			response.data = body.data
		}
		return response
	},
	(error : any) => {
		if (isRequestError(error)) {
			if (error.status == 401) {
				uni.removeStorageSync('token')
				uni.reLaunch({ url: '/pages/login/login' })
			} else {
				uni.showToast({ title: error.message, icon: 'none' })
			}
		}
		return Promise.reject(error)
	}
)
```

```js [JavaScript]
import { RequestError, isRequestError } from '@/uni_modules/vapor-ui/utils'

http.interceptors.response.use(
	(response) => {
		const body = response.data
		if (body != null && typeof body == 'object' && 'code' in body) {
			if (body.code != 0) {
				return Promise.reject(new RequestError(body.message, response.config, response, 'BUSINESS_' + body.code))
			}
			response.data = body.data
		}
		return response
	},
	(error) => {
		if (isRequestError(error)) {
			if (error.status == 401) {
				uni.removeStorageSync('token')
				uni.reLaunch({ url: '/pages/login/login' })
			} else {
				uni.showToast({ title: error.message, icon: 'none' })
			}
		}
		return Promise.reject(error)
	}
)
```

:::

> `isRequestError(error)` 在这里只起两个作用：说明「拿到的是本库错误」，以及挡住 `error` 为 `null` 时访问 `.status` 直接抛 `TypeError`。若不关心非本库错误，可简化为 `error != null && error.status == 401`。

### 移除与清空

::: code-group

```ts [TypeScript]
const id = http.interceptors.request.use((config) => config)
http.interceptors.request.eject(id)   // 按 id 移除
http.interceptors.request.clear()     // 全部清空
```

```js [JavaScript]
const id = http.interceptors.request.use((config) => config)
http.interceptors.request.eject(id)
http.interceptors.request.clear()
```

:::

### 执行顺序

```
请求 ──▶ 中断检查 ──▶ 请求拦截器（后加先执行）──▶ uni.request
                                                        │
响应 ◀── 响应拦截器（先加先执行）◀── 状态码校验 ◀── transformResponse ◀──┘
```

- 请求拦截器里改 `config` 必须 `return config`，忘了返回会让后续拿到 `undefined`。
- 拦截器里出错请 `return Promise.reject(error)`；UTS 下 `throw` 自定义对象不成立（`RequestError` 不继承 `Error`）。
- 中断错误也会流过响应拦截器的 `rejected` 分支，收尾逻辑（`loading--`）照旧有效；但**发出前中断不会执行任何请求拦截器**，所以不会出现 `loading++`。

## 错误处理

失败统一 `reject` 一个 `RequestError`：

| 字段 | 说明 |
| --- | --- |
| `message` | 可读文案 |
| `code` | 官方 `errCode`，或 `ERR_ABORTED` / `INVALID_URL` / `TRANSFORM_REQUEST_FAILED` / `TRANSFORM_RESPONSE_FAILED` / `REQUEST_INIT_FAILED` / `TRANSFER_INIT_FAILED` / `HTTP_STATUS_xxx` |
| `status` | HTTP 状态码，网络错误为 `0` |
| `response` | 有响应但状态码不合法时携带 |
| `config` | 本次请求配置 |
| `cause` | 原始错误 |

::: code-group

```ts [TypeScript]
import { isRequestError } from '@/uni_modules/vapor-ui/utils'

try {
	await http.post('/login', payload)
} catch (error : any) {
	if (isRequestError(error)) {
		console.log(error.code, error.status, error.message)
	}
}
```

```js [JavaScript]
import { isRequestError } from '@/uni_modules/vapor-ui/utils'

try {
	await http.post('/login', payload)
} catch (error) {
	if (isRequestError(error)) {
		console.log(error.code, error.status, error.message)
	}
}
```

:::

`RequestError` 不继承 `Error`（跨端妥协），判断请用 `isRequestError()` 或 `error.name`，不要用 `instanceof Error`。错误文案优先取官方错误码的中文映射（`getRequestErrorText()`），未收录的才回退原始 `errMsg`（官方恒为英文）。

## 中断请求

::: code-group

```ts [TypeScript]
// 方式一：直接中断单次请求
const pending = http.get('/slow')
pending.abort('页面卸载')            // 中断后 getTask() 返回 null

// 方式二：令牌，一个 token 可以交给任意多个请求
const source = createAbortSource()
const p1 = http.get('/slow', { abortToken: source.token })
const p2 = http.get('/slow2', { abortToken: source.token })
source.abort('用户取消')

try {
	await p1
} catch (error : any) {
	if (isAbortError(error)) console.log('已中断', error.message)
}
```

```js [JavaScript]
// 方式一：直接中断单次请求
const pending = http.get('/slow')
pending.abort('页面卸载')

// 方式二：令牌，一个 token 可以交给任意多个请求
const source = createAbortSource()
const p1 = http.get('/slow', { abortToken: source.token })
const p2 = http.get('/slow2', { abortToken: source.token })
source.abort('用户取消')

try {
	await p1
} catch (error) {
	if (isAbortError(error)) console.log('已中断', error.message)
}
```

:::

中断统一以 `ERR_ABORTED` 拒绝，`abort()` 可重复调用；即使原生 `task.abort()` 抛异常，Promise 也一定结算，不会挂住。令牌在请求结束后自动解绑，复用同一个 token 不会累积回调。

## 流式响应

::: code-group

```ts [TypeScript]
await http.post('/chat/stream', payload, {
	enableChunked: true,
	responseType: 'arraybuffer',
	onChunkReceived: (res : any) => {
		// res.data 是 ArrayBuffer，需要自己解码
	},
	onHeadersReceived: (res : any) => {
		console.log(res.statusCode, res.header)
	}
})
```

```js [JavaScript]
await http.post('/chat/stream', payload, {
	enableChunked: true,
	responseType: 'arraybuffer',
	onChunkReceived: (res) => {
		// res.data 是 ArrayBuffer，需要自己解码
	},
	onHeadersReceived: (res) => {
		console.log(res.statusCode, res.header)
	}
})
```

:::

`responseType: 'arraybuffer'` 不是可选项：chunk 回调恒为 `ArrayBuffer`，未设置时最终响应体仍按 `dataType` 解析，SSE 文本会以 `100001` 失败。

## 完整封装示例

推荐三层：`utils/http.ts` 管实例与拦截器，`api/*.ts` 只写接口函数，页面只调接口。后端约定依旧是 `{ code, message, data }`。

### 目录

```
utils/
  http.ts        # 实例 + 拦截器 + request / requestWithAbort
api/
  user.ts        # 接口函数
pages/
  user/detail.uvue
```

### TypeScript 版

**`utils/http.ts`**

```ts
import { createRequest, RequestError, isRequestError, isAbortError } from '@/uni_modules/vapor-ui/utils'
import type { HttpClient, RequestConfig, HttpResponse } from '@/uni_modules/vapor-ui/utils'

/** 后端统一响应包 */
export type ApiResult<T = any> = {
	code : number
	message : string
	data : T
}

/** 业务请求的附加选项（不放进 config，避免自定义字段的类型问题） */
export type RequestOptions = {
	/** 静默：不弹错误 toast */
	silent? : boolean
}

/** 带中断能力的 Promise */
export type ApiPromise<T = any> = Promise<T> & {
	abort(reason? : string) : void
	getTask() : any
}

const TOKEN_KEY = 'token'

export const http : HttpClient = createRequest({
	// 真机调试用局域网 IP，上线换成正式域名
	baseURL: 'https://api.example.com',
	timeout: 15000,
	headers: { 'X-Client': 'vp-app' }
})

/** 供登录页 / 运行时切换环境使用 */
export function setBaseURL(url : string) : void {
	http.defaults.baseURL = url
}

// ---------- 请求拦截：公共头 ----------
http.interceptors.request.use((config : RequestConfig) => {
	const headers = config.headers != null ? config.headers : {}
	const token = uni.getStorageSync(TOKEN_KEY)
	if (token != null && token != '') {
		headers['Authorization'] = 'Bearer ' + String(token)
	}
	config.headers = headers
	return config
})

// ---------- 响应拦截：拆包 + 统一错误 ----------
http.interceptors.response.use(
	(response : HttpResponse) => {
		const body = response.data as ApiResult | null
		if (body != null && typeof body == 'object' && 'code' in body) {
			if (body.code != 0) {
				return Promise.reject(new RequestError(
					body.message,
					response.config,
					response,
					'BUSINESS_' + body.code
				))
			}
			response.data = body.data
		}
		return response
	},
	(error : any) => {
		// 若不关心非本库错误，可简化为 error != null && error.status == 401
		if (isRequestError(error) && error.status == 401) {
			uni.removeStorageSync(TOKEN_KEY)
			uni.reLaunch({ url: '/pages/login/login' })
		}
		return Promise.reject(error)
	}
)

/** 业务入口：直接返回 data，失败统一抛出 RequestError */
export function request<T = any>(config : RequestConfig, options? : RequestOptions) : Promise<T> {
	const silent = options != null && options.silent === true
	return http.request<T>(config).then(
		(res : HttpResponse<T>) : T => res.data,
		(error : any) : any => {
			if (!silent && !isAbortError(error)) {
				uni.showToast({ title: error.message != null ? error.message : '请求失败', icon: 'none' })
			}
			return Promise.reject(error)
		}
	)
}

/** 需要中断时用这个，返回的 Promise 额外带 abort() / getTask() */
export function requestWithAbort<T = any>(config : RequestConfig, options? : RequestOptions) : ApiPromise<T> {
	const task = http.request<T>(config)
	const silent = options != null && options.silent === true
	const promise : any = task.then(
		(res : HttpResponse<T>) : T => res.data,
		(error : any) : any => {
			if (!silent && !isAbortError(error)) {
				uni.showToast({ title: error.message != null ? error.message : '请求失败', icon: 'none' })
			}
			return Promise.reject(error)
		}
	)
	promise.abort = function(reason? : string) : void {
		task.abort(reason)
	}
	promise.getTask = function() : any {
		return task.getTask()
	}
	return promise as ApiPromise<T>
}

export default request
```

**`api/user.ts`**

```ts
import { request, requestWithAbort } from '@/utils/http'

export type User = {
	id : number
	name : string
	avatar : string
}

export function getUser(id : number) {
	return request<User>({ url: '/user/' + id, method: 'get' })
}

export function updateUser(id : number, data : User) {
	return request<User>({ url: '/user/' + id, method: 'put', data: data })
}

export function searchUsers(keyword : string, page : number) {
	return request<User[]>({
		url: '/user/search',
		method: 'get',
		params: { keyword: keyword, page: page }
	})
}

/** 可中断：切换页面 / 重新搜索时取消上一次 */
export function loadUser(id : number) {
	return requestWithAbort<User>({ url: '/user/' + id, method: 'get' })
}
```

**页面调用**

```html
<template>
	<view class="page">
		<text v-if="loading">加载中…</text>
		<text v-else-if="user != null">{{ user.name }}</text>
		<vp-button @click="load">重新加载</vp-button>
	</view>
</template>

<script setup lang="ts">
import { ref, onUnmounted } from 'vue'
import { loadUser, updateUser, type User } from '@/api/user'
import { isAbortError } from '@/uni_modules/vapor-ui/utils'

const user = ref<User | null>(null)
const loading = ref(false)
let pending : any = null

async function load() {
	// 上一次还没回来就先取消，避免旧响应覆盖新数据
	if (pending != null) pending.abort('重新加载')
	loading.value = true
	pending = loadUser(1)
	try {
		user.value = await pending
	} catch (error : any) {
		if (!isAbortError(error)) {
			console.error('[user] 加载失败', error.code, error.message)
		}
	} finally {
		loading.value = false
		pending = null
	}
}

async function save() {
	if (user.value == null) return
	try {
		user.value = await updateUser(user.value.id, user.value)
		uni.showToast({ title: '已保存', icon: 'success' })
	} catch (error : any) {
		// toast 已由 request() 统一弹出，这里只做业务侧补偿
	}
}

onUnmounted(() => {
	if (pending != null) pending.abort('页面卸载')
})
</script>
```

### JavaScript 版

**`utils/http.js`**

```js
import { createRequest, RequestError, isRequestError, isAbortError } from '@/uni_modules/vapor-ui/utils'

const TOKEN_KEY = 'token'

export const http = createRequest({
	baseURL: 'https://api.example.com',
	timeout: 15000,
	headers: { 'X-Client': 'vp-app' }
})

export function setBaseURL(url) {
	http.defaults.baseURL = url
}

// ---------- 请求拦截：公共头 ----------
http.interceptors.request.use((config) => {
	const headers = config.headers != null ? config.headers : {}
	const token = uni.getStorageSync(TOKEN_KEY)
	if (token != null && token != '') {
		headers['Authorization'] = 'Bearer ' + String(token)
	}
	config.headers = headers
	return config
})

// ---------- 响应拦截：拆包 + 统一错误 ----------
http.interceptors.response.use(
	(response) => {
		const body = response.data
		if (body != null && typeof body == 'object' && 'code' in body) {
			if (body.code != 0) {
				return Promise.reject(new RequestError(body.message, response.config, response, 'BUSINESS_' + body.code))
			}
			response.data = body.data
		}
		return response
	},
	(error) => {
		// 若不关心非本库错误，可简化为 error != null && error.status == 401
		if (isRequestError(error) && error.status == 401) {
			uni.removeStorageSync(TOKEN_KEY)
			uni.reLaunch({ url: '/pages/login/login' })
		}
		return Promise.reject(error)
	}
)

/** 业务入口：直接返回 data */
export function request(config, options) {
	const silent = options != null && options.silent === true
	return http.request(config).then(
		(res) => res.data,
		(error) => {
			if (!silent && !isAbortError(error)) {
				uni.showToast({ title: error.message != null ? error.message : '请求失败', icon: 'none' })
			}
			return Promise.reject(error)
		}
	)
}

/** 需要中断时用这个 */
export function requestWithAbort(config, options) {
	const task = http.request(config)
	const silent = options != null && options.silent === true
	const promise = task.then(
		(res) => res.data,
		(error) => {
			if (!silent && !isAbortError(error)) {
				uni.showToast({ title: error.message != null ? error.message : '请求失败', icon: 'none' })
			}
			return Promise.reject(error)
		}
	)
	promise.abort = (reason) => {
		task.abort(reason)
	}
	promise.getTask = () => task.getTask()
	return promise
}

export default request
```

**`api/user.js`**

```js
import { request, requestWithAbort } from '@/utils/http'

export function getUser(id) {
	return request({ url: '/user/' + id, method: 'get' })
}

export function updateUser(id, data) {
	return request({ url: '/user/' + id, method: 'put', data: data })
}

export function searchUsers(keyword, page) {
	return request({
		url: '/user/search',
		method: 'get',
		params: { keyword: keyword, page: page }
	})
}

export function loadUser(id) {
	return requestWithAbort({ url: '/user/' + id, method: 'get' })
}
```

**页面调用**

```html
<template>
	<view class="page">
		<text v-if="loading">加载中…</text>
		<text v-else-if="user != null">{{ user.name }}</text>
		<vp-button @click="load">重新加载</vp-button>
	</view>
</template>

<script setup>
import { ref, onUnmounted } from 'vue'
import { loadUser } from '@/api/user'
import { isAbortError } from '@/uni_modules/vapor-ui/utils'

const user = ref(null)
const loading = ref(false)
let pending = null

async function load() {
	if (pending != null) pending.abort('重新加载')
	loading.value = true
	pending = loadUser(1)
	try {
		user.value = await pending
	} catch (error) {
		if (!isAbortError(error)) console.error('[user] 加载失败', error.code, error.message)
	} finally {
		loading.value = false
		pending = null
	}
}

onUnmounted(() => {
	if (pending != null) pending.abort('页面卸载')
})
</script>
```

## 多实例与运行时配置

`createRequest()` 每次调用都得到独立实例：`defaults` 各自一份，拦截器各自一套。适合「一个后端一个实例」「普通接口与上传接口超时不同」这类场景。

### 多实例

::: code-group

```ts [TypeScript]
import { createRequest } from '@/uni_modules/vapor-ui/utils'
import type { RequestConfig } from '@/uni_modules/vapor-ui/utils'

// 主接口：15s，请求拦截器统一注入 token
const api = createRequest({
	baseURL: 'https://api.example.com',
	timeout: 15000
})
api.interceptors.request.use((config : RequestConfig) => {
	const token = uni.getStorageSync('token')
	if (token != null && token != '') {
		const headers = config.headers != null ? config.headers : {}
		headers['Authorization'] = 'Bearer ' + String(token)
		config.headers = headers
	}
	return config
})

// 静态资源：不需要 token，超时也短
const cdn = createRequest({ baseURL: 'https://cdn.example.com', timeout: 5000 })

// 上传：体积大，超时放宽
const upload = createRequest({ baseURL: 'https://upload.example.com', timeout: 60000 })

await api.get('/user')
await cdn.get('/config.json')
```

```js [JavaScript]
import { createRequest } from '@/uni_modules/vapor-ui/utils'

// 主接口：15s，请求拦截器统一注入 token
const api = createRequest({
	baseURL: 'https://api.example.com',
	timeout: 15000
})
api.interceptors.request.use((config) => {
	const token = uni.getStorageSync('token')
	if (token != null && token != '') {
		const headers = config.headers != null ? config.headers : {}
		headers['Authorization'] = 'Bearer ' + String(token)
		config.headers = headers
	}
	return config
})

// 静态资源：不需要 token，超时也短
const cdn = createRequest({ baseURL: 'https://cdn.example.com', timeout: 5000 })

// 上传：体积大，超时放宽
const upload = createRequest({ baseURL: 'https://upload.example.com', timeout: 60000 })

await api.get('/user')
await cdn.get('/config.json')
```

:::

三个实例的 `token` 注入互不影响——只有 `api` 装了拦截器。

`实例.create()` 会复制当前 `defaults` 再叠加新配置，但**不继承拦截器**：

::: code-group

```ts [TypeScript]
// 复用 api 的 baseURL 与 headers，只把超时改长
const slowApi = api.create({ timeout: 30000 })
slowApi.interceptors.request.use(addToken)   // 需要自己重新注册
```

```js [JavaScript]
// 复用 api 的 baseURL 与 headers，只把超时改长
const slowApi = api.create({ timeout: 30000 })
slowApi.interceptors.request.use(addToken)   // 需要自己重新注册
```

:::

### 动态更换 baseURL

`defaults` 是普通对象，运行时直接赋值即可，后续请求立刻生效：

::: code-group

```ts [TypeScript]
type Env = 'dev' | 'test' | 'prod'

const HOSTS : Record<Env, string> = {
	dev : 'http://192.168.1.10:3000',
	test : 'https://api-test.example.com',
	prod : 'https://api.example.com'
}

export function switchEnv(env : Env) : void {
	api.defaults.baseURL = HOSTS[env]
	uni.setStorageSync('apiEnv', env)
}

// 启动时恢复上次选择
const saved = uni.getStorageSync('apiEnv')
if (saved != null && saved != '') switchEnv(saved as Env)

switchEnv('test')
await api.get('/user')   // https://api-test.example.com/user
```

```js [JavaScript]
const HOSTS = {
	dev : 'http://192.168.1.10:3000',
	test : 'https://api-test.example.com',
	prod : 'https://api.example.com'
}

export function switchEnv(env) {
	api.defaults.baseURL = HOSTS[env]
	uni.setStorageSync('apiEnv', env)
}

// 启动时恢复上次选择
const saved = uni.getStorageSync('apiEnv')
if (saved != null && saved != '') switchEnv(saved)

switchEnv('test')
await api.get('/user')   // https://api-test.example.com/user
```

:::

两点注意：

- `request` 是模块级默认实例，所有 import 到它的地方共享同一份 `defaults`，改它会全项目生效。业务里建议自建实例，避免和库内示例互相干扰。
- 只想临时换个域名时，单次请求传 `baseURL` 更安全，不影响其它请求：

```ts
await api.get('/user', { baseURL: 'https://api-backup.example.com' })   // 只这一次
```

`baseURL` 只拼接相对地址，传绝对 URL 时不会被再次拼接。

### 超时

`timeout` 三层各管一段：库默认 60000 → 实例配置 → 单次请求。

::: code-group

```ts [TypeScript]
const api = createRequest({ baseURL: 'https://api.example.com', timeout: 15000 })

await api.get('/list')                                  // 15000
await api.get('/report', { timeout: 60000 })            // 60000，导出慢接口
await api.post('/upload', file, { timeout: 120000 })    // 120000
```

```js [JavaScript]
const api = createRequest({ baseURL: 'https://api.example.com', timeout: 15000 })

await api.get('/list')                                  // 15000
await api.get('/report', { timeout: 60000 })            // 60000，导出慢接口
await api.post('/upload', file, { timeout: 120000 })    // 120000
```

:::

超时后 `reject` 的 `code` 是 `'5'`，`message` 为「请求超时」。

`timeout` 属于描述性字段，传 `null` 视同没传，仍用实例默认值；要覆盖就明确给数字。

### 配置优先级

依次覆盖，后者赢：

| 优先级 | 来源 | 示例 |
| --- | --- | --- |
| 1 | 库默认 | `timeout: 60000`、`validateStatus` 仅 2xx |
| 2 | `createRequest(config)` | `{ baseURL, timeout: 15000 }` |
| 3 | 实例 `create(config)` / 运行时改 `defaults` | `api.create({ timeout: 30000 })` |
| 4 | 快捷方法参数 / 单次 `config` | `api.get('/x', { timeout: 3000 })` |

```ts
const base = createRequest({ baseURL: 'https://a.example.com', timeout: 15000 })
const child = base.create({ timeout: 30000 })

await child.get('/x')                            // baseURL=a，timeout=30000
await child.get('/x', { timeout: 3000 })         // timeout=3000
await child.get('/x', { baseURL: 'https://b.example.com' })   // 只这一次走 b
```

两类字段的「覆盖」含义不同：

| 字段 | 覆盖方式 |
| --- | --- |
| `headers` | **合并**：同名（大小写不敏感）覆盖，未提到的键保留 |
| `transformRequest` / `transformResponse` | **整体替换**：传了数组就整组生效，不做拼接 |
| `baseURL` / `timeout` / `dataType` / `responseType` 等 | 单值覆盖 |
| `params` | 整体替换，`params: null` 表示不传查询参数 |

```ts
const http = createRequest({
	headers: { 'X-Client': 'app', 'Accept': 'application/json' }
})

await http.get('/x', { headers: { 'X-Client': 'web' } })
// 实际发出：X-Client=web，Accept 仍在
```

## 配置合并

优先级见上一节的表格。这里只讲空值语义——同一个 `null` 在不同字段上含义不同：

| 语义 | 字段 | `null` 的含义 |
| --- | --- | --- |
| 值语义 | `data` / `params` / `paramsSerializer` / `transform*` / `validateStatus` / `abortToken` | 显式生效，如 `params: null` 清掉从 defaults 继承的查询参数 |
| 描述性 | `url` / `baseURL` / `method` / `timeout` / `dataType` / `responseType` / `sslVerify` 等 | 视同没传，回退上一层，避免 `{ timeout: null }` 抹掉默认值 |

`undefined` 恒为「本次没传」。请求头按大小写不敏感合并，同层以 `headers` 为准。

## 与官方 uni.request 对比

| 官方 | request |
| --- | --- |
| `success` / `fail` 回调 | 返回 Promise，`await` 直接拿响应 |
| 非 2xx 仍进 `success` | 默认按错误 `reject`，可用 `validateStatus` 改 |
| `header` 字段名 | `headers` 为准，`header` 作为别名兼容 |
| 无 `baseURL` / `params` | 内置 `baseURL`、`params` 与序列化 |
| 无数据转换 | 默认 JSON / 表单转换，可用 `transform*` 覆盖 |
| 手动 `RequestTask.abort()` | Promise 上 `abort()`，或令牌中断 |
| 无拦截器 | 请求 / 响应拦截器，支持 `eject` / `clear` |
| 无实例隔离 | `create()` 多实例，`defaults` 与拦截器互不影响 |

## 注意事项

1. **GET / HEAD 不要带 `data`**：官方会把它拼进 query，数组还会被编码成 JSON 文本，与 `params` 的 `key[]=v` 不一致。带了会在控制台提示。
2. **空响应体接口**（`DELETE`、204）建议 `dataType: 'text'`，默认 `json` 在 App 端解析空串会以 `100001` 失败。
3. **自定义字段**：`loading` / `retry` 等在运行时会被合并进 `config`，但 `RequestConfig` 没有索引签名，TS 下直接写在配置对象里会类型报错。业务侧建议像上面的封装那样，把此类选项放到封装的第二个参数，而不是塞进 config。
4. **不提供 `native` 透传**：`enableHttp2` / `enableHttpDNS` / `redirect` 不在 uni-app x 的 `RequestOptions` 里，传了会被忽略，VDOM 强类型模式下还会编译失败。
5. **`create()` 不继承拦截器**，新实例需要重新注册。
6. **判断错误类型**用 `isRequestError()` / `isAbortError()`，不要用 `instanceof`。
