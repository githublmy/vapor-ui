#!/usr/bin/env node
/**
 * vp-page-list 分页列表纯逻辑回归测试
 *
 *   node tools/verify-page-list.mjs
 */

import { createRequire } from 'node:module'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-page-list] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-page-list-test-'))
const cleanupOutDir = () => {
	try { rmSync(outDir, { recursive: true, force: true }) } catch {}
}
process.on('exit', cleanupOutDir)

const outFile = join(outDir, 'page-list-logic.cjs')
esbuild.buildSync({
	entryPoints: [join(root, 'uni_modules/vapor-ui/components/vp-page-list/page-list-logic.ts')],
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

function assert(cond, msg) { if (!cond) throw new Error(msg || 'assertion failed') }
function assertEq(a, b, msg) {
	if (JSON.stringify(a) !== JSON.stringify(b)) {
		throw new Error((msg || 'assertEq') + '：期望 ' + JSON.stringify(b) + '，实际 ' + JSON.stringify(a))
	}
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

console.log('\nvp-page-list 分页列表回归测试\n')

await test('resolvePageListItemKey：字段名、函数、空串/NaN 回退下标', () => {
	assertEq(mod.resolvePageListItemKey({ id: 'u1' }, 3, 'id'), 'u1')
	assertEq(mod.resolvePageListItemKey({ id: 0 }, 3, 'id'), 0, '数值 0 是有效 key')
	assertEq(mod.resolvePageListItemKey({ id: '' }, 3, 'id'), 3, '空串回退下标')
	assertEq(mod.resolvePageListItemKey({ id: NaN }, 4, 'id'), 4, 'NaN 回退下标')
	assertEq(mod.resolvePageListItemKey({ code: 'X9' }, 1, (item) => item.code), 'X9')
	assertEq(mod.resolvePageListItemKey(null, 5, 'id'), 5)
})

await test('resolvePageListItemType：保留复用池 9001~9005 自动避让 +1000', () => {
	assertEq(mod.resolvePageListItemType({ kind: 2 }, 0, ''), 0)
	assertEq(mod.resolvePageListItemType({ kind: 2.9 }, 0, 'kind'), 2)
	assertEq(mod.resolvePageListItemType({ kind: 9001 }, 0, 'kind'), 10001)
	assertEq(mod.resolvePageListItemType({ kind: 9005 }, 0, 'kind'), 10005)
	assertEq(mod.resolvePageListItemType({ kind: 9006 }, 0, 'kind'), 9006)
	assertEq(mod.resolvePageListItemType({ kind: 'bad' }, 0, 'kind'), 0)
	assertEq(mod.resolvePageListItemType({ t: 9003 }, 0, (item) => item.t), 10003)
})

await test('安全阈值与回到顶部迟滞区间归一化', () => {
	assertEq(mod.resolveSafePageSize(0), 20)
	assertEq(mod.resolveSafePageSize(NaN), 20)
	assertEq(mod.resolveSafePageSize(15), 15)

	assertEq(mod.resolveSafeRefresherThreshold(-10), 50)
	assertEq(mod.resolveSafeRefresherThreshold(60), 60)

	assertEq(mod.resolveSafeRefresherMaxDragDistance(0, 50), 75, '默认阈值 1.5 倍')
	assertEq(mod.resolveSafeRefresherMaxDragDistance(30, 50), 50, '不小于阈值')
	assertEq(mod.resolveSafeRefresherMaxDragDistance(120, 50), 120)

	assertEq(mod.resolveSafeEmptyHeight(0), 320)
	assertEq(mod.resolveSafeEmptyHeight(480), 480)

	assertEq(mod.resolveBackTopThresholds(400, 300), { showDistance: 400, hideDistance: 300 })
	assertEq(mod.resolveBackTopThresholds(200, 300), { showDistance: 200, hideDistance: 150 }, 'hide >= show 时自动收敛为 75% 防闪烁')
	assertEq(mod.resolveBackTopThresholds(200, -50), { showDistance: 200, hideDistance: 0 })
	assertEq(mod.resolveBackTopThresholds(0, 100), { showDistance: 0, hideDistance: 0 })
})

await test('normalizePageListResult：兼容数组、对象与异常载荷', () => {
	assertEq(mod.normalizePageListResult([1, 2]), { list: [1, 2], total: -1, hasMore: null })
	assertEq(mod.normalizePageListResult({ list: ['a'], total: 10, hasMore: true }), { list: ['a'], total: 10, hasMore: true })
	assertEq(mod.normalizePageListResult({ list: ['a'], total: -5, hasMore: 'yes' }), { list: ['a'], total: -1, hasMore: null })
	assertEq(mod.normalizePageListResult(null), { list: [], total: -1, hasMore: null })
})

await test('resolvePageListHasMore & shouldAdvancePageNo：覆盖全部 6 种分页边界', () => {
	// 1. listOnly 强制 false
	assertEq(mod.resolvePageListHasMore({ listOnly: true, page: 1, nextListLength: 20, result: { list: Array(20), total: 100, hasMore: true }, pageSize: 20 }), false)
	// 2. 首屏空列表强制 false（避免空态 + more 语义分裂）
	assertEq(mod.resolvePageListHasMore({ listOnly: false, page: 1, nextListLength: 0, result: { list: [], total: 10, hasMore: true }, pageSize: 20 }), false)
	// 3. 显式 hasMore 优先（含翻页返回空页但显式 hasMore: true）
	assertEq(mod.resolvePageListHasMore({ listOnly: false, page: 2, nextListLength: 20, result: { list: [], total: -1, hasMore: true }, pageSize: 20 }), true)
	assertEq(mod.shouldAdvancePageNo(2, 0, true), true, '空页但 hasMore=true 时仍推进页码防死循环')
	// 4. 翻页返回空列表且未显式声明 hasMore，防无限空翻页
	assertEq(mod.resolvePageListHasMore({ listOnly: false, page: 2, nextListLength: 20, result: { list: [], total: 50, hasMore: null }, pageSize: 20 }), false)
	assertEq(mod.shouldAdvancePageNo(2, 0, false), false)
	// 5. total 推导
	assertEq(mod.resolvePageListHasMore({ listOnly: false, page: 1, nextListLength: 10, result: { list: Array(10), total: 25, hasMore: null }, pageSize: 20 }), true)
	assertEq(mod.resolvePageListHasMore({ listOnly: false, page: 2, nextListLength: 25, result: { list: Array(5), total: 25, hasMore: null }, pageSize: 20 }), false)
	// 6. 无 total 时按返回条数 >= pageSize 推导
	assertEq(mod.resolvePageListHasMore({ listOnly: false, page: 1, nextListLength: 20, result: { list: Array(20), total: -1, hasMore: null }, pageSize: 20 }), true)
	assertEq(mod.resolvePageListHasMore({ listOnly: false, page: 2, nextListLength: 32, result: { list: Array(12), total: -1, hasMore: null }, pageSize: 20 }), false)
})

await test('calcWebPullDampedDistance：单调递增、渐近上限与紧极限钳制', () => {
	assertEq(mod.calcWebPullDampedDistance(0, 50, 75), 0)
	assertEq(mod.calcWebPullDampedDistance(-20, 50, 75), 0)
	assertEq(mod.calcWebPullDampedDistance(NaN, 50, 75), 0)

	const d1 = mod.calcWebPullDampedDistance(20, 50, 75)
	const d2 = mod.calcWebPullDampedDistance(80, 50, 75)
	const d3 = mod.calcWebPullDampedDistance(500, 50, 75)
	assert(d1 > 0 && d1 < d2 && d2 < d3 && d3 < 75, '宽裕上限下严格单调递增且渐近小于 maxDrag')

	// 紧极限（maxDrag === threshold）时大位移稳定钳制至 maxDrag
	const tightBig = mod.calcWebPullDampedDistance(300, 50, 50)
	assertEq(tightBig, 50, '紧极限大位移应精确钳制在 maxDrag')
})

cleanupOutDir()

console.log('\n' + passed + ' / ' + (passed + failed) + ' passed\n')
if (failed > 0) {
	console.error('❌ verify-page-list 失败：')
	for (const f of failures) console.error('  - ' + f.name + ': ' + f.message)
	process.exit(1)
}
