/**
 * vp-captcha 图形字符验证码组件类型定义
 */

export type CaptchaMode = 'alphanumeric' | 'math' | 'image'

export type CaptchaCharType = 'mixed' | 'number' | 'letter' | 'upper' | 'lower'

export type CaptchaDifficulty = 'easy' | 'medium' | 'hard'

export type CaptchaStatus = 'active' | 'loading' | 'expired' | 'error'

export type CaptchaSize = 'small' | 'medium' | 'large'

export type CaptchaChallenge = {
	/** 生效模式：alphanumeric 字符 / math 算术 */
	mode : 'alphanumeric' | 'math'
	/** 画布上显示的完整文本（如 "7K9M" 或 "7+5=?"） */
	displayText : string
	/** 用于校验比对的标准答案（如 "7K9M" 或 "12"） */
	answer : string
	/** 拆分为逐字符数组，便于逐字随机旋转偏移绘制 */
	chars : string[]
}

export type CaptchaGlyphLayout = {
	char : string
	x : number
	y : number
	fontSize : number
	angle : number
	color : string
}

export type CaptchaChangePayload = {
	/** 校验答案（字符模式为验证码本身，算术模式为运算结果字符串） */
	code : string
	/** 图形上显示的文案 */
	displayText : string
	/** 当前生成模式 */
	mode : CaptchaMode
}

export type CaptchaInstance = {
	/** 重新生成本地验证码或派发服务端图片刷新事件，返回新答案（图片模式返回空串） */
	refresh : () => string
	/** 校验用户输入是否与当前本地验证码匹配（图片模式恒返回 false，应由服务端校验） */
	validate : (input : string) => boolean
	/** 获取当前标准答案 */
	getCode : () => string
	/** 获取当前显示文案 */
	getDisplayText : () => string
	/** 导出当前本地 Canvas 图形验证码的 DataURL */
	toDataURL : (type? : string, quality? : number) => Promise<string>
}
