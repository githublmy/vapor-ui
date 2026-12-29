#!/usr/bin/env node
/**
 * vp-transition 过渡动画容器纯逻辑、状态机样式与蒸汽模式规范回归测试
 *
 *   node tools/verify-transition.mjs
 */

import { createRequire } from 'node:module'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esbuildEntry = join(root, 'docs/node_modules/esbuild/lib/main.js')

if (!existsSync(esbuildEntry)) {
	console.error('[verify-transition] 找不到 ' + esbuildEntry + '，请先在 docs 目录执行 npm install')
	process.exit(1)
}

const require = createRequire(import.meta.url)
const esbuild = require(esbuildEntry)
const outDir = mkdtempSync(join(tmpdir(), 'vapor-transition-test-'))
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

const logic = loadModule('uni_modules/vapor-ui/components/vp-transition/transition-logic.ts')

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
	console.log('\n[verify-transition] 开始回归测试...')

	await test('1. 时长、延迟、缓动曲线、位移距离、原点与附加样式归一化', () => {
		const durNum = logic.resolveTransitionDuration(320)
		assertEq(durNum.enter, 320)
		assertEq(durNum.leave, 320)

		const durZero = logic.resolveTransitionDuration(0)
		assertEq(durZero.enter, 0)
		assertEq(durZero.leave, 0)

		const durObj = logic.resolveTransitionDuration({ enter: 400.9, leave: -10 })
		assertEq(durObj.enter, 400)
		assertEq(durObj.leave, logic.DEFAULT_TRANSITION_DURATION, '负数应回退默认时长')

		const durInvalid = logic.resolveTransitionDuration(Number.NaN)
		assertEq(durInvalid.enter, logic.DEFAULT_TRANSITION_DURATION)

		const delayObj = logic.resolveTransitionDelay({ enter: 120, leave: 40 })
		assertEq(delayObj.enter, 120)
		assertEq(delayObj.leave, 40)
		assertEq(logic.resolveTransitionDelay(-50).enter, 0)

		const easeDefault = logic.resolveTransitionTimingPair('', false)
		assertEq(easeDefault.enter, logic.DEFAULT_TRANSITION_EASE)
		assertEq(easeDefault.leave, logic.DEFAULT_TRANSITION_EASE)

		const easeBounce = logic.resolveTransitionTimingPair('', true)
		assertEq(easeBounce.enter, logic.SPRING_TRANSITION_EASE, 'bounce 入场默认使用弹性曲线')
		assertEq(easeBounce.leave, logic.DEFAULT_TRANSITION_EASE, 'bounce 退场默认平滑曲线')

		const easeAlias = logic.resolveTransitionTimingPair({ enter: 'spring', leave: 'snappy' }, false)
		assertEq(easeAlias.enter, logic.SPRING_TRANSITION_EASE)
		assertEq(easeAlias.leave, logic.SNAPPY_TRANSITION_EASE)

		assertEq(
			logic.resolveSingleTimingFunction('cubic-bezier(0.25, 0.1, 0.25, 1)', 'ease'),
			'cubic-bezier(0.25, 0.1, 0.25, 1)'
		)
		assertEq(
			logic.resolveSingleTimingFunction('cubic-bezier(1.5, 0, 0.5, 1)', 'ease'),
			'ease',
			'x1 越界 [0,1] 应回退默认值'
		)
		assertEq(
			logic.resolveSingleTimingFunction('ease; background:red', 'ease'),
			'ease',
			'含分号注入字符串应被拦截'
		)

		assertEq(logic.resolveTransitionDistance(28), '28px')
		assertEq(logic.resolveTransitionDistance('40rpx'), '40rpx')
		assertEq(logic.resolveTransitionDistance('30%'), '30%')
		assertEq(logic.resolveTransitionDistance(0), logic.DEFAULT_TRANSITION_DISTANCE)
		assertEq(logic.resolveTransitionDistance(-12), logic.DEFAULT_TRANSITION_DISTANCE)
		assertEq(logic.resolveTransitionDistance('calc(10px + 5px)'), logic.DEFAULT_TRANSITION_DISTANCE)

		assertEq(logic.resolveTransitionOrigin('top right'), 'top right')
		assertEq(logic.resolveTransitionOrigin('50% 0%'), '50% 0%')
		assertEq(logic.resolveTransitionOrigin('0 12px'), '0px 12px')
		assertEq(logic.resolveTransitionOrigin('top; color:red'), '', '非法 origin 注入应返回空串')
		assertEq(logic.resolveTransitionOrigin('top left center'), '', '超过 2 项的 origin 应拦截')

		assertEq(logic.normalizeCustomStyle('position:fixed;z-index:9200'), 'position:fixed;z-index:9200;')
		assertEq(logic.normalizeCustomStyle('width:100%;'), 'width:100%;')
		assertEq(logic.normalizeCustomStyle('   '), '')
	})

	await test('2. 12 种内置预设、数组组合与同构 transform 序列解析', () => {
		assertEq(logic.TRANSITION_PRESET_NAMES.length, 12, '内置预设应完整包含 12 种')

		const fade = logic.resolveTransitionSpec('fade')
		assertEq(fade.isCustom, false)
		assertEq(fade.hasOpacity, true)
		assertEq(fade.hasTransform, false)
		assertEq(fade.properties, 'opacity')

		const fadeUp = logic.resolveTransitionSpec('fade-up', '32rpx')
		assertEq(fadeUp.hasOpacity, true)
		assertEq(fadeUp.fromTransform, 'translateY(32rpx)')
		assertEq(fadeUp.toTransform, 'translateY(0rpx)', '同单位恒等值确保原生平稳插值')
		assertEq(fadeUp.properties, 'opacity, transform')

		const fadeDown = logic.resolveTransitionSpec('fade-down', 24)
		assertEq(fadeDown.fromTransform, 'translateY(-24px)')
		assertEq(fadeDown.toTransform, 'translateY(0px)')

		const fadeLeft = logic.resolveTransitionSpec('fade-left', 16)
		assertEq(fadeLeft.fromTransform, 'translateX(-16px)')
		assertEq(fadeLeft.toTransform, 'translateX(0px)')

		const fadeRight = logic.resolveTransitionSpec('fade-right', '25%')
		assertEq(fadeRight.fromTransform, 'translateX(25%)')
		assertEq(fadeRight.toTransform, 'translateX(0%)')

		const slideUp = logic.resolveTransitionSpec('slide-up')
		assertEq(slideUp.hasOpacity, false)
		assertEq(slideUp.fromTransform, 'translateY(100%)')
		assertEq(slideUp.toTransform, 'translateY(0%)')
		assertEq(slideUp.properties, 'transform')

		const slideLeft = logic.resolveTransitionSpec('slide-left')
		assertEq(slideLeft.fromTransform, 'translateX(-100%)')
		assertEq(slideLeft.toTransform, 'translateX(0%)')

		const zoom = logic.resolveTransitionSpec('zoom')
		assertEq(zoom.hasOpacity, true)
		assertEq(zoom.fromTransform, 'scale(0.86)')
		assertEq(zoom.toTransform, 'scale(1)')

		const zoomOut = logic.resolveTransitionSpec('zoom-out')
		assertEq(zoomOut.fromTransform, 'scale(1.16)')
		assertEq(zoomOut.toTransform, 'scale(1)')

		const bounce = logic.resolveTransitionSpec('bounce')
		assertEq(bounce.isBounce, true)
		assertEq(bounce.fromTransform, 'scale(0.8)')
		assertEq(bounce.toTransform, 'scale(1)')

		const combo = logic.resolveTransitionSpec(['fade', 'slide-right', 'zoom'])
		assertEq(combo.hasOpacity, true)
		assertEq(combo.fromTransform, 'translateX(100%) scale(0.86)')
		assertEq(combo.toTransform, 'translateX(0%) scale(1)')
		assertEq(combo.properties, 'opacity, transform')

		const custom = logic.resolveTransitionSpec('custom')
		assertEq(custom.isCustom, true)
		assertEq(custom.properties, 'all')

		const fallback = logic.resolveTransitionSpec('unknown-preset')
		assertEq(fallback.isCustom, false)
		assertEq(fallback.hasOpacity, true)
		assertEq(fallback.hasTransform, false)
	})

	await test('3. 6 阶段类名组装与自定义外部类名精确挂载', () => {
		const baseOpts = {
			customClass: 'host-box',
			enterClass: 'c-enter',
			enterActiveClass: 'c-enter-active',
			enterToClass: 'c-enter-to',
			leaveClass: 'c-leave',
			leaveActiveClass: 'c-leave-active',
			leaveToClass: 'c-leave-to'
		}

		const clsHidden = logic.buildTransitionClasses({ ...baseOpts, phase: 'hidden', display: false })
		assert(clsHidden.includes('vp-transition--hidden') && clsHidden.includes('host-box'))
		assert(!clsHidden.includes('c-enter') && !clsHidden.includes('c-leave-to'))

		const clsEnterFrom = logic.buildTransitionClasses({ ...baseOpts, phase: 'enter-from', display: true })
		assert(clsEnterFrom.includes('c-enter') && clsEnterFrom.includes('vp-transition--leaving'))
		assert(!clsEnterFrom.includes('c-enter-active'))

		const clsEnterActive = logic.buildTransitionClasses({ ...baseOpts, phase: 'enter-active', display: true })
		assert(clsEnterActive.includes('c-enter-active') && clsEnterActive.includes('c-enter-to'))
		assert(!clsEnterActive.includes('vp-transition--leaving') && !clsEnterActive.includes('vp-transition--hidden'))

		const clsEntered = logic.buildTransitionClasses({ ...baseOpts, phase: 'entered', display: true })
		assertEq(clsEntered, 'host-box', 'entered 稳态应移除全部过渡过程类')

		const clsLeaveFrom = logic.buildTransitionClasses({ ...baseOpts, phase: 'leave-from', display: true })
		assert(clsLeaveFrom.includes('c-leave') && clsLeaveFrom.includes('vp-transition--leaving'))

		const clsLeaveActive = logic.buildTransitionClasses({ ...baseOpts, phase: 'leave-active', display: true })
		assert(clsLeaveActive.includes('c-leave-active') && clsLeaveActive.includes('c-leave-to') && clsLeaveActive.includes('vp-transition--leaving'))
	})

	await test('4. 内置与自定义模式下各阶段内联样式防闪烁与复位校验', () => {
		const spec = logic.resolveTransitionSpec(['fade-up', 'zoom'], 24)
		const common = {
			spec,
			enterDuration: 300,
			leaveDuration: 180,
			enterDelay: 60,
			leaveDelay: 20,
			enterTiming: logic.DEFAULT_TRANSITION_EASE,
			leaveTiming: logic.SNAPPY_TRANSITION_EASE,
			origin: 'top right',
			resetOrigin: false,
			customStyle: 'z-index:9100',
			hasCustomEnterActive: false,
			hasCustomLeaveActive: false
		}

		const sEnterFrom = logic.buildTransitionStyle({ ...common, phase: 'enter-from' })
		assert(sEnterFrom.startsWith('z-index:9100;transform-origin:top right;'))
		assert(sEnterFrom.includes('opacity:0;transform:translateY(24px) scale(0.86);'))
		assert(sEnterFrom.includes('transition-duration:0ms;transition-delay:0ms;'), '首帧必须 0ms 瞬时落位')

		const sEnterActive = logic.buildTransitionStyle({ ...common, phase: 'enter-active' })
		assert(sEnterActive.includes('opacity:1;transform:translateY(0px) scale(1);'))
		assert(sEnterActive.includes('transition-duration:300ms;'))
		assert(sEnterActive.includes('transition-delay:60ms;'))

		const sEntered = logic.buildTransitionStyle({ ...common, phase: 'entered', origin: '', resetOrigin: true })
		assert(sEntered.includes('transform-origin:50% 50%;'), '清空 origin 时须显式回写默认值避免 App 残留')
		assert(sEntered.includes('opacity:1;transform:none;'), 'entered 稳态须清 transform 避免影响内部 fixed 定位')

		const sLeaveFrom = logic.buildTransitionStyle({ ...common, phase: 'leave-from' })
		assert(sLeaveFrom.includes('opacity:1;transform:translateY(0px) scale(1);'))
		assert(sLeaveFrom.includes('transition-duration:0ms;'))

		const sLeaveActive = logic.buildTransitionStyle({ ...common, phase: 'leave-active' })
		assert(sLeaveActive.includes('opacity:0;transform:translateY(24px) scale(0.86);'))
		assert(sLeaveActive.includes('transition-duration:180ms;'))
		assert(sLeaveActive.includes('transition-delay:20ms;'))

		// custom 模式：不覆盖 opacity/transform；传了 enterActiveClass/leaveActiveClass 时各阶段均不得写内联 0ms 覆盖外部类名
		const customSpec = logic.resolveTransitionSpec('custom')
		const sCustomWithClass = logic.buildTransitionStyle({
			...common,
			spec: customSpec,
			phase: 'enter-active',
			hasCustomEnterActive: true,
			hasCustomLeaveActive: true
		})
		assert(!sCustomWithClass.includes('opacity:') && !sCustomWithClass.includes('transform:'), 'custom 模式不得内联覆盖 opacity/transform')
		assert(!sCustomWithClass.includes('transition-duration:300ms'), '存在 enterActiveClass 时不得内联覆盖其时长')

		for (const idlePhase of ['hidden', 'enter-from', 'entered', 'leave-from']) {
			const sIdle = logic.buildTransitionStyle({
				...common,
				spec: customSpec,
				phase: idlePhase,
				hasCustomEnterActive: true,
				hasCustomLeaveActive: true
			})
			assert(!sIdle.includes('transition-duration:'), `custom 使用外部 active 类时 ${idlePhase} 阶段不得写内联 transition-duration:0ms`)
		}

		const sCustomNoActiveClass = logic.buildTransitionStyle({
			...common,
			spec: customSpec,
			phase: 'enter-active',
			hasCustomEnterActive: false,
			hasCustomLeaveActive: false
		})
		assert(sCustomNoActiveClass.includes('transition-duration:300ms;'), '未传 enterActiveClass 时应自动补全过渡时长')
	})

	await test('5. 蒸汽模式 SCSS / UVUE 规范与跨端边界静态检查', () => {
		const scss = stripCssComments(readFileSync(join(root, 'uni_modules/vapor-ui/components/vp-transition/index.scss'), 'utf8'))
		const uvue = readFileSync(join(root, 'uni_modules/vapor-ui/components/vp-transition/vp-transition.uvue'), 'utf8')
		const demoStyle = extractStyleBlock(readFileSync(join(root, 'demo/components/demo-transition.uvue'), 'utf8'))
		const probeStyle = extractStyleBlock(readFileSync(join(root, 'demo/components/demo-transition-probe.uvue'), 'utf8'))

		for (const [label, content] of [
			['vp-transition/index.scss', scss],
			['demo-transition.uvue <style>', demoStyle],
			['demo-transition-probe.uvue <style>', probeStyle]
		]) {
			assert(content.trim() !== '', `${label} 样式内容不得为空`)
			assert(!/:\s*(active|hover|first-child|last-child|nth-child)/.test(content), `${label} 不得包含伪类选择器`)
			assert(!/::(before|after|placeholder)/.test(content), `${label} 不得包含伪元素选择器`)
			assert(!/\s>\s/.test(content), `${label} 不得包含子代选择器`)
			assert(!/(row-gap|column-gap)\s*:/.test(content), `${label} 不得使用 App 蒸汽模式不支持的 row-gap/column-gap`)
			assert(!/(min|max)-(width|height)\s*:\s*[\d.]+%/.test(content), `${label} 禁止对 min/max 宽高使用百分比`)
			assert(!/calc\s*\(/.test(content), `${label} 禁止使用 calc()`)
		}

		assert(scss.includes('flex-direction: column'), 'vp-transition 根节点须显式声明 flex-direction')
		for (const cls of [
			'custom-class',
			'enter-class',
			'enter-active-class',
			'enter-to-class',
			'leave-class',
			'leave-active-class',
			'leave-to-class'
		]) {
			assert(uvue.includes(`'${cls}'`), `vp-transition 必须声明 externalClasses: ${cls}`)
		}
		assert(uvue.includes('#ifdef MP'), '须包含小程序端定时器调度保护')
		assert(uvue.includes('mounted-change'), '须派发 mounted-change 事件以支持小程序严格懒挂载与关闭销毁')
		assert(uvue.includes('onUnmounted'), '须在卸载时清理过渡定时器')
	})

	await test('6. 全站目录、路由、页面元信息与文档注册一致性校验', () => {
		const pagesJson = readFileSync(join(root, 'pages.json'), 'utf8')
		const catalog = readFileSync(join(root, 'utils/demo-catalog.ts'), 'utf8')
		const pageMeta = readFileSync(join(root, 'page-meta.json'), 'utf8')
		const aiList = readFileSync(join(root, 'ai-packages/component-query/apis/list-components.js'), 'utf8')
		const vpConfig = readFileSync(join(root, 'docs/.vitepress/config.mts'), 'utf8')

		assert(existsSync(join(root, 'docs/components/transition.md')), '缺少组件文档 docs/components/transition.md')
		assert(existsSync(join(root, 'demo/components/demo-transition.uvue')), '缺少演示组件 demo/components/demo-transition.uvue')
		assert(existsSync(join(root, 'pages/component/transition/transition.uvue')), '缺少演示页面 pages/component/transition/transition.uvue')
		assert(pagesJson.includes('pages/component/transition/transition'), 'pages.json 未注册 transition 页面')
		assert(catalog.includes("codeName: 'vp-transition'"), 'demo-catalog.ts 未注册 vp-transition')
		assert(pageMeta.includes('pages/component/transition/transition'), 'page-meta.json 未注册 transition 页面')
		assert(aiList.includes("name: 'vp-transition'"), 'list-components.js 未注册 vp-transition')
		assert(vpConfig.includes("link: '/components/transition'"), 'docs/.vitepress/config.mts 未配置 transition 导航')
	})

	console.log(`\n[verify-transition] 完成：${passed} 通过，${failed} 失败`)
	if (failed > 0) {
		for (const f of failures) {
			console.error('  FAIL:', f.name, '->', f.message)
		}
		process.exit(1)
	}
}

run()
