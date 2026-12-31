/**
 * vp-form 表单公共逻辑
 *
 * 规则格式完全遵循 async-validator 规范（与 Element Plus / Ant Design Vue / uView 一致）：
 *   - 规则表：`Record<string, FormRule | FormRule[]>`，直接按字段路径映射规则数组；
 *   - 支持 `required`、`whitespace`、`type`、`min`、`max`、`len`、`enum`、`pattern`、
 *     `transform`、`message`、`trigger`（单值或数组）、`validator`、`asyncValidator`、
 *     `defaultField`、`fields`；
 *   - 错误项 `FormIssue` 为 `{ field, message, fieldValue, path }`。
 *
 * 关键约定：
 *   - 字段路径支持 `profile.nickname`、`users[0].name`、`users.0.name` 与 `['users', 0, 'name']` 四种写法；
 *   - 数值 / 布尔类型校验对输入框常见字符串值保持宽松：`18` 与 `'18'` 都可通过 `number` / `integer`；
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
export type FormTrigger = 'change' | 'blur' | 'submit'

/** 校验触发时机配置：支持单值或数组（如 ['change', 'blur']） */
export type FormTriggerOption = FormTrigger | FormTrigger[]

/** 表单错误展示方式 */
export type FormErrorType = 'message' | 'border-bottom' | 'toast' | 'none'

/** 表单标签位置 */
export type FormLabelPosition = 'left' | 'top'

/** 表单标签水平对齐 */
export type FormLabelAlign = 'left' | 'center' | 'right'

/** 表单校验回调 */
export type FormValidateCallback = (errors: FormIssue[] | any | null, data: FormModel) => void

/** 表单模型，按字段路径读写 */
export type FormModel = any

/** 表单规则表，键为字段路径，值为规则数组（亦兼容单条规则对象） */
export type FormRules = Record<string, FormRule | FormRule[]>

/** 单条校验规则（async-validator 规范） */
export type FormRule = {
	required?: boolean
	whitespace?: boolean
	type?: string
	min?: number
	max?: number
	len?: number
	enum?: any[]
	pattern?: string | RegExp
	transform?: (value: any) => any
	message?: string | ((label?: string) => string)
	trigger?: FormTriggerOption
	validator?: (
		rule: FormRule,
		value: any,
		callback: (message?: any) => void,
		source: any
	) => any
	asyncValidator?: (
		rule: FormRule,
		value: any,
		callback: (message?: any) => void,
		source: any
	) => any
	defaultField?: FormRule | FormRule[]
	fields?: Record<string, FormRule | FormRule[]>
}

/** 校验失败项（对齐 async-validator 错误对象） */
export type FormIssue = {
	field: string
	message: string
	fieldValue?: any
	path: FormPathToken[]
}

/** vp-form 组件实例类型（供 ref 标注使用） */
export type FormInstance = {
	setRules: (rules: FormRules | null) => void
	setValue: (prop: FormPath, value: any) => Promise<FormIssue | null>
	validate: (keepItem?: FormPath | FormPath[] | FormValidateCallback, callback?: FormValidateCallback) => any
	validateField: (names?: FormPath | FormPath[] | FormValidateCallback, callback?: FormValidateCallback) => any
	clearValidate: (names?: FormPath | FormPath[]) => void
	resetFields: (names?: FormPath | FormPath[]) => void
	reset: (names?: FormPath | FormPath[]) => void
	submit: (keepItem?: FormPath | FormPath[] | FormValidateCallback, callback?: FormValidateCallback) => any
}

/** vp-form-item 组件实例类型（供 ref 标注使用） */
export type FormItemInstance = {
	setRules: (rules: FormRule | FormRule[] | null) => void
	setValue: (value: any) => void
	onFieldChange: (value?: any, force?: boolean) => Promise<FormIssue | null>
	onFieldBlur: (value?: any) => Promise<FormIssue | null>
	validate: (trigger?: FormTrigger, force?: boolean, notify?: boolean) => Promise<FormIssue | null>
	clearValidate: () => void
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
	getRules: () => FormRule | FormRule[] | null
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
	getFieldRules: (prop: FormPath, itemRules?: FormRule | FormRule[] | null) => FormRule[]
	notifyValidation: (issue: FormIssue | null, emitEvent?: boolean) => void
	notifyModelChange: () => void
	getBorder: () => boolean
	getLabelWidth: () => number | string
	getLabelPosition: () => FormLabelPosition
	getLabelAlign: () => FormLabelAlign
	getErrorTypes: () => FormErrorType[]
	getValidateTriggers: () => FormTrigger[]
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
const PATH_TOKEN_CACHE = /*#__PURE__*/ new Map<string, FormPathToken[]>()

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
 * 判断值是否为空：null / undefined / 空字符串 / 空数组 / 空对象（type 为 object 时）。
 * @param value 待判断的值
 * @param type 规则里的 type
 */
export function isEmptyFormValue(value: any, type?: string): boolean {
	if (value == null) {
		return true
	}
	if (typeof value == 'string' && value.length == 0) {
		return true
	}
	if (Array.isArray(value) && value.length == 0) {
		return true
	}
	if (type == 'object' && typeof value == 'object' && formObjectKeys(value).length == 0) {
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
/* 规则读取与参数归一化                                                  */
/* ------------------------------------------------------------------ */

const DEFAULT_FORM_TRIGGERS: FormTrigger[] = ['submit']

/** 归一化校验触发时机配置为去重数组（仅接受 change / blur / submit）；空或全非法时回退 fallback */
export function normalizeFormTriggers(
	value: any,
	fallback: FormTrigger[] = DEFAULT_FORM_TRIGGERS
): FormTrigger[] {
	const list: FormTrigger[] = []
	const source: any = Array.isArray(value) ? value : [value]
	for (const item of source) {
		if (item == 'change' || item == 'blur' || item == 'submit') {
			if (list.indexOf(item) == -1) {
				list.push(item)
			}
		}
	}
	return list.length > 0 ? list : fallback.slice()
}

/** 归一化表单错误展示方式；包含 none 时关闭全部提示，空或全非法值时回退为 ['message'] */
export function normalizeFormErrorTypes(value: FormErrorType | FormErrorType[] | string | string[] | null | undefined): FormErrorType[] {
	const list: FormErrorType[] = []
	const source: any = Array.isArray(value) ? value : [value]
	for (const item of source) {
		if (item == 'none') {
			return ['none']
		}
		if (item == 'message' || item == 'border-bottom' || item == 'toast') {
			if (list.indexOf(item) == -1) {
				list.push(item)
			}
		}
	}
	return list.length > 0 ? list : ['message']
}

/** 把字段规则配置归一化为规则数组（支持 FormRule[] 或单条 FormRule） */
export function normalizeFormRules(raw: FormRule | FormRule[] | null | undefined): FormRule[] {
	if (raw == null) {
		return []
	}
	if (Array.isArray(raw)) {
		const list: FormRule[] = []
		for (const item of raw) {
			if (item != null && typeof item == 'object' && !Array.isArray(item)) {
				list.push(item)
			}
		}
		return list
	}
	if (typeof raw == 'object') {
		return [raw]
	}
	return []
}

/** 按触发时机筛选规则：submit 或 force=true 取全部，change / blur 按单条规则 trigger 或字段默认触发时机筛选 */
export function formRulesForTrigger(
	rawRules: FormRule | FormRule[] | null | undefined,
	trigger: FormTrigger,
	defaultTriggers?: FormTriggerOption,
	force: boolean = false
): FormRule[] {
	const rules = normalizeFormRules(rawRules)
	if (trigger == 'submit' || force === true) {
		return rules
	}
	const fallbackTriggers = defaultTriggers != null
		? normalizeFormTriggers(defaultTriggers, DEFAULT_FORM_TRIGGERS)
		: []
	const filtered: FormRule[] = []
	for (const rule of rules) {
		const hasRuleTrigger = Array.isArray(rule.trigger)
			? rule.trigger.length > 0
			: (rule.trigger != null && rule.trigger != '')
		const effectiveTriggers = hasRuleTrigger
			? normalizeFormTriggers(rule.trigger, fallbackTriggers.length > 0 ? fallbackTriggers : DEFAULT_FORM_TRIGGERS)
			: fallbackTriggers
		if (effectiveTriggers.length == 0 || effectiveTriggers.indexOf(trigger) != -1) {
			filtered.push(rule)
		}
	}
	return filtered
}

/* ------------------------------------------------------------------ */
/* 校验实现                                                            */
/* ------------------------------------------------------------------ */

const EMAIL_PATTERN = /^\S+?@\S+?\.\S+?$/
const HEX_PATTERN = /^#?([a-f0-9]{6}|[a-f0-9]{3})$/i
const IDCARD_PATTERN = /^[1-9]\d{5}(18|19|([23]\d))\d{2}((0[1-9])|(10|11|12))(([0-2][1-9])|10|20|30|31)\d{3}[0-9Xx]$/
const URL_PATTERN = /^(?!mailto:)(?:(?:http|https|ftp):\/\/|\/\/)(?:\S+(?::\S*)?@)?(?:(?:(?:[1-9]\d?|1\d\d|2[01]\d|22[0-3])(?:\.(?:1?\d{1,2}|2[0-4]\d|25[0-5])){2}(?:\.(?:[0-9]\d?|1\d\d|2[0-4]\d|25[0-4]))|(?:(?:[a-z\u00a1-\uffff0-9]+-*)*[a-z\u00a1-\uffff0-9]+)(?:\.(?:[a-z\u00a1-\uffff0-9]+-*)*[a-z\u00a1-\uffff0-9]+)*(?:\.(?:[a-z\u00a1-\uffff]{2,})))|localhost)(?::\d{2,5})?(?:(?:\/|\?|#)[^\s]*)?$/i

/**
 * 把规则里的占位符替换成实际值（支持 {label}、{min}、{max}、{len}）。
 * @param template 文案模板
 * @param rule 当前规则
 * @param label 字段标签
 */
function formatFormRuleMessage(template: string, rule: FormRule, label: string): string {
	let text = template
	text = text.replace(/\{label\}/g, label)
	if (rule.min != null) {
		text = text.replace(/\{min\}/g, rule.min.toString())
	}
	if (rule.max != null) {
		text = text.replace(/\{max\}/g, rule.max.toString())
	}
	if (rule.len != null) {
		text = text.replace(/\{len\}/g, rule.len.toString())
	}
	return text
}

type FormRuleFailReason =
	| 'required'
	| 'whitespace'
	| 'type'
	| 'enum'
	| 'len'
	| 'length'
	| 'between'
	| 'min'
	| 'max'
	| 'lengthBetween'
	| 'minLength'
	| 'maxLength'
	| 'pattern'
	| 'invalid'

/** 判断规则是否按数值语义比较 min / max / len */
function isNumericRuleType(ruleType: string): boolean {
	return ruleType == 'number'
		|| ruleType == 'integer'
		|| ruleType == 'int'
		|| ruleType == 'float'
		|| ruleType == 'double'
		|| ruleType == 'long'
}

/** 规则未写 message 时的兜底文案（优先按具体失败原因匹配，跟随当前语言包） */
function defaultFormRuleMessage(rule: FormRule, label: string, reason?: FormRuleFailReason): string {
	const fieldLabel = label != '' ? label : t('form.defaultField')
	if (reason != null) {
		return t('form.' + reason, { label: fieldLabel })
	}
	if (rule.required == true) {
		return t('form.required', { label: fieldLabel })
	}
	if (rule.whitespace == true) {
		return t('form.whitespace', { label: fieldLabel })
	}
	if (rule.type != null && rule.type != '') {
		return t('form.type', { label: fieldLabel })
	}
	if (rule.enum != null) {
		return t('form.enum', { label: fieldLabel })
	}
	if (rule.len != null) {
		return t(isNumericRuleType(rule.type ?? '') ? 'form.len' : 'form.length', { label: fieldLabel })
	}
	if (rule.min != null || rule.max != null) {
		const numeric = isNumericRuleType(rule.type ?? '')
		if (rule.min != null && rule.max != null) {
			return t(numeric ? 'form.between' : 'form.lengthBetween', { label: fieldLabel })
		}
		if (rule.min != null) {
			return t(numeric ? 'form.min' : 'form.minLength', { label: fieldLabel })
		}
		return t(numeric ? 'form.max' : 'form.maxLength', { label: fieldLabel })
	}
	if (rule.pattern != null) {
		return t('form.pattern', { label: fieldLabel })
	}
	return t('form.invalid', { label: fieldLabel })
}

/**
 * 取规则的失败文案：非空 override > 非空 message（支持字符串或函数）> 兜底文案。
 * 拒绝空字符串覆盖，避免校验失败却因返回空串被误判为通过。
 */
function formRuleMessage(rule: FormRule, label: string, override?: string, reason?: FormRuleFailReason): string {
	let template = ''
	if (override != null && override != '') {
		template = override
	} else if (typeof rule.message == 'function') {
		const dynamic = rule.message(label)
		template = dynamic != null ? String(dynamic) : ''
	} else if (rule.message != null && rule.message != '') {
		template = rule.message
	} else {
		template = defaultFormRuleMessage(rule, label, reason)
	}
	const formatted = formatFormRuleMessage(template, rule, label)
	if (formatted != '') {
		return formatted
	}
	return formatFormRuleMessage(defaultFormRuleMessage(rule, label, reason), rule, label)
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

const IDCARD_WEIGHTS = [7, 9, 10, 5, 8, 4, 2, 1, 6, 3, 7, 9, 10, 5, 8, 4, 2]
const IDCARD_CHECKSUMS = '10X98765432'

/** 校验 18 位中国居民身份证号：正则 + 真实日历日期 + GB 11643-1999 校验码 */
function isValidIdCard(value: string): boolean {
	if (!IDCARD_PATTERN.test(value)) {
		return false
	}
	const year = Number(value.slice(6, 10))
	const month = Number(value.slice(10, 12))
	const day = Number(value.slice(12, 14))
	const date = new Date(year, month - 1, day)
	if (date.getFullYear() != year || date.getMonth() != month - 1 || date.getDate() != day) {
		return false
	}
	let sum = 0
	for (let i = 0; i < 17; i++) {
		sum += Number(value[i]) * IDCARD_WEIGHTS[i]
	}
	return value[17].toUpperCase() == IDCARD_CHECKSUMS[sum % 11]
}

/** 按 async-validator 标准与业务扩展校验类型 / 格式 */
function isValidFormType(value: any, type: string): boolean {
	if (type == 'any') {
		return value != null
	}
	if (type == '' || type == 'string' || type == 'password') {
		return typeof value == 'string'
	}
	if (type == 'number' || type == 'double' || type == 'long') {
		return isNumericValue(value)
	}
	if (type == 'integer' || type == 'int') {
		if (!isNumericValue(value)) {
			return false
		}
		const numberValue = Number(value)
		return numberValue == Math.floor(numberValue)
	}
	if (type == 'float') {
		// JS 中 1 与 1.0 是同一数值：float 接受任意有限数值（含整数），
		// 避免「1.0 也是浮点」却被误判为校验失败
		return isNumericValue(value)
	}
	if (type == 'boolean' || type == 'bool') {
		return isBooleanValue(value)
	}
	if (type == 'method') {
		return typeof value == 'function'
	}
	if (type == 'regexp') {
		if (value instanceof RegExp) {
			return true
		}
		if (typeof value == 'string') {
			return getCachedFormRegExp(value, '') != null
		}
		return false
	}
	if (type == 'array') {
		return Array.isArray(value)
	}
	if (type == 'object') {
		return value != null && typeof value == 'object' && !Array.isArray(value)
	}
	if (type == 'enum') {
		return true
	}
	if (type == 'date') {
		return (value instanceof Date && !isNaN(value.getTime()))
			|| (typeof value == 'string' && value != '' && !isNaN(new Date(value).getTime()))
			|| (typeof value == 'number' && isFinite(value))
	}
	if (type == 'timestamp') {
		if (!isNumericValue(value)) {
			return false
		}
		const numberValue = Number(value)
		if (numberValue != Math.floor(numberValue)) {
			return false
		}
		return Math.abs(numberValue).toString().length <= 16
	}
	if (type == 'file') {
		return value != null && typeof value == 'object' && typeof value.url == 'string'
	}
	if (type == 'email') {
		return typeof value == 'string' && EMAIL_PATTERN.test(value) && value.length < 255
	}
	if (type == 'url') {
		return typeof value == 'string' && URL_PATTERN.test(value)
	}
	if (type == 'hex') {
		return typeof value == 'string' && HEX_PATTERN.test(value)
	}
	if (type == 'idcard') {
		return typeof value == 'string' && isValidIdCard(value)
	}
	if (type == 'url-https') {
		return typeof value == 'string' && URL_PATTERN.test(value) && value.toLowerCase().indexOf('https://') == 0
	}
	if (type == 'url-scheme') {
		return typeof value == 'string' && value.indexOf('://') > 0
	}
	if (type == 'url-web') {
		if (typeof value != 'string' || !URL_PATTERN.test(value)) {
			return false
		}
		const lower = value.toLowerCase()
		return lower.indexOf('http://') == 0 || lower.indexOf('https://') == 0
	}
	return true
}

const PATTERN_CACHE_LIMIT = 128
const PATTERN_CACHE = /*#__PURE__*/ new Map<string, RegExp | null>()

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

/** enum 规则：单个值命中即可；数组值要求每个元素都命中（兼容原始值与 { value } 对象项） */
function isFormValueInEnum(value: any, allowedList: any[]): boolean {
	if (allowedList.length == 0) {
		return Array.isArray(value) && value.length == 0
	}
	if (Array.isArray(value)) {
		if (value.length == 0) {
			return true
		}
		const allowed = new Set<any>()
		for (const item of allowedList) {
			allowed.add(item != null && typeof item == 'object' && item.value !== undefined ? item.value : item)
		}
		for (const element of value) {
			if (!allowed.has(element)) {
				return false
			}
		}
		return true
	}
	for (const item of allowedList) {
		const candidate = item != null && typeof item == 'object' && item.value !== undefined ? item.value : item
		if (isSameFormValue(value, candidate)) {
			return true
		}
	}
	return false
}

/** 执行自定义校验函数（validator / asyncValidator 共用），失败返回错误文案，通过返回空串 */
async function runCustomValidator(
	fn: (rule: FormRule, value: any, callback: (message?: any) => void, source: any) => any,
	rule: FormRule,
	value: any,
	source: any,
	label: string
): Promise<string> {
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
		const rawResult: any = fn(rule, value, callback, source)
		const isThenable = rawResult != null && (typeof rawResult == 'object' || typeof rawResult == 'function') && typeof rawResult.then == 'function'
		const result: any = isThenable ? await rawResult : rawResult
		// 未返回 Promise/boolean/string 且函数声明了第 3 个 callback 参数：等待异步 callback() 完成
		if (!callbackCalled && !isThenable && result === undefined && fn.length >= 3) {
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
				return formRuleMessage(rule, label, callbackMessage != '' ? callbackMessage : undefined, 'invalid')
			}
		} else if (typeof result == 'string' && result != '') {
			return formRuleMessage(rule, label, result, 'invalid')
		} else if (result === false) {
			return formRuleMessage(rule, label, undefined, 'invalid')
		}
	} catch (error) {
		const errorValue: any = error
		const message: string = errorValue != null && errorValue.message != null ? errorValue.message.toString() : ''
		return formRuleMessage(rule, label, message != '' ? message : undefined, 'invalid')
	}
	return ''
}

/** 判断一条规则是否命中，命中时返回失败文案，未命中返回空串 */
async function checkFormRule(rule: FormRule, value: any, source: any, label: string): Promise<string> {
	let currentValue: any = value
	if (typeof rule.transform == 'function') {
		try {
			currentValue = rule.transform(value)
		} catch (error) {
			const errorValue: any = error
			const message: string = errorValue != null && errorValue.message != null ? errorValue.message.toString() : ''
			return formRuleMessage(rule, label, message != '' ? message : undefined, 'invalid')
		}
	}

	const ruleType = typeof rule.type == 'string' ? rule.type : ''
	const empty = isEmptyFormValue(currentValue, ruleType)
	if (rule.required == true && empty) {
		return formRuleMessage(rule, label, undefined, 'required')
	}
	if (rule.whitespace == true && typeof currentValue == 'string' && currentValue.length > 0 && currentValue.trim().length == 0) {
		return formRuleMessage(rule, label, undefined, 'whitespace')
	}

	// 非必填且值为空时，跳过内置类型 / 枚举 / 范围 / 长度 / 正则 / 子字段校验，但仍执行自定义 validator / asyncValidator（支持条件必填）
	if (!empty) {
		if (ruleType != '') {
			if (!isValidFormType(currentValue, ruleType)) {
				return formRuleMessage(rule, label, undefined, 'type')
			}
		}
		if (ruleType == 'enum' || rule.enum != null) {
			if (!Array.isArray(rule.enum) || !isFormValueInEnum(currentValue, rule.enum)) {
				return formRuleMessage(rule, label, undefined, 'enum')
			}
		}
		// min / max / len：按 async-validator 语义区分数值比较与长度比较
		if (rule.len != null || rule.min != null || rule.max != null) {
			const useNumericCompare = isNumericRuleType(ruleType) || ((ruleType == '' || ruleType == 'any') && typeof currentValue == 'number')
			if (useNumericCompare) {
				if (rule.len != null) {
					if (!isNumericValue(currentValue) || Number(currentValue) != rule.len) {
						return formRuleMessage(rule, label, undefined, 'len')
					}
				}
				if (rule.min != null || rule.max != null) {
					const numReason: FormRuleFailReason = rule.min != null && rule.max != null
						? 'between'
						: (rule.min != null ? 'min' : 'max')
					if (!isNumericValue(currentValue)) {
						return formRuleMessage(rule, label, undefined, numReason)
					}
					const numberValue = Number(currentValue)
					if (rule.min != null && numberValue < rule.min) {
						return formRuleMessage(rule, label, undefined, numReason)
					}
					if (rule.max != null && numberValue > rule.max) {
						return formRuleMessage(rule, label, undefined, numReason)
					}
				}
			} else {
				const hasLength = typeof currentValue == 'string' || Array.isArray(currentValue)
				if (rule.len != null) {
					if (!hasLength || currentValue.length != rule.len) {
						return formRuleMessage(rule, label, undefined, 'length')
					}
				}
				if (rule.min != null || rule.max != null) {
					const lengthReason: FormRuleFailReason = rule.min != null && rule.max != null
						? 'lengthBetween'
						: (rule.min != null ? 'minLength' : 'maxLength')
					if (!hasLength) {
						return formRuleMessage(rule, label, undefined, lengthReason)
					}
					const length = currentValue.length
					if (rule.min != null && length < rule.min) {
						return formRuleMessage(rule, label, undefined, lengthReason)
					}
					if (rule.max != null && length > rule.max) {
						return formRuleMessage(rule, label, undefined, lengthReason)
					}
				}
			}
		}
		if (rule.pattern != null) {
			let matched = false
			if (typeof currentValue == 'string') {
				if (typeof rule.pattern == 'string') {
					const reg = getCachedFormRegExp(rule.pattern, '')
					matched = reg != null && reg.test(currentValue)
				} else {
					const reg = rule.pattern as RegExp
					// 避免带 /g 或 /y 标志的 RegExp 因 lastIndex 推进导致交替误判
					if (reg.global || reg.sticky) {
						const safeReg = getCachedFormRegExp(reg.source, reg.flags.replace(/[gy]/g, ''))
						matched = safeReg != null && safeReg.test(currentValue)
					} else {
						matched = reg.test(currentValue)
					}
				}
			}
			if (!matched) {
				return formRuleMessage(rule, label, undefined, 'pattern')
			}
		}
		// defaultField：校验数组每个元素或对象每个属性值
		if (rule.defaultField != null) {
			const subRules = normalizeFormRules(rule.defaultField)
			if (subRules.length > 0) {
				if (Array.isArray(currentValue)) {
					for (let index = 0; index < currentValue.length; index++) {
						for (const subRule of subRules) {
							const subMsg = await checkFormRule(subRule, currentValue[index], currentValue, label)
							if (subMsg != '') {
								const hasSubMessage = subRule.message != null && subRule.message != ''
								const hasParentMessage = rule.message != null && rule.message != ''
								return hasSubMessage ? subMsg : (hasParentMessage ? formRuleMessage(rule, label, undefined, 'invalid') : subMsg)
							}
						}
					}
				} else if (currentValue != null && typeof currentValue == 'object') {
					for (const subKey of formObjectKeys(currentValue)) {
						if (isUnsafeFormKey(subKey)) continue
						for (const subRule of subRules) {
							const subMsg = await checkFormRule(subRule, currentValue[subKey], currentValue, subKey)
							if (subMsg != '') {
								const hasSubMessage = subRule.message != null && subRule.message != ''
								const hasParentMessage = rule.message != null && rule.message != ''
								return hasSubMessage ? subMsg : (hasParentMessage ? formRuleMessage(rule, label, undefined, 'invalid') : subMsg)
							}
						}
					}
				}
			}
		}
		// fields：嵌套对象或数组按子键校验
		if (rule.fields != null && typeof rule.fields == 'object' && currentValue != null && typeof currentValue == 'object') {
			for (const subKey of formObjectKeys(rule.fields)) {
				if (isUnsafeFormKey(subKey)) continue
				const subRules = normalizeFormRules(rule.fields[subKey])
				for (const subRule of subRules) {
					const subMsg = await checkFormRule(subRule, currentValue[subKey], currentValue, subKey)
					if (subMsg != '') {
						return subMsg
					}
				}
			}
		}
	}

	if (rule.validator != null && typeof rule.validator == 'function') {
		const msg = await runCustomValidator(rule.validator, rule, currentValue, source, label)
		if (msg != '') {
			return msg
		}
	}

	if (rule.asyncValidator != null && typeof rule.asyncValidator == 'function') {
		const msg = await runCustomValidator(rule.asyncValidator, rule, currentValue, source, label)
		if (msg != '') {
			return msg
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
 * @param source 整份表单数据
 * @param resolvedKey 可选的预归一化字段键
 */
export async function validateResolvedFormRules(
	value: any,
	rules: FormRule[],
	label: string,
	prop: FormPath,
	source: any,
	resolvedKey?: string
): Promise<FormIssue | null> {
	const field = resolvedKey ?? formPathKey(prop)
	if (field == '' || rules.length == 0) {
		return null
	}
	for (const rule of rules) {
		const message = await checkFormRule(rule, value, source, label)
		if (message != '') {
			return {
				field: field,
				message: message,
				fieldValue: value,
				path: normalizeFormPath(prop)
			}
		}
	}
	return null
}

/**
 * 校验单个字段，返回第一条失败项；通过时返回 null。
 *
 * @param value 字段值
 * @param rawRules 规则数组或单条规则
 * @param trigger 触发时机
 * @param source 整份表单数据，供 validator / asyncValidator 使用
 * @param defaultLabel 字段标签
 * @param prop 字段路径
 * @param defaultTrigger 字段默认触发时机（单值或数组）
 */
export async function validateFormRules(
	value: any,
	rawRules: FormRule | FormRule[] | null | undefined,
	trigger: FormTrigger,
	source: any,
	defaultLabel: string,
	prop: FormPath,
	defaultTrigger?: FormTriggerOption
): Promise<FormIssue | null> {
	const field = formPathKey(prop)
	if (field == '') {
		return null
	}
	const rules = formRulesForTrigger(rawRules, trigger, defaultTrigger)
	if (rules.length == 0) {
		return null
	}
	return validateResolvedFormRules(value, rules, defaultLabel, prop, source, field)
}
