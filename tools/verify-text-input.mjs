#!/usr/bin/env node
/**
 * 文本输入共享内核回归测试（覆盖 vp-input / vp-textarea / vp-search）
 *
 *   node tools/verify-text-input.mjs
 *
 * 覆盖：
 *   - truncateByMaxlength：UTF-16 代理对（emoji）防劈裂、边界 0 / 负数 / 小数
 *   - buildInputBorderStyle：变体分流（none / underline / outlined / filled）
 *   - useTextInput：受控回滚同步、非受控自维护、Web IME 组词防截断与防重复提交、
 *     禁用/只读态复位、onClear、onBlur 联动 vp-form-item 校验、focus/blur 跨端兜底
 *   - vp-input / vp-textarea / vp-search 样式守卫：禁止 box-sizing: border-box
 */

import { createRequire } from 'node:module'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-text-input] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-text-input-test-'))
const cleanupOutDir = () => {
	try { rmSync(outDir, { recursive: true, force: true }) } catch {}
}
process.on('exit', cleanupOutDir)

// 包装真实 Vue 3 响应式 API，仅允许测试注入 mock 的 getCurrentInstance / inject
// 注意：external 保留 docs/node_modules/vue 为外部单例，避免 esbuild 内联导致响应式图分裂
const realVuePath = join(root, 'docs/node_modules/vue')
const vueShimPath = join(outDir, 'vue-shim.cjs')
writeFileSync(
	vueShimPath,
	`
const realVue = require(${JSON.stringify(realVuePath)});
module.exports = {
	...realVue,
	getCurrentInstance() {
		return globalThis.__vpMockInstance !== undefined ? globalThis.__vpMockInstance : null;
	},
	inject(key, fallback) {
		const map = globalThis.__vpMockInject || {};
		return Object.prototype.hasOwnProperty.call(map, key) ? map[key] : fallback;
	}
};
`
)

const outFile = join(outDir, 'text-input.cjs')
esbuild.buildSync({
	entryPoints: [join(root, 'uni_modules/vapor-ui/utils/text-input.ts')],
	bundle: true,
	platform: 'node',
	format: 'cjs',
	target: 'node18',
	alias: { vue: vueShimPath },
	external: [vueShimPath, realVuePath],
	logLevel: 'warning',
	outfile: outFile
})

const mod = require(outFile)
const realVue = require(realVuePath)

let passed = 0
let failed = 0
const failures = []

function assert(cond, msg) {
	if (!cond) throw new Error(msg || 'assertion failed')
}
function assertEq(actual, expected, msg) {
	if (JSON.stringify(actual) !== JSON.stringify(expected)) {
		throw new Error((msg || 'assertEq') + '：期望 ' + JSON.stringify(expected) + '，实际 ' + JSON.stringify(actual))
	}
}
async function test(name, fn) {
	globalThis.__vpMockInstance = null
	globalThis.__vpMockInject = {}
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

console.log('\ntext-input 文本输入内核回归测试（vp-input / vp-textarea / vp-search）\n')

await test('truncateByMaxlength：常规截断、不截断边界与 UTF-16 代理对 emoji 防劈裂', () => {
	assertEq(mod.truncateByMaxlength('abcdef', -1), 'abcdef', '负数不截断')
	assertEq(mod.truncateByMaxlength('abcdef', 0), '', 'max=0 清空')
	assertEq(mod.truncateByMaxlength('abcdef', 3.9), 'abc', '小数向下取整')
	assertEq(mod.truncateByMaxlength('abc', 10), 'abc', '未超长原样返回')
	// 'a😀b' UTF-16 码元序列：['a', 0xD83D, 0xDE00, 'b']，长度 4
	const emojiText = 'a😀b'
	assertEq(emojiText.length, 4)
	assertEq(mod.truncateByMaxlength(emojiText, 2), 'a', '切在高代理位时回退一位，不留孤立代理码元')
	assertEq(mod.truncateByMaxlength(emojiText, 3), 'a😀', '完整保留 emoji')
	assertEq(mod.truncateByMaxlength('😀😀', 1), '', '开头即 emoji 且 max=1 时返回空串而非乱码')
})

await test('buildInputBorderStyle：按 variant 分流边框色并拦截空色与 none 变体', () => {
	assertEq(mod.buildInputBorderStyle('', 'outlined'), {})
	assertEq(mod.buildInputBorderStyle('#2563eb', 'none'), {})
	assertEq(mod.buildInputBorderStyle('#2563eb', 'underline'), { borderBottomColor: '#2563eb' })
	assertEq(mod.buildInputBorderStyle('#2563eb', 'outlined'), { borderColor: '#2563eb' })
	assertEq(mod.buildInputBorderStyle('#2563eb', 'filled'), { borderColor: '#2563eb' })
})

await test('useTextInput 非受控模式：自维护显示值、截断、清空与事件派发', async () => {
	globalThis.__vpMockInstance = { vnode: { props: {} } }
	const model = realVue.ref('')
	const updated = []
	const changed = []
	const inputLogs = []
	let cleared = 0
	const elRef = realVue.ref(null)

	const ti = mod.useTextInput({
		elRef,
		getModelValue: () => model.value,
		getMaxlength: () => 5,
		getDisabled: () => false,
		getReadonly: () => false,
		getFocus: () => false,
		onUpdateModel: (v) => updated.push(v),
		onChangeValue: (v) => changed.push(v),
		onInputEvent: (_e, v) => inputLogs.push(v),
		onClearEvent: () => cleared++
	})

	assertEq(ti.isControlledModel(), false)
	ti.onInput({ detail: { value: 'hello world' } })
	assertEq(ti.displayValue.value, 'hello')
	assertEq(ti.currentText.value, 'hello')
	assertEq(updated, ['hello'])
	assertEq(changed, ['hello'])
	assertEq(inputLogs, ['hello'])

	ti.onClear()
	assertEq(ti.displayValue.value, '')
	assertEq(ti.currentText.value, '')
	assertEq(cleared, 1)
	assertEq(updated[updated.length - 1], '')
})

await test('useTextInput 受控模式：父级拦截不改写 modelValue 时自动回滚 displayValue', async () => {
	globalThis.__vpMockInstance = { vnode: { props: { modelValue: 'init', 'onUpdate:modelValue': () => {} } } }
	const model = realVue.ref('init')
	const updated = []
	const elRef = realVue.ref(null)

	const ti = mod.useTextInput({
		elRef,
		getModelValue: () => model.value,
		getMaxlength: () => 10,
		getDisabled: () => false,
		getReadonly: () => false,
		getFocus: () => false,
		onUpdateModel: (v) => {
			updated.push(v)
			// 刻意只放行数字，拦截字母输入
			if (/^\d+$/.test(v)) model.value = v
		}
	})

	assertEq(ti.isControlledModel(), true)
	ti.onInput({ detail: { value: 'abc' } })
	assertEq(updated, ['abc'])
	assertEq(ti.currentText.value, 'init', '受控模式 currentText 始终跟随 safeValue')
	await realVue.nextTick()
	assertEq(ti.displayValue.value, 'init', '父级未采纳时下一拍回滚 displayValue')

	ti.onInput({ detail: { value: '12345' } })
	await realVue.nextTick()
	assertEq(ti.displayValue.value, '12345')
	assertEq(ti.currentText.value, '12345')
})

await test('useTextInput Web IME 组词流：组词期不截断不提交，上屏后去重同值 input', async () => {
	globalThis.__vpMockInstance = { vnode: { props: {} } }
	const model = realVue.ref('')
	const updated = []
	let composingEvents = 0
	const elRef = realVue.ref(null)

	const ti = mod.useTextInput({
		elRef,
		getModelValue: () => model.value,
		getMaxlength: () => 4,
		getDisabled: () => false,
		getReadonly: () => false,
		getFocus: () => false,
		onUpdateModel: (v) => {
			updated.push(v)
			model.value = v
		},
		onComposingInputEvent: () => composingEvents++
	})

	ti.onCompositionStart()
	// 组词期间拼音长度超过 maxlength=4，不应被截断也不应触发 onUpdateModel
	ti.onInput({ detail: { value: 'nihaoshijie' } })
	assertEq(ti.displayValue.value, 'nihaoshijie')
	assertEq(updated.length, 0)
	assertEq(composingEvents, 1)

	// 组词结束上屏中文，触发一次截断提交
	ti.onCompositionEnd({ target: { value: '你好世界啊' } })
	assertEq(updated, ['你好世界'])
	assertEq(ti.displayValue.value, '你好世界')

	// Chromium 紧随 compositionend 派发同值 input，应被去重跳过不二次提交
	ti.onInput({ detail: { value: '你好世界啊' } })
	assertEq(updated.length, 1, '同值尾随 input 应去重')
	assertEq(composingEvents, 2)
})

await test('useTextInput 禁用/只读拦截、onBlur 表单联动与 focus/blur 跨端兜底', async () => {
	let blurNotified = 0
	globalThis.__vpMockInstance = { vnode: { props: {} } }
	globalThis.__vpMockInject = {
		vaporFormItem: {
			onFieldBlur() { blurNotified++ }
		}
	}
	const disabled = realVue.ref(false)
	const model = realVue.ref('abc')
	let elFocusCalls = 0
	let elBlurCalls = 0
	const elRef = realVue.ref({
		focus() { elFocusCalls++ },
		blur() { elBlurCalls++ }
	})
	const updated = []

	const ti = mod.useTextInput({
		elRef,
		getModelValue: () => model.value,
		getMaxlength: () => -1,
		getDisabled: () => disabled.value,
		getReadonly: () => false,
		getFocus: () => false,
		onUpdateModel: (v) => updated.push(v)
	})

	ti.focus()
	assertEq(elFocusCalls, 1)
	assertEq(ti.innerFocus.value, true)

	// 重复 focus 时先置 false 再 nextTick 置 true，触发小程序/鸿蒙属性跳变
	ti.focus()
	assertEq(ti.innerFocus.value, false)
	await realVue.nextTick()
	assertEq(ti.innerFocus.value, true)

	ti.onBlur({})
	assertEq(ti.innerFocus.value, false)
	assertEq(blurNotified, 1, '失焦应自动通知 vp-form-item 触发 blur 校验')

	ti.blur()
	assertEq(elBlurCalls, 1)

	// 切为禁用态后，输入 / 清空 / focus 均被拦截
	disabled.value = true
	await realVue.nextTick()
	ti.onInput({ detail: { value: 'xyz' } })
	ti.onClear()
	ti.focus()
	assertEq(updated.length, 0)
	assertEq(ti.innerFocus.value, false)
})

await test('CSS 守卫：vp-input / vp-textarea / vp-search 均未对输入框设置 box-sizing: border-box', () => {
	const files = [
		'uni_modules/vapor-ui/components/vp-input/index.scss',
		'uni_modules/vapor-ui/components/vp-textarea/index.scss',
		'uni_modules/vapor-ui/components/vp-search/index.scss'
	]
	for (const rel of files) {
		const raw = readFileSync(join(root, rel), 'utf8')
		const stripped = raw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')
		assert(!/box-sizing\s*:\s*border-box/i.test(stripped), rel + ' 禁止对输入框使用 box-sizing: border-box')
	}
})

cleanupOutDir()

console.log('\n' + passed + ' / ' + (passed + failed) + ' passed\n')
if (failed > 0) {
	console.error('❌ verify-text-input 失败：')
	for (const f of failures) console.error('  - ' + f.name + ': ' + f.message)
	process.exit(1)
}
