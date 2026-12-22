/**
 * vapor-ui 文本输入类组件共享内核（供 vp-input / vp-textarea / vp-search 复用）
 *
 * 统一封装：
 *   1. 受控 / 非受控模式判定（vnode.props）与安全字符串归一化；
 *   2. UTF-16 代理对安全截断（不劈裂 emoji）；
 *   3. Web 端 IME 组词期间跳过强制截断，并在失焦 / 清空 / 禁用时自动复位 IME 与焦点态；
 *   4. 跨端 focus() / blur()（兼容微信小程序 / 鸿蒙蒸汽端无原生 .focus()/.blur()）；
 *   5. 所属 vp-form-item 的 blur 校验联动与边框色内联样式计算。
 */

import { computed, getCurrentInstance, inject, nextTick, ref, watch } from 'vue'
import type { ComputedRef, Ref } from 'vue'
import { FormFieldContext, VAPOR_FORM_FIELD_KEY } from './form'

/** 按 maxlength 安全截断，避免在 UTF-16 代理对（emoji）中间劈裂产生乱码 */
export function truncateByMaxlength(text : string, max : number) : string {
	const limit = Math.floor(max)
	if (limit < 0 || text.length <= limit) {
		return text
	}
	if (limit == 0) {
		return ''
	}
	let end = limit
	const lastCode = text.charCodeAt(end - 1)
	if (lastCode >= 0xD800 && lastCode <= 0xDBFF) {
		end -= 1
	}
	return text.substring(0, end)
}

/** 构造输入框常温边框色内联样式（none 变体不注入，underline 仅覆盖底边） */
export function buildInputBorderStyle(themeColor : string, variant : string) : Record<string, string> {
	if (themeColor == '' || variant == 'none') {
		return {}
	}
	if (variant == 'underline') {
		return { borderBottomColor: themeColor }
	}
	return { borderColor: themeColor }
}

export type UseTextInputOptions = {
	elRef : Ref<any>
	getModelValue : () => any
	getMaxlength : () => number
	getDisabled : () => boolean
	getReadonly : () => boolean
	getFocus : () => boolean
	initialFocus? : boolean
	onUpdateModel : (value : string) => void
	onChangeValue? : (value : string) => void
	onInputEvent? : (event : any, value : string) => void
	onComposingInputEvent? : (event : any) => void
	onFocusEvent? : (event : any) => void
	onBlurEvent? : (event : any) => void
	onClearEvent? : () => void
}

export function useTextInput(options : UseTextInputOptions) {
	const formField = inject<FormFieldContext | null>(VAPOR_FORM_FIELD_KEY, null)
	const instance = getCurrentInstance()

	const isDisabled : ComputedRef<boolean> = computed<boolean>(() => {
		return options.getDisabled() || options.getReadonly()
	})

	const safeValue : ComputedRef<string> = computed<string>(() => {
		const raw = options.getModelValue()
		return raw == null ? '' : String(raw)
	})

	const normalizedMaxlength : ComputedRef<number> = computed<number>(() => {
		const raw = options.getMaxlength()
		return typeof raw == 'number' && isFinite(raw) ? Math.floor(raw) : -1
	})

	function isControlledModel() : boolean {
		const rawProps = instance != null && instance.vnode != null ? instance.vnode.props : null
		if (rawProps == null) {
			return false
		}
		return (
			'modelValue' in rawProps ||
			'model-value' in rawProps ||
			'onUpdate:modelValue' in rawProps ||
			'onUpdate:model-value' in rawProps
		)
	}

	const displayValue = ref<string>(safeValue.value)
	const initFocus = options.initialFocus !== undefined ? options.initialFocus : options.getFocus()
	const innerFocus = ref<boolean>(initFocus && !isDisabled.value)
	let isComposing = false
	let lastComposedValue : string | null = null

	watch(safeValue, (val : string) => {
		displayValue.value = val
	})

	watch(options.getFocus, (val : boolean) => {
		innerFocus.value = val && !isDisabled.value
	})

	watch(isDisabled, (disabled : boolean) => {
		if (disabled) {
			innerFocus.value = false
			isComposing = false
			lastComposedValue = null
		}
	})

	const currentText : ComputedRef<string> = computed<string>(() => {
		return isControlledModel() ? safeValue.value : displayValue.value
	})

	function syncControlledDisplay() : void {
		nextTick(() => {
			if (displayValue.value !== safeValue.value) {
				displayValue.value = safeValue.value
			}
		})
	}

	function commitValue(raw : string, event : any | null) : void {
		const max = normalizedMaxlength.value
		const value = max >= 0 ? truncateByMaxlength(raw, max) : raw
		const controlled = isControlledModel()
		if (value != raw && value == displayValue.value) {
			displayValue.value = raw
			nextTick(() => {
				displayValue.value = controlled ? safeValue.value : value
			})
		} else {
			displayValue.value = value
		}
		options.onUpdateModel(value)
		if (options.onChangeValue != null) {
			options.onChangeValue(value)
		}
		if (event != null && options.onInputEvent != null) {
			options.onInputEvent(event, value)
		}
		if (controlled) {
			syncControlledDisplay()
		}
	}

	function onInput(event : any) : void {
		if (isDisabled.value) {
			return
		}
		const raw = event != null && event.detail != null && event.detail.value != null
			? String(event.detail.value)
			: ''
		if (isComposing) {
			displayValue.value = raw
			if (options.onComposingInputEvent != null) {
				options.onComposingInputEvent(event)
			}
			return
		}
		if (lastComposedValue !== null && raw === lastComposedValue) {
			lastComposedValue = null
			if (options.onComposingInputEvent != null) {
				options.onComposingInputEvent(event)
			}
			return
		}
		lastComposedValue = null
		commitValue(raw, event)
	}

	function onCompositionStart() : void {
		isComposing = true
		lastComposedValue = null
	}

	function onCompositionEnd(event : any) : void {
		isComposing = false
		if (isDisabled.value) {
			return
		}
		const targetVal = event != null && event.target != null && event.target.value != null
			? String(event.target.value)
			: displayValue.value
		lastComposedValue = targetVal
		nextTick(() => {
			lastComposedValue = null
		})
		commitValue(targetVal, null)
	}

	function onFocus(event : any) : void {
		innerFocus.value = true
		if (options.onFocusEvent != null) {
			options.onFocusEvent(event)
		}
	}

	function onBlur(event : any) : void {
		isComposing = false
		lastComposedValue = null
		innerFocus.value = false
		if (options.onBlurEvent != null) {
			options.onBlurEvent(event)
		}
		if (formField != null) {
			formField.onFieldBlur()
		}
	}

	function onClear() : void {
		if (isDisabled.value) {
			return
		}
		isComposing = false
		lastComposedValue = null
		const controlled = isControlledModel()
		displayValue.value = ''
		options.onUpdateModel('')
		if (options.onChangeValue != null) {
			options.onChangeValue('')
		}
		if (options.onClearEvent != null) {
			options.onClearEvent()
		}
		if (controlled) {
			syncControlledDisplay()
		}
	}

	function focus() : void {
		if (isDisabled.value) {
			return
		}
		const el : any = options.elRef.value
		if (el != null && typeof el.focus == 'function') {
			el.focus()
		}
		if (innerFocus.value) {
			innerFocus.value = false
			nextTick(() => {
				if (!isDisabled.value) {
					innerFocus.value = true
				}
			})
		} else {
			innerFocus.value = true
		}
	}

	function blur() : void {
		const el : any = options.elRef.value
		if (el != null && typeof el.blur == 'function') {
			el.blur()
		}
		innerFocus.value = false
	}

	return {
		isDisabled,
		safeValue,
		normalizedMaxlength,
		displayValue,
		innerFocus,
		currentText,
		isControlledModel,
		onInput,
		onCompositionStart,
		onCompositionEnd,
		onFocus,
		onBlur,
		onClear,
		focus,
		blur
	}
}
