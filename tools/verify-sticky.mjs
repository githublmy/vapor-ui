#!/usr/bin/env node
/**
 * vp-sticky 粘性吸顶纯逻辑回归测试
 *
 *   node tools/verify-sticky.mjs
 */

import { createRequire } from 'node:module'
import { mkdtempSync, existsSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-sticky] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-sticky-test-'))
process.on('exit', () => {
	try { rmSync(outDir, { recursive: true, force: true }) } catch {}
})

const outFile = join(outDir, 'sticky_bundle.cjs')
esbuild.buildSync({
	stdin: {
		contents: `export * as st from './uni_modules/vapor-ui/components/vp-sticky/sticky-logic.ts'`,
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

const { st } = require(outFile)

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

console.log('\nvp-sticky 回归测试\n')

test('枚举、层级与偏移长度解析（px / rpx / 非法兜底）', () => {
	assertEq(st.resolveStickyPosition('bottom'), 'bottom')
	assertEq(st.resolveStickyPosition('invalid'), 'top')
	assertEq(st.resolveStickyZIndex(undefined), 850)
	assertEq(st.resolveStickyZIndex(910.8), 910)
	assertEq(st.resolveStickyOffsetPx(48), 48)
	assertEq(st.resolveStickyOffsetPx('96rpx', 375), 48)
	assertEq(st.resolveStickyOffsetPx(-10), 0)
	assertEq(st.resolveStickyContainerHeightPx('300px'), 300)
	assertEq(st.resolveStickyContainerHeightPx(0), 0)
})

test('顶部吸顶状态计算：常态 / 吸顶 / 容器边缘平滑推出 / 禁用', () => {
	assertEq(st.computeTopStickyState({ rootTop: 50, rootHeight: 44, offsetTop: 40 }), { fixed: false, translateY: 0 })
	assertEq(st.computeTopStickyState({ rootTop: 40, rootHeight: 44, offsetTop: 40 }), { fixed: true, translateY: 0 })
	assertEq(
		st.computeTopStickyState({ rootTop: -20, rootHeight: 44, offsetTop: 40, containerBottom: 120 }),
		{ fixed: true, translateY: 0 }
	)
	// 容器底边 70 < 吸顶底边 84 -> 推出 -14px
	assertEq(
		st.computeTopStickyState({ rootTop: -120, rootHeight: 44, offsetTop: 40, containerBottom: 70 }),
		{ fixed: true, translateY: -14 }
	)
	// 容器底边继续上滑至 20 -> 紧贴容器底边继续推出 -64px
	assertEq(
		st.computeTopStickyState({ rootTop: -200, rootHeight: 44, offsetTop: 40, containerBottom: 20 }),
		{ fixed: true, translateY: -64 }
	)
	// 容器底边完全离开视口顶部 (<= 0) -> 释放吸顶状态避免悬停残留
	assertEq(
		st.computeTopStickyState({ rootTop: -300, rootHeight: 44, offsetTop: 40, containerBottom: -10 }),
		{ fixed: false, translateY: 0 }
	)
	assertEq(
		st.computeTopStickyState({ rootTop: -20, rootHeight: 44, offsetTop: 40, disabled: true }),
		{ fixed: false, translateY: 0 }
	)
})

test('底部吸底状态计算：常态 / 吸底 / 容器顶边向下推出', () => {
	assertEq(
		st.computeBottomStickyState({ rootBottom: 600, rootHeight: 48, offsetBottom: 20, viewportHeight: 700 }),
		{ fixed: false, translateY: 0 }
	)
	assertEq(
		st.computeBottomStickyState({ rootBottom: 700, rootHeight: 48, offsetBottom: 20, viewportHeight: 700 }),
		{ fixed: true, translateY: 0 }
	)
	// limitBottom=680, stickyTop=632; containerTop=650 > 632 -> 推出 +18px
	assertEq(
		st.computeBottomStickyState({
			rootBottom: 750,
			rootHeight: 48,
			offsetBottom: 20,
			viewportHeight: 700,
			containerTop: 650
		}),
		{ fixed: true, translateY: 18 }
	)
})

test('容器边界推导与占位/固定内联样式构建', () => {
	assertEq(st.resolveContainerBoundary(220, 10, 300, 'top'), 220)
	assertEq(st.resolveContainerBoundary(null, 10, 300, 'top'), 310)
	assertEq(st.resolveContainerBoundary(null, 500, 300, 'bottom'), 200)
	assertEq(st.resolveContainerBoundary(null, 10, 0, 'top'), null)

	assertEq(st.buildStickyPlaceholderStyle(true, 44, false, 0, 850), 'height:44px;')
	assertEq(st.buildStickyPlaceholderStyle(false, 44, false, 0, 850), '')

	const innerFixed = st.buildStickyInnerStyle({
		fixed: true,
		useCssSticky: false,
		position: 'top',
		offsetTopPx: 48,
		offsetBottomPx: 0,
		zIndex: 850,
		leftPx: 16,
		widthPx: 343,
		translateY: -12,
		background: '#ffffff'
	})
	assert(innerFixed.includes('position:fixed;'))
	assert(innerFixed.includes('left:16px;width:343px;'))
	assert(innerFixed.includes('top:48px;z-index:850;'))
	assert(innerFixed.includes('transform:translateY(-12px);'))
	assert(innerFixed.includes('background-color:#ffffff;'))
})

console.log(`\n总计：${passed} 通过，${failed} 失败\n`)
if (failed > 0) process.exit(1)
