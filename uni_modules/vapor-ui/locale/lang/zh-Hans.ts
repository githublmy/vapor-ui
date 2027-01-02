import type { LocaleMessages } from '../types'

/**
 * vapor-ui 简体中文语言包（默认内置）
 */
export const zhHans : LocaleMessages = {
	common: {
		confirm: '确定',
		cancel: '取消',
		retry: '重试',
		clear: '清除',
		loading: '加载中...',
		unknownError: '未知错误'
	},
	actionSheet: {
		cancel: '取消'
	},
	modal: {
		confirm: '确定',
		cancel: '取消'
	},
	picker: {
		confirm: '确定',
		cancel: '取消'
	},
	datetimePicker: {
		confirm: '确定',
		cancel: '取消',
		year: '{value}年',
		month: '{value}月',
		day: '{value}日',
		hour: '{value}时',
		minute: '{value}分',
		second: '{value}秒'
	},
	calendar: {
		title: '选择日期',
		confirm: '确定',
		cancel: '取消',
		today: '今天',
		yesterday: '昨天',
		tomorrow: '明天',
		lastWeek: '一周前',
		nextWeek: '一周后',
		todayShort: '今',
		yearMonth: '{year}年{month}月',
		year: '{year}年',
		weekdays: '日,一,二,三,四,五,六',
		monthNames: '1月,2月,3月,4月,5月,6月,7月,8月,9月,10月,11月,12月',
		rangeStart: '开始',
		rangeEnd: '结束',
		rangeSameDay: '开始/结束',
		last7Days: '近7天',
		last30Days: '近30天',
		thisWeek: '本周',
		thisMonth: '本月'
	},
	calendarDatetime: {
		title: '选择日期时间',
		confirm: '确定',
		cancel: '取消',
		clear: '清空',
		timeLabel: '选择时间',
		hour: '{value}时',
		minute: '{value}分',
		second: '{value}秒'
	},
	tag: {
		close: '关闭标签'
	},
	empty: {
		default: '暂无数据',
		search: '暂无搜索结果',
		network: '网络连接异常',
		error: '加载失败，请稍后重试',
		permission: '暂无访问权限'
	},
	dragCell: {
		deleteIdle: '拖到此处删除',
		deleteActive: '松手删除'
	},
	input: {
		clear: '清除输入',
		showPassword: '显示密码',
		hidePassword: '隐藏密码'
	},
	numberBox: {
		decrease: '减少',
		increase: '增加'
	},
	noticeBar: {
		close: '关闭通告'
	},
	notify: {
		close: '关闭通知'
	},
	numberKeyboard: {
		confirm: '完成',
		delete: '删除',
		close: '收起键盘'
	},
	plateKeyboard: {
		title: '车牌号键盘',
		confirm: '完成',
		clear: '清空',
		delete: '删除',
		close: '收起键盘',
		provinceTab: '省',
		alnumTab: 'ABC',
		newEnergy: '新能源',
		newEnergyShort: '新',
		ordinary: '普通车牌',
		special: '特种车牌',
		invalid: '车牌号格式不完整或有误'
	},
	rate: {
		ariaLabel: '评分'
	},
	codeInput: {
		ariaLabel: '验证码输入'
	},
	code: {
		startText: '获取验证码',
		changeText: '{seconds}s 后重新获取',
		endText: '重新获取',
		loadingText: '发送中...'
	},
	slideVerify: {
		title: '安全验证',
		hint: '向右拖动滑块完成验证',
		puzzleHint: '向右拖动滑块填充拼图',
		verifying: '正在校验...',
		success: '验证通过',
		successTime: '验证通过 · 用时 {seconds}s',
		fail: '验证失败，请重试',
		refresh: '刷新',
		close: '关闭',
		loading: '拼图加载中...',
		loadError: '图片加载失败，点击刷新'
	},
	captcha: {
		ariaLabel: '图形验证码，点击刷新',
		loading: '加载中...',
		expired: '已过期，点击刷新',
		error: '加载失败，点击重试',
		refresh: '换一张'
	},
	popup: {
		close: '关闭弹窗'
	},
	image: {
		loading: '加载中...',
		error: '加载失败'
	},
	qrcode: {
		loading: '加载中...',
		expired: '二维码已过期',
		refresh: '点击刷新',
		scanned: '已扫描',
		overflow: '内容超出二维码容量上限',
		unavailable: '当前环境不支持画布渲染'
	},
	barcode: {
		invalid: '条形码数据格式无效',
		unavailable: '当前环境不支持画布渲染'
	},
	signature: {
		placeholder: '请在此处签名',
		landscapePlaceholder: '请横向手写签名',
		undo: '撤销',
		redo: '重做',
		clear: '清空',
		confirm: '确认',
		unavailable: '当前环境不支持画布渲染'
	},
	pageList: {
		loading: '正在加载…',
		more: '上滑加载更多',
		noMore: '没有更多了',
		error: '加载失败，点击重试',
		empty: '暂无数据',
		refresherPulling: '下拉刷新',
		refresherRelease: '松开立即刷新',
		refresherRefreshing: '正在刷新…'
	},
	readMore: {
		expand: '展开更多',
		collapse: '收起'
	},
	search: {
		placeholder: '请输入搜索关键词',
		action: '搜索',
		clear: '清除搜索'
	},
	select: {
		placeholder: '请选择',
		searchPlaceholder: '输入关键词搜索',
		empty: '暂无选项',
		loading: '加载中…',
		loadMore: '加载更多',
		pullUpLoadMore: '上拉加载更多',
		noMore: '没有更多了'
	},
	cascader: {
		title: '请选择',
		placeholder: '请选择',
		empty: '暂无数据',
		loading: '加载中…',
		loadFailed: '加载失败，点击重试',
		confirm: '确定'
	},
	dropdownMenu: {
		empty: '暂无选项'
	},
	table: {
		empty: '暂无数据',
		loading: '加载中...',
		summary: '合计',
		selectAll: '全选',
		selectRow: '选择行',
		expandRow: '展开行',
		collapseRow: '收起行'
	},
	waterfall: {
		empty: '暂无内容',
		loading: '加载中...'
	},
	pagination: {
		prev: '上一页',
		next: '下一页'
	},
	backTop: {
		ariaLabel: '回到顶部'
	},
	swiper: {
		prev: '上一张',
		next: '下一张',
		empty: '暂无轮播内容',
		loadError: '图片加载失败'
	},
	imagePreview: {
		close: '关闭预览',
		prev: '上一张',
		next: '下一张',
		zoomIn: '放大',
		zoomOut: '缩小',
		rotateLeft: '向左旋转',
		rotateRight: '向右旋转',
		reset: '还原比例',
		download: '保存图片',
		loadError: '图片加载失败',
		retry: '点击重试',
		saveSuccess: '已保存到相册',
		saveFailed: '保存失败'
	},
	imageCropper: {
		title: '裁剪图片',
		cancel: '取消',
		confirm: '完成',
		reset: '重置',
		rotateLeft: '左旋',
		rotateRight: '右旋',
		flipX: '水平翻转',
		flipY: '垂直翻转',
		chooseImage: '换图',
		ratioFree: '自由',
		ratioCircle: '圆形',
		loading: '图片加载中...',
		cropping: '裁剪中...',
		loadError: '图片加载失败',
		retry: '点击重试',
		unavailable: '当前环境不支持画布裁剪'
	},
	indexBar: {
		ariaLabel: '索引导航栏'
	},
	sidebar: {
		ariaLabel: '侧边导航'
	},
	loadMore: {
		loadmore: '点击加载更多',
		loading: '正在加载…',
		nomore: '没有更多了',
		error: '加载失败，点击重试'
	},
	alert: {
		close: '关闭提示'
	},
	shareSheet: {
		cancel: '取消'
	},
	tree: {
		loading: '加载中...',
		searchPlaceholder: '输入关键字搜索',
		searchEmpty: '未找到匹配结果',
		empty: '暂无数据'
	},
	treeSelect: {
		title: '请选择',
		placeholder: '请选择',
		confirm: '确定',
		cancel: '取消',
		clear: '清空',
		selectedCount: '已选 {count} 项',
		selectedLabel: '已选：{label}',
		expandAll: '展开全部',
		collapseAll: '收起全部'
	},
	upload: {
		chooseImage: '选择图片',
		chooseVideo: '选择视频',
		chooseFile: '选择文件',
		uploading: '上传中 {progress}%',
		success: '已上传',
		failed: '上传失败',
		ready: '待上传',
		reupload: '重新上传',
		deleteFile: '删除文件',
		chooseFailed: '选择失败',
		readFileFailed: '无法读取所选文件：{message}',
		initFailed: '上传初始化失败',
		oversize: '文件大小超出限制',
		beforeUploadFailed: '上传校验未通过'
	},
	form: {
		defaultField: '',
		required: '{label}必填',
		whitespace: '{label}不能为空格',
		type: '{label}格式不正确',
		enum: '{label}超出可选范围',
		len: '{label}必须等于 {len}',
		length: '{label}长度必须为 {len}',
		between: '{label}必须介于 {min} 和 {max} 之间',
		min: '{label}不能小于 {min}',
		max: '{label}不能大于 {max}',
		lengthBetween: '{label}长度必须在 {min} 到 {max} 之间',
		minLength: '{label}长度不能少于 {min}',
		maxLength: '{label}长度不能超过 {max}',
		pattern: '{label}格式不匹配',
		invalid: '{label}校验未通过'
	},
	request: {
		timeout: '请求超时',
		serverError: '服务端系统错误',
		parseJsonFailed: '响应 JSON 解析失败',
		parseErrorJsonFailed: '错误信息 JSON 解析失败',
		jsonTypeError: 'JSON 解析类型转换失败',
		networkBroken: '网络中断',
		invalidData: 'data 参数类型不合法',
		invalidUrl: 'URL 格式不合法',
		cronetFailed: 'Cronet 模块加载失败',
		systemError: '请求系统错误'
	}
}

export default zhHans
