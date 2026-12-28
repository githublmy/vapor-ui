/**
 * vp-read-more 展开更多纯逻辑模块（零框架依赖）
 *
 * 抽离折叠行数归一化、有效行高与折叠高度计算、超行判定与受控/非受控展开态收敛，
 * 供组件本体与回归测试共用。
 */

import { resolveSizeToken } from '../../utils/style'

/** 与 index.scss 的 $vp-read-more-sizes 行高列保持一致 */
export const READ_MORE_LINE_HEIGHT_TABLE : Record<string, number> = {
	mini: 16,
	small: 18,
	base: 22,
	medium: 24,
	large: 28
}

/** 折叠行数归一化：非有限值回退默认 3，小数向下取整，至少 1 行 */
export function resolveReadMoreMaxLines(rawLines : any) : number {
	if (typeof rawLines != 'number' || !Number.isFinite(rawLines)) {
		return 3
	}
	const lines = Math.floor(rawLines)
	return lines > 0 ? lines : 1
}

/** 有效单行行高：优先使用单行参考节点实测值，否则回退 size 档位表 */
export function resolveReadMoreLineHeight(measuredLineHeight : number, size : string) : number {
	if (typeof measuredLineHeight == 'number' && Number.isFinite(measuredLineHeight) && measuredLineHeight > 0) {
		return measuredLineHeight
	}
	return resolveSizeToken(size, READ_MORE_LINE_HEIGHT_TABLE, 'medium')
}

/** 折叠高度（px）：向上取整避免半像素裁切文字底边 */
export function computeReadMoreCollapsedHeight(maxLines : number, effectiveLineHeight : number) : number {
	return Math.ceil(maxLines * effectiveLineHeight)
}

/** 是否超行：将实测自然高度换算成四舍五入行数，与 maxLines 比较 */
export function isReadMoreOverflow(
	contentHeight : number,
	effectiveLineHeight : number,
	maxLines : number
) : boolean {
	if (!Number.isFinite(contentHeight) || contentHeight <= 0 || !Number.isFinite(effectiveLineHeight) || effectiveLineHeight <= 0) {
		return false
	}
	const measuredLines = Math.round(contentHeight / effectiveLineHeight)
	return measuredLines > maxLines
}

/** 收敛当前是否折叠：受控 expanded 非空时优先，否则回退内部非受控状态 */
export function resolveReadMoreCollapsed(
	expanded : boolean | null | undefined,
	innerExpanded : boolean
) : boolean {
	const current = expanded != null ? expanded : innerExpanded
	return !current
}
