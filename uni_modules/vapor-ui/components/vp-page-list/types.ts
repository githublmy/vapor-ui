/**
 * vp-page-list 分页列表类型定义
 * 供组件自身与业务页面复用（事件参数、实例 ref 类型、setList 同步选项）
 */

/** 列表加载状态：idle 未请求过 / more 可继续加载 / loading 加载中 / noMore 没有更多 / error 加载失败 */
export type PageListStatus = 'idle' | 'more' | 'loading' | 'noMore' | 'error'

/** 分页请求的归一化结果 */
export type PageListResult = {
	list : any[]
	/** 总条数，-1 表示外部未提供 */
	total : number
	/** 是否还有下一页，null 表示外部未提供 */
	hasMore : boolean | null
}

/** 分页请求返回值结构（允许直接返回数组或对象） */
export type PageListResponse = any[] | {
	list : any[]
	total? : number
	hasMore? : boolean
}

/** 分页请求函数签名 */
export type PageListRequest = (page : number, size : number) => Promise<PageListResponse> | PageListResponse | any

/** 列表项唯一 key 提取方式：字段名或取值函数 */
export type PageListItemKey = string | ((item : any, index : number) => string | number)

/** 列表项复用池 type 提取方式：字段名或取值函数（不同结构卡片返回不同整数，请避开组件保留的 9001~9004） */
export type PageListItemType = string | ((item : any, index : number) => number)

/** 一次请求成功的参数 */
export type PageListSuccessEvent = {
	page : number
	list : any[]
	hasMore : boolean
	/** 总条数，-1 表示请求未提供 */
	total : number
}

/** 一次请求失败的参数 */
export type PageListErrorEvent = {
	page : number
	error : any
}

/** setList 可选同步参数：局部增删改后可按需同步 total / status / pageNo */
export type PageListSetListOptions = {
	/** 同步更新总条数（非负有限数生效） */
	total? : number
	/** 显式指定更新后的列表状态 */
	status? : PageListStatus
	/** 显式指定更新后的当前页码 */
	pageNo? : number
	/** 是否作废当前在途请求（默认 true，防止旧请求返回后覆盖局部修改） */
	abortPending? : boolean
}

/** vp-page-list 对外暴露的组件实例方法类型 */
export type PageListInstance = {
	refresh : () => void
	silentRefresh : () => void
	loadMore : () => void
	retry : () => void
	reload : () => void
	scrollToTop : () => void
	setList : (nextList : any[], options? : PageListSetListOptions) => void
	measure : () => void
	getList : () => any[]
	getPageNo : () => number
	getTotal : () => number
	getStatus : () => PageListStatus
	isRefreshing : () => boolean
}
