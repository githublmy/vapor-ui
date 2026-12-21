#!/usr/bin/env node
/**
 * vp-steps / vp-step 纯函数核心逻辑与蒸汽模式规范回归测试
 *
 *   node tools/verify-steps.mjs
 *
 * 借助 docs/node_modules 中的 esbuild 把 steps-logic.ts 打入临时 bundle，
 * 覆盖：
 *   1. active 索引归一化与 next / prev / go 导航边界夹紧；
 *   2. 步骤状态自动推导与单项 status 覆盖（wait / process / finish / success / warning / error）；
 *   3. 图标与快捷状态胶囊语义色自动映射；
 *   4. 正序与 reverse 倒序下的视觉首末项计算；
 *   5. 横向/纵向、正序/倒序全组合的连接线显隐、高亮着色与虚线判定；
 *   6. 步骤注册表动态登记、explicitIndex 排序、更新与注销；
 *   7. 模板无重复具名插槽与蒸汽模式 SCSS 静态合规检查。
 */

import { createRequire } from 'node:module'
import { mkdtempSync, existsSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-steps] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-steps-test-'))
const cleanupOutDir = () => {
	try {
		rmSync(outDir, { recursive: true, force: true })
	} catch {}
}
process.on('exit', cleanupOutDir)

const entryCode = `
export * as steps from './uni_modules/vapor-ui/components/vp-steps/steps-logic.ts'
`
const outFile = join(outDir, 'steps_bundle.cjs')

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

const { steps } = require(outFile)

let passed = 0
let failed = 0
const failures = []

function test(name, fn) {
	try {
		fn()
		passed++
	} catch (err) {
		failed++
		failures.push({ name, message: err && err.message ? err.message : String(err) })
	}
}

function assert(cond, msg = 'assertion failed') {
	if (!cond) throw new Error(msg)
}

function assertEq(actual, expected, msg = '') {
	const a = JSON.stringify(actual)
	const e = JSON.stringify(expected)
	if (a !== e) {
		throw new Error(`${msg ? msg + '：' : ''}期望 ${e}，实际 ${a}`)
	}
}

// ==================== 1. active 归一化与导航边界 ====================

test('normalizeStepActive：非法值归一为 0，小数向下取整，负数保留', () => {
	assertEq(steps.normalizeStepActive(0), 0)
	assertEq(steps.normalizeStepActive(2), 2)
	assertEq(steps.normalizeStepActive(2.8), 2)
	assertEq(steps.normalizeStepActive(-1), -1)
	assertEq(steps.normalizeStepActive(NaN), 0)
	assertEq(steps.normalizeStepActive(Infinity), 0)
	assertEq(steps.normalizeStepActive(null), 0)
	assertEq(steps.normalizeStepActive('1'), 0)
})

test('computeNextStep / computePrevStep / computeGoStep：导航上下界精确夹紧', () => {
	// 总步数 4（合法范围 0..4，4 表示全部完成）
	assertEq(steps.computeNextStep(0, 4), 1)
	assertEq(steps.computeNextStep(3, 4), 4)
	assertEq(steps.computeNextStep(4, 4), 4)
	assertEq(steps.computeNextStep(-2, 4), 0)
	assertEq(steps.computeNextStep(0, 0), 0)

	assertEq(steps.computePrevStep(4, 4), 3)
	assertEq(steps.computePrevStep(1, 4), 0)
	assertEq(steps.computePrevStep(0, 4), 0)
	assertEq(steps.computePrevStep(99, 4), 3)

	assertEq(steps.computeGoStep(-3, 4), 0)
	assertEq(steps.computeGoStep(2, 4), 2)
	assertEq(steps.computeGoStep(4, 4), 4)
	assertEq(steps.computeGoStep(9, 4), 4)
	assertEq(steps.computeGoStep(2, 0), 0)
})

// ==================== 2. 步骤状态推导 ====================

test('resolveStepStatus：自动推导与单项 status 覆盖优先级', () => {
	assertEq(steps.resolveStepStatus(0, 1, '', 'process', 'finish'), 'finish')
	assertEq(steps.resolveStepStatus(1, 1, '', 'process', 'finish'), 'process')
	assertEq(steps.resolveStepStatus(2, 1, '', 'process', 'finish'), 'wait')

	// active = total 表示全部完成
	assertEq(steps.resolveStepStatus(3, 4, '', 'process', 'success'), 'success')
	// active = -1 表示全部未开始
	assertEq(steps.resolveStepStatus(0, -1, '', 'process', 'finish'), 'wait')

	// 当前步驳回 / 告警
	assertEq(steps.resolveStepStatus(2, 2, '', 'error', 'success'), 'error')
	assertEq(steps.resolveStepStatus(2, 2, '', 'warning', 'success'), 'warning')

	// 单项显式 status 优先覆盖容器推导
	assertEq(steps.resolveStepStatus(0, 2, 'error', 'process', 'finish'), 'error')
	assertEq(steps.resolveStepStatus(3, 1, 'warning', 'process', 'finish'), 'warning')
	// 非法单项 status 回退到自动推导
	assertEq(steps.resolveStepStatus(1, 1, 'invalid', 'process', 'finish'), 'process')
})

// ==================== 3. 图标与快捷标签类型映射 ====================

test('resolveStepIconName：单项图标 > 状态默认图标 > 空串（回退序号/圆点）', () => {
	const defaults = {
		active: '',
		finish: 'check',
		inactive: '',
		error: 'close',
		warning: 'exclaimination'
	}
	assertEq(steps.resolveStepIconName('wait', 'car', defaults), 'car')
	assertEq(steps.resolveStepIconName('finish', '', defaults), 'check')
	assertEq(steps.resolveStepIconName('success', '', defaults), 'check')
	assertEq(steps.resolveStepIconName('error', '', defaults), 'close')
	assertEq(steps.resolveStepIconName('warning', '', defaults), 'exclaimination')
	assertEq(steps.resolveStepIconName('process', '', defaults), '')
	assertEq(steps.resolveStepIconName('wait', '', defaults), '')
	assertEq(steps.resolveStepIconName('finish', '', { ...defaults, finish: '' }), '')
})

test('resolveStepTagType：快捷胶囊按状态自动映射且支持显式覆盖', () => {
	assertEq(steps.resolveStepTagType('finish', ''), 'success')
	assertEq(steps.resolveStepTagType('success', ''), 'success')
	assertEq(steps.resolveStepTagType('process', ''), 'primary')
	assertEq(steps.resolveStepTagType('warning', ''), 'warning')
	assertEq(steps.resolveStepTagType('error', ''), 'danger')
	assertEq(steps.resolveStepTagType('wait', ''), 'info')
	assertEq(steps.resolveStepTagType('wait', 'primary'), 'primary')
})

// ==================== 4. 视觉位置与全组合连线计算 ====================

test('resolveStepPosition：正序与 reverse 倒序的视觉首末项对称翻转', () => {
	const p0 = steps.resolveStepPosition(0, 3, false)
	assertEq(p0, { index: 0, total: 3, isFirst: true, isLast: false, isVisualFirst: true, isVisualLast: false })

	const p0Rev = steps.resolveStepPosition(0, 3, true)
	assertEq(p0Rev, { index: 0, total: 3, isFirst: true, isLast: false, isVisualFirst: false, isVisualLast: true })

	const p2Rev = steps.resolveStepPosition(2, 3, true)
	assertEq(p2Rev, { index: 2, total: 3, isFirst: false, isLast: true, isVisualFirst: true, isVisualLast: false })
})

test('resolveStepLinesState：横向正序连接线显隐与高亮着色', () => {
	// 3 步：[0: finish, 1: process, 2: wait]
	const s0 = steps.resolveStepLinesState({
		position: steps.resolveStepPosition(0, 3, false),
		direction: 'horizontal',
		reverse: false,
		lineStyle: 'solid',
		currentStatus: 'finish',
		prevStatus: null,
		nextStatus: 'process'
	})
	assertEq(s0.before, { visible: false, active: false, dashed: false })
	assertEq(s0.after, { visible: true, active: true, dashed: false })

	const s1 = steps.resolveStepLinesState({
		position: steps.resolveStepPosition(1, 3, false),
		direction: 'horizontal',
		reverse: false,
		lineStyle: 'solid',
		currentStatus: 'process',
		prevStatus: 'finish',
		nextStatus: 'wait'
	})
	assertEq(s1.before, { visible: true, active: true, dashed: false })
	assertEq(s1.after, { visible: true, active: false, dashed: false })

	const s2 = steps.resolveStepLinesState({
		position: steps.resolveStepPosition(2, 3, false),
		direction: 'horizontal',
		reverse: false,
		lineStyle: 'dashed',
		currentStatus: 'wait',
		prevStatus: 'process',
		nextStatus: null
	})
	assertEq(s2.before, { visible: true, active: false, dashed: true })
	assertEq(s2.after, { visible: false, active: false, dashed: true })
})

test('resolveStepLinesState：纵向正序与倒序（快递最新置顶）连接线精准着色', () => {
	// 场景：[0: 已发货(finish), 1: 运输中(finish), 2: 派送中(process)]
	// 1) 正序：0 下方高亮，1 下方高亮，2 为视觉末项无下方竖线
	const v0 = steps.resolveStepLinesState({
		position: steps.resolveStepPosition(0, 3, false),
		direction: 'vertical',
		reverse: false,
		lineStyle: 'solid',
		currentStatus: 'finish',
		prevStatus: null,
		nextStatus: 'finish'
	})
	assertEq(v0.after, { visible: true, active: true, dashed: false })

	const v2 = steps.resolveStepLinesState({
		position: steps.resolveStepPosition(2, 3, false),
		direction: 'vertical',
		reverse: false,
		lineStyle: 'solid',
		currentStatus: 'process',
		prevStatus: 'finish',
		nextStatus: null
	})
	assertEq(v2.after.visible, false)

	// 2) 倒序（column-reverse，视觉从上到下 2 -> 1 -> 0）：
	// 顶部 index=2（派送中）下方连向 index=1（已完成），边 (1,2) 已走过 -> 高亮！
	const revTop = steps.resolveStepLinesState({
		position: steps.resolveStepPosition(2, 3, true),
		direction: 'vertical',
		reverse: true,
		lineStyle: 'solid',
		currentStatus: 'process',
		prevStatus: 'finish',
		nextStatus: null
	})
	assertEq(revTop.after, { visible: true, active: true, dashed: false })

	// 底部 index=0（已发货）成为视觉末项 -> 无下方竖线！
	const revBottom = steps.resolveStepLinesState({
		position: steps.resolveStepPosition(0, 3, true),
		direction: 'vertical',
		reverse: true,
		lineStyle: 'solid',
		currentStatus: 'finish',
		prevStatus: null,
		nextStatus: 'finish'
	})
	assertEq(revBottom.after.visible, false)
})

// ==================== 5. 步骤注册表 ====================

test('createStepsRegistry：常规顺序与 explicitIndex 头部插入重排', () => {
	const reg = steps.createStepsRegistry()
	reg.register(1, '', false)
	reg.register(2, 'error', false)
	reg.register(3, '', true)

	assertEq(reg.getTotal(), 3)
	assertEq(reg.findIndex(1), 0)
	assertEq(reg.findIndex(2), 1)
	assertEq(reg.getEntryAt(1)?.status, 'error')

	// 注销中间项
	reg.unregister(2)
	assertEq(reg.getTotal(), 2)
	assertEq(reg.findIndex(3), 1)

	// 模拟 items 模式头部插入：新挂载组件 uid 更大但 explicitIndex = 0
	const reg2 = steps.createStepsRegistry()
	reg2.register(10, '', false, 1)
	reg2.register(11, '', false, 2)
	reg2.register(12, 'process', false, 0)
	assertEq(reg2.findIndex(12), 0, 'explicitIndex=0 应排在首位')
	assertEq(reg2.findIndex(10), 1)
	assertEq(reg2.findIndex(11), 2)
})

// ==================== 6. 蒸汽模式模板与 SCSS 规范静态巡检 ====================

test('vp-steps / vp-step 模板无重复具名插槽且默认插槽不绑定 :name=', () => {
	const files = [
		join(root, 'uni_modules/vapor-ui/components/vp-steps/vp-steps.uvue'),
		join(root, 'uni_modules/vapor-ui/components/vp-step/vp-step.uvue')
	]
	for (const file of files) {
		const content = readFileSync(file, 'utf8')
		const tplMatch = content.match(/<template>([\s\S]*?)<\/template>/)
		const tpl = (tplMatch ? tplMatch[1] : content).replace(/<!--[\s\S]*?-->/g, '')
		assert(!/<slot\b[^>]*:name\s*=/.test(tpl), `${file} 默认 <slot> 严禁绑定保留属性 :name=`)
		const seen = new Set()
		for (const m of tpl.matchAll(/<slot\b[^>]*\bname\s*=\s*"([^"]+)"/g)) {
			const slotName = m[1]
			assert(!seen.has(slotName), `${file} 存在重复具名插槽 name="${slotName}"，微信小程序不兼容`)
			seen.add(slotName)
		}
	}
})

test('组件 SCSS 符合蒸汽模式约束（无后代/关系选择器、无伪类/伪元素、无非法百分比、无嵌套 var）', () => {
	const files = [
		join(root, 'uni_modules/vapor-ui/components/vp-steps/index.scss'),
		join(root, 'uni_modules/vapor-ui/components/vp-step/index.scss')
	]
	for (const file of files) {
		const content = readFileSync(file, 'utf8')
		const stripped = content.replace(/\/\*[\s\S]*?\*\//g, '')
		assert(!/:\s*(active|hover|first-child|last-child|nth-child|before|after)\b/.test(stripped), `${file} 含非法伪类/伪元素`)
		assert(!/var\([^)]*var\(/.test(stripped), `${file} 含 App 不支持的嵌套 var()`)
		assert(!/(min-height|max-height|min-width|max-width|border-width|font-size|line-height)\s*:\s*[^;]*%/.test(stripped), `${file} 含禁止使用 % 的长度属性`)
		const noInterp = stripped.replace(/#\{[^}]*\}/g, '__INTERP__')
		const headerMatches = noInterp.matchAll(/(?:^|[;}])\s*([^{};]+)\{/g)
		for (const m of headerMatches) {
			const header = m[1].trim()
			if (!header || header.startsWith('@') || header === 'from' || header === 'to') continue
			for (const rawSel of header.split(',')) {
				const sel = rawSel.trim()
				if (!sel) continue
				assert(!/[>~+]/.test(sel), `${file} 含关系选择器: ${sel}`)
				assert(!/\s+/.test(sel), `${file} 含后代选择器: ${sel}`)
			}
		}
	}
})

// ==================== 汇总输出 ====================

if (failed > 0) {
	console.error(`❌ vp-steps 回归测试失败：通过 ${passed}，失败 ${failed}`)
	for (const f of failures) {
		console.error(`  - ${f.name}: ${f.message}`)
	}
	process.exit(1)
} else {
	console.log(`✅ vp-steps 回归测试全部通过（${passed} 项）`)
}
