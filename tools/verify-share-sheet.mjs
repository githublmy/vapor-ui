#!/usr/bin/env node
/**
 * vp-share-sheet 分享面板纯逻辑回归测试
 *
 *   node tools/verify-share-sheet.mjs
 */

import { createRequire } from 'node:module'
import { mkdtempSync, existsSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-share-sheet] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-share-sheet-test-'))
process.on('exit', () => {
	try { rmSync(outDir, { recursive: true, force: true }) } catch {}
})

const outFile = join(outDir, 'share_sheet_bundle.cjs')
esbuild.buildSync({
	stdin: {
		contents: `export * as ss from './uni_modules/vapor-ui/components/vp-share-sheet/share-sheet-logic.ts'`,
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

const { ss } = require(outFile)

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

console.log('\nvp-share-sheet 回归测试\n')

test('一维与二维选项归一化及空行过滤', () => {
	assertEq(ss.normalizeShareSheetRows([]), [])
	assertEq(ss.normalizeShareSheetRows(null), [])
	const flat = ss.normalizeShareSheetRows([{ name: '微信' }, { name: '微博' }])
	assertEq(flat.length, 1)
	assertEq(flat[0].length, 2)

	const multi = ss.normalizeShareSheetRows([[{ name: '微信' }], [], [{ name: '海报' }, { name: '链接' }]])
	assertEq(multi.length, 2)
	assertEq(multi[1].length, 2)
	assertEq(ss.computeShareSheetFlatIndex(multi, 1, 1), 2)
})

test('内置渠道预设图标与自定义图片/颜色优先级', () => {
	const wechat = ss.resolveShareSheetVisual({ name: '微信', icon: 'wechat' })
	assertEq(wechat.iconName, 'wechat-fill')
	assertEq(wechat.bgColor, '#07c160')
	assertEq(wechat.isPreset, true)

	// 工具类预设走静默中性表面（不硬编码彩虹底色，深浅色自适应）
	const link = ss.resolveShareSheetVisual({ name: '复制链接', icon: 'link' })
	assertEq(link.iconName, 'link')
	assertEq(link.bgColor, '')
	assertEq(link.iconColor, '')
	assertEq(link.isPreset, true)

	const overridden = ss.resolveShareSheetVisual({ name: '微信', icon: 'wechat', bgColor: '#111111' })
	assertEq(overridden.bgColor, '#111111')
	assertEq(overridden.iconName, 'wechat-fill')

	const img = ss.resolveShareSheetVisual({ name: '自定义', icon: 'wechat', image: 'https://example.com/a.png' })
	assertEq(img.image, 'https://example.com/a.png')
	assertEq(img.iconName, '')

	const fallback = ss.resolveShareSheetVisual({ name: '分享' })
	assertEq(fallback.iconName, 'share')
	assertEq(fallback.isPreset, false)
})

test('可点击判定拦截禁用与空项', () => {
	assertEq(ss.isShareSheetOptionClickable({ name: '微信' }), true)
	assertEq(ss.isShareSheetOptionClickable({ name: '微信', disabled: true }), false)
	assertEq(ss.isShareSheetOptionClickable(null), false)
})

test('分组行副说明高度判定忽略空字符串与纯空白', () => {
	assertEq(ss.hasShareSheetRowDescription([]), false)
	assertEq(ss.hasShareSheetRowDescription([{ name: '微信' }, { name: 'QQ', description: '   ' }]), false)
	assertEq(ss.hasShareSheetRowDescription([{ name: '微信' }, { name: '保存', description: '导出图' }]), true)
})

console.log(`\n通过 ${passed} 项，失败 ${failed} 项\n`)
if (failed > 0) process.exit(1)
