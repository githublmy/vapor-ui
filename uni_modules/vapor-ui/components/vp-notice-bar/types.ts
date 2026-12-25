/**
 * vp-notice-bar 通告栏组件类型定义
 */

/** 通告栏语义配色类型 */
export type NoticeBarType = 'warning' | 'primary' | 'success' | 'danger' | 'info'

/** 通告栏滚动方向 */
export type NoticeBarDirection = 'horizontal' | 'vertical'

/** 通告栏右侧动作模式 */
export type NoticeBarMode = '' | 'closeable' | 'link'

/** 横向/纵向滚动控制策略：auto 为自动溢出/多条时滚动，true 强制滚动，false 禁用滚动 */
export type NoticeBarScrollable = boolean | 'auto'

/** 通告栏组件暴露的命令式实例方法 */
export type NoticeBarInstance = {
	/** 重置滚动位置并重新测量容器与内容宽度 */
	reset : () => void
	/** 暂停当前滚动或纵向轮播 */
	pause : () => void
	/** 恢复当前滚动或纵向轮播 */
	play : () => void
}
