#!/usr/bin/env node
/**
 * vp-upload 公共文件辅助模块回归测试
 *
 *   node tools/verify-upload.mjs
 *
 * 覆盖：uni_modules/vapor-ui/utils/upload.ts 的路径与扩展名解析、媒体类型推断、
 * 稳定 key 推导、回显归一化、文件大小格式化与响应 URL 提取。
 */

import { createRequire } from 'node:module'
import { mkdtempSync, existsSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-upload] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-upload-test-'))
const cleanupOutDir = () => {
	try {
		rmSync(outDir, { recursive: true, force: true })
	} catch {}
}
process.on('exit', cleanupOutDir)

const outFile = join(outDir, 'upload_bundle.cjs')
esbuild.buildSync({
	entryPoints: [join(root, 'uni_modules/vapor-ui/utils/upload.ts')],
	bundle: true,
	platform: 'node',
	format: 'cjs',
	target: 'node18',
	nodePaths: [join(root, 'docs/node_modules')],
	logLevel: 'warning',
	outfile: outFile
})

const up = require(outFile)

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

console.log('\nvp-upload 文件工具回归测试\n')

test('fileNameFromPath 与 fileExtOf：兼容 URL 查询串、hash 与 Windows 路径', () => {
	assertEq(up.fileNameFromPath('https://cdn.example.com/a/b/Photo.PNG?token=1#top'), 'Photo.PNG')
	assertEq(up.fileNameFromPath('C:\\Users\\demo\\report.pdf'), 'report.pdf')
	assertEq(up.fileExtOf('https://cdn.example.com/a/Photo.PNG?x=1'), 'png')
	assertEq(up.fileExtOf('content://media/external/images/media/1024'), '')
	assertEq(up.fileExtOf('trailingdot.'), '')
})

test('mediaTypeOf：按后缀推断图片/视频/音频，无后缀回退 fallback', () => {
	assertEq(up.mediaTypeOf('avatar.webp', 'file'), 'image')
	assertEq(up.mediaTypeOf('clip.MOV', 'file'), 'video')
	assertEq(up.mediaTypeOf('voice.m4a', 'file'), 'audio')
	assertEq(up.mediaTypeOf('content://media/1024', 'image'), 'image')
	assertEq(up.mediaTypeOf('README', ''), 'file')
})

test('parseExtnames 与 matchExt：大小写/前导点去重与 content:// 放行', () => {
	assertDeepEq(up.parseExtnames('.JPG, png, .Png , ..webp'), ['jpg', 'png', 'webp'])
	assertDeepEq(up.parseExtnames(['.PDF', 'docx', 'pdf']), ['pdf', 'docx'])
	assertDeepEq(up.parseExtnames(''), [])

	assert(up.matchExt('a.JPG', ['jpg', 'png']))
	assert(!up.matchExt('a.exe', ['jpg', 'png']))
	assert(up.matchExt('a.exe', []), 'empty whitelist allows all')
	assert(up.matchExt('content://media/external/1024', ['jpg']), 'extensionless content URI must pass')
})

test('deriveUploadKey：确定性散列、并发回写 url 不漂移且无拼接碰撞', () => {
	const rawBefore = { path: '/tmp/a.jpg', name: 'a.jpg', size: 2048 }
	const rawAfterUrl = { path: '/tmp/a.jpg', url: 'https://cdn.example.com/a.jpg', name: 'a.jpg', size: 2048 }
	const k1 = up.deriveUploadKey(rawBefore)
	const k2 = up.deriveUploadKey(rawAfterUrl)
	assert(k1.startsWith('vpu-ext-'))
	assertEq(k1, k2, 'writing back url must keep derived key stable when local path exists')

	const c1 = up.deriveUploadKey({ path: 'a|b', name: 'c', size: 10 })
	const c2 = up.deriveUploadKey({ path: 'a', name: 'b|c', size: 10 })
	assert(c1 !== c2, 'separator must prevent concatenation collision')
	assertEq(up.deriveUploadKey({}), '')
})

test('normalizeUploadFile：优先保留本地 path、默认 success、进度边界与类型推断', () => {
	assertEq(up.normalizeUploadFile(null, 'k'), null)
	assertEq(up.normalizeUploadFile({ name: 'empty' }, 'k'), null)

	const item = up.normalizeUploadFile(
		{ path: '/tmp/local.png', url: 'https://cdn.example.com/1', name: 'poster.png', size: 1024 },
		'fallback-key'
	)
	assertEq(item.key, 'fallback-key')
	assertEq(item.path, '/tmp/local.png')
	assertEq(item.url, 'https://cdn.example.com/1')
	assertEq(item.status, 'success')
	assertEq(item.progress, 100)
	assertEq(item.fileType, 'image')

	const uploading = up.normalizeUploadFile(
		{ tempFilePath: '/tmp/v.mp4', status: 'uploading', progress: 145.6, size: -5 },
		'k2'
	)
	assertEq(uploading.status, 'uploading')
	assertEq(uploading.progress, 100)
	assertEq(uploading.size, 0)
	assertEq(uploading.fileType, 'video')
})

test('createUploadFile 与 formatFileSize', () => {
	const file = up.createUploadFile('k1', '', '/tmp/pic.jpg', 512, 'image', '')
	assertEq(file.name, 'pic.jpg')
	assertEq(file.thumb, '/tmp/pic.jpg')
	assertEq(file.status, 'ready')

	assertEq(up.formatFileSize(0), '0 B')
	assertEq(up.formatFileSize(512), '512 B')
	assertEq(up.formatFileSize(1536), '1.5 KB')
	assertEq(up.formatFileSize(2.5 * 1024 * 1024), '2.5 MB')
})

test('parseUploadUrl：直出字段、data 包裹、纯文本 URL 与 JSON 缺字段防护', () => {
	assertEq(up.parseUploadUrl('{"url":"https://a.com/1.png"}', 'url'), 'https://a.com/1.png')
	assertEq(up.parseUploadUrl('{"code":0,"data":{"fileUrl":"https://a.com/2.png"}}', 'fileUrl'), 'https://a.com/2.png')
	assertEq(up.parseUploadUrl('https://a.com/plain.png', 'url'), 'https://a.com/plain.png')
	assertEq(up.parseUploadUrl('{"code":500,"msg":"err"}', 'url'), '', 'JSON without target field must not return raw JSON')
	assertEq(up.parseUploadUrl('', 'url'), '')
})

await test('isUploadFileOversize 与 extractUploadErrorMessage：大小限制与错误文案提取', () => {
	assertEq(up.isUploadFileOversize({ size: 1024 }, 0), false)
	assertEq(up.isUploadFileOversize({ size: 1024 }, 1024), false)
	assertEq(up.isUploadFileOversize({ size: 1025 }, 1024), true)
	assertEq(up.isUploadFileOversize(null, 1024), false)

	assertEq(up.extractUploadErrorMessage('网络异常', 'fallback'), '网络异常')
	assertEq(up.extractUploadErrorMessage(new Error('校验失败'), 'fallback'), '校验失败')
	assertEq(up.extractUploadErrorMessage({ errMsg: 'uploadFile:fail timeout' }, 'fallback'), 'uploadFile:fail timeout')
	assertEq(up.extractUploadErrorMessage(null, 'fallback'), 'fallback')
})

await test('mergeUploadRequestOptions 与 resolveCustomUploadOutcome：动态改参与自定义结果解析', () => {
	const merged = up.mergeUploadRequestOptions(
		{
			action: 'https://base.example/upload',
			name: 'file',
			header: { Authorization: 'Bearer old', 'X-App': 'vapor' },
			formData: { dir: 'tmp', biz: 'order' },
			timeout: 60000,
			filePath: '/tmp/origin.jpg'
		},
		{
			action: 'https://oss.example/direct',
			header: { Authorization: 'Bearer sts-token' },
			formData: { dir: 'prod', policy: 'abc' },
			filePath: '/tmp/compressed.jpg'
		}
	)
	assertEq(merged.action, 'https://oss.example/direct')
	assertEq(merged.name, 'file')
	assertEq(merged.timeout, 60000)
	assertEq(merged.filePath, '/tmp/compressed.jpg')
	assertDeepEq(merged.header, { Authorization: 'Bearer sts-token', 'X-App': 'vapor' })
	assertDeepEq(merged.formData, { dir: 'prod', biz: 'order', policy: 'abc' })

	assertDeepEq(up.resolveCustomUploadOutcome('https://cdn.example/1.png', 'url'), {
		url: 'https://cdn.example/1.png',
		response: 'https://cdn.example/1.png'
	})
	assertDeepEq(up.resolveCustomUploadOutcome({ response: '{"code":0,"data":{"url":"https://cdn.example/2.png"}}' }, 'url'), {
		url: 'https://cdn.example/2.png',
		response: '{"code":0,"data":{"url":"https://cdn.example/2.png"}}'
	})
	assertDeepEq(up.resolveCustomUploadOutcome({ url: 'https://cdn.example/3.png', response: 'OK' }, 'url'), {
		url: 'https://cdn.example/3.png',
		response: 'OK'
	})
	assertDeepEq(up.resolveCustomUploadOutcome(undefined, 'url'), { url: '', response: '' })
})

await test('runUploadBeforeRead：放行、拦截、异常原因透传与文件替换保留原 key', async () => {
	const base = up.createUploadFile('k-fixed', 'origin.jpg', '/tmp/origin.jpg', 2048, 'image', '/tmp/origin.jpg')
	const pass = await up.runUploadBeforeRead(null, base, { index: 0, files: [base] })
	assertEq(pass.accepted, true)
	assertEq(pass.file.key, 'k-fixed')

	const blocked = await up.runUploadBeforeRead(async () => false, base, { index: 0, files: [base] })
	assertEq(blocked.accepted, false)
	assertEq(blocked.reason, 'origin.jpg')

	const rejected = await up.runUploadBeforeRead(async () => {
		throw new Error('图片分辨率不足')
	}, base, { index: 0, files: [base] })
	assertEq(rejected.accepted, false)
	assertEq(rejected.reason, '图片分辨率不足')

	const compressed = await up.runUploadBeforeRead(
		async (f) => ({ ...f, key: 'attempted-change', path: '/tmp/small.jpg', size: 512, thumb: '' }),
		base,
		{ index: 0, files: [base] }
	)
	assertEq(compressed.accepted, true)
	assertEq(compressed.file.key, 'k-fixed', '替换文件项必须保留原 key 避免追踪失配')
	assertEq(compressed.file.path, '/tmp/small.jpg')
	assertEq(compressed.file.size, 512)
	assertEq(compressed.file.thumb, '/tmp/small.jpg')
})

await test('runUploadBeforeUpload 与 runUploadBeforeDelete：异步改参、静默取消、校验失败与删除拦截', async () => {
	const file = up.createUploadFile('k1', 'doc.pdf', '/tmp/doc.pdf', 1024, 'file', '')

	const cancelled = await up.runUploadBeforeUpload(async () => false, file)
	assertDeepEq(cancelled, { proceed: false, failed: false, errorMessage: '', override: null })

	const failedHook = await up.runUploadBeforeUpload(async () => {
		throw new Error('获取直传签名失败')
	}, file)
	assertDeepEq(failedHook, { proceed: false, failed: true, errorMessage: '获取直传签名失败', override: null })

	const overridden = await up.runUploadBeforeUpload(async () => ({
		action: 'https://cos.example/put',
		header: { 'X-Token': 'tok' }
	}), file)
	assertEq(overridden.proceed, true)
	assertEq(overridden.override.action, 'https://cos.example/put')

	assertEq(await up.runUploadBeforeDelete(null, file, 0), true)
	assertEq(await up.runUploadBeforeDelete(async () => false, file, 0), false)
	assertEq(await up.runUploadBeforeDelete(async () => { throw new Error('cancel') }, file, 0), false)
	assertEq(await up.runUploadBeforeDelete(async () => true, file, 0), true)
})

console.log(`\n${passed} / ${passed + failed} passed\n`)
if (failed > 0) {
	process.exit(1)
}
