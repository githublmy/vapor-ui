# 工具方法

支持从 `@/uni_modules/vapor-ui/utils` 统一导入，或按子路径（如 `utils/date`、`utils/id`、`utils/request`、`utils/toast`、`utils/icon`、`locale`）直接导入；全部工具模块均无顶层副作用，生产构建自动 Tree-Shaking，未使用的插件不会打入正式包：

```ts
import { createDate, solarToLunar, debounce, throttle, createId, createPersistedState } from '@/uni_modules/vapor-ui/utils'
```

`@` 指向项目根目录，也可用相对路径。

## createDate

链式日期工具，不传参数取当前时间。

```ts
createDate(input?: number | string | Date | null): DateTime
```

入参：毫秒时间戳、10 位秒级时间戳、日期字符串（`YYYY-MM-DD` / `YYYY/MM/DD`，可带 `HH:mm[:ss[.SSS]]`，日期与时间用空格或 `T`）、`Date`。纯数字字符串少于 10 位视为非法。未传取当前时间，显式 `null` 非法。

格式化：

```ts
createDate().format('YYYY-MM-DD HH:mm:ss')
```

| token | 含义 | 示例 |
| --- | --- | --- |
| `YYYY` / `YY` | 四位 / 两位年 | `2026` / `26` |
| `MM` / `M` | 两位 / 一位月 | `01` / `1` |
| `DD` / `D` | 两位 / 一位日 | `02` / `2` |
| `HH` / `H` | 两位 / 一位时（24h） | `03` / `3` |
| `mm` / `m` | 两位 / 一位分 | `04` / `4` |
| `ss` / `s` | 两位 / 一位秒 | `05` / `5` |
| `SSS` | 三位毫秒 | `006` |

方法：

| 方法 | 说明 |
| --- | --- |
| `startOf(unit)` / `endOf(unit)` | `day` / `month` / `year` 边界 |
| `startOfDay()` / `endOfDay()` | 当天 `00:00:00.000` / `23:59:59.999` |
| `startOfMonth()` / `endOfMonth()` | 当月首 / 末日 |
| `startOfYear()` / `endOfYear()` | 当年首 / 末日 |
| `daysInMonth()` | 当月天数 |
| `isLeapYear()` | 是否闰年 |
| `add(amount, unit)` / `subtract(amount, unit)` | 单位 `year/month/day/hour/minute/second`，数量可为负 |
| `toDate()` | 新 `Date`，非法返回 `null` |
| `valueOf()` / `timestamp()` | 毫秒时间戳，非法返回 `NaN` |
| `isValid()` | 是否合法 |

所有方法返回新实例，不修改原对象。非法时间不抛异常：`format()` 返回 `''`，`daysInMonth()` 返回 `0`，`isLeapYear()` 返回 `false`。年月加减会按目标月份天数收敛（1 月 31 日 + 1 月 = 2 月最后一天）。

## solarToLunar

中国农历与二十四节气转换（1900–2100，遵循 GB/T 33661-2017，零第三方依赖，不依赖 `Intl`）。

```ts
solarToLunar(year: number, month: number, day: number): LunarDate | null
getSolarTerm(year: number, month: number, day: number): string
getLunarDayLabel(year: number, month: number, day: number, showFestival?: boolean): LunarDayLabel
```

`LunarDate` 包含 `lunarYear` / `lunarMonth` / `lunarDay` / `isLeapMonth` / `monthText`（如 `冬月`、`闰六月`）/ `dayText`（如 `初一`、`廿五`）/ `fullText` / `ganZhiYear` / `zodiac` / `solarTerm` / `lunarFestival` / `solarFestival` / `festival` / `displayText` / `isFestival`。

## debounce

```ts
debounce(fn, wait = 300, options?: { leading?: boolean; trailing?: boolean })
```

连续调用停止 `wait` 毫秒后执行一次。默认 `leading: false`、`trailing: true`。

```ts
const search = debounce((kw: string) => { /* ... */ }, 300)
search('vapor')
search.cancel()   // 取消等待
search.flush()    // 立即执行等待中的调用
search.pending()  // 是否有等待中的调用
```

## throttle

```ts
throttle(fn, wait = 300, options?: { leading?: boolean; trailing?: boolean })
```

`wait` 毫秒内最多执行一次。默认 `leading: true`、`trailing: true`。同样返回 `cancel()` / `flush()` / `pending()`。

```ts
const onScroll = throttle((e: any) => { /* ... */ }, 100)
```

两者都保留原函数 `this` 与参数，调用返回原函数最近一次执行结果。

## createId

```ts
createId(prefix = '', length = 16, idCase: 'lower' | 'upper' = 'lower')
```

由「随机串 + 自增序号」组成，同一毫秒连续生成也不重复。

```ts
createId()                       // 16 位小写
createId('user-', 12)            // user-xxxxxxxxxxxx
createId('user-', 12, 'upper')   // user-XXXXXXXXXXXX
```

`length` 为 1–128，不含前缀。≤4 位时退化为自增序号（4 位约 168 万次、3 位约 4.7 万次、2 位约 1296 次、1 位约 36 次后回绕）。基于 `Math.random`，非加密安全，仅适合列表 key、临时节点 id。

## createPersistedState（Pinia 持久化）

Pinia 插件，基于 `uni.getStorageSync` / `uni.setStorageSync` 保存 store 状态。组件库不内置 Pinia，项目需自行安装。

```ts
// main.ts
import { createPinia } from 'pinia'
import { createPersistedState } from '@/uni_modules/vapor-ui/utils'

const pinia = createPinia()
pinia.use(createPersistedState({ prefix: 'pinia', debounce: 0 }))
```

```ts
// store
defineStore('user', () => {
	const token = ref('')
	const temp = ref('')
	return { token, temp }
}, {
	persist: {
		paths: ['token'],   // 只持久化 token；不传则整个 state
		prefix: 'myapp',    // key: myapp_user
		key: 'my_user',     // 指定后忽略 prefix 与 store id
		debounce: 200       // 写入防抖，0 为立即写入
	}
})
```

未声明 `persist` 的 store 不处理；只持久化 `ref` state，computed / methods 不会写入；数据走 JSON，`Date` 等值不能原样恢复。key 优先级：`persist.key` > `persist.prefix` > 全局 `prefix`，默认 `${prefix}_${store.$id}`。

## toast 全局轻提示

```ts
import { toast, showToast, showLoadingToast, hideToast } from '@/uni_modules/vapor-ui/utils'

toast.show('已保存')
toast.show({ message: '库存不足', type: 'warning', position: 'top' })
toast.loading({ message: '提交中...', forbidClick: true })
toast.loading({ message: '同步中...', loadingType: 'dots', overlay: true })
showToast({ message: '已加入收藏', icon: 'heart', iconSize: 24 })
hideToast()
```

| 参数 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `message` | `string` | `''` | 提示文字；`loading` 态可省略或留空（仅显示加载指示器） |
| `type` | `'none' \| 'success' \| 'error' \| 'warning' \| 'info' \| 'loading'` | `'none'` | 决定图标、加载态或背景主题色；`none` / `loading` 为深色半透明底 + 白字 |
| `position` | `'top' \| 'center' \| 'bottom'` | `'center'` | 距页面边缘 12% |
| `duration` | `number` | `1500` / `0` | 毫秒，`≤0` 不自动关闭；`loading` 态未显式传值时默认 `0` |
| `icon` | `string` | `''` | `vp-icon` 的 `name`，优先级高于普通 `type` 默认图标；名称不存在时不显示，`loading` 态忽略 |
| `iconSize` | `number \| string` | `16` / `28` | 图标或加载指示器尺寸（普通默认 `16`，`loading` 默认 `28`） |
| `loadingType` | `'circular' \| 'dots'` | `'circular'` | 加载指示器样式（仅 `loading` 态生效） |
| `forbidClick` | `boolean` | `false` | 渲染透明全屏防穿透遮罩并锁定背景滚动 |
| `overlay` | `boolean` | `false` | 渲染半透明暗色背景遮罩（自动启用防穿透） |

要点：

- 状态是模块级 `ref` 单例，任何 `.ts`（含请求封装）都能直接调用，不需要组件实例；但页面必须放置 `<vp-toast />` 才会渲染。
- `toast.loading()` 无参时自动取当前语言包 `common.loading`；`toast.success/error/warning/info` 第二参数支持位置字符串或附加配置对象。
- 同一时刻只保留一条，重复调用会覆盖并重新计时；从 `loading` 覆盖切换到普通提示时自动重置 `forbidClick` 与 `overlay`。
- 导入路径统一用 `@/uni_modules/vapor-ui/utils`，避免出现多份模块实例导致单例分裂。

## notify 全局消息通知

```ts
import { notify, showNotify, hideNotify } from '@/uni_modules/vapor-ui/utils'

notify.primary('收到一条新消息')
notify.success('保存成功')
notify.warning({ message: '当前网络不稳定', closeable: true, duration: 0 })
notify.danger('提交失败，请重试')
showNotify({ message: '浮动卡片通知', card: true, position: 'bottom' })
hideNotify()
```

页面末尾放置不绑定 `v-model` 的 `<vp-notify />` 即可作为命令式宿主；多页自动隔离并在页面切换时清理当前通知。

## imagePreview 全局图片预览

```ts
import { imagePreview, showImagePreview, closeImagePreview } from '@/uni_modules/vapor-ui/utils'

imagePreview.show(['https://example.com/1.jpg', 'https://example.com/2.jpg'])
const ctrl = showImagePreview({
	images: [{ url: 'https://example.com/1.jpg', title: '封面图' }],
	startPosition: 0,
	showToolbar: true,
	downloadable: true,
	onClose: ({ index, source }) => {}
})
ctrl.close() // 或 closeImagePreview()
```

页面末尾放置不绑定 `v-model` 的 `<vp-image-preview />` 即可作为命令式宿主；若未挂载宿主将在短等待后自动降级调用 `uni.previewImage`。

## locale 国际化

零依赖内置函数式国际化，默认内置简体中文（`zh-Hans`），英文包（`@/uni_modules/vapor-ui/locale/lang/en`）与自定义语种按需导入，支持 Tree-Shaking。

```ts
import {
	setLocale,
	addLocale,
	followSystemLocale,
	syncSystemLocale,
	getSystemLocale,
	useLocale
} from '@/uni_modules/vapor-ui/locale' // 也可从 '@/uni_modules/vapor-ui/utils' 导入
import en from '@/uni_modules/vapor-ui/locale/lang/en'

// 1. 跟随系统语言（Web / 小程序自动监听 onLocaleChange；App 端在 App.uvue onAppShow 调 syncSystemLocale()）
followSystemLocale({ en })

// 2. 手动切换或局部词条热覆写
setLocale('en', en)
setLocale('zh-Hans')
addLocale('zh-Hans', { modal: { confirm: '我知道了' } })

// 3. 业务侧扩展新语种（无需修改组件库源码，未翻译项自动回退 zh-Hans）
setLocale('ja', { modal: { confirm: '確認', cancel: 'キャンセル' } })
```

要点：

- 覆盖 13 个含内置文案组件（`vp-action-sheet` / `vp-modal` / `vp-picker` / `vp-datetime-picker` / `vp-calendar` / `vp-empty` / `vp-image` / `vp-page-list` / `vp-read-more` / `vp-search` / `vp-select` / `vp-tree` / `vp-upload`）及 `utils/form.ts`、`utils/request/utils.ts`。
- 优先级：组件显式 `props` > 当前语言包 > `fallbackLocale`（默认 `zh-Hans`）。
- BCP 47 自动归一化：`zh-CN`/`zh_CN` → `zh-Hans`，`zh-TW`/`zh-HK` → `zh-Hant`，`en-US`/`en-GB` → `en`。

## 自定义图标扩展（icon）

面向蒸汽模式（无伪元素 + 样式隔离 2.0）提供全局自定义字体集与图片图标注册，注册后全库带 `icon` 属性的组件（`vp-button` / `vp-tag` / `vp-toast` / `vp-notify` / `vp-fab` / `vp-back-top` / `vp-collapse-item` 等）直接支持 `prefix:name` 与图片路径：

```ts
import {
	registerIconSet,
	registerIcons,
	registerIconfont,
	registerIconfontCss,
	registerImageIcons,
	unregisterIconSet,
	unregisterImageIcons,
	hasIcon,
	resolveIcon,
	loadIconFont
} from '@/uni_modules/vapor-ui/utils'

// 1. 命名字体图标集（码点支持 '\ue601' / 'e601' / '0xe601' / '&#xe601;' / 数字；// 协议相对链接自动补全 https://）
registerIconSet('biz', {
	fontFamily: 'biz-icons',
	source: {
		app: '/static/fonts/biz.ttf',
		web: '/static/fonts/biz.woff2',
		mp: '//at.alicdn.com/t/c/font_xxxx.woff2'
	},
	glyphs: { vip: 'e601', coupon: '\ue602' }
})

// 2. 直接解析 iconfont.cn 导出的 iconfont.json 或 iconfont.css 文本
registerIconfont('brand', iconfontJson, { source: ... })
registerIconfontCss('ext', iconfontCssText, { stripPrefix: 'icon-' })

// 3. 默认命名空间追加或覆盖内置图标
registerIcons({ search: 'e900', 'my-logo': 'e901' }, { fontFamily: 'biz-icons' })

// 4. 命名图片图标（支持浅/深色双图自动切换）
registerImageIcons({
	'brand:logo': { light: '/static/logo-light.png', dark: '/static/logo-dark.png' }
})
```

要点：

- **注册位置**：优先在 `App.uvue` `onLaunch` 或 `main.ts` 提前全局注册一次（契合微信小程序 `global: true` 要求且全站通用）；若单页局部注册，切勿在 `onUnmounted` 中调用 `unregisterIconSet` / `unregisterImageIcons`，避免同页 `reLaunch` 或热更新时旧实例卸载清空新注册。
- **方式选型**：本地下载包优先 `registerIconfont` 直接导入 `iconfont.json`（三端原生支持、免手写码点与额外请求）；消费在线 CSS 链接在 `App.uvue` `onLaunch` 中 `uni.request` 拉取文本后交 `registerIconfontCss(prefix, cssText, { stripPrefix: 'icon-' })`；少量图标可用 `registerIconSet`。
- **三端路径差异**：`app` 支持本地 `/static/...ttf`/`.otf`（Android 不支持 woff/woff2）；`web` 支持本地 `/static/...woff2`（自动适配子路径基址）；`mp`（微信小程序）不支持本地文件路径，需传 HTTPS（配 CORS）或 `'data:font/woff2;base64,...'`（或在 `App.uvue` 用 `#ifdef MP` 声明内嵌 Base64 `@font-face` 后省略 `source.mp`）。
- `<vp-icon name="/static/logo.png" />`、`https://...`、`data:image/...` 可直接渲染图片图标，拦截 `javascript:` 等不安全协议。
- 临时使用外部字体（如 `uni-icon`）可直接写 `<vp-icon font-family="uni-icon" name="0xea08" />`。
