/**
 * vp-skeleton / vp-skeleton-item 骨架屏类型与上下文约定
 */

/** vp-skeleton 向子 vp-skeleton-item 提供的通道名（字符串通道，跨插件/宿主模块通用） */
export const VAPOR_SKELETON_CONTEXT_KEY = 'vaporSkeleton'

/** 骨架动画模式 */
export type SkeletonAnimation = 'pulse' | 'shimmer' | 'none'

/** 内置骨架预设布局 */
export type SkeletonPreset = 'paragraph' | 'list' | 'card' | 'avatar-text'

/** 头像占位形状 */
export type SkeletonAvatarShape = 'circle' | 'square'

/** 原子骨架块形态 */
export type SkeletonItemVariant = 'text' | 'title' | 'rect' | 'circle' | 'avatar' | 'image' | 'button'

/** 段落行描述 */
export type SkeletonRowDescriptor = {
	index : number
	width : string
	height : string
	marginTop : string
}

/** 父容器向 vp-skeleton-item 注入的上下文 */
export type SkeletonContext = {
	animated : () => boolean
	animation : () => SkeletonAnimation
	round : () => boolean
	bgColor : () => string
}
