/**
 * vp-load-more 加载更多状态条纯逻辑
 *
 * 抽离状态归一化、文案解析、可点击判定、线型与样式拼装，便于独立回归测试。
 */

import { normalizeLength, normalizeSize, resolveEnum } from '../../utils/style'
import type { LoadMoreLineStyle, LoadMoreLoadingMode, LoadMoreStatus } from './types'

const VALID_STATUSES : readonly LoadMoreStatus[] = ['loadmore', 'loading', 'nomore', 'error']
const VALID_LOADING_MODES : readonly LoadMoreLoadingMode[] = ['circular', 'dots']
const VALID_LINE_STYLES : readonly LoadMoreLineStyle[] = ['solid', 'dashed', 'dotted']

/** 归一化状态值 */
export function resolveLoadMoreStatus(raw : any) : LoadMoreStatus {
	return resolveEnum(raw, VALID_STATUSES, 'loadmore')
}

/** 归一化加载指示器形态 */
export function resolveLoadMoreLoadingMode(raw : any) : LoadMoreLoadingMode {
	return resolveEnum(raw, VALID_LOADING_MODES, 'circular')
}

/** 归一化两侧分割线线型 */
export function resolveLoadMoreLineStyle(raw : any) : LoadMoreLineStyle {
	return resolveEnum(raw, VALID_LINE_STYLES, 'solid')
}

/** 是否可点击触发操作（loadmore 与 error 状态可交互） */
export function isLoadMoreInteractive(status : LoadMoreStatus) : boolean {
	return status == 'loadmore' || status == 'error'
}

/** 是否展示两侧装饰分割线（仅在开启 line 且处于非 loading 或全部状态按需展示） */
export function shouldShowLoadMoreLines(line : boolean, status : LoadMoreStatus, hasContent : boolean) : boolean {
	if (!line || !hasContent) {
		return false
	}
	// loading 态默认无分割线更清爽，其余状态均展示分割线
	return status != 'loading'
}

/** 解析当前状态的默认显示文案（优先用户传入，其次语言包兜底） */
export function resolveLoadMoreText(options : {
	status : LoadMoreStatus
	loadmoreText? : string | null
	loadingText? : string | null
	nomoreText? : string | null
	errorText? : string | null
	defaults : {
		loadmore : string
		loading : string
		nomore : string
		error : string
	}
}) : string {
	const { status, defaults } = options
	if (status == 'loading') {
		return options.loadingText != null ? options.loadingText : defaults.loading
	}
	if (status == 'nomore') {
		return options.nomoreText != null ? options.nomoreText : defaults.nomore
	}
	if (status == 'error') {
		return options.errorText != null ? options.errorText : defaults.error
	}
	return options.loadmoreText != null ? options.loadmoreText : defaults.loadmore
}

/** 拼装外层上下外边距样式 */
export function buildLoadMoreRootStyle(
	marginTop : number | string | null | undefined,
	marginBottom : number | string | null | undefined
) : string {
	const parts : string[] = []
	const mt = normalizeLength(marginTop, { allowZero: true, allowPercent: false })
	const mb = normalizeLength(marginBottom, { allowZero: true, allowPercent: false })
	if (mt != '') {
		parts.push(`margin-top:${mt};`)
	}
	if (mb != '') {
		parts.push(`margin-bottom:${mb};`)
	}
	return parts.join('')
}

/** 拼装文字字号与自定义色内联样式 */
export function buildLoadMoreTextStyle(
	fontSize : number | string | null | undefined,
	color : string | null | undefined
) : string {
	const parts : string[] = []
	const fs = normalizeSize(fontSize)
	if (fs != '') {
		parts.push(`font-size:${fs};`)
	}
	const c = typeof color == 'string' ? color.trim() : ''
	if (c != '') {
		parts.push(`color:${c};`)
	}
	return parts.join('')
}

/** 拼装两侧装饰线样式 */
export function buildLoadMoreLineStyle(
	lineStyle : LoadMoreLineStyle,
	lineColor : string | null | undefined
) : string {
	const parts : string[] = []
	if (lineStyle != 'solid') {
		parts.push(`border-top-style:${lineStyle};`)
	}
	const c = typeof lineColor == 'string' ? lineColor.trim() : ''
	if (c != '') {
		parts.push(`border-top-color:${c};`)
	}
	return parts.join('')
}
