#!/usr/bin/env node
/**
 * vp-safe-area 安全区域组件纯逻辑与蒸汽模式静态合规回归测试
 *
 *   node tools/verify-safe-area.mjs
 *
 * 覆盖：
 *   1. position 七种预设、edges 优先级与空数组/非法边过滤、disabled 全收起；
 *   2. fixed 停靠边推导（单边、横屏多边组合、键盘弹起 disabled 保锚、非法对边拒绝）；
 *   3. 水平单占位判定 isHorizontalOnlySpacer；
 *   4. 长度属性归一化（px/rpx/upx/%/var/env、minSize 拦截非法 %、inset 归零与负数钳制、嵌套 var 拦截）；
 *   5. zIndex 与系统安全区 insets 归一化（直接读取、safeArea 几何兜底反推、异常值钳制、判等与深拷贝）；
 *   6. 边/主容器/占位层内联样式拼装；
 *   7. 模板插槽与蒸汽模式 SCSS 静态合规检查（含 env() 回退、禁止 calc() 与非法百分比）。
 */

import { createRequire } from 'node:module'
import { mkdtempSync, existsSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-safe-area] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-safe-area-test-'))
const cleanupOutDir = () => {
	try {
		rmSync(outDir, { recursive: true, force: true })
	} catch {}
}
process.on('exit', cleanupOutDir)

const entryCode = `
export * as safeArea from './uni_modules/vapor-ui/components/vp-safe-area/safe-area-logic.ts'
`
const outFile = join(outDir, 'safe_area_bundle.cjs')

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

const { safeArea } = require(outFile)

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

// ==================== 1. 方向与边集合推导 ====================

test('resolveSafeAreaEdges：覆盖全部 7 种 position 预设与默认回退', () => {
	assertEq(safeArea.resolveSafeAreaEdges('bottom', null, false), { top: false, right: false, bottom: true, left: false })
	assertEq(safeArea.resolveSafeAreaEdges('top', null, false), { top: true, right: false, bottom: false, left: false })
	assertEq(safeArea.resolveSafeAreaEdges('left', null, false), { top: false, right: false, bottom: false, left: true })
	assertEq(safeArea.resolveSafeAreaEdges('right', null, false), { top: false, right: true, bottom: false, left: false })
	assertEq(safeArea.resolveSafeAreaEdges('vertical', null, false), { top: true, right: false, bottom: true, left: false })
	assertEq(safeArea.resolveSafeAreaEdges('horizontal', null, false), { top: false, right: true, bottom: false, left: true })
	assertEq(safeArea.resolveSafeAreaEdges('all', null, false), { top: true, right: true, bottom: true, left: true })
	// 缺省或非法值回退 bottom
	assertEq(safeArea.resolveSafeAreaEdges(undefined, null, false), { top: false, right: false, bottom: true, left: false })
	assertEq(safeArea.resolveSafeAreaEdges('unknown', null, false), { top: false, right: false, bottom: true, left: false })
})

test('resolveSafeAreaEdges：edges 数组优先于 position，空数组全关，disabled 强制归零', () => {
	assertEq(
		safeArea.resolveSafeAreaEdges('bottom', ['top', 'left', 'left', 'invalid'], false),
		{ top: true, right: false, bottom: false, left: true }
	)
	assertEq(
		safeArea.resolveSafeAreaEdges('bottom', [], false),
		{ top: false, right: false, bottom: false, left: false },
		'空数组 [] 应关闭全部边'
	)
	assertEq(
		safeArea.resolveSafeAreaEdges('all', ['top', 'bottom'], true),
		{ top: false, right: false, bottom: false, left: false },
		'disabled=true 应关闭全部边'
	)
})

// ==================== 2. fixed 停靠边与水平占位判定 ====================

test('resolveFixedAnchor：单边锚定、横屏多边底栏、键盘 disabled 保锚与非法对边', () => {
	const bottomOnly = { top: false, right: false, bottom: true, left: false }
	const landscapeBottom = { top: false, right: true, bottom: true, left: true }
	const noneActive = { top: false, right: false, bottom: false, left: false }
	const allActive = { top: true, right: true, bottom: true, left: true }

	assertEq(safeArea.resolveFixedAnchor('bottom', bottomOnly, false), null)
	assertEq(safeArea.resolveFixedAnchor('bottom', bottomOnly, true), 'bottom')
	// 横屏固定底栏：position="bottom" + edges=['bottom','left','right']
	assertEq(safeArea.resolveFixedAnchor('bottom', landscapeBottom, true), 'bottom')
	// 软键盘弹起 disabled=true 时，底栏依然锚定在底部不脱离 fixed
	assertEq(safeArea.resolveFixedAnchor('bottom', noneActive, true), 'bottom')
	// position="all" 但通过 edges 仅启用了单一顶边时，推导锚定到 top
	assertEq(safeArea.resolveFixedAnchor('all', { top: true, right: false, bottom: false, left: false }, true), 'top')
	// position="all" 且多边同时启用：拒绝非法对边固定
	assertEq(safeArea.resolveFixedAnchor('all', allActive, true), null)
	assertEq(safeArea.resolveFixedAnchor('vertical', { top: true, right: false, bottom: true, left: false }, true), null)
})

test('isHorizontalOnlySpacer：准确区分横屏纯占位与常规/包裹容器', () => {
	const leftOnly = { top: false, right: false, bottom: false, left: true }
	const horiz = { top: false, right: true, bottom: false, left: true }
	const bottomOnly = { top: false, right: false, bottom: true, left: false }
	const topLeft = { top: true, right: false, bottom: false, left: true }

	assert(safeArea.isHorizontalOnlySpacer(leftOnly, false, null) === true)
	assert(safeArea.isHorizontalOnlySpacer(horiz, false, null) === true)
	assert(safeArea.isHorizontalOnlySpacer(leftOnly, true, null) === false, '有默认插槽时不是纯水平占位')
	assert(safeArea.isHorizontalOnlySpacer(bottomOnly, false, null) === false)
	assert(safeArea.isHorizontalOnlySpacer(topLeft, false, null) === false)
	assert(safeArea.isHorizontalOnlySpacer(bottomOnly, false, 'left') === true, 'fixed 锚定 left 且无插槽应为水平占位')
	assert(safeArea.isHorizontalOnlySpacer(leftOnly, false, 'bottom') === false)
})

// ==================== 3. 长度属性归一化 ====================

test('normalizeSafeAreaLength：px/rpx/upx/%/var/env 规则与 minSize 禁止百分比', () => {
	// extra（默认 allowPercent=true, allowZero=false）
	assertEq(safeArea.normalizeSafeAreaLength(12), '12px')
	assertEq(safeArea.normalizeSafeAreaLength('16'), '16px')
	assertEq(safeArea.normalizeSafeAreaLength('24rpx'), '24rpx')
	assertEq(safeArea.normalizeSafeAreaLength('5%'), '5%')
	assertEq(safeArea.normalizeSafeAreaLength(0), '')
	assertEq(safeArea.normalizeSafeAreaLength(-8), '')
	assertEq(safeArea.normalizeSafeAreaLength('var(--gap, 8px)'), 'var(--gap, 8px)')
	assertEq(safeArea.normalizeSafeAreaLength('env(safe-area-inset-bottom, 0px)'), 'env(safe-area-inset-bottom, 0px)')
	// 禁止 App 不支持的嵌套 var()
	assertEq(safeArea.normalizeSafeAreaLength('var(--a, var(--b))'), '')
	assertEq(safeArea.normalizeSafeAreaLength(NaN), '')
	assertEq(safeArea.normalizeSafeAreaLength(Infinity), '')
	assertEq(safeArea.normalizeSafeAreaLength('12vh'), '')
	assertEq(safeArea.normalizeSafeAreaLength('auto'), '')

	// minSize（allowPercent=false, allowZero=false）：App 端严禁百分比
	assertEq(safeArea.normalizeSafeAreaLength(16, { allowPercent: false }), '16px')
	assertEq(safeArea.normalizeSafeAreaLength('32rpx', { allowPercent: false }), '32rpx')
	assertEq(safeArea.normalizeSafeAreaLength('50%', { allowPercent: false }), '', 'minSize 必须拦截百分比')

	// inset（allowZero=true, allowPercent=false, clampNegativeToZero=true）
	const insetOpts = { allowZero: true, allowPercent: false, clampNegativeToZero: true }
	assertEq(safeArea.normalizeSafeAreaLength(0, insetOpts), '0px')
	assertEq(safeArea.normalizeSafeAreaLength('0', insetOpts), '0px')
	assertEq(safeArea.normalizeSafeAreaLength('0px', insetOpts), '0px')
	assertEq(safeArea.normalizeSafeAreaLength(-10, insetOpts), '0px')
	assertEq(safeArea.normalizeSafeAreaLength('-6px', insetOpts), '0px')
	assertEq(safeArea.normalizeSafeAreaLength(34, insetOpts), '34px')
	assertEq(safeArea.normalizeSafeAreaLength(null, insetOpts), '')
	assertEq(safeArea.normalizeSafeAreaLength('', insetOpts), '')
	assertEq(safeArea.normalizeSafeAreaLength('20%', insetOpts), '')
})

// ==================== 4. zIndex 与系统安全区数据归一化 ====================

test('resolveSafeAreaZIndex：合法数值取整，非法回退默认值 900', () => {
	assertEq(safeArea.resolveSafeAreaZIndex(900), 900)
	assertEq(safeArea.resolveSafeAreaZIndex(1050.6), 1051)
	assertEq(safeArea.resolveSafeAreaZIndex(0), 0)
	assertEq(safeArea.resolveSafeAreaZIndex(null), 900)
	assertEq(safeArea.resolveSafeAreaZIndex(undefined), 900)
	assertEq(safeArea.resolveSafeAreaZIndex(NaN), 900)
	assertEq(safeArea.resolveSafeAreaZIndex(Infinity), 900)
})

test('normalizeSafeAreaInsets：优先读取 safeAreaInsets，缺失时由 safeArea 反推并钳制负数/NaN', () => {
	assertEq(
		safeArea.normalizeSafeAreaInsets({ top: 47, right: 0, bottom: 34, left: 0 }, null, 390, 844, 47),
		{ top: 47, right: 0, bottom: 34, left: 0, statusBarHeight: 47 }
	)

	// 负数与 NaN 钳制为 0，浮点数保留两位小数
	assertEq(
		safeArea.normalizeSafeAreaInsets({ top: -4, right: NaN, bottom: 34.336, left: Infinity }, null, 0, 0, 44.5),
		{ top: 0, right: 0, bottom: 34.34, left: 0, statusBarHeight: 44.5 }
	)

	// 缺失 safeAreaInsets 时按 safeArea + screenWidth/screenHeight 反推
	assertEq(
		safeArea.normalizeSafeAreaInsets(
			null,
			{ top: 44, left: 12, right: 378, bottom: 810 },
			390,
			844,
			44
		),
		{ top: 44, right: 12, bottom: 34, left: 12, statusBarHeight: 44 }
	)

	// 全缺失回退全 0
	assertEq(
		safeArea.normalizeSafeAreaInsets(null, null, 0, 0, undefined),
		{ top: 0, right: 0, bottom: 0, left: 0, statusBarHeight: 0 }
	)

	// clone 与判等
	const src = { top: 44, right: 0, bottom: 34, left: 0, statusBarHeight: 44 }
	const copy = safeArea.cloneSafeAreaInsets(src)
	assert(copy !== src, 'cloneSafeAreaInsets 应返回新对象')
	assert(safeArea.areSameSafeAreaInsets(src, copy) === true)
	copy.bottom = 0
	assert(safeArea.areSameSafeAreaInsets(src, copy) === false)
})

// ==================== 5. 样式拼装 ====================

test('buildSafeAreaEdgeStyle / PanelStyle / PlaceholderStyle：默认不输出冗余内联样式', () => {
	assertEq(safeArea.buildSafeAreaEdgeStyle('y', '', ''), '')
	assertEq(safeArea.buildSafeAreaEdgeStyle('y', '34px', '16px'), 'height:34px;min-height:16px;')
	assertEq(safeArea.buildSafeAreaEdgeStyle('x', '44px', '12px'), 'width:44px;min-width:12px;')

	// 默认面板不输出 background / z-index / padding
	assertEq(
		safeArea.buildSafeAreaPanelStyle({
			background: '',
			zIndex: 900,
			fixedAnchor: 'bottom',
			activeEdges: { top: false, right: false, bottom: true, left: false },
			extraValue: ''
		}),
		''
	)

	// 非默认 background + zIndex + 多边 extra
	assertEq(
		safeArea.buildSafeAreaPanelStyle({
			background: '#ffffff',
			zIndex: 1200,
			fixedAnchor: 'bottom',
			activeEdges: { top: false, right: true, bottom: true, left: true },
			extraValue: '8px'
		}),
		'background-color:#ffffff;z-index:1200;padding-right:8px;padding-bottom:8px;padding-left:8px;'
	)

	// 占位层：包裹模式输出实测尺寸，纯占位模式仅同步停靠边 extra padding
	assertEq(
		safeArea.buildSafeAreaPlaceholderStyle('bottom', true, 88.5, { top: false, right: false, bottom: true, left: false }, '8px'),
		'height:88.5px;'
	)
	assertEq(
		safeArea.buildSafeAreaPlaceholderStyle('left', true, 72, { top: false, right: false, bottom: false, left: true }, ''),
		'width:72px;'
	)
	assertEq(
		safeArea.buildSafeAreaPlaceholderStyle('bottom', false, 0, { top: false, right: false, bottom: true, left: false }, '12px'),
		'padding-bottom:12px;'
	)
	assertEq(
		safeArea.buildSafeAreaPlaceholderStyle('bottom', false, 0, { top: false, right: false, bottom: false, left: false }, '12px'),
		'',
		'disabled 关闭边时纯占位不应残留 extra padding'
	)
})

// ==================== 6. 模板与蒸汽模式 CSS 静态合规检查 ====================

test('vp-safe-area.uvue 模板：单一默认插槽且不含保留属性 :name=', () => {
	const uvue = readFileSync(join(root, 'uni_modules/vapor-ui/components/vp-safe-area/vp-safe-area.uvue'), 'utf8')
	const tplMatch = uvue.match(/<template>([\s\S]*?)<\/template>/)
	const tpl = (tplMatch ? tplMatch[1] : uvue).replace(/<!--[\s\S]*?-->/g, '')
	const slotMatches = [...tpl.matchAll(/<slot\b[^>]*>/g)]
	assertEq(slotMatches.length, 1, '模板应且仅应包含一个 <slot> 节点以兼容微信小程序')
	assert(!/<slot\b[^>]*:name\s*=/.test(tpl), '默认 <slot> 严禁绑定保留属性 :name=')
})

test('组件与演示页 SCSS 符合蒸汽模式约束（无组合选择器、无伪类、无 calc、无非法 %、env 带回退）', () => {
	const files = [
		join(root, 'uni_modules/vapor-ui/components/vp-safe-area/index.scss'),
		join(root, 'demo/components/demo-safe-area.uvue')
	]
	for (const file of files) {
		let content = readFileSync(file, 'utf8')
		if (file.endsWith('.uvue')) {
			const styleMatch = content.match(/<style[^>]*>([\s\S]*?)<\/style>/)
			content = styleMatch ? styleMatch[1] : ''
		}
		const stripped = content.replace(/\/\*[\s\S]*?\*\//g, '')
		assert(!/:\s*(active|hover|first-child|last-child|nth-child|before|after)\b/.test(stripped), `${file} 含非法伪类/伪元素`)
		assert(!/var\([^)]*var\(/.test(stripped), `${file} 含 App 不支持的嵌套 var()`)
		assert(!/\bcalc\s*\(/.test(stripped), `${file} 不应使用项目约定禁用的 calc()`)
		assert(!/(min-height|max-height|min-width|max-width|border-width|font-size|line-height)\s*:\s*[^;]*%/.test(stripped), `${file} 含禁止使用 % 的长度属性`)

		// 校验所有 env(safe-area-inset-*) 均包含回退值
		for (const m of stripped.matchAll(/env\(([^)]+)\)/g)) {
			assert(m[1].includes(','), `${file} 中的 env(${m[1]}) 缺少回退值`)
		}

		// 校验仅使用独立或复合 class 选择器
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
	console.error(`❌ vp-safe-area 回归测试失败：通过 ${passed}，失败 ${failed}`)
	for (const f of failures) {
		console.error(`  - ${f.name}: ${f.message}`)
	}
	process.exit(1)
} else {
	console.log(`✅ vp-safe-area 回归测试全部通过（${passed} 项）`)
}
