#!/usr/bin/env node
/**
 * vp-avatar 与 vp-avatar-group 头像组件纯逻辑回归测试
 *
 *   node tools/verify-avatar.mjs
 *
 * 覆盖：
 *   1. vp-avatar/avatar-logic.ts 的尺寸推导、姓名缩写、确定性随机语义色、降级优先级与样式拼装；
 *   2. vp-avatar-group/avatar-group-logic.ts 的叠放负/正间距、截断计数、total 覆盖、溢出文案与层叠 z-index。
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

const entryCode = `
export * as av from './uni_modules/vapor-ui/components/vp-avatar/avatar-logic.ts'
export * as grp from './uni_modules/vapor-ui/components/vp-avatar-group/avatar-group-logic.ts'
`
const outFile = join(outDir, 'avatar_bundle.cjs')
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

const { av, grp } = require(outFile)

let passed = 0
let failed = 0

function assert(cond, msg) {
	if (!cond) throw new Error(msg || 'assertion failed')
}
function assertEq(actual, expected, msg) {
	if (JSON.stringify(actual) !== JSON.stringify(expected)) {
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

console.log('\nvp-avatar & vp-avatar-group 回归测试\n')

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

test('vp-avatar-group 间距推导：支持负数叠放、0 紧贴、正数松散与默认按尺寸 -25%', () => {
	assertEq(grp.resolveAvatarGroupGapCss(null, 24), '-6px')
	assertEq(grp.resolveAvatarGroupGapCss(null, 32), '-8px')
	assertEq(grp.resolveAvatarGroupGapCss(null, 40), '-10px')
	assertEq(grp.resolveAvatarGroupGapCss(null, 56), '-14px')
	assertEq(grp.resolveAvatarGroupGapCss(-12, 40), '-12px')
	assertEq(grp.resolveAvatarGroupGapCss(0, 40), '0px')
	assertEq(grp.resolveAvatarGroupGapCss(8, 40), '8px')
	assertEq(grp.resolveAvatarGroupGapCss('-20rpx', 40), '-20rpx')
	assertEq(grp.resolveAvatarGroupGapCss('10%', 40), '-10px')
})

test('vp-avatar-group 截断计数与外部 total 覆盖', () => {
	assertEq(grp.computeAvatarGroupCounts(6, 4, null), { total: 6, visibleCount: 4, overflowCount: 2 })
	assertEq(grp.computeAvatarGroupCounts(3, 4, null), { total: 3, visibleCount: 3, overflowCount: 0 })
	assertEq(grp.computeAvatarGroupCounts(3, 0, null), { total: 3, visibleCount: 3, overflowCount: 0 })
	assertEq(grp.computeAvatarGroupCounts(4, 3, 18), { total: 18, visibleCount: 3, overflowCount: 15 })
	assertEq(grp.computeAvatarGroupCounts(4, 0, 20), { total: 20, visibleCount: 4, overflowCount: 16 })
	assertEq(grp.computeAvatarGroupCounts(5, 4, 2), { total: 5, visibleCount: 4, overflowCount: 1 })
})

test('vp-avatar-group 溢出文案与层叠 z-index', () => {
	assertEq(grp.formatAvatarGroupMoreText(0, '', 99), '')
	assertEq(grp.formatAvatarGroupMoreText(5, '', 99), '+5')
	assertEq(grp.formatAvatarGroupMoreText(120, '', 99), '+99')
	assertEq(grp.formatAvatarGroupMoreText(120, '', 0), '+120')
	assertEq(grp.formatAvatarGroupMoreText(5, '更多', 99), '更多')

	assertEq(grp.resolveAvatarGroupCascade('left-up'), 'left-up')
	assertEq(grp.resolveAvatarGroupCascade('invalid'), 'right-up')

	// right-up：后者压前者，+N 最高
	assertEq(grp.computeAvatarGroupZIndex({ index: 0, visibleCount: 3, cascade: 'right-up', hasMore: true }), 1)
	assertEq(grp.computeAvatarGroupZIndex({ index: 2, visibleCount: 3, cascade: 'right-up', hasMore: true }), 3)
	assertEq(grp.computeAvatarGroupZIndex({ index: 3, visibleCount: 3, cascade: 'right-up', hasMore: true, isMoreNode: true }), 4)

	// left-up：前者压后者，+N 最低
	assertEq(grp.computeAvatarGroupZIndex({ index: 0, visibleCount: 3, cascade: 'left-up', hasMore: true }), 4)
	assertEq(grp.computeAvatarGroupZIndex({ index: 2, visibleCount: 3, cascade: 'left-up', hasMore: true }), 2)
	assertEq(grp.computeAvatarGroupZIndex({ index: 3, visibleCount: 3, cascade: 'left-up', hasMore: true, isMoreNode: true }), 1)
})

console.log(`\n${passed} / ${passed + failed} passed\n`)
if (failed > 0) {
	process.exit(1)
}
