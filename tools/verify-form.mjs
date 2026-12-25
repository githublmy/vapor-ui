#!/usr/bin/env node
/**
 * vp-form 表单路径解析与规则校验引擎回归测试
 *
 *   node tools/verify-form.mjs
 *
 * 覆盖：uni_modules/vapor-ui/utils/form.ts 的嵌套路径读写删、原型污染防御、
 * 深拷贝与值判等、规则触发时机筛选及全部内置/自定义校验规则。
 */

import { createRequire } from 'node:module'
import { mkdtempSync, existsSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-form] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-form-test-'))
const cleanupOutDir = () => {
	try {
		rmSync(outDir, { recursive: true, force: true })
	} catch {}
}
process.on('exit', cleanupOutDir)

const outFile = join(outDir, 'form_bundle.cjs')
esbuild.buildSync({
	entryPoints: [join(root, 'uni_modules/vapor-ui/utils/form.ts')],
	bundle: true,
	platform: 'node',
	format: 'cjs',
	target: 'node18',
	nodePaths: [join(root, 'docs/node_modules')],
	logLevel: 'warning',
	outfile: outFile
})

const form = require(outFile)

let passed = 0
let failed = 0

function assert(cond, msg) {
	if (!cond) throw new Error(msg || 'assertion failed')
}
function assertEq(actual, expected, msg) {
	if (actual !== expected) {
		throw new Error(`${msg || 'mismatch'}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`)
	}
}
function assertDeepEq(actual, expected, msg) {
	const a = JSON.stringify(actual)
	const b = JSON.stringify(expected)
	if (a !== b) {
		throw new Error(`${msg || 'deep mismatch'}: expected ${b}, got ${a}`)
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

console.log('\nvp-form 表单校验引擎回归测试\n')

await test('嵌套路径归一化、读写、删除与数组尾部空洞修剪', () => {
	assertDeepEq(form.normalizeFormPath('user.addresses[0].city'), ['user', 'addresses', 0, 'city'])
	assertEq(form.formPathKey(['user', 'addresses', 0, 'city']), 'user.addresses.0.city')

	const model = {}
	form.setFormPath(model, 'user.addresses[0].city', 'Shanghai')
	form.setFormPath(model, 'user.tags[0]', 'a')
	form.setFormPath(model, 'user.tags[1]', 'b')
	assertEq(form.getFormPath(model, 'user.addresses[0].city'), 'Shanghai')
	assertEq(form.getFormPath(model, ['user', 'tags', 1]), 'b')

	// 删除尾部元素应缩短数组避免产生空洞
	form.deleteFormPath(model, 'user.tags[1]')
	assertEq(model.user.tags.length, 1)
	assertEq(model.user.tags[0], 'a')

	// 删除嵌套字段
	form.deleteFormPath(model, 'user.addresses[0].city')
	assertEq(form.getFormPath(model, 'user.addresses[0].city'), undefined)
})

await test('危险路径键（__proto__ / constructor / prototype）拦截与原型污染防护', () => {
	assert(form.isUnsafeFormKey('__proto__'))
	assert(form.isUnsafeFormKey('constructor'))
	assert(form.isUnsafeFormKey('prototype'))
	assert(!form.isUnsafeFormKey('username'))

	const model = { user: {} }
	form.setFormPath(model, '__proto__.polluted', 'yes')
	form.setFormPath(model, 'user.constructor.prototype.polluted', 'yes')
	assertEq(({}).polluted, undefined)
	assertEq(form.getFormPath(model, '__proto__.toString'), undefined)
})

await test('深拷贝与跨类型值判等（Date / RegExp / 数组 / 对象）', () => {
	const d1 = new Date('2026-06-01T00:00:00Z')
	const d2 = new Date('2026-06-01T00:00:00Z')
	const r1 = /abc/gi
	const r2 = /abc/gi
	const src = { name: 'vapor', date: d1, reg: r1, nested: [{ x: 1 }] }
	const cloned = form.cloneFormModel(src)
	assert(form.isFormRuleValueEqual(src, cloned), 'cloned model should equal source')
	assert(form.isFormRuleValueEqual(d1, d2))
	assert(form.isFormRuleValueEqual(r1, r2))
	assert(!form.isFormRuleValueEqual(/abc/i, /abc/g))
	assert(form.isSameFormValue(1, 1))
	assert(!form.isSameFormValue(1, '1'))
	cloned.nested[0].x = 2
	assertEq(src.nested[0].x, 1, 'mutating clone must not affect source')
})

await test('isEmptyFormValue：正确区分 0 / false 与空值及 object 空对象', () => {
	assert(form.isEmptyFormValue(null))
	assert(form.isEmptyFormValue(undefined))
	assert(form.isEmptyFormValue(''))
	assert(form.isEmptyFormValue([]))
	assert(form.isEmptyFormValue({}, 'object'))
	assert(!form.isEmptyFormValue({ a: 1 }, 'object'))
	assert(!form.isEmptyFormValue({}), 'empty object without format=object is not empty')
	assert(!form.isEmptyFormValue(0), '0 must not be empty')
	assert(!form.isEmptyFormValue(false), 'false must not be empty')
	assert(!form.isEmptyFormValue('ok'))
	assert(!form.isEmptyFormValue([1]))
})

await test('规则触发时机筛选（bind / blur / submit）', () => {
	const group = {
		label: '手机号',
		rules: [
			{ required: true },
			{ pattern: '^1\\d{10}$', trigger: 'blur' },
			{ minLength: 11, validateTrigger: 'submit' }
		]
	}
	assertEq(form.formRulesForTrigger(group, 'bind', 'bind').length, 1)
	assertEq(form.formRulesForTrigger(group, 'blur', 'bind').length, 1)
	assertEq(form.formRulesForTrigger(group, 'submit', 'bind').length, 3)
})

await test('内置校验规则：required / format / arrayType / range / 数值边界 / 长度', async () => {
	let issue = await form.validateFormRules('', [{ required: true }], 'submit', {}, '姓名', 'name')
	assert(issue != null && issue.errorMessage === '姓名必填')

	// 非必填且空值跳过 format 校验
	issue = await form.validateFormRules('', [{ format: 'email' }], 'submit', {}, '邮箱', 'email')
	assertEq(issue, null)

	issue = await form.validateFormRules('bad-email', [{ format: 'email' }], 'submit', {}, '邮箱', 'email')
	assert(issue != null)
	issue = await form.validateFormRules('dev@vapor.ui', [{ format: 'email' }], 'submit', {}, '邮箱', 'email')
	assertEq(issue, null)

	issue = await form.validateFormRules(['a', 123], [{ arrayType: 'string' }], 'submit', {}, '标签', 'tags')
	assert(issue != null)
	issue = await form.validateFormRules(['a', 'b'], [{ arrayType: 'string' }], 'submit', {}, '标签', 'tags')
	assertEq(issue, null)

	issue = await form.validateFormRules('C', [{ range: ['A', 'B'] }], 'submit', {}, '等级', 'level')
	assert(issue != null)
	issue = await form.validateFormRules('A', [{ range: ['A', 'B'] }], 'submit', {}, '等级', 'level')
	assertEq(issue, null)

	issue = await form.validateFormRules(10, [{ minimum: 10, exclusiveMinimum: true }], 'submit', {}, '数量', 'count')
	assert(issue != null)
	issue = await form.validateFormRules(11, [{ minimum: 10, exclusiveMinimum: true }], 'submit', {}, '数量', 'count')
	assertEq(issue, null)

	issue = await form.validateFormRules('ab', [{ minLength: 3, maxLength: 6 }], 'submit', {}, '昵称', 'nick')
	assert(issue != null)
	issue = await form.validateFormRules('abcd', [{ minLength: 3, maxLength: 6 }], 'submit', {}, '昵称', 'nick')
	assertEq(issue, null)
})

await test('pattern 正则校验：带 /g 标志反复校验不因 lastIndex 震荡', async () => {
	const globalReg = /^[a-z]+$/g
	for (let i = 0; i < 5; i++) {
		const issue = await form.validateFormRules('vapor', [{ pattern: globalReg }], 'submit', {}, '编码', 'code')
		assertEq(issue, null, `iteration ${i} should pass without lastIndex oscillation`)
	}
	const bad = await form.validateFormRules('123', [{ pattern: globalReg }], 'submit', {}, '编码', 'code')
	assert(bad != null)
})

await test('自定义校验：validateExpression、Promise 与 4 参异步 callback', async () => {
	// validateExpression 返回 false 与抛异常
	let issue = await form.validateFormRules(
		'123',
		[{ validateExpression: (v, data) => v === data.pwd, errorMessage: '两次密码不一致' }],
		'submit',
		{ pwd: '456', confirm: '123' },
		'确认密码',
		'confirm'
	)
	assert(issue != null && issue.errorMessage === '两次密码不一致')

	issue = await form.validateFormRules(
		'x',
		[{ validateExpression: () => { throw new Error('表达式异常') } }],
		'submit',
		{},
		'字段',
		'f'
	)
	assert(issue != null && issue.errorMessage === '表达式异常')

	// Promise 返回字符串错误与 true 通过
	issue = await form.validateFormRules(
		'admin',
		[{ validateFunction: async (_rule, v) => (v === 'admin' ? '用户名已占用' : true) }],
		'submit',
		{},
		'用户名',
		'username'
	)
	assert(issue != null && issue.errorMessage === '用户名已占用')

	// 4 参异步 callback（含 Error 与成功空回调）
	issue = await form.validateFormRules(
		'bad',
		[{
			validateFunction: (_rule, v, _data, cb) => {
				setTimeout(() => cb(new Error('远程拒绝:' + v)), 10)
			}
		}],
		'submit',
		{},
		'编码',
		'code'
	)
	assert(issue != null && issue.errorMessage === '远程拒绝:bad')

	issue = await form.validateFormRules(
		'ok',
		[{
			validateFunction: (_rule, _v, _data, cb) => {
				setTimeout(() => cb(), 10)
			}
		}],
		'submit',
		{},
		'编码',
		'code'
	)
	assertEq(issue, null)
})

console.log(`\n${passed} / ${passed + failed} passed\n`)
if (failed > 0) {
	process.exit(1)
}
