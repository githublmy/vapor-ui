#!/usr/bin/env node
/**
 * 通用工具模块回归测试
 *
 *   node tools/verify-utils.mjs
 *
 * 覆盖：utils/style.ts、utils/layout.ts、utils/date.ts、utils/function.ts、
 *       utils/id.ts、utils/persist.ts、utils/form.ts。
 */

import { createRequire } from 'node:module'
import { mkdtempSync, existsSync, rmSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')
const rollupEntry = join(root, 'docs/node_modules/rollup/dist/rollup.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-utils] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const rollupLib = existsSync(rollupEntry) ? require(rollupEntry) : null
const outDir = mkdtempSync(join(tmpdir(), 'vapor-utils-test-'))
const cleanupOutDir = () => {
	try {
		rmSync(outDir, { recursive: true, force: true })
	} catch {}
}
process.on('exit', cleanupOutDir)

function loadModule(relPath) {
	const name = relPath.replace(/[^a-zA-Z0-9]+/g, '_') + '.cjs'
	const outFile = join(outDir, name)
	esbuild.buildSync({
		entryPoints: [join(root, relPath)],
		bundle: true,
		platform: 'node',
		format: 'cjs',
		target: 'node18',
		logLevel: 'warning',
		outfile: outFile
	})
	return require(outFile)
}

// 假 uni storage，供 persist.ts 使用
const memStorage = new Map()
globalThis.uni = {
	getStorageSync(key) {
		return memStorage.has(key) ? memStorage.get(key) : ''
	},
	setStorageSync(key, val) {
		memStorage.set(key, val)
	},
	removeStorageSync(key) {
		memStorage.delete(key)
	}
}

const styleMod = loadModule('uni_modules/vapor-ui/utils/style.ts')
const layoutMod = loadModule('uni_modules/vapor-ui/utils/layout.ts')
const dateMod = loadModule('uni_modules/vapor-ui/utils/date.ts')
const fnMod = loadModule('uni_modules/vapor-ui/utils/function.ts')
const idMod = loadModule('uni_modules/vapor-ui/utils/id.ts')
const persistMod = loadModule('uni_modules/vapor-ui/utils/persist.ts')
const formMod = loadModule('uni_modules/vapor-ui/utils/form.ts')
const uploadMod = loadModule('uni_modules/vapor-ui/utils/upload.ts')

let passed = 0
let failed = 0
const failures = []

function assert(cond, msg) {
	if (!cond) throw new Error(msg || 'assertion failed')
}
function assertEq(actual, expected, msg) {
	if (actual !== expected) {
		throw new Error((msg || 'assertEq') + '：期望 ' + JSON.stringify(expected) + '，实际 ' + JSON.stringify(actual))
	}
}
async function test(name, fn) {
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

console.log('\n通用工具模块回归测试\n')

// ---------- style.ts ----------
await test('style.joinClasses：忽略非字符串、空串与多空白', () => {
	assertEq(styleMod.joinClasses(['a', '', '  b  '], 'c  d'), 'a b c d')
	assertEq(styleMod.joinClasses(['a', null, undefined, 123, true], '  '), 'a')
})

await test('style.normalizeSize：严格校验带单位正值并拦截非法注入', () => {
	assertEq(styleMod.normalizeSize(16), '16px')
	assertEq(styleMod.normalizeSize('24'), '24px')
	assertEq(styleMod.normalizeSize('32rpx'), '32rpx')
	assertEq(styleMod.normalizeSize('50%'), '50%')
	assertEq(styleMod.normalizeSize('var(--w, 20px)'), 'var(--w, 20px)')
	assertEq(styleMod.normalizeSize('env(safe-area-inset-bottom)'), 'env(safe-area-inset-bottom)')
	assertEq(styleMod.normalizeSize(0), '')
	assertEq(styleMod.normalizeSize(-10), '')
	assertEq(styleMod.normalizeSize('-10px'), '')
	assertEq(styleMod.normalizeSize('0px'), '')
	assertEq(styleMod.normalizeSize('10px; color:red'), '')
	assertEq(styleMod.normalizeSize('abc'), '')
})

// ---------- layout.ts ----------
await test('layout.toGridCount：null/undefined/混合串安全收敛', () => {
	assertEq(layoutMod.toGridCount(6), 6)
	assertEq(layoutMod.toGridCount('4'), 4)
	assertEq(layoutMod.toGridCount(15), 12)
	assertEq(layoutMod.toGridCount(-3), 0)
	assertEq(layoutMod.toGridCount(null), 0)
	assertEq(layoutMod.toGridCount(undefined), 0)
	assertEq(layoutMod.toGridCount('6px'), 0, '混合串 6px 不应被误解析为 6 栏')
	assertEq(layoutMod.toGridCount(''), 0)
})

await test('layout.halfSize：支持 .5 / +16 并拦截 0 与负数', () => {
	assertEq(layoutMod.halfSize(16), '8px')
	assertEq(layoutMod.halfSize('+16px'), '8px')
	assertEq(layoutMod.halfSize('.5rem'), '0.25rem')
	assertEq(layoutMod.halfSize('24rpx'), '12rpx')
	assertEq(layoutMod.halfSize(0), '0px')
	assertEq(layoutMod.halfSize('-12px'), '0px')
	assertEq(layoutMod.halfSize('0px'), '0px')
})

// ---------- date.ts ----------
await test('date.createDate：格式化、转义、月末收敛与正负秒级时间戳', () => {
	const d = dateMod.createDate('2026-01-31 08:05:09')
	assert(d.isValid(), '应为合法日期')
	assertEq(d.format('YYYY-MM-DD [at] HH:mm:ss'), '2026-01-31 at 08:05:09')
	assertEq(d.add(1, 'month').format('YYYY-MM-DD'), '2026-02-28')
	assertEq(dateMod.createDate('2026-02-30').isValid(), false)
	// 秒级时间戳正负对称（绝对值 < 1e10）
	const negSec = dateMod.createDate(-86400)
	assert(negSec.isValid(), '负秒级时间戳应合法')
	assertEq(negSec.valueOf(), -86400 * 1000)
})

// ---------- function.ts ----------
await test('function.debounce / throttle：基础防抖节流与 cancel/flush/pending', async () => {
	let calls = 0
	let lastArg = ''
	const d = fnMod.debounce((v) => {
		calls++
		lastArg = v
	}, 20)
	d('a')
	d('b')
	assertEq(d.pending(), true)
	d.flush()
	assertEq(calls, 1)
	assertEq(lastArg, 'b')
	assertEq(d.pending(), false)

	let tCalls = 0
	const t = fnMod.throttle(() => { tCalls++ }, 30)
	t()
	t()
	assertEq(tCalls, 1)
	t.cancel()
	assertEq(t.pending(), false)
})

// ---------- id.ts ----------
await test('id.createId：前缀、长度、大小写与不重复', () => {
	const id1 = idMod.createId('usr_', 12, 'lower')
	const id2 = idMod.createId('usr_', 12, 'upper')
	assert(id1.startsWith('usr_') && id1.length === 16, 'lower 长度不对')
	assert(id2.startsWith('usr_') && id2.length === 16, 'upper 长度不对')
	assertEq(id2.slice(4), id2.slice(4).toUpperCase(), 'upper 应全大写')
	assert(id1 !== id2, '连续生成不应重复')
})

// ---------- persist.ts ----------
await test('persist.createPersistedState：prefix: null 不拼出 null_ 且 debounce: Infinity 安全回退', () => {
	memStorage.clear()
	const plugin = persistMod.createPersistedState({ prefix: 'pinia', debounce: 0 })
	let subscribeFn = null
	const store = {
		$id: 'demo',
		$state: { count: 1, nested: { name: 'a' } },
		$patch(patch) {
			Object.assign(this.$state, patch)
		},
		$subscribe(cb) {
			subscribeFn = cb
		}
	}
	plugin({ store, options: { persist: { prefix: null, debounce: Infinity } } })
	store.$state.count = 2
	subscribeFn({}, store.$state)
	assert(memStorage.has('pinia_demo'), 'prefix: null 应回退全局前缀 pinia_demo 而非 null_demo')
	assert(!memStorage.has('null_demo'), '不应写出 null_demo 键')
	const saved = JSON.parse(memStorage.get('pinia_demo'))
	assertEq(saved.count, 2, 'debounce: Infinity 应回退为立即写入 0')
})

// ---------- form.ts ----------
await test('form.setFormPath：危险路径全量预检不产生脏中间对象', () => {
	const target = {}
	formMod.setFormPath(target, 'safe.deep.__proto__.polluted', true)
	assertEq('safe' in target, false, '拦截危险路径时不应提前创建 safe 中间对象')
	assertEq(({}).polluted, undefined, '不应污染 Object.prototype')
	formMod.setFormPath(target, 'user.profile.name', 'Alice')
	assertEq(target.user.profile.name, 'Alice')
})

await test('form.validateFormRules：validator 异常保护与 callback 传 Error / boolean', async () => {
	const badExpr = await formMod.validateFormRules(
		18,
		[{ validator: () => { throw new Error('boom') }, message: '校验失败' }],
		'submit',
		{ age: 18 },
		'年龄',
		'age'
	)
	assert(badExpr != null && badExpr.message === 'boom', 'validator 抛错应优先提取异常信息而非未捕获异常')

	const emptyErrExpr = await formMod.validateFormRules(
		18,
		[{ validator: () => { throw new Error('') }, message: '校验失败' }],
		'submit',
		{ age: 18 },
		'年龄',
		'age'
	)
	assert(emptyErrExpr != null && emptyErrExpr.message === '校验失败', '空异常消息应回退规则 message')

	const errCb = await formMod.validateFormRules(
		'x',
		[{
			validator(_rule, _val, callback) {
				callback(new Error('自定义错误实例'))
			}
		}],
		'submit',
		{ name: 'x' },
		'姓名',
		'name'
	)
	assert(errCb != null && errCb.message === '自定义错误实例', 'callback(new Error(...)) 应提取 message')

	const emptyErrCb = await formMod.validateFormRules(
		'x',
		[{
			message: '默认错误',
			validator(_rule, _val, callback) {
				callback(new Error())
			}
		}],
		'submit',
		{ name: 'x' },
		'姓名',
		'name'
	)
	assert(emptyErrCb != null && emptyErrCb.message === '默认错误', 'callback(new Error()) 应判失败并回退默认文案')

	const falseCb = await formMod.validateFormRules(
		'x',
		[{
			message: '布尔失败',
			validator(_rule, _val, callback) {
				callback(false)
			}
		}],
		'submit',
		{ name: 'x' },
		'姓名',
		'name'
	)
	assert(falseCb != null && falseCb.message === '布尔失败', 'callback(false) 应判失败而不输出字面量 false')

	const trueCb = await formMod.validateFormRules(
		'x',
		[{
			validator(_rule, _val, callback) {
				callback(true)
			}
		}],
		'submit',
		{ name: 'x' },
		'姓名',
		'name'
	)
	assertEq(trueCb, null, 'callback(true) 应判通过')
})

await test('form.formRulesForTrigger：默认 submit 规则不被 blur 误触发，且 url-https 不区分大小写', async () => {
	const rules = [
		{ required: true, message: '必填' },
		{ min: 6, trigger: ['change', 'blur'], message: '至少6位' }
	]
	const blurRules = formMod.formRulesForTrigger(rules, 'blur', 'submit')
	assertEq(blurRules.length, 1, '默认 trigger=submit 时 blur 仅执行显式含 blur 的规则')
	assertEq(blurRules[0].min, 6)

	const httpsPass = await formMod.validateFormRules(
		'HTTPS://EXAMPLE.COM/path',
		[{ type: 'url-https', message: '需 https' }],
		'submit',
		{},
		'链接',
		'link'
	)
	assertEq(httpsPass, null, '大写 HTTPS:// 应通过 url-https 校验')

	const arrTarget = { tags: ['a', 'b', 'c'] }
	formMod.deleteFormPath(arrTarget, 'tags[2]')
	assertEq(arrTarget.tags.length, 2, '删除尾部数组元素应收缩 length 不留稀疏空洞')
})

await test('upload.deriveUploadKey & normalizeUploadFile：path 优先且借 name 推断媒体类型', () => {
	const before = { path: '/tmp/a.jpg', name: 'a.jpg', size: 100 }
	const after = { path: '/tmp/a.jpg', url: 'https://cdn.example.com/123', name: 'a.jpg', size: 100 }
	assertEq(
		uploadMod.deriveUploadKey(before),
		uploadMod.deriveUploadKey(after),
		'并发上传回写 url 后 deriveUploadKey 应保持稳定'
	)
	const noExtImg = uploadMod.normalizeUploadFile({ url: 'https://cdn.example.com/download?id=9', name: 'avatar.png' }, 'k1')
	assertEq(noExtImg.fileType, 'image', '无后缀 URL 配合 name 扩展名应识别为 image')
})

await test('全库组件规范守卫：禁止为 MP-WEIXIN 写静态 custom-class 占位或跳过 props.customClass', () => {
	const compRoot = join(root, 'uni_modules/vapor-ui/components')
	const dirs = readdirSync(compRoot, { withFileTypes: true }).filter((d) => d.isDirectory())
	const bad = []
	for (const d of dirs) {
		const uvuePath = join(compRoot, d.name, d.name + '.uvue')
		if (!existsSync(uvuePath)) continue
		const src = readFileSync(uvuePath, 'utf8')
		const mpBlocks = src.match(/<!--\s*#ifdef\s+MP-WEIXIN\s*-->[\s\S]*?<!--\s*#endif\s*-->/g) || []
		for (const blk of mpBlocks) {
			if (/(?:^|\s)(?:custom-class|class)\s*=\s*"[^"]*\bcustom-(?:[a-z-]+-)?class\b[^"]*"/.test(blk)) {
				bad.push(d.name + '（模板 #ifdef MP-WEIXIN 含静态 custom-*-class）')
			}
		}
		const scriptMpBlocks = src.match(/\/\/\s*#ifndef\s+MP-WEIXIN[\s\S]*?\/\/\s*#endif/g) || []
		for (const blk of scriptMpBlocks) {
			if (/joinClasses\([^)]*props\.customClass/.test(blk)) {
				bad.push(d.name + '（脚本 #ifndef MP-WEIXIN 跳过 props.customClass）')
			}
		}
	}
	assertEq(bad.length, 0, '存在违背 styleIsolationVersion 2.0 动态透传约定的组件：' + bad.join('、'))
})

await test('utils 总入口 Tree-Shaking 守卫（Rollup 最严模式 + esbuild 无无关模块泄漏）', async () => {
	const pkg = JSON.parse(readFileSync(join(root, 'uni_modules/vapor-ui/package.json'), 'utf8'))
	assert(Array.isArray(pkg.sideEffects), 'package.json 应声明 sideEffects 白名单数组')
	assert(pkg.sideEffects.includes('*.scss') && pkg.sideEffects.includes('*.uvue'), 'sideEffects 需保留样式与 .uvue 文件')

	async function measureEsbuild(code) {
		const res = await esbuild.build({
			stdin: { contents: code, resolveDir: root, loader: 'ts' },
			bundle: true,
			minify: true,
			format: 'esm',
			treeShaking: true,
			write: false,
			metafile: true,
			outfile: 'out.js',
			external: ['vue']
		})
		const out = Object.values(res.metafile.outputs)[0]
		const modules = Object.keys(out.inputs)
			.filter((k) => !k.startsWith('<stdin>') && out.inputs[k].bytesInOutput > 0)
			.map((k) => k.replace(/\\/g, '/'))
		return { bytes: res.outputFiles[0].contents.length, modules }
	}

	async function measureRollup(code) {
		if (!rollupLib) return null
		const plugin = {
			name: 'ts-loader',
			resolveId(source, importer) {
				if (source === 'vue') return { id: 'vue', external: true }
				if (source === '__entry__') return '__entry__'
				const dir = importer === '__entry__' ? root : dirname(importer)
				const base = resolve(dir, source)
				for (const cand of [base, base + '.ts', join(base, 'index.ts')]) {
					if (existsSync(cand) && statSync(cand).isFile()) return cand
				}
				return null
			},
			load(id) {
				if (id === '__entry__') return code
				if (id.endsWith('.ts')) {
					return esbuild.transformSync(readFileSync(id, 'utf8'), { loader: 'ts', format: 'esm' }).code
				}
				return null
			}
		}
		const bundle = await rollupLib.rollup({
			input: '__entry__',
			plugins: [plugin],
			// 最严场景：即使打包器忽略 package.json sideEffects，仅靠源码纯标记也必须摇干净
			treeshake: { moduleSideEffects: true },
			onwarn() {}
		})
		const { output } = await bundle.generate({ format: 'esm' })
		const chunk = output[0]
		const min = esbuild.transformSync(chunk.code, { minify: true, format: 'esm' }).code
		const modules = Object.entries(chunk.modules)
			.filter(([k, v]) => k !== '__entry__' && v.renderedLength > 0)
			.map(([k]) => relative(root, k).replace(/\\/g, '/'))
		return { bytes: min.length, modules }
	}

	const cases = [
		{
			name: 'createId',
			code: `import { createId } from './uni_modules/vapor-ui/utils'; console.log(createId('k'));`,
			onlyModule: 'uni_modules/vapor-ui/utils/id.ts',
			maxBytes: 1024
		},
		{
			name: 'createDate',
			code: `import { createDate } from './uni_modules/vapor-ui/utils'; console.log(createDate().format());`,
			onlyModule: 'uni_modules/vapor-ui/utils/date.ts',
			maxBytes: 6144
		},
		{
			name: 'debounce',
			code: `import { debounce } from './uni_modules/vapor-ui/utils'; console.log(debounce(() => {}, 100));`,
			onlyModule: 'uni_modules/vapor-ui/utils/function.ts',
			maxBytes: 1024
		},
		{
			name: 'registerIconfont',
			code: `import { registerIconfont } from './uni_modules/vapor-ui/utils'; console.log(registerIconfont);`,
			onlyModule: 'uni_modules/vapor-ui/utils/icon.ts',
			maxBytes: 8192
		},
		{
			name: 'isAbsoluteURL',
			code: `import { isAbsoluteURL } from './uni_modules/vapor-ui/utils'; console.log(isAbsoluteURL('https://a.com'));`,
			onlyModule: 'uni_modules/vapor-ui/utils/request/validate.ts',
			maxBytes: 1024
		}
	]

	for (const c of cases) {
		const eRes = await measureEsbuild(c.code)
		assertEq(
			eRes.modules.join(','),
			c.onlyModule,
			`esbuild 从 utils 总入口导入 ${c.name} 存在额外模块泄漏：${eRes.modules.join(', ')}`
		)
		assert(eRes.bytes <= c.maxBytes, `esbuild ${c.name} 产物过大：${eRes.bytes} B > ${c.maxBytes} B`)

		const rRes = await measureRollup(c.code)
		if (rRes) {
			assertEq(
				rRes.modules.join(','),
				c.onlyModule,
				`Rollup(moduleSideEffects=true) 从 utils 总入口导入 ${c.name} 存在额外模块泄漏：${rRes.modules.join(', ')}`
			)
			assert(rRes.bytes <= c.maxBytes, `Rollup ${c.name} 产物过大：${rRes.bytes} B > ${c.maxBytes} B`)
		}
	}

	// 验证 locale 纯函数不拖入中文语言包
	const locRollup = await measureRollup(
		`import { normalizeLocale } from './uni_modules/vapor-ui/utils'; console.log(normalizeLocale('zh_CN'));`
	)
	if (locRollup) {
		assert(
			!locRollup.modules.some((m) => m.includes('zh-Hans')),
			`normalizeLocale 不应拖入 zh-Hans 语言包：${locRollup.modules.join(', ')}`
		)
	}

	// 验证 notify 不拖入 request / locale / toast / modal / image-preview / icon
	const notifyRollup = await measureRollup(
		`import { notify } from './uni_modules/vapor-ui/utils'; console.log(notify);`
	)
	if (notifyRollup) {
		const forbidden = ['request/', 'locale/', 'toast.ts', 'modal.ts', 'image-preview.ts', 'icon.ts']
		const leaked = notifyRollup.modules.filter((m) => forbidden.some((f) => m.includes(f)))
		assertEq(leaked.length, 0, `notify 不应拖入无关插件：${leaked.join(', ')}`)
	}
})

cleanupOutDir()

console.log('\n' + passed + ' / ' + (passed + failed) + ' passed\n')
if (failed > 0) {
	console.error('❌ verify-utils 失败：')
	for (const f of failures) console.error('  - ' + f.name + ': ' + f.message)
	process.exit(1)
}
