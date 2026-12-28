#!/usr/bin/env node
/**
 * vp-load-more 加载更多状态条纯逻辑回归测试
 *
 *   node tools/verify-load-more.mjs
 */

import { createRequire } from 'node:module'
import { mkdtempSync, existsSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-load-more] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-load-more-test-'))
process.on('exit', () => {
	try { rmSync(outDir, { recursive: true, force: true }) } catch {}
})

const outFile = join(outDir, 'load_more_bundle.cjs')
esbuild.buildSync({
	stdin: {
		contents: `export * as lm from './uni_modules/vapor-ui/components/vp-load-more/load-more-logic.ts'`,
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

const { lm } = require(outFile)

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

console.log('\nvp-load-more 回归测试\n')

test('状态、加载器与线型枚举归一化', () => {
	assertEq(lm.resolveLoadMoreStatus('loading'), 'loading')
	assertEq(lm.resolveLoadMoreStatus('nomore'), 'nomore')
	assertEq(lm.resolveLoadMoreStatus('error'), 'error')
	assertEq(lm.resolveLoadMoreStatus('unknown'), 'loadmore')
	assertEq(lm.resolveLoadMoreLoadingMode('dots'), 'dots')
	assertEq(lm.resolveLoadMoreLoadingMode('spin'), 'circular')
	assertEq(lm.resolveLoadMoreLineStyle('dashed'), 'dashed')
	assertEq(lm.resolveLoadMoreLineStyle('wavy'), 'solid')
})

test('可点击状态与两侧分割线显隐判定', () => {
	assertEq(lm.isLoadMoreInteractive('loadmore'), true)
	assertEq(lm.isLoadMoreInteractive('error'), true)
	assertEq(lm.isLoadMoreInteractive('loading'), false)
	assertEq(lm.isLoadMoreInteractive('nomore'), false)

	assertEq(lm.shouldShowLoadMoreLines(true, 'nomore', true), true)
	assertEq(lm.shouldShowLoadMoreLines(true, 'loading', true), false)
	assertEq(lm.shouldShowLoadMoreLines(false, 'nomore', true), false)
	assertEq(lm.shouldShowLoadMoreLines(true, 'nomore', false), false)
})

test('文案解析支持显式空串覆盖与语言包兜底', () => {
	const defaults = {
		loadmore: '点击加载更多',
		loading: '正在加载…',
		nomore: '没有更多了',
		error: '加载失败，点击重试'
	}
	assertEq(lm.resolveLoadMoreText({ status: 'loadmore', defaults }), '点击加载更多')
	assertEq(lm.resolveLoadMoreText({ status: 'loading', loadingText: '读取中', defaults }), '读取中')
	assertEq(lm.resolveLoadMoreText({ status: 'nomore', nomoreText: '', defaults }), '')
	assertEq(lm.resolveLoadMoreText({ status: 'error', defaults }), '加载失败，点击重试')
})

test('外边距、文字与线条内联样式拼装', () => {
	assertEq(lm.buildLoadMoreRootStyle(0, 20), 'margin-top:0px;margin-bottom:20px;')
	assertEq(lm.buildLoadMoreRootStyle('10%', ''), '')
	assertEq(lm.buildLoadMoreTextStyle(14, '#2563eb'), 'font-size:14px;color:#2563eb;')
	assertEq(lm.buildLoadMoreLineStyle('dotted', '#94a3b8'), 'border-top-style:dotted;border-top-color:#94a3b8;')
	assertEq(lm.buildLoadMoreLineStyle('solid', ''), '')
})

console.log(`\n通过 ${passed} 项，失败 ${failed} 项\n`)
if (failed > 0) process.exit(1)
