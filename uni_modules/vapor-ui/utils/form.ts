/**
 * vp-form 表单公共逻辑
 *
 * 参考 uni-app x 官方 uni-forms-x 的职责划分：
 *   - vp-form 持有表单数据（v-model）与规则表，负责字段注册、整表校验与重置；
 *   - vp-form-item 负责字段路径、标签布局与错误展示，并通过 provide 暴露
 *     字段上下文，让插槽里的输入类组件可以主动上报值变化 / 失焦。
 *
 * 与官方实现的差异：
 *   - 不接入 Standard Schema（Valibot / Zod），只实现 DB Schema 风格的 rules；
 *   - 校验规则直接在这里实现，不引入官方 validate.js 的 class 写法；
 *   - 数值 / 布尔格式对「输入框常见的字符串值」更宽松：`18` 与 `'18'` 都可通过
 *     number / int，避免为了校验再把 v-model 的值改类型。
 *
 * 关键约定：
 *   - 表单模型、规则表都是普通对象，字段路径支持 `profile.nickname`、
 *     `users[0].name`、`users.0.name` 与 `['users', 0, 'name']` 四种写法；
 *   - 通道名用字符串而不是 Symbol：uni_modules 插件与宿主工程是两个模块实例，
 *     Symbol 身份不通用；
 *   - 字段的选中态 / 值一律以表单模型为准，表单项不另存业务状态。
 */

import { t } from '../locale/core'

/** 字段路径中的一段：对象属性名或数组下标 */
export type FormPathToken = string | number

/** 字段路径：点号字符串、数组下标字符串或路径数组 */
export type FormPath = string | FormPathToken[]

/** 校验触发时机 */
export type FormTrigger = 'bind' | 'blur' | 'submit'

/** 表单模型，按字段路径读写 */
export type FormModel = any

/** 表单规则表，键为字段路径 */
export type FormRules = any

/** 单条校验规则（DB Schema 风格） */
export type FormRule = {
	required?: boolean
	range?: any[]
	format?: string
	arrayType?: string
	pattern?: string | RegExp
	minimum?: number
	maximum?: number
	exclusiveMinimum?: boolean
	exclusiveMaximum?: boolean
	minLength?: number
	maxLength?: number
	errorMessage?: string
	message?: string
	trigger?: FormTrigger
	validateTrigger?: FormTrigger
	validateExpression?: any
	validateFunction?: any
}

/** 一个字段的规则组：规则数组 + 可选的标签与触发时机 */
export type FormRuleGroup = {
	rules?: FormRule[]
	label?: string
	trigger?: FormTrigger
	validateTrigger?: FormTrigger
}

/** 校验失败项 */
export type FormIssue = {
	key: string
	path: FormPathToken[]
	errorMessage: string
}

/** 表单项向表单注册的字段上下文，同时通过 provide 提供给插槽里的控件 */
export type FormFieldContext = {
	prop: FormPath
	key: string
	getValue: () => any
	setValue: (value: any) => void
	onFieldChange: (value?: any, force?: boolean) => Promise<FormIssue | null>
	onFieldBlur: (value?: any) => Promise<FormIssue | null>
	validate: (trigger?: FormTrigger, force?: boolean, notify?: boolean) => Promise<FormIssue | null>
	clearValidate: () => void
	setError: (issue: FormIssue | null) => void
	getRules: () => FormRule[] | null
	getLabel: () => string
	skipNextChange: () => void
	resetSkipNextChange: () => void
}

/** 表单向下提供的上下文 */
export type FormContext = {
	registerField: (field: FormFieldContext) => void
	unregisterField: (field: FormFieldContext) => void
	registerItem: () => number
	unregisterItem: (itemId: number) => void
	isLastItem: (itemId: number) => boolean
	getFieldValue: (prop: FormPath) => any
	setFieldValue: (prop: FormPath, value: any) => void
	getFieldRules: (prop: FormPath, itemRules?: FormRule[] | null) => FormRuleGroup
	getFieldTrigger: (prop: FormPath, itemTrigger?: string, itemRules?: FormRule[] | null) => FormTrigger
	shouldValidateField: (trigger: FormTrigger, prop: FormPath, itemTrigger?: string, itemRules?: FormRule[] | null) => boolean
	validateFieldValue: (prop: FormPath, value: any, itemRules?: FormRule[] | null, itemTrigger?: string, trigger?: FormTrigger) => Promise<FormIssue | null>
	notifyValidation: (issue: FormIssue | null, emitEvent?: boolean) => void
	notifyModelChange: () => void
	getBorder: () => boolean
	getLabelWidth: () => number | string
	getLabelPosition: () => string
	getLabelAlign: () => string
	getErrorTypes: () => string[]
	getValidateTrigger?: () => FormTrigger
	getModel: () => FormModel
}

/** vp-form 向下提供的通道名 */
export const VAPOR_FORM_CONTEXT_KEY = 'vaporForm'

/** vp-form-item 向下提供的通道名 */
export const VAPOR_FORM_FIELD_KEY = 'vaporFormItem'

/* ------------------------------------------------------------------ */
/* 路径工具                                                            */
/* ------------------------------------------------------------------ */

const DIGITS_PATTERN = /^\d+$/
const PATH_TOKEN_CACHE_LIMIT = 256
const PATH_TOKEN_CACHE = new Map<string, FormPathToken[]>()

/**
 * 判断路径段或对象键是否可能污染对象原型。
 * @param token 路径段或对象键
 */
export function isUnsafeFormKey(token: FormPathToken): boolean {
	return token == '__proto__' || token == 'prototype' || token == 'constructor'
}

/**
 * 判断两个值是否严格相等（兼容 NaN === NaN）。
 * @param a 左值
 * @param b 右值
 */
export function isEqualFormValue(a: any, b: any): boolean {
	return a === b || (typeof a == 'number' && typeof b == 'number' && isNaN(a) && isNaN(b))
}

/**
 * 枚举普通对象自身的字段名。
 * @param value 任意值，不是对象时返回空数组
 */
export function formObjectKeys(value: any): string[] {
	if (value == null || typeof value != 'object') {
		return []
	}
	return Object.keys(value)
}

/**
 * 内部零拷贝路径解析（带缓存），返回只读路径段数组，调用方不可修改其内容。
 */
function parseFormPathTokens(path: FormPath): FormPathToken[] {
	if (Array.isArray(path)) {
		const result: FormPathToken[] = []
		for (const item of path) {
			if (typeof item == 'number') {
				result.push(item)
			} else if (typeof item == 'string') {
				if (item == '') {
					continue
				}
				result.push(DIGITS_PATTERN.test(item) ? Number(item) : item)
			}
		}
		return result
	}
	if (path == null || path == '') {
		return []
	}
	if (typeof path == 'number') {
		return [path]
	}
	const text = typeof path == 'string' ? path : String(path)
	const cached = PATH_TOKEN_CACHE.get(text)
	if (cached !== undefined) {
		return cached
	}
	let tokens: FormPathToken[]
	// 最常见的单段字段名（如 "name"、"email"）走无正则快速路径
	if (text.indexOf('.') == -1 && text.indexOf('[') == -1) {
		tokens = [DIGITS_PATTERN.test(text) ? Number(text) : text]
	} else {
		tokens = []
		const parts = text.replace(/\[(\d+)\]/g, '.$1').split('.')
		for (const part of parts) {
			if (part == '') {
				continue
			}
			tokens.push(DIGITS_PATTERN.test(part) ? Number(part) : part)
		}
	}
	if (PATH_TOKEN_CACHE.size >= PATH_TOKEN_CACHE_LIMIT) {
		PATH_TOKEN_CACHE.clear()
	}
	PATH_TOKEN_CACHE.set(text, tokens)
	return tokens
}

/**
 * 把路径归一化为路径段数组。
 * 支持 `users[0].name`、`users.0.name`、`['users', 0, 'name']` 三种写法。
 * @param path 字段路径
 */
export function normalizeFormPath(path: FormPath): FormPathToken[] {
	return parseFormPathTokens(path).slice()
}

/**
 * 把路径归一化为用于比较 / 索引的字符串键。
 * @param path 字段路径
 */
export function formPathKey(path: FormPath): string {
	if (typeof path == 'string') {
		if (path == '') {
			return ''
		}
		// 常见单段路径快速返回，跳过数组分配与 join
		if (path.indexOf('.') == -1 && path.indexOf('[') == -1) {
			if (isUnsafeFormKey(path)) {
				return ''
			}
			return DIGITS_PATTERN.test(path) ? String(Number(path)) : path
		}
	}
	const tokens = parseFormPathTokens(path)
	if (tokens.length == 0) {
		return ''
	}
	const parts: string[] = []
	for (const token of tokens) {
		if (isUnsafeFormKey(token)) {
			return ''
		}
		parts.push(token.toString())
	}
	return parts.join('.')
}

/**
 * 读取路径上的值，不存在时返回 undefined。
 * @param source 数据源
 * @param path 字段路径
 */
export function getFormPath(source: any, path: FormPath): any {
	if (source == null) {
		return undefined
	}
	// 单段字符串属性直接读取，跳过路径数组解析
	if (typeof path == 'string' && path != '' && path.indexOf('.') == -1 && path.indexOf('[') == -1) {
		if (isUnsafeFormKey(path)) {
			return undefined
		}
		return source[DIGITS_PATTERN.test(path) ? Number(path) : path]
	}
	const tokens = parseFormPathTokens(path)
	for (const token of tokens) {
		if (isUnsafeFormKey(token)) {
			return undefined
		}
		if (source == null) {
			return undefined
		}
		source = source[token]
	}
	return source
}

/**
 * 原地写入路径上的值，缺失的中间对象 / 数组会自动补齐。
 * @param source 数据源
 * @param path 字段路径
 * @param value 要写入的值
 */
export function setFormPath(source: any, path: FormPath, value: any): void {
	const tokens = parseFormPathTokens(path)
	if (tokens.length == 0 || source == null) {
		return
	}
	// 先全量预检危险路径段，避免半路失败在对象上留下脏中间节点
	for (const token of tokens) {
		if (isUnsafeFormKey(token)) {
			return
		}
	}
	let current: any = source
	for (let index = 0; index < tokens.length; index++) {
		const token = tokens[index]
		if (index == tokens.length - 1) {
			current[token] = value
			return
		}
		const nextToken = tokens[index + 1]
		if (current[token] == null || typeof current[token] != 'object') {
			current[token] = typeof nextToken == 'number' ? [] : {}
		}
		current = current[token]
	}
}

/** 复制一层容器，数组复制为数组，对象复制为普通对象 */
function copyFormContainer(value: any, array: boolean): any {
	if (array) {
		return Array.isArray(value) ? value.slice() : []
	}
	const result: any = {}
	if (value == null || typeof value != 'object') {
		return result
	}
	for (const key of formObjectKeys(value)) {
		if (isUnsafeFormKey(key)) {
			continue
		}
		result[key] = value[key]
	}
	return result
}

/**
 * 返回写入后的新对象，不修改入参。用于 v-model 需要新引用的场景。
 * @param source 数据源
 * @param path 字段路径
 * @param value 要写入的值
 */
export function updateFormPath(source: any, path: FormPath, value: any): any {
	const tokens = parseFormPathTokens(path)
	if (tokens.length == 0 || source == null) {
		return source
	}
	for (const token of tokens) {
		if (isUnsafeFormKey(token)) {
			return source
		}
	}
	const result = copyFormContainer(source, Array.isArray(source))
	let currentResult: any = result
	let currentSource: any = source
	for (let index = 0; index < tokens.length; index++) {
		const token = tokens[index]
		if (index == tokens.length - 1) {
			currentResult[token] = value
			break
		}
		const nextToken = tokens[index + 1]
		const sourceChild = currentSource != null && typeof currentSource == 'object' ? currentSource[token] : null
		const child = copyFormContainer(sourceChild, typeof nextToken == 'number')
		currentResult[token] = child
		currentResult = child
		currentSource = sourceChild
	}
	return result
}

/**
 * 删除路径上的字段。
 * @param source 数据源
 * @param path 字段路径
 */
export function deleteFormPath(source: any, path: FormPath): void {
	const tokens = parseFormPathTokens(path)
	if (tokens.length == 0 || source == null) {
		return
	}
	// 与 formPathKey / getFormPath / setFormPath / updateFormPath 一致，拒绝原型污染路径段
	for (const token of tokens) {
		if (isUnsafeFormKey(token)) {
			return
		}
	}
	let current: any = source
	for (let index = 0; index < tokens.length - 1; index++) {
		if (current == null) {
			return
		}
		current = current[tokens[index]]
	}
	if (current != null) {
		const lastToken = tokens[tokens.length - 1]
		if (Array.isArray(current) && typeof lastToken == 'number') {
			if (lastToken >= 0 && lastToken < current.length) {
				current[lastToken] = undefined
				// 裁剪尾部因删除留下的 undefined 空洞，避免数组长度残留脏元素
				while (current.length > 0 && current[current.length - 1] === undefined) {
					current.pop()
				}
			}
		} else {
			delete current[lastToken]
		}
	}
}

/**
 * 深拷贝表单模型或规则值。保留函数引用，RegExp / Date 原样克隆，避免被当成空对象。
 * @param value 任意值
 */
export function cloneFormModel(value: any): any {
	if (value == null || typeof value != 'object') {
		return value
	}
	if (value instanceof RegExp) {
		return new RegExp(value.source, value.flags)
	}
	if (value instanceof Date) {
		return new Date(value.getTime())
	}
	if (Array.isArray(value)) {
		const list: any[] = []
		for (const item of value) {
			list.push(cloneFormModel(item))
		}
		return list
	}
	const result: any = {}
	for (const key of formObjectKeys(value)) {
		if (isUnsafeFormKey(key)) {
			continue
		}
		result[key] = cloneFormModel(value[key])
	}
	return result
}

/**
 * 深度比较两份表单规则或模型值是否等价：函数按引用比较，RegExp / Date 按内容比较。
 * @param left 左值
 * @param right 右值
 */
export function isFormRuleValueEqual(left: any, right: any): boolean {
	if (left === right) {
		return true
	}
	if (left == null || right == null) {
		return left === right
	}
	if (typeof left == 'function' || typeof right == 'function') {
		return left === right
	}
	if (left instanceof RegExp || right instanceof RegExp) {
		return left instanceof RegExp && right instanceof RegExp && left.source == right.source && left.flags == right.flags
	}
	if (left instanceof Date || right instanceof Date) {
		return left instanceof Date && right instanceof Date && left.getTime() == right.getTime()
	}
	if (typeof left != 'object' || typeof right != 'object') {
		return left === right
	}
	const leftIsArray = Array.isArray(left)
	const rightIsArray = Array.isArray(right)
	if (leftIsArray || rightIsArray) {
		if (leftIsArray != rightIsArray || left.length != right.length) {
			return false
		}
		for (let index = 0; index < left.length; index++) {
			if (!isFormRuleValueEqual(left[index], right[index])) {
				return false
			}
		}
		return true
	}
	const keysLeft = formObjectKeys(left)
	const keysRight = formObjectKeys(right)
	if (keysLeft.length != keysRight.length) {
		return false
	}
	for (const key of keysLeft) {
		if (!Object.prototype.hasOwnProperty.call(right, key)) {
			return false
		}
		if (!isFormRuleValueEqual(left[key], right[key])) {
			return false
		}
	}
	return true
}

/**
 * 判断值是否为空：null / undefined / 空字符串 / 空数组 / 空对象（format 为 object 时）。
 * @param value 待判断的值
 * @param format 规则里的 format
 */
export function isEmptyFormValue(value: any, format?: string): boolean {
	if (value == null) {
		return true
	}
	if (typeof value == 'string' && value.length == 0) {
		return true
	}
	if (Array.isArray(value) && value.length == 0) {
		return true
	}
	if (format == 'object' && typeof value == 'object' && formObjectKeys(value).length == 0) {
		return true
	}
	return false
}

/** 判断两个字段值是否相同：先比类型再比值 */
export function isSameFormValue(a: any, b: any): boolean {
	if (typeof a != typeof b) {
		return false
	}
	return a == b
}

/* ------------------------------------------------------------------ */
/* 规则读取                                                            */
/* ------------------------------------------------------------------ */

/** 从规则组 / 规则数组里取出规则列表 */
export function formGroupRules(group: FormRuleGroup | FormRule[] | null | undefined): FormRule[] {
	if (group == null) {
		return []
	}
	if (Array.isArray(group)) {
		return group
	}
	return group.rules ?? []
}

/**
 * 表单项自己的规则会替换表单上的规则列表，但保留表单规则组里的 label。
 * @param formGroup 表单 rules 里该字段的规则组
 * @param itemRules 表单项自己的规则；null 表示沿用表单规则
 */
export function resolveFormRuleGroup(formGroup: FormRuleGroup | FormRule[] | null | undefined, itemRules: FormRule[] | null | undefined): FormRuleGroup {
	const normalized: FormRuleGroup = Array.isArray(formGroup) ? { rules: formGroup } : (formGroup ?? { rules: [] })
	if (itemRules == null) {
		return normalized
	}
	if (normalized.label != null && normalized.label != '') {
		return { rules: itemRules, label: normalized.label }
	}
	return { rules: itemRules }
}

/** 按触发时机筛选规则：submit 取全部，bind / blur 按单条规则或字段默认触发时机筛选 */
export function formRulesForTrigger(
	group: FormRuleGroup | FormRule[] | null | undefined,
	trigger: FormTrigger,
	defaultTrigger?: FormTrigger
): FormRule[] {
	const rules = formGroupRules(group)
	if (trigger == 'submit') {
		return rules
	}
	const filtered: FormRule[] = []
	for (const rule of rules) {
		const configured = rule.validateTrigger ?? rule.trigger
		const effective = configured ?? defaultTrigger
		if (effective == null || effective == trigger) {
			filtered.push(rule)
		}
	}
	return filtered
}

/** 当前字段在指定触发时机下是否有可执行的规则（短路返回，不分配过滤数组） */
export function hasFormRulesForTrigger(
	group: FormRuleGroup | FormRule[] | null | undefined,
	trigger: FormTrigger,
	defaultTrigger?: FormTrigger
): boolean {
	const rules = formGroupRules(group)
	if (rules.length == 0) {
		return false
	}
	if (trigger == 'submit') {
		return true
	}
	for (const rule of rules) {
		const configured = rule.validateTrigger ?? rule.trigger
		const effective = configured ?? defaultTrigger
		if (effective == null || effective == trigger) {
			return true
		}
	}
	return false
}

/* ------------------------------------------------------------------ */
/* 校验实现                                                            */
/* ------------------------------------------------------------------ */

const EMAIL_PATTERN = /^\S+?@\S+?\.\S+?$/
const IDCARD_PATTERN = /^[1-9]\d{5}(18|19|([23]\d))\d{2}((0[1-9])|(10|11|12))(([0-2][1-9])|10|20|30|31)\d{3}[0-9Xx]$/
const URL_PATTERN = /^(?!mailto:)(?:(?:http|https|ftp):\/\/|\/\/)(?:\S+(?::\S*)?@)?(?:(?:(?:[1-9]\d?|1\d\d|2[01]\d|22[0-3])(?:\.(?:1?\d{1,2}|2[0-4]\d|25[0-5])){2}(?:\.(?:[0-9]\d?|1\d\d|2[0-4]\d|25[0-4]))|(?:(?:[a-z\u00a1-\uffff0-9]+-*)*[a-z\u00a1-\uffff0-9]+)(?:\.(?:[a-z\u00a1-\uffff0-9]+-*)*[a-z\u00a1-\uffff0-9]+)*(?:\.(?:[a-z\u00a1-\uffff]{2,})))|localhost)(?::\d{2,5})?(?:(?:\/|\?|#)[^\s]*)?$/i

/**
 * 把规则里的占位符替换成实际值。
 * @param template 文案模板
 * @param rule 当前规则
 * @param label 字段标签
 */
function formatFormRuleMessage(template: string, rule: FormRule, label: string): string {
	let text = template
	text = text.replace(/\{label\}/g, label)
	if (rule.minLength != null) {
		text = text.replace(/\{minLength\}/g, rule.minLength.toString())
	}
	if (rule.maxLength != null) {
		text = text.replace(/\{maxLength\}/g, rule.maxLength.toString())
	}
	if (rule.minimum != null) {
		text = text.replace(/\{minimum\}/g, rule.minimum.toString())
	}
	if (rule.maximum != null) {
		text = text.replace(/\{maximum\}/g, rule.maximum.toString())
	}
	return text
}

/** 规则未写 errorMessage 时的兜底文案（跟随当前语言包） */
function defaultFormRuleMessage(rule: FormRule, label: string): string {
	const fieldLabel = label != '' ? label : t('form.defaultField')
	if (rule.required == true) {
		return t('form.required', { label: fieldLabel })
	}
	if (rule.format != null && rule.format != '') {
		return t('form.format', { label: fieldLabel })
	}
	if (rule.arrayType != null && rule.arrayType != '') {
		return t('form.arrayType', { label: fieldLabel })
	}
	if (rule.range != null) {
		return t('form.range', { label: fieldLabel })
	}
	if (rule.minimum != null || rule.maximum != null) {
		if (rule.minimum != null && rule.maximum != null) {
			return t('form.between', { label: fieldLabel })
		}
		if (rule.minimum != null) {
			return t('form.min', { label: fieldLabel })
		}
		return t('form.max', { label: fieldLabel })
	}
	if (rule.minLength != null || rule.maxLength != null) {
		if (rule.minLength != null && rule.maxLength != null) {
			return t('form.lengthBetween', { label: fieldLabel })
		}
		if (rule.minLength != null) {
			return t('form.minLength', { label: fieldLabel })
		}
		return t('form.maxLength', { label: fieldLabel })
	}
	if (rule.pattern != null) {
		return t('form.pattern', { label: fieldLabel })
	}
	return t('form.invalid', { label: fieldLabel })
}

/**
 * 取规则的失败文案：override > errorMessage > message > 兜底文案。
 * override 用于自定义校验函数返回的文案，避免在 UTS 里做对象展开。
 */
function formRuleMessage(rule: FormRule, label: string, override?: string): string {
	const template = override ?? rule.errorMessage ?? rule.message ?? defaultFormRuleMessage(rule, label)
	return formatFormRuleMessage(template, rule, label)
}

/** 十进制数字字面量：可选正负号、整数/小数与科学计数法，拒绝 0x/0b/0o 等非十进制写法 */
const DECIMAL_NUMBER_PATTERN = /^[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/

/** 判断字符串是否能当数字用（兼容输入框常见的字符串值） */
function isNumericValue(value: any): boolean {
	if (typeof value == 'number') {
		return isFinite(value)
	}
	if (typeof value == 'string' && value.trim() != '') {
		const trimmed = value.trim()
		if (!DECIMAL_NUMBER_PATTERN.test(trimmed)) {
			return false
		}
		return isFinite(Number(trimmed))
	}
	return false
}

/** 判断字符串是否能当布尔值用（严格比对，避免空格串、空数组等被宽松 == 误判） */
function isBooleanValue(value: any): boolean {
	if (typeof value == 'boolean') {
		return true
	}
	return value === 'true' || value === 'false' || value === 1 || value === 0 || value === '1' || value === '0'
}

/** 按 format 校验类型 / 格式 */
function isValidFormFormat(value: any, format: string): boolean {
	if (format == '' || format == 'string' || format == 'password') {
		return typeof value == 'string'
	}
	if (format == 'number' || format == 'double' || format == 'long') {
		return isNumericValue(value)
	}
	if (format == 'integer' || format == 'int') {
		if (!isNumericValue(value)) {
			return false
		}
		const numberValue = Number(value)
		return numberValue == Math.floor(numberValue)
	}
	if (format == 'float') {
		// JS 中 1 与 1.0 是同一数值：float 接受任意有限数值（含整数），
		// 避免「1.0 也是浮点」却被误判为校验失败
		return isNumericValue(value)
	}
	if (format == 'boolean' || format == 'bool') {
		return isBooleanValue(value)
	}
	if (format == 'array') {
		return Array.isArray(value)
	}
	if (format == 'object') {
		return value != null && typeof value == 'object' && !Array.isArray(value)
	}
	if (format == 'date') {
		return (value instanceof Date && !isNaN(value.getTime()))
			|| (typeof value == 'string' && value != '' && !isNaN(new Date(value).getTime()))
			|| (typeof value == 'number' && isFinite(value))
	}
	if (format == 'timestamp') {
		if (!isNumericValue(value)) {
			return false
		}
		const numberValue = Number(value)
		if (numberValue != Math.floor(numberValue)) {
			return false
		}
		return Math.abs(numberValue).toString().length <= 16
	}
	if (format == 'file') {
		return value != null && typeof value == 'object' && typeof value.url == 'string'
	}
	if (format == 'email') {
		return typeof value == 'string' && EMAIL_PATTERN.test(value) && value.length < 255
	}
	if (format == 'url') {
		return typeof value == 'string' && URL_PATTERN.test(value)
	}
	if (format == 'idcard') {
		return typeof value == 'string' && IDCARD_PATTERN.test(value)
	}
	if (format == 'url-https') {
		return typeof value == 'string' && URL_PATTERN.test(value) && value.toLowerCase().indexOf('https://') == 0
	}
	if (format == 'url-scheme') {
		return typeof value == 'string' && value.indexOf('://') > 0
	}
	if (format == 'url-web') {
		if (typeof value != 'string') {
			return false
		}
		const lower = value.toLowerCase()
		return lower.indexOf('http://') == 0 || lower.indexOf('https://') == 0
	}
	return true
}

const PATTERN_CACHE_LIMIT = 128
const PATTERN_CACHE = new Map<string, RegExp | null>()

/** 获取编译好的无状态正则（缓存字符串 pattern 与去除 g/y 标志后的 RegExp） */
function getCachedFormRegExp(source: string, flags: string): RegExp | null {
	const cacheKey = flags + '\0' + source
	if (PATTERN_CACHE.has(cacheKey)) {
		return PATTERN_CACHE.get(cacheKey) ?? null
	}
	let compiled: RegExp | null = null
	try {
		compiled = new RegExp(source, flags)
	} catch (error) {
		compiled = null
	}
	if (PATTERN_CACHE.size >= PATTERN_CACHE_LIMIT) {
		PATTERN_CACHE.clear()
	}
	PATTERN_CACHE.set(cacheKey, compiled)
	return compiled
}

/** range 规则：单个值命中即可；数组值要求每个元素都命中 */
function isFormValueInRange(value: any, range: any[]): boolean {
	if (range.length == 0) {
		return Array.isArray(value) && value.length == 0
	}
	if (Array.isArray(value)) {
		if (value.length == 0) {
			return true
		}
		// 多选值构建 Set 做 O(K + M) 查表，避免 O(K * M) 嵌套循环
		const allowed = new Set<any>()
		for (const item of range) {
			allowed.add(item != null && typeof item == 'object' && item.value !== undefined ? item.value : item)
		}
		for (const element of value) {
			if (!allowed.has(element)) {
				return false
			}
		}
		return true
	}
	// 单值直接扫描短路返回，零临时数组分配
	for (const item of range) {
		const candidate = item != null && typeof item == 'object' && item.value !== undefined ? item.value : item
		if (isSameFormValue(value, candidate)) {
			return true
		}
	}
	return false
}

/** 判断一条规则是否命中，命中时返回失败文案，未命中返回空串 */
async function checkFormRule(rule: FormRule, value: any, allData: any, label: string): Promise<string> {
	const empty = isEmptyFormValue(value, rule.format)
	if (rule.required == true && empty) {
		return formRuleMessage(rule, label)
	}
	// 非必填且值为空时，跳过内置格式 / 范围 / 长度 / 正则校验，但仍执行自定义表达式与函数（支持条件必填）
	if (!empty) {
		if (rule.format != null && rule.format != '') {
			if (!isValidFormFormat(value, rule.format)) {
				return formRuleMessage(rule, label)
			}
		}
		if (rule.arrayType != null && rule.arrayType != '') {
			if (!Array.isArray(value)) {
				return formRuleMessage(rule, label)
			}
			for (const element of value) {
				if (!isValidFormFormat(element, rule.arrayType)) {
					return formRuleMessage(rule, label)
				}
			}
		}
		if (rule.range != null) {
			if (!isFormValueInRange(value, rule.range)) {
				return formRuleMessage(rule, label)
			}
		}
		if (rule.minimum != null || rule.maximum != null) {
			if (!isNumericValue(value)) {
				return formRuleMessage(rule, label)
			}
			const numberValue = Number(value)
			if (rule.minimum != null) {
				const tooSmall = rule.exclusiveMinimum == true ? numberValue <= rule.minimum : numberValue < rule.minimum
				if (tooSmall) {
					return formRuleMessage(rule, label)
				}
			}
			if (rule.maximum != null) {
				const tooLarge = rule.exclusiveMaximum == true ? numberValue >= rule.maximum : numberValue > rule.maximum
				if (tooLarge) {
					return formRuleMessage(rule, label)
				}
			}
		}
		if (rule.minLength != null || rule.maxLength != null) {
			if (typeof value != 'string' && !Array.isArray(value)) {
				return formRuleMessage(rule, label)
			}
			const length = value.length
			if (rule.minLength != null && length < rule.minLength) {
				return formRuleMessage(rule, label)
			}
			if (rule.maxLength != null && length > rule.maxLength) {
				return formRuleMessage(rule, label)
			}
		}
		if (rule.pattern != null) {
			let matched = false
			if (typeof value == 'string') {
				if (typeof rule.pattern == 'string') {
					const reg = getCachedFormRegExp(rule.pattern, '')
					matched = reg != null && reg.test(value)
				} else {
					const reg = rule.pattern as RegExp
					// 避免带 /g 或 /y 标志的 RegExp 因 lastIndex 推进导致交替误判
					if (reg.global || reg.sticky) {
						const safeReg = getCachedFormRegExp(reg.source, reg.flags.replace(/[gy]/g, ''))
						matched = safeReg != null && safeReg.test(value)
					} else {
						matched = reg.test(value)
					}
				}
			}
			if (!matched) {
				return formRuleMessage(rule, label)
			}
		}
	}

	// 自定义表达式：返回 false 或抛错时失败，文案优先取异常信息或 errorMessage
	if (rule.validateExpression != null && typeof rule.validateExpression == 'function') {
		try {
			const exprResult: any = rule.validateExpression(value, allData, Date.now())
			if (exprResult === false) {
				return formRuleMessage(rule, label)
			}
		} catch (error) {
			const errorValue: any = error
			const message: string = errorValue != null && errorValue.message != null ? String(errorValue.message) : ''
			return formRuleMessage(rule, label, message != '' ? message : undefined)
		}
	}

	// 自定义函数：支持同步返回、Promise 返回、以及同步/异步 callback() / callback('原因') / callback(new Error('原因'))
	if (rule.validateFunction != null && typeof rule.validateFunction == 'function') {
		const fn = rule.validateFunction
		let callbackMessage: string = ''
		let callbackFailed: boolean = false
		let callbackCalled: boolean = false
		let resolveCallback: (() => void) | null = null
		const callback = (message?: any): void => {
			if (callbackCalled) {
				return
			}
			callbackCalled = true
			if (message instanceof Error) {
				callbackFailed = true
				callbackMessage = message.message != null ? String(message.message) : ''
			} else if (message === false) {
				callbackFailed = true
			} else if (message === true || message == null || message === '') {
				callbackFailed = false
			} else {
				callbackFailed = true
				callbackMessage = String(message)
			}
			if (resolveCallback != null) {
				const done = resolveCallback
				resolveCallback = null
				done()
			}
		}
		try {
			const rawResult: any = fn(rule, value, allData, callback)
			const isThenable = rawResult != null && (typeof rawResult == 'object' || typeof rawResult == 'function') && typeof rawResult.then == 'function'
			const result: any = isThenable ? await rawResult : rawResult
			// 未返回 Promise/boolean/string 且函数声明了第 4 个 callback 参数：等待异步 callback() 完成
			if (!callbackCalled && !isThenable && result === undefined && fn.length >= 4) {
				await new Promise<void>((resolve) => {
					if (callbackCalled) {
						resolve()
						return
					}
					resolveCallback = resolve
				})
			}
			if (callbackCalled) {
				if (callbackFailed) {
					return formRuleMessage(rule, label, callbackMessage != '' ? callbackMessage : undefined)
				}
			} else if (typeof result == 'string' && result != '') {
				return formRuleMessage(rule, label, result)
			} else if (result === false) {
				return formRuleMessage(rule, label)
			}
		} catch (error) {
			const errorValue: any = error
			const message: string = errorValue != null && errorValue.message != null ? errorValue.message.toString() : ''
			return formRuleMessage(rule, label, message != '' ? message : undefined)
		}
	}

	return ''
}

/**
 * 执行已筛选好的规则列表，供 vp-form-item 热路径直接复用，避免重复路径解析与规则过滤。
 *
 * @param value 字段值
 * @param rules 已按触发时机筛选后的规则列表
 * @param label 字段标签
 * @param prop 字段路径
 * @param allData 整份表单数据
 * @param resolvedKey 可选的预归一化字段键
 */
export async function validateResolvedFormRules(
	value: any,
	rules: FormRule[],
	label: string,
	prop: FormPath,
	allData: any,
	resolvedKey?: string
): Promise<FormIssue | null> {
	const key = resolvedKey ?? formPathKey(prop)
	if (key == '' || rules.length == 0) {
		return null
	}
	for (const rule of rules) {
		const message = await checkFormRule(rule, value, allData, label)
		if (message != '') {
			return {
				key: key,
				path: normalizeFormPath(prop),
				errorMessage: message
			}
		}
	}
	return null
}

/**
 * 校验单个字段，返回第一条失败项；通过时返回 null。
 *
 * @param value 字段值
 * @param group 规则组或规则数组
 * @param trigger 触发时机
 * @param allData 整份表单数据，供 validateFunction / validateExpression 使用
 * @param defaultLabel 字段标签，规则组没有 label 时使用
 * @param prop 字段路径
 */
export async function validateFormRules(
	value: any,
	group: FormRuleGroup | FormRule[] | null | undefined,
	trigger: FormTrigger,
	allData: any,
	defaultLabel: string,
	prop: FormPath,
	defaultTrigger?: FormTrigger
): Promise<FormIssue | null> {
	const key = formPathKey(prop)
	if (key == '') {
		return null
	}
	const rules = formRulesForTrigger(group, trigger, defaultTrigger)
	if (rules.length == 0) {
		return null
	}
	const groupLabel = group != null && !Array.isArray(group) ? (group.label ?? '') : ''
	const label = groupLabel != '' ? groupLabel : defaultLabel
	return validateResolvedFormRules(value, rules, label, prop, allData, key)
}
