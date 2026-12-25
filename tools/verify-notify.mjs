#!/usr/bin/env node
/**
 * vp-notify 消息通知纯逻辑与命令式状态机回归测试
 *
 *   node tools/verify-notify.mjs
 */

import { createRequire } from 'node:module'
import { mkdtempSync, existsSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-notify] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-notify-test-'))
process.on('exit', () => {
	try { rmSync(outDir, { recursive: true, force: true }) } catch {}
})

const outFile = join(outDir, 'notify_bundle.cjs')
esbuild.buildSync({
	stdin: {
		contents: `
			export * as nl from './uni_modules/vapor-ui/components/vp-notify/notify-logic.ts'
			export * as nu from './uni_modules/vapor-ui/utils/notify.ts'
		`,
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

const { nl, nu } = require(outFile)

let passed = 0
let failed = 0
function assert(cond, msg) { if (!cond) throw new Error(msg || 'assertion failed') }
function assertEq(a, b, msg) {
	if (JSON.stringify(a) !== JSON.stringify(b)) {
		throw new Error(`${msg || 'mismatch'}: expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`)
	}
}
async function test(name, fn) {
	try {
		await fn()
		console.log(`  ✓ ${name}`)
		passed++
	} catch (e) {
		console.error(`  ✗ ${name}: ${e && e.message ? e.message : e}`)
		failed++
	}
}

console.log('\nvp-notify 回归测试\n')

await test('类型、位置、时长与默认图标解析', () => {
	assertEq(nl.resolveNotifyType('danger'), 'danger')
	assertEq(nl.resolveNotifyType('invalid'), 'primary')
	assertEq(nl.resolveNotifyPosition('bottom'), 'bottom')
	assertEq(nl.resolveNotifyPosition('left'), 'top')
	assertEq(nl.resolveNotifyDuration(0), 0)
	assertEq(nl.resolveNotifyDuration(-500), 0)
	assertEq(nl.resolveNotifyDuration(NaN), 3000)

	const glyphs = { 'check-circle': 1, 'bell': 1 }
	assertEq(nl.resolveNotifyIconName('success', '', glyphs), 'check-circle')
	assertEq(nl.resolveNotifyIconName('success', 'none', glyphs), '')
	assertEq(nl.resolveNotifyIconName('success', 'bell', glyphs), 'bell')
	assertEq(nl.resolveNotifyIconName('success', 'not-exist', glyphs), '')
})

await test('安全区偏移：区分原生导航栏、自定义导航栏通栏与浮卡形态', () => {
	// 有原生导航栏（windowTop=44）时不重复叠加 statusBarHeight
	assertEq(
		nl.computeNotifyPlacement({
			position: 'top',
			card: false,
			offset: 0,
			safeAreaInsetTop: true,
			safeAreaInsetBottom: true,
			windowTop: 44,
			windowBottom: 0,
			safeTop: 44,
			safeBottom: 34,
			screenWidth: 375
		}),
		{ anchorOffsetPx: 44, innerSafePadPx: 0 }
	)
	// 自定义导航栏（windowTop=0）通栏模式：安全区放内顶留白
	assertEq(
		nl.computeNotifyPlacement({
			position: 'top',
			card: false,
			offset: 0,
			safeAreaInsetTop: true,
			safeAreaInsetBottom: true,
			windowTop: 0,
			windowBottom: 0,
			safeTop: 44,
			safeBottom: 34,
			screenWidth: 375
		}),
		{ anchorOffsetPx: 0, innerSafePadPx: 44 }
	)
	// 自定义导航栏浮卡模式：安全区 + 10px 放外层 top
	assertEq(
		nl.computeNotifyPlacement({
			position: 'top',
			card: true,
			offset: 8,
			safeAreaInsetTop: true,
			safeAreaInsetBottom: true,
			windowTop: 0,
			windowBottom: 0,
			safeTop: 44,
			safeBottom: 34,
			screenWidth: 375
		}),
		{ anchorOffsetPx: 62, innerSafePadPx: 0 }
	)
	// 底部浮卡自动避让手势条
	assertEq(
		nl.computeNotifyPlacement({
			position: 'bottom',
			card: true,
			offset: 0,
			safeAreaInsetTop: true,
			safeAreaInsetBottom: true,
			windowTop: 0,
			windowBottom: 0,
			safeTop: 44,
			safeBottom: 34,
			screenWidth: 375
		}),
		{ anchorOffsetPx: 44, innerSafePadPx: 0 }
	)
})

await test('命令式 API：四档快捷弹出、关闭回调、自动计时与多页宿主隔离', async () => {
	const hostA = nu.registerNotifyHost()
	let closedCount = 0
	nu.notify.success({ message: '保存成功', duration: 0, onClose: () => { closedCount++ } })
	assertEq(nu.notifyVisible.value, true)
	assertEq(nu.notifyState.value.type, 'success')
	assertEq(nu.notifyState.value.message, '保存成功')
	assertEq(nu.notifyOwnerHostId.value, hostA)

	nu.notify.hide()
	assertEq(nu.notifyVisible.value, false)
	assertEq(closedCount, 1)

	// 定时自动关闭
	nu.notify.warning({ message: '弱网', duration: 60 })
	assertEq(nu.notifyVisible.value, true)
	await new Promise((r) => setTimeout(r, 90))
	assertEq(nu.notifyVisible.value, false)

	// 切换到新页宿主自动清理旧页常驻通知
	nu.notify.danger({ message: '旧页告警', duration: 0 })
	assertEq(nu.notifyVisible.value, true)
	const hostB = nu.registerNotifyHost()
	assertEq(nu.activeNotifyHostId.value, hostB)
	assertEq(nu.notifyVisible.value, false)

	nu.unregisterNotifyHost(hostB)
	nu.unregisterNotifyHost(hostA)
})

console.log(`\n通过 ${passed} 项，失败 ${failed} 项\n`)
if (failed > 0) process.exit(1)
