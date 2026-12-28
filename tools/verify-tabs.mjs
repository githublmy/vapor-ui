#!/usr/bin/env node
/**
 * vp-tabs 标签栏纯逻辑回归测试
 *
 *   node tools/verify-tabs.mjs
 */

import { createRequire } from 'node:module'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-tabs] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-tabs-test-'))
const cleanupOutDir = () => {
	try { rmSync(outDir, { recursive: true, force: true }) } catch {}
}
process.on('exit', cleanupOutDir)

const outFile = join(outDir, 'tabs-logic.cjs')
esbuild.buildSync({
	entryPoints: [join(root, 'uni_modules/vapor-ui/components/vp-tabs/tabs-logic.ts')],
	bundle: true,
	platform: 'node',
	format: 'cjs',
	target: 'node18',
	logLevel: 'warning',
	outfile: outFile
})

const mod = require(outFile)

let passed = 0
let failed = 0
const failures = []

function assertEq(a, b, msg) {
	if (a !== b) throw new Error((msg || 'assertEq') + '：期望 ' + JSON.stringify(b) + '，实际 ' + JSON.stringify(a))
}
async function test(name, fn) {
	try {
		await fn()
		passed++
		console.log('  ✓ ' + name)
	} catch (error) {
		failed++
		failures.push({ name, message: error?.message || String(error) })
		console.log('  ✗ ' + name + '\n      ' + (error?.message || String(error)))
	}
}

console.log('\nvp-tabs 标签栏回归测试\n')

await test('resolveTabValue & resolveActiveTabIndex：显式 value 优先与安全索引兜底', () => {
	const items = [
		{ title: '推荐', value: 'rec' },
		{ title: '关注' },
		{ title: '热榜', value: 0 },
		{ title: '精选', value: 'featured' }
	]
	assertEq(mod.resolveTabValue(items, 0), 'rec')
	assertEq(mod.resolveTabValue(items, 1), 1, '未传 value 回退索引')
	assertEq(mod.resolveTabValue(items, 2), 0, '保留数值 0')

	assertEq(mod.resolveActiveTabIndex([], 0), 0)
	assertEq(mod.resolveActiveTabIndex(items, 'rec'), 0)
	assertEq(mod.resolveActiveTabIndex(items, 0), 2, '匹配到 value=0 的项而非默认下标 0')
	assertEq(mod.resolveActiveTabIndex(items, 'featured'), 3)
	assertEq(mod.resolveActiveTabIndex(items, '2_deleted'), 0, '拒绝带尾随字符的无效键误解析为索引 2')
	assertEq(mod.resolveActiveTabIndex(items, 99), 3, '越界数字索引钳制到末项')
	assertEq(mod.resolveActiveTabIndex(items, -3), 0, '负索引钳制到首项')
	assertEq(mod.resolveActiveTabIndex(items, '3'), 3, '纯整数字符串可按索引兜底')
})

await test('等宽模式几何与下划线宽度/居中定位', () => {
	const geom = {
		count: 3,
		scrollable: false,
		viewportWidth: 360,
		tabWidth: 0,
		indicatorWidthFixed: 0,
		contentWidth: 0,
		textXs: [40, 160, 275],
		textWidths: [40, 40, 50]
	}
	assertEq(mod.computeTabWidthAt(geom, 0), 120)
	assertEq(mod.computeIndicatorWidthAt(geom, 2), 50)
	assertEq(mod.computeIndicatorXAt(geom, 2, 50), 275)

	// 固定下划线宽度不超标签宽度且相对文字中心对齐
	const fixed = { ...geom, indicatorWidthFixed: 24 }
	assertEq(mod.computeIndicatorWidthAt(fixed, 0), 24)
	assertEq(mod.computeIndicatorXAt(fixed, 0, 24), 48)

	// 固定下划线大于标签宽度时自动收缩至标签宽
	const oversized = { ...geom, indicatorWidthFixed: 200 }
	assertEq(mod.computeIndicatorWidthAt(oversized, 0), 120)
})

await test('横向滚动模式：自适应宽度、内容总宽与目标居中滚动边界钳制', () => {
	const geom = {
		count: 5,
		scrollable: true,
		viewportWidth: 300,
		tabWidth: 0,
		indicatorWidthFixed: 20,
		contentWidth: 500,
		textXs: [12, 112, 212, 312, 412],
		textWidths: [60, 60, 60, 60, 60]
	}
	assertEq(mod.computeTabWidthAt(geom, 0), 60 + mod.AUTO_TAB_PADDING)
	assertEq(mod.computeTabsContentWidth(geom), 500)
	assertEq(mod.computeTargetScrollLeft(geom, 0), 0, '首项不出现负滚动')
	assertEq(mod.computeTargetScrollLeft(geom, 2), 92, '中间项精准居中：(212+30)-150=92')
	assertEq(mod.computeTargetScrollLeft(geom, 4), 200, '末项钳制至 maxScroll=500-300=200')

	// 内容宽度小于视口时滚动目标恒为 0
	const narrow = { ...geom, contentWidth: 240 }
	assertEq(mod.computeTargetScrollLeft(narrow, 3), 0)
})

await test('buildTabsTitleKey：标题、徽标与红点变更敏感', () => {
	const k1 = mod.buildTabsTitleKey([{ title: 'A', badge: '3', dot: false }])
	const k2 = mod.buildTabsTitleKey([{ title: 'A', badge: '4', dot: false }])
	const k3 = mod.buildTabsTitleKey([{ title: 'A', badge: '3', dot: true }])
	if (k1 === k2 || k1 === k3) throw new Error('指纹未区分 badge / dot 变化')
})

cleanupOutDir()

console.log('\n' + passed + ' / ' + (passed + failed) + ' passed\n')
if (failed > 0) {
	console.error('❌ verify-tabs 失败：')
	for (const f of failures) console.error('  - ' + f.name + ': ' + f.message)
	process.exit(1)
}
