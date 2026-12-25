#!/usr/bin/env node
/**
 * vp-tree 纯逻辑工具回归测试
 *
 *   node tools/verify-tree.mjs
 *
 * 覆盖：uni_modules/vapor-ui/components/vp-tree/tree-utils.ts 的循环引用防护、
 * 默认展开层级、父子联动与 checkStrictly 勾选推导、搜索裁剪与多命中高亮、路径推导及颜色透明度转换。
 */

import { createRequire } from 'node:module'
import { mkdtempSync, existsSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-tree] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-tree-test-'))
const cleanupOutDir = () => {
	try {
		rmSync(outDir, { recursive: true, force: true })
	} catch {}
}
process.on('exit', cleanupOutDir)

const outFile = join(outDir, 'tree_bundle.cjs')
esbuild.buildSync({
	entryPoints: [join(root, 'uni_modules/vapor-ui/components/vp-tree/tree-utils.ts')],
	bundle: true,
	platform: 'node',
	format: 'cjs',
	target: 'node18',
	nodePaths: [join(root, 'docs/node_modules')],
	logLevel: 'warning',
	outfile: outFile
})

const tree = require(outFile)

const getKey = (n) => String(n.id)
const getLabel = (n) => String(n.label || '')
const getChildren = (n) => (Array.isArray(n.children) ? n.children : [])
const isDisabled = (n) => Boolean(n.disabled)

let passed = 0
let failed = 0

function assert(cond, msg) {
	if (!cond) throw new Error(msg || 'assertion failed')
}
function assertEq(actual, expected, msg) {
	if (actual !== expected) {
		throw new Error(`${msg || 'mismatch'}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`)
	}
}
function assertDeepEq(actual, expected, msg) {
	const a = JSON.stringify(actual)
	const b = JSON.stringify(expected)
	if (a !== b) {
		throw new Error(`${msg || 'deep mismatch'}: expected ${b}, got ${a}`)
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

const sampleTree = [
	{
		id: '1',
		label: '技术部',
		children: [
			{
				id: '1-1',
				label: '前端组',
				children: [
					{ id: '1-1-1', label: 'Vue Vapor' },
					{ id: '1-1-2', label: 'TypeScript', disabled: true }
				]
			},
			{ id: '1-2', label: '后端组' }
		]
	},
	{
		id: '2',
		label: '产品部',
		disabled: true,
		children: [
			{ id: '2-1', label: '交互设计' }
		]
	},
	{
		id: '3',
		label: '全禁用子组',
		children: [
			{ id: '3-1', label: '冻结项', disabled: true }
		]
	}
]

console.log('\nvp-tree 纯逻辑工具回归测试\n')

test('toItems 与 collectParentKeys：正确构建中间树并防御循环引用', () => {
	const a = { id: 'a', label: 'A', children: [] }
	const b = { id: 'b', label: 'B', children: [a] }
	a.children.push(b)

	const items = tree.toItems([a], getChildren)
	assertEq(items.length, 1)
	assertEq(items[0].children.length, 1)
	assertEq(items[0].children[0].children.length, 0, 'cycle back to ancestor must stop')

	const parents = tree.collectParentKeys([a], getKey, getChildren)
	assertDeepEq(parents, ['a', 'b'])
})

test('computeDefaultExpandKeys：支持按 maxLevel 限制展开深度与 0 全展开', () => {
	assertDeepEq(tree.computeDefaultExpandKeys(sampleTree, getKey, getChildren, 1), ['1', '2', '3'])
	assertDeepEq(tree.computeDefaultExpandKeys(sampleTree, getKey, getChildren, 2), ['1', '1-1', '2', '3'])
	assertDeepEq(tree.computeDefaultExpandKeys(sampleTree, getKey, getChildren, 0), ['1', '1-1', '2', '3'])
})

test('collectSelfAndDescendantKeys：跳过禁用节点及其子树', () => {
	const keys = []
	tree.collectSelfAndDescendantKeys(sampleTree[0], getKey, getChildren, isDisabled, keys)
	assertDeepEq(keys, ['1', '1-1', '1-1-1', '1-2'])

	const disabledKeys = []
	tree.collectSelfAndDescendantKeys(sampleTree[1], getKey, getChildren, isDisabled, disabledKeys)
	assertDeepEq(disabledKeys, [])
})

test('buildCheckStateMap 联动模式：全选、半选、跳过禁用子节点与禁用父节点继承', () => {
	const items = tree.toItems(sampleTree, getChildren)

	// 仅勾 1-1-1（其兄弟 1-1-2 禁用）：1-1 应判定为全选，1 应判定为半选；2-1 因父节点 2 禁用不可勾选；3 所有子项均禁用不得误判全选
	const map = tree.buildCheckStateMap(items, getKey, isDisabled, ['1-1-1', '2-1'], false)
	assertDeepEq(map.get('1-1-1'), { checked: true, indeterminate: false })
	assertDeepEq(map.get('1-1-2'), { checked: false, indeterminate: false })
	assertDeepEq(map.get('1-1'), { checked: true, indeterminate: false })
	assertDeepEq(map.get('1'), { checked: false, indeterminate: true })
	assertDeepEq(map.get('2'), { checked: false, indeterminate: false })
	assertDeepEq(map.get('2-1'), { checked: false, indeterminate: false })
	assertDeepEq(map.get('3'), { checked: false, indeterminate: false })

	// 同时勾选 1-1-1 与 1-2：根节点 1 应全选
	const mapFull = tree.buildCheckStateMap(items, getKey, isDisabled, ['1-1-1', '1-2'], false)
	assertDeepEq(mapFull.get('1'), { checked: true, indeterminate: false })
})

test('buildCheckStateMap 严格不联动模式（checkStrictly）：父子独立且禁用不继承', () => {
	const items = tree.toItems(sampleTree, getChildren)
	const map = tree.buildCheckStateMap(items, getKey, isDisabled, ['1-1-1', '2', '2-1'], true)
	assertDeepEq(map.get('1-1-1'), { checked: true, indeterminate: false })
	assertDeepEq(map.get('1-1'), { checked: false, indeterminate: false })
	assertDeepEq(map.get('1'), { checked: false, indeterminate: false })
	assertDeepEq(map.get('2'), { checked: false, indeterminate: false }, 'disabled parent itself stays unchecked')
	assertDeepEq(map.get('2-1'), { checked: true, indeterminate: false }, 'enabled child under disabled parent remains checkable')
})

test('filterItems：仅保留命中节点及完整祖先链', () => {
	const items = tree.toItems(sampleTree, getChildren)
	const filtered = tree.filterItems(items, getLabel, 'vapor')
	assertEq(filtered.length, 1)
	assertEq(filtered[0].node.id, '1')
	assertEq(filtered[0].children.length, 1)
	assertEq(filtered[0].children[0].node.id, '1-1')
	assertEq(filtered[0].children[0].children.length, 1)
	assertEq(filtered[0].children[0].children[0].node.id, '1-1-1')
})

test('buildPathInfo 与 splitLabelSegments：路径推导及大小写无关多命中拆分', () => {
	const info = tree.buildPathInfo({ labels: ['技术部', '前端组'], keys: ['1', '1-1'], node: null }, '1-1-1', 'Vue Vapor')
	assertEq(info.path, '技术部 / 前端组 / Vue Vapor')
	assertEq(info.parentKey, '1-1')
	assertEq(info.parentLabel, '前端组')
	assertEq(info.parentPath, '技术部 / 前端组')
	assertDeepEq(info.pathKeys, ['1', '1-1', '1-1-1'])

	const segs = tree.splitLabelSegments('Vapor UI vapor-tree', 'VAPOR')
	assertDeepEq(segs, [
		{ text: 'Vapor', match: true },
		{ text: ' UI ', match: false },
		{ text: 'vapor', match: true },
		{ text: '-tree', match: false }
	])
	assertDeepEq(tree.splitLabelSegments('Hello', ''), [{ text: 'Hello', match: false }])
})

test('withAlpha：支持 #RGB / #RRGGBB 并拦截非法颜色', () => {
	assertEq(tree.withAlpha('#2563eb', 0.12), 'rgba(37, 99, 235, 0.12)')
	assertEq(tree.withAlpha('#0af', 0.5), 'rgba(0, 170, 255, 0.5)')
	assertEq(tree.withAlpha('rgb(0,0,0)', 0.5), '')
	assertEq(tree.withAlpha('#zzzzzz', 0.5), '')
	assertEq(tree.withAlpha('#1234', 0.5), '')
})

console.log(`\n${passed} / ${passed + failed} passed\n`)
if (failed > 0) {
	process.exit(1)
}
