#!/usr/bin/env node
/**
 * vp-descriptions 描述列表纯逻辑回归测试
 *
 *   node tools/verify-descriptions.mjs
 */

import { createRequire } from 'node:module'
import { mkdtempSync, existsSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-descriptions] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-descriptions-test-'))
process.on('exit', () => {
	try { rmSync(outDir, { recursive: true, force: true }) } catch {}
})

const outFile = join(outDir, 'descriptions_bundle.cjs')
esbuild.buildSync({
	stdin: {
		contents: `export * as ds from './uni_modules/vapor-ui/components/vp-descriptions/descriptions-logic.ts'`,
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

const { ds } = require(outFile)

let passed = 0
let failed = 0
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

console.log('\nvp-descriptions 回归测试\n')

test('列数与枚举属性归一化', () => {
	assertEq(ds.resolveDescriptionsColumn(undefined), 1)
	assertEq(ds.resolveDescriptionsColumn(0), 1)
	assertEq(ds.resolveDescriptionsColumn(6), 4)
	assertEq(ds.resolveDescriptionsDirection('vertical'), 'vertical')
	assertEq(ds.resolveDescriptionsDirection('bad'), 'horizontal')
	assertEq(ds.resolveDescriptionsSize('small'), 'small')
	assertEq(ds.resolveDescriptionsSize('huge'), 'medium')
	assertEq(ds.resolveDescriptionsAlign('right'), 'right')
	assertEq(ds.resolveDescriptionsAlign('justify', 'center'), 'center')
})

test('严格空值格式化：空值留空不兜底横线，0 与 false 正常展示', () => {
	assertEq(ds.formatDescriptionsValue(null), '')
	assertEq(ds.formatDescriptionsValue(undefined), '')
	assertEq(ds.formatDescriptionsValue(''), '')
	assertEq(ds.formatDescriptionsValue('   '), '')
	assertEq(ds.formatDescriptionsValue(NaN), '')
	assertEq(ds.formatDescriptionsValue(0), '0')
	assertEq(ds.formatDescriptionsValue(false), 'false')
	assertEq(ds.formatDescriptionsValue(true), 'true')
	assertEq(ds.formatDescriptionsValue('VP001'), 'VP001')
})

test('多列网格与 span 跨列合并自动折行并补齐末行剩余列', () => {
	// 3 列网格：item0(span=1), item1(span=1), item2(span=2 -> 放不下折行，item1 补满为 span=2), item3(span=1)
	const records = [
		{ uid: 1, span: 1 },
		{ uid: 2, span: 1 },
		{ uid: 3, span: 2 },
		{ uid: 4, span: 1 }
	]
	const layouts = ds.computeDescriptionsGridLayout(records, 3)
	assertEq(layouts[0], { index: 0, rowIndex: 0, colStart: 0, effectiveSpan: 1, widthPercent: 33.33, isRowEnd: false, isLastRow: false })
	assertEq(layouts[1], { index: 1, rowIndex: 0, colStart: 1, effectiveSpan: 2, widthPercent: 66.67, isRowEnd: true, isLastRow: false })
	assertEq(layouts[2], { index: 2, rowIndex: 1, colStart: 0, effectiveSpan: 2, widthPercent: 66.67, isRowEnd: false, isLastRow: true })
	assertEq(layouts[3], { index: 3, rowIndex: 1, colStart: 2, effectiveSpan: 1, widthPercent: 33.33, isRowEnd: true, isLastRow: true })

	// 末行不满自动补齐（2 列，共 3 项，第 3 项自动扩满 100%）
	const oddLayouts = ds.computeDescriptionsGridLayout([{ uid: 1, span: 1 }, { uid: 2, span: 1 }, { uid: 3, span: 1 }], 2)
	assertEq(oddLayouts[2].effectiveSpan, 2)
	assertEq(oddLayouts[2].widthPercent, 100)
	assertEq(oddLayouts[2].isRowEnd, true)
	assertEq(oddLayouts[2].isLastRow, true)
})

test('带边框零重叠边框标志判定', () => {
	const layouts = ds.computeDescriptionsGridLayout([{ uid: 1, span: 1 }, { uid: 2, span: 1 }, { uid: 3, span: 2 }], 2)
	assertEq(ds.computeDescriptionsBorderFlags(layouts[0], true), { showRight: true, showBottom: true })
	assertEq(ds.computeDescriptionsBorderFlags(layouts[1], true), { showRight: false, showBottom: true })
	assertEq(ds.computeDescriptionsBorderFlags(layouts[2], true), { showRight: false, showBottom: false })
	assertEq(ds.computeDescriptionsBorderFlags(layouts[0], false), { showRight: false, showBottom: false })
})

test('items 模式按 order 稳定重排网格记录', () => {
	const raw = [
		{ uid: 1, span: 2, order: 2 },
		{ uid: 2, span: 1, order: 0 },
		{ uid: 3, span: 1, order: 1 }
	]
	const sorted = ds.sortDescriptionsRecords(raw)
	assertEq(sorted.map((r) => r.uid), [2, 3, 1])
	const layouts = ds.computeDescriptionsGridLayout(sorted, 2)
	assertEq(layouts[0].widthPercent, 50)
	assertEq(layouts[1].widthPercent, 50)
	assertEq(layouts[2].widthPercent, 100)
})

console.log(`\n通过 ${passed} 项，失败 ${failed} 项\n`)
if (failed > 0) process.exit(1)
