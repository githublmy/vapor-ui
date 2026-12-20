#!/usr/bin/env node
/**
 * 表单选择类组件的组通信机制回归测试
 *
 *   node tools/verify-form-group.mjs
 *
 * 做法：借 docs/node_modules 里的 esbuild 把 utils/form-field.ts 打成 CJS，
 * 再在 Node 里注入假的 provide / inject 跑断言。不需要装 typescript，也不依赖 HBuilderX。
 *
 * 覆盖：登记 / 注销 / 改写登记项、值判等（类型 + 值）、相邻分段判断、
 * 登记数量变化回调的退订。
 */

import { createRequire } from 'node:module'
import { mkdtempSync, existsSync, rmSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')
const sourceEntry = join(root, 'uni_modules/vapor-ui/utils/form-field.ts')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-form-group] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)

const outDir = mkdtempSync(join(tmpdir(), 'vapor-form-group-test-'))
const cleanupOutDir = () => {
	try {
		rmSync(outDir, { recursive: true, force: true })
	} catch {}
}
process.on('exit', cleanupOutDir)
const outFile = join(outDir, 'form-field.cjs')

/**
 * 把源码里的 provide 调用改写成普通函数调用
 *
 * provide 是 Vue 的编译期宏，esbuild 不认得：源码里 `provide(key, context)`
 * 会被解析成逗号表达式 `provi, de(key, context)`，运行时直接报 provi is not defined。
 * esbuild 的 define 只能替换标识符引用、插件又不能用在同步 API 上，
 * 因此这里先把源码抄一份、把调用点替换掉，再打包那份副本。
 */
const patchedSource = join(outDir, 'form-field.patched.ts')
const patchedText = readFileSync(sourceEntry, 'utf8').replace(/\bprovide\s*\(/g, '__vpProvide(')
writeFileSync(patchedSource, patchedText, 'utf8')

esbuild.buildSync({
	entryPoints: [patchedSource],
	bundle: true,
	platform: 'node',
	format: 'cjs',
	target: 'node18',
	logLevel: 'warning',
	outfile: outFile
})

const mod = require(outFile)

// ============ 假的 Vue provide / inject ============

let providedContext = null

// 源码里的 provide 调用已被改写成 __vpProvide，运行前挂到 globalThis
globalThis.__vpProvide = function(key, context) {
	if (key === 'vaporRadioGroup' || key === 'vaporCheckboxGroup') {
		providedContext = context
	}
}

// ============ 断言 ============

let passed = 0
let failed = 0
const failures = []

function assert(value, message) {
	if (!value) throw new Error(message)
}

function assertEq(actual, expected, message) {
	if (actual !== expected) {
		throw new Error(message + '：期望 ' + JSON.stringify(expected) + '，实际 ' + JSON.stringify(actual))
	}
}

async function test(name, fn) {
	try {
		await fn()
		passed++
		console.log('  ✓ ' + name)
	} catch (error) {
		failed++
		failures.push(name + ' -> ' + error.message)
		console.log('  ✗ ' + name)
		console.log('      ' + error.message)
	}
}

// ============ 工具 ============

/** 建一个组上下文：selected 为已选值（数组或单值） */
function makeGroup(options) {
	providedContext = null
	const state = {
		selected: options.selected !== undefined ? options.selected : [],
		disabled: options.disabled === true,
		groupType: options.groupType !== undefined ? options.groupType : '',
		direction: options.direction !== undefined ? options.direction : 'column',
		placement: options.placement !== undefined ? options.placement : '',
		themeColor: options.themeColor !== undefined ? options.themeColor : ''
	}
	const result = mod.useFormGroup(
		options.key || 'vaporRadioGroup',
		() => state.selected,
		options.onToggle || (() => {}),
		() => state.disabled,
		() => state.groupType,
		() => state.direction,
		options.placement !== undefined ? () => state.placement : undefined,
		options.themeColor !== undefined ? () => state.themeColor : undefined
	)
	return { context: result.context, orderedValues: result.orderedValues, state }
}

// ============ 用例 ============

console.log('\n表单组通信机制回归测试\n')

await test('登记：按模板书写顺序返回序号', () => {
	const g = makeGroup({})
	assertEq(g.context.track('a'), 0, '第一项序号')
	assertEq(g.context.track('b'), 1, '第二项序号')
	assertEq(g.context.track('c'), 2, '第三项序号')
	assertEq(g.orderedValues().join(','), 'a,b,c', '登记顺序')
})

await test('登记：重复登记同一值不新增条目，只更新 type', () => {
	const g = makeGroup({})
	g.context.track('a', 'default')
	g.context.track('b', 'button')
	const index = g.context.track('a', 'button')
	assertEq(index, 0, '重复登记应返回原位置')
	assertEq(g.orderedValues().length, 2, '条目数不应增加')
})

await test('注销：移除条目并保持其余顺序', () => {
	const g = makeGroup({})
	g.context.track('a')
	g.context.track('b')
	g.context.track('c')
	g.context.untrack('b')
	assertEq(g.orderedValues().join(','), 'a,c', '注销后顺序')
	assertEq(g.orderedValues().length, 2, '条目数')
})

await test('注销：注销未登记的值不产生影响', () => {
	const g = makeGroup({})
	g.context.track('a')
	g.context.untrack('zzz')
	assertEq(g.orderedValues().join(','), 'a', '顺序不应变化')
})

await test('retrack：改写值后保留原登记位置', () => {
	const g = makeGroup({})
	g.context.track('a')
	g.context.track('b')
	g.context.track('c')
	// 中间项改值，不能挪到末尾
	g.context.retrack('b2', 'b', '')
	assertEq(g.orderedValues().join(','), 'a,b2,c', '改写后应保留原位置')
})

await test('retrack：改写值后旧值不再被登记命中', () => {
	const g = makeGroup({ selected: ['a', 'b'] })
	g.context.track('a')
	g.context.track('b')
	g.context.retrack('b2', 'b', '')
	// hasValue 查的是组的绑定值（selected），与登记表无关；
	// 登记表里的旧值必须消失，否则相邻分段判断会一直按旧值找邻居。
	assert(g.orderedValues().indexOf('b') === -1, '登记表不应再有旧值')
	assert(g.orderedValues().indexOf('b2') != -1, '登记表应有新值')
})

await test('retrack：改写值后旧值可被正确注销（不泄漏登记项）', () => {
	const g = makeGroup({})
	g.context.track('a')
	g.context.track('b')
	g.context.retrack('b2', 'b', '')
	// 单项卸载时按当前值注销
	g.context.untrack('b2')
	assertEq(g.orderedValues().join(','), 'a', '旧登记项应已被覆盖，注销后只剩 a')
})

await test('retrack：同时更新显式 type', () => {
	const g = makeGroup({ groupType: 'button' })
	g.context.track('a', '')
	g.context.track('b', '')
	// a 显式改成 default（圆环）后，它自己不再是按钮分段，
	// 但 b 仍然是分段（b 前面紧邻的 a 不是分段，所以 b 是自己那一段的首段）
	g.context.retrack('a', 'a', 'default')
	assert(g.context.hasSegmentBefore('b') === false, 'b 前面紧邻的是圆环 a，不是分段')
	assert(g.context.hasSegmentAfter('a') === true, 'a 后面紧邻的 b 仍是分段')
	// a 改回按钮形态后，又与 b 连成一段
	g.context.retrack('a', 'a', 'button')
	assert(g.context.hasSegmentBefore('b') === true, 'a 改回按钮后，b 前面又是分段')
})

await test('retrack：旧值不在登记表时退化成新增', () => {
	const g = makeGroup({})
	g.context.retrack('x', 'not-exist', '')
	assertEq(g.orderedValues().join(','), 'x', '应新增登记项')
})

await test('retrack：新值已被其它项占用时不产生重复登记', () => {
	const g = makeGroup({})
	g.context.track('a')
	g.context.track('b')
	// a 改成 b（与另一项重复）
	g.context.retrack('b', 'a', '')
	assertEq(g.orderedValues().length, 2, '条目数不应增加')
})

await test('相邻分段：按钮项之间互相判定为分段', () => {
	const g = makeGroup({ groupType: 'button' })
	g.context.track('a')
	g.context.track('b')
	g.context.track('c')
	assert(g.context.hasSegmentAfter('a') === true, 'a 后面是分段')
	assert(g.context.hasSegmentBefore('b') === true, 'b 前面是分段')
	assert(g.context.hasSegmentBefore('a') === false, 'a 是首段')
	assert(g.context.hasSegmentAfter('c') === false, 'c 是末段')
})

await test('相邻分段：圆环项把两侧按钮隔断成独立首末段', () => {
	const g = makeGroup({ groupType: 'button' })
	g.context.track('a', '')            // 跟随组 -> 按钮
	g.context.track('b', 'default')     // 显式圆环
	g.context.track('c', '')            // 跟随组 -> 按钮
	// b 是圆环，把 a 和 c 隔成两段：两侧按钮不再互为相邻分段
	assert(g.context.hasSegmentAfter('a') === false, 'a 后面紧邻的是圆环 b')
	assert(g.context.hasSegmentBefore('c') === false, 'c 前面紧邻的是圆环 b')
	// 但同时，a 前面是 b（圆环），c 后面没有项
	assert(g.context.hasSegmentBefore('a') === false, 'a 前面没有项，是首段')
	assert(g.context.hasSegmentAfter('c') === false, 'c 后面没有项，是末段')
})

await test('相邻分段：未登记的值一律判定为非分段', () => {
	const g = makeGroup({ groupType: 'button' })
	assert(g.context.hasSegmentBefore('nope') === false, '未登记值')
	assert(g.context.hasSegmentAfter('nope') === false, '未登记值')
})

await test('值判等：类型不同视为不同项', () => {
	assert(mod.isSameFieldValue(1, '1') === false, 'number vs string')
	assert(mod.isSameFieldValue(true, 1) === false, 'boolean vs number')
	assert(mod.isSameFieldValue(1, 1) === true, 'number vs number')
	assert(mod.isSameFieldValue('a', 'a') === true, 'string vs string')
	assert(mod.isSameFieldValue(false, false) === true, 'boolean vs boolean')
})

await test('hasFieldValue：按原始类型比对，不做字符串化', () => {
	assert(mod.hasFieldValue([1, '2'], 1) === true, 'number 命中')
	assert(mod.hasFieldValue([1, '2'], '1') === false, 'string 不应命中 number')
	assert(mod.hasFieldValue('a', 'a') === true, '单值命中')
	assert(mod.hasFieldValue(null, 'a') === false, 'null 安全')
})

await test('登记数量变化：回调被触发', () => {
	const g = makeGroup({})
	let count = 0
	g.context.onCountChanged(() => { count++ })
	g.context.track('a')
	assertEq(count, 1, '登记后应触发')
	g.context.untrack('a')
	assertEq(count, 2, '注销后应触发')
	g.context.retrack('b', 'b', '')
	assertEq(count, 3, '改写后应触发')
})

await test('登记数量变化：退订后不再触发', () => {
	const g = makeGroup({})
	let count = 0
	const off = g.context.onCountChanged(() => { count++ })
	g.context.track('a')
	const afterTrack = count
	off()
	off() // 退订必须幂等
	g.context.track('b')
	assertEq(count, afterTrack, '退订后不应再触发')
	assertEq(g.orderedValues().length, 2, '退订不应影响登记')
})

await test('组级能力：disabled / groupType / direction / placement / themeColor 透传', () => {
	const g = makeGroup({ disabled: true, groupType: 'button', direction: 'row', placement: 'right', themeColor: '#d81b60' })
	assert(g.context.disabled() === true, 'disabled')
	assert(g.context.groupType() === 'button', 'groupType')
	assert(g.context.direction() === 'row', 'direction')
	assert(g.context.placement() === 'right', 'placement')
	assert(g.context.themeColor() === '#d81b60', 'themeColor')
})

await test('组级能力：未传 placement / themeColor 时默认空串', () => {
	const g = makeGroup({})
	assertEq(g.context.placement(), '', '未传 placement 应回落为空串')
	assertEq(g.context.themeColor(), '', '未传 themeColor 应回落为空串')
})

await test('相邻分段：check 与 check-only 形态不按按钮分段处理', () => {
	for (const groupType of ['check', 'check-only']) {
		const g = makeGroup({ groupType })
		g.context.track('a')
		g.context.track('b')
		assert(g.context.hasSegmentAfter('a') === false, groupType + ' 项后方不是按钮分段')
		assert(g.context.hasSegmentBefore('b') === false, groupType + ' 项前方不是按钮分段')
	}
})

await test('组级能力：checkbox-group 通道透传 placement / groupType / themeColor', () => {
	const g = makeGroup({
		key: 'vaporCheckboxGroup',
		selected: ['a'],
		groupType: 'check-only',
		placement: 'right',
		themeColor: '#19be6b'
	})
	assert(g.context.hasValue('a') === true, 'checkbox-group 选中判断')
	assertEq(g.context.groupType(), 'check-only', 'checkbox-group groupType')
	assertEq(g.context.placement(), 'right', 'checkbox-group placement')
	assertEq(g.context.themeColor(), '#19be6b', 'checkbox-group themeColor')
})

await test('toggle：回调收到被点击的值', () => {
	let toggled = null
	const g = makeGroup({ onToggle: (v) => { toggled = v } })
	g.context.toggle('x')
	assertEq(toggled, 'x', 'toggle 值')
})

// ============ 结果 ============

console.log('\n' + passed + ' / ' + (passed + failed) + ' passed\n')

cleanupOutDir()

if (failed > 0) {
	console.log('失败用例：')
	for (const f of failures) console.log('  - ' + f)
	process.exit(1)
}
