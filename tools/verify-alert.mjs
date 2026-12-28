#!/usr/bin/env node
/**
 * vp-alert 页内警告提示框纯逻辑回归测试
 *
 *   node tools/verify-alert.mjs
 */

import { createRequire } from 'node:module'
import { mkdtempSync, existsSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-alert] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-alert-test-'))
process.on('exit', () => {
	try { rmSync(outDir, { recursive: true, force: true }) } catch {}
})

const outFile = join(outDir, 'alert_bundle.cjs')
esbuild.buildSync({
	stdin: {
		contents: `export * as al from './uni_modules/vapor-ui/components/vp-alert/alert-logic.ts'`,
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

const { al } = require(outFile)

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

console.log('\nvp-alert 回归测试\n')

test('语义类型与变体归一化（error 映射为 danger）', () => {
	assertEq(al.resolveAlertType('error'), 'danger')
	assertEq(al.resolveAlertType('warning'), 'warning')
	assertEq(al.resolveAlertType('unknown'), 'info')
	assertEq(al.resolveAlertVariant('solid'), 'solid')
	assertEq(al.resolveAlertVariant('outline'), 'outline')
	assertEq(al.resolveAlertVariant('ghost'), 'soft')
})

test('默认图标与自定义图标解析', () => {
	assertEq(al.resolveAlertIconName(true, '', 'success'), 'check-circle-fill')
	assertEq(al.resolveAlertIconName(true, '', 'warning'), 'warning-circle-fill')
	assertEq(al.resolveAlertIconName(true, '', 'danger'), 'close-circle-fill')
	assertEq(al.resolveAlertIconName(true, 'bell-fill', 'info'), 'bell-fill')
	assertEq(al.resolveAlertIconName(false, 'bell-fill', 'info'), '')
	assertEq(al.resolveAlertIconSize(true, true), 20)
	assertEq(al.resolveAlertIconSize(true, false), 17)
})

test('容器与文字修饰类名组合准确', () => {
	const softClasses = al.resolveAlertContainerClasses({
		type: 'warning',
		variant: 'soft',
		round: true,
		bordered: true,
		banner: false,
		center: false,
		hasDescription: true
	})
	assert(softClasses.includes('vp-alert--soft-warning'))
	assert(softClasses.includes('vp-alert--round'))
	assert(softClasses.includes('vp-alert--bordered'))
	assert(softClasses.includes('vp-alert--with-desc'))

	const bannerClasses = al.resolveAlertContainerClasses({
		type: 'warning',
		variant: 'soft',
		round: true,
		bordered: true,
		banner: true,
		center: true,
		hasDescription: false
	})
	assert(bannerClasses.includes('vp-alert--banner'))
	assert(!bannerClasses.includes('vp-alert--round'))
	assert(!bannerClasses.includes('vp-alert--bordered'))

	assertEq(al.resolveAlertTextModifierClass('vp-alert__title', 'solid', 'primary'), 'vp-alert__title--solid')
	assertEq(al.resolveAlertTextModifierClass('vp-alert__title', 'soft', 'success'), 'vp-alert__title--success')
})

console.log(`\n通过 ${passed} 项，失败 ${failed} 项\n`)
if (failed > 0) process.exit(1)
