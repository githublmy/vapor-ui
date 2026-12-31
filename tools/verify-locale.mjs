#!/usr/bin/env node
/**
 * 国际化模块回归测试
 *
 *   node tools/verify-locale.mjs
 *
 * 覆盖：locale/core.ts、locale/lang/zh-Hans.ts、locale/lang/en.ts，
 *       以及 form.ts / request/utils.ts / datetime-logic.ts 的多语言联动。
 */

import { createRequire } from 'node:module'
import { mkdtempSync, existsSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-locale] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-locale-test-'))
const cleanupOutDir = () => {
	try {
		rmSync(outDir, { recursive: true, force: true })
	} catch {}
}
process.on('exit', cleanupOutDir)

// 将被测模块统一打入一个 bundle，确保共享同一份 locale/core 单例
const entryCode = `
export * as localeIndex from './uni_modules/vapor-ui/locale/index.ts'
export * as localeCore from './uni_modules/vapor-ui/locale/core.ts'
export * as localeSystem from './uni_modules/vapor-ui/locale/system.ts'
export { zhHans } from './uni_modules/vapor-ui/locale/lang/zh-Hans.ts'
export { en } from './uni_modules/vapor-ui/locale/lang/en.ts'
export * as formMod from './uni_modules/vapor-ui/utils/form.ts'
export * as reqUtils from './uni_modules/vapor-ui/utils/request/utils.ts'
export * as dtLogic from './uni_modules/vapor-ui/components/vp-datetime-picker/datetime-logic.ts'
export { computed } from 'vue'
`
const outFile = join(outDir, 'locale_bundle.cjs')
esbuild.buildSync({
	stdin: {
		contents: entryCode,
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

const { localeIndex, localeCore, localeSystem, zhHans, en, formMod, reqUtils, dtLogic, computed } = require(outFile)

let passed = 0
let failed = 0
const failures = []

function assert(cond, msg) {
	if (!cond) throw new Error(msg || 'assertion failed')
}
function assertEq(actual, expected, msg) {
	if (actual !== expected) {
		throw new Error(`${msg || 'mismatch'}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`)
	}
}
async function test(name, fn) {
	try {
		localeCore.resetLocale()
		await fn()
		console.log(`  ✓ ${name}`)
		passed++
	} catch (e) {
		console.error(`  ✗ ${name}: ${e && e.message ? e.message : e}`)
		failures.push({ name, error: e })
		failed++
	}
}

function collectLeafKeys(obj, prefix = '') {
	const result = []
	for (const key of Object.keys(obj)) {
		const path = prefix ? `${prefix}.${key}` : key
		const val = obj[key]
		if (val != null && typeof val === 'object' && !Array.isArray(val)) {
			result.push(...collectLeafKeys(val, path))
		} else {
			result.push(path)
		}
	}
	return result.sort()
}

console.log('\n国际化模块回归测试\n')

await test('语言包键对齐：zh-Hans 与 en 叶子键 100% 一致', () => {
	const zhKeys = collectLeafKeys(zhHans)
	const enKeys = collectLeafKeys(en)
	assertEq(zhKeys.length, enKeys.length, 'key count mismatch')
	for (let i = 0; i < zhKeys.length; i++) {
		assertEq(zhKeys[i], enKeys[i], `key mismatch at ${i}`)
		assert(typeof localeCore.t(zhKeys[i]) === 'string', `zh value missing for ${zhKeys[i]}`)
	}
})

await test('默认简体中文开箱即用与 BCP 47 归一化', () => {
	assertEq(localeCore.getLocale(), 'zh-Hans')
	assertEq(localeCore.t('modal.confirm'), '确定')
	assertEq(localeCore.t('upload.uploading', { progress: 65 }), '上传中 65%')
	assertEq(localeCore.t('input.clear'), '清除输入')
	assertEq(localeCore.t('input.showPassword'), '显示密码')
	assertEq(localeCore.t('input.hidePassword'), '隐藏密码')
	assertEq(localeCore.t('numberBox.decrease'), '减少')
	assertEq(localeCore.t('numberBox.increase'), '增加')
	assertEq(localeCore.t('noticeBar.close'), '关闭通告')
	assertEq(localeCore.t('tag.close'), '关闭标签')
	assertEq(localeCore.t('calendar.rangeStart'), '开始')
	assertEq(localeCore.t('calendar.rangeEnd'), '结束')
	assertEq(localeCore.t('popup.close'), '关闭弹窗')
	assertEq(localeCore.t('search.clear'), '清除搜索')
	assertEq(localeCore.t('upload.deleteFile'), '删除文件')
	assertEq(localeCore.t('backTop.ariaLabel'), '回到顶部')
	assertEq(localeCore.t('swiper.empty'), '暂无轮播内容')
	assertEq(localeCore.t('imagePreview.close'), '关闭预览')

	assertEq(localeCore.normalizeLocale('zh-CN'), 'zh-Hans')
	assertEq(localeCore.normalizeLocale('zh_CN'), 'zh-Hans')
	assertEq(localeCore.normalizeLocale('zh-Hans-SG'), 'zh-Hans')
	assertEq(localeCore.normalizeLocale('zh-TW'), 'zh-Hant')
	assertEq(localeCore.normalizeLocale('zh_HK'), 'zh-Hant')
	assertEq(localeCore.normalizeLocale('en-US'), 'en')
	assertEq(localeCore.normalizeLocale('en_GB'), 'en')
	assertEq(localeCore.normalizeLocale('ja_jp'), 'ja-JP')
	assertEq(localeCore.normalizeLocale(''), 'zh-Hans')
})

await test('setLocale / addLocale 切换、局部覆写与不污染原始语言包', () => {
	localeCore.setLocale('en-US', en)
	assertEq(localeCore.getLocale(), 'en')
	assertEq(localeCore.t('modal.confirm'), 'Confirm')
	assertEq(localeCore.t('upload.uploading', { progress: 42 }), 'Uploading 42%')

	// 局部覆写不影响同分组其他词条，也不污染导出的 en 常量
	localeCore.addLocale('en', { modal: { confirm: 'OK' } })
	assertEq(localeCore.t('modal.confirm'), 'OK')
	assertEq(localeCore.t('modal.cancel'), 'Cancel')
	assertEq(en.modal.confirm, 'Confirm')

	// 切回中文别名 zh-CN 能准确命中 zh-Hans
	localeCore.setLocale('zh-CN')
	assertEq(localeCore.getLocale(), 'zh-Hans')
	assertEq(localeCore.t('modal.confirm'), '确定')
})

await test('回退链与未知 key 兜底及原型污染防护', () => {
	localeCore.setLocale('ja', { modal: { confirm: '確認' } })
	assertEq(localeCore.t('modal.confirm'), '確認')
	// 未翻译的词条自动回退到 fallbackLocale (zh-Hans)
	assertEq(localeCore.t('modal.cancel'), '取消')
	// 不存在的路径返回原 key
	assertEq(localeCore.t('nonexistent.key'), 'nonexistent.key')
	// 禁止访问原型链键
	assertEq(localeCore.t('__proto__.toString'), '__proto__.toString')
	assertEq(localeCore.t('constructor.name'), 'constructor.name')
	// addLocale 过滤 __proto__ / constructor / prototype
	const malicious = JSON.parse('{"__proto__":{"polluted":"yes"},"modal":{"confirm":"Safe"}}')
	localeCore.addLocale('ja', malicious)
	assertEq(({}).polluted, undefined)
	assertEq(localeCore.t('modal.confirm'), 'Safe')
})

await test('subscribeLocale 订阅与退订机制', () => {
	const events = []
	const unsub = localeCore.subscribeLocale((lang) => events.push(lang))
	localeCore.setLocale('en', en)
	localeCore.addLocale('en', { modal: { confirm: 'Yes' } })
	unsub()
	localeCore.setLocale('zh-Hans')
	assertEq(events.length, 2)
	assertEq(events[0], 'en')
	assertEq(events[1], 'en')
})

await test('useLocale Vue 3 响应式联动（语言切换与局部词条热覆写）', () => {
	const { locale, t } = localeIndex.useLocale()
	const confirmLabel = computed(() => t('modal.confirm'))
	const uploadLabel = computed(() => t('upload.uploading', { progress: 80 }))

	assertEq(locale.value, 'zh-Hans')
	assertEq(confirmLabel.value, '确定')
	assertEq(uploadLabel.value, '上传中 80%')

	localeIndex.setLocale('en', en)
	assertEq(locale.value, 'en')
	assertEq(confirmLabel.value, 'Confirm')
	assertEq(uploadLabel.value, 'Uploading 80%')

	// 同一语言内热覆写单个词条，computed 同样自动刷新
	localeIndex.addLocale('en', { modal: { confirm: 'Done' } })
	assertEq(confirmLabel.value, 'Done')
})

await test('form.ts 校验兜底文案随语言包切换（含无 label 与有 label）', async () => {
	// 中文无 label 保持向后兼容
	let err = await formMod.validateFormRules('', [{ required: true }], 'submit', { a: '' }, '', 'a')
	assert(err != null, 'zh required should fail')
	assertEq(err.message, '必填')

	err = await formMod.validateFormRules(2, [{ type: 'number', min: 5, max: 10 }], 'submit', { age: 2 }, '年龄', 'age')
	assert(err != null, 'zh range should fail')
	assertEq(err.message, '年龄必须介于 5 和 10 之间')

	// 切换英文
	localeCore.setLocale('en', en)
	err = await formMod.validateFormRules('', [{ required: true }], 'submit', { a: '' }, '', 'a')
	assert(err != null, 'en empty label required should fail')
	assertEq(err.message, 'This field is required')

	err = await formMod.validateFormRules('', [{ required: true }], 'submit', { email: '' }, 'Email', 'email')
	assert(err != null, 'en labeled required should fail')
	assertEq(err.message, 'Email is required')

	err = await formMod.validateFormRules(2, [{ type: 'number', min: 5, max: 10 }], 'submit', { age: 2 }, 'Age', 'age')
	assert(err != null, 'en between should fail')
	assertEq(err.message, 'Age must be between 5 and 10')

	err = await formMod.validateFormRules('a', [{ min: 3 }], 'submit', { name: 'a' }, 'Username', 'name')
	assert(err != null, 'en min length should fail')
	assertEq(err.message, 'Username length cannot be less than 3')
})

await test('request/utils.ts 网络错误码文案随语言包切换', () => {
	assertEq(reqUtils.getRequestErrorText('5'), '请求超时')
	assertEq(reqUtils.getRequestErrorText('600003'), '网络中断')
	assertEq(reqUtils.getRequestErrorText('999999'), '')

	localeCore.setLocale('en', en)
	assertEq(reqUtils.getRequestErrorText('5'), 'Request timeout')
	assertEq(reqUtils.getRequestErrorText('600003'), 'Network connection interrupted')
	assertEq(reqUtils.getRequestErrorText('999999'), '')
})

await test('datetime-logic.ts 默认列标签随语言包切换', () => {
	assertEq(dtLogic.defaultDatetimeFormatter('year', 2026), '2026年')
	assertEq(dtLogic.defaultDatetimeFormatter('month', 5), '05月')
	assertEq(dtLogic.defaultDatetimeFormatter('day', 8), '08日')
	assertEq(dtLogic.defaultDatetimeFormatter('hour', 9), '09时')
	assertEq(dtLogic.defaultDatetimeFormatter('minute', 3), '03分')

	localeCore.setLocale('en', en)
	assertEq(dtLogic.defaultDatetimeFormatter('year', 2026), '2026')
	assertEq(dtLogic.defaultDatetimeFormatter('month', 5), '05')
	assertEq(dtLogic.defaultDatetimeFormatter('day', 8), '08')
	assertEq(dtLogic.defaultDatetimeFormatter('hour', 9), '09')
	assertEq(dtLogic.defaultDatetimeFormatter('minute', 3), '03')
})

await test('getSystemLocale 跨端读取（Web/MP getLocale 与 App getAppBaseInfo / getDeviceInfo）', () => {
	const prevUni = globalThis.uni
	try {
		// 1. Web / MP：优先 uni.getLocale()
		globalThis.uni = {
			getLocale: () => 'en-US',
			getAppBaseInfo: () => ({ appLanguage: 'zh-CN' }),
			getDeviceInfo: () => ({ osLanguage: 'ja-JP' })
		}
		assertEq(localeSystem.getSystemLocale(), 'en')

		// 2. App 端（无 uni.getLocale）：走 getAppBaseInfo().appLanguage
		globalThis.uni = {
			getAppBaseInfo: () => ({ appLanguage: 'zh_TW' }),
			getDeviceInfo: () => ({ osLanguage: 'en-GB' })
		}
		assertEq(localeSystem.getSystemLocale(), 'zh-Hant')

		// 3. App 端 appLanguage 为空时回退 getDeviceInfo().osLanguage
		globalThis.uni = {
			getAppBaseInfo: () => ({ appLanguage: '', hostLanguage: '' }),
			getDeviceInfo: () => ({ osLanguage: 'en_GB' })
		}
		assertEq(localeSystem.getSystemLocale(), 'en')

		// 4. 全部不可用时回退 fallbackLocale
		globalThis.uni = {}
		assertEq(localeSystem.getSystemLocale(), 'zh-Hans')
	} finally {
		globalThis.uni = prevUni
	}
})

await test('followSystemLocale 按需跟随、未注册语种静默回退与动态监听停止', () => {
	const prevUni = globalThis.uni
	const localeListeners = []
	let currentSys = 'en-US'
	let warnCount = 0
	const origWarn = console.warn
	console.warn = () => { warnCount++ }

	try {
		globalThis.uni = {
			getLocale: () => currentSys,
			onLocaleChange: (cb) => { localeListeners.push(cb) }
		}

		// 系统为英文且已注册 en → 自动切换英文
		const stop = localeSystem.followSystemLocale({ en })
		assertEq(localeCore.getLocale(), 'en')
		assertEq(localeCore.t('modal.confirm'), 'Confirm')
		assertEq(localeListeners.length, 1)

		// 运行时系统语言切到法语（未注册）→ 静默回退 zh-Hans，不产生 warn
		localeListeners[0]({ locale: 'fr-FR' })
		assertEq(localeCore.getLocale(), 'zh-Hans')
		assertEq(localeCore.t('modal.confirm'), '确定')
		assertEq(warnCount, 0)

		// 再切回英文
		localeListeners[0]({ locale: 'en-GB' })
		assertEq(localeCore.getLocale(), 'en')

		// 停止监听后不再响应系统语言变更
		stop()
		localeListeners[0]({ locale: 'zh-CN' })
		assertEq(localeCore.getLocale(), 'en')

		// 手动 syncSystemLocale（适配 App 端 onShow）
		currentSys = 'zh-CN'
		localeSystem.syncSystemLocale()
		assertEq(localeCore.getLocale(), 'zh-Hans')
	} finally {
		console.warn = origWarn
		globalThis.uni = prevUni
	}
})

await test('惰性初始化边界：resetLocale 后先读取 hasLocale / 先 addLocale / 先 setLocale 再绑定响应式', () => {
	// 1. resetLocale 后首次直接 hasLocale 应命中默认简体中文
	assertEq(localeCore.hasLocale('zh-Hans'), true)
	assertEq(localeCore.hasLocale('zh-CN'), true)

	// 2. resetLocale 后直接 addLocale 局部覆写，未覆写词条保持内置默认中文
	localeCore.resetLocale()
	localeCore.addLocale('zh-Hans', { modal: { confirm: '好的' } })
	assertEq(localeCore.t('modal.confirm'), '好的')
	assertEq(localeCore.t('modal.cancel'), '取消')

	// 3. 在绑定响应式计算属性前先切英文，绑定后既能读到英文也能响应后续回切中文
	localeCore.resetLocale()
	localeCore.setLocale('en', en)
	const { locale, t } = localeIndex.useLocale()
	const reactiveLabel = computed(() => t('modal.confirm'))
	assertEq(locale.value, 'en')
	assertEq(reactiveLabel.value, 'Confirm')

	localeCore.setLocale('zh-Hans')
	assertEq(locale.value, 'zh-Hans')
	assertEq(reactiveLabel.value, '确定')
})

console.log(`\n${passed} / ${passed + failed} passed\n`)
if (failed > 0) {
	process.exit(1)
}
