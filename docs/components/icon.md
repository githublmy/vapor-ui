---
pageClass: has-phone-preview
---

# Icon 图标

图标，内置 599 个 iconfont 字形（含标准别名共 601 个图标名称），支持尺寸、6 档语义色、自定义颜色、压在品牌色块上的前景色，并提供自定义字体图标集、图片图标（含浅/深色双图）与单次字体族覆写三条扩展通道。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="icon" title="Icon 图标" />

## 基础用法

```html
<vp-icon name="search"></vp-icon>
<vp-icon name="heart" type="danger" :size="24"></vp-icon>
<vp-icon name="close" color="#909399" @click="onClose"></vp-icon>
```

## 前景色（压在色块上）

除 6 档 `type` 配色外，还有一个「压在品牌色块上」的前景色（浅色模式白字、深色模式深底文字），用于实心按钮里的图标、复选框里的对勾这类场景，通过 `on-bg` 属性开启：

```html
<vp-icon name="check" :size="12" on-bg></vp-icon>
```

## 尺寸写法

数字与纯数字字符串按 px 处理，带单位的字符串原样透传给 CSS：

```html
<vp-icon name="star" :size="24" />     <!-- 24px -->
<vp-icon name="star" size="24" />       <!-- 24px -->
<vp-icon name="star" size="24px" />     <!-- 24px -->
<vp-icon name="star" size="40rpx" />    <!-- rpx -->
<vp-icon name="star" size="1.5rem" />   <!-- rem -->
```

## 自定义图标扩展

由于 App 蒸汽模式不支持 `::before` / `::after` 伪元素且默认启用样式隔离 2.0，组件库提供一套跨 App / Web / 微信小程序一致的扩展方案。**全局注册后，全库所有支持 `icon` 属性的组件（`vp-button`、`vp-tag`、`vp-toast`、`vp-notify`、`vp-fab`、`vp-back-top`、`vp-collapse-item` 等）均可直接通过 `prefix:name` 或图片路径使用自定义图标。**

### 扩展方式选型对比

| 方式 | 适用场景 | 是否手写码点 | 特点与区别 |
| --- | --- | --- | --- |
| `registerIconfont` | 已从 iconfont.cn「下载至本地」（推荐） | 否 | 直接导入 `iconfont.json`，三端原生支持 JSON 导入、零额外请求，需配合 `source` 或 `@font-face` 加载字体文件 |
| `registerIconfontCss` | 直接消费 iconfont.cn 在线 CSS 链接或 CSS 文本 | 否 | 自动从 CSS 中同时提取 `font-family`、分端 `.ttf`/`.woff2` 字体地址与全部码点；在线拉取需在 `App.uvue` 中用 `uni.request` 获取文本 |
| `registerIconSet` | 只需要接入少量图标，或不使用 iconfont.cn | 是 | 手动传入 `fontFamily`、`source` 与 `glyphs` 映射，灵活轻量，按 `prefix:name` 隔离命名空间 |
| `registerIcons` | 追加无前缀图标名，或覆盖内置同名图标 | 是 | 写入默认命名空间（如覆盖内置 `search` 图标），不传 `prefix` 时全局直接用 `name="xxx"` |
| 图片图标 / `registerImageIcons` | 多色品牌图标、Logo、少量彩色图标 | 否 | 自动切入 `<image>` 渲染，保留原图色彩；支持直传路径或注册 `{ light, dark }` 浅深色双图 |
| `fontFamily` 属性 | 临时使用外部字体（如 App 内置 `uni-icon`） | 是 | 无需注册，单次调用直接传 `font-family` 与显式码点 |

### 在哪里注册（提前全局注册 vs 当前页面注册）

- **推荐：提前全局注册一次**（放在 `main.ts` 或 `App.uvue` 的 `onLaunch`）：
  1. 注册表为全局单例，启动时注册一次，所有页面与组件直接可用；
  2. 微信小程序 `wx.loadFontFace({ global: true })` 官方要求在 `App` 启动阶段调用才能稳定全局生效；
  3. 启动阶段即开始预加载字体，进入业务页时减少图标首帧空白；即使异步请求完成晚于首屏渲染，内部响应式版本号也会自动刷新已挂载的 `vp-icon`。
- **可选：分包/单页按需注册**：
  - 若图标仅用于某个独立页面，可在该页 `<script setup>` 顶层调用注册（内部按字体族+源地址自动去重，重复进页不会重复加载）；
  - **注意**：不要在页面 `onUnmounted` 中调用 `unregisterIconSet` / `unregisterImageIcons`，否则同页 `reLaunch` 或热更新时，旧实例卸载晚于新实例 `setup` 执行，会把刚注册的图标清空。

### 方式一：本地 `iconfont.json` 导入（推荐）

从 iconfont.cn 点击「下载至本地」，将字体文件放到宿主工程 `/static/fonts/`，在 `main.ts` 或 `App.uvue` 中直接导入 `iconfont.json`：

```ts
// main.ts 或 App.uvue
import bizJson from '@/static/fonts/iconfont.json'
import { registerIconfont } from '@/uni_modules/vapor-ui/utils'

registerIconfont('biz', bizJson, {
	source: {
		app: '/static/fonts/iconfont.ttf',                   // App：本地 ttf
		web: '/static/fonts/iconfont.woff2',                 // Web：本地 woff2（自动适配子路径 base）
		mp: 'https://cdn.example.com/fonts/iconfont.woff2'   // 小程序：HTTPS 或 base64 data URI
	}
})
```

### 方式二：直接解析 `iconfont.css`（在线链接 / CSS 文本）

如果直接拿到 iconfont.cn 的在线 CSS 链接（如 `https://at.alicdn.com/t/a/font_xxxx.css`），在 `App.uvue` 的 `onLaunch` 中拉取 CSS 文本并交给 `registerIconfontCss`，无需手写 `fontFamily`、`source` 与 `glyphs`：

```ts
// App.uvue
import { registerIconfontCss } from '@/uni_modules/vapor-ui/utils'

onLaunch(() => {
	uni.request({
		url: 'https://at.alicdn.com/t/a/font_5084034_6ahbnv8v8sr.css',
		dataType: 'text',
		success(res) {
			if (typeof res.data == 'string') {
				// stripPrefix: 'icon-' 会把 .icon-weixin 归一化为 weixin，使用时写 ext:weixin
				registerIconfontCss('ext', res.data, { stripPrefix: 'icon-' })
			}
		}
	})
})
```

> 生产微信小程序使用在线 CSS/字体链接时，建议将资源托管到自有 HTTPS CDN（开启 CORS `Access-Control-Allow-Origin: *`），并将域名加入微信后台 `request` 合法域名；如希望零额外 `uni.request`，优先选用「方式一」本地 `iconfont.json`。

### 方式三：手动注册命名图标集 `registerIconSet`

只需接入少量图标时，可直接注册命名图标集。`source` 中 iconfont.cn 复制出来的协议相对链接（`//at.alicdn.com/...`）会自动补全为 `https://...`：

```ts
// App.uvue onLaunch 或 main.ts
import { registerIconSet } from '@/uni_modules/vapor-ui/utils'

registerIconSet('ext', {
	fontFamily: 'iconfont-5084034',
	// 若已在 App.uvue 中通过 @font-face 声明字体，可省略 source
	source: {
		app: '//at.alicdn.com/t/a/font_5084034_6ahbnv8v8sr.ttf?t=1787118934642',
		web: '//at.alicdn.com/t/a/font_5084034_6ahbnv8v8sr.woff2?t=1787118934642',
		mp: '//at.alicdn.com/t/a/font_5084034_6ahbnv8v8sr.woff2?t=1787118934642'
	},
	glyphs: {
		youxiang: 'e603',      // 十六进制码点（最简）
		weixin: '&#xe653;',    // 直接粘贴 iconfont Unicode 页签的 HTML 实体
		weibo: '\\ue654',      // 转义字符串
		xiazai: '\ue773'       // Unicode 字符（也支持十进制数字如 59251）
	}
})
```

#### `glyphs` 里的码点值从哪来？

`glyphs` 的**键**是你自定义的图标名，**值**是图标在字体文件里的 Unicode 码点（位于私用区 `E000–F8FF`），在 iconfont.cn 上有三处可直接获取：

1. **Unicode 页签**：每个图标下方显示的 `&#xe603;`，可直接粘贴或只写 `e603`；
2. **`iconfont.json`**：下载包内每条字形的 `"unicode": "e603"` 或 `"unicode_decimal": 58883`（推荐直接走 `registerIconfont`，无需手抄）；
3. **`iconfont.css`**：`.icon-youxiang:before { content: "\e603"; }` 中的 `e603`（推荐直接走 `registerIconfontCss`，无需手抄）。

### 方式四：扩充或覆盖默认命名空间 `registerIcons`

不传 `prefix` 时写入默认命名空间，既可以追加无前缀图标名，也可以用业务字体覆盖内置同名图标：

```ts
import { registerIcons } from '@/uni_modules/vapor-ui/utils'

registerIcons(
	{
		'my-home': 'e610', // 新增无前缀图标：<vp-icon name="my-home" />
		search: 'e611'     // 覆盖内置 search 图标
	},
	{
		fontFamily: 'biz-icons',
		source: {
			app: '/static/fonts/biz.ttf',
			web: '/static/fonts/biz.woff2',
			mp: 'https://cdn.example.com/fonts/biz.woff2'
		}
	}
)
```

### 在页面与其他组件中使用已注册图标

注册完成后，除 `<vp-icon>` 外，所有接收 `icon` 属性的组件均可直接生效（并自动继承主题色、`on-bg` 反色与深浅色自适应）：

```html
<!-- vp-icon：支持 prefix:name 或 prefix + name 两种写法 -->
<vp-icon name="ext:weixin" type="success" :size="24" />
<vp-icon prefix="ext" name="weibo" type="danger" :size="24" />

<!-- 跨组件直接复用 -->
<vp-button icon="ext:weixin" type="success">外部 iconfont</vp-button>
<vp-tag icon="ext:youxiang" type="primary">自定义标签</vp-tag>
<vp-collapse-item title="详情" icon="ext:youxiang" />
```

```ts
// 命令式 API 同样直接生效
import { toast, notify } from '@/uni_modules/vapor-ui/utils'

toast.show({ message: '已发送邮件', icon: 'ext:youxiang' })
notify.success({ message: '微信通知已开启', icon: 'ext:weixin' })
```

### 方式五：图片图标与浅/深色双图

直接传入图片 URL、本地静态路径（`/static/...`、`./...`）或 `data:image/...` 会自动切入 `<image>` 分支渲染（适合多色品牌图标），也可通过 `registerImageIcons` 注册命名图片图标并配置浅/深色双图自动切换：

```ts
// main.ts 或 App.uvue
import { registerImageIcons } from '@/uni_modules/vapor-ui/utils'

registerImageIcons({
	'brand:logo': {
		light: '/static/icons/logo-light.png',
		dark: '/static/icons/logo-dark.png'
	},
	'brand:medal': '/static/icons/medal.png'
})
```

```html
<vp-icon name="/static/logo.png" :size="24" />
<vp-icon name="brand:logo" :size="24" image-mode="aspectFit" />
<vp-button icon="/static/logo.png" variant="plain">图片图标</vp-button>
```

> 图片图标分支使用 `<image>` 渲染，保留原图色彩，不受 `type` / `color` / `onBg` 影响；若需随深浅色主题切换外观，请使用字体图标或 `registerImageIcons` 的 `{ light, dark }` 双图配置。

### 方式六：单次覆写 `fontFamily`（免注册）

不注册图标集时，可直接通过 `font-family` 指定外部字体族（如 App 端内置 `uni-icon` 或页面局部 `@font-face`），`name` 传入 Unicode 字符或显式码点转义（`\uea08`、`0xea08`、`&#xea08;`、`U+ea08`）：

```html
<vp-icon font-family="uni-icon" name="0xea08" type="success" :size="22" />
<vp-icon font-family="iconfont-5084034" name="0xe773" type="warning" :size="24" />
```

### `source` 三端路径与本地文件支持说明

`source` 支持按平台分别配置 `{ app, web, mp }`，受底层 `uni.loadFontFace` 平台能力决定，三端对本地路径和字体格式的要求如下：

| 平台键 | 支持本地路径 | 推荐格式与注意事项 |
| --- | --- | --- |
| `app`（Android / iOS / 鸿蒙） | **支持** | 写 `'/static/fonts/xxx.ttf'` 或 HTTPS 链接；本地文件必须放在宿主 `/static/` 目录才会随包编译；**Android 不支持 `woff` / `woff2`**，统一使用 `.ttf` 或 `.otf` |
| `web`（H5） | **支持** | 写 `'/static/fonts/xxx.woff2'` 或 HTTPS 链接；非根子路径部署（如 `/vapor-ui/demo/`）会自动拼接基址，无需手动加前缀 |
| `mp`（微信小程序） | **不支持本地文件路径** | 微信 `wx.loadFontFace` 仅支持 **HTTPS 链接（需配 CORS）** 或 **Base64 Data URI**（`'data:font/woff2;base64,...'`） |

> **小程序完全离线（不走 CDN）方案**：可将 `.woff2` 转为 Base64 传给 `source.mp: 'data:font/woff2;base64,...'`，或在宿主 `App.uvue` 中用 `#ifdef MP` 声明内嵌 Base64 的 `@font-face` 并省略 `source.mp`（注意控制主包体积，按需裁剪字形子集）。

## 属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `name` | `string` | `''` | 图标名称：支持内置图标名、已注册命名图标（`prefix:name`）、图片 URL/静态路径，或在显式传 `fontFamily` 时传 Unicode 码点；未命中时不渲染 |
| `prefix` | `string` | `''` | 已注册自定义图标集前缀（如 `ext`），与 `name` 组合等价于 `prefix:name` |
| `fontFamily` | `string` | `''` | 显式指定自定义字体族名，通过内联 `font-family` 覆盖默认 `vapor` 字体 |
| `imageMode` | `IconImageMode` | `'aspectFit'` | 图片图标缩放与裁剪模式，仅图片分支生效 |
| `size` | `number \| string` | `16` | 图标尺寸，数字按 px 处理，带单位原样透传给 CSS（图片分支同步设置宽高） |
| `type` | `'default' \| 'primary' \| 'success' \| 'warning' \| 'danger' \| 'info'` | `'default'` | 图标类型（配色，仅字体分支生效） |
| `color` | `string` | `''` | 自定义图标颜色，优先级高于 `type` 配色（仅字体分支生效） |
| `onBg` | `boolean` | `false` | 是否使用「压在色块上的前景色」（仅字体分支生效） |
| `customClass` | `string` | `''` | 根节点附加样式类 |

## 事件

| 事件 | 说明 | 参数 |
| --- | --- | --- |
| `click` | 点击图标 | `UniPointerEvent` |

## 扩展 API（从 `@/uni_modules/vapor-ui/utils` 导入）

| 方法 | 说明 |
| --- | --- |
| `registerIconSet(prefix, { fontFamily, glyphs, source? })` | 注册命名字体图标集，支持 `prefix:name` 与 `prefix` 属性；同字体族再次注册自动合并字形 |
| `registerIcons(glyphs, { fontFamily, prefix?, source? })` | 批量注册字体图标；不传 `prefix` 时写入默认命名空间（可扩充或覆盖内置图标） |
| `registerIconfont(prefix, iconfontJson, { fontFamily?, source? })` | 直接解析 iconfont.cn 导出的 `iconfont.json` 并注册 |
| `registerIconfontCss(prefix, cssText, { fontFamily?, source?, stripPrefix? })` | 直接解析 iconfont.cn 导出的 `iconfont.css` 文本，自动提取字体族、分端字体链接与码点映射并注册 |
| `registerImageIcons(map)` | 注册命名图片图标，支持单路径或 `{ light, dark }` 深浅色双图 |
| `unregisterIconSet(prefix)` / `unregisterImageIcons(names?)` | 注销指定自定义字体集或图片图标 |
| `hasIcon(name, options?)` / `resolveIcon(name, options?)` | 判断图标是否可渲染或获取解析结果 |
| `loadIconFont(fontFamily, source)` | 显式调用 `uni.loadFontFace({ global: true })` 加载字体并按字体族去重（自动补全 `//` 为 `https://` 并适配 Web 子路径） |

## 图标来源与底层说明

内置图标集来自 iconfont.cn 项目「vapor-ui」，共 599 个字形（含标准别名共 601 个名称），字体族名 `vapor`。完整清单见 `components/vp-icon/icons.ts`，名称取自 iconfont 的 `font_class`。

> **实现说明**：蒸汽模式（App 平台）不支持伪元素，字体图标必须 unicode 直显，因此组件不沿用 iconfont 默认的 Font Class 写法，而是由 `icons.ts` 与注册中心维护「名称 → 码点」映射后直接渲染进 `text` 节点。
>
> **内置字体加载**：App 三端使用插件自带的 `static/vapor-icons.ttf`（Android 不支持 woff/woff2），Web 使用 `static/vapor-icons.woff2`，小程序端因 `@font-face` 无法引用本地字体文件，改用 base64 内嵌 woff2（自包含，不依赖网络）。自定义字体族名应避免与 `'vapor'` 或系统字体重名。
>
> **行高**：App 原生 `text` 会按行高裁剪字形，组件在 App 端使用 `line-height: normal`，避免大尺寸图标顶部缺失。

## 全部图标

<IconGallery />

<script setup>
import IconGallery from '../.vitepress/theme/IconGallery.vue'
</script>
