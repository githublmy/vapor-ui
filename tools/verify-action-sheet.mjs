#!/usr/bin/env node
/**
 * vp-action-sheet 动作面板纯逻辑回归测试
 *
 *   node tools/verify-action-sheet.mjs
 */

import { createRequire } from 'node:module'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-action-sheet] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-action-sheet-test-'))
const cleanupOutDir = () => {
	try { rmSync(outDir, { recursive: true, force: true }) } catch {}
}
process.on('exit', cleanupOutDir)

const outFile = join(outDir, 'action-sheet-logic.cjs')
esbuild.buildSync({
	entryPoints: [join(root, 'uni_modules/vapor-ui/components/vp-action-sheet/action-sheet-logic.ts')],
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

function assertEq(a, b, msg) {
	if (a !== b) throw new Error((msg || 'assertEq') + '：期望 ' + JSON.stringify(b) + '，实际 ' + JSON.stringify(a))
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

console.log('\nvp-action-sheet 动作面板回归测试\n')

await test('isActionSheetItemClickable：拦截 disabled 与 loading 项', () => {
	assertEq(mod.isActionSheetItemClickable({ name: '分享' }), true)
	assertEq(mod.isActionSheetItemClickable({ name: '禁用', disabled: true }), false)
	assertEq(mod.isActionSheetItemClickable({ name: '加载中', loading: true }), false)
	assertEq(mod.isActionSheetItemClickable({ name: '双态', disabled: true, loading: true }), false)
})

await test('语义类名、自定义色与图标配色：disabled 优先级高于语义色与自定义色', () => {
	assertEq(mod.resolveActionSheetItemClass({ name: 'A' }, 0), '')
	assertEq(mod.resolveActionSheetItemClass({ name: 'B' }, 1), 'vp-action-sheet__item--bordered')
	assertEq(mod.resolveActionSheetItemClass({ name: 'C', disabled: true }, 2), 'vp-action-sheet__item--bordered vp-action-sheet__item--disabled')

	assertEq(mod.resolveActionSheetItemNameClass({ name: '删除', type: 'danger' }), 'vp-action-sheet__name--danger')
	assertEq(mod.resolveActionSheetItemNameClass({ name: '删除', type: 'danger', disabled: true }), 'vp-action-sheet__name--disabled')
	assertEq(mod.resolveActionSheetItemNameClass({ name: '普通' }), '')

	assertEq(mod.resolveActionSheetItemNameStyle({ name: '定制', color: '#7c4dff' }), 'color: #7c4dff;')
	assertEq(mod.resolveActionSheetItemNameStyle({ name: '定制', color: '#7c4dff', disabled: true }), '')

	assertEq(mod.resolveActionSheetIconType({ name: 'A', type: 'warning' }), 'warning')
	assertEq(mod.resolveActionSheetIconType({ name: 'A', type: 'warning', disabled: true }), 'info')
	assertEq(mod.resolveActionSheetIconType({ name: 'A' }), 'default')
})

await test('列表最大高度与滚动启用判定：防小屏与长列表撑出屏幕顶部', () => {
	assertEq(mod.resolveActionSheetMaxListHeight(800), 440)
	assertEq(mod.resolveActionSheetMaxListHeight(200), 160, '超矮横屏保底 160px')
	assertEq(mod.resolveActionSheetMaxListHeight(0), 364, '异常窗口高度回退 364px')
	assertEq(mod.resolveActionSheetMaxListHeight(null), 364)

	const shortList = [{ name: 'A' }, { name: 'B', subname: '说明' }]
	assertEq(mod.estimateActionSheetListHeight(shortList), 52 + 68)
	assertEq(mod.shouldUseActionSheetScroll(false, shortList, 364), false)

	const longList = Array.from({ length: 8 }, (_, i) => ({ name: '项' + i, subname: i % 2 === 0 ? '副标题' : '' }))
	// 4*68 + 4*52 = 480 > 364
	assertEq(mod.estimateActionSheetListHeight(longList), 480)
	assertEq(mod.shouldUseActionSheetScroll(false, longList, 364), true)
	assertEq(mod.shouldUseActionSheetScroll(true, longList, 364), false, '传入自定义默认插槽时不接管滚动')
})

cleanupOutDir()

console.log('\n' + passed + ' / ' + (passed + failed) + ' passed\n')
if (failed > 0) {
	console.error('❌ verify-action-sheet 失败：')
	for (const f of failures) console.error('  - ' + f.name + ': ' + f.message)
	process.exit(1)
}
