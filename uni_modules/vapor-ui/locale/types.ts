/**
 * vapor-ui 国际化类型定义
 */

/** 翻译插值参数 */
export type LocaleParams = Record<string, string | number | boolean | null | undefined>

/** 深层可选工具类型：用于局部覆盖默认语言包中的部分词条 */
export type DeepPartial<T> = {
	[K in keyof T]? : T[K] extends Record<string, any> ? DeepPartial<T[K]> : T[K]
}

/** 单个语言包的完整结构 */
export type LocaleMessages = {
	common : {
		confirm : string
		cancel : string
		retry : string
		clear : string
		loading : string
		unknownError : string
	}
	actionSheet : {
		cancel : string
	}
	modal : {
		confirm : string
		cancel : string
	}
	picker : {
		confirm : string
		cancel : string
	}
	datetimePicker : {
		confirm : string
		cancel : string
		year : string
		month : string
		day : string
		hour : string
		minute : string
		second : string
	}
	calendar : {
		title : string
		confirm : string
		cancel : string
		today : string
		yesterday : string
		tomorrow : string
		lastWeek : string
		nextWeek : string
		todayShort : string
		yearMonth : string
		year : string
		weekdays : string
		monthNames : string
		rangeStart : string
		rangeEnd : string
		rangeSameDay : string
		last7Days : string
		last30Days : string
		thisWeek : string
		thisMonth : string
	}
	calendarDatetime : {
		title : string
		confirm : string
		cancel : string
		clear : string
		timeLabel : string
		hour : string
		minute : string
		second : string
	}
	tag : {
		close : string
	}
	empty : {
		default : string
		search : string
		network : string
		error : string
		permission : string
	}
	dragCell : {
		deleteIdle : string
		deleteActive : string
	}
	input : {
		clear : string
		showPassword : string
		hidePassword : string
	}
	numberBox : {
		decrease : string
		increase : string
	}
	noticeBar : {
		close : string
	}
	notify : {
		close : string
	}
	numberKeyboard : {
		confirm : string
		delete : string
		close : string
	}
	plateKeyboard : {
		title : string
		confirm : string
		clear : string
		delete : string
		close : string
		provinceTab : string
		alnumTab : string
		newEnergy : string
		newEnergyShort : string
		ordinary : string
		special : string
		invalid : string
	}
	rate : {
		ariaLabel : string
	}
	codeInput : {
		ariaLabel : string
	}
	code : {
		startText : string
		changeText : string
		endText : string
		loadingText : string
	}
	slideVerify : {
		title : string
		hint : string
		puzzleHint : string
		verifying : string
		success : string
		successTime : string
		fail : string
		refresh : string
		close : string
		loading : string
		loadError : string
	}
	captcha : {
		ariaLabel : string
		loading : string
		expired : string
		error : string
		refresh : string
	}
	popup : {
		close : string
	}
	image : {
		loading : string
		error : string
	}
	qrcode : {
		loading : string
		expired : string
		refresh : string
		scanned : string
		overflow : string
		unavailable : string
	}
	barcode : {
		invalid : string
		unavailable : string
	}
	signature : {
		placeholder : string
		landscapePlaceholder : string
		undo : string
		redo : string
		clear : string
		confirm : string
		unavailable : string
	}
	pageList : {
		loading : string
		more : string
		noMore : string
		error : string
		empty : string
		refresherPulling : string
		refresherRelease : string
		refresherRefreshing : string
	}
	readMore : {
		expand : string
		collapse : string
	}
	search : {
		placeholder : string
		action : string
		clear : string
	}
	select : {
		placeholder : string
		searchPlaceholder : string
		empty : string
		loading : string
		loadMore : string
		pullUpLoadMore : string
		noMore : string
	}
	cascader : {
		title : string
		placeholder : string
		empty : string
		loading : string
		loadFailed : string
		confirm : string
	}
	dropdownMenu : {
		empty : string
	}
	table : {
		empty : string
		loading : string
		summary : string
		selectAll : string
		selectRow : string
		expandRow : string
		collapseRow : string
	}
	waterfall : {
		empty : string
		loading : string
	}
	pagination : {
		prev : string
		next : string
	}
	backTop : {
		ariaLabel : string
	}
	swiper : {
		prev : string
		next : string
		empty : string
		loadError : string
	}
	imagePreview : {
		close : string
		prev : string
		next : string
		zoomIn : string
		zoomOut : string
		rotateLeft : string
		rotateRight : string
		reset : string
		download : string
		loadError : string
		retry : string
		saveSuccess : string
		saveFailed : string
	}
	imageCropper : {
		title : string
		cancel : string
		confirm : string
		reset : string
		rotateLeft : string
		rotateRight : string
		flipX : string
		flipY : string
		chooseImage : string
		ratioFree : string
		ratioCircle : string
		loading : string
		cropping : string
		loadError : string
		retry : string
		unavailable : string
	}
	indexBar : {
		ariaLabel : string
	}
	sidebar : {
		ariaLabel : string
	}
	loadMore : {
		loadmore : string
		loading : string
		nomore : string
		error : string
	}
	alert : {
		close : string
	}
	shareSheet : {
		cancel : string
	}
	tree : {
		loading : string
		searchPlaceholder : string
		searchEmpty : string
		empty : string
	}
	treeSelect : {
		title : string
		placeholder : string
		confirm : string
		cancel : string
		clear : string
		selectedCount : string
		selectedLabel : string
		expandAll : string
		collapseAll : string
	}
	upload : {
		chooseImage : string
		chooseVideo : string
		chooseFile : string
		uploading : string
		success : string
		failed : string
		ready : string
		reupload : string
		deleteFile : string
		chooseFailed : string
		readFileFailed : string
		initFailed : string
		oversize : string
		beforeUploadFailed : string
	}
	form : {
		defaultField : string
		required : string
		whitespace : string
		type : string
		enum : string
		len : string
		length : string
		between : string
		min : string
		max : string
		lengthBetween : string
		minLength : string
		maxLength : string
		pattern : string
		invalid : string
	}
	request : {
		timeout : string
		serverError : string
		parseJsonFailed : string
		parseErrorJsonFailed : string
		jsonTypeError : string
		networkBroken : string
		invalidData : string
		invalidUrl : string
		cronetFailed : string
		systemError : string
	}
}

/** 局部或自定义扩展词条（兼容内置词条覆写及额外自定义分组） */
export type PartialLocaleMessages = DeepPartial<LocaleMessages> & Record<string, any>

/** 语言变更回调 */
export type LocaleChangeListener = (locale : string) => void
