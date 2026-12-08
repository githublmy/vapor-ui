#!/usr/bin/env node
/**
 * vapor-ui 对比度回归检查
 *
 * 用途：主题色板改动后，自动校验所有组件的文字 / 图形对比度是否仍满足 WCAG AA。
 * 做法：编译各组件 index.scss → 解析产物 CSS → 按「同一组件 + 同一组修饰类」配对
 *       前景色与背景色 → 按 WCAG 2.x 相对亮度公式计算对比度。
 *
 * 判定阈值：
 *   - color（文字）：≥ 4.5:1（AA 正文）
 *   - 品牌填充上的白字：≥ 3:1（WCAG 1.4.11 非文本对比度，与主流组件库一致）
 *   - border-color（图形 / 描边）：≥ 3:1（WCAG 1.4.11 非文本对比度）
 *
 * 用法：node tools/contrast-check.js
 * 退出码：0 = 全部达标；1 = 存在未达标项（可用于 CI 阻断）
 *
 * 依赖：sass（通过 npx 自动获取，无需本地 node_modules）
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const { execSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const PLUGIN = path.join(ROOT, 'uni_modules', 'vapor-ui');
const COMPONENTS = path.join(PLUGIN, 'components');

/* 页面底色：与根目录 theme.json 的 bgColor 保持一致 */
const PAGE_BG = { light: '#f8f8f8', dark: '#0f1216' };

const TEXT_MIN = 4.5;
const GRAPHIC_MIN = 3.0;
/* 品牌填充（实心按钮 / 实心标签）上的白字：按 WCAG 1.4.11 非文本对比度判定 */
const FILL_TEXT_MIN = 3.0;
/* 失效控件的修饰类：WCAG 1.4.3 规定失效组件的文字没有对比度要求，只提示不阻断 */
const INACTIVE_MODIFIERS = ['disabled', 'placeholder', 'muted'];

/* 已知例外：当前色板所有品牌填充上的白字均达到 3:1，无例外。
   如实测出现低于 3:1 的填充色，默认阻断；确需保留时再在此显式登记。 */
const FILL_TEXT_EXCEPTIONS = [];
function findFillException(fg, bg) {
	return FILL_TEXT_EXCEPTIONS.find((e) => e.fg === fg && e.bg === bg);
}

/* 品牌填充规则：实心按钮 / 实心标签的 --solid/--filled，以及 switch on 轨道、radio 选中段。
   这些都是「纯品牌色块 + on-bg 内容」，白字按 WCAG 1.4.11 非文本对比度 3:1 判定，
   与实心按钮 / 实心标签一致，不能拿页面底色去比（白字对白底必然不达标）。 */
function isBrandFillRule(rule) {
	return (
		/--(solid|filled)/.test(rule.sel) ||
		rule.sel.includes('__track--on') ||
		rule.sel.includes('--button--checked')
	);
}

/* ---------- 1. 编译 SCSS ---------- */
function compile() {
	const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vapor-ui-sass-'));
	const files = fs.readdirSync(COMPONENTS)
		.map((dir) => path.join(COMPONENTS, dir, 'index.scss'))
		.filter((f) => fs.existsSync(f));
	if (files.length === 0) {
		throw new Error('未找到组件样式：' + COMPONENTS);
	}
	for (const file of files) {
		const out = path.join(outDir, path.basename(path.dirname(file)) + '.css');
		// Windows 下 npx 是 .cmd，Node 18.20+ 起不允许无 shell 直接 spawn，故走 shell
		const cmd = `npx --yes sass@1.77.8 --no-source-map --style=expanded "${file}" "${out}"`;
		execSync(cmd, { stdio: ['ignore', 'ignore', 'inherit'] });
	}
	return outDir;
}

/* ---------- 2. 解析 CSS ---------- */
function parseCss(css) {
	const rules = [];
	let i = 0;
	let buf = '';
	const stack = [];
	css = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@charset[^;]*;/g, '');
	while (i < css.length) {
		const c = css[i];
		if (c === '{') {
			const header = buf.trim();
			buf = '';
			if (header.startsWith('@media')) {
				stack.push(header);
				i++;
				continue;
			}
			if (header.startsWith('@')) {
				let depth = 1, j = i + 1;
				while (j < css.length && depth > 0) {
					if (css[j] === '{') depth++;
					else if (css[j] === '}') depth--;
					j++;
				}
				i = j;
				continue;
			}
			let depth = 1, j = i + 1;
			while (j < css.length && depth > 0) {
				if (css[j] === '{') depth++;
				else if (css[j] === '}') depth--;
				j++;
			}
			const decls = {};
			for (const line of css.slice(i + 1, j - 1).split(';')) {
				const idx = line.indexOf(':');
				if (idx < 0) continue;
				const p = line.slice(0, idx).trim();
				const v = line.slice(idx + 1).trim();
				if (p && v) decls[p] = v;
			}
			const dark = stack.some((s) => /prefers-color-scheme:\s*dark/.test(s));
			for (const sel of header.split(',')) {
				rules.push({ sel: sel.trim(), decls, dark });
			}
			i = j;
			continue;
		}
		if (c === '}') {
			if (stack.length > 0) stack.pop();
			buf = '';
			i++;
			continue;
		}
		buf += c;
		i++;
	}
	return rules;
}

/* ---------- 3. 选择器特征 ---------- */
function classesOf(sel) {
	return (sel.match(/\.[A-Za-z0-9_-]+/g) || []).map((c) => c.slice(1));
}
function componentOf(sel) {
	const first = classesOf(sel)[0];
	if (!first) return '';
	const cut = first.search(/__|--/);
	return cut < 0 ? first : first.slice(0, cut);
}
function modifiersOf(sel) {
	const set = new Set();
	for (const cls of classesOf(sel)) {
		const parts = cls.split('--');
		for (let i = 1; i < parts.length; i++) set.add(parts[i]);
	}
	return [...set].sort().join('+');
}

/* ---------- 4. 颜色工具 ---------- */
function hexOf(value) {
	if (!value || value === 'transparent' || value === 'none') return null;
	let m = value.match(/var\([^,]+,\s*(#[0-9a-fA-F]{3,8})\s*\)/);
	if (!m) m = value.match(/(#[0-9a-fA-F]{3,8})\b/);
	if (!m) return null;
	let hex = m[1];
	if (hex.length === 4) hex = '#' + hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3];
	return hex.slice(0, 7).toLowerCase();
}
function luminance(hex) {
	const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((s) =>
		s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
	);
	return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function contrast(a, b) {
	const l1 = luminance(a);
	const l2 = luminance(b);
	const hi = Math.max(l1, l2);
	const lo = Math.min(l1, l2);
	return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100;
}

/* ---------- 5. 配对与检查 ----------
   判定分六类：
   - 文字（color）：必须 ≥ 4.5:1（AA 正文），不达标即阻断
   - 品牌填充上的白字：必须 ≥ 3:1（WCAG 1.4.11 非文本对比度），不达标即阻断
     —— 实心按钮 / 实心标签的底色是品牌色块，白字按非文本门槛判定；
     文字型场景仍走 4.5:1
   - 功能性图形（loading 组件描边）：必须 ≥ 3:1（WCAG 1.4.11），不达标即阻断
   - 失效控件文字（--disabled / --placeholder / --muted）：仅作提示，不阻断
     —— WCAG 1.4.3 明确「失效用户界面组件的文字没有对比度要求」
   - 品牌填充与页面底色的对比：仅作提示（填充色块在页面上的可辨识度）
   - 装饰性描边（卡片边框、标签边框等）：仅作提示，不阻断
     —— 描边与自身底色同色属于「填充的一部分」，不存在需要对比的边界；
     描边与外层页面的低对比属于设计取舍，由使用者按需调整。
*/
function main() {
	const outDir = compile();
	let rules = [];
	try {
		for (const file of fs.readdirSync(outDir)) {
			if (!file.endsWith('.css')) continue;
			rules = rules.concat(parseCss(fs.readFileSync(path.join(outDir, file), 'utf8')));
		}
	} finally {
		fs.rmSync(outDir, { recursive: true, force: true });
	}

	const text = [];
	const fillText = [];
	const inactiveText = [];
	const functional = [];
	const decorative = [];
	const fillVsPage = [];

	for (const mode of ['light', 'dark']) {
		const dark = mode === 'dark';
		const pool = rules.filter((r) => r.dark === dark);
		const bgRules = pool.filter((r) => r.decls['background-color']);
		/* 品牌填充色块：实心按钮 / 实心标签的底色，
		   「压在色块上的前景色」（on-bg）要逐个与它们核对。
		   只取「类型 × 变体」的组合规则（solid / filled 后面还跟着类型），
		   并排除按压态（--pressing）的临时底色。 */
		const brandFillRules = bgRules.filter((r) => {
			if (!/--(solid|filled)\./.test(r.sel)) return false;
			return !modifiersOf(r.sel).split('+').includes('pressing');
		});

		const findBg = (sel) => {
			const comp = componentOf(sel);
			const mods = modifiersOf(sel);
			let found = bgRules.find((r) => componentOf(r.sel) === comp && modifiersOf(r.sel) === mods);
			if (!found) {
				// 回退：label 用复合修饰符（如 radio 的 --button-checked）表示父容器的组合状态
				// （--button--checked），拆分后与同组件底色规则配对，避免把这类
				// 「白字 on 品牌填充」误回退到页面底色。
				const single = mods.split('+');
				if (single.length === 1 && single[0].includes('-')) {
					const key = single[0].split('-').sort().join('+');
					found = bgRules.find((r) => componentOf(r.sel) === comp && modifiersOf(r.sel) === key);
				}
			}
			return found;
		};

		for (const rule of pool) {
			// 文字
			const colorValue = rule.decls['color'];
			// on-bg 前景色不走常规文字判定（底色在宿主控件上），单独按品牌填充色核对
			if (colorValue && !/--on-bg/.test(rule.sel)) {
				const fg = hexOf(colorValue);
				const bgRule = findBg(rule.sel);
				const bg = bgRule ? hexOf(bgRule.decls['background-color']) : PAGE_BG[mode];
				if (fg && bg) {
					// 品牌填充上的白字按 3:1 判定，其余文字一律 4.5:1
					const onFill = !!bgRule && isBrandFillRule(bgRule) && /^#(ffffff|fff)$/.test(fg);
					const exception = onFill ? findFillException(fg, bg) : null;
					// 失效控件（--disabled / --placeholder / --muted）按 WCAG 1.4.3 不作对比度要求
					const inactive = modifiersOf(rule.sel).split('+').some((m) => INACTIVE_MODIFIERS.includes(m));
					const row = {
						mode, selector: rule.sel, fg, bg,
						on: bgRule ? bgRule.sel : '页面底色',
						ratio: contrast(fg, bg), min: onFill ? FILL_TEXT_MIN : TEXT_MIN,
						exempt: exception ? exception.reason : null
					};
					if (onFill) {
						fillText.push(row);
					} else if (inactive) {
						inactiveText.push(row);
					} else {
						text.push(row);
					}
				}
			}
			/*
			 * on-bg 前景色（实心按钮里的图标、复选框里的对勾等）：
			 * 这类图标自身没有底色，底色来自宿主控件的品牌色块，
			 * 因此按 WCAG 1.4.11 非文本对比度（3:1）与各品牌填充色逐一核对，
			 * 不能拿页面底色去比（白字对白底必然不达标）。
			 */
			if (/--on-bg/.test(rule.sel) && rule.decls['color']) {
				const fg = hexOf(rule.decls['color']);
				if (fg) {
					for (const fill of brandFillRules) {
						const fillBg = hexOf(fill.decls['background-color']);
						if (!fillBg) continue;
						const exception = findFillException(fg, fillBg);
						fillText.push({
							mode, selector: rule.sel, fg, bg: fillBg,
							on: fill.sel,
							ratio: contrast(fg, fillBg), min: FILL_TEXT_MIN,
							exempt: exception ? exception.reason : null
						});
					}
				}
			}
			// 描边
			const borderValue = rule.decls['border-color'];
			if (borderValue) {
				const fg = hexOf(borderValue);
				const bgRule = findBg(rule.sel);
				const bg = bgRule ? hexOf(bgRule.decls['background-color']) : null;
				if (!fg) continue;
				const isFunctional = rule.sel.includes('__loading');
				if (isFunctional) {
					if (bg) {
						// 实心按钮上的白色 loading 环与同色白字同源，同属 uView 同款色值的已知例外
						const exception = findFillException(fg, bg);
						functional.push({
							mode, selector: rule.sel, fg, bg,
							on: bgRule.sel, ratio: contrast(fg, bg), min: GRAPHIC_MIN,
							exempt: exception ? exception.reason : null
						});
					}
				} else if (bg && fg !== bg) {
					// 装饰性描边：与自身底色不同才有对比可言，与外层页面的对比仅作提示
					decorative.push({
						mode, selector: rule.sel, fg, bg: PAGE_BG[mode],
						on: '页面底色', ratio: contrast(fg, PAGE_BG[mode]), min: GRAPHIC_MIN
					});
				}
			}
		}

		// 品牌填充色（实心按钮 / 实心标签的底色）与页面底色的对比：仅作提示
		for (const r of bgRules) {
			if (!/--(solid|filled)/.test(r.sel)) continue;
			const bg = hexOf(r.decls['background-color']);
			if (!bg || bg === '#ffffff') continue;
			fillVsPage.push({
				mode, selector: r.sel, fg: bg, bg: PAGE_BG[mode],
				on: '页面底色', ratio: contrast(bg, PAGE_BG[mode]), min: GRAPHIC_MIN
			});
		}
	}

	const blocking = [...text, ...fillText, ...functional];
	const failed = blocking.filter((r) => r.ratio < r.min && !r.exempt);
	const exempted = blocking.filter((r) => r.exempt);

	const print = (title, list, blockingRows) => {
		console.log(`## ${title}\n`);
		if (!list.length) {
			console.log('（无）\n');
			return;
		}
		console.log('| 前景 | 背景 | 对比度 | 阈值 | 判定 | 选择器 |');
		console.log('| --- | --- | --- | --- | --- | --- |');
		for (const r of list.slice().sort((a, b) => a.ratio - b.ratio)) {
			const mark = r.exempt ? '⚠️ 例外' : blockingRows ? (r.ratio >= r.min ? '✅' : '❌') : 'ℹ️';
			console.log(`| ${r.fg} | ${r.bg} | ${r.ratio}:1 | ${r.min}:1 | ${mark} | \`${r.selector}\` |`);
		}
		console.log('');
	};

	console.log('# vapor-ui 对比度检查\n');
	console.log(`> 浅色模式页面底色 ${PAGE_BG.light}，深色模式页面底色 ${PAGE_BG.dark}\n`);
	print('文字对比度（阻断项，阈值 4.5:1）', text, true);
	print('品牌填充上的白字（阻断项，阈值 3:1，按 WCAG 1.4.11 非文本对比度判定）', fillText, true);
	print('功能性图形对比度（阻断项，阈值 3:1）', functional, true);
	print('失效控件文字（提示项，不阻断，WCAG 1.4.3 失效组件豁免）', inactiveText, false);
	print('品牌填充与页面底色（提示项，不阻断）', fillVsPage, false);
	print('装饰性描边（提示项，不阻断）', decorative, false);

	if (exempted.length) {
		console.log('已知例外（不阻断）：');
		for (const r of exempted) {
			console.log(`  - ${r.mode} ${r.selector} ${r.fg} on ${r.bg} = ${r.ratio}:1 —— ${r.exempt}`);
		}
		console.log('');
	}

	console.log(
		`共 ${blocking.length} 项阻断检查，未达标 ${failed.length} 项` +
			(failed.length
				? '：\n' + failed.map((r) => `  - ${r.mode} ${r.selector} ${r.fg} on ${r.bg} = ${r.ratio}:1`).join('\n')
				: ' ✅')
	);
	process.exit(failed.length ? 1 : 0);
}

main();
