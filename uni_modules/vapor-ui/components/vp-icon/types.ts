/**
 * vp-icon 图标与自定义图标扩展类型定义
 */

/** 图标语义配色档位 */
export type IconType = 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'info'

/** 图片图标缩放与裁剪模式（与 uni-app x image 组件 mode 一致） */
export type IconImageMode =
	| 'scaleToFill'
	| 'aspectFit'
	| 'aspectFill'
	| 'widthFix'
	| 'heightFix'
	| 'top'
	| 'bottom'
	| 'center'
	| 'left'
	| 'right'
	| 'top left'
	| 'top right'
	| 'bottom left'
	| 'bottom right'

/** 图标码点输入形态：支持 Unicode 字符、十六进制/十进制码点字符串、HTML 实体与数字码点 */
export type IconGlyphInput = string | number

/** 分平台自定义字体资源地址 */
export type IconFontSourcePlatformMap = {
	/** App 三端字体地址（Android 仅支持 ttf / otf，本地文件需放在宿主 /static 目录） */
	app? : string
	/** Web 端字体地址（推荐使用体积更小的 woff2） */
	web? : string
	/** 小程序端字体地址（微信小程序 uni.loadFontFace 需 HTTPS 链接或 base64 data URI） */
	mp? : string
}

/** 自定义字体资源：单字符串或按端映射 */
export type IconFontSource = string | IconFontSourcePlatformMap

/** 平台标识（用于纯逻辑按端解析字体资源） */
export type IconPlatform = 'app' | 'web' | 'mp'

/** 注册命名图标集的配置项 */
export type IconSetOptions = {
	/** 字体族名（需与 @font-face 或 source 对应） */
	fontFamily : string
	/** 图标名 → 码点映射表 */
	glyphs : Record<string, IconGlyphInput>
	/** 可选字体资源，传入后自动调用 uni.loadFontFace 全局加载并按字体族去重 */
	source? : IconFontSource
}

/** 向默认命名空间或指定前缀批量注册图标的配置项 */
export type RegisterIconsOptions = {
	/** 字体族名 */
	fontFamily : string
	/** 可选图标集前缀；留空时注册到默认命名空间（可扩充或覆盖内置图标） */
	prefix? : string
	/** 可选字体资源 */
	source? : IconFontSource
}

/** iconfont.cn 导出的单个字形条目 */
export type IconfontGlyphItem = {
	font_class? : string
	name? : string
	unicode? : string
	unicode_decimal? : number
}

/** iconfont.cn 导出的 iconfont.json 精简结构 */
export type IconfontJson = {
	font_family? : string
	css_prefix_text? : string
	glyphs? : IconfontGlyphItem[]
}

/** 解析 iconfont.json 后的标准结果 */
export type ParsedIconfontResult = {
	fontFamily : string
	glyphs : Record<string, string>
}

/** registerIconfont 可选配置 */
export type RegisterIconfontOptions = {
	/** 覆盖 iconfont.json 中的 font_family */
	fontFamily? : string
	/** 可选字体资源，传入后自动调用 uni.loadFontFace 加载 */
	source? : IconFontSource
}

/** 解析 iconfont.css 后的结果 */
export type ParsedIconfontCssResult = {
	fontFamily : string
	glyphs : Record<string, string>
	source : IconFontSourcePlatformMap
}

/** registerIconfontCss 可选配置 */
export type RegisterIconfontCssOptions = {
	/** 覆盖 CSS 中的 font-family */
	fontFamily? : string
	/** 覆盖 CSS 中提取的字体资源 */
	source? : IconFontSource
	/** 剥离图标类名前缀（如 'icon-'，不传时保留完整类名） */
	stripPrefix? : string
}

/** 命名图片图标资源：单图或浅/深色双图 */
export type ImageIconInput = string | {
	light : string
	dark? : string
}

/** 图标解析可选参数 */
export type ResolveIconOptions = {
	/** 显式指定的已注册图标集前缀（优先级高于 name 中的 prefix:name） */
	prefix? : string
	/** 显式指定的字体族（如 uni-icon 或局部 @font-face 字体名） */
	fontFamily? : string
	/** 当前是否为深色模式（用于命名图片图标自动选择 dark 资源） */
	isDark? : boolean
}

/** 图标解析结果 */
export type ResolvedIcon =
	| { kind : 'none' }
	| { kind : 'font'; glyph : string; fontFamily : string; isBuiltin : boolean }
	| { kind : 'image'; src : string }

/** 字体动态加载结果 */
export type IconLoadFontResult = {
	loaded : boolean
	family : string
	source : string
	skipped : boolean
}
