# vapor-ui

面向 uni-app x **蒸汽（Vapor）模式**的组件库示例。

📖 **在线文档**：<https://githublmy.github.io/vapor-ui/> —— 各组件的属性、事件、插槽与主题变量速查。

## 环境要求

- HBuilderX 5.38+
- uni-app x 蒸汽模式（`manifest.json` 中 `uni-app-x.vapor = true`）

## 安装

将本目录放入项目的 `uni_modules` 下，或在插件市场搜索安装。

安装后即可通过 easycom 直接使用，无需 import 与注册：

```html
<template>
	<vp-button>按钮</vp-button>
	<vp-text type="success">文本</vp-text>
	<vp-tag type="success">已完成</vp-tag>
	<vp-card title="标题">
		自定义内容
	</vp-card>
	<vp-cell title="单元格" value="内容值" is-link></vp-cell>
	<vp-input v-model="value" placeholder="请输入内容" clearable></vp-input>
	<vp-number-box v-model="count" :min="0" :max="10" :step="1" :input-width="48"></vp-number-box>
	<vp-number-box v-model="price" :step="1" :precision="2" :min="0" :max="1000"></vp-number-box>
</template>
```

## 组件清单

共 35 个组件：`vp-button`、`vp-text`、`vp-read-more`、`vp-tag`、`vp-badge`、`vp-circle-progress`、`vp-line-progress`、`vp-card`、`vp-cell`、`vp-image`、`vp-tree`、`vp-page-list`、`vp-empty`、`vp-input`、`vp-textarea`、`vp-number-box`、`vp-checkbox`、`vp-radio`、`vp-switch`、`vp-search`、`vp-picker`、`vp-datetime-picker`、`vp-icon`、`vp-form`、`vp-form-item`、`vp-cell-group`、`vp-toast`、`vp-modal`、`vp-popup`、`vp-action-sheet`、`vp-loading`、`vp-tabs`、`vp-row`、`vp-col`、`vp-upload`（另有 `vp-checkbox-group`、`vp-radio-group` 两个组组件，与单项配套使用）。

> `vp-tree` 依赖 App 内置 `list-view` 虚拟列表，仅支持 App / Web，微信小程序暂不支持，详见各组件的「平台支持」。

各组件的属性、事件、插槽与主题变量速查见在线文档。

## 工具方法

```ts
import { createDate, debounce, throttle, createId, createPersistedState, toast } from '@/uni_modules/vapor-ui/utils'
```

| 方法 | 说明 |
| --- | --- |
| `createDate()` | 链式日期：格式化、时间边界、日期加减 |
| `debounce()` / `throttle()` | 防抖 / 节流，支持 `leading` / `trailing` 与 `cancel()` / `flush()` / `pending()` |
| `createId()` | 随机 ID：支持前缀、长度与大小写 |
| `createPersistedState()` | Pinia 状态持久化插件：`pinia.use(createPersistedState())` 注册，store 中通过 `persist` 选项声明 |
| `request` / `createRequest()` / `download()` / `upload()` | axios 风格网络请求与文件传输：多实例、请求/响应拦截器、`baseURL` / `params` / `transform`、Promise 化、进度回调、可中断；实现集中在 `utils/request/` |
| `toast` | 全局轻提示：`toast.show('已保存')` / `toast.show({ message, type, position, duration, icon, iconSize })`，页面根节点需放置 `<vp-toast />` 作为渲染宿主 |
| `utils/upload.ts` 辅助函数 | 供 `vp-upload` 与业务层复用的文件项构造、回显归一化、扩展名解析与响应 URL 提取 |

### 网络请求

请求模块按职责拆分在 `utils/request/`：`types.ts` 类型、`validate.ts` 校验、`error.ts` 错误类型、`abort.ts` 中断令牌、`interceptors.ts` 拦截器管理器、`task.ts` 任务状态与中断结算、`utils.ts` 内部工具、`request.ts` 请求实现、`transfer.ts` 上传下载、`index.ts` 统一出口。

```ts
import { request, createRequest, isRequestError, createAbortSource, isAbortError } from '@/uni_modules/vapor-ui/utils'

// 多实例：各实例的 defaults 与拦截器互不影响
const http = createRequest({ baseURL: 'https://api.example.com', timeout: 10000 })

http.interceptors.request.use((config) => {
  config.headers = config.headers || {}
  config.headers['Authorization'] = 'Bearer token'
  return config
})

// 拦截器支持异步：返回 Promise 即可
http.interceptors.response.use(
  (res) => res,
  (error) => {
    if (isRequestError(error) && error.status === 401) {
      // 统一处理登录失效
    }
    return Promise.reject(error)
  }
)

// 返回的 Promise 额外带 abort() / getTask()，与 RequestTask.abort() 同名
// 中断后以 ERR_ABORTED 拒绝，可用 isAbortError() 判断；发起前中断则不会真正发送请求
const pending = http.get<User>('/user', { params: { id: 1 } })
// pending.abort('用户中断')

// 令牌方式：一个 token 可以交给任意请求
const source = createAbortSource()
const p2 = http.get('/slow', { abortToken: source.token })
source.abort('页面卸载')
try {
  await p2
} catch (error) {
  if (isAbortError(error)) console.log(error.message)
}

const res = await http.post<LoginResult>('/login', { username: 'a', password: 'b' })
console.log(res.data, res.status)

// 对象格式：实例本身可直接调用，method 任意大小写（get / Get / GET / post ...），内部统一转大写
await http<User>({
  method: 'get',
  url: '/user',
  params: { id: 1 }
})

// 快捷方法也接受对象格式
await http.post<LoginResult>({
  url: '/login',
  data: { username: 'a', password: 'b' },
  params: { source: 'app' }
})

// 对象格式 + 独立请求体：第二个参数一律是 body，配置放第三个参数（不会被当成配置）
await http.post('/login', { username: 'a', password: 'b' }, { timeout: 5000 })
```

- 默认仅 2xx 视为成功，其余走 `reject`，错误对象为 `RequestError`，包含 `code` / `status` / `response` / `config`；`response.config` 与 `error.config` 都不含内部字段，可直接 `JSON.stringify`；
- 快捷方法对象入参时，**第二个参数永远是请求体**，配置请放第三个参数；`method` 以快捷方法为准（`http.post({ url, method: 'get' })` 仍发 POST）；
- `abort()` 可重复调用：中断后 `getTask()` 返回 `null`，即使原生 `task.abort()` 抛异常，Promise 也一定会以 `ERR_ABORTED` 结束，不会挂住；
- 中断时机：**在请求发出前 `abort()`，全部请求拦截器都不会执行**（链头有检查点，与 axios 的 `throwIfCancellationRequested` 等价），因此不会出现 `loading++` 或刷新 token 之类的副作用；但中断错误仍会流过响应拦截器的 `rejected` 分支，需要在里面收尾的写法（如 `if (isAbortError(e)) loading--`）照旧有效；
- 请求头统一用 `headers`（复数），值会被转成字符串（App 端只接受字符串），`null` 值直接丢弃；官方 `uni.request` 的字段名是 `header`（单数），照官方示例粘贴过来也能用，首次使用会提示一次改用 `headers`，两者同时存在时以 `headers` 为准；请求体为普通对象时默认转 JSON，即使关了 `transformRequest` 也会兜底转一次；`response.config.headers` / `error.config.headers` 反映的是真正发出去的请求头（含 transform 补的 `Content-Type`）；
- 流式响应：`enableChunked: true` + `responseType: 'arraybuffer'` + `onChunkReceived: (res) => {...}`，内部注册到 `RequestTask.onChunkReceived`，`res.data` 是 `ArrayBuffer`；`onHeadersReceived` 可读响应头 / 重定向状态码；
- 响应对象不再包含 `request`（原生 Task 完成后已销毁），需要中断请用 Promise 上的 `abort()`；
- 请求拦截器「后加先执行」、响应拦截器「先加先执行」，与 axios 一致；
- 配置里的自定义字段（如 `loading` / `retry` / `meta`）会原样合并进 `config`，拦截器可直接读取，不会被丢弃；
- `validateStatus: null` 表示不校验状态码（全部 resolve），`transformRequest: null` / `transformResponse: null` 表示关闭该转换；不传（`undefined`）才回退默认值。同属「值语义」的 `data` / `params` / `paramsSerializer` / `abortToken` 也是这个规则 —— `params: null` 会真正清掉实例 defaults 里继承来的查询参数；而 `timeout` / `dataType` 这类描述性字段仍是 `null` 视同没传，避免被一次 `{ timeout: null }` 抹掉默认值；
- `transformResponse` 在状态码校验**之前**执行（与 axios 一致），因此非 2xx 的 `error.response.data` 也已是转换后的结构；
- uni-app x 的 `RequestOptions` 没有平台透传键（`enableHttp2` / `enableHttpDNS` / `redirect` 等只在微信基础库或 App-vue 存在），因此不再提供 `native`；需要新字段时在 `types.ts` 与 `request.ts` 各补一行，并对照官方 `utssdk/interface.uts`；
- 请求体转换：普通对象默认转 JSON 并补 `Content-Type: application/json`；显式设置 `Content-Type: application/x-www-form-urlencoded` 时自动转成 `k=v&k=v`（key / value 都做 `encodeURIComponent`，数组按重复 key 展开），不用再手写 `transformRequest`；
- GET 请求请用 `params`：`data` 在 App 端由官方拼到 query，数组会被编码成 JSON 文本，格式与 `params` 的 `key[]=a` 不一致；`GET` / `HEAD` 带了 `data` 时会在控制台提示（只告警，不阻断）；
- 流式响应记得配 `responseType: 'arraybuffer'`：chunk 回调恒为 `ArrayBuffer`，未设置时最终响应体仍按 `dataType` 解析，SSE 那段文本会被当成 JSON 而以 `100001` 失败；`enableChunked` 缺 `responseType` 或缺 `onChunkReceived` 时都会在控制台提示；
- 空响应体接口（`DELETE` / 204）建议显式设 `dataType: 'text'`，默认 `json` 在 App 端解析空串会以 `100001` 失败；
- 失败文案优先取官方错误码的中文映射（`getRequestErrorText()`），未收录的错误码才回退到原始 `errMsg`（官方是英文）；

### 业务层示例

项目根目录提供了可直接参考的完整示例：

- `utils/request.ts`：单文件封装请求实例与全局拦截器（注入 `X-Request-Id` / `X-Token` / `Authorization`，业务码非 0 转 `RequestError`，日志就地打印），默认导出 `request(config)`，另给 `requestWithAbort(config)`；
- `api/http.ts`：只写接口函数，`import request from '@/utils/request'`，形如 `export function getHello() { return request({ url: '/api/hello', method: 'get' }) }`；
- `pages/tool/request.uvue`：示例页，覆盖 GET/POST、对象格式调用、params、登录 token 注入、非 2xx、业务码错误、`abort()` 中断；页面只放操作控件，各请求处与拦截器内直接就地 `console.log` / `console.error` 打印原始对象；
- `scripts/mock-api.js`：零依赖 Node 测试接口，运行 `node scripts/mock-api.js` 后监听 `0.0.0.0:3000` 并打印电脑可用的局域网地址（示例默认 `http://192.168.1.10:3000`），手机与电脑同一 Wi-Fi 即可真机联调；
- `tools/verify-request.mjs`：请求模块回归测试，`node tools/verify-request.mjs` 直接跑（借 `docs/node_modules` 的 esbuild 把 TS 打成 CJS，不需要 typescript / HBuilderX），覆盖 URL 与 params、默认 transform、状态码表、配置合并空值语义、完整请求链路、错误模型、拦截器顺序、`abort()` 与令牌解绑；

## 属性传值约定

**数值型属性要用 `:` 绑定**。Vue 的静态属性传的是字符串，`hover-stay-time="100"` 传进去的是 `"100"`，与声明为 `number` 的属性类型不符，会触发 `Invalid prop: type check failed` 警告：

```html
<!-- 正确 -->
<vp-input :label-width="64" :maxlength="20"></vp-input>

<!-- 错误：字符串入参 -->
<vp-input label-width="64" maxlength="20"></vp-input>
```

`vp-input` 的 `labelWidth` 已兼容数字字符串（内部统一转成数字），其余数值属性（`hoverStayTime` / `maxlength` / `indentWidth` / `rowHeight` / `defaultExpandLevel` 等）仍需按上面的方式用 `:` 绑定。

**布尔属性为 `true` 时用简写**：`clearable` 而不是 `clearable="true"` / `:clearable="true"`；需要显式 `false` 时用 `:plain="false"`。组件的默认值无需重复传（例如 `type` 默认 `primary`、`size` 默认 `medium`、`variant` 默认 `solid` / `outlined`、`border` 默认开启）。

**枚举值有代码提示**：`type` / `size` / `variant` / `direction` / `selectableType` 等固定取值属性声明为字面量联合类型，在 HBuilderX 中输入属性值时可直接选择可选值。

### 尺寸类属性与单位

`vp-input` 的 `labelWidth` 支持带单位的写法，数字按像素处理、带单位的字符串原样透传给 CSS：

```html
<!-- 四种写法都可用 -->
<vp-input label="用户名" :label-width="64" />    <!-- 64px -->
<vp-input label="用户名" label-width="64px" />    <!-- 64px -->
<vp-input label="用户名" label-width="30%" />      <!-- 百分比 -->
<vp-input label="用户名" label-width="300rpx" />   <!-- rpx -->
```

单位支持取决于平台 CSS 实现。App 端实测：`px` / `%` / `rpx` 均生效（`300rpx` 在 360px 逻辑宽度的设备上等于 144px，符合「750rpx = 屏幕宽度」）；`em` / `rem` 等相对单位在 App 端未验证。百分比宽度相对输入框容器的可用宽度计算。

## 许可

MIT
