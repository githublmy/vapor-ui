/**
 * vapor-ui 表单选择类组件的公共逻辑
 *
 * checkbox / checkbox-group、radio / radio-group 两组「单项 + 组」共享的
 * 取值与通信约定集中在这里，避免四个组件各写一份。
 *
 * 关键约定：
 *   - 组（group）通过 provide 暴露选中判断、开关回调与组级禁用，
 *     单项通过 inject 找到所属组；找不到组时单项退化为独立的受控组件。
 *   - 选中态一律由绑定值推导，不在任何一层另存状态：
 *     组持有值数组 / 单值，单项只读。外部改绑定值（含程序化改数组）
 *     立即反映到界面，不存在「内部态与外部绑定值」两套来源打架。
 *   - 通道名用字符串而不是 Symbol：uni_modules 插件与宿主工程是两个模块
 *     实例，同一个 .ts 会被各自解析一份，Symbol 身份不通用。
 *   - 组在 setup 阶段 provide，早于任一子组件 setup，因此单项的登记顺序
 *     就是模板书写顺序，多选组据此把输出数组排成模板顺序。
 */

/** 多选组（vp-checkbox-group）向下提供的通道名 */
export const VAPOR_CHECKBOX_GROUP_KEY = 'vaporCheckboxGroup'

/** 单选组（vp-radio-group）向下提供的通道名 */
export const VAPOR_RADIO_GROUP_KEY = 'vaporRadioGroup'

/** 单项与组约定的字段值类型：表单里常见的 string / number / boolean */
export type FieldValue = string | number | boolean

/** 组内已登记的单项：值 + 该项显式设置的 type（空串表示跟随组） */
type FormGroupEntry = {
	value : FieldValue
	explicitType : string
}

/** 组向单项暴露的能力 */
export type FormGroupContext = {
	/** 某个值当前是否处于选中态 */
	hasValue(value: FieldValue) : boolean
	/** 单项被点击时回调，由组计算新的绑定值并派发事件 */
	toggle(value: FieldValue) : void
	/** 组级禁用，单项据此与自身 disabled 做与运算 */
	disabled() : boolean
	/**
	 * 组级形态（如 radio-group 的 type），单项未自行设置 type 时跟随组。
	 * 返回空串表示组未设置，由单项自己的 type 兜底。
	 */
	groupType() : string
	/**
	 * 组的排列方向。单项据此决定是否保留纵向行距：
	 * 横向（row）排列时单项之间上下无需留白，多余的 margin-bottom
	 * 会把单项整体顶高，导致表单里与标签不同中线。
	 * 返回空串表示不在组内或组未设置方向。
	 */
	direction() : string
	/**
	 * 登记单项并返回它在组内的序号（登记顺序即模板书写顺序）。
	 * 按钮形态的单选项据此判断自己是不是首段 / 末段，好把圆角补在组的外侧。
	 * @param value 单项的值
	 * @param explicitType 单项显式设置的形态，空串表示跟随组；
	 * 组内混合形态（部分项改回圆环）时，圆环项会把两侧的按钮隔断成独立的首末段
	 */
	track(value : FieldValue, explicitType? : string) : number
	/**
	 * 改写已登记单项的值与显式形态，保留原有登记位置。
	 *
	 * 单项的 value / type 在运行时变化时调用：不改写的话登记表里仍是旧值，
	 * 旧值会永远命中 hasValue、新值永远不命中，卸载时按新值 untrack 还会漏掉旧登记项。
	 *
	 * 与「先 untrack 再 track」的区别：后者会把该项挪到登记表末尾，
	 * 破坏登记顺序即模板书写顺序的约定——多选组据此把输出数组排成模板顺序，
	 * 按钮形态的单选项据此判断紧邻分段的首末位置。
	 *
	 * @param value 单项的新值
	 * @param oldValue 单项的旧值
	 * @param explicitType 单项显式设置的形态，空串表示跟随组
	 */
	retrack(value : FieldValue, oldValue : FieldValue, explicitType? : string) : void
	/**
	 * 注销单项：组件卸载时调用。
	 * 不注销会让登记表随列表增删无限增长，并把末段判断停在已卸载的项上。
	 */
	untrack(value : FieldValue) : void
	/** 紧邻的前一项是否是按钮分段（相邻判断，不是「前面存在任意分段」） */
	hasSegmentBefore(value : FieldValue) : boolean
	/** 紧邻的后一项是否是按钮分段 */
	hasSegmentAfter(value : FieldValue) : boolean
	/**
	 * 登记数量变化时的回调：有新单项登记 / 注销时逐个触发，
	 * 已登记的单项据此重算首末位置。
	 * 返回退订函数，组件卸载时必须调用，否则回调会越积越多。
	 */
	onCountChanged(callback : () => void) : () => void
}

/**
 * 判断两个字段值是否相同：先比类型，再比值。
 *
 * 不能直接用 ==：JS 平台会做隐式类型转换，1 == '1'、true == 1 都为真，
 * 会把类型不同的值误判成同一项。也不能用 ===：UTS 里 === 是引用相等，
 * Swift 平台还不允许比较基础类型。所以这里显式判型后再用 == 比值。
 *
 * @param a 字段值
 * @param b 字段值
 */
export function isSameFieldValue(a : FieldValue, b : FieldValue) : boolean {
	if (typeof a != typeof b) {
		return false
	}
	return a == b
}

/**
 * 判断某个值是否命中已选集合。
 * 按原始值比对（string / number / boolean 各按类型相等），不做字符串化，
 * 与 vp-tree 对外输出节点原始 key 类型的约定一致。
 *
 * @param selected 已选值：多选为数组，单选为单值
 * @param target   待判断的值
 */
export function hasFieldValue(selected : FieldValue[] | FieldValue | null, target : FieldValue) : boolean {
	if (target == null || selected == null) {
		return false
	}
	const list : FieldValue[] = []
	if (Array.isArray(selected)) {
		for (let i = 0; i < selected.length; i++) {
			list.push(selected[i])
		}
	} else {
		list.push(selected)
	}
	for (let i = 0; i < list.length; i++) {
		if (isSameFieldValue(list[i], target)) {
			return true
		}
	}
	return false
}

/**
 * 生成组的提供上下文。
 *
 * @param key        provide 通道名，取 VAPOR_CHECKBOX_GROUP_KEY / VAPOR_RADIO_GROUP_KEY
 * @param selected   已选值的 getter：多选为数组，单选为单值
 * @param onToggle   点击单项时回调，参数为被点击字段的值；写回绑定值与派发事件由组组件完成
 * @param isDisabled 组级禁用的 getter
 * @param groupType  组级形态的 getter（如 radio-group 的 type），空串表示未设置
 * @param groupDirection  组排列方向的 getter（row / column）
 */
export function useFormGroup(key: string, selected: () => FieldValue[] | FieldValue | null, onToggle: (value: FieldValue) => void, isDisabled: () => boolean, groupType: () => string, groupDirection: () => string) : { context: FormGroupContext, orderedValues: () => FieldValue[] } {
	/**
	 * 单项登记表：保留原始值类型与显式 type，判等用 isSameFieldValue（类型 + 值），
	 * 与 hasFieldValue 同一套规则。
	 * 组组件在 setup 阶段 provide，早于任一子组件 setup，
	 * 因此这里的登记顺序就是模板书写顺序。
	 */
	const entries : FormGroupEntry[] = []
	const countListeners : Array<() => void> = []

	/** 登记顺序的副本，组组件据此把输出数组排成模板顺序 */
	function orderedValues() : FieldValue[] {
		const list : FieldValue[] = []
		for (let i = 0; i < entries.length; i++) {
			list.push(entries[i].value)
		}
		return list
	}

	/** 有新单项登记 / 注销时逐个通知，已登记的单项据此重算首末位置 */
	function notifyCount() : void {
		// 复制一份再遍历：回调里可能继续登记 / 注销，直接遍历原数组会漏项
		const listeners = countListeners.slice()
		for (let i = 0; i < listeners.length; i++) {
			listeners[i]()
		}
	}

	/** 按值与类型查找登记项，未登记返回 -1 */
	function indexOfValue(value : FieldValue) : number {
		for (let i = 0; i < entries.length; i++) {
			if (isSameFieldValue(entries[i].value, value)) {
				return i
			}
		}
		return -1
	}

	/** 该项在当前组配置下是否按按钮分段渲染（显式 type 优先，空串跟随组） */
	function isSegmentEntry(entry : FormGroupEntry) : boolean {
		const type = entry.explicitType != '' ? entry.explicitType : groupType()
		return type == 'button'
	}

	/** 前后紧邻项是否是按钮分段 */
	function neighborIsSegment(value : FieldValue, offset : number) : boolean {
		const index = indexOfValue(value)
		if (index == -1) {
			return false
		}
		const target = index + offset
		if (target < 0 || target >= entries.length) {
			return false
		}
		return isSegmentEntry(entries[target])
	}

	const context : FormGroupContext = {
		hasValue(value: FieldValue) : boolean {
			return hasFieldValue(selected(), value)
		},
		toggle(value: FieldValue) : void {
			onToggle(value)
		},
		disabled() : boolean {
			return isDisabled()
		},
		groupType() : string {
			return groupType()
		},
		direction() : string {
			return groupDirection()
		},
		track(value : FieldValue, explicitType : string = '') : number {
			const index = indexOfValue(value)
			if (index != -1) {
				// 重复登记（重新挂载等场景）：更新显式 type，保持原位置
				entries[index].explicitType = explicitType
				notifyCount()
				return index
			}
			entries.push({ value : value, explicitType : explicitType })
			notifyCount()
			return entries.length - 1
		},
		untrack(value : FieldValue) : void {
			const index = indexOfValue(value)
			if (index == -1) {
				return
			}
			entries.splice(index, 1)
			notifyCount()
		},
		retrack(value : FieldValue, oldValue : FieldValue, explicitType : string = '') : void {
			const oldIndex = indexOfValue(oldValue)
			if (oldIndex == -1) {
				// 旧值不在登记表里（首次登记失败等异常场景）：退化成新增
				const newIndex = indexOfValue(value)
				if (newIndex != -1) {
					entries[newIndex].explicitType = explicitType
				} else {
					entries.push({ value : value, explicitType : explicitType })
				}
				notifyCount()
				return
			}
			// 原地改写，保留登记位置：登记顺序即模板书写顺序，不能因为值变化就挪到末尾。
			// 登记表与单项保持一一对应，untrack 才能按值准确注销对应项。
			entries[oldIndex].value = value
			entries[oldIndex].explicitType = explicitType
			notifyCount()
		},
		hasSegmentBefore(value : FieldValue) : boolean {
			return neighborIsSegment(value, -1)
		},
		hasSegmentAfter(value : FieldValue) : boolean {
			return neighborIsSegment(value, 1)
		},
		onCountChanged(callback : () => void) : () => void {
			countListeners.push(callback)
			// 退订必须幂等：重复调用不能误删其他单项的回调
			let active = true
			return function() : void {
				if (!active) {
					return
				}
				active = false
				const index = countListeners.indexOf(callback)
				if (index != -1) {
					countListeners.splice(index, 1)
				}
			}
		}
	}

	provide(key, context)
	return { context, orderedValues }
}