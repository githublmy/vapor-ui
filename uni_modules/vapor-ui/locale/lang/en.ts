import type { LocaleMessages } from '../types'

/**
 * vapor-ui 英文语言包（按需导入，不引入不进入构建产物）
 *
 * 用法：
 *   import { setLocale } from '@/uni_modules/vapor-ui/locale'
 *   import en from '@/uni_modules/vapor-ui/locale/lang/en'
 *   setLocale('en', en)
 */
export const en : LocaleMessages = {
	common: {
		confirm: 'Confirm',
		cancel: 'Cancel',
		retry: 'Retry',
		clear: 'Clear',
		loading: 'Loading...',
		unknownError: 'Unknown error'
	},
	actionSheet: {
		cancel: 'Cancel'
	},
	modal: {
		confirm: 'Confirm',
		cancel: 'Cancel'
	},
	picker: {
		confirm: 'Confirm',
		cancel: 'Cancel'
	},
	datetimePicker: {
		confirm: 'Confirm',
		cancel: 'Cancel',
		year: '{value}',
		month: '{value}',
		day: '{value}',
		hour: '{value}',
		minute: '{value}',
		second: '{value}'
	},
	calendar: {
		title: 'Select Date',
		confirm: 'Confirm',
		cancel: 'Cancel',
		today: 'Today',
		yesterday: 'Yesterday',
		tomorrow: 'Tomorrow',
		lastWeek: '7 days ago',
		nextWeek: 'In 7 days',
		todayShort: 'Today',
		yearMonth: '{monthName} {year}',
		year: '{year}',
		weekdays: 'Sun,Mon,Tue,Wed,Thu,Fri,Sat',
		monthNames: 'Jan,Feb,Mar,Apr,May,Jun,Jul,Aug,Sep,Oct,Nov,Dec',
		rangeStart: 'Start',
		rangeEnd: 'End',
		rangeSameDay: 'Start/End',
		last7Days: 'Last 7 days',
		last30Days: 'Last 30 days',
		thisWeek: 'This week',
		thisMonth: 'This month'
	},
	calendarDatetime: {
		title: 'Select Date & Time',
		confirm: 'Confirm',
		cancel: 'Cancel',
		clear: 'Clear',
		timeLabel: 'Select Time',
		hour: '{value}h',
		minute: '{value}m',
		second: '{value}s'
	},
	tag: {
		close: 'Close tag'
	},
	empty: {
		default: 'No data',
		search: 'No search results',
		network: 'Network error',
		error: 'Failed to load, please try again',
		permission: 'No permission'
	},
	dragCell: {
		deleteIdle: 'Drag here to delete',
		deleteActive: 'Release to delete'
	},
	input: {
		clear: 'Clear input',
		showPassword: 'Show password',
		hidePassword: 'Hide password'
	},
	numberBox: {
		decrease: 'Decrease',
		increase: 'Increase'
	},
	noticeBar: {
		close: 'Close notice'
	},
	notify: {
		close: 'Close notification'
	},
	numberKeyboard: {
		confirm: 'Done',
		delete: 'Delete',
		close: 'Hide keyboard'
	},
	plateKeyboard: {
		title: 'Plate Keyboard',
		confirm: 'Done',
		clear: 'Clear',
		delete: 'Delete',
		close: 'Hide keyboard',
		provinceTab: 'Prov',
		alnumTab: 'ABC',
		newEnergy: 'EV',
		newEnergyShort: 'EV',
		ordinary: 'Standard',
		special: 'Special',
		invalid: 'Incomplete or invalid plate number'
	},
	rate: {
		ariaLabel: 'Rating'
	},
	codeInput: {
		ariaLabel: 'Verification code input'
	},
	code: {
		startText: 'Get Code',
		changeText: 'Resend in {seconds}s',
		endText: 'Resend Code',
		loadingText: 'Sending...'
	},
	slideVerify: {
		title: 'Security Verification',
		hint: 'Slide right to verify',
		puzzleHint: 'Drag slider to complete the puzzle',
		verifying: 'Verifying...',
		success: 'Verified',
		successTime: 'Verified in {seconds}s',
		fail: 'Verification failed, try again',
		refresh: 'Refresh',
		close: 'Close',
		loading: 'Loading puzzle...',
		loadError: 'Failed to load image, tap to refresh'
	},
	captcha: {
		ariaLabel: 'Graphic captcha, tap to refresh',
		loading: 'Loading...',
		expired: 'Expired, tap to refresh',
		error: 'Load failed, tap to retry',
		refresh: 'Refresh'
	},
	popup: {
		close: 'Close popup'
	},
	image: {
		loading: 'Loading...',
		error: 'Failed to load'
	},
	qrcode: {
		loading: 'Loading...',
		expired: 'QR code expired',
		refresh: 'Refresh',
		scanned: 'Scanned',
		overflow: 'Content exceeds QR code capacity',
		unavailable: 'Canvas rendering is unavailable'
	},
	barcode: {
		invalid: 'Invalid barcode value',
		unavailable: 'Canvas rendering is unavailable'
	},
	signature: {
		placeholder: 'Sign here',
		landscapePlaceholder: 'Sign horizontally',
		undo: 'Undo',
		redo: 'Redo',
		clear: 'Clear',
		confirm: 'Confirm',
		unavailable: 'Canvas rendering is unavailable'
	},
	pageList: {
		loading: 'Loading...',
		more: 'Pull up to load more',
		noMore: 'No more data',
		error: 'Failed to load, tap to retry',
		empty: 'No data',
		refresherPulling: 'Pull down to refresh',
		refresherRelease: 'Release to refresh',
		refresherRefreshing: 'Refreshing...'
	},
	readMore: {
		expand: 'Expand',
		collapse: 'Collapse'
	},
	search: {
		placeholder: 'Enter search keywords',
		action: 'Search',
		clear: 'Clear search'
	},
	select: {
		placeholder: 'Please select',
		searchPlaceholder: 'Search keywords',
		empty: 'No options',
		loading: 'Loading...',
		loadMore: 'Load more',
		pullUpLoadMore: 'Pull up to load more',
		noMore: 'No more data'
	},
	cascader: {
		title: 'Please select',
		placeholder: 'Please select',
		empty: 'No data',
		loading: 'Loading...',
		loadFailed: 'Failed to load, tap to retry',
		confirm: 'Confirm'
	},
	dropdownMenu: {
		empty: 'No options'
	},
	table: {
		empty: 'No data',
		loading: 'Loading...',
		summary: 'Total',
		selectAll: 'Select all',
		selectRow: 'Select row',
		expandRow: 'Expand row',
		collapseRow: 'Collapse row'
	},
	waterfall: {
		empty: 'No items yet',
		loading: 'Loading...'
	},
	pagination: {
		prev: 'Prev',
		next: 'Next'
	},
	backTop: {
		ariaLabel: 'Back to top'
	},
	swiper: {
		prev: 'Previous slide',
		next: 'Next slide',
		empty: 'No slides available',
		loadError: 'Failed to load image'
	},
	imagePreview: {
		close: 'Close preview',
		prev: 'Previous image',
		next: 'Next image',
		zoomIn: 'Zoom in',
		zoomOut: 'Zoom out',
		rotateLeft: 'Rotate left',
		rotateRight: 'Rotate right',
		reset: 'Reset scale',
		download: 'Save image',
		loadError: 'Failed to load image',
		retry: 'Tap to retry',
		saveSuccess: 'Saved to album',
		saveFailed: 'Save failed'
	},
	imageCropper: {
		title: 'Crop Image',
		cancel: 'Cancel',
		confirm: 'Done',
		reset: 'Reset',
		rotateLeft: 'Rotate Left',
		rotateRight: 'Rotate Right',
		flipX: 'Flip H',
		flipY: 'Flip V',
		chooseImage: 'Replace',
		ratioFree: 'Free',
		ratioCircle: 'Circle',
		loading: 'Loading image...',
		cropping: 'Cropping...',
		loadError: 'Failed to load image',
		retry: 'Tap to retry',
		unavailable: 'Canvas cropping is unavailable'
	},
	indexBar: {
		ariaLabel: 'Index navigation bar'
	},
	sidebar: {
		ariaLabel: 'Sidebar navigation'
	},
	loadMore: {
		loadmore: 'Tap to load more',
		loading: 'Loading...',
		nomore: 'No more data',
		error: 'Failed to load, tap to retry'
	},
	alert: {
		close: 'Close alert'
	},
	shareSheet: {
		cancel: 'Cancel'
	},
	tree: {
		loading: 'Loading...',
		searchPlaceholder: 'Search keywords',
		searchEmpty: 'No matching results',
		empty: 'No data'
	},
	treeSelect: {
		title: 'Please select',
		placeholder: 'Please select',
		confirm: 'Confirm',
		cancel: 'Cancel',
		clear: 'Clear',
		selectedCount: '{count} selected',
		selectedLabel: 'Selected: {label}',
		expandAll: 'Expand all',
		collapseAll: 'Collapse all'
	},
	upload: {
		chooseImage: 'Choose Image',
		chooseVideo: 'Choose Video',
		chooseFile: 'Choose File',
		uploading: 'Uploading {progress}%',
		success: 'Uploaded',
		failed: 'Upload failed',
		ready: 'Pending',
		reupload: 'Re-upload',
		deleteFile: 'Delete file',
		chooseFailed: 'Selection failed',
		readFileFailed: 'Unable to read selected file: {message}',
		initFailed: 'Upload initialization failed',
		oversize: 'File size exceeds the limit',
		beforeUploadFailed: 'Upload validation failed'
	},
	form: {
		defaultField: 'This field',
		required: '{label} is required',
		whitespace: '{label} cannot be whitespace only',
		type: '{label} format is invalid',
		enum: '{label} is out of allowed values',
		len: '{label} must equal {len}',
		length: '{label} length must be {len}',
		between: '{label} must be between {min} and {max}',
		min: '{label} cannot be less than {min}',
		max: '{label} cannot be greater than {max}',
		lengthBetween: '{label} length must be between {min} and {max}',
		minLength: '{label} length cannot be less than {min}',
		maxLength: '{label} length cannot be more than {max}',
		pattern: '{label} format does not match',
		invalid: '{label} validation failed'
	},
	request: {
		timeout: 'Request timeout',
		serverError: 'Server system error',
		parseJsonFailed: 'Failed to parse response JSON',
		parseErrorJsonFailed: 'Failed to parse error JSON',
		jsonTypeError: 'JSON type conversion failed',
		networkBroken: 'Network connection interrupted',
		invalidData: 'Invalid data parameter type',
		invalidUrl: 'Invalid URL format',
		cronetFailed: 'Failed to load Cronet module',
		systemError: 'Request system error'
	}
}

export default en
