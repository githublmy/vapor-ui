#!/usr/bin/env node
/**
 * vp-pagination 分页器纯逻辑回归测试
 *
 *   node tools/verify-pagination.mjs
 */

import { createRequire } from 'node:module'
import { mkdtempSync, existsSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-pagination] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-pagination-test-'))
process.on('exit', () => {
	try { rmSync(outDir, { recursive: true, force: true }) } catch {}
})

const outFile = join(outDir, 'pagination_bundle.cjs')
esbuild.buildSync({
	stdin: {
		contents: `export * as pg from './uni_modules/vapor-ui/components/vp-pagination/pagination-logic.ts'`,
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

const { pg } = require(outFile)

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

/** 将条目压缩成易读字符串：页码为数字，省略号为 … */
function show(items) {
	return items.map((i) => (i.type === 'page' ? String(i.page) : '…')).join(' ')
}

console.log('\nvp-pagination 回归测试\n')

test('尺寸与形态枚举非法值回退默认', () => {
	assertEq(pg.resolvePaginationSize('large'), 'large')
	assertEq(pg.resolvePaginationSize('xl'), 'medium')
	assertEq(pg.resolvePaginationMode('simple'), 'simple')
	assertEq(pg.resolvePaginationMode(undefined), 'multi')
})

test('总页数：向上取整、pageCount 优先、至少 1 页、非法输入回退', () => {
	assertEq(pg.resolvePageCount(95, 10, 0), 10)
	assertEq(pg.resolvePageCount(100, 10, 0), 10)
	assertEq(pg.resolvePageCount(101, 10, 0), 11)
	assertEq(pg.resolvePageCount(0, 10, 0), 1)
	assertEq(pg.resolvePageCount(999, 10, 7), 7)
	assertEq(pg.resolvePageCount(25, 0, 0), 3)
	assertEq(pg.resolvePageCount(NaN, 'x', null), 1)
	assertEq(pg.resolvePageCount(-5, 10, -3), 1)
})

test('页码钳制到 [1, pageCount]', () => {
	assertEq(pg.clampPage(0, 8), 1)
	assertEq(pg.clampPage(99, 8), 8)
	assertEq(pg.clampPage(3.7, 8), 3)
	assertEq(pg.clampPage(NaN, 8), 1)
	assertEq(pg.clampPage(5, 0), 1)
})

test('最大按钮数：最小 5、偶数补奇、上限 15', () => {
	assertEq(pg.resolveMaxButtons(undefined), 5)
	assertEq(pg.resolveMaxButtons(3), 5)
	assertEq(pg.resolveMaxButtons(6), 7)
	assertEq(pg.resolveMaxButtons(7), 7)
	assertEq(pg.resolveMaxButtons(99), 15)
})

test('页数不超过最大按钮数时全部展示且无省略号', () => {
	assertEq(show(pg.buildPaginationItems(1, 1, 5)), '1')
	assertEq(show(pg.buildPaginationItems(3, 4, 5)), '1 2 3 4')
	assertEq(show(pg.buildPaginationItems(2, 5, 5)), '1 2 3 4 5')
})

test('maxButtons=5：首部 / 中部 / 尾部窗口', () => {
	assertEq(show(pg.buildPaginationItems(1, 10, 5)), '1 2 3 … 10')
	assertEq(show(pg.buildPaginationItems(2, 10, 5)), '1 2 3 … 10')
	assertEq(show(pg.buildPaginationItems(3, 10, 5)), '1 … 3 … 10')
	assertEq(show(pg.buildPaginationItems(5, 10, 5)), '1 … 5 … 10')
	assertEq(show(pg.buildPaginationItems(9, 10, 5)), '1 … 8 9 10')
	assertEq(show(pg.buildPaginationItems(10, 10, 5)), '1 … 8 9 10')
})

test('maxButtons=7：首部 / 中部 / 尾部窗口', () => {
	assertEq(show(pg.buildPaginationItems(1, 20, 7)), '1 2 3 4 5 … 20')
	assertEq(show(pg.buildPaginationItems(4, 20, 7)), '1 2 3 4 5 … 20')
	assertEq(show(pg.buildPaginationItems(5, 20, 7)), '1 … 4 5 6 … 20')
	assertEq(show(pg.buildPaginationItems(10, 20, 7)), '1 … 9 10 11 … 20')
	assertEq(show(pg.buildPaginationItems(16, 20, 7)), '1 … 15 16 17 … 20')
	assertEq(show(pg.buildPaginationItems(17, 20, 7)), '1 … 16 17 18 19 20')
	assertEq(show(pg.buildPaginationItems(18, 20, 7)), '1 … 16 17 18 19 20')
	assertEq(show(pg.buildPaginationItems(20, 20, 7)), '1 … 16 17 18 19 20')
})

test('页数超出时条目总数恒等于 maxButtons（翻页宽度不抖动）', () => {
	for (const max of [5, 7, 9]) {
		for (let total = max + 1; total <= max + 12; total++) {
			for (let cur = 1; cur <= total; cur++) {
				const items = pg.buildPaginationItems(cur, total, max)
				assertEq(items.length, max, `max=${max} total=${total} cur=${cur}`)
				assertEq(items[0].page, 1, '首项必须是第 1 页')
				assertEq(items[items.length - 1].page, total, '末项必须是最后一页')
				assertEq(items.some((i) => i.type === 'page' && i.page === cur), true, `当前页 ${cur} 必须可见`)
			}
		}
	}
})

test('条目 key 唯一且页码严格递增', () => {
	const items = pg.buildPaginationItems(10, 30, 7)
	const keys = items.map((i) => i.key)
	assertEq(new Set(keys).size, keys.length)
	const pages = items.filter((i) => i.type === 'page').map((i) => i.page)
	assertEq(pages, [...pages].sort((a, b) => a - b))
	assertEq(items.filter((i) => i.type === 'ellipsis').every((i) => i.page === 0), true)
})

test('当前页越界时按钳制后的页码生成窗口', () => {
	assertEq(show(pg.buildPaginationItems(0, 10, 5)), '1 2 3 … 10')
	assertEq(show(pg.buildPaginationItems(99, 10, 5)), '1 … 8 9 10')
})

console.log(`\n通过 ${passed} 项，失败 ${failed} 项\n`)
if (failed > 0) process.exit(1)
