/**
 * 原子接口：listComponents
 * 纯本地数据，不依赖网络；返回结构遵循 mcp.json 中的 outputSchema。
 */
const COMPONENTS = [
	{ name: 'vp-button', title: '按钮', category: '基础组件', summary: '实心 / 朴素 / 虚线等变体与图标' },
	{ name: 'vp-fab', title: '悬浮按钮', category: '基础组件', summary: '悬浮操作按钮，支持四角停靠与内联双形态、扩展胶囊文案、角标红点、自由拖拽磁吸贴边与智能象限展开操作菜单' },
	{ name: 'vp-icon', title: '图标', category: '基础组件', summary: '内置 601 个字体图标，支持自定义字体图标集、图片图标（含浅深色双图）与单次 fontFamily 覆写' },
	{ name: 'vp-toast', title: '轻提示', category: '反馈组件', summary: '全局提示、类型图标、loading 加载态与防穿透遮罩' },
	{ name: 'vp-notify', title: '消息通知', category: '反馈组件', summary: '顶/底部滑入语义通知横幅与浮卡，支持 notify 命令式调用、状态栏安全区避让与自定义插槽' },
	{ name: 'vp-modal', title: '模态框', category: '反馈组件', summary: '居中对话框，支持声明式与命令式调用、异步关闭拦截与自定义插槽' },
	{ name: 'vp-overlay', title: '遮罩层', category: '反馈组件', summary: '全屏遮罩容器，支持透明度、自定义背景色、毛玻璃模糊、过渡时长与嵌入内容' },
	{ name: 'vp-popup', title: '弹出层', category: '反馈组件', summary: '上下左右居中五向弹层与抽屉容器，支持圆角、关闭按钮与安全区' },
	{ name: 'vp-action-sheet', title: '动作面板', category: '反馈组件', summary: '底部操作菜单，支持语义色、图标、二级说明、禁用与加载态' },
	{ name: 'vp-loading', title: '加载指示器', category: '反馈组件', summary: '圆环旋转与三点脉冲两种加载样式，支持垂直排列与全屏遮罩' },
	{ name: 'vp-notice-bar', title: '通告栏', category: '反馈组件', summary: '五档语义配色提示条，支持横向自适应跑马灯、原地暂停恢复、多行折行、纵向多条无缝轮播与关闭/链接模式' },
	{ name: 'vp-popover', title: '气泡弹出框', category: '反馈组件', summary: '12 方位自动翻转气泡浮层，支持操作菜单、文字提示 Tooltip、自定义内容插槽与浅/深色主题' },
	{ name: 'vp-dropdown-menu', title: '下拉筛选菜单', category: '反馈组件', summary: '列表多维筛选条容器，支持上下双方向展开、自定义激活色、遮罩控制、同页互斥与吸顶组合' },
	{ name: 'vp-dropdown-item', title: '下拉筛选菜单项', category: '反馈组件', summary: '配合 vp-dropdown-menu 使用，支持单选选项列表、自定义筛选面板插槽、锁定标题与 beforeToggle 拦截' },
	{ name: 'vp-load-more', title: '加载更多', category: '反馈组件', summary: '独立列表底部状态条，支持 loadmore / loading / nomore / error 四态、装饰分割线、圆点收尾、安全区与失败重试' },
	{ name: 'vp-alert', title: '警告提示', category: '反馈组件', summary: '页内静态五档语义提示框，支持 soft / solid / outline 三种变体、多行描述、通栏 banner 形态、操作按钮与可关闭控制' },
	{ name: 'vp-share-sheet', title: '分享面板', category: '反馈组件', summary: '底部多行横向滚动分享面板，内置微信/朋友圈/QQ/微博/链接/海报/二维码预设、自定义渐变底块、角标与微信小程序原生转发' },
	{ name: 'vp-tabs', title: '标签页', category: '基础组件', summary: '等宽标签与下划线指示器，v-model 绑定选中项' },
	{ name: 'vp-pagination', title: '分页器', category: '基础组件', summary: '多页码自动两端省略号（可见按钮数恒定）与简洁双形态分页，支持 total/pageSize 或 pageCount 推导总页数、三档尺寸、圆形页码、箭头图标与单页隐藏' },
	{ name: 'vp-segmented', title: '分段控制器', category: '基础组件', summary: '平滑滑动指示块分段切换器，支持等宽/紧凑双形态、三档尺寸、胶囊圆角、图标徽标与异步 beforeChange 拦截' },
	{ name: 'vp-grid', title: '宫格', category: '基础组件', summary: '1–8 列均分网格容器，支持无重叠边线与间距卡片双形态、正方形格子、横纵排布与圆角' },
	{ name: 'vp-grid-item', title: '宫格项', category: '基础组件', summary: '配合 vp-grid 使用，支持图标彩色底块、数字徽标与红点、禁用态、路由跳转及三处插槽' },
	{ name: 'vp-text', title: '文本', category: '数据展示', summary: '字号、颜色、加粗与超长省略' },
	{ name: 'vp-read-more', title: '展开更多', category: '数据展示', summary: '文本超行折叠，展开后可收起' },
	{ name: 'vp-tag', title: '标签', category: '数据展示', summary: '多色状态标记、朴素/实心样式、前置图标、可关闭（closable）与可选中（checkable）芯片' },
	{ name: 'vp-badge', title: '徽标', category: '数据展示', summary: '数字、文字与圆点角标提醒' },
	{ name: 'vp-count-down', title: '倒计时', category: '数据展示', summary: '倒计时展示，支持格式模板、毫秒级渲染、截止时间戳、数字色块形态与开始 / 暂停 / 重置控制' },
	{ name: 'vp-count-to', title: '数字滚动', category: '数据展示', summary: '数字动态滚动展示，支持数值插值计数（count）与逐位纵向滚轮（roll）、纯文本与数字色块双形态、千分位小数、前后缀、多种缓动曲线、自定义格式化及启停控制' },
	{ name: 'vp-qrcode', title: '二维码', category: '数据展示', summary: '零依赖标准二维码组件，支持 Version 1~40 与 L/M/Q/H 四档纠错、方块/圆角/圆点码点与码眼、渐变配色、中心 Logo、过期/加载/已扫描遮罩及导出保存' },
	{ name: 'vp-barcode', title: '条形码', category: '数据展示', summary: '零依赖一维条形码独立组件，支持 CODE128/A/B/C、EAN13、EAN8、UPCA、CODE39（含 Mod43）、ITF14、ITF 与 CODABAR 共 11 种码制、自动校验码、保护条分组排版与导出保存' },
	{ name: 'vp-image', title: '图片', category: '数据展示', summary: '加载中 / 失败重试占位与预设圆角' },
	{ name: 'vp-swiper', title: '轮播图', category: '数据展示', summary: '跨端轮播视图容器，支持数据驱动与 #item 插槽、pill/dot/line/number 四形态指示器、露边卡片缩放、纵向轮播、渐变标题栏与左右切换箭头' },
	{ name: 'vp-image-preview', title: '图片预览', category: '数据展示', summary: '全屏沉浸式图片查看器，支持声明式与 imagePreview 命令式调用、双指/双击缩放、放大平移边缘切图、90° 旋转、下拉关闭与保存下载' },
	{ name: 'vp-avatar', title: '头像', category: '数据展示', summary: '支持图片、文字与姓名缩写、图标自动降级、圆形/方形、语义色与随机色、大图预览与右下角角标插槽' },
	{ name: 'vp-avatar-group', title: '头像组', category: '数据展示', summary: '叠放头像组容器，支持组合式子组件与 items 数据驱动、maxCount 截断显示 +N、total 总人数覆盖、负/正间距与左右层叠顺序' },
	{ name: 'vp-divider', title: '分割线', category: '数据展示', summary: '支持水平与垂直方向、实线/虚线/点线、0.5px 细线、两端渐隐渐变、左中右文字与图标插槽' },
	{ name: 'vp-circle-progress', title: '环形进度', category: '数据展示', summary: '环形百分比与中心自定义内容' },
	{ name: 'vp-line-progress', title: '线性进度', category: '数据展示', summary: '条形填充与右侧百分比' },
	{ name: 'vp-steps', title: '步骤条', category: '数据展示', summary: '流程与时间轴容器，支持横向向导、纵向快递轨迹与审批流、圆点模式、倒序排列、实/虚线连接与 items 数据驱动' },
	{ name: 'vp-step', title: '步骤项', category: '数据展示', summary: '单个步骤节点，支持独立状态覆盖、图标、时间戳（底/右/左三位置）、快捷状态标签与多具名插槽' },
	{ name: 'vp-card', title: '卡片', category: '数据展示', summary: '带标题、副标题与自定义内容' },
	{ name: 'vp-row', title: '布局行', category: '布局', summary: '12 分栏的行容器，支持分栏间隔与对齐' },
	{ name: 'vp-col', title: '布局列', category: '布局', summary: '按栏数占据宽度并支持左偏移的列容器' },
	{ name: 'vp-safe-area', title: '安全区域', category: '基础组件', summary: '全面屏/刘海屏安全区占位与包裹容器，支持四边预设与自由组合、状态栏、最小兜底、额外留白与固定底栏占位' },
	{ name: 'vp-navbar', title: '导航栏', category: '基础组件', summary: '自定义顶部导航栏，支持状态栏占位、微信小程序胶囊避让、返回+首页双键胶囊、毛玻璃、沉浸式滚动渐显与扩展插槽' },
	{ name: 'vp-tabbar', title: '底部标签栏', category: '基础组件', summary: '自定义底部标签栏，支持通栏与悬浮胶囊岛、底部安全区占位、双态图标与图片、角标红点、中间凸起按钮、毛玻璃与异步切换拦截' },
	{ name: 'vp-sticky', title: '粘性吸顶', category: '基础组件', summary: '跨端吸顶/吸底容器，支持自定义偏移量、指定容器边缘平滑推出、局部 scroll-view 驱动与阴影回调' },
	{ name: 'vp-back-top', title: '回到顶部', category: '基础组件', summary: '滚动超过阈值自动显现的回到顶部悬浮按钮，支持平滑回顶、中性/品牌/深墨三风格、圆/方形、短文案、底部安全区避让与局部 scroll-view 联动' },
	{ name: 'vp-index-bar', title: '索引栏', category: '基础组件', summary: '按字母或分类快速检索的长列表容器，支持内置定高滚动与整页滚动双模式、吸顶分组平滑顶推、右侧连续滑动定位、居中与侧边跟随气泡及震动反馈' },
	{ name: 'vp-index-anchor', title: '索引锚点', category: '基础组件', summary: '配合 vp-index-bar 使用的分组锚点标题栏，支持自定义标题、高亮状态联动与默认作用域插槽' },
	{ name: 'vp-space', title: '间距布局', category: '基础组件', summary: '跨端弹性间距容器，支持水平单行、水平自动换行、纵向堆叠、行列双间距、等分铺满与行内分隔符' },
	{ name: 'vp-space-item', title: '间距子项', category: '基础组件', summary: '配合 vp-space 使用的间距单元，支持单项 flex 占比与自定义分隔符插槽' },
	{ name: 'vp-sidebar', title: '侧边导航', category: '基础组件', summary: '竖向分类导航栏，支持组合式与 items 双模式、左侧激活指示条、反弧过渡圆角、定高自动居中与异步 beforeChange 拦截' },
	{ name: 'vp-sidebar-item', title: '侧边导航项', category: '基础组件', summary: '配合 vp-sidebar 使用的单个分类项，支持前置图标、数字徽标与小红点、禁用态及作用域插槽' },
	{ name: 'vp-transition', title: '过渡动画', category: '基础组件', summary: '跨端统一进出场过渡动画容器，内置 fade / fade-* / slide-* / zoom / zoom-out / bounce 12 种预设与数组组合，支持差异化入退场时长延迟、缓动曲线、变换原点、自定义类名、首屏 appear、懒渲染与关闭销毁' },
	{ name: 'vp-cell', title: '单元格', category: '数据展示', summary: '列表项、说明文字与跳转箭头' },
	{ name: 'vp-cell-group', title: '单元格组', category: '数据展示', summary: '为一组单元格提供统一的分组标题与边框' },
	{ name: 'vp-drag-cell', title: '拖拽单元格', category: '数据展示', summary: '可拖拽排序容器，支持流式标签、单列列表与多列宫格排序、长按与手柄双模式、尾部固定追加插槽与底部删除栏' },
	{ name: 'vp-swipe-action', title: '滑动单元格', category: '数据展示', summary: '左滑/右滑操作单元格，支持左右动作按钮与插槽、横纵方向锁定、橡皮筋阻尼、轻扫吸附与异步 beforeClose 拦截' },
	{ name: 'vp-swipe-action-group', title: '滑动单元格组', category: '数据展示', summary: '管理一组滑动单元格，支持手风琴互斥自动收起、组级禁用与 closeAll 一键收起' },
	{ name: 'vp-collapse', title: '折叠面板', category: '数据展示', summary: '折叠内容容器，支持多开与手风琴、三种外观、异步拦截与批量展开收起' },
	{ name: 'vp-collapse-item', title: '折叠面板项', category: '数据展示', summary: '单个折叠面板项，支持图标、副标题、右侧值、插槽定制与脱离容器独立使用' },
	{ name: 'vp-tree', title: '树形视图', category: '数据展示', summary: '树形数据、展开收起与勾选' },
	{ name: 'vp-page-list', title: '分页列表', category: '数据展示', summary: '下拉刷新、上滑加载、失败重试、空态与回到顶部' },
	{ name: 'vp-table', title: '数据表格', category: '数据展示', summary: '拍平式列配置与 flatten 拍平渲染表格，支持表头吸顶、左侧冻结列、横向滚动、点击排序、汇总行与按列自定义 #cell 插槽' },
	{ name: 'vp-waterfall', title: '瀑布流', category: '数据展示', summary: '跨端 1–6 列瀑布流容器，支持最短列智能同步排布、无宽高数据真实列高渐进平衡、顺序轮询、minColumnWidth 响应式自适应列数、增量追加不跳列、原地更新与删除、内置默认卡片及多列骨架占位' },
	{ name: 'vp-empty', title: '空状态', category: '数据展示', summary: '五种预设场景（无数据、搜索无果、网络异常、加载失败、无权限）与操作按钮' },
	{ name: 'vp-skeleton', title: '骨架屏', category: '数据展示', summary: '首屏加载占位容器，支持段落/列表/卡片/头像预设、repeat 多组重复、pulse 呼吸脉冲与 shimmer 扫光动画及自定义模板插槽' },
	{ name: 'vp-skeleton-item', title: '骨架原子块', category: '数据展示', summary: '自由拼装骨架屏的占位单元，支持 text / title / rect / circle / avatar / image / button 七种形态' },
	{ name: 'vp-descriptions', title: '描述列表', category: '数据展示', summary: '键值对结构化详情展示容器，支持 1~4 列网格、span 列合并、水平/垂直方向、带边框表格式、三档密度与 items 数据驱动' },
	{ name: 'vp-descriptions-item', title: '描述列表项', category: '数据展示', summary: '配合 vp-descriptions 使用的单个详情条目，支持跨列 span、单项标签宽与对齐覆盖及插槽' },
	{ name: 'vp-watermark', title: '水印', category: '数据展示', summary: '跨端页面与局部容器防泄密水印，支持全屏/局部双模式、单/多行文字、图片与图文混排、砖墙交错排布、深浅色自适应、图片灰度化及 Web 端防篡改守护' },
	{ name: 'vp-form', title: '表单', category: '表单组件', summary: '字段收集、规则校验与错误提示' },
	{ name: 'vp-form-item', title: '表单项', category: '表单组件', summary: '表单字段容器，负责标签与校验提示' },
	{ name: 'vp-input', title: '输入框', category: '表单组件', summary: '标签、前后缀、密码与清除' },
	{ name: 'vp-code-input', title: '验证码输入', category: '表单组件', summary: '分格验证码与支付密码输入框，支持方框/底线/浅底、连体模式、圆点/字符掩码、字符过滤大写、闪烁光标与自定义虚拟键盘联动' },
	{ name: 'vp-code', title: '验证码倒计时', category: '表单组件', summary: '短信与邮箱验证码获取按钮，内置待获取/发送中/倒计时/重新获取状态机，支持异步 beforeSend 拦截、keepRunning 切页持久化、四种外观与默认插槽自定义' },
	{ name: 'vp-slide-verify', title: '滑动验证', category: '表单组件', summary: '人机行为验证组件，支持拼图滑块与滑动解锁条双模式、内嵌与弹窗双形态、内置矢量场景底图、服务端双图接入、轨迹采集与异步 verify 校验' },
	{ name: 'vp-captcha', title: '图形验证码', category: '表单组件', summary: 'Canvas 2D 图形验证码，支持字符与算术题本地生成、干扰难度档位、服务端图片模式、自动过期与 validate 校验' },
	{ name: 'vp-number-keyboard', title: '安全数字键盘', category: '表单组件', summary: '虚拟数字键盘，支持 3 列经典与 4 列右侧确认双主题、金额小数与身份证模式、随机乱序防窥、长按退格及 vp-code-input 联动' },
	{ name: 'vp-plate-keyboard', title: '车牌号键盘', category: '表单组件', summary: '中国大陆车牌号专用虚拟键盘，支持 7 位普通/特种与 8 位新能源车牌切换、31 省简称对称键位、自动省↔字母切页、按位国标防误触禁用（屏蔽 I/O）、内置点选预览槽位、长按连续退格与合规性校验' },
	{ name: 'vp-number-box', title: '数字输入框', category: '表单组件', summary: '加减按钮、范围 / 步长 / 精度与宽度' },
	{ name: 'vp-textarea', title: '文本域', category: '表单组件', summary: '多行输入、字数统计与自动增高' },
	{ name: 'vp-checkbox', title: '多选框', category: '表单组件', summary: '多项选择、方形 / 圆形与禁用' },
	{ name: 'vp-checkbox-group', title: '多选框组', category: '表单组件', summary: '统一管理一组多选框的取值' },
	{ name: 'vp-radio', title: '单选框', category: '表单组件', summary: '单项选择，配合组统一取值' },
	{ name: 'vp-radio-group', title: '单选框组', category: '表单组件', summary: '统一管理一组单选框的取值' },
	{ name: 'vp-switch', title: '开关', category: '表单组件', summary: '两项状态切换、轨道内文案与变化前钩子' },
	{ name: 'vp-slider', title: '滑块', category: '表单组件', summary: '单值/区间双滑块、水平/垂直方向、步长间断点、刻度标注与气泡提示' },
	{ name: 'vp-rate', title: '评分', category: '表单组件', summary: '星级评分控件，支持半星、滑动连续评分、二次点击清零、自定义图标或字符、按分值变色与文案及表单校验联动' },
	{ name: 'vp-search', title: '搜索框', category: '表单组件', summary: '胶囊/方形搜索栏、清除按钮、只读跳转、操作按钮与前后插槽' },
	{ name: 'vp-select', title: '下拉选择', category: '表单组件', summary: '跟随表单控件的浮层下拉选择器，支持单选/多选折叠、本地与远程搜索分页、自动翻转并联动表单校验' },
	{ name: 'vp-tree-select', title: '树形选择器', category: '表单组件', summary: '由 vp-tree 与 vp-popup 组合的树形选择器，支持内置表单触发框与受控弹窗双形态、单选与多选半选、父子不联动、仅选叶子、标签联动移除、完整路径展示、关键字搜索与表单校验联动' },
	{ name: 'vp-cascader', title: '级联选择器', category: '表单组件', summary: '多级步进树形选择器，支持底部弹窗与内嵌双形态、单值或路径数组、任意级确认与异步懒加载' },
	{ name: 'vp-picker', title: '滚轮选择器', category: '表单组件', summary: '单列、多列与级联选择，支持底部弹窗与内嵌模式并联动表单校验' },
	{ name: 'vp-datetime-picker', title: '日期时间选择器', category: '表单组件', summary: 'date / datetime / time / year-month / year 五种模式、范围限制与分钟步长' },
	{ name: 'vp-calendar', title: '日历选择器', category: '表单组件', summary: '单选 / 区间（range）/ 多选（multiple）月历、内置与自定义快捷选择、年月速选、农历节气、范围禁用与日期标注，支持弹窗与内嵌' },
	{ name: 'vp-calendar-datetime', title: '日历日期时间选择器', category: '表单组件', summary: '组合单选日历面板与紧凑时/分/秒滚轮的日期时间选择器，支持 showTime / showHour / showMinute / showSecond 按列控制时分秒显隐、精确到秒的范围限制、分/秒步长、农历与弹窗/内嵌双形态' },
	{ name: 'vp-upload', title: '上传', category: '表单组件', summary: '图片 / 视频 / 文件选择、上传进度、中断与失败重试' },
	{ name: 'vp-signature', title: '手写签名', category: '表单组件', summary: '跨端 Canvas 2D 手写电子签名组件，支持二次贝塞尔平滑笔迹、速度感应笔锋、多步撤销/重做、笔色与粗细切换、参考基线/网格、防伪水印、透明底与去白边自动裁剪、横签自动旋正及导出保存' },
	{ name: 'vp-image-cropper', title: '图片裁剪', category: '表单组件', summary: '零依赖跨端图片裁剪组件，支持全屏弹窗与内嵌双形态、矩形与透明正圆裁剪、多档比例预设、8 向可拖拽缩放框与松手自动回中、双指缩放、90° 旋转、-45°~+45° 自由微调刻尺与水平/垂直镜像翻转导出' }
]

async function listComponents({ keyword } = {}) {
	if (keyword !== undefined && typeof keyword !== 'string') {
		return {
			isError: true,
			content: [{ type: 'text', text: '参数 keyword 必须是字符串' }]
		}
	}

	const kw = (keyword || '').trim().toLowerCase()
	const components = kw === ''
		? COMPONENTS
		: COMPONENTS.filter((item) => {
			return item.name.indexOf(kw) >= 0 ||
				item.title.indexOf(kw) >= 0 ||
				item.category.indexOf(kw) >= 0 ||
				item.summary.indexOf(kw) >= 0
		})

	const text = components.length === 0
		? `没有匹配「${keyword}」的组件，可以换个关键词，例如 input、表单、按钮`
		: `共 ${components.length} 个组件：` + components.map((item) => `${item.name}（${item.title}）`).join('、')

	return {
		isError: false,
		content: [{ type: 'text', text }],
		structuredContent: {
			total: components.length,
			components
		}
	}
}

module.exports = listComponents
