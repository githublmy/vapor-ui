'use strict'
/**
 * vp-upload 选择参数测试（零业务依赖，需 esbuild 转译 .uvue 片段）
 *   node scripts/test-choose.js
 *
 * 不做镜像测试：直接从 vp-upload.uvue 提取真实的 chooseImage / applyChooseImageResult
 * 函数体，用 esbuild 转 TS → JS，在 vm 沙箱里注入 mock 依赖后真实执行，捕获组件
 * 实际传给 uni.chooseImage 的参数对象，再用 H5 端参数校验器判定。
 *
 * 覆盖这次的 bug：file-extname 为空时组件曾无条件传 extension: []，
 * H5 端报 `param extension should not be empty.`。
 */

const fs = require('fs')
const path = require('path')
const vm = require('vm')

const COMPONENT = path.join(__dirname, '..', 'uni_modules', 'vapor-ui', 'components', 'vp-upload', 'vp-upload.uvue')

let pass = 0
let fail = 0
function check(name, ok, detail) {
	if (ok) {
		pass++
		console.log('  [PASS] ' + name + (detail ? ' — ' + detail : ''))
	} else {
		fail++
		console.log('  [FAIL] ' + name + (detail ? ' — ' + detail : ''))
	}
}

function loadEsbuild() {
	const candidates = ['esbuild', path.join(__dirname, '..', 'docs', 'node_modules', 'esbuild')]
	for (const c of candidates) {
		try { return require(c) } catch (e) { /* 试下一个 */ }
	}
	throw new Error('未找到 esbuild：请先 npm install（docs/node_modules 也可）')
}

/** 与 utils/upload.ts 的 parseExtnames 同口径：逗号分隔 → 去点 → 小写 → 去空 */
function parseExtnames(raw) {
	if (Array.isArray(raw)) {
		return raw.map((s) => String(s).trim().replace(/^\./, '').toLowerCase()).filter((s) => s != '')
	}
	if (typeof raw == 'string') {
		return raw.split(',').map((s) => s.trim().replace(/^\./, '').toLowerCase()).filter((s) => s != '')
	}
	return []
}

/**
 * H5 端 uni.chooseImage 参数校验器（依据官方文档：extension 默认不过滤，
 * 一旦传入则每一项都不能是空字符串；空数组在 H5 判为非法参数）。
 * 返回空串表示通过，否则返回 errMsg。
 */
function validateH5Options(opts) {
	if (Object.prototype.hasOwnProperty.call(opts, 'extension')) {
		const ext = opts.extension
		if (!Array.isArray(ext) || ext.length == 0) {
			return 'chooseImage:fail param extension should not be empty.'
		}
		for (const item of ext) {
			if (typeof item != 'string' || item == '') {
				return 'chooseImage:fail param extension should not be empty.'
			}
		}
	}
	return ''
}

/** 从组件源码提取真实函数片段并转译 */
function extractFn(source) {
	const startMark = '/** 把 chooseImage 返回的'
	const endMark = 'function chooseVideo'
	const s = source.indexOf(startMark)
	const e = source.indexOf(endMark, s)
	if (s < 0 || e < 0) {
		throw new Error('函数片段提取失败：未找到 chooseImage 相关源码')
	}
	return source.slice(s, e)
}

/** 真实执行组件 chooseImage，返回它传给 uni.chooseImage 的参数对象 */
function runChooseImage(componentSource, fileExtname) {
	const snippet = extractFn(componentSource)
	const js = loadEsbuild().transformSync(snippet, { loader: 'ts', target: 'es2019' }).code
	let captured = null
	let picked = null
	let emitted = null
	const sandbox = {
		props: {
			fileExtname: fileExtname,
			sizeType: ['original', 'compressed'],
			sourceType: ['album', 'camera'],
			albumMode: 'custom'
		},
		parseExtnames: parseExtnames,
		uni: {
			chooseImage: (opts) => { captured = opts }
		},
		createId: (p, n) => p + '0',
		fileNameFromPath: (p) => String(p).split('/').pop(),
		createUploadFile: (key, name, path, size, type, thumb) => ({ key, name, path, size, type, thumb }),
		acceptPicked: (files) => { picked = files },
		emit: (name, data) => { emitted = { name, data } },
		console: console
	}
	vm.createContext(sandbox)
	vm.runInContext(js, sandbox)
	sandbox.chooseImage(9)
	// 用 getter 读闭包最新值：success/fail 是在返回之后才由测试触发的，
	// 若这里直接快照 picked/emitted，拿到的会是回调执行前的 null。
	return {
		options: captured,
		get picked() { return picked },
		get emitted() { return emitted }
	}
}

async function main() {
	const source = fs.readFileSync(COMPONENT, 'utf8')

	console.log('\n[1] H5 参数校验器自检（先证明 bug 机制成立）')
	check('extension: [] 会被 H5 判非法', validateH5Options({ extension: [] }) != '',
		validateH5Options({ extension: [] }))
	check('extension 含空字符串会被判非法', validateH5Options({ extension: ['jpg', ''] }) != '')
	check('不传 extension 时校验通过', validateH5Options({ count: 9 }) == '')
	check('extension: [jpg,png] 校验通过', validateH5Options({ extension: ['jpg', 'png'] }) == '')

	console.log('\n[2] 真实执行组件 chooseImage（file-extname 为空）')
	const empty = runChooseImage(source, '')
	check('捕获到 uni.chooseImage 调用', empty.options != null)
	check('空后缀时参数对象不含 extension 键',
		empty.options != null && !Object.prototype.hasOwnProperty.call(empty.options, 'extension'),
		empty.options ? JSON.stringify(Object.keys(empty.options)) : '无参数')
	check('空后缀参数通过 H5 校验', empty.options != null && validateH5Options(empty.options) == '')
	check('count / sizeType / sourceType / albumMode 仍透传',
		empty.options != null && empty.options.count == 9 &&
		Array.isArray(empty.options.sizeType) && Array.isArray(empty.options.sourceType) &&
		empty.options.albumMode == 'custom')

	console.log('\n[3] 真实执行组件 chooseImage（file-extname = jpg,png）')
	const withExt = runChooseImage(source, 'jpg,png')
	check('非空后缀时传 extension',
		withExt.options != null && Object.prototype.hasOwnProperty.call(withExt.options, 'extension'))
	check('extension 值为 [jpg,png]',
		withExt.options != null && JSON.stringify(withExt.options.extension) == '["jpg","png"]',
		withExt.options ? JSON.stringify(withExt.options.extension) : '无参数')
	check('非空后缀参数通过 H5 校验', withExt.options != null && validateH5Options(withExt.options) == '')

	console.log('\n[4] 抽出的 applyChooseImageResult 仍能把结果入列')
	const withExt2 = runChooseImage(source, '')
	withExt2.options.success({
		tempFiles: [{ name: 'a.jpg', path: '/tmp/a.jpg', size: 100 }],
		tempFilePaths: []
	})
	check('tempFiles 转成一个文件项', withExt2.picked != null && withExt2.picked.length == 1)
	check('文件项类型标记为 image', withExt2.picked != null && withExt2.picked[0].type == 'image')
	withExt2.options.success({ tempFiles: [], tempFilePaths: ['/tmp/b.jpg'] })
	check('tempFilePaths 兜底入列', withExt2.picked != null && withExt2.picked.length == 1 &&
		withExt2.picked[0].path == '/tmp/b.jpg')

	console.log('\n[5] fail 回调：用户取消不上报，其余错误 reject')
	const cancelled = runChooseImage(source, '')
	cancelled.options.fail({ errCode: 1101001, errMsg: 'chooseImage:fail cancel' })
	check('errCode 1101001 不上报 reject', cancelled.emitted == null)
	cancelled.options.fail({ errCode: 1101010, errMsg: 'chooseImage:fail other' })
	check('其他错误上报 reject', cancelled.emitted != null && cancelled.emitted.name == 'reject')

	console.log('\n结果：' + pass + ' passed, ' + fail + ' failed')
	if (fail > 0) process.exitCode = 1
}

main().catch((e) => {
	console.error('测试执行失败：' + (e && e.message ? e.message : e))
	process.exitCode = 1
})
