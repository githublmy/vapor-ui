#!/usr/bin/env node
/**
 * vp-toast 轻提示纯逻辑与命令式状态机回归测试
 *
 *   node tools/verify-toast.mjs
 */

import { createRequire } from 'node:module'
import { mkdtempSync, existsSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-toast] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-toast-test-'))
process.on('exit', () => {
	try { rmSync(outDir, { recursive: true, force: true }) } catch {}
})

const outFile = join(outDir, 'toast_bundle.cjs')
esbuild.buildSync({
	stdin: {
		contents: `
			export * as tl from './uni_modules/vapor-ui/components/vp-toast/toast-logic.ts'
			export * as tu from './uni_modules/vapor-ui/utils/toast.ts'
			export * as loc from './uni_modules/vapor-ui/locale/index.ts'
			export { en } from './uni_modules/vapor-ui/locale/lang/en.ts'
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

const { tl, tu, loc, en } = require(outFile)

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

console.log('\nvp-toast 回归测试\n')

await test('参数规范化：类型、位置、loadingType、默认时长与尺寸', () => {
	assertEq(tl.resolveToastType('loading'), 'loading')
	assertEq(tl.resolveToastType('unknown'), 'none')
	assertEq(tl.resolveToastPosition('top'), 'top')
	assertEq(tl.resolveToastPosition('left'), 'center')
	assertEq(tl.resolveToastLoadingType('dots'), 'dots')
	assertEq(tl.resolveToastLoadingType('other'), 'circular')

	// 时长：普通默认 1500，loading 默认 0（常驻）
	assertEq(tl.resolveToastDuration('none'), 1500)
	assertEq(tl.resolveToastDuration('success', 0), 0)
	assertEq(tl.resolveToastDuration('success', -100), 0)
	assertEq(tl.resolveToastDuration('success', NaN), 1500)
	assertEq(tl.resolveToastDuration('loading'), 0)
	assertEq(tl.resolveToastDuration('loading', NaN), 0)
	assertEq(tl.resolveToastDuration('loading', 2500), 2500)

	// 尺寸：普通默认 16，loading 默认 28
	assertEq(tl.resolveToastIconSize('none'), 16)
	assertEq(tl.resolveToastIconSize('loading'), 28)
	assertEq(tl.resolveToastIconSize('loading', 36), 36)
	assertEq(tl.resolveToastIconSize('loading', '48rpx'), '48rpx')
	assertEq(tl.resolveToastIconSize('loading', 0), 28)
})

await test('normalizeToastOptions：空消息规则与 overlay 自动启用 forbidClick', () => {
	// 普通类型空消息忽略
	assertEq(tl.normalizeToastOptions(''), null)
	assertEq(tl.normalizeToastOptions({ message: '', type: 'success' }), null)
	assertEq(tl.normalizeToastOptions(null), null)

	// loading 允许空消息（纯指示器正方形卡片），忽略 icon
	const loadingOnly = tl.normalizeToastOptions({ type: 'loading', icon: 'heart' })
	assert(loadingOnly !== null)
	assertEq(loadingOnly.message, '')
	assertEq(loadingOnly.duration, 0)
	assertEq(loadingOnly.icon, '')
	assertEq(loadingOnly.iconSize, 28)
	assertEq(loadingOnly.forbidClick, false)
	assertEq(loadingOnly.overlay, false)

	// overlay: true 自动启用 forbidClick: true
	const withOverlay = tl.normalizeToastOptions({ message: '支付中', type: 'loading', overlay: true })
	assertEq(withOverlay.overlay, true)
	assertEq(withOverlay.forbidClick, true)

	// forbidClick: true 不强制开启 overlay
	const onlyForbid = tl.normalizeToastOptions({ message: '提交中', type: 'info', forbidClick: true })
	assertEq(onlyForbid.forbidClick, true)
	assertEq(onlyForbid.overlay, false)
})

await test('加载指示器内联样式生成（circular 与 dots）', () => {
	assertEq(tl.buildToastSpinnerStyle(28), 'width:28px;height:28px;border-radius:14px;border-width:3px;')
	assertEq(tl.buildToastSpinnerStyle(18), 'width:18px;height:18px;border-radius:9px;border-width:2px;')
	assertEq(tl.buildToastSpinnerStyle('40rpx'), 'width:40rpx;height:40rpx;border-radius:9999px;')

	assertEq(tl.buildToastDotStyle(28), 'width:8px;height:8px;border-radius:4px;')
	assertEq(tl.buildToastDotStyle(16), 'width:5px;height:5px;border-radius:3px;')
	assertEq(tl.buildToastDotStyle('50rpx'), 'width:15rpx;height:15rpx;border-radius:9999px;')
})

await test('toast.loading 快捷调用：无参国际化、纯图标、动态进度更新与覆盖收尾', async () => {
	const hostA = tu.registerToastHost()

	// 1. 无参自动读取当前语言包 common.loading
	loc.resetLocale()
	tu.toast.loading()
	assertEq(tu.toastVisible.value, true)
	assertEq(tu.toastType.value, 'loading')
	assertEq(tu.toastMessage.value, '加载中...')
	assertEq(tu.toastForbidClick.value, false)
	assertEq(tu.toastOverlay.value, false)

	// 切换英文语言包后无参调用
	loc.setLocale('en', en)
	tu.toast.loading()
	assertEq(tu.toastMessage.value, 'Loading...')
	loc.resetLocale()

	// 2. 传空字符串显示纯指示器卡片
	tu.toast.loading('')
	assertEq(tu.toastVisible.value, true)
	assertEq(tu.toastType.value, 'loading')
	assertEq(tu.toastMessage.value, '')

	// 3. 字符串 + extra 附加选项（防穿透 + dots）
	tu.toast.loading('上传中 30%...', { forbidClick: true, loadingType: 'dots' })
	assertEq(tu.toastMessage.value, '上传中 30%...')
	assertEq(tu.toastLoadingType.value, 'dots')
	assertEq(tu.toastForbidClick.value, true)
	assertEq(tu.toastOverlay.value, false)

	// 4. 覆盖切换为普通 success（支持第二参数传配置对象或位置字符串）：自动复位 forbidClick / overlay
	tu.toast.success('上传成功', { duration: 60 })
	assertEq(tu.toastType.value, 'success')
	assertEq(tu.toastForbidClick.value, false)
	assertEq(tu.toastOverlay.value, false)

	// 旧兼容签名：第二参数传 position 字符串
	tu.toast.warning('库存不足', 'top')
	assertEq(tu.toastType.value, 'warning')
	assertEq(tu.toastPosition.value, 'top')

	tu.resetToastImmediate()
	tu.deactivateToastHost(hostA)
})

await test('淡出中断重开、自动计时收尾与多页宿主隔离清理', async () => {
	const hostA = tu.registerToastHost()

	// 开启带 overlay 的常驻 loading，调用 hide 进入淡出期后立刻重开应取消旧 leaveTimer
	tu.toast.loading({ message: '处理中...', overlay: true })
	assertEq(tu.toastVisible.value, true)
	assertEq(tu.toastOverlay.value, true)
	assertEq(tu.toastForbidClick.value, true)

	tu.toast.hide()
	assertEq(tu.toastLeaving.value, true)
	assertEq(tu.toastVisible.value, true)

	// 在 150ms 淡出完成前立刻发起新 loading，应中断淡出并保持可见
	tu.toast.loading({ message: '重试中...', forbidClick: true })
	assertEq(tu.toastLeaving.value, false)
	assertEq(tu.toastOverlay.value, false)
	assertEq(tu.toastForbidClick.value, true)

	await new Promise((r) => setTimeout(r, 180))
	assertEq(tu.toastVisible.value, true, '旧 leaveTimer 不应误关重开后的提示')

	// 定时 loading 到期自动淡出并清理 forbidClick / overlay
	tu.toast.loading({ message: '短加载', overlay: true, duration: 50 })
	await new Promise((r) => setTimeout(r, 240))
	assertEq(tu.toastVisible.value, false)
	assertEq(tu.toastForbidClick.value, false)
	assertEq(tu.toastOverlay.value, false)

	// 多页宿主隔离：切到 hostB 自动清掉 hostA 的常驻防穿透 loading
	tu.toast.loading({ message: '页面 A 阻塞加载', overlay: true })
	assertEq(tu.toastVisible.value, true)
	const hostB = tu.registerToastHost()
	assertEq(tu.activeToastHostId.value, hostB)
	assertEq(tu.toastVisible.value, false)
	assertEq(tu.toastForbidClick.value, false)
	assertEq(tu.toastOverlay.value, false)

	tu.deactivateToastHost(hostB)
	tu.deactivateToastHost(hostA)
})

console.log(`\n通过 ${passed} 项，失败 ${failed} 项\n`)
if (failed > 0) process.exit(1)
