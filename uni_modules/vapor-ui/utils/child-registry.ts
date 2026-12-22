/**
 * vapor-ui 通用父子有序项注册表
 *
 * 供 vp-collapse / vp-steps 等「父容器 + 声明式子项」组件复用，
 * 统一管理子项登记、原地更新、卸载移除与序号/首末位置查询，避免各组件重复编写注册表样板。
 */

export type ChildRegistryPosition = {
	index : number
	total : number
	isFirst : boolean
	isLast : boolean
}

export type ChildRegistry<T> = {
	/** 登记或原地更新指定 uid 的记录 */
	upsert(uid : number, payload : T) : void
	/** 注销指定 uid 的记录 */
	remove(uid : number) : void
	/** 获取当前按登记顺序排列的全部记录 */
	list() : Array<{ uid : number; data : T }>
	/** 查询指定 uid 的下标（未登记返回 -1） */
	indexOf(uid : number) : number
	/** 查询指定 uid 的顺序与首末位信息 */
	getPosition(uid : number) : ChildRegistryPosition
	/** 当前已登记总数 */
	size() : number
}

/**
 * 创建按挂载顺序维护的轻量有序注册表。
 */
export function createChildRegistry<T>() : ChildRegistry<T> {
	const records : Array<{ uid : number; data : T }> = []

	function findIndex(uid : number) : number {
		for (let i = 0; i < records.length; i++) {
			if (records[i].uid == uid) {
				return i
			}
		}
		return -1
	}

	return {
		upsert(uid : number, payload : T) : void {
			const idx = findIndex(uid)
			if (idx >= 0) {
				records[idx].data = payload
				return
			}
			records.push({ uid, data: payload })
		},
		remove(uid : number) : void {
			const idx = findIndex(uid)
			if (idx >= 0) {
				records.splice(idx, 1)
			}
		},
		list() : Array<{ uid : number; data : T }> {
			return records.slice()
		},
		indexOf(uid : number) : number {
			return findIndex(uid)
		},
		getPosition(uid : number) : ChildRegistryPosition {
			const total = records.length
			const index = findIndex(uid)
			return {
				index,
				total,
				isFirst: index == 0,
				isLast: index >= 0 && index == total - 1
			}
		},
		size() : number {
			return records.length
		}
	}
}
