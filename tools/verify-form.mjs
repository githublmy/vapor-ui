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
	assert(!form.isEmptyFormValue({}), 'empty object without type=object is not empty')
	assert(!form.isEmptyFormValue(0), '0 must not be empty')
	assert(!form.isEmptyFormValue(false), 'false must not be empty')
	assert(!form.isEmptyFormValue('ok'))
	assert(!form.isEmptyFormValue([1]))
})

await test('规则触发时机筛选（change / blur / submit / 数组 / force）与参数归一化', () => {
	const rules = [
		{ required: true, message: '请输入手机号' },
		{ pattern: /^1\d{10}$/, trigger: 'blur', message: '格式不正确' },
		{ min: 11, trigger: ['change', 'blur'], message: '至少 11 位' },
		{ max: 11, trigger: 'submit', message: '最多 11 位' }
	]
	assertEq(form.formRulesForTrigger(rules, 'change', 'change').length, 2, 'change 应命中默认 change 与 trigger 含 change 的规则')
	assertEq(form.formRulesForTrigger(rules, 'blur', 'change').length, 2, 'blur 应命中 trigger 为 blur 或含 blur 的规则')
	assertEq(form.formRulesForTrigger(rules, 'submit', 'change').length, 4, 'submit 应命中全部规则')
	assertEq(form.formRulesForTrigger(rules, 'blur', 'change', true).length, 4, 'force=true 应返回全部规则')
	assertEq(form.formRulesForTrigger([{ required: true }], 'change', ['change', 'blur']).length, 1)
	assertEq(form.formRulesForTrigger([{ required: true }], 'blur', ['change', 'blur']).length, 1)

	assertDeepEq(form.normalizeFormTriggers('change'), ['change'])
	assertDeepEq(form.normalizeFormTriggers(['change', 'blur', 'change']), ['change', 'blur'])
	assertDeepEq(form.normalizeFormTriggers('bind', ['submit']), ['submit'], '已移除的 bind 应回退默认值')
	assertDeepEq(form.normalizeFormTriggers([], ['submit']), ['submit'], '空数组应回退默认值')

	assertDeepEq(form.normalizeFormErrorTypes('toast'), ['toast'])
	assertDeepEq(form.normalizeFormErrorTypes(['message', 'toast']), ['message', 'toast'])
	assertDeepEq(form.normalizeFormErrorTypes(['message', 'none', 'toast']), ['none'], '包含 none 时应关闭全部提示')
	assertDeepEq(form.normalizeFormErrorTypes([]), ['message'], '空数组应回退 message')
	assertDeepEq(form.normalizeFormErrorTypes(['invalid']), ['message'], '全非法值应回退 message')
})

await test('async-validator 核心：whitespace / transform / message 函数 / 组合精准文案 / 空 message 防护', async () => {
	// whitespace 拦截纯空格字符串，放行空字符串（由 required 管）和有效字符
	let issue = await form.validateFormRules('   ', [{ whitespace: true }], 'submit', {}, '姓名', 'name')
	assert(issue != null && issue.field === 'name' && issue.fieldValue === '   ' && issue.message === '姓名不能为空格')
	assertEq(await form.validateFormRules('', [{ whitespace: true }], 'submit', {}, '姓名', 'name'), null)
	assertEq(await form.validateFormRules(' 张三 ', [{ whitespace: true }], 'submit', {}, '姓名', 'name'), null)

	// transform 仅作用于校验，不改动原值
	issue = await form.validateFormRules('  ab  ', [{ transform: (v) => String(v).trim(), min: 3 }], 'submit', {}, '昵称', 'nick')
	assert(issue != null && issue.message === '昵称长度不能少于 3')
	assertEq(await form.validateFormRules('  abc  ', [{ transform: (v) => String(v).trim(), min: 3 }], 'submit', {}, '昵称', 'nick'), null)

	// message 支持函数写法与 {label}/{min}/{max}/{len} 占位符
	issue = await form.validateFormRules('ab', [{ len: 6, message: (label) => `${label}必须为 {len} 位` }], 'submit', {}, '验证码', 'code')
	assert(issue != null && issue.message === '验证码必须为 6 位')

	// 单条规则含多个约束且未写 message：按实际失败项输出默认文案
	issue = await form.validateFormRules('bad-email', [{ required: true, type: 'email' }], 'submit', {}, '邮箱', 'email')
	assert(issue != null && issue.message === '邮箱格式不正确', '非空邮箱格式错误不应误报必填')

	issue = await form.validateFormRules(150, [{ type: 'integer', min: 1, max: 120 }], 'submit', {}, '年龄', 'age')
	assert(issue != null && issue.message === '年龄必须介于 1 和 120 之间', '整数超界不应误报格式错误')

	issue = await form.validateFormRules('123', [{ min: 2, pattern: /^[a-z]+$/ }], 'submit', {}, '代号', 'code')
	assert(issue != null && issue.message === '代号格式不匹配')

	// 已移除的旧 DB Schema 字段（format / errorMessage / minLength / minimum / range / arrayType）不再生效
	assertEq(await form.validateFormRules('bad-email', [{ format: 'email' }], 'submit', {}, '邮箱', 'email'), null)
	assertEq(await form.validateFormRules('a', [{ minLength: 3 }], 'submit', {}, '昵称', 'nick'), null)
	assertEq(await form.validateFormRules(1, [{ minimum: 10 }], 'submit', {}, '数量', 'count'), null)
	assertEq(await form.validateFormRules('C', [{ range: ['A', 'B'] }], 'submit', {}, '等级', 'level'), null)
	assertEq(await form.validateFormRules([123], [{ arrayType: 'string' }], 'submit', {}, '标签', 'tags'), null)
	issue = await form.validateFormRules('', [{ required: true, errorMessage: '旧文案' }], 'submit', {}, '姓名', 'name')
	assert(issue != null && issue.message === '姓名必填')

	// message 为空串时必须回退默认文案，不得绕过校验
	issue = await form.validateFormRules('', [{ required: true, message: '' }], 'submit', {}, '姓名', 'name')
	assert(issue != null && issue.message === '姓名必填')
})

await test('async-validator type 集合：hex / regexp / method / enum / url-web / idcard / file', async () => {
	assertEq(await form.validateFormRules('#1a2b3c', [{ type: 'hex' }], 'submit', {}, '颜色', 'color'), null)
	assertEq(await form.validateFormRules('#fff', [{ type: 'hex' }], 'submit', {}, '颜色', 'color'), null)
	assert((await form.validateFormRules('#gggggg', [{ type: 'hex' }], 'submit', {}, '颜色', 'color')) != null)

	assertEq(await form.validateFormRules(/^\d+$/, [{ type: 'regexp' }], 'submit', {}, '正则', 're'), null)
	assertEq(await form.validateFormRules('^\\d+$', [{ type: 'regexp' }], 'submit', {}, '正则', 're'), null)
	assert((await form.validateFormRules('[unclosed', [{ type: 'regexp' }], 'submit', {}, '正则', 're')) != null)

	assertEq(await form.validateFormRules(() => {}, [{ type: 'method' }], 'submit', {}, '回调', 'fn'), null)
	assert((await form.validateFormRules('not-fn', [{ type: 'method' }], 'submit', {}, '回调', 'fn')) != null)

	assertEq(await form.validateFormRules('A', [{ type: 'enum', enum: ['A', 'B'] }], 'submit', {}, '等级', 'level'), null)
	assert((await form.validateFormRules('C', [{ type: 'enum', enum: ['A', 'B'] }], 'submit', {}, '等级', 'level')) != null)

	// url-web 必须符合完整 URL 格式，拒绝裸前缀
	assert((await form.validateFormRules('http://', [{ type: 'url-web' }], 'submit', {}, '网址', 'url')) != null)
	assertEq(await form.validateFormRules('https://example.com/a', [{ type: 'url-web' }], 'submit', {}, '网址', 'url'), null)

	// idcard：合法号码（含 X/x 校验位）通过；非法日期与错误校验位拒绝
	assertEq(await form.validateFormRules('11010519491231002X', [{ type: 'idcard' }], 'submit', {}, '身份证', 'idcard'), null)
	assertEq(await form.validateFormRules('11010519491231002x', [{ type: 'idcard' }], 'submit', {}, '身份证', 'idcard'), null)
	assert((await form.validateFormRules('110101202602311234', [{ type: 'idcard' }], 'submit', {}, '身份证', 'idcard')) != null)
	assert((await form.validateFormRules('110105194912310021', [{ type: 'idcard' }], 'submit', {}, '身份证', 'idcard')) != null)

	// file 类型
	assertEq(await form.validateFormRules({ url: 'https://cdn.example.com/a.png' }, [{ type: 'file' }], 'submit', {}, '附件', 'file'), null)
	assert((await form.validateFormRules({ name: 'a.png' }, [{ type: 'file' }], 'submit', {}, '附件', 'file')) != null)
})

await test('async-validator 范围与嵌套：min / max / len / enum / defaultField / fields', async () => {
	// 数值语义（显式 type='number' 或值为 number）
	let issue = await form.validateFormRules('5', [{ type: 'number', min: 10, max: 20 }], 'submit', {}, '数量', 'count')
	assert(issue != null && issue.message === '数量必须介于 10 和 20 之间')
	assertEq(await form.validateFormRules('15', [{ type: 'number', min: 10, max: 20 }], 'submit', {}, '数量', 'count'), null)

	issue = await form.validateFormRules(50, [{ min: 60 }], 'submit', {}, '分数', 'score')
	assert(issue != null && issue.message === '分数不能小于 60')
	issue = await form.validateFormRules(18, [{ type: 'integer', len: 20 }], 'submit', {}, '年龄', 'age')
	assert(issue != null && issue.message === '年龄必须等于 20')
	assertEq(await form.validateFormRules(20, [{ type: 'integer', len: 20 }], 'submit', {}, '年龄', 'age'), null)

	// 字符串 / 数组长度语义
	issue = await form.validateFormRules('ab', [{ min: 3, max: 6 }], 'submit', {}, '昵称', 'nick')
	assert(issue != null && issue.message === '昵称长度必须在 3 到 6 之间')
	assertEq(await form.validateFormRules('abcd', [{ min: 3, max: 6 }], 'submit', {}, '昵称', 'nick'), null)

	issue = await form.validateFormRules('12345', [{ len: 6 }], 'submit', {}, '验证码', 'code')
	assert(issue != null && issue.message === '验证码长度必须为 6')
	assertEq(await form.validateFormRules('123456', [{ len: 6 }], 'submit', {}, '验证码', 'code'), null)

	issue = await form.validateFormRules(['a'], [{ type: 'array', min: 2 }], 'submit', {}, '爱好', 'hobbies')
	assert(issue != null && issue.message === '爱好长度不能少于 2')

	// defaultField：校验数组元素与对象值
	issue = await form.validateFormRules(['a', 123], [{ type: 'array', defaultField: { type: 'string' }, message: '标签须为字符串' }], 'submit', {}, '标签', 'tags')
	assert(issue != null && issue.message === '标签须为字符串')
	assertEq(await form.validateFormRules(['a', 'b'], [{ type: 'array', defaultField: { type: 'string' } }], 'submit', {}, '标签', 'tags'), null)

	// fields：嵌套对象字段规则
	issue = await form.validateFormRules(
		{ city: '', zip: '100000' },
		[{
			type: 'object',
			fields: {
				city: [{ required: true, message: '城市必填' }],
				zip: [{ len: 6, message: '邮编为 6 位' }]
			}
		}],
		'submit',
		{},
		'地址',
		'address'
	)
	assert(issue != null && issue.message === '城市必填')
	assertEq(
		await form.validateFormRules(
			{ city: '上海', zip: '200000' },
			[{
				type: 'object',
				fields: {
					city: [{ required: true, message: '城市必填' }],
					zip: [{ len: 6, message: '邮编为 6 位' }]
				}
			}],
			'submit',
			{},
			'地址',
			'address'
		),
		null
	)
})

await test('normalizeFormRules：数组与单条规则归一化', async () => {
	assertEq(form.normalizeFormRules([{ required: true }, { type: 'email' }]).length, 2)
	assertEq(form.normalizeFormRules({ required: true, message: '必填' }).length, 1)
	assertEq(form.normalizeFormRules(null).length, 0)

	const issue = await form.validateFormRules('', { required: true, message: '单条规则生效' }, 'submit', {}, '姓名', 'name')
	assert(issue != null && issue.message === '单条规则生效')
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

await test('自定义校验 validator / asyncValidator：同步返回、Promise、3 参 callback 与第 4 参 source', async () => {
	// 同步返回 boolean + 第 4 参 source 跨字段校验
	let issue = await form.validateFormRules(
		'123',
		[{ validator: (_rule, v, _cb, source) => v === source.pwd, message: '两次密码不一致' }],
		'submit',
		{ pwd: '456', confirm: '123' },
		'确认密码',
		'confirm'
	)
	assert(issue != null && issue.message === '两次密码不一致')

	// 同步抛异常
	issue = await form.validateFormRules(
		'x',
		[{ validator: () => { throw new Error('校验异常') } }],
		'submit',
		{},
		'字段',
		'f'
	)
	assert(issue != null && issue.message === '校验异常')

	// asyncValidator 返回 Promise（支持 resolve 字符串或 reject Error）
	issue = await form.validateFormRules(
		'admin',
		[{ asyncValidator: async (_rule, v) => (v === 'admin' ? '用户名已占用' : true) }],
		'submit',
		{},
		'用户名',
		'username'
	)
	assert(issue != null && issue.message === '用户名已占用')

	// 3 参异步 callback（含 Error 与成功空回调）
	issue = await form.validateFormRules(
		'bad',
		[{
			validator: (_rule, v, cb) => {
				setTimeout(() => cb(new Error('远程拒绝:' + v)), 10)
			}
		}],
		'submit',
		{},
		'编码',
		'code'
	)
	assert(issue != null && issue.message === '远程拒绝:bad')

	issue = await form.validateFormRules(
		'ok',
		[{
			asyncValidator: (_rule, _v, cb) => {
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
