#!/usr/bin/env node
/**
 * vp-cascader 级联选择器纯逻辑回归测试
 *
 *   node tools/verify-cascader.mjs
 */

import { createRequire } from 'node:module'
import { mkdtempSync, existsSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-cascader] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-cascader-test-'))
process.on('exit', () => {
	try { rmSync(outDir, { recursive: true, force: true }) } catch {}
})

const outFile = join(outDir, 'cascader_bundle.cjs')
esbuild.buildSync({
	stdin: {
		contents: `export * as ca from './uni_modules/vapor-ui/components/vp-cascader/cascader-logic.ts'`,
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

const { ca } = require(outFile)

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

console.log('\nvp-cascader 回归测试\n')

const keys = ca.resolveCascaderFieldKeys()
const sampleRaw = [
	{
		label: '浙江省',
		value: '330000',
		children: [
			{
				label: '杭州市',
				value: '330100',
				children: [
					{ label: '西湖区', value: '330106', desc: '核心区' },
					{ label: '滨江区', value: '330108' }
				]
			}
		]
	},
	{
		text: '上海市',
		value: 310000,
		children: [
			{ text: '浦东新区', value: 310115 }
		]
	}
]

test('树归一化：兼容 label/text、自定义字段与叶子自动判定', () => {
	const nodes = ca.normalizeCascaderTree(sampleRaw, keys, false)
	assertEq(nodes.length, 2)
	assertEq(nodes[0].isLeaf, false)
	assertEq(nodes[0].children[0].children[0].isLeaf, true)
	assertEq(nodes[0].children[0].children[0].desc, '核心区')
	assertEq(nodes[1].label, '上海市')
	assertEq(nodes[1].value, 310000)
})

test('末级单值与路径数组双向回显查找', () => {
	const nodes = ca.normalizeCascaderTree(sampleRaw, keys, false)
	const byLeaf = ca.resolveCascaderPathFromModel(nodes, '330106', false)
	assertEq(byLeaf.map((n) => n.label), ['浙江省', '杭州市', '西湖区'])

	const byArray = ca.resolveCascaderPathFromModel(nodes, ['330000', '330100', '330108'], true)
	assertEq(byArray.map((n) => n.label), ['浙江省', '杭州市', '滨江区'])

	assertEq(ca.formatCascaderModelValue(byLeaf, false), '330106')
	assertEq(ca.formatCascaderModelValue(byLeaf, true), ['330000', '330100', '330106'])
})

test('多级面包屑 Tab 构建与回切截断逻辑', () => {
	const nodes = ca.normalizeCascaderTree(sampleRaw, keys, false)
	const emptyTabs = ca.buildCascaderTabs(nodes, [], '请选择')
	assertEq(emptyTabs.length, 1)
	assertEq(emptyTabs[0].title, '请选择')
	assertEq(emptyTabs[0].isPlaceholder, true)

	// 选中省
	const step1 = ca.applyCascaderSelection([], 0, nodes[0], false)
	assertEq(step1.finished, false)
	assertEq(step1.nextTabIndex, 1)
	const tabs1 = ca.buildCascaderTabs(nodes, step1.nextPath, '请选择')
	assertEq(tabs1.length, 2)
	assertEq(tabs1[0].title, '浙江省')
	assertEq(tabs1[1].title, '请选择')

	// 回切第 0 级改为上海市 -> 截断浙江路径
	const stepSwitch = ca.applyCascaderSelection(step1.nextPath, 0, nodes[1], false)
	assertEq(stepSwitch.nextPath.map((n) => n.value), [310000])
	assertEq(stepSwitch.nextTabIndex, 1)

	// 选中浦东新区（叶子）-> finished=true
	const stepDone = ca.applyCascaderSelection(stepSwitch.nextPath, 1, nodes[1].children[0], false)
	assertEq(stepDone.finished, true)
	assertEq(stepDone.nextPath.map((n) => n.label), ['上海市', '浦东新区'])
})

test('懒加载模式：未加载父节点触发 needLazyLoad、缓存合并与空结果终结', () => {
	const rawLazy = [{ label: '华东', value: 'east', isLeaf: false }]
	const cache = new Map()
	const tree1 = ca.normalizeCascaderTree(rawLazy, keys, true, cache)
	assertEq(tree1[0].isLeaf, false)
	assertEq(tree1[0].hasLoadedChildren, false)

	const sel1 = ca.applyCascaderSelection([], 0, tree1[0], true)
	assertEq(sel1.needLazyLoad, true)
	assertEq(sel1.finished, false)

	// 写入懒加载缓存后自动变成可展开节点
	const pKey = ca.buildCascaderPathKey(['east'])
	cache.set(pKey, [{ label: '杭州仓', value: 'hz', isLeaf: true }])
	const tree2 = ca.normalizeCascaderTree(rawLazy, keys, true, cache)
	assertEq(tree2[0].children.length, 1)
	assertEq(tree2[0].children[0].isLeaf, true)

	// 空缓存结果自动判定为叶子
	const emptyCache = new Map([[pKey, []]])
	const tree3 = ca.normalizeCascaderTree(rawLazy, keys, true, emptyCache)
	assertEq(tree3[0].isLeaf, true)
})

console.log(`\n总计：${passed} 通过，${failed} 失败\n`)
if (failed > 0) process.exit(1)
