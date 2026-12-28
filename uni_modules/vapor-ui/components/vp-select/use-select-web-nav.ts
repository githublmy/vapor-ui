/**
 * vp-select 跨端位置监听与 Web 端键盘导航、焦点管理模块
 */

import { nextTick } from 'vue'
import type { ComputedRef, Ref } from 'vue'
import { isActiveSelect } from './select-logic'
import type { SelectOptionRow, SelectTagItem } from './types'

export type UseSelectWebNavOptions = {
	visible : Ref<boolean>
	cursor : Ref<number>
	scrollTarget : Ref<string>
	footerId : string
	searchable : ComputedRef<boolean>
	displayRows : ComputedRef<SelectOptionRow[]>
	anchorRef : Ref<any>
	triggerRef : Ref<any>
	searchInputRef : Ref<any>
	footerActionRef : Ref<any>
	getDisabled : () => boolean
	getActiveLayerId : () => number
	refreshGeometry : () => void
	stepCursor : (dir : number) => void
	open : () => void
	close : (triggerBlur? : boolean) => void
	onClear : () => void
	onRemoveTag : (tag : SelectTagItem) => void
	onChooseOption : (row : SelectOptionRow) => void
	onFooterAction : () => void
}

export function useSelectWebNav(options : UseSelectWebNavOptions) {
	// #ifdef WEB
	function resolveDomNode(targetRef : any) : HTMLElement | null {
		const raw = targetRef != null ? targetRef.value : null
		if (raw == null) return null
		return (raw.$el != null ? raw.$el : raw) as HTMLElement
	}

	function onWebScroll(e : Event) : void {
		const node = resolveDomNode(options.anchorRef)
		if (node == null) return
		if (e.target === document || e.target === window || (e.target instanceof Element && e.target.contains(node))) {
			options.refreshGeometry()
		}
	}

	function onWebResize() : void {
		options.refreshGeometry()
	}

	function focusWebElement(target : HTMLElement | null) : void {
		if (target != null && typeof target.focus == 'function') {
			try {
				target.focus({ preventScroll: true })
			} catch (_e) {
				target.focus()
			}
		}
	}

	function onWebKeydown(e : KeyboardEvent) : void {
		if (e.isComposing || !options.visible.value || !isActiveSelect(options.getActiveLayerId())) {
			return
		}
		const actionEl = resolveDomNode(options.footerActionRef)
		const onFooter = actionEl != null && e.target instanceof Node && actionEl.contains(e.target)
		const searchHost = resolveDomNode(options.searchInputRef)
		const searchInput = searchHost != null
			? (searchHost.tagName == 'INPUT' ? searchHost : searchHost.querySelector('input'))
			: null
		const triggerEl = resolveDomNode(options.triggerRef)
		const primaryControl = (searchInput as HTMLElement | null) ?? triggerEl

		if (e.key == 'Tab') {
			if (actionEl != null && onFooter == e.shiftKey) {
				e.preventDefault()
				e.stopPropagation()
				if (!onFooter) {
					options.scrollTarget.value = options.footerId
				}
				focusWebElement(onFooter ? primaryControl : actionEl)
			} else {
				focusWebElement(triggerEl)
				options.close()
			}
			return
		}

		if (onFooter && (e.key == 'Enter' || e.key == ' ')) {
			e.preventDefault()
			e.stopPropagation()
			focusWebElement(primaryControl)
			options.onFooterAction()
			return
		}

		if (
			e.key != 'Escape' &&
			e.target instanceof Element &&
			(e.target.closest('.vp-select__clear') != null || e.target.closest('.vp-select__tag-close') != null)
		) {
			return
		}

		if (e.key == 'ArrowDown' || e.key == 'ArrowUp') {
			options.stepCursor(e.key == 'ArrowDown' ? 1 : -1)
		} else if (e.key == 'Escape') {
			options.close()
			focusWebElement(triggerEl)
		} else if (e.key == 'Enter' || (e.key == ' ' && !options.searchable.value)) {
			if (options.cursor.value < 0) {
				options.stepCursor(1)
			}
			const targetRow = options.displayRows.value[options.cursor.value]
			if (targetRow != null) {
				options.onChooseOption(targetRow)
			}
		} else {
			return
		}
		e.preventDefault()
		e.stopPropagation()
		if (!options.visible.value) {
			focusWebElement(triggerEl)
		}
	}

	function onTriggerKeydown(e : KeyboardEvent) : void {
		if (options.visible.value || options.getDisabled() || e.defaultPrevented) {
			return
		}
		if (e.key != 'ArrowDown' && e.key != 'ArrowUp' && e.key != 'Enter' && e.key != ' ') {
			return
		}
		e.preventDefault()
		options.open()
		if (e.key == 'ArrowDown' || e.key == 'ArrowUp') {
			options.stepCursor(e.key == 'ArrowDown' ? 1 : -1)
		}
	}

	function onClearKeydown(e : KeyboardEvent) : void {
		if (e.key != 'Enter' && e.key != ' ') {
			return
		}
		e.preventDefault()
		e.stopPropagation()
		options.onClear()
	}

	function onRemoveTagKeydown(e : KeyboardEvent, tag : SelectTagItem) : void {
		if (e.key != 'Enter' && e.key != ' ') {
			return
		}
		e.preventDefault()
		e.stopPropagation()
		options.onRemoveTag(tag)
	}

	function focusSearchInputIfFinePointer() : void {
		if (
			options.searchable.value &&
			typeof window != 'undefined' &&
			typeof window.matchMedia == 'function' &&
			window.matchMedia('(pointer: fine)').matches
		) {
			nextTick(() => {
				const host = resolveDomNode(options.searchInputRef)
				const inputEl = host != null
					? (host.tagName == 'INPUT' ? host : host.querySelector('input'))
					: null
				focusWebElement(inputEl as HTMLElement | null)
			})
		}
	}
	// #endif

	// #ifndef WEB
	const onUniWindowResize = () => {
		if (options.visible.value) {
			options.refreshGeometry()
		}
	}
	// #endif

	function bindPositionListeners() : void {
		// #ifdef WEB
		if (typeof window != 'undefined') {
			window.addEventListener('scroll', onWebScroll, true)
			window.addEventListener('keydown', onWebKeydown, true)
			window.addEventListener('resize', onWebResize)
		}
		// #endif
		// #ifndef WEB
		try {
			if (typeof uni.onWindowResize == 'function') {
				uni.onWindowResize(onUniWindowResize)
			}
		} catch (_e) {}
		// #endif
	}

	function unbindPositionListeners() : void {
		// #ifdef WEB
		if (typeof window != 'undefined') {
			window.removeEventListener('scroll', onWebScroll, true)
			window.removeEventListener('keydown', onWebKeydown, true)
			window.removeEventListener('resize', onWebResize)
		}
		// #endif
		// #ifndef WEB
		try {
			if (typeof uni.offWindowResize == 'function') {
				uni.offWindowResize(onUniWindowResize)
			}
		} catch (_e) {}
		// #endif
	}

	return {
		// #ifdef WEB
		onTriggerKeydown,
		onClearKeydown,
		onRemoveTagKeydown,
		focusSearchInputIfFinePointer,
		// #endif
		bindPositionListeners,
		unbindPositionListeners
	}
}
