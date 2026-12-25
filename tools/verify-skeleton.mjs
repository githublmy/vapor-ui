#!/usr/bin/env node
/**
 * vp-skeleton 与 vp-skeleton-item 骨架屏纯逻辑回归测试
 *
 *   node tools/verify-skeleton.mjs
 */

import { createRequire } from 'node:module'
import { mkdtempSync, existsSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-skeleton] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-skeleton-test-'))
const cleanupOutDir = () => {
	try { rmSync(outDir, { recursive: true, force: true }) } catch {}
}
process.on('exit', cleanupOutDir)

const outFile = join(outDir, 'skeleton_bundle.cjs')
esbuild.buildSync({
	stdin: {
		contents: `export * as sk from './uni_modules/vapor-ui/components/vp-skeleton/skeleton-logic.ts'`,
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

const { sk } = require(outFile)

let passed = 0
let failed = 0
function assert(cond, msg) { if (!cond) throw new Error(msg || 'assertion failed') }
function assertEq(a, b, msg) {
	if (JSON.stringify(a) !== JSON.stringify(b)) {
		throw new Error(`${msg || 'mismatch'}: expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`)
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

console.log('\nvp-skeleton & vp-skeleton-item 回归测试\n')

test('枚举归一化：animation / preset / avatarShape / itemVariant 非法兜底', () => {
	assertEq(sk.resolveSkeletonAnimation('shimmer', true), 'shimmer')
	assertEq(sk.resolveSkeletonAnimation('pulse', false), 'none')
	assertEq(sk.resolveSkeletonAnimation('invalid', true), 'pulse')
	assertEq(sk.resolveSkeletonPreset('card'), 'card')
	assertEq(sk.resolveSkeletonPreset('unknown'), 'paragraph')
	assertEq(sk.resolveSkeletonAvatarShape('square'), 'square')
	assertEq(sk.resolveSkeletonAvatarShape('hex'), 'circle')
	assertEq(sk.resolveSkeletonItemVariant('image'), 'image')
	assertEq(sk.resolveSkeletonItemVariant('bad'), 'text')
})

test('行数与重复次数边界钳制（0~20 / 1~20）', () => {
	assertEq(sk.resolveSkeletonRows(-5), 0)
	assertEq(sk.resolveSkeletonRows(0), 0)
	assertEq(sk.resolveSkeletonRows(99), 20)
	assertEq(sk.resolveSkeletonRows(NaN, 3), 3)
	assertEq(sk.resolveSkeletonRepeat(0), 1)
	assertEq(sk.resolveSkeletonRepeat(50), 20)
	assertEq(sk.resolveSkeletonRepeat(4), 4)
})

test('段落行宽推导：单值、数组、非法元素回退与多行末行 60%', () => {
	assertEq(sk.resolveSkeletonRowWidth(0, 1, ''), '100%')
	assertEq(sk.resolveSkeletonRowWidth(0, 3, ''), '100%')
	assertEq(sk.resolveSkeletonRowWidth(2, 3, ''), '60%')
	assertEq(sk.resolveSkeletonRowWidth(1, 3, '80%'), '80%')
	assertEq(sk.resolveSkeletonRowWidth(0, 3, ['90%', 120]), '90%')
	assertEq(sk.resolveSkeletonRowWidth(1, 3, ['90%', 120]), '120px')
	assertEq(sk.resolveSkeletonRowWidth(2, 3, ['90%', 120]), '60%')
})

test('构建段落行描述符：首行 marginTop 跟随 hasTopSibling', () => {
	const withoutTitle = sk.buildSkeletonRows(3, '', 16, 12, false)
	assertEq(withoutTitle.length, 3)
	assertEq(withoutTitle[0].marginTop, '')
	assertEq(withoutTitle[1].marginTop, '12px')
	assertEq(withoutTitle[2].width, '60%')
	assertEq(withoutTitle[0].height, '16px')

	const withTitle = sk.buildSkeletonRows(2, '', '', 8, true)
	assertEq(withTitle[0].marginTop, '8px')
	assertEq(withTitle[1].marginTop, '8px')
})

test('原子块样式构建：circle/avatar size 同步宽高、round 胶囊圆角与显式 radius 覆盖', () => {
	const avatarStyle = sk.buildSkeletonItemStyle({ variant: 'avatar', size: 48 })
	assert(avatarStyle.includes('width:48px;'))
	assert(avatarStyle.includes('height:48px;'))
	assert(avatarStyle.includes('border-radius:999px;'))

	const roundText = sk.buildSkeletonItemStyle({ variant: 'text', width: '75%', round: true, bgColor: '#e5e7eb' })
	assert(roundText.includes('width:75%;'))
	assert(roundText.includes('border-radius:999px;'))
	assert(roundText.includes('background-color:#e5e7eb;'))

	const rectZeroRadius = sk.buildSkeletonItemStyle({ variant: 'image', width: '100%', height: 140, radius: 0 })
	assert(rectZeroRadius.includes('border-radius:0px;'))
	assert(rectZeroRadius.includes('height:140px;'))
})

test('组重复间距归一化：支持 0px，非法值回退 16px', () => {
	assertEq(sk.resolveSkeletonRepeatGap(0), '0px')
	assertEq(sk.resolveSkeletonRepeatGap(20), '20px')
	assertEq(sk.resolveSkeletonRepeatGap(''), '16px')
})

console.log(`\n总计 ${passed + failed} 项：${passed} 通过，${failed} 失败\n`)
if (failed > 0) process.exit(1)
