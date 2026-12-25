#!/usr/bin/env node
/**
 * vp-modal 模态框纯逻辑与命令式管理器回归测试
 *
 *   node tools/verify-modal.mjs
 */

import { createRequire } from 'node:module'
import { mkdtempSync, existsSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-modal] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-modal-test-'))
const cleanupOutDir = () => {
	try { rmSync(outDir, { recursive: true, force: true }) } catch {}
}
process.on('exit', cleanupOutDir)

const outFile = join(outDir, 'modal_bundle.cjs')
esbuild.buildSync({
	stdin: {
		contents: `
			export * as logic from './uni_modules/vapor-ui/components/vp-modal/modal-logic.ts'
			export * as modalMod from './uni_modules/vapor-ui/utils/modal.ts'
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

const { logic, modalMod } = require(outFile)

let passed = 0
let failed = 0
function assert(cond, msg) {
	if (!cond) throw new Error(msg || 'assertion failed')
}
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

function delay(ms) {
	return new Promise((r) => setTimeout(r, ms))
}

console.log('\nvp-modal 回归测试\n')

// ---------- modal-logic.ts ----------
await test('confirmType 与 maxHeight 归一化', () => {
	assertEq(logic.resolveModalConfirmType('danger'), 'danger')
	assertEq(logic.resolveModalConfirmType('warning'), 'warning')
	assertEq(logic.resolveModalConfirmType('success'), 'success')
	assertEq(logic.resolveModalConfirmType('invalid'), 'primary')
	assertEq(logic.resolveModalConfirmType(null), 'primary')

	assertEq(logic.resolveModalMaxHeight(800), 656)
	assertEq(logic.resolveModalMaxHeight(180), 200)
	assertEq(logic.resolveModalMaxHeight(0), 560)
	assertEq(logic.resolveModalMaxHeight(null), 560)
})

await test('normalizeModalOptions：字符串简写、默认值合并与非法字段收敛', () => {
	const strOpts = logic.normalizeModalOptions('确定退出吗？', { showCancel: true })
	assertEq(strOpts.title, '')
	assertEq(strOpts.content, '确定退出吗？')
	assertEq(strOpts.showCancel, true)
	assertEq(strOpts.confirmType, 'primary')
	assertEq(strOpts.zIndex, 9300)
	assertEq(strOpts.beforeClose, null)

	const alertOpts = logic.normalizeModalOptions(
		{ title: '提示', content: '已完成', confirmType: 'weird', cancelText: '', zIndex: NaN },
		{ showCancel: false }
	)
	assertEq(alertOpts.showCancel, false)
	assertEq(alertOpts.confirmType, 'primary')
	assertEq(alertOpts.cancelText, null)
	assertEq(alertOpts.zIndex, 9300)

	const fn = () => true
	const customOpts = logic.normalizeModalOptions({
		title: '删除',
		content: '不可恢复',
		confirmText: '删除',
		confirmType: 'danger',
		maskClosable: true,
		zIndex: 9500,
		beforeClose: fn
	})
	assertEq(customOpts.confirmText, '删除')
	assertEq(customOpts.confirmType, 'danger')
	assertEq(customOpts.maskClosable, true)
	assertEq(customOpts.zIndex, 9500)
	assert(customOpts.beforeClose === fn, 'beforeClose should be preserved')
})

await test('buildModalResult：精确区分 confirm / cancel / mask / close', () => {
	assertEq(logic.buildModalResult('confirm'), { confirm: true, cancel: false, action: 'confirm' })
	assertEq(logic.buildModalResult('cancel'), { confirm: false, cancel: true, action: 'cancel' })
	assertEq(logic.buildModalResult('mask'), { confirm: false, cancel: true, action: 'mask' })
	assertEq(logic.buildModalResult('close'), { confirm: false, cancel: true, action: 'close' })
})

await test('runModalBeforeClose：无钩子与同步放行/阻止/抛错均零延迟且不触发 pending', () => {
	let started = 0
	let ended = 0
	const hooks = { onPendingStart: () => started++, onPendingEnd: () => ended++ }

	const r0 = logic.runModalBeforeClose(null, 'confirm', hooks)
	assertEq(r0, { pending: false, allowed: true })

	const r1 = logic.runModalBeforeClose(() => true, 'confirm', hooks)
	assertEq(r1, { pending: false, allowed: true })

	const r2 = logic.runModalBeforeClose(() => undefined, 'cancel', hooks)
	assertEq(r2, { pending: false, allowed: true })

	const r3 = logic.runModalBeforeClose((action) => action !== 'confirm', 'confirm', hooks)
	assertEq(r3, { pending: false, allowed: false })

	const r4 = logic.runModalBeforeClose(() => { throw new Error('sync boom') }, 'confirm', hooks)
	assertEq(r4, { pending: false, allowed: false })

	assertEq(started, 0)
	assertEq(ended, 0)
})

await test('runModalBeforeClose：异步 resolve(true/undefined/false) 与 reject 均正确维护加载态', async () => {
	let state = 'idle'
	const hooks = {
		onPendingStart: () => { state = 'pending' },
		onPendingEnd: () => { state = 'done' }
	}

	const rTrue = logic.runModalBeforeClose(async () => {
		await delay(20)
		return true
	}, 'confirm', hooks)
	assertEq(rTrue.pending, true)
	assertEq(state, 'pending')
	assertEq(await rTrue.promise, true)
	assertEq(state, 'done')

	state = 'idle'
	const rFalse = logic.runModalBeforeClose(async () => {
		await delay(15)
		return false
	}, 'confirm', hooks)
	assertEq(rFalse.pending, true)
	assertEq(state, 'pending')
	assertEq(await rFalse.promise, false)
	assertEq(state, 'done')

	state = 'idle'
	const rReject = logic.runModalBeforeClose(async () => {
		await delay(15)
		throw new Error('network failed')
	}, 'confirm', hooks)
	assertEq(rReject.pending, true)
	assertEq(await rReject.promise, false)
	assertEq(state, 'done')
})

await test('runModalBeforeClose：过期竞态（isStale）丢弃结果且不触发 onPendingEnd', async () => {
	let stale = false
	let ended = 0
	const r = logic.runModalBeforeClose(async () => {
		await delay(25)
		return true
	}, 'confirm', {
		onPendingEnd: () => ended++,
		isStale: () => stale
	})
	assertEq(r.pending, true)
	stale = true
	assertEq(await r.promise, false)
	assertEq(ended, 0)
})

// ---------- utils/modal.ts ----------
await test('命令式调用：confirm / alert / mask 结算与 sessionId 防串扰', async () => {
	const hostA = modalMod.registerModalHost()
	try {
		const p1 = modalMod.modal.confirm({
			title: '删除',
			content: '确认删除？',
			confirmType: 'danger',
			maskClosable: true
		})
		assertEq(modalMod.modalVisible.value, true)
		assertEq(modalMod.modalOwnerHostId.value, hostA)
		assertEq(modalMod.modalState.value.showCancel, true)
		assertEq(modalMod.modalState.value.confirmType, 'danger')

		const sid1 = modalMod.modalSessionId.value
		// 错误的 sessionId 不应误关闭当前弹窗
		modalMod.settleImperativeModal(sid1 - 1, 'cancel')
		assertEq(modalMod.modalVisible.value, true)

		modalMod.settleImperativeModal(sid1, 'confirm')
		assertEq(await p1, { confirm: true, cancel: false, action: 'confirm' })
		assertEq(modalMod.modalVisible.value, false)

		const p2 = modalMod.modal.alert('操作完成')
		assertEq(modalMod.modalState.value.showCancel, false)
		assertEq(modalMod.modalState.value.content, '操作完成')
		modalMod.settleImperativeModal(modalMod.modalSessionId.value, 'mask')
		assertEq(await p2, { confirm: false, cancel: true, action: 'mask' })
	} finally {
		modalMod.unregisterModalHost(hostA)
	}
})

await test('命令式连续 await 弹窗与并发覆盖抢占', async () => {
	const host = modalMod.registerModalHost()
	try {
		// 1. 连续 await 串联：第一个结算微任务内立刻打开第二个
		let secondSession = 0
		const chainDone = (async () => {
			const r1 = await modalMod.modal.confirm('第一步')
			assertEq(r1.confirm, true)
			const p2 = modalMod.modal.confirm({ title: '第二步', confirmType: 'danger' })
			secondSession = modalMod.modalSessionId.value
			return await p2
		})()

		const firstSession = modalMod.modalSessionId.value
		modalMod.settleImperativeModal(firstSession, 'confirm')
		await delay(10)
		assert(secondSession > firstSession, 'second modal should increment sessionId')
		assertEq(modalMod.modalVisible.value, true)
		assertEq(modalMod.modalState.value.title, '第二步')
		modalMod.settleImperativeModal(secondSession, 'cancel')
		assertEq(await chainDone, { confirm: false, cancel: true, action: 'cancel' })

		// 2. 并发覆盖：未关闭时再次调用，旧 Promise 结算为 close
		const oldP = modalMod.modal.confirm('旧弹窗')
		const newP = modalMod.modal.confirm('新弹窗')
		assertEq(await oldP, { confirm: false, cancel: true, action: 'close' })
		assertEq(modalMod.modalState.value.content, '新弹窗')

		modalMod.modal.close()
		assertEq(await newP, { confirm: false, cancel: true, action: 'close' })
		assertEq(modalMod.modalVisible.value, false)
	} finally {
		modalMod.unregisterModalHost(host)
	}
})

await test('宿主多页隔离、切后台恢复与卸载自动清理', async () => {
	const hostA = modalMod.registerModalHost()
	const p = modalMod.modal.confirm('页 A 确认')
	assertEq(modalMod.modalOwnerHostId.value, hostA)

	// 页 A 切后台/进入页 B：页 A 失活但不销毁弹窗；页 B 激活不会错领页 A 的弹窗
	modalMod.deactivateModalHost(hostA)
	const hostB = modalMod.registerModalHost()
	assertEq(modalMod.activeModalHostId.value, hostB)
	assertEq(modalMod.modalOwnerHostId.value, hostA)
	assertEq(modalMod.modalVisible.value, true)

	// 返回页 A：hostB 卸载，hostA 重新激活，页 A 弹窗完好恢复
	modalMod.unregisterModalHost(hostB)
	modalMod.activateModalHost(hostA)
	assertEq(modalMod.activeModalHostId.value, hostA)
	assertEq(modalMod.modalOwnerHostId.value, hostA)

	// 退出销毁页 A：归属页卸载时自动关闭并结算为 close，不悬空
	modalMod.unregisterModalHost(hostA)
	assertEq(await p, { confirm: false, cancel: true, action: 'close' })
	assertEq(modalMod.modalVisible.value, false)
})

await test('首宿主延迟认领窗口：先调 modal 后挂载 <vp-modal /> 自动接管', async () => {
	const p = modalMod.modal.confirm('初始化校验')
	assertEq(modalMod.modalOwnerHostId.value, 0)
	await delay(30)
	const lateHost = modalMod.registerModalHost()
	try {
		assertEq(modalMod.modalOwnerHostId.value, lateHost)
		assertEq(modalMod.modalVisible.value, true)
		modalMod.settleImperativeModal(modalMod.modalSessionId.value, 'confirm')
		assertEq(await p, { confirm: true, cancel: false, action: 'confirm' })
	} finally {
		modalMod.unregisterModalHost(lateHost)
	}
})

await test('无宿主超时兜底：回退 uni.showModal 及无 uni 环境安全结算', async () => {
	const origWarn = console.warn
	let warnCount = 0
	console.warn = () => { warnCount++ }

	try {
		// 1. 无 uni.showModal 时超时安全结算为 close，避免永久挂起
		const origUni = globalThis.uni
		globalThis.uni = undefined
		const pNoUni = modalMod.modal.confirm('无宿主无 uni')
		const rNoUni = await pNoUni
		assertEq(rNoUni, { confirm: false, cancel: true, action: 'close' })
		assert(warnCount >= 1, 'should warn when no host')

		// 2. 有 uni.showModal 时自动降级并支持 beforeClose
		let captured = null
		globalThis.uni = {
			showModal(opts) {
				captured = opts
				setTimeout(() => opts.success({ confirm: true, cancel: false }), 10)
			}
		}
		let hookAction = ''
		const pFallback = modalMod.modal.confirm({
			title: '降级测试',
			content: '触发原生弹窗',
			beforeClose: async (action) => {
				hookAction = action
				await delay(10)
				return true
			}
		})
		const rFallback = await pFallback
		assert(captured != null && captured.title === '降级测试', 'should call uni.showModal')
		assertEq(hookAction, 'confirm')
		assertEq(rFallback, { confirm: true, cancel: false, action: 'confirm' })

		globalThis.uni = origUni
	} finally {
		console.warn = origWarn
	}
})

console.log(`\n共 ${passed + failed} 项测试：通过 ${passed} 项，失败 ${failed} 项\n`)
if (failed > 0) {
	process.exit(1)
}
