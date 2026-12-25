#!/usr/bin/env node
/**
 * vp-avatar 头像组件纯逻辑回归测试
 *
 *   node tools/verify-avatar.mjs
 *
 * 覆盖：uni_modules/vapor-ui/components/vp-avatar/avatar-logic.ts 的尺寸推导、
 * 姓名缩写提取、确定性随机语义色、降级内容模式优先级、自定义圆角与内联样式拼装。
 */

import { createRequire } from 'node:module'
import { mkdtempSync, existsSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-avatar] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-avatar-test-'))
const cleanupOutDir = () => {
	try {
		rmSync(outDir, { recursive: true, force: true })
	} catch {}
}
process.on('exit', cleanupOutDir)

const outFile = join(outDir, 'avatar_bundle.cjs')
esbuild.buildSync({
	entryPoints: [join(root, 'uni_modules/vapor-ui/components/vp-avatar/avatar-logic.ts')],
	bundle: true,
	platform: 'node',
	format: 'cjs',
	target: 'node18',
	nodePaths: [join(root, 'docs/node_modules')],
	logLevel: 'warning',
	outfile: outFile
})

const av = require(outFile)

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
function test(name, fn) {
	try {
		fn()
		console.log(`  ✓ ${name}`)
		passed++
	} catch (e) {
		console.error(`  ✗ ${name}: ${e && e.message ? e.message : e}`)
		failed++
	}
}

console.log('\nvp-avatar 头像组件回归测试\n')

test('枚举归一化：shape 与 type 合法透传、非法兜底', () => {
	assertEq(av.resolveAvatarShape('square'), 'square')
	assertEq(av.resolveAvatarShape('circle'), 'circle')
	assertEq(av.resolveAvatarShape('hex'), 'circle')

	assertEq(av.resolveAvatarType('primary'), 'primary')
	assertEq(av.resolveAvatarType('invalid'), 'default')
})

test('姓名缩写 formatAvatarText：关闭原样输出，开启按中英文习惯提取 1~2 位', () => {
	assertEq(av.formatAvatarText('  张小明  ', false), '张小明')
	assertEq(av.formatAvatarText('张小明', true), '小明')
	assertEq(av.formatAvatarText('林', true), '林')
	assertEq(av.formatAvatarText('陈雷', true), '陈雷')
	assertEq(av.formatAvatarText('Alice Chen', true), 'AC')
	assertEq(av.formatAvatarText('bob   wu  jr', true), 'BW')
	assertEq(av.formatAvatarText('vapor', true), 'VA')
	assertEq(av.formatAvatarText('', true), '')
})

test('确定性语义色分配：同种子恒定、显式非 default type 优先', () => {
	const c1 = av.pickAvatarSemanticType('张小明')
	const c2 = av.pickAvatarSemanticType('张小明')
	assertEq(c1, c2)
	assert(av.AVATAR_SEMANTIC_TYPES.includes(c1))
	assertEq(av.pickAvatarSemanticType(''), 'primary')

	assertEq(av.resolveEffectiveAvatarType('success', true, '张小明'), 'success')
	assertEq(av.resolveEffectiveAvatarType('default', true, '张小明'), c1)
	assertEq(av.resolveEffectiveAvatarType('default', false, '张小明'), 'default')
})

test('尺寸推导：预设档位、自定义数字/rpx 与非法值回退 medium', () => {
	const mini = av.resolveAvatarSizeMetrics('mini')
	assertEq(mini.preset, 'mini')
	assertEq(mini.approxPx, 24)
	assertEq(mini.sizeCss, '')

	const customPx = av.resolveAvatarSizeMetrics(64)
	assertEq(customPx.preset, null)
	assertEq(customPx.sizeCss, '64px')
	assertEq(customPx.approxPx, 64)
	assertEq(customPx.iconSizePx, 32)

	const customRpx = av.resolveAvatarSizeMetrics('96rpx', 375)
	assertEq(customRpx.preset, null)
	assertEq(customRpx.sizeCss, '96rpx')
	assertEq(customRpx.approxPx, 48)

	// 百分比或 0 非法，回退 medium
	assertEq(av.resolveAvatarSizeMetrics('50%').preset, 'medium')
	assertEq(av.resolveAvatarSizeMetrics(0).preset, 'medium')
})

test('字号随字符长度自适应且不低于 11px', () => {
	assert(av.adjustAvatarTextFontSize(15, 'A') >= av.adjustAvatarTextFontSize(15, 'AB'))
	assert(av.adjustAvatarTextFontSize(15, 'AB') > av.adjustAvatarTextFontSize(15, 'ABC'))
	assert(av.adjustAvatarTextFontSize(15, 'ABCD') >= 11)
	assertEq(av.adjustAvatarTextFontSize(11, '超长文字'), 11)
})

test('降级内容模式优先级：default 插槽 > 图片 > error 插槽 > text > icon > empty', () => {
	assertEq(av.resolveAvatarContentMode({
		hasDefaultSlot: true, hasErrorSlot: true, src: '/a.png', loadFailed: false, displayText: 'A', icon: 'user'
	}), 'slot')
	assertEq(av.resolveAvatarContentMode({
		hasDefaultSlot: false, hasErrorSlot: true, src: '/a.png', loadFailed: false, displayText: 'A', icon: 'user'
	}), 'image')
	assertEq(av.resolveAvatarContentMode({
		hasDefaultSlot: false, hasErrorSlot: true, src: '/a.png', loadFailed: true, displayText: 'A', icon: 'user'
	}), 'error-slot')
	assertEq(av.resolveAvatarContentMode({
		hasDefaultSlot: false, hasErrorSlot: false, src: '/a.png', loadFailed: true, displayText: '兜底', icon: 'user'
	}), 'text')
	assertEq(av.resolveAvatarContentMode({
		hasDefaultSlot: false, hasErrorSlot: false, src: '', loadFailed: false, displayText: '', icon: 'user'
	}), 'icon')
	assertEq(av.resolveAvatarContentMode({
		hasDefaultSlot: false, hasErrorSlot: false, src: '', loadFailed: false, displayText: '', icon: ''
	}), 'empty')
})

test('自定义圆角与容器内联样式（含渐变背景规则）', () => {
	assertEq(av.resolveAvatarRadiusCss(0), '0px')
	assertEq(av.resolveAvatarRadiusCss(12), '12px')
	assertEq(av.resolveAvatarRadiusCss('50%'), '')
	assertEq(av.computeCustomSquareRadius(50), '10px')

	const s1 = av.buildAvatarBoxStyle({
		sizeCss: '48px',
		radiusCss: '10px',
		bgColor: '#2563eb',
		applyBg: true
	})
	assert(s1.includes('width:48px;height:48px;'))
	assert(s1.includes('border-radius:10px;'))
	assert(s1.includes('background-color:#2563eb;'))

	const sGrad = av.buildAvatarBoxStyle({
		sizeCss: '',
		radiusCss: '',
		bgColor: 'linear-gradient(to right, #2563eb, #7c3aed)',
		applyBg: true
	})
	assert(sGrad.includes('background-image:linear-gradient(to right, #2563eb, #7c3aed);background-color:transparent;'))
})

console.log(`\n${passed} / ${passed + failed} passed\n`)
if (failed > 0) {
	process.exit(1)
}
