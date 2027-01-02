---
name: vapor-ui
description: vapor-ui uni-app x 蒸汽模式组件库速查。当用户在 uni-app x / uvue 项目中使用 vp-* 组件（button/fab/text/read-more/tag/card/descriptions/descriptions-item/cell/cell-group/drag-cell/swipe-action/swipe-action-group/collapse/collapse-item/steps/step/row/col/space/space-item/sidebar/sidebar-item/transition/grid/grid-item/segmented/pagination/safe-area/navbar/tabbar/sticky/back-top/index-bar/index-anchor/form/form-item/input/code-input/code/slide-verify/captcha/number-keyboard/plate-keyboard/number-box/textarea/checkbox/checkbox-group/radio/radio-group/switch/slider/rate/search/select/tree-select/cascader/picker/datetime-picker/calendar/calendar-datetime/tree/table/waterfall/icon/toast/notify/modal/overlay/popup/popover/dropdown-menu/dropdown-item/action-sheet/share-sheet/loading/load-more/notice-bar/alert/empty/skeleton/skeleton-item/tabs/circle-progress/line-progress/upload/signature/image-cropper/image/swiper/image-preview/avatar/avatar-group/divider/badge/count-down/count-to/qrcode/barcode/watermark/page-list），编写或审查蒸汽模式页面，调整主题 CSS 变量，配置多语言国际化（locale），使用全局轻提示 toast / 消息通知 notify / 图片预览 imagePreview、日期 / 防抖 / 节流 / 随机 ID 工具、Pinia 状态持久化插件，或用 request 发请求、写拦截器、中断请求、上传 / 下载文件、封装 request 时使用。
license: MIT
---

# vapor-ui

面向 uni-app x **蒸汽（Vapor）模式**的组件库。组件通过 easycom 自动注册，模板里直接写 `<vp-*>`，不需要 import 与注册。

## 何时使用

- 在 uni-app x / uvue 项目里写页面或组件，需要选择、组合 `vp-*` 组件。
- 需要表单字段收集、规则校验、错误提示或标签布局（`vp-form` / `vp-form-item`）。
- 需要确认某个组件的属性、事件、插槽或组件方法。
- 需要排查蒸汽模式样式问题（后代选择器、`gap` 版本兼容、`:active`、样式不继承）。
- 需要覆盖主题 CSS 变量，或使用日期 / 防抖 / 节流 / 随机 ID 工具。
- 需要发 HTTP 请求、注入 token、统一处理业务码与 401、中断请求、上传 / 下载文件，或封装 `request`。

## 工作流

1. 先读 `references/components.md` 找到目标组件的 API（表单用 `vp-form` / `vp-form-item`），不要凭印象编造属性。
2. 涉及布局或样式时读 `references/constraints.md`，确认符合蒸汽模式限制。
3. 需要换肤或深色模式时读 `references/theming.md`。
4. 需要全局轻提示、国际化（locale）、日期、防抖、节流、随机 ID 或 Pinia 持久化时读 `references/utils.md`。
5. 需要发请求、写拦截器、中断或封装 request 时读 `references/request.md`。
6. 生成代码后自查：数值属性是否用 `:` 绑定、布尔属性是否用简写、是否显式传了默认值、是否用了不存在的组件 / 属性、是否违反蒸汽模式约束。

## 硬性约定

- 组件名统一 `vp-*`，easycom 自动注册，不要手写 import。
- 数值型属性用 `:` 绑定：`:maxlength="20"`，不要写 `maxlength="20"`。
- 布尔属性为 `true` 时用简写：`clearable`，不要写 `clearable="true"` 或 `:clearable="true"`；默认值不用显式传（例如 `type` 默认 `primary`、`size` 默认 `medium`、`variant` 默认 `solid` / `outlined`、`border` 默认开启）。
- 尺寸属性支持数字（按 px）或带单位字符串（`24px` / `300rpx` / `30%`）。
- 蒸汽模式只支持 class 选择器；不要写后代 / 子代选择器。
- 样式不继承，文字样式必须落在 `<text>` 自身。
- `gap` 在蒸汽模式 5.33+ 支持；兼容低版本时用 `margin`。
- App 端不支持 `:active` 伪类，点击态用 `hover-class`。
- 组件根节点定制用 `custom-class` 或组件提供的 `customXxxClass`，也可以直接写内联 `style`。
- 图标统一用 `vp-icon`，不要混用其他图标库。
- 输入类组件（`vp-input` / `vp-code-input` / `vp-textarea` / `vp-number-box` / `vp-search` / `vp-tree` / `vp-tree-select` 搜索框）在 App 端依赖 `uni-form` 模块。

## 组件速查

| 组件 | 用途 |
| --- | --- |
| `vp-button` | 按钮：5 类型 × 5 变体 × 4 尺寸，图标、加载、禁用 |
| `vp-fab` | 悬浮按钮：四角停靠与内联双形态、6 配色 × 3 变体 × 3 尺寸、扩展胶囊文案、角标红点、自由拖拽磁吸贴边与智能象限展开操作菜单 |
| `vp-icon` | 图标：599 个内置字形（含标准别名共 601 个名称），6 档配色 |
| `vp-text` | 文本：7 类型（含 danger / info）× 5 字号，省略、前后缀 |
| `vp-read-more` | 展开更多：超过 `lines` 行折叠并显示「展开更多」，展开后可收起，短文本自动隐藏按钮 |
| `vp-tag` | 标签：朴素 / 实心，胶囊圆角，4 档尺寸，前置图标、可关闭（`closable`）与可选中（`checkable`） |
| `vp-badge` | 徽标：数字 / 文字 / 圆点，可包裹内容定位右上角 |
| `vp-count-down` | 倒计时：`time` / `endTime` / `format` / `millisecond` / `variant`（text / block 色块），ref 方法 `start` / `pause` / `reset` |
| `vp-count-to` | 数字滚动：`startVal` / `endVal` / `duration` / `decimals` / `separator` / `prefix` / `suffix` / `mode`（count / roll 逐位滚轮）/ `variant`（text / block）/ `easing` / `formatter`，动态无缝衔接，ref 方法 `start` / `pause` / `resume` / `reset` / `restart` / `getCurrent` |
| `vp-qrcode` | 二维码：零依赖 ISO/IEC 18004 编码，支持 `errorLevel` / `dotStyle` / `eyeStyle` / `color`（纯色或渐变）/ `icon` 中心 Logo / `status` 状态遮罩刷新，ref 方法 `redraw` / `toDataURL` / `toTempFilePath` / `save` |
| `vp-barcode` | 条形码：零依赖 11 种码制（`CODE128` / `CODE128A/B/C` / `EAN13` / `EAN8` / `UPCA` / `CODE39` / `ITF14` / `ITF` / `CODABAR`），自动校验码与保护条分组排版，ref 方法 `redraw` / `toDataURL` / `toTempFilePath` / `save` |
| `vp-circle-progress` | 环形进度：Canvas 2D 矢量圆环（0-100），支持 `lineCap` 端点、`duration` 逐帧平滑动画与中心自定义插槽 |
| `vp-line-progress` | 线性进度：条形填充 + 右侧百分比 |
| `vp-steps` / `vp-step` | 步骤条：横向向导 / 纵向快递物流与审批进程，`dot` 圆点 / `reverse` 倒序 / `timePosition`（bottom/right/left）/ `lineStyle`（solid/dashed）/ 多状态与 `items` 数据驱动 |
| `vp-card` | 卡片：标题 / 副标题 / 页头 / 页尾 |
| `vp-row` / `vp-col` | 布局：12 分栏，span / offset / gutter / justify / align，列点击不冒泡 |
| `vp-grid` / `vp-grid-item` | 宫格：1–8 列均分网格、无重叠边线与间距卡片、正方形格子、金刚区图标底块（`iconBg`）、数字徽标/红点与路由跳转 |
| `vp-segmented` | 分段控制器：平滑滑块分段切换、等宽与自适应（`block`）双形态、三档尺寸、胶囊圆角、图标/徽标与异步 `beforeChange` 拦截 |
| `vp-pagination` | 分页器：多页码自动省略号（`maxButtons` 恒定可见数）与 `mode="simple"` 简洁形态、`total` + `pageSize` 或 `pageCount` 推导总页数、三档尺寸、`round` / `arrow`、`hideOnSinglePage` 与 `prev` / `next` / `page` / `info` 插槽 |
| `vp-safe-area` | 安全区域：全面屏 / 刘海屏 / 手势条四边占位与内容包裹，`position` / `edges` / `statusBar` / `minSize` / `extra` / `fixed` / `placeholder` / `surface` / `disabled` |
| `vp-navbar` | 导航栏：自定义顶部导航栏、状态栏占位、小程序胶囊避让、返回 + 首页双键胶囊、自动返回与 `beforeBack` 拦截、渐变 / 毛玻璃 / 沉浸滚动渐显及 `#left` / `#title` / `#right` / `#bottom` 插槽 |
| `vp-tabbar` | 底部标签栏：通栏与悬浮胶囊岛（`floating`）、底部安全区占位、双态图标/图片、角标红点、中间凸起发布大按钮（`midButton`）、毛玻璃、胶囊/圆点指示器与异步 `beforeChange` 拦截 |
| `vp-sticky` | 粘性吸顶：跨端吸顶/吸底固定容器、`offsetTop` / `offsetBottom` 偏移、`containerSelector` / `containerHeight` 容器边缘推出、`scrollTop` 局部滚动驱动与 `shadow` |
| `vp-back-top` | 回到顶部：页面滚动超阈（`offset`）自动淡入显现、平滑回顶（`targetTop` / `duration`）、`default`/`primary`/`dark` 三风格、圆/方形、短文案、左右停靠与底部安全区避让、受控 `scrollTop` + `autoScroll="false"` 联动局部 `scroll-view` |
| `vp-index-bar` / `vp-index-anchor` | 索引栏与锚点：通讯录/城市字母检索，支持传入 `height` 内置 `<scroll-view>` 局部滚动与页面滚动双模式、吸顶分组平滑顶推、右侧连续滑动定位、`center`/`side` 双形态大字母气泡、自定义 `highlightColor`、轻震动与 `scrollTo`/`refresh` 方法 |
| `vp-space` / `vp-space-item` | 间距布局：跨端弹性等距容器，支持 `direction`（horizontal/vertical）、`size`（预设档位、像素或 `[col, row]` 二元组）、`wrap` 自动换行、`align`/`justify`/`fill`、单项 `flex` 占比与行内 `split` 分隔符 |
| `vp-sidebar` / `vp-sidebar-item` | 侧边导航：竖向分类导航栏，支持声明式子组件与 `items` 双模式、左侧指示条、无伪元素反弧圆角（`roundedCorner`）、定高滚动自动居中、前置图标/徽标/红点、禁用态、异步 `beforeChange` 与 `scrollTo`/`getActiveValue` 方法 |
| `vp-transition` | 过渡动画容器：12 种预设（`fade` / `fade-*` / `slide-*` / `zoom` / `zoom-out` / `bounce`）与预设数组组合、`{ enter, leave }` 独立时长与错峰 `delay`、`spring`/`snappy`/自定义 `cubic-bezier`、`distance`/`origin`、`name="custom"` 6 阶段外部类名、`appear`/`lazyRender`/`destroyOnClose`、`mounted-change` 与 `getPhase()` |
| `vp-cell` / `vp-cell-group` | 单元格与分组：标题 / 内容值 / 说明 / 箭头 / 组级边框联动 |
| `vp-drag-cell` | 拖拽单元格：流式标签 / 单列列表 / 多列宫格拖拽排序，支持长按与手柄双模式、尾部固定追加插槽与底部删除栏 |
| `vp-swipe-action` / `vp-swipe-action-group` | 滑动单元格与互斥组：左右滑操作按钮与插槽、方向锁定防滚动冲突、轻扫吸附、异步 `beforeClose` 与手风琴互斥 |
| `vp-collapse` / `vp-collapse-item` | 折叠面板：多开与手风琴（`accordion`）、`default` / `inset` / `card` 外观、左右箭头、异步 `beforeToggle`、懒渲染、嵌套、独立使用与 `toggleAll` |
| `vp-image` | 图片：加载中 / 失败重试占位，预设圆角（含圆形），透传 `mode` |
| `vp-swiper` | 轮播图：数据驱动（`list`）与 `#item` 自定义滑块插槽、`pill`/`dot`/`line`/`number` 四形态指示器（含 `outside` 外部定位）、露边卡片缩放（`previousMargin`/`nextMargin`/`cardScale`）、纵向轮播、渐变标题栏、左右切换箭头与 `prev`/`next`/`goto` 方法 |
| `vp-image-preview` | 图片预览：声明式（`v-model`）与命令式宿主（`imagePreview.show()`）双模式，虚拟 3 槽窗口、双指/双击缩放、放大平移与边缘切图、90° 旋转、下拉关闭、下载保存及 `#header`/`#index`/`#toolbar`/`#footer`/`#cover` 插槽 |
| `vp-avatar` / `vp-avatar-group` | 头像与头像组：图片 / 文字缩写（`initials`）/ 图标自动降级、圆形/方形、4 档与自定义尺寸、语义实心/朴素与确定性随机色、`bordered` / `borderColor` / `preview`、`#badge` 插槽及支持 `maxCount` 截断 `+N`、`total` 与 `cascade` 的叠放头像组 |
| `vp-divider` | 分割线：水平与垂直方向，实/虚/点线，0.5px 细线，两端渐隐（`fade`），左/中/右文案与图标插槽 |
| `vp-form` / `vp-form-item` | 表单：字段收集、规则校验、错误提示、标签布局 |
| `vp-input` | 单行输入：标签、前后缀、密码、清除 |
| `vp-code-input` | 验证码输入：box / underline / filled 外观、连体支付密码掩码、字符过滤大写、闪烁光标、`customKeyboard` / `focused` 联动与 `finish` 事件 |
| `vp-code` | 验证码倒计时：待获取 / 发送中 / 倒计时 / 重新获取四态、`text`/`plain`/`soft`/`solid` 外观、同步/异步 `beforeSend` 拦截、`keepRunning` + `uniqueKey` 切页恢复、`showDivider` 嵌入 `vp-input`，ref 方法 `start`/`pause`/`resume`/`reset`/`getRemain`/`getCanGetCode`/`getStatus` |
| `vp-slide-verify` | 滑动验证：拼图滑块（`puzzle`）与解锁条（`bar`）双模式、内嵌与弹窗（`popup` + `v-model:show`）双形态、6 套内置 Canvas 2D 场景底图、业务图片与服务端双图接入、轨迹采集、`tolerance` 容差与异步 `verify` 校验，ref 方法 `reset`/`refresh`/`open`/`close`/`getVerified`/`getStatus` |
| `vp-captcha` | 图形验证码：Canvas 2D 本地生成字符与四则算术题、`charType`/`charset` 字符集、`easy`/`medium`/`hard` 干扰难度、服务端图片模式（`src`）与 `expireSeconds` 过期遮罩，ref 方法 `refresh`/`validate`/`getCode`/`getDisplayText`/`toDataURL` |
| `vp-number-keyboard` | 安全数字键盘：3 列经典与 4 列支付双主题、金额小数/身份证模式、随机防窥乱序、长按连续退格与 `vp-code-input` 联动 |
| `vp-plate-keyboard` | 车牌号键盘：31 省简称对称键位、普通 7 位与新能源 8 位切换（`v-model:newEnergy`）、内置实时槽位栏定点改字、按位防误触（屏蔽 `I`/`O`）、特种尾字、长按退格与 `requireValid` 国标校验 |
| `vp-number-box` | 数字输入：加减按钮、范围 / 步长 / 精度 / 宽度、无上限可选 |
| `vp-textarea` | 多行输入：字数统计、自动增高 |
| `vp-checkbox` / `vp-checkbox-group` | 多选：数组值、按模板顺序输出，支持右侧选框（`placement="right"`）、纯对勾形态（`type="check-only"`）与组级 `themeColor` |
| `vp-radio` / `vp-radio-group` | 单选：单值、圆环圆点 / 圆形对勾 / 纯对勾 / 连体按钮形态，支持右侧选框（`placement="right"`）与组级 `themeColor` |
| `vp-switch` | 开关：boolean、轨道文案（轨道宽度随文案自适应）、`beforeChange` 变化前钩子（可异步，返回 false 取消） |
| `vp-slider` | 滑块：单值 / 区间双滑块（`range`）、水平 / 垂直（`vertical`）、小数步长、间断点（`showStops`）、可点击刻度标注（`marks`）、气泡提示与表单校验联动 |
| `vp-rate` | 评分：整数与半星（`allowHalf`）、滑动连续评分、点击清零、自定义图标或字符、按分值变色与文案、只读小数及表单校验联动 |
| `vp-tree` | 树形：展开 / 单选 / 多选半选 / 搜索 / 虚拟列表 |
| `vp-toast` | 轻提示：配合 `toast.show()` 使用，类型图标 + 主题底色，支持位置 / 时长 / 自定义图标 |
| `vp-notify` | 消息通知：支持 `notify.primary/success/warning/danger/show/hide` 命令式与 `v-model` 声明式双模式、顶/底部滑入、浮卡与安全区避让 |
| `vp-modal` | 模态框：支持 `v-model` 声明式与 `modal.confirm()` / `modal.alert()` 命令式调用、确定按钮语义色、异步 `beforeClose` 关闭拦截与插槽 |
| `vp-overlay` | 遮罩层：`v-model` 控制显隐，支持透明度、自定义背景色、毛玻璃模糊（`blur`）、过渡时长、内容居中与背景滚动锁 |
| `vp-popup` | 弹出层：`v-model` 控制显隐，支持 `bottom` / `top` / `left` / `right` / `center` 五向弹层与抽屉、圆角、关闭按钮与安全区 |
| `vp-action-sheet` | 动作面板：底部操作菜单，支持标题/说明、语义色、图标、禁用与加载态及内容插槽 |
| `vp-loading` | 加载指示器：`circular` 圆环旋转与 `dots` 三点脉冲，支持水平/垂直排列与全屏遮罩 |
| `vp-notice-bar` | 通告栏：五档语义配色、横向自适应跑马灯、原地暂停恢复、多行折行、纵向多条无缝轮播与关闭/链接模式 |
| `vp-popover` | 气泡弹出框：12 方位自动翻转气泡，集操作菜单（`actions`）、文字提示 Tooltip（`content`）与 `#content` 插槽于一体，支持 `light` / `dark` 主题 |
| `vp-dropdown-menu` / `vp-dropdown-item` | 下拉筛选菜单：列表多维筛选条、单选选项列表、自定义筛选面板插槽、上下双方向展开、异步 `beforeToggle` 拦截与吸顶组合 |
| `vp-load-more` | 加载更多：独立列表底部四态状态条（`loadmore` / `loading` / `nomore` / `error`）、`circular`/`dots` 双加载指示器、装饰分割线、圆点收尾（`isDot`）、底部安全区与 `loadmore`/`retry` 事件 |
| `vp-alert` | 警告提示：页内静态五档语义提示框（`info`/`primary`/`success`/`warning`/`danger`）、`soft`/`solid`/`outline` 三变体、标题与多行描述、通栏 `banner`、操作按钮（`actionText`）与 `closable` |
| `vp-share-sheet` | 分享面板：底部多行横向滚动分享面板，内置微信/朋友圈/QQ/微博/链接/海报/二维码/下载/更多预设、自定义图片与渐变底块、角标、禁用项及微信小程序 `openType="share"` 透传 |
| `vp-empty` | 空状态：5 种场景预设（无数据 / 搜索无果 / 网络异常 / 加载失败 / 无权限），支持图片与快捷按钮 |
| `vp-skeleton` / `vp-skeleton-item` | 骨架屏：paragraph / list / card / avatar-text 预设、repeat 多组重复、pulse 脉冲与 shimmer 扫光动画、loading 切真实内容与 `#template` 自由拼装 |
| `vp-descriptions` / `vp-descriptions-item` | 描述列表：键值对结构化详情展示，支持组合式与 `items` 双模式、`1~4` 列网格、`span` 跨列合并、水平/垂直方向、表格式 `border`、`size` 三档密度与严格空值留空 |
| `vp-search` | 搜索框：胶囊 / 方形搜索栏、清除按钮、只读跳转（`click-input`）、右侧操作按钮与前后插槽 |
| `vp-select` | 下拉选择：跟随表单控件展开的浮层选择器，支持单选 / 多选折叠、本地与远程搜索分页重试、自动翻转并联动表单校验 |
| `vp-tree-select` | 树形选择器：由 `vp-tree` + `vp-popup` 组合，支持内置表单触发框与受控弹窗（`showTrigger="false"`）、单选与多选半选、父子不联动、仅选叶子、标签联动移除、路径展示、关键字搜索与侧边抽屉 |
| `vp-cascader` | 级联选择器：多级步进树形选择、弹窗与内嵌双形态、末级值或完整路径数组（`emitPath`）、任意级确认（`checkStrictly`）与异步懒加载（`lazy` + `load`） |
| `vp-picker` | 滚轮选择器：`v-model` 绑定值、`v-model:show` 控显隐，自动识别单列/多列/级联，支持 `inline` 内嵌 |
| `vp-datetime-picker` | 日期时间选择器：`date` / `datetime` / `time` / `year-month` / `year` 五种模式、范围限制与 `minuteStep` 步长 |
| `vp-calendar` | 日历选择器：单选 / 区间（`range`）/ 多选（`multiple`）月历、内置/自定义快捷选择、左右滑切月、年月速选、浅色月份水印、农历与节气节日、范围禁用与日期标注，支持弹窗与 `inline` 内嵌 |
| `vp-calendar-datetime` | 日历日期时间选择器：组合单选日历面板与紧凑时/分/秒滚轮，支持 `showTime` / `showHour` / `showMinute` / `showSecond` 按列控制显隐、精确范围、分/秒步长、农历与弹窗/`inline` 双形态 |
| `vp-tabs` | 标签栏：等宽标签 + 下划线指示器，`items` 传数组，`v-model` 绑定选中标签的 `value`（未传则索引） |
| `vp-upload` | 上传：图片 / 视频 / 任意文件选择（`file-type` 决定系统面板），宫格 / 列表，进度、中断、失败重试 |
| `vp-signature` | 手写签名：零依赖 Canvas 2D 二次贝塞尔平滑与速度笔锋、撤销重做、笔色粗细（`showPenPicker`）、参考线（`guideLine`）、防伪水印（`watermark`）、透明去白边裁剪（`exportTrim`）、横签自动旋正（`landscape`）及 `getStrokes`/`setStrokes`/`toDataURL`/`save`/`confirm` 方法 |
| `vp-image-cropper` | 图片裁剪：零依赖全屏暗房弹窗（`popup` + `v-model`）与内嵌双形态、矩形/透明正圆裁切（`shape="circle"` / `roundOutput`）、多比例预设（`aspectRatios`）、8 向拖拽缩放与自动回中（`resizable`/`autoCenter`）、90° 旋转、`-45°~+45°` 刻尺（`showAngleSlider`）、镜像翻转及 `crop`/`rotateLeft`/`rotateRight`/`setFineRotate`/`flipX`/`flipY`/`setAspectRatio`/`reset`/`chooseImage` 方法 |
| `vp-page-list` | 分页列表：下拉刷新、上滑加载、失败重试、空态与回到顶部，`request` 拉数、默认插槽 `{ item, index }` 直接写行内容（组件内置 `list-item`，勿手写 `list-item`） |
| `vp-table` | 数据表格：扁平 `columns`/`data` 拍平用法与内置 `flatten` 渲染优化，支持左列冻结、表头吸顶、表头 `colSpan` 横向合并、表体 `spanMethod` 跨行跨列合并、排序、汇总行与按列 `customCell: true` 隔离 `#cell` 插槽 |
| `vp-waterfall` | 瀑布流：1–6 列与 `minColumnWidth` 响应式自适应列数、`auto`（基于宽高/宽高比/自定义估值同步最短列，缺省回退实测）/ `measure`（实测列高）/ `order`（顺序轮询）三种排布模式、分页追加不跳列、原位更新与删除、内置默认卡片、多列骨架占位与 `loadStatus` 底部加载条集成 |
| `vp-watermark` | 水印：全屏（`fullPage`）与局部包裹防泄密水印，支持多行文字、图片与图文混排、砖墙交错（`stagger`）、图片灰度（`grayscale`）、深浅色自适应、Web 端防篡改守护（`monitor` / `@tamper`）及 `refresh` / `getDataURL` 方法 |

完整属性见 `references/components.md`。

## 典型写法

```html
<template>
	<view class="page">
		<vp-card title="账号设置" shadow>
			<vp-cell title="昵称" :value="nickname" is-link hover @click="editNickname" />
			<vp-input v-model="nickname" label="昵称" :maxlength="20" clearable />
			<vp-switch v-model="notify" on-text="开" off-text="关" />
		</vp-card>
		<vp-button block @click="save">保存</vp-button>
	</view>
</template>
```

```ts
import { ref } from 'vue'

const nickname = ref('')
const notify = ref(true)

function editNickname() : void {}
function save() : void {}
```

## 常见错误

| 错误 | 正确做法 |
| --- | --- |
| `maxlength="20"` | `:maxlength="20"` |
| `clearable="true"` / `:clearable="true"` | `clearable` |
| 显式传默认值（如 `type="primary"`、`size="medium"`） | 省略不写 |
| `.parent .child {}` | 用独立 class 或 `custom-class` |
| 在低版本容器上写 `gap: 12px`（< 5.33） | 升级到蒸汽模式 5.33+ 用 `gap`，或给子项写 `margin` |
| 给 `view` 写文字颜色，期望子 `text` 继承 | 把样式写到 `text` 自身 |
| 用 `:active` 做点击态 | 用 `hover-class` |
| 手写 `import VpButton from ...` | 直接用 `<vp-button>` |
| 自造 `vp-list` 等不存在的组件 | 先查上面的组件清单 |

## 参考文件

- `references/components.md`：组件 API 速查
- `references/constraints.md`：蒸汽模式约束
- `references/theming.md`：主题变量
- `references/utils.md`：工具方法与 Pinia 持久化
- `references/request.md`：网络请求 request（拦截器、中断、上传下载、业务封装）
