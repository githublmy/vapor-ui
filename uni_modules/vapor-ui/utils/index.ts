/**
 * 工具方法统一出口（全模块无顶层副作用，支持 Rollup / Vite / esbuild Tree-Shaking）
 *
 * 页面 / 组件可从统一出口按需导入（未使用的插件不会打入正式包）：
 *   import { createDate, debounce, throttle, createId, request } from '@/uni_modules/vapor-ui/utils'
 *
 * 也可直接按子路径导入单模块：
 *   import { createRequest } from '@/uni_modules/vapor-ui/utils/request'
 *   import { setLocale } from '@/uni_modules/vapor-ui/locale'
 *   import { createDate } from '@/uni_modules/vapor-ui/utils/date'
 *
 * Pinia 持久化插件在 main.ts / main.js 中注册：
 *   import { createPersistedState } from '@/uni_modules/vapor-ui/utils'
 *   const pinia = createPinia()
 *   pinia.use(createPersistedState())
 */

export { createDate } from './date'
export type { DateTime, DateInput, DateUnit, DateAddUnit } from './date'
export {
	LUNAR_MIN_YEAR,
	LUNAR_MAX_YEAR,
	solarToLunar,
	getSolarTerm,
	getSolarFestival,
	getLunarFestival,
	getLunarYearGanZhi,
	getLunarYearZodiac,
	formatLunarMonth,
	formatLunarDay,
	getLunarDayLabel
} from './lunar'
export type { LunarDate, LunarDayLabel } from './lunar'
export { debounce, throttle } from './function'
export type { AnyFunction, ControlledFunction, DebounceOptions, ThrottleOptions } from './function'
export { createId } from './id'
export type { IdCase } from './id'
export { createPersistedState } from './persist'
export type { PersistOptions, PersistConfig, GlobalPersistOptions, PersistPlugin, PersistPluginContext } from './persist'
export {
	toast,
	showToast,
	showLoadingToast,
	hideToast,
	TOAST_DEFAULT_DURATION,
	TOAST_DEFAULT_ICON_SIZE,
	TOAST_DEFAULT_LOADING_SIZE
} from './toast'
export type { ToastType, ToastPosition, ToastLoadingType, ToastOptions, ToastShorthandExtra } from './toast'
export { notify, showNotify, hideNotify, NOTIFY_DEFAULT_DURATION } from './notify'
export type { NotifyType, NotifyPosition, NotifyOptions } from './notify'
export { modal, showModal, confirmModal, alertModal, closeModal, MODAL_HOST_CLAIM_DELAY } from './modal'
export type {
	ModalAction,
	ModalResultAction,
	ModalConfirmType,
	ModalBeforeClose,
	ModalResult,
	ModalOptions,
	ModalInstance
} from './modal'
export {
	imagePreview,
	showImagePreview,
	closeImagePreview,
	IMAGE_PREVIEW_HOST_CLAIM_DELAY
} from './image-preview'
export type {
	ImagePreviewActionPayload,
	ImagePreviewChangePayload,
	ImagePreviewClosePayload,
	ImagePreviewController,
	ImagePreviewItemInput,
	ImagePreviewItemRecord,
	ImagePreviewOptions,
	ImagePreviewRotatePayload,
	ImagePreviewScalePayload,
	NormalizedImagePreviewItem
} from './image-preview'

// 国际化模块（也可直接从 '@/uni_modules/vapor-ui/locale' 导入）
export {
	useLocale,
	currentLocale,
	translate,
	setLocale,
	addLocale,
	getLocale,
	hasLocale,
	getFallbackLocale,
	setFallbackLocale,
	getLocaleMessages,
	normalizeLocale,
	subscribeLocale,
	resetLocale,
	getSystemLocale,
	syncSystemLocale,
	followSystemLocale,
	t,
	zhHans
} from '../locale'
export type {
	DeepPartial,
	FollowSystemLocaleOptions,
	LocaleChangeListener,
	LocaleMessages,
	LocaleParams,
	PartialLocaleMessages,
	UseLocaleReturn
} from '../locale'

// 请求模块：实现、类型与校验集中在 ./request 目录
export {
	request,
	createRequest,
	create,
	download,
	upload,
	RequestError,
	createAbortSource,
	isAbortError,
	toAbortError,
	createInterceptorManager,
	defaultValidateStatus,
	isAbsoluteURL,
	isBinaryData,
	isRequestError,
	getStatusText,
	getRequestErrorText,
	joinURL,
	getHeader,
	setHeader,
	mergeHeaders,
	mergeConfig,
	serializeParams,
	serializeFormData,
	isContentType,
	buildURL,
	defaultTransformRequest,
	normalizeHeaderValues
} from './request'
export type {
	HttpMethod,
	HttpHeaders,
	HttpParams,
	ParamsSerializer,
	ValidateStatus,
	TransformRequest,
	TransformResponse,
	RequestConfig,
	TaskHolder,
	HttpResponse,
	ControlledPromise,
	RequestPromise,
	DownloadConfig,
	DownloadProgress,
	DownloadResponse,
	DownloadPromise,
	UploadConfig,
	UploadProgress,
	UploadFileItem,
	UploadResponse,
	UploadPromise,
	Interceptor,
	InterceptorChainItem,
	InterceptorManager,
	HttpClient,
	AbortToken,
	AbortSource
} from './request'

// 表单上下文通道与类型定义
export { VAPOR_FORM_CONTEXT_KEY, VAPOR_FORM_FIELD_KEY } from './form'
export type {
	FormPathToken,
	FormPath,
	FormTrigger,
	FormTriggerOption,
	FormErrorType,
	FormLabelPosition,
	FormLabelAlign,
	FormValidateCallback,
	FormModel,
	FormRules,
	FormRule,
	FormIssue,
	FormInstance,
	FormItemInstance,
	FormFieldContext,
	FormContext
} from './form'

// 上传组件的文件项类型与纯函数（与 request.upload 的网络封装分开导出）
export type {
	VpUploadBeforeDelete,
	VpUploadBeforeRead,
	VpUploadBeforeReadDetail,
	VpUploadBeforeReadResult,
	VpUploadBeforeUpload,
	VpUploadBeforeUploadResult,
	VpUploadCustomUploader,
	VpUploadCustomUploadOptions,
	VpUploadCustomUploadResult,
	VpUploadCustomUploadTask,
	VpUploadFile,
	VpUploadProgress,
	VpUploadRequestOverride,
	VpUploadResolvedRequest,
	VpUploadStatus
} from './upload'
export {
	createUploadFile,
	deriveUploadKey,
	extractUploadErrorMessage,
	fileNameFromPath,
	fileExtOf,
	formatFileSize,
	isUploadFileOversize,
	matchExt,
	mediaTypeOf,
	mergeUploadRequestOptions,
	normalizeUploadFile,
	parseExtnames,
	parseUploadUrl,
	resolveCustomUploadOutcome,
	runUploadBeforeDelete,
	runUploadBeforeRead,
	runUploadBeforeUpload
} from './upload'

// 自定义图标扩展通道（命名字体集 / iconfont.json / iconfont.css / 图片图标 / 统一校验解析）
export {
	registerIconSet,
	registerIcons,
	registerIconfont,
	registerIconfontCss,
	registerImageIcons,
	unregisterIconSet,
	unregisterImageIcons,
	resetIconRegistry,
	parseIconfontJson,
	parseIconfontCss,
	loadIconFont,
	resolveIcon,
	hasIcon,
	isIconImageSource,
	normalizeIconGlyph,
	sanitizeFontFamily,
	formatFontFamilyCss,
	resolveIconFontSource,
	resolveWebFontUrl,
	formatLoadFontFaceSource,
	getRegisteredIconSets,
	iconRegistryVersion
} from './icon'
export type {
	IconType,
	IconImageMode,
	IconGlyphInput,
	IconFontSourcePlatformMap,
	IconFontSource,
	IconPlatform,
	IconSetOptions,
	RegisterIconsOptions,
	IconfontGlyphItem,
	IconfontJson,
	ParsedIconfontResult,
	ParsedIconfontCssResult,
	RegisterIconfontOptions,
	RegisterIconfontCssOptions,
	ImageIconInput,
	ResolveIconOptions,
	ResolvedIcon,
	IconLoadFontResult
} from './icon'
