#!/usr/bin/env node
/**
 * vapor-ui 图标资源生成
 *
 * 用途：把 iconfont.cn 导出的图标数据转成组件可直接使用的 TS 映射表与 @font-face 样式。
 * 背景：蒸汽模式（App 平台）不支持伪元素，字体图标必须用 unicode 直显，
 *       无法沿用 iconfont 默认的 Font Class 写法（.icon-xxx::before { content }），
 *       因此需要「图标名 → unicode 码点」的显式映射。
 *
 * 产出：
 *   1. components/vp-icon/icons.ts  —— 图标名 → unicode 码点映射 + 名称联合类型
 *   2. components/vp-icon/fonts.scss —— @font-face 声明（含平台条件编译）
 *
 * 字体在各端的加载方式（依据官方文档与 wot-ui-x 的实现）：
 *   - App 三端：本地 ttf。Android 不支持 woff/woff2，只能用 ttf；
 *     字体放在插件自带的 static 目录，组件样式用相对路径引用。
 *   - Web：本地 woff2，体积更小。
 *   - 小程序：@font-face 不支持引用本地字体文件（wx.loadFontFace 也仅接受 https 网络地址），
 *     故用 base64 内嵌 woff2，自包含且不依赖网络。
 *
 * 键的选择：用 iconfont 的 font_class 而非原始 name。
 *   原因：iconfont 的 name 允许重复（如「table」有两个码点 e833 / e9b5），
 *   而 font_class 是 iconfont 为去重生成的唯一标识（599 个全部唯一），
 *   且与 Font Class 方式下的 class 名一致，便于与 iconfont 官网对照。
 *
 * 校验：
 *   - font_class 重复 → 报错（同名会让映射表出现歧义）
 *   - unicode 缺失或非法 → 报错
 *   - unicode 落在私用区之外 → 报错（iconfont 的图标码点均在 U+E000~U+F8FF）
 *
 * 用法：node tools/build-icons.js
 * 退出码：0 = 生成成功；1 = 校验不通过
 *
 * 依赖：无（仅 Node 内置模块）
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const PLUGIN = path.join(ROOT, 'uni_modules', 'vapor-ui');
const SOURCE = path.join(ROOT, 'tools', 'icons', 'iconfont.json');
const WOFF2 = path.join(PLUGIN, 'static', 'vapor-icons.woff2');
const OUT_DIR = path.join(PLUGIN, 'components', 'vp-icon');
const OUT_TS = path.join(OUT_DIR, 'icons.ts');
const OUT_SCSS = path.join(OUT_DIR, 'fonts.scss');

/* iconfont 的图标码点固定落在 Unicode 私用区 */
const PUA_START = 0xe000;
const PUA_END = 0xf8ff;

/**
 * 把图标名规范化为可用的标识符
 * - 去掉首尾空白
 * - 仅保留字母、数字、连字符、下划线，其余替换为连字符
 * - 压缩连续连字符
 */
function normalizeName(raw) {
	return String(raw)
		.trim()
		.replace(/[^a-zA-Z0-9_-]+/g, '-')
		.replace(/-{2,}/g, '-')
		.replace(/^-|-$/g, '');
}

function main() {
	if (!fs.existsSync(SOURCE)) {
		console.error(`未找到图标源文件：${SOURCE}`);
		console.error('请从 iconfont.cn 项目的「下载至本地」中取得 iconfont.json，放入 static 目录后再运行。');
		process.exit(1);
	}

	const raw = fs.readFileSync(SOURCE, 'utf8');
	let data;
	try {
		data = JSON.parse(raw);
	} catch (e) {
		console.error(`iconfont.json 解析失败：${e.message}`);
		process.exit(1);
	}

	const glyphs = Array.isArray(data.glyphs) ? data.glyphs : [];
	if (glyphs.length === 0) {
		console.error('iconfont.json 中没有 glyphs 数据。');
		process.exit(1);
	}

	const errors = [];
	const entries = [];
	const seen = new Map();

	for (const glyph of glyphs) {
		// font_class 是 iconfont 生成的唯一标识；name 允许重复，不能直接做键
		const name = normalizeName(glyph.font_class);
		if (name === '') {
			errors.push(`图标 font_class 非法：${JSON.stringify(glyph.font_class)}（原始名 ${JSON.stringify(glyph.name)}）`);
			continue;
		}

		// unicode 字段是十六进制字符串（如 "e7d7"）
		const hex = String(glyph.unicode || '').trim();
		if (!/^[0-9a-fA-F]{4,6}$/.test(hex)) {
			errors.push(`${name} 的 unicode 非法：${JSON.stringify(glyph.unicode)}`);
			continue;
		}

		const code = parseInt(hex, 16);
		if (code < PUA_START || code > PUA_END) {
			errors.push(`${name} 的码点 U+${hex.toUpperCase()} 不在私用区 U+E000~U+F8FF 内`);
			continue;
		}

		if (seen.has(name)) {
			errors.push(`图标名重复：${name}（${seen.get(name)} 与 ${hex}）`);
			continue;
		}
		seen.set(name, hex);

		entries.push({ name, hex: hex.toLowerCase(), code });
	}

	// iconfont 原始 font_class 中存在个别超长截断名，补充标准语义别名并保留原名向下兼容
	const ICON_ALIASES = {
		'vertical-align-bottom': 'vertical-align-botto',
		'vertical-align-middle': 'vertical-align-middl'
	};
	for (const [alias, sourceName] of Object.entries(ICON_ALIASES)) {
		if (!seen.has(alias) && seen.has(sourceName)) {
			const hex = seen.get(sourceName);
			seen.set(alias, hex);
			entries.push({ name: alias, hex: hex.toLowerCase(), code: parseInt(hex, 16) });
		}
	}

	// 按名称排序，保证生成结果稳定可比对
	entries.sort((a, b) => a.name.localeCompare(b.name, 'en'));

	if (errors.length > 0) {
		console.error('图标数据校验未通过：\n');
		for (const e of errors) console.error(`  - ${e}`);
		process.exit(1);
	}

	const fontFamily = data.font_family || 'vapor';

	/* 生成 TS：映射表常量 + 名称联合类型 */
	const lines = [];
	lines.push('/**');
	lines.push(' * vp-icon 图标映射表（自动生成，请勿手工修改）');
	lines.push(' *');
	lines.push(' * 由 tools/build-icons.js 从 tools/icons/iconfont.json 生成。');
	lines.push(' * 数据源：iconfont.cn 项目「vapor-ui」（projectId 5258894）。');
	lines.push(' *');
	lines.push(' * 蒸汽模式不支持伪元素，字体图标必须 unicode 直显，');
	lines.push(' * 因此这里保存「图标名 → 码点」的显式映射，而非 iconfont 的 Font Class 写法。');
	lines.push(' *');
	lines.push(' * 值为 \\uXXXX 转义序列：运行时即 unicode 码点本身，可直接渲染进 text 节点。');
	lines.push(' *');
	lines.push(' * 重新生成：node tools/build-icons.js');
	lines.push(' */');
	lines.push('');
	lines.push(`/** 图标字体族名，与 @font-face 中声明的 font-family 保持一致 */`);
	lines.push(`export const iconFontFamily = '${fontFamily}'`);
	lines.push('');
	lines.push('/** 图标名 → unicode 码点 */');
	lines.push('export const iconGlyphs: Record<string, string> = {');
	for (const e of entries) {
		lines.push(`\t'${e.name}': '\\u${e.hex}',`);
	}
	lines.push('}');
	lines.push('');
	lines.push('/** 全部图标名的联合类型，供 name 属性做类型约束 */');
	lines.push('export type IconName =');
	entries.forEach((e) => {
		lines.push(`\t| '${e.name}'`);
	});
	lines.push('');
	lines.push('/**');
	lines.push(' * 注：不在此文件顶层执行 Object.keys(iconGlyphs) 导出数组，');
	lines.push(' * 以保持模块无顶层副作用、便于构建器 Tree-Shaking。');
	lines.push(' * 演示页或需要全量清单时可直接调用 Object.keys(iconGlyphs)。');
	lines.push(' */');
	lines.push('');

	fs.mkdirSync(OUT_DIR, { recursive: true });
	fs.writeFileSync(OUT_TS, lines.join('\n'), 'utf8');

	/* ---------- 生成 @font-face 样式 ---------- */
	if (!fs.existsSync(WOFF2)) {
		console.error(`未找到 woff2 字体文件：${WOFF2}`);
		console.error('小程序端需要它做 base64 内嵌，请先准备好字体文件。');
		process.exit(1);
	}

	const base64 = fs.readFileSync(WOFF2).toString('base64');

	const scss = [];
	scss.push('/**');
	scss.push(' * vp-icon 字体声明（自动生成，请勿手工修改）');
	scss.push(' *');
	scss.push(' * 由 tools/build-icons.js 生成。');
	scss.push(' *');
	scss.push(' * 平台差异：');
	scss.push(' *   - App 三端用插件自带的 ttf（Android 不支持 woff/woff2）');
	scss.push(' *   - Web 用本地 woff2，体积更小');
	scss.push(' *   - 小程序端 @font-face 无法引用本地字体文件，改用 base64 内嵌 woff2');
	scss.push(' *');
	scss.push(' * 包体提示（小程序主包治理）：');
	scss.push(' *   内嵌全量图标库 woff2 base64 约占 70KB+ 主包体积，且若业务未用到全部图标，');
	scss.push(' *   生产小程序推荐按需子集裁剪 tools/icons/iconfont.json 后重新执行 node tools/build-icons.js，');
	scss.push(' *   或改用 uni.loadFontFace 从 HTTPS CDN 按需加载字体，并将未使用的静态字体从主包移除。');
	scss.push(' *');
	scss.push(' * 字体族名沿用字体二进制文件内的真实名称，App 平台按此名注册到系统，');
	scss.push(' * 不宜随意改动，否则可能与系统内其它同名字体冲突导致字符显示为「?」。');
	scss.push(' */');
	scss.push('');
	scss.push('/** 图标字体族名：与下方 @font-face 一致，组件样式通过该变量引用 */');
	scss.push(`$vp-icon-font-family: '${fontFamily}';`);
	scss.push('');
	scss.push('@font-face {');
	scss.push(`\tfont-family: '${fontFamily}';`);
	scss.push('\t/* #ifdef APP */');
	scss.push("\tsrc: url('../../static/vapor-icons.ttf') format('truetype');");
	scss.push('\t/* #endif */');
	scss.push('\t/* #ifdef WEB */');
	scss.push("\tsrc: url('../../static/vapor-icons.woff2') format('woff2');");
	scss.push('\t/* #endif */');
	scss.push('\t/* #ifdef MP */');
	scss.push("\tsrc: url('data:font/woff2;base64," + base64 + "') format('woff2');");
	scss.push('\t/* #endif */');
	scss.push('}');
	scss.push('');

	fs.writeFileSync(OUT_SCSS, scss.join('\n'), 'utf8');

	console.log(`✅ 已生成 ${OUT_TS}`);
	console.log(`✅ 已生成 ${OUT_SCSS}`);
	console.log(`   图标数量：${entries.length}`);
	console.log(`   字体族名：${fontFamily}`);
	console.log(`   码点范围：U+${entries[0].hex.toUpperCase()} ~ U+${entries[entries.length - 1].hex.toUpperCase()}`);
	console.log(`   小程序端 base64 长度：${base64.length}`);
}

main();
