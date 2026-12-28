import type { InjectionKey } from 'vue'
import type { ChildRegistryPosition } from '../../utils/child-registry'

/** 排列方向 */
export type SpaceDirection = 'horizontal' | 'vertical'

/** 预设间距档位 */
export type SpacePresetSize = 'mini' | 'small' | 'medium' | 'large'

/** 间距入参：预设档位 / 单值长度 / [水平间距, 垂直间距] 二元组 */
export type SpaceSize = SpacePresetSize | number | string | Array<number | string>

/** 交叉轴对齐方式 */
export type SpaceAlign = 'start' | 'center' | 'end' | 'stretch' | 'baseline'

/** 主轴对齐方式 */
export type SpaceJustify = 'start' | 'center' | 'end' | 'space-between' | 'space-around' | 'space-evenly'

/** 归一化后的行列间距（px） */
export type ResolvedSpaceGap = {
	columnPx : number
	rowPx : number
}

/** vp-space 提供给 vp-space-item 的上下文 */
export type SpaceContext = {
	createUid() : number
	registerItem(uid : number) : void
	unregisterItem(uid : number) : void
	getItemPosition(uid : number) : ChildRegistryPosition
	getDirection() : SpaceDirection
	getWrap() : boolean
	getFill() : boolean
	getGap() : ResolvedSpaceGap
	getSplitText() : string
}

export const VAPOR_SPACE_KEY : InjectionKey<SpaceContext> = Symbol('vp-space')
