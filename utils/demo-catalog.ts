/**
 * 示例项目组件与工具双语目录（单一元数据来源）
 *
 * 首页目录、分组筛选、中英双语检索、组件详情页顶部 Header 与导航栏标题均由此派生，
 * 保证全站组件页与工具页的信息及组件数量口径完全对齐。
 */

export type DemoGroupKey = 'basic' | 'feedback' | 'display' | 'form'

export type DemoGroupMeta = {
	key : DemoGroupKey
	zhTitle : string
	enTitle : string
	zhShort : string
	enShort : string
	zhDesc : string
	enDesc : string
}

export type DemoComponentMeta = {
	key : string
	codeName : string
	zhName : string
	enName : string
	zhDesc : string
	enDesc : string
	icon : string
	group : DemoGroupKey
	url : string
	keywords : string
	/** 该演示页包含的实际组件数量（含配套子组件如 vp-form-item / vp-col 等，未传默认 1） */
	componentCount? : number
}

export type DemoToolMeta = {
	key : string
	codeName : string
	zhName : string
	enName : string
	zhDesc : string
	enDesc : string
	zhTag : string
	enTag : string
	icon : string
	url : string
}

export const DEMO_VERSION = '1.55.2'
export const DEMO_ICON_TOTAL = 601

export const DEMO_GROUPS : DemoGroupMeta[] = [
	{
		key: 'basic',
		zhTitle: '基础组件',
		enTitle: 'Basic',
		zhShort: '基础',
		enShort: 'Basic',
		zhDesc: '按钮、图标、导航栏与通用布局',
		enDesc: 'Buttons, icons, navigation & layout'
	},
	{
		key: 'feedback',
		zhTitle: '反馈组件',
		enTitle: 'Feedback',
		zhShort: '反馈',
		enShort: 'Feedback',
		zhDesc: '轻提示、模态框、遮罩、弹层与加载态',
		enDesc: 'Toast, modal, overlay, popup & loading'
	},
	{
		key: 'display',
		zhTitle: '数据展示',
		enTitle: 'Data Display',
		zhShort: '展示',
		enShort: 'Display',
		zhDesc: '文本、标签、进度、卡片与列表视图',
		enDesc: 'Typography, tags, progress, cards & lists'
	},
	{
		key: 'form',
		zhTitle: '表单与选择',
		enTitle: 'Form & Pickers',
		zhShort: '表单',
		enShort: 'Form',
		zhDesc: '输入控件、规则校验、下拉与日历选择',
		enDesc: 'Inputs, validation, selects, pickers & calendar'
	}
]

export const DEMO_COMPONENTS : DemoComponentMeta[] = [
	// ========= 基础组件 (8) =========
	{
		key: 'button',
		codeName: 'vp-button',
		zhName: '按钮',
		enName: 'Button',
		zhDesc: '实心 / 朴素 / 虚线 / 柔和变体、尺寸与加载态',
		enDesc: 'Solid, plain, dashed & soft variants with icons and loading',
		icon: 'thunderbolt',
		group: 'basic',
		url: '/pages/component/button/button',
		keywords: 'btn click submit action'
	},
	{
		key: 'fab',
		codeName: 'vp-fab',
		zhName: '悬浮按钮',
		enName: 'Fab',
		zhDesc: '四角悬浮与内联双形态、扩展胶囊、自由拖拽磁吸贴边与智能操作菜单',
		enDesc: 'Floating action button with pill text, magnetic drag & smart speed-dial menu',
		icon: 'plus',
		group: 'basic',
		url: '/pages/component/fab/fab',
		keywords: 'fab float floating button drag magnetic speed dial menu plus'
	},
	{
		key: 'icon',
		codeName: 'vp-icon',
		zhName: '图标',
		enName: 'Icon',
		zhDesc: '601 个内置字体图标、自定义图标集扩展与图片图标',
		enDesc: '601 built-in glyphs, custom iconfont sets & image icons',
		icon: 'appstore',
		group: 'basic',
		url: '/pages/component/icon/icon',
		keywords: 'glyph font svg symbol'
	},
	{
		key: 'tabs',
		codeName: 'vp-tabs',
		zhName: '标签页',
		enName: 'Tabs',
		zhDesc: '等宽与横向滚动标签、下划线指示器与徽标',
		enDesc: 'Equal-width or scrollable tabs with indicator & badges',
		icon: 'tags',
		group: 'basic',
		url: '/pages/component/tabs/tabs',
		keywords: 'tabbar segment navigation'
	},
	{
		key: 'segmented',
		codeName: 'vp-segmented',
		zhName: '分段控制器',
		enName: 'Segmented',
		zhDesc: '平滑滑块分段切换、等宽与自适应双形态、图标徽标与异步拦截',
		enDesc: 'Sliding segmented control with block/inline modes, icons, badges & async guard',
		icon: 'sliders',
		group: 'basic',
		url: '/pages/component/segmented/segmented',
		keywords: 'segmented switch tab toggle pill bar'
	},
	{
		key: 'pagination',
		codeName: 'vp-pagination',
		zhName: '分页器',
		enName: 'Pagination',
		zhDesc: '多页码自动省略号与简洁双形态、三档尺寸、圆形页码与箭头图标',
		enDesc: 'Pager with auto ellipsis & simple mode, sizes, round buttons & arrow icons',
		icon: 'ellipsis',
		group: 'basic',
		url: '/pages/component/pagination/pagination',
		keywords: 'pagination pager page paging next prev navigation'
	},
	{
		key: 'grid',
		codeName: 'vp-grid / vp-grid-item',
		zhName: '宫格',
		enName: 'Grid',
		zhDesc: '多列均分网格、金刚区彩色底块、卡片间距、正方形与角标跳转',
		enDesc: 'Multi-column grid with icon tiles, card gutter, square cells & badges',
		icon: 'appstore',
		group: 'basic',
		url: '/pages/component/grid/grid',
		keywords: 'grid menu shortcut tile square icon badge',
		componentCount: 2
	},
	{
		key: 'layout',
		codeName: 'vp-row / vp-col',
		zhName: '栅格布局',
		enName: 'Layout',
		zhDesc: '12 分栏栅格、间隔 gutter、偏移与对齐方式',
		enDesc: '12-column responsive grid with gutter, offset & alignment',
		icon: 'layout',
		group: 'basic',
		url: '/pages/component/layout/layout',
		keywords: 'grid row col flex column',
		componentCount: 2
	},
	{
		key: 'safe-area',
		codeName: 'vp-safe-area',
		zhName: '安全区域',
		enName: 'SafeArea',
		zhDesc: '刘海屏 / 手势条四边占位、内容包裹、最小兜底与固定底栏',
		enDesc: '4-edge safe-area spacer, wrapper, min fallback & fixed bar',
		icon: 'border-outer',
		group: 'basic',
		url: '/pages/component/safe-area/safe-area',
		keywords: 'safe area inset notch status bar bottom top fixed'
	},
	{
		key: 'navbar',
		codeName: 'vp-navbar',
		zhName: '导航栏',
		enName: 'Navbar',
		zhDesc: '自定义顶部导航栏、状态栏占位、双键胶囊、毛玻璃与沉浸渐显',
		enDesc: 'Custom top navbar with status bar, dual capsule, blur & immersive fade',
		icon: 'border-top',
		group: 'basic',
		url: '/pages/component/navbar/navbar',
		keywords: 'nav bar header topbar back title capsule immersive fixed'
	},
	{
		key: 'tabbar',
		codeName: 'vp-tabbar',
		zhName: '底部标签栏',
		enName: 'Tabbar',
		zhDesc: '通栏与悬浮胶囊岛、底部安全区、角标红点、中间凸起按钮与毛玻璃',
		enDesc: 'Bottom navigation bar with floating dock, safe area, badges, raised action & blur',
		icon: 'border-bottom',
		group: 'basic',
		url: '/pages/component/tabbar/tabbar',
		keywords: 'tabbar bottom nav dock navigation badge mid button floating fixed'
	},
	{
		key: 'sticky',
		codeName: 'vp-sticky',
		zhName: '粘性吸顶',
		enName: 'Sticky',
		zhDesc: '跨端吸顶 / 吸底固定容器、自定义偏移、容器边缘平滑推出与阴影回调',
		enDesc: 'Cross-platform sticky container with offsets, container push-out & fixed state callback',
		icon: 'pushpin',
		group: 'basic',
		url: '/pages/component/sticky/sticky',
		keywords: 'sticky pin affix header fixed scroll offset container'
	},
	{
		key: 'back-top',
		codeName: 'vp-back-top',
		zhName: '回到顶部',
		enName: 'BackTop',
		zhDesc: '滚动超阈淡入显现、点击平滑回顶、三风格双形态、底部安全区与局部滚动联动',
		enDesc: 'Floating back-to-top button with auto threshold, themes, safe area & local scroll support',
		icon: 'totop',
		group: 'basic',
		url: '/pages/component/back-top/back-top',
		keywords: 'back top totop scroll up return floating button'
	},
	{
		key: 'index-bar',
		codeName: 'vp-index-bar / vp-index-anchor',
		zhName: '索引栏',
		enName: 'IndexBar',
		zhDesc: '通讯录与城市字母检索、局部与整页双模式、吸顶顶推、连续滑选与居中/侧边气泡',
		enDesc: 'Alphabetical index bar with sticky push-out, drag-to-jump & center/side tip bubble',
		icon: 'unorderedlist',
		group: 'basic',
		url: '/pages/component/index-bar/index-bar',
		keywords: 'index bar anchor alphabet city contact letter sidebar sticky',
		componentCount: 2
	},
	{
		key: 'space',
		codeName: 'vp-space / vp-space-item',
		zhName: '间距布局',
		enName: 'Space',
		zhDesc: '跨端水平/垂直/自动换行等距容器、行列双间距、填充铺满与行内分隔符',
		enDesc: 'Cross-platform spacing container with wrap, dual gap, fill & inline split',
		icon: 'column-width',
		group: 'basic',
		url: '/pages/component/space/space',
		keywords: 'space gap margin flex wrap layout split stack',
		componentCount: 2
	},
	{
		key: 'sidebar',
		codeName: 'vp-sidebar / vp-sidebar-item',
		zhName: '侧边导航',
		enName: 'Sidebar',
		zhDesc: '竖向分类导航、左侧指示条、反弧过渡圆角、定高自动居中、徽标与异步拦截',
		enDesc: 'Vertical sidebar navigation with rounded transition, badges & async guard',
		icon: 'menu',
		group: 'basic',
		url: '/pages/component/sidebar/sidebar',
		keywords: 'sidebar category menu vertical navigation tab badge',
		componentCount: 2
	},
	{
		key: 'transition',
		codeName: 'vp-transition',
		zhName: '过渡动画',
		enName: 'Transition',
		zhDesc: '12 种进出场动效预设与数组组合、入退场独立时长延迟、缓动原点与自定义类名',
		enDesc: '12 transition presets, combo arrays, asymmetric timing, stagger delay & custom classes',
		icon: 'rocket',
		group: 'basic',
		url: '/pages/component/transition/transition',
		keywords: 'transition animation fade slide zoom bounce enter leave stagger delay custom'
	},

	// ========= 反馈组件 (7) =========
	{
		key: 'toast',
		codeName: 'vp-toast',
		zhName: '轻提示',
		enName: 'Toast',
		zhDesc: '全局轻提示、类型图标、loading 加载态与 forbidClick 防穿透遮罩',
		enDesc: 'Lightweight notices with icons, loading state & click-blocking mask',
		icon: 'notification',
		group: 'feedback',
		url: '/pages/component/toast/toast',
		keywords: 'message tip alert feedback loading forbidClick overlay mask'
	},
	{
		key: 'notify',
		codeName: 'vp-notify',
		zhName: '消息通知',
		enName: 'Notify',
		zhDesc: '顶/底部滑入语义通知横幅、命令式调用、浮动卡片与安全区适配',
		enDesc: 'Top/bottom sliding notifications with imperative API, floating card & safe area',
		icon: 'bell',
		group: 'feedback',
		url: '/pages/component/notify/notify',
		keywords: 'notify banner alert message top bottom toast'
	},
	{
		key: 'modal',
		codeName: 'vp-modal',
		zhName: '模态框',
		enName: 'Modal',
		zhDesc: '声明式与命令式调用、异步关闭拦截与插槽',
		enDesc: 'Declarative & imperative dialogs with async beforeClose & slots',
		icon: 'message',
		group: 'feedback',
		url: '/pages/component/modal/modal',
		keywords: 'dialog confirm alert popup'
	},
	{
		key: 'overlay',
		codeName: 'vp-overlay',
		zhName: '遮罩层',
		enName: 'Overlay',
		zhDesc: '全屏遮罩、透明度、毛玻璃模糊与嵌入内容',
		enDesc: 'Backdrop mask with opacity, blur filter & embedded content',
		icon: 'block',
		group: 'feedback',
		url: '/pages/component/overlay/overlay',
		keywords: 'mask backdrop blur dimmer'
	},
	{
		key: 'popup',
		codeName: 'vp-popup',
		zhName: '弹出层',
		enName: 'Popup',
		zhDesc: '上下左右居中五向弹层、抽屉与安全区适配',
		enDesc: '5-direction drawers & popups with safe-area adaptation',
		icon: 'container',
		group: 'feedback',
		url: '/pages/component/popup/popup',
		keywords: 'drawer sheet modal bottom'
	},
	{
		key: 'action-sheet',
		codeName: 'vp-action-sheet',
		zhName: '动作面板',
		enName: 'ActionSheet',
		zhDesc: '底部操作菜单、语义色、图标与禁用/加载态',
		enDesc: 'Bottom action menu with semantic colors, icons & states',
		icon: 'menu',
		group: 'feedback',
		url: '/pages/component/action-sheet/action-sheet',
		keywords: 'menu sheet options bottom'
	},
	{
		key: 'loading',
		codeName: 'vp-loading',
		zhName: '加载指示器',
		enName: 'Loading',
		zhDesc: '圆环旋转、三点脉冲、垂直布局与全屏遮罩',
		enDesc: 'Circular spinner, pulse dots & full-screen loading mask',
		icon: 'reload',
		group: 'feedback',
		url: '/pages/component/loading/loading',
		keywords: 'spinner progress wait'
	},
	{
		key: 'notice-bar',
		codeName: 'vp-notice-bar',
		zhName: '通告栏',
		enName: 'NoticeBar',
		zhDesc: '五档语义配色、横向跑马灯、多行折行、纵向轮播与可关闭/链接模式',
		enDesc: 'Semantic notice bar with marquee, wrapable text, vertical ticker & close/link modes',
		icon: 'sound',
		group: 'feedback',
		url: '/pages/component/notice-bar/notice-bar',
		keywords: 'notice bar marquee ticker announcement alert banner scroll'
	},
	{
		key: 'popover',
		codeName: 'vp-popover',
		zhName: '气泡弹出框',
		enName: 'Popover',
		zhDesc: '12 方位自动翻转气泡，集操作菜单、文字提示 Tooltip 与自定义内容插槽于一体',
		enDesc: '12-placement auto-flip popover for action menus, tooltips & custom cards',
		icon: 'bulb',
		group: 'feedback',
		url: '/pages/component/popover/popover',
		keywords: 'popover tooltip bubble menu tip placement arrow'
	},
	{
		key: 'dropdown-menu',
		codeName: 'vp-dropdown-menu',
		zhName: '下拉筛选菜单',
		enName: 'DropdownMenu',
		zhDesc: '列表多维筛选条、单选选项与自定义筛选面板、上下双方向展开与吸顶组合',
		enDesc: 'Multi-criteria filter bar with option list, custom panel slot & up/down directions',
		icon: 'filter',
		group: 'feedback',
		url: '/pages/component/dropdown-menu/dropdown-menu',
		keywords: 'dropdown menu item filter sort bar options sheet',
		componentCount: 2
	},
	{
		key: 'load-more',
		codeName: 'vp-load-more',
		zhName: '加载更多',
		enName: 'LoadMore',
		zhDesc: '独立列表底部四态状态条、双形态加载器、装饰分割线、圆点收尾与失败重试',
		enDesc: 'Standalone 4-state list footer with spinner, divider lines, dot ending & retry',
		icon: 'sync',
		group: 'feedback',
		url: '/pages/component/load-more/load-more',
		keywords: 'loadmore loading nomore error footer list pagination retry'
	},
	{
		key: 'alert',
		codeName: 'vp-alert',
		zhName: '警告提示',
		enName: 'Alert',
		zhDesc: '页内静态五档语义提示框、柔和/实心/描边三变体、多行描述、通栏横幅与可关闭',
		enDesc: 'Inline semantic alert with soft/solid/outline variants, description, banner & close',
		icon: 'info-circle',
		group: 'feedback',
		url: '/pages/component/alert/alert',
		keywords: 'alert notice banner warning error info success tip closable'
	},
	{
		key: 'share-sheet',
		codeName: 'vp-share-sheet',
		zhName: '分享面板',
		enName: 'ShareSheet',
		zhDesc: '底部多行横向分享面板、微信/朋友圈/海报等内置图标预设、角标与小程序转发',
		enDesc: 'Bottom multi-row share sheet with channel presets, badges & native MP share',
		icon: 'share',
		group: 'feedback',
		url: '/pages/component/share-sheet/share-sheet',
		keywords: 'share sheet wechat moments poster qrcode social popup bottom'
	},

	// ========= 数据展示 (18) =========
	{
		key: 'text',
		codeName: 'vp-text',
		zhName: '文本',
		enName: 'Text',
		zhDesc: '语义配色、字号档位、加粗、装饰线与超行省略',
		enDesc: 'Semantic colors, sizes, weight, decoration & line clamp',
		icon: 'read',
		group: 'display',
		url: '/pages/component/text/text',
		keywords: 'typography font ellipsis'
	},
	{
		key: 'read-more',
		codeName: 'vp-read-more',
		zhName: '展开更多',
		enName: 'ReadMore',
		zhDesc: '多行文本自动折叠省略与展开收起切换',
		enDesc: 'Auto-collapsible multi-line text with expand/collapse toggle',
		icon: 'down-circle',
		group: 'display',
		url: '/pages/component/read-more/read-more',
		keywords: 'collapse expand clamp'
	},
	{
		key: 'tag',
		codeName: 'vp-tag',
		zhName: '标签',
		enName: 'Tag',
		zhDesc: '朴素与实心风格、语义配色、可关闭、可选中与胶囊圆角',
		enDesc: 'Plain & solid tags with closable, checkable, icons & pill shape',
		icon: 'tag',
		group: 'display',
		url: '/pages/component/tag/tag',
		keywords: 'chip label pill status closable checkable'
	},
	{
		key: 'badge',
		codeName: 'vp-badge',
		zhName: '徽标',
		enName: 'Badge',
		zhDesc: '数字、文字、圆点角标与 max 数值截断提醒',
		enDesc: 'Numeric, text & dot notification badges with max cap',
		icon: 'bell',
		group: 'display',
		url: '/pages/component/badge/badge',
		keywords: 'dot counter corner notification'
	},
	{
		key: 'count-down',
		codeName: 'vp-count-down',
		zhName: '倒计时',
		enName: 'CountDown',
		zhDesc: '格式模板、毫秒刷新、数字色块与开始 / 暂停 / 重置',
		enDesc: 'Countdown timer with format, millisecond, block style & controls',
		icon: 'hourglass',
		group: 'display',
		url: '/pages/component/count-down/count-down',
		keywords: 'countdown timer clock deadline flash sale'
	},
	{
		key: 'count-to',
		codeName: 'vp-count-to',
		zhName: '数字滚动',
		enName: 'CountTo',
		zhDesc: '数值插值计数与逐位纵向滚轮、数字色块、千分位小数、前后缀与启停控制',
		enDesc: 'Animated number counter & odometer roller with block style, separator & controls',
		icon: 'rise',
		group: 'display',
		url: '/pages/component/count-to/count-to',
		keywords: 'countto countup rolling number odometer money statistic animate'
	},
	{
		key: 'qrcode',
		codeName: 'vp-qrcode',
		zhName: '二维码',
		enName: 'Qrcode',
		zhDesc: '零依赖标准 QR 编码、圆角/圆点码点与码眼、渐变配色、中心 Logo、状态遮罩与保存相册',
		enDesc: 'Zero-dependency ISO QR code with custom dots, eyes, gradients, center logo & export',
		icon: 'qrcode',
		group: 'display',
		url: '/pages/component/qrcode/qrcode',
		keywords: 'qrcode qr code scan logo matrix canvas download save'
	},
	{
		key: 'barcode',
		codeName: 'vp-barcode',
		zhName: '条形码',
		enName: 'Barcode',
		zhDesc: '支持 CODE128 / EAN13 / EAN8 / UPCA / CODE39 / ITF14 / CODABAR 11 种码制与导出保存',
		enDesc: '1D barcode supporting CODE128, EAN13/8, UPCA, CODE39, ITF14 & CODABAR with export',
		icon: 'barcode',
		group: 'display',
		url: '/pages/component/barcode/barcode',
		keywords: 'barcode code128 ean13 ean8 upca code39 itf14 codabar scan'
	},
	{
		key: 'circle-progress',
		codeName: 'vp-circle-progress',
		zhName: '环形进度',
		enName: 'CircleProgress',
		zhDesc: 'Canvas 2D 矢量圆环、圆头/平头端点、跨 50% 平滑动画与中心插槽',
		enDesc: 'Canvas 2D circular progress ring with line caps, smooth animation & center slot',
		icon: 'piechart',
		group: 'display',
		url: '/pages/component/circle-progress/circle-progress',
		keywords: 'ring chart percent canvas animation linecap'
	},
	{
		key: 'line-progress',
		codeName: 'vp-line-progress',
		zhName: '线性进度',
		enName: 'LineProgress',
		zhDesc: '条形进度指示、轨道高度与百分比动态展示',
		enDesc: 'Linear bar progress with track height & percentage display',
		icon: 'linechart',
		group: 'display',
		url: '/pages/component/line-progress/line-progress',
		keywords: 'bar percent track'
	},
	{
		key: 'steps',
		codeName: 'vp-steps',
		zhName: '步骤条',
		enName: 'Steps',
		zhDesc: '横向向导、快递物流时间轴、审批多状态流转与自定义插槽',
		enDesc: 'Horizontal wizard, logistics timeline, approval workflow & custom slots',
		icon: 'branches',
		group: 'display',
		url: '/pages/component/steps/steps',
		keywords: 'steps step timeline express logistics approval process workflow progress',
		componentCount: 2
	},
	{
		key: 'card',
		codeName: 'vp-card',
		zhName: '卡片',
		enName: 'Card',
		zhDesc: '标题副标题、边框阴影、点击态与页头页尾插槽',
		enDesc: 'Structured surface with header, body, footer & shadow',
		icon: 'idcard',
		group: 'display',
		url: '/pages/component/card/card',
		keywords: 'panel container box surface'
	},
	{
		key: 'cell',
		codeName: 'vp-cell',
		zhName: '单元格',
		enName: 'Cell',
		zhDesc: '列表条目、说明文字、分组边框与跳转箭头',
		enDesc: 'List rows with grouped borders, values, labels & chevrons',
		icon: 'unorderedlist',
		group: 'display',
		url: '/pages/component/cell/cell',
		keywords: 'list item row group',
		componentCount: 2
	},
	{
		key: 'drag-cell',
		codeName: 'vp-drag-cell',
		zhName: '拖拽单元格',
		enName: 'DragCell',
		zhDesc: '流式标签、单列列表与多列宫格拖拽排序，支持手柄模式、尾部追加与拖到底部删除',
		enDesc: 'Sortable flow tags, lists & grids with handle mode, append slot & bottom delete bar',
		icon: 'drag',
		group: 'display',
		url: '/pages/component/drag-cell/drag-cell',
		keywords: 'drag sort reorder grid tag handle delete append cell'
	},
	{
		key: 'swipe-action',
		codeName: 'vp-swipe-action',
		zhName: '滑动单元格',
		enName: 'SwipeAction',
		zhDesc: '左滑/右滑操作按钮与插槽、方向锁定、异步拦截与手风琴互斥组',
		enDesc: 'Swipeable cell actions with directional lock, async guard & accordion group',
		icon: 'swap',
		group: 'display',
		url: '/pages/component/swipe-action/swipe-action',
		keywords: 'swipe action cell slide delete left right group accordion',
		componentCount: 2
	},
	{
		key: 'collapse',
		codeName: 'vp-collapse',
		zhName: '折叠面板',
		enName: 'Collapse',
		zhDesc: '多开/手风琴折叠、三种外观、异步拦截与嵌套支持',
		enDesc: 'Accordion & multi-open panels with variants, async guard & nesting',
		icon: 'collapse',
		group: 'display',
		url: '/pages/component/collapse/collapse',
		keywords: 'accordion panel fold expand faq',
		componentCount: 2
	},
	{
		key: 'image',
		codeName: 'vp-image',
		zhName: '图片',
		enName: 'Image',
		zhDesc: '加载占位、失败点击重试、裁剪模式与预设圆角',
		enDesc: 'Lazy image with loading placeholder, retry & preset radii',
		icon: 'image',
		group: 'display',
		url: '/pages/component/image/image',
		keywords: 'picture photo'
	},
	{
		key: 'swiper',
		codeName: 'vp-swiper',
		zhName: '轮播图',
		enName: 'Swiper',
		zhDesc: '四形态指示器、露边卡片缩放、纵向轮播、渐变标题栏与自定义滑块插槽',
		enDesc: 'Carousel with 4 indicator types, peek card scale, vertical mode & item slot',
		icon: 'pic-center',
		group: 'display',
		url: '/pages/component/swiper/swiper',
		keywords: 'swiper carousel banner slider slide gallery loop autoplay'
	},
	{
		key: 'image-preview',
		codeName: 'vp-image-preview',
		zhName: '图片预览',
		enName: 'ImagePreview',
		zhDesc: '全屏大图查看、双指/双击缩放、90° 旋转、下拉关闭、下载与命令式调用',
		enDesc: 'Fullscreen viewer with pinch/double-tap zoom, rotate, swipe-to-close & imperative API',
		icon: 'zoomin',
		group: 'display',
		url: '/pages/component/image-preview/image-preview',
		keywords: 'image preview viewer lightbox gallery zoom pinch rotate save'
	},
	{
		key: 'avatar',
		codeName: 'vp-avatar / vp-avatar-group',
		zhName: '头像与头像组',
		enName: 'Avatar',
		zhDesc: '图片/文字/图标自动降级、角标插槽与叠放截断头像组',
		enDesc: 'Image, initials & icon fallback with badge slot & stacked avatar group',
		icon: 'user',
		group: 'display',
		url: '/pages/component/avatar/avatar',
		keywords: 'avatar group stack user profile portrait photo initials badge',
		componentCount: 2
	},
	{
		key: 'divider',
		codeName: 'vp-divider',
		zhName: '分割线',
		enName: 'Divider',
		zhDesc: '水平与垂直分割、实/虚/点线、0.5px 细线、两端渐隐与文字插槽',
		enDesc: 'Horizontal & vertical separator with hairline, dashed/dotted, fade edges & text slot',
		icon: 'minus',
		group: 'display',
		url: '/pages/component/divider/divider',
		keywords: 'divider separator line hr hairline dashed vertical'
	},
	{
		key: 'tree',
		codeName: 'vp-tree',
		zhName: '树形视图',
		enName: 'Tree',
		zhDesc: '层级数据展开收起、单选/多选半选与关键字搜索',
		enDesc: 'Hierarchical tree with expand, check/indeterminate & search',
		icon: 'deploymentunit',
		group: 'display',
		url: '/pages/component/tree/tree',
		keywords: 'hierarchy node folder'
	},
	{
		key: 'page-list',
		codeName: 'vp-page-list',
		zhName: '分页列表',
		enName: 'PageList',
		zhDesc: '下拉刷新、上滑加载、失败重试与回到顶部',
		enDesc: 'Paginated list with pull-to-refresh, load-more & back-to-top',
		icon: 'database',
		group: 'display',
		url: '/pages/component/page-list/page-list',
		keywords: 'list pagination infinite scroll'
	},
	{
		key: 'table',
		codeName: 'vp-table',
		zhName: '数据表格',
		enName: 'Table',
		zhDesc: '拍平式列配置与 flatten 渲染、表头吸顶、左列冻结、排序与汇总行、表头 colSpan 与表体 spanMethod 合并',
		enDesc: 'Flattened data table with sticky header, fixed left column, sorting, summary, header colSpan & body spanMethod merge',
		icon: 'table',
		group: 'display',
		url: '/pages/component/table/table',
		keywords: 'table grid sheet report column sort fixed sticky summary flatten'
	},
	{
		key: 'waterfall',
		codeName: 'vp-waterfall',
		zhName: '瀑布流',
		enName: 'Waterfall',
		zhDesc: '1–6 列跨端瀑布流、最短列智能平衡与实测列高双策略、响应式最小列宽、增量追加不跳列与多列骨架',
		enDesc: 'Multi-column waterfall with shortest-column & measured modes, responsive width, stable appends & skeleton',
		icon: 'build',
		group: 'display',
		url: '/pages/component/waterfall/waterfall',
		keywords: 'waterfall masonry flow pinterest feed grid columns layout card'
	},
	{
		key: 'empty',
		codeName: 'vp-empty',
		zhName: '空状态',
		enName: 'Empty',
		zhDesc: '无数据、搜索无果、网络异常与无权限预设占位',
		enDesc: '5 preset empty states for no-data, search, network & error',
		icon: 'file-unknown',
		group: 'display',
		url: '/pages/component/empty/empty',
		keywords: 'placeholder blank state'
	},
	{
		key: 'skeleton',
		codeName: 'vp-skeleton',
		zhName: '骨架屏',
		enName: 'Skeleton',
		zhDesc: '段落 / 列表 / 卡片 / 头像预设、多组重复、脉冲与扫光动画及原子块自定义拼装',
		enDesc: 'Paragraph, list & card skeleton presets with pulse/shimmer & custom item slots',
		icon: 'align-left',
		group: 'display',
		url: '/pages/component/skeleton/skeleton',
		keywords: 'skeleton placeholder loading shimmer pulse template',
		componentCount: 2
	},
	{
		key: 'descriptions',
		codeName: 'vp-descriptions / vp-descriptions-item',
		zhName: '描述列表',
		enName: 'Descriptions',
		zhDesc: '单/多列键值对详情展示、span 跨列合并、水平/垂直方向、表格式边框与数据驱动',
		enDesc: 'Structured key-value details with multi-column span, bordered table & items mode',
		icon: 'file-text',
		group: 'display',
		url: '/pages/component/descriptions/descriptions',
		keywords: 'descriptions detail key value order profile table span border',
		componentCount: 2
	},
	{
		key: 'watermark',
		codeName: 'vp-watermark',
		zhName: '水印',
		enName: 'Watermark',
		zhDesc: '全屏与局部防泄密水印、多行文字、图片与图文混排、砖墙交错与防篡改守护',
		enDesc: 'Full-page & local watermark with multi-line text, images, stagger grid & tamper guard',
		icon: 'copyright',
		group: 'display',
		url: '/pages/component/watermark/watermark',
		keywords: 'watermark confidential copyright security anti screenshot tamper image text'
	},

	// ========= 表单与选择 (17) =========
	{
		key: 'form',
		codeName: 'vp-form',
		zhName: '表单',
		enName: 'Form',
		zhDesc: '嵌套字段收集、同步/异步规则校验与错误提示',
		enDesc: 'Field binding, sync/async rule validation & error messages',
		icon: 'edit-square',
		group: 'form',
		url: '/pages/component/form/form',
		keywords: 'validate rules submit',
		componentCount: 2
	},
	{
		key: 'input',
		codeName: 'vp-input',
		zhName: '输入框',
		enName: 'Input',
		zhDesc: '标签、前后缀、密码明文切换、清除与多外观',
		enDesc: 'Text field with clearable, password toggle, affixes & variants',
		icon: 'edit',
		group: 'form',
		url: '/pages/component/input/input',
		keywords: 'textfield password text'
	},
	{
		key: 'code-input',
		codeName: 'vp-code-input',
		zhName: '验证码输入',
		enName: 'CodeInput',
		zhDesc: '分格短信验证码与支付密码输入，支持方框/底线/浅底、连体模式、掩码与光标闪烁',
		enDesc: 'Segmented OTP & PIN input with box/underline/filled modes, mask & blinking cursor',
		icon: 'key',
		group: 'form',
		url: '/pages/component/code-input/code-input',
		keywords: 'code otp sms pin password verify input'
	},
	{
		key: 'code',
		codeName: 'vp-code',
		zhName: '验证码倒计时',
		enName: 'Code',
		zhDesc: '获取验证码按钮与倒计时状态机，支持异步前置拦截、切页持久化与四种外观',
		enDesc: 'SMS code button with countdown state machine, async guard & persistence',
		icon: 'mobile',
		group: 'form',
		url: '/pages/component/code/code',
		keywords: 'code sms verify send countdown otp resend captcha button phone email'
	},
	{
		key: 'slide-verify',
		codeName: 'vp-slide-verify',
		zhName: '滑动验证',
		enName: 'SlideVerify',
		zhDesc: '拼图滑块与滑动解锁条、内嵌与弹窗双形态、服务端双图接入与轨迹采集',
		enDesc: 'Puzzle slider & slide-to-unlock with popup mode, server images & trail capture',
		icon: 'safetycertificate',
		group: 'form',
		url: '/pages/component/slide-verify/slide-verify',
		keywords: 'slide verify puzzle slider captcha human robot drag unlock security'
	},
	{
		key: 'captcha',
		codeName: 'vp-captcha',
		zhName: '图形验证码',
		enName: 'Captcha',
		zhDesc: '本地字符与算术题图形验证码、服务端图片模式、自动过期与一键校验',
		enDesc: 'Canvas graphic captcha with alphanumeric, math & server image modes',
		icon: 'verified',
		group: 'form',
		url: '/pages/component/captcha/captcha',
		keywords: 'captcha graphic image code verify math canvas refresh login'
	},
	{
		key: 'number-keyboard',
		codeName: 'vp-number-keyboard',
		zhName: '安全数字键盘',
		enName: 'NumberKeyboard',
		zhDesc: '经典 3 列与支付 4 列虚拟键盘、随机防窥乱序、小数限制及验证码联动',
		enDesc: 'Virtual numeric keypad with randomized security order, decimal limit & PIN pairing',
		icon: 'calculator',
		group: 'form',
		url: '/pages/component/number-keyboard/number-keyboard',
		keywords: 'keyboard number keypad pin pay digit idcard security'
	},
	{
		key: 'plate-keyboard',
		codeName: 'vp-plate-keyboard',
		zhName: '车牌号键盘',
		enName: 'PlateKeyboard',
		zhDesc: '普通 7 位与新能源 8 位切换、31 省简称对称键位、按位防误触禁用与合规校验',
		enDesc: 'License plate keypad supporting 7/8-digit EV toggle, 31 provinces, smart key lock & validation',
		icon: 'car',
		group: 'form',
		url: '/pages/component/plate-keyboard/plate-keyboard',
		keywords: 'plate license car keyboard vehicle parking ev new energy province'
	},
	{
		key: 'number-box',
		codeName: 'vp-number-box',
		zhName: '数字输入框',
		enName: 'NumberBox',
		zhDesc: '整数 / 小数步长加减、上下界范围与精度控制',
		enDesc: 'Numeric stepper with min/max bounds, decimal step & precision',
		icon: 'plus-square',
		group: 'form',
		url: '/pages/component/number-box/number-box',
		keywords: 'stepper counter numeric'
	},
	{
		key: 'textarea',
		codeName: 'vp-textarea',
		zhName: '文本域',
		enName: 'Textarea',
		zhDesc: '多行输入、字数统计、最大长度与自动增高',
		enDesc: 'Multi-line input with character count & auto-height',
		icon: 'file-text',
		group: 'form',
		url: '/pages/component/textarea/textarea',
		keywords: 'multiline comment note'
	},
	{
		key: 'checkbox',
		codeName: 'vp-checkbox',
		zhName: '多选框',
		enName: 'Checkbox',
		zhDesc: '独立或组绑定数组、方形 / 圆形与禁用状态',
		enDesc: 'Single & group multi-select with square/round shapes',
		icon: 'check-square',
		group: 'form',
		url: '/pages/component/checkbox/checkbox',
		keywords: 'check multi group',
		componentCount: 2
	},
	{
		key: 'radio',
		codeName: 'vp-radio',
		zhName: '单选框',
		enName: 'Radio',
		zhDesc: '圆环与连体按钮形态、组内单值绑定与禁用态',
		enDesc: 'Circle & segmented button radio group with single value',
		icon: 'aim',
		group: 'form',
		url: '/pages/component/radio/radio',
		keywords: 'option single choice',
		componentCount: 2
	},
	{
		key: 'switch',
		codeName: 'vp-switch',
		zhName: '开关',
		enName: 'Switch',
		zhDesc: '两态切换、轨道内文案、4 档尺寸与异步拦截',
		enDesc: 'Boolean toggle with inner labels, 4 sizes & async guard',
		icon: 'sliders',
		group: 'form',
		url: '/pages/component/switch/switch',
		keywords: 'toggle boolean on off'
	},
	{
		key: 'slider',
		codeName: 'vp-slider',
		zhName: '滑块',
		enName: 'Slider',
		zhDesc: '单值/区间双滑块、垂直模式、小数步长、间断点与刻度标注',
		enDesc: 'Single & range slider with vertical mode, steps, stops & marks',
		icon: 'control',
		group: 'form',
		url: '/pages/component/slider/slider',
		keywords: 'range drag progress track thumb volume'
	},
	{
		key: 'rate',
		codeName: 'vp-rate',
		zhName: '评分',
		enName: 'Rate',
		zhDesc: '整数与半星评分、滑动连续选择、再次点击清零、分级配色文案与只读精确小数',
		enDesc: 'Star rating with half-star, swipe selection, clearable, graded colors & readonly decimals',
		icon: 'star',
		group: 'form',
		url: '/pages/component/rate/rate',
		keywords: 'rate star score half rating review'
	},
	{
		key: 'search',
		codeName: 'vp-search',
		zhName: '搜索框',
		enName: 'Search',
		zhDesc: '胶囊 / 方形搜索栏、清除按钮、只读跳转与插槽',
		enDesc: 'Pill/square search bar with clear, action button & slots',
		icon: 'search',
		group: 'form',
		url: '/pages/component/search/search',
		keywords: 'query filter bar'
	},
	{
		key: 'select',
		codeName: 'vp-select',
		zhName: '下拉选择',
		enName: 'Select',
		zhDesc: '跟随表单下拉、自动翻转、多选折叠与远程搜索',
		enDesc: 'Dropdown select with auto-flip, multi-tag & remote search',
		icon: 'down',
		group: 'form',
		url: '/pages/component/select/select',
		keywords: 'dropdown combobox autocomplete'
	},
	{
		key: 'tree-select',
		codeName: 'vp-tree-select',
		zhName: '树形选择器',
		enName: 'TreeSelect',
		zhDesc: '组合树形视图与弹层，支持单/多选半选、标签折叠移除、路径展示与搜索定位',
		enDesc: 'Tree picker combining vp-tree & vp-popup with single/multi check, path display & search',
		icon: 'deploymentunit',
		group: 'form',
		url: '/pages/component/tree-select/tree-select',
		keywords: 'tree select hierarchy popup department multi check path search drawer'
	},
	{
		key: 'cascader',
		codeName: 'vp-cascader',
		zhName: '级联选择器',
		enName: 'Cascader',
		zhDesc: '多级步进树形选择、弹窗与内嵌双形态、路径数组、任意级确认与异步懒加载',
		enDesc: 'Multi-level stepped cascader with popup/inline modes, strict mode & async lazy load',
		icon: 'cluster',
		group: 'form',
		url: '/pages/component/cascader/cascader',
		keywords: 'cascader region area category tree level lazy'
	},
	{
		key: 'picker',
		codeName: 'vp-picker',
		zhName: '滚轮选择器',
		enName: 'Picker',
		zhDesc: '单列、多列与级联选择，支持底部弹窗与内嵌',
		enDesc: 'Single, multi-column & cascade wheel picker (popup/inline)',
		icon: 'select',
		group: 'form',
		url: '/pages/component/picker/picker',
		keywords: 'wheel cascade column'
	},
	{
		key: 'datetime-picker',
		codeName: 'vp-datetime-picker',
		zhName: '日期时间选择',
		enName: 'DatetimePicker',
		zhDesc: '日期、时间、年月五种模式与范围/步长联动',
		enDesc: '5 date/time wheel modes with range limits & minute steps',
		icon: 'time-circle',
		group: 'form',
		url: '/pages/component/datetime-picker/datetime-picker',
		keywords: 'date time year month'
	},
	{
		key: 'calendar',
		codeName: 'vp-calendar',
		zhName: '日历选择器',
		enName: 'Calendar',
		zhDesc: '单选 / 区间 / 多选月历、1900–2100 农历节气与快捷项',
		enDesc: 'Single, range & multiple calendar with lunar/solar terms & shortcuts',
		icon: 'calendar-check',
		group: 'form',
		url: '/pages/component/calendar/calendar',
		keywords: 'lunar festival schedule date range multiple'
	},
	{
		key: 'calendar-datetime',
		codeName: 'vp-calendar-datetime',
		zhName: '日历日期时间',
		enName: 'CalendarDatetime',
		zhDesc: '单选日历面板叠加紧凑时分秒滚轮，支持按列显隐与精确范围步长',
		enDesc: 'Single-select calendar with compact H/M/S wheel, toggleable columns & bounds',
		icon: 'calendar',
		group: 'form',
		url: '/pages/component/calendar-datetime/calendar-datetime',
		keywords: 'calendar datetime date time hour minute second schedule picker'
	},
	{
		key: 'upload',
		codeName: 'vp-upload',
		zhName: '文件上传',
		enName: 'Upload',
		zhDesc: '图片 / 视频 / 文件选择、宫格列表、进度与重试',
		enDesc: 'Media & file uploader with progress, abort & retry',
		icon: 'upload',
		group: 'form',
		url: '/pages/component/upload/upload',
		keywords: 'file image video media'
	},
	{
		key: 'signature',
		codeName: 'vp-signature',
		zhName: '手写签名',
		enName: 'Signature',
		zhDesc: '贝塞尔顺滑笔迹与速度笔锋、撤销重做、笔色粗细、透明裁剪、水印与横签自动旋正',
		enDesc: 'Handwritten signature pad with smooth pressure strokes, undo/redo, trim, watermark & landscape rotate',
		icon: 'edit',
		group: 'form',
		url: '/pages/component/signature/signature',
		keywords: 'signature sign draw canvas handwrite contract pen stroke undo redo landscape'
	},
	{
		key: 'image-cropper',
		codeName: 'vp-image-cropper',
		zhName: '图片裁剪',
		enName: 'ImageCropper',
		zhDesc: '全屏与内嵌双形态、矩形/圆形透明裁切、多比例预设、8向拖拽框、微调角度与翻转',
		enDesc: 'Popup & inline image cropper with rect/circle mask, ratio presets, 8-handle resize, angle ruler & flip',
		icon: 'scissor',
		group: 'form',
		url: '/pages/component/image-cropper/image-cropper',
		keywords: 'crop cropper image avatar cut resize rotate flip circle aspect ratio canvas'
	}
]

export const DEMO_TOOLS : DemoToolMeta[] = [
	{
		key: 'date',
		codeName: 'createDate / solarToLunar',
		zhName: '时间与农历工具',
		enName: 'Date & Lunar',
		zhDesc: '链式日期格式化、时间边界计算、日期加减与跨端兼容',
		enDesc: 'Chainable date formatting, boundaries & date arithmetic',
		zhTag: '日期',
		enTag: 'Date',
		icon: 'calendar',
		url: '/pages/tool/date'
	},
	{
		key: 'debounce',
		codeName: 'debounce',
		zhName: '防抖函数',
		enName: 'Debounce',
		zhDesc: '停止触发后延迟执行，支持 leading / flush / cancel',
		enDesc: 'Delay execution until idle with leading, flush & cancel',
		zhTag: '高频控制',
		enTag: 'Timing',
		icon: 'search',
		url: '/pages/tool/debounce'
	},
	{
		key: 'throttle',
		codeName: 'throttle',
		zhName: '节流函数',
		enName: 'Throttle',
		zhDesc: '固定时间窗口最多执行一次，支持 flush / cancel',
		enDesc: 'Limit invocation frequency with leading, flush & cancel',
		zhTag: '高频控制',
		enTag: 'Timing',
		icon: 'thunderbolt',
		url: '/pages/tool/throttle'
	},
	{
		key: 'id',
		codeName: 'createId',
		zhName: '随机 ID 生成',
		enName: 'Random ID',
		zhDesc: '自定义前缀、位数与大小写，同毫秒高可靠去重',
		enDesc: 'Custom prefix, length & casing with collision resistance',
		zhTag: '工具',
		enTag: 'Util',
		icon: 'key',
		url: '/pages/tool/id'
	},
	{
		key: 'persist',
		codeName: 'createPersistedState',
		zhName: 'Pinia 持久化',
		enName: 'Pinia Persist',
		zhDesc: '插件式注册、指定 paths 字段与冷启动状态恢复',
		enDesc: 'Pinia state persistence with selective paths & hydration',
		zhTag: '状态管理',
		enTag: 'Store',
		icon: 'database',
		url: '/pages/tool/persist'
	},
	{
		key: 'request',
		codeName: 'request / createRequest',
		zhName: '网络请求',
		enName: 'HTTP Request',
		zhDesc: 'axios 风格封装、拦截器、Token 注入、上传下载与中断',
		enDesc: 'Axios-style HTTP client with interceptors, upload & abort',
		zhTag: '网络',
		enTag: 'Network',
		icon: 'cloud',
		url: '/pages/tool/request'
	},
	{
		key: 'locale',
		codeName: 'locale',
		zhName: '国际化 locale',
		enName: 'Localization',
		zhDesc: '全局语言切换、跟随系统、自定义语种与热覆写演示',
		enDesc: 'Live i18n switching, system locale & custom language packs',
		zhTag: '多语言',
		enTag: 'i18n',
		icon: 'translate',
		url: '/pages/tool/locale'
	}
]

export function getDemoItemComponentCount(item : DemoComponentMeta) : number {
	return item.componentCount != null && item.componentCount > 0 ? item.componentCount : 1
}

export const DEMO_COMPONENT_TOTAL : number = DEMO_COMPONENTS.reduce(
	(sum : number, item : DemoComponentMeta) : number => sum + getDemoItemComponentCount(item),
	0
)

const COMPONENT_BY_KEY : Record<string, DemoComponentMeta> = {}
for (let i = 0; i < DEMO_COMPONENTS.length; i++) {
	COMPONENT_BY_KEY[DEMO_COMPONENTS[i].key] = DEMO_COMPONENTS[i]
}

const GROUP_BY_KEY : Record<string, DemoGroupMeta> = {}
for (let i = 0; i < DEMO_GROUPS.length; i++) {
	GROUP_BY_KEY[DEMO_GROUPS[i].key] = DEMO_GROUPS[i]
}

export function getDemoComponentMeta(key : string) : DemoComponentMeta | null {
	return COMPONENT_BY_KEY[key] ?? null
}

export function getDemoGroupMeta(key : DemoGroupKey) : DemoGroupMeta | null {
	return GROUP_BY_KEY[key] ?? null
}
