#!/usr/bin/env node
/**
 * vp-collapse / vp-collapse-item 纯函数核心逻辑回归测试
 *
 *   node tools/verify-collapse.mjs
 *
 * 借助 docs/node_modules 中的 esbuild 把 collapse-logic.ts 打入临时 bundle，
 * 覆盖：
 *   1. 合法 name 校验与类型敏感判等（严格区分数字 0 与字符串 '0'）；
 *   2. modelValue 归一化与手风琴 / 多开输出格式化；
 *   3. 面板展开 / 收起 / 强制开关状态推导；
 *   4. toggleAll 全展、全收、自动反选及禁用项保护；
 *   5. 注册表动态登记、更新、注销、缺省序号避让与首末位置计算；
 *   6. 蒸汽模式 CSS 静态合规检查（无后代/伪类选择器、无非法百分比属性、无嵌套 var）。
 */

import { createRequire } from 'node:module'
import { mkdtempSync, existsSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-collapse] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-collapse-test-'))
const cleanupOutDir = () => {
	try {
		rmSync(outDir, { recursive: true, force: true })
	} catch {}
}
process.on('exit', cleanupOutDir)

const entryCode = `
export * as collapse from './uni_modules/vapor-ui/components/vp-collapse/collapse-logic.ts'
`
const outFile = join(outDir, 'collapse_bundle.cjs')

esbuild.buildSync({
	stdin: {
		contents: entryCode,
		resolveDir: root,
		loader: 'ts'
	},
	bundle: true,
	platform: 'node',
	format: 'cjs',
	target: 'node18',
	nodePaths: [join(root, 'docs/node_modules')],
	logLevel: 'warning',
	outfile: outFile
})

const { collapse } = require(outFile)

let passed = 0
let failed = 0
const failures = []

function test(name, fn) {
	try {
		fn()
		passed++
	} catch (err) {
		failed++
		failures.push({ name, message: err && err.message ? err.message : String(err) })
	}
}

function assert(cond, msg = 'assertion failed') {
	if (!cond) throw new Error(msg)
}

function assertEq(actual, expected, msg = '') {
	const a = JSON.stringify(actual)
	const e = JSON.stringify(expected)
	if (a !== e) {
		throw new Error(`${msg ? msg + '：' : ''}期望 ${e}，实际 ${a}`)
	}
}

// ==================== 1. 标识校验与类型敏感判等 ====================

test('isValidCollapseName：数字 0 合法，空串与非有限数非法', () => {
	assert(collapse.isValidCollapseName(0) === true, '数字 0 应视为有效 name')
	assert(collapse.isValidCollapseName('0') === true, '字符串 "0" 应视为有效 name')
	assert(collapse.isValidCollapseName('faq-1') === true)
	assert(collapse.isValidCollapseName(-1) === true)
	assert(collapse.isValidCollapseName('') === false, '空串应视为无效 name')
	assert(collapse.isValidCollapseName(NaN) === false)
	assert(collapse.isValidCollapseName(Infinity) === false)
	assert(collapse.isValidCollapseName(null) === false)
	assert(collapse.isValidCollapseName(undefined) === false)
	assert(collapse.isValidCollapseName(true) === false)
})

test('isSameCollapseName / hasCollapseName：严格区分数字 0 与字符串 "0"', () => {
	assert(collapse.isSameCollapseName(0, 0) === true)
	assert(collapse.isSameCollapseName('0', '0') === true)
	assert(collapse.isSameCollapseName(0, '0') === false, '0 与 "0" 不应相等')
	assert(collapse.isSameCollapseName(1, '1') === false)
	assert(collapse.hasCollapseName([0, '1'], 0) === true)
	assert(collapse.hasCollapseName([0, '1'], '0') === false)
	assert(collapse.hasCollapseName([0, '1'], 1) === false)
	assert(collapse.hasCollapseName([0, '1'], '1') === true)
})

// ==================== 2. 归一化与输出格式化 ====================

test('normalizeActiveNames：多开与手风琴模式归一化、去重与非法项过滤', () => {
	assertEq(collapse.normalizeActiveNames(null, false), [])
	assertEq(collapse.normalizeActiveNames(undefined, false), [])
	assertEq(collapse.normalizeActiveNames('', false), [])
	assertEq(collapse.normalizeActiveNames(0, false), [0])
	assertEq(collapse.normalizeActiveNames('a', false), ['a'])
	assertEq(collapse.normalizeActiveNames(['a', 0, '0', 'a', '', null, NaN, 'b'], false), ['a', 0, '0', 'b'])
	assertEq(collapse.normalizeActiveNames(['a', 'b', 'c'], true), ['a'], '手风琴模式最多保留首项')
	assertEq(collapse.normalizeActiveNames(['', null, 0, '1'], true), [0], '手风琴应跳过非法项保留首个有效值 0')
})

test('formatCollapseModelValue：多开返回新数组副本，手风琴返回单值或空串', () => {
	const src = ['a', 'b']
	const multi = collapse.formatCollapseModelValue(src, false)
	assertEq(multi, ['a', 'b'])
	assert(multi !== src, '多开输出应返回新数组副本')

	assertEq(collapse.formatCollapseModelValue(['a', 'b'], true), 'a')
	assertEq(collapse.formatCollapseModelValue([0], true), 0, '手风琴值为 0 不应转为空串')
	assertEq(collapse.formatCollapseModelValue([], true), '')
})

// ==================== 3. 单项切换推导 ====================

test('computeNextActiveNames：多开模式展开、收起与强制开关', () => {
	const r1 = collapse.computeNextActiveNames(['a'], 'b', false)
	assertEq(r1, { changed: true, expanded: true, nextNames: ['a', 'b'] })

	const r2 = collapse.computeNextActiveNames(['a', 'b'], 'a', false)
	assertEq(r2, { changed: true, expanded: false, nextNames: ['b'] })

	// 强制展开已展开项：无变化
	const r3 = collapse.computeNextActiveNames(['a'], 'a', false, true)
	assertEq(r3, { changed: false, expanded: true, nextNames: ['a'] })

	// 强制收起未展开项：无变化
	const r4 = collapse.computeNextActiveNames(['a'], 'b', false, false)
	assertEq(r4, { changed: false, expanded: false, nextNames: ['a'] })

	// 严格区分 0 与 "0"
	const r5 = collapse.computeNextActiveNames([0], '0', false)
	assertEq(r5, { changed: true, expanded: true, nextNames: [0, '0'] })
})

test('computeNextActiveNames：手风琴模式互斥展开、点击已展开收起、关闭未展开项不误关其他项', () => {
	const r1 = collapse.computeNextActiveNames([], 'a', true)
	assertEq(r1, { changed: true, expanded: true, nextNames: ['a'] })

	const r2 = collapse.computeNextActiveNames(['a'], 'b', true)
	assertEq(r2, { changed: true, expanded: true, nextNames: ['b'] })

	const r3 = collapse.computeNextActiveNames(['b'], 'b', true)
	assertEq(r3, { changed: true, expanded: false, nextNames: [] })

	// 手风琴中当前展开 b，对未展开的 a 调用 close(false) 不应把 b 关掉
	const r4 = collapse.computeNextActiveNames(['b'], 'a', true, false)
	assertEq(r4, { changed: false, expanded: false, nextNames: ['b'] })

	// 若当前残留多个展开项，点击其中一项仍需收敛成单值
	const r5 = collapse.computeNextActiveNames(['a', 'b'], 'a', true, true)
	assertEq(r5, { changed: true, expanded: true, nextNames: ['a'] })
})

// ==================== 4. toggleAll 批量操作 ====================

test('computeToggleAllNames：多开模式全展开、全收起、自动反选与禁用项保护', () => {
	const entries = [
		{ uid: 1, name: 'a', disabled: false },
		{ uid: 2, name: 'b', disabled: true },
		{ uid: 3, name: 'c', disabled: false }
	]

	// 默认 skipDisabled = true：全展开不打开禁用项 b
	const openAll = collapse.computeToggleAllNames([], entries, false, true)
	assertEq(openAll, { changed: true, nextNames: ['a', 'c'] })

	// 已展开的禁用项 b 在全收起时默认保留展开
	const closeAllKeepDisabled = collapse.computeToggleAllNames(['a', 'b', 'c'], entries, false, false)
	assertEq(closeAllKeepDisabled, { changed: true, nextNames: ['b'] })

	// skipDisabled = false 强制全部展开 / 全部收起
	const forceOpenAll = collapse.computeToggleAllNames([], entries, false, { expanded: true, skipDisabled: false })
	assertEq(forceOpenAll, { changed: true, nextNames: ['a', 'b', 'c'] })

	const forceCloseAll = collapse.computeToggleAllNames(['a', 'b', 'c'], entries, false, { expanded: false, skipDisabled: false })
	assertEq(forceCloseAll, { changed: true, nextNames: [] })

	// 自动反选：仅部分展开 -> 全展开可操作项；已全展开可操作项 -> 全收起可操作项
	const auto1 = collapse.computeToggleAllNames(['a'], entries, false)
	assertEq(auto1, { changed: true, nextNames: ['a', 'c'] })
	const auto2 = collapse.computeToggleAllNames(['a', 'c'], entries, false)
	assertEq(auto2, { changed: true, nextNames: [] })
})

test('computeToggleAllNames：手风琴模式下全展开首项、全收起与禁用项保护', () => {
	const entries = [
		{ uid: 1, name: 'a', disabled: true },
		{ uid: 2, name: 'b', disabled: false },
		{ uid: 3, name: 'c', disabled: false }
	]

	// 跳过禁用项 a，展开第一个可操作项 b
	const r1 = collapse.computeToggleAllNames([], entries, true, true)
	assertEq(r1, { changed: true, nextNames: ['b'] })

	// 已有可操作项 c 展开时，toggleAll(true) 保持 c 不跳变
	const r2 = collapse.computeToggleAllNames(['c'], entries, true, true)
	assertEq(r2, { changed: false, nextNames: ['c'] })

	// 全收起清空可操作项
	const r3 = collapse.computeToggleAllNames(['c'], entries, true, false)
	assertEq(r3, { changed: true, nextNames: [] })

	// 当前展开的是受保护的禁用项 a 时，toggleAll(false) 保持不变；skipDisabled: false 才收起
	const r4 = collapse.computeToggleAllNames(['a'], entries, true, false)
	assertEq(r4, { changed: false, nextNames: ['a'] })

	const r5 = collapse.computeToggleAllNames(['a'], entries, true, { expanded: false, skipDisabled: false })
	assertEq(r5, { changed: true, nextNames: [] })
})

// ==================== 5. 注册表与缺省序号避让 ====================

test('createCollapseRegistry：缺省 name 自动分配序号并避让显式数字名冲突', () => {
	const reg = collapse.createCollapseRegistry()
	reg.register(101, 1, false)       // 显式数字 1
	reg.register(102, null, false)    // 缺省，下标 1 被占用 -> 应顺延为 2
	reg.register(103, 'intro', false) // 显式字符串 'intro'
	reg.register(104, null, true)     // 缺省，下标 3 空闲 -> 3

	assertEq(reg.resolveName(101), 1)
	assertEq(reg.resolveName(102), 2, '下标 1 已被显式占用，应避让为 2')
	assertEq(reg.resolveName(103), 'intro')
	assertEq(reg.resolveName(104), 3)

	assertEq(reg.getPosition(101), { index: 0, total: 4, isFirst: true, isLast: false })
	assertEq(reg.getPosition(104), { index: 3, total: 4, isFirst: false, isLast: true })

	// 注销末项后，原倒数第二项自动成为末项
	reg.unregister(104)
	assertEq(reg.getPosition(103), { index: 2, total: 3, isFirst: false, isLast: true })

	// 更新项的 name 与 disabled
	reg.update(102, 'custom', true)
	assertEq(reg.resolveName(102), 'custom')
	assertEq(reg.getEntries().map((e) => ({ name: e.name, disabled: e.disabled })), [
		{ name: 1, disabled: false },
		{ name: 'custom', disabled: true },
		{ name: 'intro', disabled: false }
	])
})

test('shouldAllowToggle：仅显式 false 拦截', () => {
	assert(collapse.shouldAllowToggle(false) === false)
	assert(collapse.shouldAllowToggle(true) === true)
	assert(collapse.shouldAllowToggle(undefined) === true)
	assert(collapse.shouldAllowToggle(null) === true)
	assert(collapse.shouldAllowToggle(0) === true)
})

test('normalizeCollapseHeight / buildCollapsePanelStyle / createCollapseDomSeed：高度归一化与内联过渡样式构建', () => {
	assertEq(collapse.normalizeCollapseHeight(0), 0)
	assertEq(collapse.normalizeCollapseHeight(-10), 0)
	assertEq(collapse.normalizeCollapseHeight(NaN), 0)
	assertEq(collapse.normalizeCollapseHeight(null), 0)
	assertEq(collapse.normalizeCollapseHeight(84.256), 84.26, '小数高度应保留两位小数避免切回 auto 时亚像素跳变')
	assertEq(collapse.normalizeCollapseHeight(120), 120)

	assertEq(
		collapse.buildCollapsePanelStyle('84.26px', 220),
		'transition-duration:220ms;height:84.26px;',
		'transition-duration 应排在 height 之前'
	)
	assertEq(collapse.buildCollapsePanelStyle('auto', 0), 'transition-duration:0ms;height:auto;')
	assertEq(collapse.buildCollapsePanelStyle('', -50), 'transition-duration:0ms;height:auto;')

	const s1 = collapse.createCollapseDomSeed()
	const s2 = collapse.createCollapseDomSeed()
	assert(s2 === s1 + 1, 'DOM ID 序号应单调递增')

	assertEq(collapse.evaluateCollapseEase(-0.5), 0)
	assertEq(collapse.evaluateCollapseEase(0), 0)
	assertEq(collapse.evaluateCollapseEase(1), 1)
	assertEq(collapse.evaluateCollapseEase(1.5), 1)
	const e25 = collapse.evaluateCollapseEase(0.25)
	const e50 = collapse.evaluateCollapseEase(0.5)
	const e75 = collapse.evaluateCollapseEase(0.75)
	assert(e25 > 0 && e25 < e50 && e50 < e75 && e75 < 1, 'cubic-bezier(0.4, 0, 0.2, 1) 缓动曲线应严格单调递增')
	assert(e50 > 0.7 && e50 < 0.9, `t=0.5 时 standard easing 应在 0.7~0.9 区间，实际=${e50}`)
})

// ==================== 6. 蒸汽模式 SCSS 与模板规范静态巡检 ====================

test('vp-collapse-item 模板默认插槽不使用 Vue 保留属性 :name= 且无重复具名 slot', () => {
	const itemVue = readFileSync(join(root, 'uni_modules/vapor-ui/components/vp-collapse-item/vp-collapse-item.uvue'), 'utf8')
	const tplMatch = itemVue.match(/<template>([\s\S]*?)<\/template>/)
	const tpl = (tplMatch ? tplMatch[1] : itemVue).replace(/<!--[\s\S]*?-->/g, '')
	assert(!/<slot\b[^>]*:name\s*=/.test(tpl), '默认 <slot> 严禁绑定保留属性 :name=（会被编译为动态具名插槽）')
	const seen = new Set()
	for (const m of tpl.matchAll(/<slot\b[^>]*\bname\s*=\s*"([^"]+)"/g)) {
		const slotName = m[1]
		assert(!seen.has(slotName), `模板中存在重复具名插槽 name="${slotName}"，微信小程序不兼容`)
		seen.add(slotName)
	}
})

test('组件 SCSS 符合蒸汽模式约束（无后代/子代选择器、无伪类、无非法百分比、无嵌套 var）', () => {
	const files = [
		join(root, 'uni_modules/vapor-ui/components/vp-collapse/index.scss'),
		join(root, 'uni_modules/vapor-ui/components/vp-collapse-item/index.scss')
	]
	for (const file of files) {
		const content = readFileSync(file, 'utf8')
		const stripped = content.replace(/\/\*[\s\S]*?\*\//g, '')
		assert(!/:\s*(active|hover|first-child|last-child|nth-child|before|after)\b/.test(stripped), `${file} 含非法伪类/伪元素`)
		assert(!/var\([^)]*var\(/.test(stripped), `${file} 含 App 不支持的嵌套 var()`)
		assert(!/(min-height|max-height|min-width|max-width|border-width|font-size|line-height)\s*:\s*[^;]*%/.test(stripped), `${file} 含禁止使用 % 的长度属性`)
		// 逐条解析样式选择器头（忽略 @media / @keyframes），按逗号拆成单个选择器检查组合符
		const noInterp = stripped.replace(/#\{[^}]*\}/g, '__INTERP__')
		const headerMatches = noInterp.matchAll(/(?:^|[;}])\s*([^{};]+)\{/g)
		for (const m of headerMatches) {
			const header = m[1].trim()
			if (!header || header.startsWith('@') || header === 'from' || header === 'to') continue
			for (const rawSel of header.split(',')) {
				const sel = rawSel.trim()
				if (!sel) continue
				assert(!/[>~+]/.test(sel), `${file} 含关系选择器: ${sel}`)
				assert(!/\s+/.test(sel), `${file} 含后代选择器: ${sel}`)
			}
		}
	}
})

// ==================== 汇总输出 ====================

if (failed > 0) {
	console.error(`❌ vp-collapse 回归测试失败：通过 ${passed}，失败 ${failed}`)
	for (const f of failures) {
		console.error(`  - ${f.name}: ${f.message}`)
	}
	process.exit(1)
} else {
	console.log(`✅ vp-collapse 回归测试全部通过（${passed} 项）`)
}
