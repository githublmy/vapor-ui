/**
 * vp-upload 文件上传组件类型定义
 * 供组件自身与纯逻辑模块（upload-logic.ts）复用
 */

import type { VpUploadFile, VpUploadProgress, VpUploadStatus } from '../../utils/upload'

export type { VpUploadFile, VpUploadProgress, VpUploadStatus }

/**
 * 选择器类型（决定打开哪个系统面板），与文件项自身的 fileType 无关：
 * 后者是单个文件的实际类型 image / video / audio / file
 */
export type VpUploadPickType = 'image' | 'video' | 'all' | 'mix'

/** 列表形态 */
export type VpUploadMode = 'grid' | 'list'

/** 上传任务表记录：追踪 key、原生 task、独立中断态、幂等结算态与临时缓存路径 */
export type VpUploadTaskRecord = {
	key : string
	task : UploadTask | null
	/** 自增序号：精准定位和清理属于自己的那条记录 */
	seq : number
	/** 独立中断态：仅作用于本次任务，不影响同一 key 立刻重传的新任务 */
	aborted : boolean
	/** 幂等结算标记：防止 abort() 与平台 complete 双重扣减 pending */
	settled : boolean
	/** Android content:// 落盘产生的临时缓存路径，任务结束时清理 */
	tempCachePath : string
}

/** 选定文件经过后缀过滤、去重与上限截断后的结算结果 */
export type VpUploadAcceptResult = {
	added : VpUploadFile[]
	rejected : string[]
	exceeded : boolean
}

/** 图片大图预览参数计划 */
export type VpUploadImagePreviewPlan = {
	urls : string[]
	currentIndex : number
}
