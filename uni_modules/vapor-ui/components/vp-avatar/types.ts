/**
 * vp-avatar 头像组件类型定义
 */

/** 预设语义配色类型 */
export type AvatarType = 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'info'

/** 语义色板类型（供 randomBgColor 自动分配） */
export type AvatarSemanticType = 'primary' | 'success' | 'warning' | 'danger' | 'info'

/** 预设尺寸档位 */
export type AvatarPresetSize = 'mini' | 'small' | 'medium' | 'large'

/** 尺寸入参：预设档位、数字（px）或带单位长度字符串 */
export type AvatarSize = AvatarPresetSize | number | string

/** 头像形状 */
export type AvatarShape = 'circle' | 'square'

/** 原生 image 裁剪缩放模式 */
export type AvatarImageMode =
	| 'scaleToFill'
	| 'aspectFit'
	| 'aspectFill'
	| 'widthFix'
	| 'heightFix'
	| 'top'
	| 'bottom'
	| 'center'
	| 'left'
	| 'right'
	| 'top left'
	| 'top right'
	| 'bottom left'
	| 'bottom right'

/** 头像当前展示内容模式 */
export type AvatarContentMode = 'slot' | 'image' | 'error-slot' | 'text' | 'icon' | 'empty'
