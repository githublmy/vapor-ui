/**
 * vp-captcha 图形字符验证码纯逻辑与 Canvas 2D 绘制引擎
 *
 * 支持：
 *   1. alphanumeric 字符验证码（默认剔除易混淆字符 0/O/o/1/I/l，支持数字/大写/小写/混合/自定义字符集与受控值）；
 *   2. math 算术题验证码（加/减/乘随机出题，结果恒非负且心算友好）；
 *   3. Canvas 2D 高对比度浅/深色自适应绘制（随机旋转、垂直抖动、贝塞尔曲线干扰线与噪点）；
 *   4. 忽略大小写 / 算术数值归一化校验。
 */

import { clampInt, parseLengthToPx, resolveEnum, roundPx } from '../../utils/style'
import type {
	CaptchaChallenge,
	CaptchaCharType,
	CaptchaDifficulty,
	CaptchaGlyphLayout,
	CaptchaMode,
	CaptchaSize,
	CaptchaStatus
} from './types'

export const DEFAULT_CAPTCHA_LENGTH = 4
export const MIN_CAPTCHA_LENGTH = 2
export const MAX_CAPTCHA_LENGTH = 8

/** 清晰字符集（字母数字混合默认剔除 0/O/o/1/I/l 避免误读） */
export const CHARSET_NUMBER = '0123456789'
export const CHARSET_UPPER = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
export const CHARSET_LOWER = 'abcdefghjkmnpqrstuvwxyz'
export const CHARSET_LETTER = CHARSET_UPPER + CHARSET_LOWER
export const CHARSET_MIXED = '23456789' + CHARSET_UPPER + CHARSET_LOWER

const CAPTCHA_MODES : readonly CaptchaMode[] = ['alphanumeric', 'math', 'image']
const CAPTCHA_CHAR_TYPES : readonly CaptchaCharType[] = ['mixed', 'number', 'letter', 'upper', 'lower']
const CAPTCHA_DIFFICULTIES : readonly CaptchaDifficulty[] = ['easy', 'medium', 'hard']
const CAPTCHA_STATUSES : readonly CaptchaStatus[] = ['active', 'loading', 'expired', 'error']
const CAPTCHA_SIZES : readonly CaptchaSize[] = ['small', 'medium', 'large']

const SIZE_TABLE : Record<CaptchaSize, { width : number; height : number }> = {
	small: { width: 92, height: 32 },
	medium: { width: 112, height: 36 },
	large: { width: 132, height: 44 }
}

const LIGHT_CHAR_PALETTE = ['#1e3a8a', '#0f766e', '#9a3412', '#4c1d95', '#9f1239', '#1d4ed8', '#166534']
const DARK_CHAR_PALETTE = ['#93c5fd', '#5eead4', '#fdba74', '#c4b5fd', '#fda4af', '#60a5fa', '#86efac']

const LIGHT_NOISE_PALETTE = [
	'rgba(37, 99, 235, 0.28)',
	'rgba(15, 118, 110, 0.26)',
	'rgba(180, 83, 9, 0.26)',
	'rgba(100, 116, 139, 0.30)'
]
const DARK_NOISE_PALETTE = [
	'rgba(147, 197, 253, 0.30)',
	'rgba(94, 234, 212, 0.26)',
	'rgba(253, 186, 116, 0.26)',
	'rgba(148, 163, 184, 0.30)'
]

export function resolveCaptchaMode(raw : any, src : string = '') : CaptchaMode {
	const mode = resolveEnum<CaptchaMode>(raw, CAPTCHA_MODES, 'alphanumeric')
	// 默认字符模式下传入了服务端图片地址，自动切换为图片模式；显式指定 math 时保持本地算术题
	if (mode == 'alphanumeric' && typeof src == 'string' && src.trim() != '') {
		return 'image'
	}
	return mode
}

export function resolveCaptchaCharType(raw : any) : CaptchaCharType {
	return resolveEnum<CaptchaCharType>(raw, CAPTCHA_CHAR_TYPES, 'mixed')
}

export function resolveCaptchaDifficulty(raw : any) : CaptchaDifficulty {
	return resolveEnum<CaptchaDifficulty>(raw, CAPTCHA_DIFFICULTIES, 'medium')
}

export function resolveCaptchaStatus(raw : any) : CaptchaStatus {
	return resolveEnum<CaptchaStatus>(raw, CAPTCHA_STATUSES, 'active')
}

export function resolveCaptchaSize(raw : any) : CaptchaSize {
	return resolveEnum<CaptchaSize>(raw, CAPTCHA_SIZES, 'medium')
}

export function normalizeCaptchaLength(raw : any) : number {
	return clampInt(raw, MIN_CAPTCHA_LENGTH, MAX_CAPTCHA_LENGTH, DEFAULT_CAPTCHA_LENGTH)
}

export function resolveCaptchaDimensions(
	size : CaptchaSize,
	widthRaw : number | string | null | undefined,
	heightRaw : number | string | null | undefined,
	screenWidth : number = 375
) : { width : number; height : number } {
	const preset = SIZE_TABLE[size] || SIZE_TABLE.medium
	const parsedW = parseLengthToPx(widthRaw, screenWidth, false, true)
	const parsedH = parseLengthToPx(heightRaw, screenWidth, false, true)
	const width = parsedW != null && parsedW >= 60 ? roundPx(Math.min(360, parsedW)) : preset.width
	const height = parsedH != null && parsedH >= 24 ? roundPx(Math.min(160, parsedH)) : preset.height
	return { width, height }
}

export function resolveCaptchaCharset(charType : CaptchaCharType, customCharset? : string) : string {
	const clean = typeof customCharset == 'string' ? customCharset.replace(/\s+/g, '') : ''
	if (clean.length > 0) {
		return clean
	}
	if (charType == 'number') return CHARSET_NUMBER
	if (charType == 'upper') return CHARSET_UPPER
	if (charType == 'lower') return CHARSET_LOWER
	if (charType == 'letter') return CHARSET_LETTER
	return CHARSET_MIXED
}

export type DifficultySpec = {
	lines : number
	dots : number
	maxAngle : number
}

export function resolveDifficultySpec(
	difficulty : CaptchaDifficulty,
	overrideLines? : number | null,
	overrideDots? : number | null
) : DifficultySpec {
	let base : DifficultySpec = { lines: 4, dots: 34, maxAngle: 0.34 }
	if (difficulty == 'easy') {
		base = { lines: 2, dots: 16, maxAngle: 0.2 }
	} else if (difficulty == 'hard') {
		base = { lines: 6, dots: 54, maxAngle: 0.46 }
	}
	const lines = typeof overrideLines == 'number' && isFinite(overrideLines) && overrideLines >= 0
		? Math.min(20, Math.round(overrideLines))
		: base.lines
	const dots = typeof overrideDots == 'number' && isFinite(overrideDots) && overrideDots >= 0
		? Math.min(150, Math.round(overrideDots))
		: base.dots
	return { lines, dots, maxAngle: base.maxAngle }
}

export type GenerateChallengeOptions = {
	mode : 'alphanumeric' | 'math'
	length? : number
	charType? : CaptchaCharType
	charset? : string
	value? : string
	rng? : () => number
}

/**
 * 生成本地字符或算术题验证码
 */
export function generateCaptchaChallenge(options : GenerateChallengeOptions) : CaptchaChallenge {
	const rand = typeof options.rng == 'function' ? options.rng : Math.random

	if (options.mode == 'math') {
		const opRoll = rand()
		let a = 0
		let b = 0
		let op = '+'
		let result = 0

		if (opRoll < 0.45) {
			op = '+'
			a = 1 + Math.floor(rand() * 19)
			b = 1 + Math.floor(rand() * 19)
			result = a + b
		} else if (opRoll < 0.8) {
			op = '-'
			a = 3 + Math.floor(rand() * 18)
			b = 1 + Math.floor(rand() * a)
			result = a - b
		} else {
			op = '×'
			a = 2 + Math.floor(rand() * 8)
			b = 2 + Math.floor(rand() * 8)
			result = a * b
		}

		const displayText = `${a}${op}${b}=?`
		// 按单字符拆分，确保两位数运算题在窄画布下逐字均匀排布、绝不贴边裁切
		const chars : string[] = Array.from(displayText)
		return {
			mode: 'math',
			displayText,
			answer: String(result),
			chars
		}
	}

	const fixed = typeof options.value == 'string' ? options.value.trim() : ''
	if (fixed != '') {
		const chars = Array.from(fixed)
		return {
			mode: 'alphanumeric',
			displayText: fixed,
			answer: fixed,
			chars
		}
	}

	const len = normalizeCaptchaLength(options.length)
	const charType = resolveCaptchaCharType(options.charType)
	const pool = resolveCaptchaCharset(charType, options.charset)
	const chars : string[] = []
	for (let i = 0; i < len; i++) {
		const idx = Math.floor(rand() * pool.length) % pool.length
		chars.push(pool.charAt(idx))
	}
	const code = chars.join('')
	return {
		mode: 'alphanumeric',
		displayText: code,
		answer: code,
		chars
	}
}

/** 校验用户输入与标准答案是否匹配 */
export function validateCaptchaAnswer(
	input : string | number | null | undefined,
	expected : string,
	options : { mode : CaptchaMode; ignoreCase : boolean }
) : boolean {
	if (options.mode == 'image' || expected == '') {
		return false
	}
	if (input == null) {
		return false
	}
	const cleanInput = String(input).trim()
	const cleanExpected = String(expected).trim()
	if (cleanInput == '' || cleanExpected == '') {
		return false
	}
	if (options.mode == 'math') {
		if (!/^[+-]?\d+$/.test(cleanInput)) {
			return false
		}
		return Number(cleanInput) === Number(cleanExpected)
	}
	if (options.ignoreCase) {
		return cleanInput.toLowerCase() === cleanExpected.toLowerCase()
	}
	return cleanInput === cleanExpected
}

/** 为每个字符计算位置、字号、随机角度与高对比度配色 */
export function buildCaptchaGlyphs(
	chars : string[],
	width : number,
	height : number,
	isDark : boolean,
	maxAngle : number,
	rng? : () => number
) : CaptchaGlyphLayout[] {
	const rand = typeof rng == 'function' ? rng : Math.random
	const list = Array.isArray(chars) && chars.length > 0 ? chars : ['?']
	const palette = isDark ? DARK_CHAR_PALETTE : LIGHT_CHAR_PALETTE
	const padX = Math.max(10, Math.round(width * 0.08))
	const usableW = Math.max(20, width - padX * 2)
	const stepX = usableW / list.length
	const baseFont = Math.max(13, Math.min(Math.round(height * 0.6), Math.round(stepX * 1.12)))
	const maxOffsetY = Math.max(1.5, Math.min(4.5, height * 0.09))

	const glyphs : CaptchaGlyphLayout[] = []
	for (let i = 0; i < list.length; i++) {
		const ch = list[i]
		const isSymbol = ch == '=' || ch == '?' || ch == '+' || ch == '-' || ch == '×'
		const fontScale = isSymbol ? 0.86 : (0.9 + rand() * 0.16)
		const fontSize = Math.max(12, Math.round(baseFont * fontScale))
		// 首尾字符收紧水平随机抖动并钳制在画布安全边距内，杜绝边缘裁切
		const isEdge = i == 0 || i == list.length - 1
		const maxJitterX = isEdge ? Math.min(1.5, stepX * 0.08) : Math.min(3, stepX * 0.14)
		const jitterX = (rand() - 0.5) * 2 * maxJitterX
		const jitterY = (rand() - 0.5) * 2 * maxOffsetY
		const angle = (rand() * 2 - 1) * (isSymbol ? maxAngle * 0.4 : maxAngle)
		const color = palette[Math.floor(rand() * palette.length) % palette.length]
		const halfGlyph = Math.max(6, fontSize * 0.42)
		const rawX = padX + stepX * (i + 0.5) + jitterX
		const safeX = Math.max(halfGlyph + 2, Math.min(width - halfGlyph - 2, rawX))
		glyphs.push({
			char: ch,
			x: roundPx(safeX),
			y: roundPx(height / 2 + jitterY),
			fontSize,
			angle: Math.round(angle * 1000) / 1000,
			color
		})
	}
	return glyphs
}

export type RenderCaptchaOptions = {
	width : number
	height : number
	glyphs : CaptchaGlyphLayout[]
	isDark : boolean
	bgColor : string
	lines : number
	dots : number
	rng? : () => number
}

/**
 * 将图形验证码绘制到 Canvas 2D 上下文
 */
export function renderCaptchaToCanvas(ctx : any, options : RenderCaptchaOptions) : void {
	const { width, height, glyphs, isDark, lines, dots } = options
	const rand = typeof options.rng == 'function' ? options.rng : Math.random
	const defaultBg = isDark ? '#1c2229' : '#f1f5f9'
	const bg = options.bgColor != '' ? options.bgColor : defaultBg
	const noisePalette = isDark ? DARK_NOISE_PALETTE : LIGHT_NOISE_PALETTE

	ctx.clearRect(0, 0, width, height)
	ctx.fillStyle = bg
	ctx.fillRect(0, 0, width, height)

	// 1. 细微背景波浪干扰线（位于文字下方）
	const bgLines = Math.ceil(lines / 2)
	for (let i = 0; i < bgLines; i++) {
		ctx.save()
		ctx.strokeStyle = noisePalette[Math.floor(rand() * noisePalette.length) % noisePalette.length]
		ctx.lineWidth = 1 + rand() * 0.8
		ctx.beginPath()
		ctx.moveTo(rand() * width * 0.25, rand() * height)
		ctx.quadraticCurveTo(
			width * (0.3 + rand() * 0.4),
			rand() * height,
			width * (0.75 + rand() * 0.25),
			rand() * height
		)
		ctx.stroke()
		ctx.restore()
	}

	// 2. 逐字符绘制（居中基准、独立旋转）
	for (let i = 0; i < glyphs.length; i++) {
		const g = glyphs[i]
		ctx.save()
		ctx.translate(g.x, g.y)
		ctx.rotate(g.angle)
		ctx.font = `700 ${g.fontSize}px sans-serif`
		ctx.fillStyle = g.color
		ctx.textAlign = 'center'
		ctx.textBaseline = 'middle'
		ctx.fillText(g.char, 0, 0)
		ctx.restore()
	}

	// 3. 前景干扰线（穿插字符提升 OCR 难度）
	const fgLines = lines - bgLines
	for (let i = 0; i < fgLines; i++) {
		ctx.save()
		ctx.strokeStyle = noisePalette[Math.floor(rand() * noisePalette.length) % noisePalette.length]
		ctx.lineWidth = 1
		ctx.beginPath()
		ctx.moveTo(rand() * width * 0.3, rand() * height)
		ctx.quadraticCurveTo(
			width * (0.25 + rand() * 0.5),
			rand() * height,
			width * (0.7 + rand() * 0.3),
			rand() * height
		)
		ctx.stroke()
		ctx.restore()
	}

	// 4. 干扰噪点
	for (let i = 0; i < dots; i++) {
		ctx.fillStyle = noisePalette[Math.floor(rand() * noisePalette.length) % noisePalette.length]
		ctx.beginPath()
		ctx.arc(rand() * width, rand() * height, 0.9 + rand() * 1.1, 0, Math.PI * 2)
		ctx.fill()
	}
}
