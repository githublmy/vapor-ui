#!/usr/bin/env node
/**
 * vp-dropdown-menu / vp-dropdown-item 纯逻辑回归测试
 *
 *   node tools/verify-dropdown-menu.mjs
 */

import { createRequire } from 'node:module'
import { mkdtempSync, existsSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-dropdown-menu] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-dropdown-test-'))
process.on('exit', () => {
	try { rmSync(outDir, { recursive: true, force: true }) } catch {}
})

const outFile = join(outDir, 'dropdown_bundle.cjs')
esbuild.buildSync({
	stdin: {
		contents: `export * as dd from './uni_modules/vapor-ui/components/vp-dropdown-menu/dropdown-logic.ts'`,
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

const { dd } = require(outFile)

let passed = 0
let failed = 0
function assert(cond, msg) { if (!cond) throw new Error(msg || 'assertion failed') }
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

console.log('\nvp-dropdown-menu & vp-dropdown-item 回归测试\n')

test('选项归一化：兼容 label/text、严格区分 0 与 "0" 且自动去重', () => {
	const opts = dd.normalizeDropdownOptions([
		{ label: '数字零', value: 0 },
		{ text: '字符串零', value: '0', desc: '说明' },
		{ label: '重复零', value: 0 },
		{ label: '无效', value: NaN }
	])
	assertEq(opts.length, 2)
	assertEq(opts[0].label, '数字零')
	assertEq(opts[0].value, 0)
	assertEq(opts[1].label, '字符串零')
	assertEq(opts[1].value, '0')
	assertEq(opts[1].desc, '说明')
})

test('菜单条标题推导：匹配选项、未匹配回退、lockTitle 锁定', () => {
	const opts = dd.normalizeDropdownOptions([
		{ label: '综合排序', value: 'default' },
		{ label: '销量优先', value: 'sales' }
	])
	assertEq(dd.resolveDropdownDisplayTitle('排序', opts, 'sales', false), '销量优先')
	assertEq(dd.resolveDropdownDisplayTitle('排序', opts, 'unknown', false), '排序')
	assertEq(dd.resolveDropdownDisplayTitle('筛选(2)', opts, 'sales', true), '筛选(2)')
})

test('分层几何定位：down 与 up 模式精确紧贴菜单条边缘', () => {
	const bar = { left: 0, top: 180, right: 390, bottom: 224, width: 390, height: 44 }
	const vp = { width: 390, height: 844, safeTop: 44, safeBottom: 0 }

	const down = dd.computeDropdownGeometry(bar, vp, { direction: 'down', maxHeight: 360 })
	assert(down != null)
	assertEq(down.stageTop, 224)
	assertEq(down.stageBottom, 0)
	assertEq(down.guardTop, 0)
	assertEq(down.guardHeight, 180)
	assertEq(down.maxPanelHeight, 360)

	const up = dd.computeDropdownGeometry(bar, vp, { direction: 'up', maxHeight: 360 })
	assert(up != null)
	assertEq(up.stageTop, 44)
	assertEq(up.stageBottom, 664)
	assertEq(up.guardTop, 224)
	assertEq(up.guardBottom, 0)
	// 可用高度 180-44=136 -> 136*0.85=115.6
	assertEq(up.maxPanelHeight, 115.6)

	// 菜单条滑出视口返回 null
	assertEq(
		dd.computeDropdownGeometry({ left: 0, top: -60, right: 390, bottom: -16, width: 390, height: 44 }, vp),
		null
	)
})

test('同页多 dropdown-menu 全局互斥协调', () => {
	let closedA = 0
	const idA = dd.registerActiveDropdownMenu(() => { closedA++ })
	const idB = dd.registerActiveDropdownMenu(() => {})
	assertEq(closedA, 1)
	dd.unregisterActiveDropdownMenu(idA)
	dd.unregisterActiveDropdownMenu(idB)
})

console.log(`\n总计：${passed} 通过，${failed} 失败\n`)
if (failed > 0) process.exit(1)
