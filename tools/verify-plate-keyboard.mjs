#!/usr/bin/env node
/**
 * vp-plate-keyboard 车牌号键盘纯逻辑、国标校验与蒸汽模式规范回归测试
 *
 *   node tools/verify-plate-keyboard.mjs
 */

import { createRequire } from 'node:module'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-plate-keyboard] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-plate-keyboard-test-'))
process.on('exit', () => {
	try {
		rmSync(outDir, { recursive: true, force: true })
	} catch {}
})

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

const logic = loadModule('uni_modules/vapor-ui/components/vp-plate-keyboard/plate-keyboard-logic.ts')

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

function stripCssComments(css) {
	return css.replace(/\/\*[\s\S]*?\*\//g, '')
}

function extractStyleBlock(uvue) {
	const matched = /<style[^>]*>([\s\S]*?)<\/style>/i.exec(uvue)
	return matched ? stripCssComments(matched[1]) : ''
}

async function run() {
	console.log('\n[verify-plate-keyboard] 开始回归测试...')

	await test('1. 31 省简称完整性、输入归一化与展示格式化', () => {
		const flat = logic.PROVINCE_ROWS.flat()
		assertEq(flat.length, 31, '应精确包含中国大陆全部 31 个省级行政区简称')
		assertEq(new Set(flat).size, 31, '31 个省简称不得重复')
		assertEq(logic.ALL_PROVINCES.length, 31)
		assertEq(logic.SPECIAL_CHARS.length, 7, '特种尾字应包含 港/澳/学/警/挂/领/使')

		assertEq(logic.normalizePlateValue(' 粤b·d12345 '), '粤BD12345')
		assertEq(logic.normalizePlateValue('京a-88888!@#', 7), '京A88888')
		assertEq(logic.normalizePlateValue('粤BD12345', 7), '粤BD1234', '7 位模式应截断至 7 位')
		assertEq(logic.formatPlateDisplay('粤BD12345'), '粤B·D12345')
		assertEq(logic.formatPlateDisplay('粤B'), '粤B')
		assertEq(logic.formatPlateDisplay(''), '')

		assertEq(JSON.stringify(logic.splitPlateToSlots('粤B8', 7)), '["粤","B","8","","","",""]')
		assertEq(logic.resolveDefaultPlateCursor('', 7), 0)
		assertEq(logic.resolveDefaultPlateCursor('粤B', 7), 2)
		assertEq(logic.resolveDefaultPlateCursor('粤B88888', 7), 6)
		assertEq(logic.resolveTabForPlateCursor(0), 'province')
		assertEq(logic.resolveTabForPlateCursor(1), 'alnum')
	})

	await test('2. 国标按位防误触禁用规则（含 I / O 屏蔽与特种尾字约束）', () => {
		// 第 1 位（0）：仅省份简称可用
		assertEq(logic.isPlateKeyEnabled('粤', 'province', { cursor: 0, isNewEnergy: false, smartDisabled: true, allowSpecial: true }), true)
		assertEq(logic.isPlateKeyEnabled('A', 'letter', { cursor: 0, isNewEnergy: false, smartDisabled: true, allowSpecial: true }), false)
		assertEq(logic.isPlateKeyEnabled('1', 'digit', { cursor: 0, isNewEnergy: false, smartDisabled: true, allowSpecial: true }), false)

		// 第 2 位（1）：仅合法字母可用，禁用数字、I、O 与特种字
		assertEq(logic.isPlateKeyEnabled('B', 'letter', { cursor: 1, isNewEnergy: false, smartDisabled: true, allowSpecial: true }), true)
		assertEq(logic.isPlateKeyEnabled('I', 'letter', { cursor: 1, isNewEnergy: false, smartDisabled: true, allowSpecial: true }), false)
		assertEq(logic.isPlateKeyEnabled('O', 'letter', { cursor: 1, isNewEnergy: false, smartDisabled: true, allowSpecial: true }), false)
		assertEq(logic.isPlateKeyEnabled('8', 'digit', { cursor: 1, isNewEnergy: false, smartDisabled: true, allowSpecial: true }), false)
		assertEq(logic.isPlateKeyEnabled('警', 'special', { cursor: 1, isNewEnergy: false, smartDisabled: true, allowSpecial: true }), false)

		// 第 3~6 位（2~5）：数字与非 I/O 字母可用，特种字禁用
		assertEq(logic.isPlateKeyEnabled('8', 'digit', { cursor: 2, isNewEnergy: false, smartDisabled: true, allowSpecial: true }), true)
		assertEq(logic.isPlateKeyEnabled('D', 'letter', { cursor: 2, isNewEnergy: true, smartDisabled: true, allowSpecial: true }), true)
		assertEq(logic.isPlateKeyEnabled('O', 'letter', { cursor: 4, isNewEnergy: false, smartDisabled: true, allowSpecial: true }), false)
		assertEq(logic.isPlateKeyEnabled('港', 'special', { cursor: 5, isNewEnergy: false, smartDisabled: true, allowSpecial: true }), false)

		// 第 7 位（6）：普通 7 位开放特种尾字；新能源 8 位禁用特种尾字
		assertEq(logic.isPlateKeyEnabled('港', 'special', { cursor: 6, isNewEnergy: false, smartDisabled: true, allowSpecial: true }), true)
		assertEq(logic.isPlateKeyEnabled('港', 'special', { cursor: 6, isNewEnergy: false, smartDisabled: true, allowSpecial: false }), false)
		assertEq(logic.isPlateKeyEnabled('港', 'special', { cursor: 6, isNewEnergy: true, smartDisabled: true, allowSpecial: true }), false)

		// 第 8 位（7，新能源）：数字与非 I/O 字母可用，禁用特种字
		assertEq(logic.isPlateKeyEnabled('F', 'letter', { cursor: 7, isNewEnergy: true, smartDisabled: true, allowSpecial: true }), true)
		assertEq(logic.isPlateKeyEnabled('警', 'special', { cursor: 7, isNewEnergy: true, smartDisabled: true, allowSpecial: true }), false)

		// 关闭 smartDisabled：全键位开放（包括 I / O）
		assertEq(logic.isPlateKeyEnabled('I', 'letter', { cursor: 1, isNewEnergy: false, smartDisabled: false, allowSpecial: true }), true)
		assertEq(logic.isPlateKeyEnabled('O', 'letter', { cursor: 3, isNewEnergy: false, smartDisabled: false, allowSpecial: true }), true)
	})

	await test('3. 省份页与字母数字页对称矩阵构建', () => {
		const baseOpts = {
			cursor: 0,
			isNewEnergy: false,
			smartDisabled: true,
			allowSpecial: true,
			provinceTabText: '省',
			alnumTabText: 'ABC',
			deleteText: '删除'
		}
		const provRows = logic.buildProvinceKeyRows(baseOpts)
		assertEq(provRows.length, 4)
		assertEq(provRows[0].length, 9)
		assertEq(provRows[1].length, 9)
		assertEq(provRows[2].length, 8)
		assertEq(provRows[3].length, 7, '第 4 行应为 [ABC] + 5 省 + [删除]')
		assertEq(provRows[3][0].span, 2)
		assertEq(provRows[3][6].span, 2)

		const alnumRowsWithSpecial = logic.buildAlnumKeyRows({ ...baseOpts, cursor: 6, allowSpecial: true })
		assertEq(alnumRowsWithSpecial.length, 5)
		assertEq(alnumRowsWithSpecial[0].length, 10)
		assertEq(alnumRowsWithSpecial[1].length, 10)
		assertEq(alnumRowsWithSpecial[2].length, 9)
		assertEq(alnumRowsWithSpecial[3].length, 9, '[省] + 7 字母 + [删除]')
		assertEq(alnumRowsWithSpecial[3][0].span, 1.5)
		assertEq(alnumRowsWithSpecial[4].length, 7)
		assert(alnumRowsWithSpecial[4].every((k) => !k.disabled), '普通模式第 7 位特种字全部可用')

		const alnumRowsNoSpecial = logic.buildAlnumKeyRows({ ...baseOpts, cursor: 2, allowSpecial: false })
		assertEq(alnumRowsNoSpecial.length, 4)
	})

	await test('4. 游标定点覆写、顺序追加与退格回删状态机', () => {
		let cur = 0
		let val = ''
		const r1 = logic.applyPlateInputAtCursor(val, cur, '粤', 7)
		val = r1.nextValue
		cur = r1.nextCursor
		assertEq(val, '粤')
		assertEq(cur, 1)

		const r2 = logic.applyPlateInputAtCursor(val, cur, 'B', 7)
		val = r2.nextValue
		cur = r2.nextCursor
		assertEq(val, '粤B')
		assertEq(cur, 2)

		// 定点回改第 1 位省份，不破坏后续内容
		const rEdit = logic.applyPlateInputAtCursor('粤B12345', 0, '沪', 7)
		assertEq(rEdit.nextValue, '沪B12345')
		assertEq(rEdit.nextCursor, 1)

		// 新能源第 8 位追加
		const rEv = logic.applyPlateInputAtCursor('粤BD1234', 7, '5', 8)
		assertEq(rEv.nextValue, '粤BD12345')
		assertEq(rEv.nextCursor, 7)

		// 退格删除
		const d1 = logic.applyPlateDeleteAtCursor('粤BD12345', 7, 8)
		assertEq(d1.nextValue, '粤BD1234')
		assertEq(d1.nextCursor, 7)
		const dEmpty = logic.applyPlateDeleteAtCursor('', 0, 7)
		assertEq(dEmpty.changed, false)
		assertEq(dEmpty.nextCursor, 0)
	})

	await test('5. 国标机动车辆号牌合法性校验与车型识别', () => {
		const ord = logic.validatePlateNumber('粤B88888')
		assertEq(ord.valid, true)
		assertEq(ord.plateType, 'ordinary')
		assertEq(ord.isNewEnergy, false)
		assertEq(ord.formatted, '粤B·88888')

		const evSmall = logic.validatePlateNumber('京AD12345')
		assertEq(evSmall.valid, true)
		assertEq(evSmall.plateType, 'new-energy')
		assertEq(evSmall.isNewEnergy, true)

		const evLarge = logic.validatePlateNumber('沪A12345F')
		assertEq(evLarge.valid, true)
		assertEq(evLarge.plateType, 'new-energy')

		const evExpand = logic.validatePlateNumber('粤BFK1234')
		assertEq(evExpand.valid, true)
		assertEq(evExpand.plateType, 'new-energy')

		const spec = logic.validatePlateNumber('粤Z1234港')
		assertEq(spec.valid, true)
		assertEq(spec.plateType, 'special')
		assertEq(logic.validatePlateNumber('粤Z1234港', { allowSpecial: false }).valid, false)

		// 异常用例严格拦截
		assertEq(logic.validatePlateNumber('粤I12345').valid, false, '第 2 位禁止 I')
		assertEq(logic.validatePlateNumber('粤B1234O').valid, false, '禁止 O')
		assertEq(logic.validatePlateNumber('粤112345').valid, false, '第 2 位不可为数字')
		assertEq(logic.validatePlateNumber('粤B1234').valid, false, '不足 7 位无效')
		assertEq(logic.validatePlateNumber('粤B123456').valid, false, '8 位纯数字不符合新能源号段')
		assertEq(logic.validatePlateNumber('粤BD1234警').valid, false, '8 位新能源不可含特种汉字')
		assertEq(logic.validatePlateNumber('京AD12345', { allowNewEnergy: false }).valid, false)

		// 宽松模式放行 I / O
		assertEq(logic.validatePlateNumber('粤IO12345', { strict: false }).valid, true)
	})

	await test('6. 蒸汽模式样式规范、深色 hover-class 顺序与全站注册校验', () => {
		const scss = stripCssComments(readFileSync(join(root, 'uni_modules/vapor-ui/components/vp-plate-keyboard/index.scss'), 'utf8'))
		const uvue = readFileSync(join(root, 'uni_modules/vapor-ui/components/vp-plate-keyboard/vp-plate-keyboard.uvue'), 'utf8')
		const demoStyle = extractStyleBlock(readFileSync(join(root, 'demo/components/demo-plate-keyboard.uvue'), 'utf8'))

		for (const [label, content] of [
			['vp-plate-keyboard/index.scss', scss],
			['demo-plate-keyboard.uvue <style>', demoStyle]
		]) {
			assert(content.trim() !== '', `${label} 样式不得为空`)
			assert(!/:\s*(active|hover|first-child|last-child|nth-child)/.test(content), `${label} 不得包含伪类选择器`)
			assert(!/::(before|after|placeholder)/.test(content), `${label} 不得包含伪元素选择器`)
			assert(!/\s>\s/.test(content), `${label} 不得包含子代选择器`)
			assert(!/(row-gap|column-gap)\s*:/.test(content), `${label} 不得使用 App 蒸汽模式不支持的 row-gap/column-gap`)
			assert(!/(min|max)-(width|height)\s*:\s*[\d.]+%/.test(content), `${label} 禁止对 min/max 宽高使用百分比`)
			assert(!/calc\s*\(/.test(content), `${label} 禁止使用 calc()`)
		}

		// 深色按压态顶层类必须位于 @media (prefers-color-scheme: dark) 之后
		const darkMediaIdx = scss.lastIndexOf('@media (prefers-color-scheme: dark)')
		const darkHoverIdx = scss.indexOf('.vp-plate-keyboard__key--pressing-dark')
		assert(darkMediaIdx >= 0 && darkHoverIdx > darkMediaIdx, '深色按压顶层类必须置于 @media (prefers-color-scheme: dark) 之后')
		assert(uvue.includes('useDarkMode'), '组件须通过 useDarkMode() 动态绑定深色 hover-class')
		assert(uvue.includes('#ifdef MP'), '须包含小程序端定时器调度保护')
		assert(uvue.includes('vp-plate-keyboard__slot--ev-ready'), '已开启未聚焦的新能源第 8 格须使用实线态区分未开启虚线态')
		assert(uvue.includes('res.changed && res.nextValue.length == maxLength.value'), 'autoFinish 须在值实际变化时才派发 finish')

		const pagesJson = readFileSync(join(root, 'pages.json'), 'utf8')
		const catalog = readFileSync(join(root, 'utils/demo-catalog.ts'), 'utf8')
		const pageMeta = readFileSync(join(root, 'page-meta.json'), 'utf8')
		const aiList = readFileSync(join(root, 'ai-packages/component-query/apis/list-components.js'), 'utf8')
		const vpConfig = readFileSync(join(root, 'docs/.vitepress/config.mts'), 'utf8')

		assert(existsSync(join(root, 'docs/components/plate-keyboard.md')), '缺少文档 docs/components/plate-keyboard.md')
		assert(existsSync(join(root, 'demo/components/demo-plate-keyboard.uvue')), '缺少演示 demo/components/demo-plate-keyboard.uvue')
		assert(existsSync(join(root, 'pages/component/plate-keyboard/plate-keyboard.uvue')), '缺少页面 pages/component/plate-keyboard/plate-keyboard.uvue')
		assert(pagesJson.includes('pages/component/plate-keyboard/plate-keyboard'), 'pages.json 未注册 plate-keyboard 页面')
		assert(catalog.includes("codeName: 'vp-plate-keyboard'"), 'demo-catalog.ts 未注册 vp-plate-keyboard')
		assert(pageMeta.includes('pages/component/plate-keyboard/plate-keyboard'), 'page-meta.json 未注册 plate-keyboard 页面')
		assert(aiList.includes("name: 'vp-plate-keyboard'"), 'list-components.js 未注册 vp-plate-keyboard')
		assert(vpConfig.includes("link: '/components/plate-keyboard'"), 'docs/.vitepress/config.mts 未配置 plate-keyboard 导航')
	})

	console.log(`\n[verify-plate-keyboard] 完成：${passed} 通过，${failed} 失败`)
	if (failed > 0) {
		for (const f of failures) {
			console.error('  FAIL:', f.name, '->', f.message)
		}
		process.exit(1)
	}
}

run()
