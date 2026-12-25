#!/usr/bin/env node
/**
 * vp-tag 标签组件纯逻辑回归测试
 *
 *   node tools/verify-tag.mjs
 */

import { createRequire } from 'node:module'
import { mkdtempSync, existsSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-tag] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-tag-test-'))
const cleanupOutDir = () => {
	try {
		rmSync(outDir, { recursive: true, force: true })
	} catch {}
}
process.on('exit', cleanupOutDir)

const outFile = join(outDir, 'tag_bundle.cjs')
esbuild.buildSync({
	entryPoints: [join(root, 'uni_modules/vapor-ui/components/vp-tag/tag-logic.ts')],
	bundle: true,
	platform: 'node',
	format: 'cjs',
	target: 'node18',
	nodePaths: [join(root, 'docs/node_modules')],
	logLevel: 'warning',
	outfile: outFile
})

const tag = require(outFile)

let passed = 0
let failed = 0

function assertEq(actual, expected, msg) {
	if (JSON.stringify(actual) !== JSON.stringify(expected)) {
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

console.log('\nvp-tag 标签组件回归测试\n')

test('类型与尺寸归一化：合法值透传，非法值回退默认', () => {
	assertEq(tag.resolveTagType('success'), 'success')
	assertEq(tag.resolveTagType('unknown'), 'primary')
	assertEq(tag.resolveTagSize('large'), 'large')
	assertEq(tag.resolveTagSize('xl'), 'medium')
})

test('视觉状态推导：普通标签按 plain 区分，可选未选中归为 unchecked', () => {
	assertEq(tag.resolveTagVisualState({ checkable: false, checked: false, plain: true }), 'plain')
	assertEq(tag.resolveTagVisualState({ checkable: false, checked: false, plain: false }), 'filled')
	assertEq(tag.resolveTagVisualState({ checkable: true, checked: false, plain: true }), 'unchecked')
	assertEq(tag.resolveTagVisualState({ checkable: true, checked: false, plain: false }), 'unchecked')
	assertEq(tag.resolveTagVisualState({ checkable: true, checked: true, plain: true }), 'plain')
	assertEq(tag.resolveTagVisualState({ checkable: true, checked: true, plain: false }), 'filled')
})

test('图标配色推导：未选中中性灰、朴素同语义色、实心走 onBg 反色', () => {
	assertEq(tag.resolveTagIconColorProps({ type: 'primary', visualState: 'unchecked' }), {
		iconType: 'default',
		onBg: false
	})
	assertEq(tag.resolveTagIconColorProps({ type: 'success', visualState: 'plain' }), {
		iconType: 'success',
		onBg: false
	})
	assertEq(tag.resolveTagIconColorProps({ type: 'danger', visualState: 'filled' }), {
		iconType: 'default',
		onBg: true
	})
})

test('受控与非受控选中态判定：显式 false 必须视为受控', () => {
	assertEq(tag.resolveTagCheckedState(null, true), { controlled: false, checked: true })
	assertEq(tag.resolveTagCheckedState(undefined, false), { controlled: false, checked: false })
	assertEq(tag.resolveTagCheckedState(false, true), { controlled: true, checked: false })
	assertEq(tag.resolveTagCheckedState(true, false), { controlled: true, checked: true })
})

test('图标尺寸阶梯按 mini / small / medium / large 单调递增', () => {
	const sizes = ['mini', 'small', 'medium', 'large']
	for (let i = 1; i < sizes.length; i++) {
		const prev = sizes[i - 1]
		const cur = sizes[i]
		if (!(tag.TAG_ICON_SIZE_PX[cur] > tag.TAG_ICON_SIZE_PX[prev])) {
			throw new Error('prefix icon size should increase')
		}
		if (!(tag.TAG_CLOSE_ICON_SIZE_PX[cur] > tag.TAG_CLOSE_ICON_SIZE_PX[prev])) {
			throw new Error('close icon size should increase')
		}
	}
})

console.log(`\n${passed} / ${passed + failed} passed\n`)
if (failed > 0) {
	process.exit(1)
}
