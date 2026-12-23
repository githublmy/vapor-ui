/**
 * vapor-ui 窗口信息安全读取工具
 *
 * 统一封装跨端 `uni.getWindowInfo()` 容错读取，避免各组件重复编写存在性判断与 try/catch。
 */

/** 安全读取当前窗口信息（失败或当前端不支持时返回 null） */
export function readWindowInfo() : any | null {
	try {
		if (typeof uni.getWindowInfo == 'function') {
			return uni.getWindowInfo()
		}
	} catch (_e) {}
	return null
}

/** 提取正有限数值，否则回退默认值 */
export function readPositiveWindowNumber(raw : any, fallback : number = 0) : number {
	return typeof raw == 'number' && Number.isFinite(raw) && raw > 0 ? raw : fallback
}

/** 提取非负有限数值，否则回退默认值 */
export function readNonNegativeWindowNumber(raw : any, fallback : number = 0) : number {
	return typeof raw == 'number' && Number.isFinite(raw) && raw >= 0 ? raw : fallback
}
