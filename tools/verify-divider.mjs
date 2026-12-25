#!/usr/bin/env node
/**
 * vp-divider 分割线组件纯逻辑回归测试
 *
 *   node tools/verify-divider.mjs
 *
 * 覆盖：uni_modules/vapor-ui/components/vp-divider/divider-logic.ts 的枚举归一化、
 * 细线判断、边距/线粗/偏置短边长度归一化，以及水平/垂直与渐隐样式拼装。
 */

import { createRequire } from 'node:module'
import { mkdtempSync, existsSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-divider] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-divider-test-'))
const cleanupOutDir = () => {
	try {
		rmSync(outDir, { recursive: true, force: true })
	} catch {}
}
process.on('exit', cleanupOutDir)

const outFile = join(outDir, 'divider_bundle.cjs')
esbuild.buildSync({
	entryPoints: [join(root, 'uni_modules/vapor-ui/components/vp-divider/divider-logic.ts')],
	bundle: true,
	platform: 'node',
	format: 'cjs',
	target: 'node18',
	nodePaths: [join(root, 'docs/node_modules')],
	logLevel: 'warning',
	outfile: outFile
})

const dv = require(outFile)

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

console.log('\nvp-divider 分割线组件回归测试\n')

test('方向、文案位置与线型归一化（含 dashed 简写兼容）', () => {
	assertEq(dv.resolveDividerDirection('horizontal'), 'horizontal')
	assertEq(dv.resolveDividerDirection('vertical'), 'vertical')
	assertEq(dv.resolveDividerDirection('diagonal'), 'horizontal')

	assertEq(dv.resolveDividerContentPosition('left'), 'left')
	assertEq(dv.resolveDividerContentPosition('right'), 'right')
	assertEq(dv.resolveDividerContentPosition('top'), 'center')

	assertEq(dv.resolveDividerLineStyle('solid', false), 'solid')
	assertEq(dv.resolveDividerLineStyle('solid', true), 'dashed')
	assertEq(dv.resolveDividerLineStyle('dotted', true), 'dotted', 'explicit dotted wins over dashed')
	assertEq(dv.resolveDividerLineStyle('unknown', true), 'dashed')
})

test('长度参数归一化：thickness / margin / height / sideWidth', () => {
	assertEq(dv.resolveDividerThickness(2), '2px')
	assertEq(dv.resolveDividerThickness(0), '')
	assertEq(dv.resolveDividerThickness('50%'), '')

	assertEq(dv.resolveDividerMargin(0), '0px')
	assertEq(dv.resolveDividerMargin(-10), '0px')
	assertEq(dv.resolveDividerMargin(24), '24px')
	assertEq(dv.resolveDividerMargin('10%'), '')

	assertEq(dv.resolveDividerVerticalHeight(16), '16px')
	assertEq(dv.resolveDividerVerticalHeight(0), '')

	assertEq(dv.resolveDividerSideWidth('').widthCss, '32px')
	assertEq(dv.resolveDividerSideWidth('').hidden, false)
	assertEq(dv.resolveDividerSideWidth(0).hidden, true)
	assertEq(dv.resolveDividerSideWidth('0px').hidden, true)
	assertEq(dv.resolveDividerSideWidth('15%').widthCss, '15%')
	assertEq(dv.resolveDividerSideWidth('15%').hidden, false)
})

test('细线判断 shouldUseDividerHairline：仅实线且未指定 thickness 时生效', () => {
	assertEq(dv.shouldUseDividerHairline(true, 'solid', ''), true)
	assertEq(dv.shouldUseDividerHairline(false, 'solid', ''), false)
	assertEq(dv.shouldUseDividerHairline(true, 'dashed', ''), false)
	assertEq(dv.shouldUseDividerHairline(true, 'dotted', ''), false)
	assertEq(dv.shouldUseDividerHairline(true, 'solid', '2px'), false)
})

test('根节点外边距与垂直高度内联样式', () => {
	assertEq(
		dv.buildDividerRootStyle({ direction: 'horizontal', marginCss: '0px', verticalHeightCss: '16px' }),
		'margin-top:0px;margin-bottom:0px;'
	)
	assertEq(
		dv.buildDividerRootStyle({ direction: 'vertical', marginCss: '12px', verticalHeightCss: '16px' }),
		'margin-left:12px;margin-right:12px;height:16px;'
	)
})

test('水平线条内联样式：实线、渐变、三参数渐隐与虚线', () => {
	const solid = dv.buildDividerLineStyle({
		direction: 'horizontal',
		side: 'single',
		lineStyle: 'solid',
		thicknessCss: '2px',
		lineColor: '#2563eb',
		fade: false,
		fixedWidthCss: ''
	})
	assertEq(solid, 'height:2px;background-color:#2563eb;')

	const fadeLeft = dv.buildDividerLineStyle({
		direction: 'horizontal',
		side: 'left',
		lineStyle: 'solid',
		thicknessCss: '',
		lineColor: '#2563eb',
		fade: true,
		fixedWidthCss: '32px'
	})
	assertEq(
		fadeLeft,
		'width:32px;background-image:linear-gradient(to right, transparent, #2563eb);background-color:transparent;'
	)

	const fadeRight = dv.buildDividerLineStyle({
		direction: 'horizontal',
		side: 'right',
		lineStyle: 'solid',
		thicknessCss: '',
		lineColor: '#2563eb',
		fade: true,
		fixedWidthCss: ''
	})
	assertEq(
		fadeRight,
		'background-image:linear-gradient(to left, transparent, #2563eb);background-color:transparent;'
	)

	const dashed = dv.buildDividerLineStyle({
		direction: 'horizontal',
		side: 'single',
		lineStyle: 'dashed',
		thicknessCss: '2px',
		lineColor: '#64748b',
		fade: false,
		fixedWidthCss: ''
	})
	assertEq(dashed, 'border-top-width:2px;border-top-color:#64748b;')
})

test('垂直线条与文字内联样式', () => {
	const vSolid = dv.buildDividerLineStyle({
		direction: 'vertical',
		side: 'single',
		lineStyle: 'solid',
		thicknessCss: '2px',
		lineColor: '#2563eb',
		fade: false,
		fixedWidthCss: ''
	})
	assertEq(vSolid, 'width:2px;background-color:#2563eb;')

	const vDotted = dv.buildDividerLineStyle({
		direction: 'vertical',
		side: 'single',
		lineStyle: 'dotted',
		thicknessCss: '2px',
		lineColor: '#2563eb',
		fade: false,
		fixedWidthCss: ''
	})
	assertEq(vDotted, 'border-left-width:2px;border-left-color:#2563eb;')

	assertEq(dv.buildDividerTextStyle(' #2563eb ', '14px'), 'color:#2563eb;font-size:14px;')
	assertEq(dv.buildDividerTextStyle('', ''), '')
})

console.log(`\n${passed} / ${passed + failed} passed\n`)
if (failed > 0) {
	process.exit(1)
}
