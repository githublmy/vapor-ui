/** 分页器尺寸档位 */
export type PaginationSize = 'small' | 'medium' | 'large'

/** 分页器形态：multi 多页码按钮，simple 仅显示「当前页 / 总页数」 */
export type PaginationMode = 'multi' | 'simple'

/** 页码条目：页码按钮或省略号 */
export type PaginationItem = {
	/** page 页码按钮，ellipsis 省略号 */
	type : 'page' | 'ellipsis'
	/** 页码；省略号为 0 */
	page : number
	/** 稳定 key */
	key : string
}
