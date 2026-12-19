#!/usr/bin/env node
/**
 * vp-slider 纯函数核心逻辑回归测试
 *
 *   node tools/verify-slider.mjs
 *
 * 借助 docs/node_modules 中的 esbuild 把 slider-logic.ts 打入临时 bundle，
 * 覆盖边界归一化、小数精度与步长对齐、非整除上限吸附、单值/区间归一化、
 * 水平/垂直坐标转换、双滑块最近手柄选取与交叉排序、步长间断点生成及刻度标注解析。
 */

import { createRequire } from 'node:module'
import { mkdtempSync, existsSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-slider] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-slider-test-'))
const cleanupOutDir = () => {
	try {
		rmSync(outDir, { recursive: true, force: true })
	} catch {}
}
process.on('exit', cleanupOutDir)

const entryCode = `
export * as slider from './uni_modules/vapor-ui/components/vp-slider/slider-logic.ts'
`
const outFile = join(outDir, 'slider_bundle.cjs')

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

const { slider } = require(outFile)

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

// ==================== 边界归一化与小数精度 ====================

test('边界归一化：常规、倒置 min>max、非法值与负/零步长', () => {
	assertEq(slider.normalizeSliderBounds(0, 100, 1), { min: 0, max: 100, step: 1, precision: 0 })
	assertEq(slider.normalizeSliderBounds(100, 20, 5), { min: 20, max: 100, step: 5, precision: 0 }, '倒置边界应自动交换')
	assertEq(slider.normalizeSliderBounds(NaN, Infinity, -2), { min: 0, max: 100, step: 1, precision: 0 })
	assertEq(slider.normalizeSliderBounds(0, 1, 0), { min: 0, max: 1, step: 1, precision: 0 }, 'step=0 回退为 1')
	assertEq(slider.normalizeSliderBounds(-1.5, 2.5, 0.25), { min: -1.5, max: 2.5, step: 0.25, precision: 2 })
	assertEq(slider.decimalPlacesOf(1e-5), 5)
})

test('步长对齐与 IEEE-754 浮点尾差消除', () => {
	const b = slider.normalizeSliderBounds(0, 1, 0.1)
	assertEq(slider.snapSliderValue(0.30000000000000004, b), 0.3)
	assertEq(slider.snapSliderValue(0.14, b), 0.1)
	assertEq(slider.snapSliderValue(0.16, b), 0.2)
	assertEq(slider.snapSliderValue(-5, b), 0)
	assertEq(slider.snapSliderValue(5, b), 1)

	const neg = slider.normalizeSliderBounds(-1, 1, 0.5)
	const zeroVal = slider.snapSliderValue(-0.1, neg)
	assert(Object.is(zeroVal, 0), '应消除 -0')
})

test('非整除区间在靠近上限时吸附到精确 max', () => {
	const b = slider.normalizeSliderBounds(0, 10, 3)
	assertEq(slider.snapSliderValue(8.8, b), 9)
	assertEq(slider.snapSliderValue(9.6, b), 10, '超过中点靠近 max 应吸附到 10')
	assertEq(slider.snapSliderValue(10, b), 10)
	assertEq(slider.snapSliderValue(9.3, b), 9, '更靠近 9 时留在 9')
})

test('零跨度区间（min === max）稳定返回 min 与比例 0', () => {
	const b = slider.normalizeSliderBounds(50, 50, 1)
	assertEq(slider.snapSliderValue(80, b), 50)
	assertEq(slider.valueToRatio(50, b), 0)
	assertEq(slider.ratioToValue(0.8, b), 50)
})

// ==================== 单值与区间归一化 ====================

test('单值与区间绑定值归一化', () => {
	const b = slider.normalizeSliderBounds(0, 100, 5)
	assertEq(slider.normalizeSliderValue(23, b, false), 25)
	assertEq(slider.normalizeSliderValue(undefined, b, false), 0)
	assertEq(slider.normalizeSliderValue([30, 80], b, false), 30, '单滑块收到数组时取首项')

	assertEq(slider.normalizeSliderValue([80, 20], b, true), [20, 80], '倒序区间自动升序排列')
	assertEq(slider.normalizeSliderValue([12, 98], b, true), [10, 100])
	assertEq(slider.normalizeSliderValue(40, b, true), [0, 40], '区间模式收到标量退化为 [min, val]')
	assertEq(slider.normalizeSliderValue(undefined, b, true), [0, 0])
})

// ==================== 坐标与比例转换 ====================

test('水平与垂直坐标转比例', () => {
	// 水平：left=100, width=200
	assertEq(slider.coordToRatio(100, 100, 200, false), 0)
	assertEq(slider.coordToRatio(200, 100, 200, false), 0.5)
	assertEq(slider.coordToRatio(300, 100, 200, false), 1)
	assertEq(slider.coordToRatio(50, 100, 200, false), 0, '超出左边界收敛到 0')
	assertEq(slider.coordToRatio(360, 100, 200, false), 1, '超出右边界收敛到 1')

	// 垂直：top=50, height=200（底部 250 为 0，顶部 50 为 1）
	assertEq(slider.coordToRatio(250, 50, 200, true), 0)
	assertEq(slider.coordToRatio(150, 50, 200, true), 0.5)
	assertEq(slider.coordToRatio(50, 50, 200, true), 1)
	assertEq(slider.coordToRatio(300, 50, 200, true), 0)
	assertEq(slider.coordToRatio(10, 50, 200, true), 1)
	assertEq(slider.coordToRatio(100, 50, 0, false), 0, 'railSize=0 安全返回 0')
})

// ==================== 区间双滑块最近手柄选取与交叉拖动 ====================

test('区间双滑块：最近手柄选取与重叠解耦', () => {
	assertEq(slider.pickActiveThumbIndex(0.15, 0.2, 0.8), 0)
	assertEq(slider.pickActiveThumbIndex(0.7, 0.2, 0.8), 1)
	// 重叠在 0.5：点右侧选 1，点左侧选 0
	assertEq(slider.pickActiveThumbIndex(0.6, 0.5, 0.5), 1)
	assertEq(slider.pickActiveThumbIndex(0.4, 0.5, 0.5), 0)
	// 重叠在 0：点右侧选 1，避免卡死在左端
	assertEq(slider.pickActiveThumbIndex(0.2, 0, 0), 1)
	// 重叠在 1：点左侧选 0，避免卡死在右端
	assertEq(slider.pickActiveThumbIndex(0.8, 1, 1), 0)
})

test('区间双滑块：交叉拖过另一手柄自动翻转顺序并切换激活下标', () => {
	// 初始 [20, 80]，抓左手柄（anchor=80）向右拖到 90 → [80, 90] 且激活下标切换为 1
	assertEq(slider.applyRangeThumbMove(80, 90, 0), { range: [80, 90], activeIndex: 1 })
	// 抓右手柄（anchor=20）向左拖到 10 → [10, 20] 且激活下标切换为 0
	assertEq(slider.applyRangeThumbMove(20, 10, 1), { range: [10, 20], activeIndex: 0 })
	// 与锚点重合时保留首选下标
	assertEq(slider.applyRangeThumbMove(50, 50, 1), { range: [50, 50], activeIndex: 1 })
	assertEq(slider.applyRangeThumbMove(50, 50, 0), { range: [50, 50], activeIndex: 0 })
})

// ==================== 步长间断点与上限保护 ====================

test('步长间断点生成与 MAX_SLIDER_STOPS 保护', () => {
	const b = slider.normalizeSliderBounds(0, 100, 25)
	const stopsSingle = slider.buildSliderStops(b, [0, 50], false)
	assertEq(stopsSingle.length, 3, '0~100 step=25 应有 25/50/75 三个间断点')
	assertEq(stopsSingle.map((s) => [s.value, s.active]), [[25, true], [50, true], [75, false]])

	const stopsRange = slider.buildSliderStops(b, [25, 75], true)
	assertEq(stopsRange.map((s) => [s.value, s.active]), [[25, true], [50, true], [75, true]])

	const huge = slider.normalizeSliderBounds(0, 10000, 1)
	assertEq(slider.buildSliderStops(huge, [0, 100], false), [], '超过 100 个间断点应返回空数组防节点爆炸')
})

// ==================== 刻度标注解析 ====================

test('刻度标注解析：排序、越界过滤、颜色配置与激活态', () => {
	const b = slider.normalizeSliderBounds(0, 100, 1)
	const marks = {
		100: { label: '沸点', color: ' #d0271f ' },
		0: '冰点',
		37: '体温',
		'-10': '越界下限',
		120: '越界上限',
		abc: '非法键',
		50: ''
	}
	const list = slider.buildSliderMarks(marks, b, [20, 60], true)
	assertEq(list.length, 3)
	assertEq(list[0], { value: 0, label: '冰点', color: '', ratio: 0, active: false })
	assertEq(list[1], { value: 37, label: '体温', color: '', ratio: 0.37, active: true })
	assertEq(list[2], { value: 100, label: '沸点', color: '#d0271f', ratio: 1, active: false })
})

// ==================== 气泡策略与格式化 ====================

test('气泡策略归一化与自定义格式化（含异常容错）', () => {
	assertEq(slider.resolveTooltipMode(undefined), 'dragging')
	assertEq(slider.resolveTooltipMode(true), 'dragging')
	assertEq(slider.resolveTooltipMode('dragging'), 'dragging')
	assertEq(slider.resolveTooltipMode(false), 'never')
	assertEq(slider.resolveTooltipMode('never'), 'never')
	assertEq(slider.resolveTooltipMode('always'), 'always')

	assertEq(slider.formatSliderDisplayText(42, false, 0, null), '42')
	assertEq(slider.formatSliderDisplayText(42, false, 0, (v) => v + '%'), '42%')
	assertEq(slider.formatSliderDisplayText([10, 80], true, 0, (v) => '¥' + v), '¥10 - ¥80')
	assertEq(
		slider.formatSliderDisplayText(25, false, 0, () => {
			throw new Error('boom')
		}),
		'25',
		'formatter 抛错应优雅回退原始值字符串'
	)
})

test('相等性判定与浅拷贝隔离', () => {
	assert(slider.isSameSliderValue(10, 10))
	assert(!slider.isSameSliderValue(10, 20))
	assert(slider.isSameSliderValue([10, 50], [10, 50]))
	assert(!slider.isSameSliderValue([10, 50], [10, 60]))
	assert(!slider.isSameSliderValue(10, [10, 10]))

	const orig = [10, 50]
	const copy = slider.cloneSliderValue(orig)
	assertEq(copy, [10, 50])
	copy[0] = 99
	assertEq(orig, [10, 50], '修改拷贝不应污染原数组')
})

test('index.scss 蒸汽模式规范守卫：无关系选择器/伪类、无禁用百分比、包含深色模式与 overflow 放行', () => {
	const scss = readFileSync(
		join(root, 'uni_modules/vapor-ui/components/vp-slider/index.scss'),
		'utf8'
	)
	const stripped = scss.replace(/\/\*[\s\S]*?\*\//g, '')
	assert(!/\.vp-slider[^\n{]*\s[>+~]\s/.test(stripped), '不应存在关系选择器 > / + / ~')
	assert(!/\.vp-slider[A-Za-z0-9_-]*\s+\.vp-slider/.test(stripped), '不应存在后代选择器')
	assert(!/:(active|hover|before|after|first-child|nth-child)/.test(stripped), '不应存在蒸汽模式不支持的伪类/伪元素')
	assert(!/(min|max)-(width|height)\s*:[^;]*%/.test(stripped), 'App 端 min/max 宽高不支持百分比')
	assert(!/(font-size|line-height|border-width|box-shadow)\s*:[^;]*%/.test(stripped), 'App 端仅支持 <length> 的属性不能写百分比')
	assert(!/\bcalc\s*\(/.test(stripped), '组件样式约定不使用 calc()')
	assert(!/\bgap\s*:/.test(stripped), '组件内部间距统一用 margin/padding 以兼容低版本编译器')
	assert(stripped.includes('overflow: visible'), '滑块与气泡容器必须显式放行 overflow: visible')
	assert(stripped.includes('@media (prefers-color-scheme: dark)'), '应包含深色模式适配')
})

console.log(`[verify-slider] 通过 ${passed} 项，失败 ${failed} 项`)
if (failed > 0) {
	for (const f of failures) {
		console.error(`  ❌ ${f.name}: ${f.message}`)
	}
	process.exit(1)
}
