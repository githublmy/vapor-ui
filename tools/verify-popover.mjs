#!/usr/bin/env node
/**
 * vp-popover 气泡弹出框纯逻辑回归测试
 *
 *   node tools/verify-popover.mjs
 */

import { createRequire } from 'node:module'
import { mkdtempSync, existsSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-popover] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-popover-test-'))
process.on('exit', () => {
	try { rmSync(outDir, { recursive: true, force: true }) } catch {}
})

const outFile = join(outDir, 'popover_bundle.cjs')
esbuild.buildSync({
	stdin: {
		contents: `export * as po from './uni_modules/vapor-ui/components/vp-popover/popover-logic.ts'`,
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

const { po } = require(outFile)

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

console.log('\nvp-popover 回归测试\n')

test('枚举归一化与 12 方位解析/翻转', () => {
	assertEq(po.resolvePopoverPlacement('top-end'), 'top-end')
	assertEq(po.resolvePopoverPlacement('bad'), 'bottom')
	assertEq(po.resolvePopoverTheme('dark'), 'dark')
	assertEq(po.resolvePopoverTheme('x'), 'light')
	assertEq(po.resolvePopoverTrigger('manual'), 'manual')
	assertEq(po.resolvePopoverTrigger('hover'), 'click')

	assertEq(po.parsePopoverPlacement('bottom-start'), { side: 'bottom', align: 'start' })
	assertEq(po.parsePopoverPlacement('left'), { side: 'left', align: 'center' })
	assertEq(po.flipPopoverPlacement('top-start'), 'bottom-start')
	assertEq(po.flipPopoverPlacement('right-end'), 'left-end')
	assertEq(po.flipPopoverPlacement('bottom'), 'top')
})

test('操作菜单归一化：空 text 过滤、badge 截断与 dot 互斥', () => {
	const items = po.normalizePopoverActions([
		{ text: '扫一扫', icon: 'scan', badge: 120 },
		{ text: '  ' },
		{ text: '消息', dot: true, divided: true },
		{ text: '删除', value: 'del', disabled: true, color: '#d0271f' }
	])
	assertEq(items.length, 3)
	assertEq(items[0].badgeText, '99+')
	assertEq(items[0].showDot, false)
	assertEq(items[1].showDot, true)
	assertEq(items[1].divided, true)
	assertEq(items[2].value, 'del')
	assertEq(items[2].disabled, true)
})

test('几何定位：常规 bottom 居中与自动向上翻转（空间不足）', () => {
	const vp = { width: 390, height: 844, safeTop: 44, safeBottom: 0 }
	const geo = po.computePopoverGeometry(
		{ left: 155, top: 200, width: 80, height: 32 },
		{ width: 160, height: 100 },
		vp,
		{ placement: 'bottom', offset: 10 }
	)
	assert(geo != null)
	assertEq(geo.placement, 'bottom')
	assertEq(geo.side, 'bottom')
	assertEq(geo.left, 115)
	assertEq(geo.top, 242)
	assertEq(geo.arrowLeft, 75) // anchor center 195 - left 115 - 5 = 75

	// 锚点靠近底部，下方空间不足自动翻转为 top
	const flipped = po.computePopoverGeometry(
		{ left: 155, top: 780, width: 80, height: 32 },
		{ width: 160, height: 120 },
		vp,
		{ placement: 'bottom', offset: 10, autoFlip: true }
	)
	assert(flipped != null)
	assertEq(flipped.placement, 'top')
	assertEq(flipped.side, 'top')
	assertEq(flipped.top, 650)
})

test('视口左右边缘夹紧时，小三角箭头仍精确对准触发锚点中心', () => {
	const vp = { width: 390, height: 844, safeTop: 44, safeBottom: 0 }
	// 锚点靠左 (left: 16, width: 48 => centerX = 40)，气泡宽 220 被夹紧在 left=8
	const leftEdge = po.computePopoverGeometry(
		{ left: 16, top: 200, width: 48, height: 32 },
		{ width: 220, height: 60 },
		vp,
		{ placement: 'top', offset: 10 }
	)
	assert(leftEdge != null)
	assertEq(leftEdge.left, 8)
	// arrowLeft = 40 - 8 - 5 = 27
	assertEq(leftEdge.arrowLeft, 27)

	// 锚点完全滚出视口返回 null
	const out = po.computePopoverGeometry(
		{ left: 16, top: -60, width: 48, height: 32 },
		{ width: 120, height: 60 },
		vp
	)
	assertEq(out, null)
})

test('全局气泡互斥注册：新实例打开自动关闭旧实例', () => {
	let closedA = 0
	let closedB = 0
	const idA = po.registerActivePopover(() => { closedA++ })
	assert(po.isActivePopover(idA))
	const idB = po.registerActivePopover(() => { closedB++ })
	assertEq(closedA, 1)
	assert(!po.isActivePopover(idA))
	assert(po.isActivePopover(idB))
	po.unregisterActivePopover(idB)
	assert(!po.isActivePopover(idB))
	assertEq(closedB, 0)
})

console.log(`\n总计：${passed} 通过，${failed} 失败\n`)
if (failed > 0) process.exit(1)
