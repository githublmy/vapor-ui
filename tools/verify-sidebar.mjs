#!/usr/bin/env node
/**
 * vp-sidebar 侧边导航纯逻辑回归测试
 *
 *   node tools/verify-sidebar.mjs
 */

import { createRequire } from 'node:module'
import { mkdtempSync, existsSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-sidebar] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-sidebar-test-'))
process.on('exit', () => {
	try { rmSync(outDir, { recursive: true, force: true }) } catch {}
})

const outFile = join(outDir, 'sidebar_bundle.cjs')
esbuild.buildSync({
	stdin: {
		contents: `export * as sb from './uni_modules/vapor-ui/components/vp-sidebar/sidebar-logic.ts'`,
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

const { sb } = require(outFile)

let passed = 0
let failed = 0
function assertEq(a, b, msg) {
	if (JSON.stringify(a) !== JSON.stringify(b)) {
		throw new Error(`${msg || 'mismatch'}: expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`)
	}
}
function test(name, fn) {
	try {
		fn()
		console.log(`  ✓ ${name}`)
		passed++
	} catch (e) {
		console.error(`  ✗ ${name}: ${e && e.message ? e.message : e}`)
		failed++
	}
}

console.log('\nvp-sidebar 回归测试\n')

test('宽高与指示条尺寸归一化', () => {
	assertEq(sb.resolveSidebarWidth(undefined), '88px')
	assertEq(sb.resolveSidebarWidth(100), '100px')
	assertEq(sb.resolveSidebarWidth('25%'), '25%')
	assertEq(sb.resolveSidebarWidth(-10), '88px')
	assertEq(sb.resolveSidebarHeight(''), '')
	assertEq(sb.resolveSidebarHeight(360), '360px')
	assertEq(sb.resolveSidebarLineSize(4, '3px'), '4px')
	assertEq(sb.resolveSidebarLineSize('50%', '18px'), '18px')
})

test('激活项索引精确匹配并严格区分 0 与 "0"', () => {
	const records = [
		{ uid: 1, name: '0', title: '字符串零', disabled: false },
		{ uid: 2, name: 0, title: '数字零', disabled: false },
		{ uid: 3, name: null, title: '按索引', disabled: false }
	]
	assertEq(sb.resolveSidebarActiveIndex(records, '0'), 0)
	assertEq(sb.resolveSidebarActiveIndex(records, 0), 1)
	assertEq(sb.resolveSidebarActiveIndex(records, 2), 2)
	assertEq(sb.resolveSidebarActiveIndex(records, 'missing'), -1)
	assertEq(sb.resolveSidebarActiveIndex([], 0), -1)
})

test('反弧邻接角色与尾部圆角判定', () => {
	assertEq(sb.resolveSidebarNeighborRole(0, 1), 'prev')
	assertEq(sb.resolveSidebarNeighborRole(1, 1), 'active')
	assertEq(sb.resolveSidebarNeighborRole(2, 1), 'next')
	assertEq(sb.resolveSidebarNeighborRole(3, 1), 'normal')
	assertEq(sb.shouldRoundSidebarTail(3, 4, true), true)
	assertEq(sb.shouldRoundSidebarTail(2, 4, true), false)
	assertEq(sb.shouldRoundSidebarTail(3, 4, false), false)
})

test('定高滚动自动居中 scrollTop 计算并边界钳制', () => {
	// 10 项 * 50px = 500px，容器高 200px，最大可滚 300px
	assertEq(sb.computeSidebarCenterScrollTop(0, 10, 200, 50), 0)
	// 第 5 项（index=4）中心在 225px，目标 top = 225 - 100 = 125px
	assertEq(sb.computeSidebarCenterScrollTop(4, 10, 200, 50), 125)
	// 最后一项应钳制在 maxScroll = 300px
	assertEq(sb.computeSidebarCenterScrollTop(9, 10, 200, 50), 300)
	// 内容高度小于容器时恒为 0
	assertEq(sb.computeSidebarCenterScrollTop(2, 3, 200, 50), 0)
})

test('items 模式按 order 稳定重排注册记录', () => {
	const raw = [
		{ uid: 1, name: 'a', title: 'A', disabled: false, order: 2 },
		{ uid: 2, name: 'b', title: 'B', disabled: false, order: 0 },
		{ uid: 3, name: 'c', title: 'C', disabled: false, order: 1 }
	]
	const sorted = sb.sortSidebarRecords(raw)
	assertEq(sorted.map((r) => r.name), ['b', 'c', 'a'])
	// 插槽模式无 order 时原样返回
	const slotted = [
		{ uid: 1, name: 'x', title: 'X', disabled: false },
		{ uid: 2, name: 'y', title: 'Y', disabled: false }
	]
	assertEq(sb.sortSidebarRecords(slotted).map((r) => r.name), ['x', 'y'])
})

console.log(`\n通过 ${passed} 项，失败 ${failed} 项\n`)
if (failed > 0) process.exit(1)
