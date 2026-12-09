# 网络请求 request

axios 形态的 `uni.request` 封装，适配 uni-app x（蒸汽 / VDOM）与 uni-app Vue3。

```ts
import { createRequest, isRequestError, isAbortError, createAbortSource } from '@/uni_modules/vapor-ui/utils'
```

`request` 是默认实例；业务里用 `createRequest(config)` 自建实例。也可从 `@/uni_modules/vapor-ui/utils/request` 导入。

## 调用

| 方法 | 签名 |
| --- | --- |
| `request` | `(config)` |
| `get` / `delete` / `head` / `options` | `(url, config?)` 或 `(config)` |
| `post` / `put` / `patch` | `(url, data?, config?)` 或 `(config, data?, config?)` |
| `create` | `(config?)` 派生实例，拦截器不继承 |
| `interceptors.request` / `.response` | `use()` 返回 id，`eject(id)`、`clear()` |

```ts
const http = createRequest({ baseURL: 'https://api.example.com', timeout: 15000 })

await http.get<User>('/user', { params: { id: 1 } })
await http.post('/login', { username: 'a', password: 'b' })
await http({ method: 'get', url: '/user', params: { id: 1 } })
```

- 对象入参时**第二个参数永远是请求体**，配置放第三个参数。
- `method` 大小写不敏感，只支持 GET / POST / PUT / PATCH / DELETE / HEAD / OPTIONS；其它值告警后回退 GET。

## 常用配置

| 字段 | 默认 | 说明 |
| --- | --- | --- |
| `url` / `baseURL` | - | `baseURL` 只拼接相对地址 |
| `data` | - | 请求体；GET / HEAD 用 `params` |
| `params` | - | 查询串，数组 `key[]=v`，对象按 JSON |
| `headers` | `{}` | 大小写不敏感；官方写法 `header` 作为别名 |
| `timeout` | `60000` | 毫秒 |
| `dataType` | `'json'` | DELETE / 204 空响应体设 `'text'` |
| `responseType` | - | 流式响应设 `'arraybuffer'` |
| `transformRequest` / `transformResponse` | 内置一个 / `[]` | 传 `null` 关闭 |
| `validateStatus` | 仅 2xx | 传 `null` 不校验 |
| `abortToken` | - | `createAbortSource().token` |
| `enableChunked` / `onChunkReceived` / `onHeadersReceived` | - | 分片与响应头回调 |

## 响应与错误

成功：`{ data, status, statusText, headers, cookies, config }`，`data` 已应用 `transformResponse`。

失败 `reject` 一个 `RequestError`：`message` / `code` / `status` / `response` / `config` / `cause`。`code` 为官方 `errCode`，或 `ERR_ABORTED` / `INVALID_URL` / `TRANSFORM_REQUEST_FAILED` / `TRANSFORM_RESPONSE_FAILED` / `REQUEST_INIT_FAILED` / `HTTP_STATUS_xxx`。

```ts
try {
	await http.post('/login', payload)
} catch (error : any) {
	if (isRequestError(error)) console.log(error.code, error.status, error.message)
}
```

错误对象不继承 `Error`，不要用 `instanceof`，用 `isRequestError()`。

## 拦截器

请求拦截器**后加先执行**，响应拦截器**先加先执行**。必须 `return config` / `return response`；出错用 `Promise.reject(error)`（`throw` 自定义对象在 UTS 下不成立）。

```ts
http.interceptors.request.use((config) => {
	const headers = config.headers != null ? config.headers : {}
	const token = uni.getStorageSync('token')
	if (token != null && token != '') headers['Authorization'] = 'Bearer ' + String(token)
	config.headers = headers
	return config
})

http.interceptors.response.use(
	(response) => {
		const body = response.data as { code : number, message : string, data : any } | null
		if (body != null && typeof body == 'object' && 'code' in body) {
			if (body.code != 0) {
				return Promise.reject(new RequestError(body.message, response.config, response, 'BUSINESS_' + body.code))
			}
			response.data = body.data
		}
		return response
	},
	(error) => {
		if (isRequestError(error) && error.status == 401) {
			uni.removeStorageSync('token')
			uni.reLaunch({ url: '/pages/login/login' })
		}
		return Promise.reject(error)
	}
)
```

拦截器可返回 Promise（如刷新 token）。发出前中断不会执行任何请求拦截器。

## 中断

```ts
const pending = http.get('/slow')
pending.abort('页面卸载')

const source = createAbortSource()
http.get('/a', { abortToken: source.token })
http.get('/b', { abortToken: source.token })
source.abort('用户取消')

if (isAbortError(error)) { /* 已中断 */ }
```

统一以 `ERR_ABORTED` 拒绝，`abort()` 可重复调用，请求结束后令牌自动解绑。

## 上传 / 下载

`http.download(config)` / `http.upload(config)` 把官方 `uni.downloadFile` / `uni.uploadFile` Promise 化，复用实例的 `baseURL` / `params` / `headers` / `timeout` / `validateStatus` / `abortToken`；拦截器不参与文件传输。

```ts
// 下载：进度 + 中断
const task = http.download({
	url: '/files/a.pdf',
	onProgress: (res) => console.log(res.progress)
})
task.abort('取消下载')
const file = await task   // { tempFilePath, filePath, status, statusText, profile, config }

// 上传：单文件 / 多文件
const res = await http.upload({
	url: '/upload',
	filePath: '/tmp/a.png',
	name: 'file',
	formData: { user: 'a' }
})
JSON.parse(res.data)      // 响应 data 固定为字符串
await http.upload({ url: '/upload/batch', files: [{ name: 'f1', uri: '/tmp/a.png' }] })
```

- 默认只认 2xx，失败 `RequestError`；非 2xx 时 `error.status` / `error.response.status` 为真实状态码
- 同样支持 `abort()` / `getTask()` / `abortToken`
- 请求专属字段（`method` / `data` / `transform*` / `dataType` / `responseType` 等）对上传 / 下载不生效

## 多实例与优先级

```ts
// 一个后端一个实例，defaults 与拦截器互相独立
const api = createRequest({ baseURL: 'https://api.example.com', timeout: 15000 })
const cdn = createRequest({ baseURL: 'https://cdn.example.com', timeout: 5000 })

// 运行时换域名：改 defaults 立即生效；request 是单例，改它会影响全项目
api.defaults.baseURL = 'https://api-test.example.com'

// 只换一次：单请求传 baseURL
await api.get('/user', { baseURL: 'https://api-backup.example.com' })

// 超时：实例 15s，慢接口单次放宽
await api.get('/report', { timeout: 60000 })
```

优先级：库默认 → `createRequest` 配置 → 实例 `create` / 运行时 `defaults` → 单次 config。`headers` 是**合并**（同名覆盖、其余保留），`transform*` 传数组是**整组替换**，`timeout` / `baseURL` / `dataType` 等是单值覆盖。`instance.create()` 复用当前 defaults，但**不继承拦截器**。

## 业务封装（推荐）

`utils/http.ts` 管实例与拦截器，`api/*.ts` 只写接口函数：

```ts
// utils/http.ts
export const http = createRequest({ baseURL, timeout: 15000 })
http.interceptors.request.use(/* 注入 token */)
http.interceptors.response.use(/* 拆业务包 + 401 */)

export function request<T = any>(config : RequestConfig) : Promise<T> {
	return http.request<T>(config).then((res : HttpResponse<T>) : T => res.data)
}

export function requestWithAbort<T = any>(config : RequestConfig) : ApiPromise<T> {
	const task = http.request<T>(config)
	const promise : any = task.then((res : HttpResponse<T>) : T => res.data)
	promise.abort = (reason? : string) : void => task.abort(reason)
	promise.getTask = () : any => task.getTask()
	return promise as ApiPromise<T>
}
```

```ts
// api/user.ts
export function getUser(id : number) {
	return request<User>({ url: '/user/' + id, method: 'get' })
}
```

JS 版把泛型与类型标注去掉即可，其余写法相同；`isAbortError` / `isRequestError` 同样适用。

## 常见错误

| 错误 | 正确做法 |
| --- | --- |
| GET 用 `data` 传参 | 用 `params`（官方会把 `data` 拼进 query，格式还不同） |
| DELETE / 204 用默认 `dataType` | 显式 `dataType: 'text'`，否则 App 端 100001 |
| `instanceof RequestError` | `isRequestError(error)` / `isAbortError(error)` |
| 在 config 里塞 `loading` / `retry` 等自定义字段 | 运行时可用，但 TS 类型报错；放到封装函数的第二个参数 |
| 传 `enableHttp2` / `redirect` 等「原生字段」 | 官方 `RequestOptions` 没有，传了无效；封装也不提供 `native` |
| 以为 `create()` 继承拦截器 | 需在新实例上重新注册 |
| 用 `throw new RequestError(...)` | `return Promise.reject(error)` |
| 开启了 `enableChunked` 但没设 `responseType` | 同时设 `responseType: 'arraybuffer'`，否则最终响应体按 `dataType` 解析会失败 |

## 统一错误提示（推荐）

业务层封装时，在响应拦截器的 rejected 分支统一调用 `toast.show({ message, type: 'error' })`，调用方只处理业务逻辑；`isAbortError(error)` 为真时跳过提示，避免主动中断打扰用户。需要静默的接口在封装函数第二参数上传 `silent`，拦截器里无法区分时可改用 `error.config` 上的自定义标记。页面根节点需放置 `<vp-toast />`。
