---
pageClass: has-phone-preview
---

# Upload 上传

选择图片、视频或任意文件并上传到**自定义服务器**：宫格与列表两种视图，内置数量与后缀过滤、上传进度、中断、失败重试、删除与预览。

组件不接入 uniCloud 服务空间，也不含拖拽排序。需要接云存储时，把上传成功后的 `url` 填进自己的业务模型即可。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

底层选择 API 的平台差异：

| `file-type` | 实际调用 | 差异 |
| --- | --- | --- |
| `image` | `uni.chooseImage` | App 默认走系统相册（`album-mode="system"`），无需申请相册权限；Web 支持 `extension` 过滤，后缀为空时省略该参数（H5 传空数组会报参数错误） |
| `video` | `uni.chooseVideo` | 单次只能选一个视频；`size` 从 KB 换算成字节 |
| `all` | `uni.chooseFile` | Android 只返回 `content://` 路径，且 `tempFilePaths` 不可用；`extension` 只在 `type="all"` 生效，后缀为空时省略该参数（H5 / 小程序传空数组会报参数错误） |
| `mix` | App：`uni.chooseMedia`（不可用时降级 ActionSheet 分流）；其他端：`uni.chooseFile` | `chooseMedia` 仅 App 支持；它由独立原生模块 `uni-chooseMedia` 提供，标准基座未内置时会自动降级为「先选图片 / 视频」，Web / 小程序走系统文件选择器兜底 |

<PhonePreview name="upload" title="Upload 上传" />

## 基础用法

选择图片后不自动上传，填好接口地址再调用组件暴露的 `upload()`：

```html
<vp-upload ref="picker" v-model="files" action="https://example.com/upload" :auto-upload="false" />
<vp-button @click="picker.upload()">开始上传</vp-button>
```

配置 `action` 且保持 `auto-upload` 为 `true` 时，选择后立即逐个上传：

```html
<vp-upload v-model="files" action="https://example.com/upload" title="图片" :limit="9" />
```

不传 `action` 时组件只负责选择与状态管理，不会发起任何网络请求。

## 选择类型与后缀

`file-type` 决定打开哪个系统面板：`image` 相册 / `video` 相机视频 / `all` 任意文件 / `mix` 图片与视频（App 走混选面板，其他端回退到文件选择器）。后缀过滤则用 `file-extname` 叠加，两者互不影响。

```html
<!-- 任意文件，只要 pdf / doc / docx / zip -->
<vp-upload v-model="docs" file-type="all" file-extname="pdf,doc,docx,zip" mode="list" />

<!-- 数组写法等价 -->
<vp-upload v-model="docs" file-type="all" :file-extname="['pdf', 'doc', 'docx', 'zip']" />
```

后缀过滤在组件层做一次，再把白名单传给系统选择器；小程序与 App 的过滤行为不一致时，以组件层结果为准。被挡下的文件名通过 `reject` 事件回传。

`limit` 达到上限后选择入口自动隐藏；系统选择器仍返回超额文件时，组件层按剩余数量截断并派发 `exceed`。

## 校验钩子与自定义上传器

通过 `max-size`、`before-read`、`before-upload`、`before-delete` 与 `custom-upload`，可完整覆写文件入列校验、本地压缩替换、按文件动态签发 OSS/COS 直传凭证、删除二次确认与自定义上传通道（配置 `custom-upload` 时不强依赖 `action`）：

```html
<vp-upload
  v-model="files"
  mode="list"
  :max-size="5 * 1024 * 1024"
  :before-read="onBeforeRead"
  :before-upload="onBeforeUpload"
  :before-delete="onBeforeDelete"
  :custom-upload="onCustomUpload"
  @oversize="onOversize"
/>
```

```ts
import type {
  VpUploadBeforeDelete,
  VpUploadBeforeRead,
  VpUploadBeforeUpload,
  VpUploadCustomUploader
} from '@/uni_modules/vapor-ui/utils/upload'

// 1. 入列前校验或替换文件（返回 false / reject 拦截；返回新文件项可替换如本地压缩图）
const onBeforeRead : VpUploadBeforeRead = async (file) => {
  if (file.name.endsWith('.tmp')) return false
  return true
}

// 2. 单文件上传前动态签发直传地址/请求头（返回 false 取消本次上传并保持 ready；reject 记作 fail）
const onBeforeUpload : VpUploadBeforeUpload = async (file) => {
  const sts = await fetchUploadPolicy(file.name)
  return {
    action: sts.uploadUrl,
    header: { Authorization: sts.token },
    formData: { key: sts.objectKey }
  }
}

// 3. 删除前二次确认（返回 false 或 reject 阻止删除）
const onBeforeDelete : VpUploadBeforeDelete = async (file) => {
  const res = await modal.confirm(`确定删除 ${file.name} 吗？`)
  return res.confirm
}

// 4. 自定义上传器：支持回调 + { abort } 或直接返回 Promise
const onCustomUpload : VpUploadCustomUploader = ({ filePath, action, header, onProgress, onSuccess, onError, onAbort }) => {
  const task = uni.uploadFile({
    url: action,
    filePath,
    name: 'file',
    header,
    success: (res) => onSuccess({ response: String(res.data ?? '') }),
    fail: (err) => onError(err)
  })
  task.onProgressUpdate((p) => onProgress(p.progress, p.totalBytesSent, p.totalBytesExpectedToSend))
  onAbort(() => task.abort())
  return { abort: () => task.abort() }
}
```

## 文件项结构

`v-model` 绑定 `VpUploadFile[]`，每项字段：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `key` | `string` | 组件内部唯一标识，删除 / 中断按它定位；外部不传时组件按 `url` / `path` + 文件名 + 大小推导稳定值 |
| `name` | `string` | 文件名，含扩展名 |
| `path` | `string` | 本地临时路径或外部传入的远端地址 |
| `url` | `string` | 上传成功后的远端地址，未上传为空 |
| `size` | `number` | 字节数 |
| `fileType` | `string` | 单个文件的实际类型：`image` / `video` / `audio` / `file`（与属性 `file-type` 无关） |
| `thumb` | `string` | 缩略图路径，图片取自身 |
| `status` | `string` | `ready` / `uploading` / `success` / `fail` |
| `progress` | `number` | 0-100 |
| `response` | `string` | 服务端原始响应文本 |
| `errorMessage` | `string` | 失败原因 |

外部传入的项默认按「已上传」回显（`status` 补为 `success`）；需要保留待上传状态时显式传 `status: 'ready'`。

响应里取远端地址时，先按 `url-key` 解析 JSON，支持 `{ url: "..." }` 与 `{ data: { url: "..." } }` 两种结构；JSON 里没有该字段时 `url` 留空（原始报文仍在 `response`），非 JSON 响应则整段按 URL 处理。

## 属性

| 名称 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | `VpUploadFile[]` | `[]` | 文件列表 |
| `action` | `string` | `""` | 上传接口地址，留空只选择 |
| `name` | `string` | `"file"` | 上传字段名 |
| `header` | `Record<string, any>` | `{}` | 请求头，原样传给 `uni.uploadFile` |
| `formData` | `Record<string, any>` | `{}` | 随文件提交的额外表单字段 |
| `timeout` | `number` | `120000` | 上传超时，单位 ms |
| `fileType` | `string` | `"image"` | 选择类型（打开哪个面板）：`image` / `video` / `all` / `mix`；模板写 `file-type`，与文件项字段同名的 `fileType` 不是一回事 |
| `fileExtname` | `string \| string[]` | `[]` | 后缀白名单，空表示不过滤 |
| `limit` | `number` | `9` | 最大文件数 |
| `maxSize` | `number` | `0` | 单文件最大字节数（`0` 表示不限制）；超出时阻止入列并派发 `oversize` |
| `beforeRead` | `VpUploadBeforeRead \| null` | `null` | 入列前同步/异步校验或替换钩子，返回 `false`/reject 拦截，返回新文件项可替换 |
| `beforeUpload` | `VpUploadBeforeUpload \| null` | `null` | 单文件上传前同步/异步校验或改参钩子，返回 `false` 保持 `ready`，返回对象覆盖本次 `action`/`header`/`formData`/`timeout`/`filePath` |
| `beforeDelete` | `VpUploadBeforeDelete \| null` | `null` | 删除前同步/异步确认钩子，返回 `false` 或 reject 阻止删除 |
| `customUpload` | `VpUploadCustomUploader \| null` | `null` | 自定义上传器，配置后替代内置 `uni.uploadFile`（不强依赖 `action`），支持回调 + `{ abort }` 与 `Promise` 两种写法 |
| `mode` | `string` | `"grid"` | `grid` 宫格 / `list` 列表 |
| `columns` | `number` | `3` | 宫格列数 |
| `autoUpload` | `boolean` | `true` | 选择后是否自动上传（需配置 `action` 或 `customUpload`） |
| `disabled` | `boolean` | `false` | 禁用选择与删除 |
| `showDelete` | `boolean` | `true` | 是否显示删除按钮 |
| `title` | `string` | `""` | 标题，右侧显示计数 |
| `sourceType` | `string[]` | `["album"]` | `album` 相册 / `camera` 相机 |
| `sizeType` | `string[]` | `["original","compressed"]` | 图片质量，仅 `image` 生效 |
| `albumMode` | `string` | `"system"` | `system` 系统相册 / `custom` 内置选择器，推荐前者 |
| `camera` | `string` | `"back"` | `front` / `back` |
| `maxDuration` | `number` | `10` | 拍摄视频最长时长，单位秒 |
| `urlKey` | `string` | `"url"` | 从上传响应中取远端地址的字段名 |
| `customClass` / `titleClass` / `countClass` / `itemClass` / `listClass` / `placeholderClass` | `string` | `""` | 外部样式类，均已声明 `externalClasses` |

## 事件

| 名称 | 参数 | 触发时机 |
| --- | --- | --- |
| `v-model` 回写 | `(files)` | 列表变化时同步绑定值 |
| `change` | `(files)` | 与 `v-model` 回写同时派发 |
| `select` | `(files)` | 新选择的文件已入列 |
| `progress` | `({ file, progress, totalBytesSent, totalBytesExpectedToSend })` | 上传进度变化 |
| `success` | `(file, data)` | 单文件上传成功，`data` 为响应原文 |
| `fail` | `(file, message)` | 单文件上传失败 |
| `finish` | `(files)` | 全部上传任务结束 |
| `delete` | `(file)` | 文件被移除（删除中上传任务会先中断） |
| `exceed` | `(limit)` | 数量达到上限 |
| `oversize` | `(files)` | 选中文件超出 `maxSize` 单文件字节上限 |
| `reject` | `(names)` | 后缀过滤、`beforeRead` 拦截或选择 API 的非取消错误 |
| `preview` | `(file)` | 点击非图片文件的预览入口，由页面自行打开 |

## 方法

通过 `ref` 调用：

| 方法 | 说明 |
| --- | --- |
| `choose()` | 打开系统选择器 |
| `upload()` | 上传所有 `ready` / `fail` 项 |
| `abort(key?)` | 中断指定上传；不传 key 中断全部，状态退回 `ready` |
| `remove(key)` | 按内部 key 移除文件 |
| `clear()` | 中断全部并清空列表 |
| `getFiles()` | 返回当前文件列表副本 |

## 插槽

| 名称 | 说明 |
| --- | --- |
| `tips` | 列表下方的提示区域 |

## 注意事项

- 系统相册返回的可能是 `content://` 临时地址，路径里没有扩展名。组件层后缀过滤遇到「取不到扩展名」时按放行处理，避免误杀系统相册里的文件；格式校验交给系统选择器。
- 文件项的 `fileType` 优先按文件名后缀判定，识别不了才用选择 API 返回的 `type` 兜底。因为 `chooseFile` 的 `tempFiles.type` 只有 App 端保证返回 `image`/`video`/`audio`/`file`，H5 / 小程序端可能返回 MIME 或其他值；只靠它会导致 H5 上选了图片却显示文件图标、不出缩略图。外部 `v-model` 项没声明 `fileType` 时也按路径后缀推断。
- 系统相册返回的 `content://` 临时地址不能长期保存；上传成功后的 `url` 才是可持续使用的地址。App 端如需清理临时文件，用 `uni.getFileSystemManager`。
- **安卓的 `content://` 不能直接当 `uni.uploadFile` 的 `filePath`**。系统文件选择器（如小米文件管理器的 `com.android.fileexplorer.myprovider`、各类 `DocumentsProvider`）返回的是 `content://...` 形式，原生侧打不开这个 URI：`uploadFile` 既不成功也不失败，进度停在 0%，**连 TCP 连接都不会建立**（服务端一条日志都收不到），最后干等到 `timeout` 才失败。

  组件在 App-Android 上会先把 `content://` 落到 `uni.env.CACHE_PATH`（文件名 `vpu-<时间戳>-<原名>`）再上传：优先 `getFileSystemManager().copyFile`，失败则 `readFile`（ArrayBuffer）+ `writeFile` 兜底；两者都失败时直接把该项置为失败并附带原因，不会静默挂住。

  真实文件路径（`/data/...`、`/storage/...`、`file://`）不走这段逻辑——`chooseImage` 返回的正是这一类，所以「选图片能正常上传、选任意文件卡在 0%」就是 `chooseFile` 返回 `content://` 导致的。
- `uni.uploadFile` 在 HTTP 4xx / 5xx 时也会走 `success` 回调；组件按 `statusCode` 判定，非 2xx 归为 `fail`。
- 本地演示失败重试：运行 `node scripts/mock-api.js` 后，把 `action` 设为 `http://<局域网IP>:3000/api/upload?fail=once`。同名文件首次上传返回 HTTP 500，文件项进入失败态并显示刷新图标与「重新上传」；点重试后服务端放行、状态转为成功。`fail=always` 则始终失败，可用来观察失败态。失败记录存在服务端内存中，重启服务即清空。
- `onProgressUpdate` 在 iOS 上传完成后原生 task 会自动释放；组件在 `complete` 中同步丢弃 task 引用，避免后续调用报错。
- **Android 16+（targetSdk 36）真机访问局域网需要「本地网络访问」权限**（`ACCESS_LOCAL_NETWORK`，运行时权限）。未授予时，应用发往本地地址（`192.168.x.x`、`10.x.x.x`，实测连 `127.0.0.1`）的请求会被系统**静默丢弃**：表现是 `uni.uploadFile` 报 `fail`（`request system error`）、mock 服务端一条日志都收不到，而同一台手机的浏览器、shell `curl`、公网地址访问全部正常。模拟器等低版本系统不强制此权限，所以会出现「模拟器能传、真机不能」。

  注意适用范围：只有 targetSdk ≥ 36 且该权限未授予时才成立。DCloud 标准基座 `io.dcloud.uniappx` 的 targetSdk 是 36，属此列；自定义基座常见 `targetSdk=32`，权限默认即为 `granted=true`，不会触发。**排查网络前先确认当前跑的是哪个包名、targetSdk 多少**：

  ```bash
  adb shell "dumpsys activity activities | grep topResumedActivity"     # 当前前台包名
  adb shell "dumpsys package <包名> | grep -E 'targetSdk|ACCESS_LOCAL_NETWORK'"
  ```

  排查命令（以应用身份发请求，比看 App 日志更准）：

  ```bash
  # 公网通、本地超时 = 该权限未授予
  adb shell "run-as <包名> curl -s -m 5 -o /dev/null -w '%{http_code}' http://1.1.1.1"
  adb shell "run-as <包名> curl -s -m 5 -o /dev/null -w '%{http_code}' http://192.168.1.12:3000/api/hello"
  ```

  解决：系统设置里给该应用授予「本地网络」权限（`pm grant` / `appops set` 需要 root，普通 adb 改不动）。`adb reverse` 也绕不过——回环同样在拦截范围内。
- 主动 `abort()` 会打上中断标记，避免随后到达的 `fail` 回调把退回的 `ready` 状态覆盖成失败。
- `progress` 高频触发，**不回写 `v-model`**：百分比只通过 `progress` 事件回传；`v-model` 在 `select` / 状态变化（`uploading` → `success` / `fail`）/ 删除 / 清空这些节点才同步。需要实时进度条请监听 `progress`。
- 外部整体替换 `v-model` 绑定的列表（引用变化且项的 `key` / `path` / `url` 有差异）时，组件会先中断所有进行中的上传再整体替换，避免旧回调改到新列表里的同 key 项。也就是说：只有「换一批数据」才整体替换绑定值，单纯追加请用组件方法或事件里的列表。
- 项不带 `key` 时，组件按「`url` / `path` + 文件名 + 大小」推导稳定 key，同一份数据重复归一化得到的结果不变，所以单向绑定（只传初始列表、不接回写）也不会被误判成「换了列表」而打断上传。自己生成 key 的写法同样受支持，组件优先使用外部给的值；同一列表内出现重复 key 时，后出现的项会退回随机 key。
- `disabled` 会同时拦住四件事：选择入口、删除按钮、`upload()` 方法、失败项的重试。`abort()` 不受限制，随时可中断。
- `mix` 在 Web / 小程序回退到 `uni.chooseFile`，此时无法同时限定只选图片与视频之外的类型。
- `mix` 在 App 端优先用 `uni.chooseMedia`，但它来自独立原生模块 `uni-chooseMedia`：标准基座未内置时调用会报「`uni-chooseMedia` 模块不存在，请重新打自定义基座」。组件已做两级兜底——同步抛错用 `try/catch` 捕获、异步 `fail` 里匹配 errMsg，都会降级为 ActionSheet 询问「选择图片 / 选择视频」后走 `chooseImage` / `chooseVideo`，因此不开自定义基座也能用。若必须要「一次混选图片和视频」的系统面板，再打自定义基座并勾选该模块。
