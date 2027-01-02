# vapor-ui

面向 uni-app x **蒸汽（Vapor）模式**的组件库。仓库包含两部分：

- **宿主工程**（根目录）：可直接用 HBuilderX 打开运行，演示各组件的全部用法。
- **插件包**（`uni_modules/vapor-ui/`）：可独立发布的 uni_modules 组件库。

📖 **在线文档**：<https://githublmy.github.io/vapor-ui/>

共 101 个组件（含 `vp-form-item`、`vp-cell-group`、`vp-collapse-item`、`vp-step`、`vp-avatar-group`、`vp-skeleton-item`、`vp-swipe-action-group`、`vp-dropdown-item`、`vp-grid-item`、`vp-index-anchor`、`vp-space-item`、`vp-sidebar-item`、`vp-descriptions-item`、`vp-checkbox-group`、`vp-radio-group`、`vp-col` 等配套子组件）：

| 组件 | 说明 |
| --- | --- |
| `vp-button` | 按钮：`type` / `variant` / `size` / `round` / `block` / `disabled` / `loading` |
| `vp-fab` | 悬浮按钮：四角悬浮与内联双形态、语义配色与变体、扩展胶囊文案、角标红点、自由拖拽磁吸贴边与象限感知 Speed Dial 操作菜单 |
| `vp-icon` | 图标：内置 iconfont 字形库，`name` / `size` / `type` / `color` / `on-bg` |
| `vp-text` | 文本：`type` / `size` / `bold` / `decoration` / `color` / `lines` / `userSelect` |
| `vp-read-more` | 展开更多：`text` / `lines` / `expanded` / `expandText` / `collapseText`，超出指定行数自动折叠，展开后可收起 |
| `vp-tag` | 标签：`type` / `plain` / `round` / `size` / `icon` / `closable` 可关闭与 `checkable` 可选中形态 |
| `vp-badge` | 徽标：`text` / `dot` / `max` / `show` / `type`，可包裹内容定位到右上角 |
| `vp-count-down` | 倒计时：`time` / `endTime` / `format` / `autoStart` / `millisecond` / `variant` / `type` / `size`，支持 `start` / `pause` / `reset` 实例方法 |
| `vp-count-to` | 数字滚动：`startVal` / `endVal` / `duration` / `decimals` / `separator` / `prefix` / `suffix` / `mode`（count / roll）/ `variant`（text / block）/ `easing` / `formatter`，支持动态衔接与 `start` / `pause` / `resume` / `reset` / `restart` 实例方法 |
| `vp-qrcode` | 二维码：零依赖 ISO/IEC 18004 编码，支持 `errorLevel` / `dotStyle` / `eyeStyle` / `color`（单色与渐变）/ `icon` 中心 Logo / `status` 状态遮罩及 `toDataURL` / `toTempFilePath` / `save` 实例方法 |
| `vp-barcode` | 条形码：零依赖 11 种码制（`CODE128` / `EAN13` / `EAN8` / `UPCA` / `CODE39` / `ITF14` / `ITF` / `CODABAR`），自动校验码、保护条分组排版、自定义明文与 `toDataURL` / `toTempFilePath` / `save` 实例方法 |
| `vp-circle-progress` | 环形进度：Canvas 2D 矢量圆环，`percentage` / `size` / `strokeWidth` / `lineCap` / `duration` / `color` / `trackColor` / `showText`，支持逐帧平滑动画与自定义中心内容 |
| `vp-line-progress` | 线性进度：`percentage` / `height` / `color` / `trackColor` / `showText` |
| `vp-steps` + `vp-step` | 步骤条：横向向导、纵向快递轨迹与审批进程、圆点模式、`reverse` 倒序、三位置时间戳、`items` 数据驱动与多状态覆盖 |
| `vp-card` | 卡片：`title` / `subtitle` / `border` / `shadow` / `hover` |
| `vp-cell` | 单元格：`title` / `value` / `label` / `isLink` / `hover` |
| `vp-cell-group` | 单元格组：为多个单元格提供分组标题与边框 |
| `vp-drag-cell` | 拖拽单元格：流式标签、单列列表与多列宫格拖拽排序，支持长按/手柄双模式、尾部固定追加插槽与屏幕底部删除栏 |
| `vp-swipe-action` + `vp-swipe-action-group` | 滑动单元格与互斥组：左右滑操作按钮与插槽、方向锁定防滚动冲突、轻扫吸附、异步 `beforeClose` 与手风琴互斥 |
| `vp-collapse` + `vp-collapse-item` | 折叠面板：多开与手风琴（`accordion`）、`default` / `inset` / `card` 外观、左右箭头、异步 `beforeToggle`、懒渲染、嵌套与独立使用 |
| `vp-image` | 图片：`src` / `mode` / `radius` / `lazyLoad` / `fadeShow`，内置加载中 / 失败重试占位与 `loading` / `error` 插槽 |
| `vp-swiper` | 轮播图：数据驱动与 `#item` 自定义滑块、四形态跨端指示器（含 `outside` 外部定位）、露边卡片缩放、纵向轮播、渐变标题栏与左右切换箭头 |
| `vp-image-preview` | 图片预览：声明式与 `imagePreview` 命令式全屏查看器，支持双指/双击缩放、放大平移边缘切图、90° 旋转、下拉关闭、保存下载与五处插槽 |
| `vp-avatar` + `vp-avatar-group` | 头像与头像组：图片 / 文字缩写 / 图标自动降级、`size` / `shape` / `type` / `plain` / `randomBgColor` / `bordered` / `preview`、`#badge` 角标插槽及负间距叠放截断 `+N` 头像组 |
| `vp-divider` | 分割线：水平与垂直方向、实/虚/点线、`hairline` 0.5px 细线、`fade` 两端渐隐、`contentPosition` 左中右文字与图标插槽 |
| `vp-tree` | 树形视图：展开收起 / 单选 / 复选多选与半选 / 搜索 / 禁用 / 加载态 |
| `vp-form` + `vp-form-item` | 表单：`v-model` 绑定整份表单数据，表单项 `prop` 对应字段路径（支持嵌套对象与数组下标）；规则校验、标签布局、错误提示与 `validate` / `resetFields` 等方法 |
| `vp-input` | 输入框：`v-model` / `label` / `prefix` / `suffix` / `clearable` / `disabled` / `readonly` / `variant` / `size` |
| `vp-code-input` | 验证码输入：`v-model` / `length` / `mode`（box / underline / filled）/ `gap="0"` 连体 / `mask` 密码掩码 / 字符过滤与自动大写 / `customKeyboard` 联动 / `finish` 事件 |
| `vp-code` | 验证码倒计时：`seconds` / `variant` / `type` / `size` / `beforeSend` 异步前置拦截 / `keepRunning` + `uniqueKey` 切页持久化 / 默认插槽自定义，支持 `start` / `pause` / `resume` / `reset` 实例方法
| `vp-slide-verify` | 滑动验证：拼图滑块（`puzzle`）与滑动解锁条（`bar`）双模式、内嵌与弹窗双形态、6 套零依赖内置场景底图、服务端双图接入、轨迹采集与异步 `verify` 校验
| `vp-captcha` | 图形验证码：本地字符与算术题 Canvas 绘制、干扰难度档位、服务端图片模式、自动过期与 `validate()` 校验
| `vp-number-keyboard` | 安全数字键盘：经典 3 列与支付 4 列双主题、金额小数/身份证模式、随机防窥乱序、长按连续退格与 `vp-code-input` 无缝联动 |
| `vp-plate-keyboard` | 车牌号键盘：31 省简称对称键位、普通 7 位与新能源 8 位切换、内置可点选改字实时槽位栏、国标按位防误触禁用（屏蔽 `I`/`O`）、特种尾字与合规校验 |
| `vp-number-box` | 数字输入框：`v-model` / `min` / `max` / `step` / `precision` / `size`，带加减按钮 |
| `vp-textarea` | 文本域：`v-model` / `maxlength` / `showCount` / `autoHeight` / `disabled` / `readonly` / `variant` / `size` |
| `vp-checkbox` + `vp-checkbox-group` | 多选框：单项以 `value` 标识，组 `v-model` 绑定已选项的值数组；方形 / 圆形、`direction` / `wrap` 排列、组级禁用 |
| `vp-radio` + `vp-radio-group` | 单选框：组 `v-model` 绑定被选项的单值；支持 `type="button"` 连体按钮形态与组级禁用 |
| `vp-switch` | 开关：`v-model` 绑定 boolean；轨道内文案、4 档尺寸与轨道 / 滑块配色定制 |
| `vp-slider` | 滑块：单值 / 区间双滑块（`range`）、水平 / 垂直（`vertical`）、小数步长、间断点（`showStops`）、可点击刻度标注（`marks`）与气泡提示 |
| `vp-rate` | 评分：整数与半星（`allowHalf`）、触摸/鼠标滑动连续评分、再次点击清零、自定义图标/字符、分级配色文案与只读小数 |
| `vp-upload` | 上传：`v-model` / `action` / `fileType` / `limit` / `mode` / `autoUpload`，图片 / 视频 / 文件选择、进度、中断与失败重试 |
| `vp-signature` | 手写签名：零依赖 Canvas 2D 二次贝塞尔速度笔锋、撤销重做、笔色粗细切换、参考基线/方格、防伪水印、透明底与去白边裁剪、横签自动旋正及 `getStrokes` / `setStrokes` / `toDataURL` / `save` 实例方法 |
| `vp-image-cropper` | 图片裁剪：零依赖跨端全屏暗房弹窗与内嵌面板双形态、矩形/正圆透明裁切、多档比例预设、8 向可拖拽缩放框与松手自动回中、双指缩放、90° 旋转、-45°~+45° 自由微调刻尺与水平/垂直镜像翻转导出 |
| `vp-toast` | 轻提示：配合 `utils/toast.ts` 使用，`type` 决定图标与主题底色，支持 `position` / `duration` / `icon` / `iconSize` |
| `vp-notify` | 消息通知：顶/底部滑入语义横幅与浮卡，支持 `notify` 命令式调用、状态栏避让、常驻可关闭与自定义插槽 |
| `vp-modal` | 模态框：`v-model` 控制显隐，标题 / 内容 / 确定取消按钮，支持页头、内容、页脚插槽 |
| `vp-overlay` | 遮罩层：`v-model` 控制显隐，支持透明度、自定义背景色、毛玻璃模糊、过渡时长与嵌入居中/自由排布内容 |
| `vp-popup` | 弹出层：`bottom` / `top` / `left` / `right` / `center` 五向弹层与抽屉，圆角、遮罩、关闭按钮与安全区适配 |
| `vp-action-sheet` | 动作面板：底部操作菜单，支持语义色、图标、二级说明、禁用与加载态 |
| `vp-loading` | 加载指示器：`circular` 圆环旋转与 `dots` 三点脉冲，支持垂直布局与全屏遮罩 |
| `vp-notice-bar` | 通告栏：五档语义配色、横向自适应跑马灯、原地暂停恢复、多行折行、纵向多条无缝轮播与关闭/链接模式 |
| `vp-popover` | 气泡弹出框：12 方位自动翻转气泡，集操作菜单、文字提示 Tooltip 与自定义内容插槽于一体 |
| `vp-dropdown-menu` + `vp-dropdown-item` | 下拉筛选菜单：列表多维筛选条、单选选项列表、自定义筛选面板、上下双方向展开与吸顶组合 |
| `vp-empty` | 空状态：5 种场景预设（无数据 / 搜索无果 / 网络异常 / 加载失败 / 无权限），支持图片与快捷按钮 |
| `vp-skeleton` + `vp-skeleton-item` | 骨架屏：段落 / 列表 / 卡片 / 头像预设、多组重复、呼吸脉冲与扫光动画及 `#template` 原子块自由拼装 |
| `vp-search` | 搜索框：胶囊 / 方形样式、清除按钮、只读跳转、操作按钮与前后插槽 |
| `vp-select` | 下拉选择：跟随表单浮层展开、自动翻转、单选/多选折叠、本地与远程搜索分页并联动表单校验 |
| `vp-tree-select` | 树形选择器：由 `vp-tree` + `vp-popup` 组合，支持内置表单触发框与受控弹窗、单/多选半选、标签联动移除、路径展示、关键字搜索与侧边抽屉 |
| `vp-cascader` | 级联选择器：多级步进树形选择、弹窗与内嵌双形态、末级值或路径数组、任意级确认与异步懒加载 |
| `vp-picker` | 滚轮选择器：自动识别单列 / 多列 / 级联，支持底部弹窗与 `inline` 内嵌并联动表单校验 |
| `vp-datetime-picker` | 日期时间选择器：`date` / `datetime` / `time` / `year-month` / `year` 五种模式、范围限制与分钟步长 |
| `vp-calendar` | 日历选择器：单选 / 区间（`range`）/ 多选（`multiple`）月历、内置/自定义快捷选择、年月速选、1900–2100 农历与节气节日、范围禁用与日期标注，支持弹窗与 `inline` 内嵌 |
| `vp-calendar-datetime` | 日历日期时间选择器：组合单选日历面板与紧凑时/分/秒滚轮，支持 `showTime` / `showHour` / `showMinute` / `showSecond` 按列控制时分秒显隐、精确范围、分/秒步长、农历与弹窗/`inline` 双形态 |
| `vp-tabs` | 标签栏：等宽标签 + 下划线指示器；标签较多时可用 `scrollable` 横向滚动，`v-model` 绑定选中标签的 `value`（未传则索引） |
| `vp-segmented` | 分段控制器：平滑滑动指示块、通栏等宽与紧凑自适应双形态、三档尺寸、胶囊圆角、图标徽标与异步切换拦截 |
| `vp-pagination` | 分页器：多页码自动两端省略号（可见按钮数恒定）与简洁双形态、`total` / `pageSize` 或 `pageCount` 推导总页数、三档尺寸、圆形页码、箭头图标、单页隐藏与自定义插槽 |
| `vp-grid` + `vp-grid-item` | 宫格：1–8 列均分网格、无重叠边线与间距卡片双形态、正方形格子、金刚区图标底块、角标提醒与路由跳转 |
| `vp-row` + `vp-col` | 布局：12 分栏，`span` / `offset` / `gutter` / `justify` / `align` |
| `vp-safe-area` | 安全区域：全面屏 / 刘海屏 / 手势条四边占位与内容包裹，`position` / `edges` / `statusBar` / `minSize` / `extra` / `fixed` / `placeholder` / `surface` |
| `vp-navbar` | 导航栏：自定义顶部导航栏、状态栏占位、微信小程序胶囊避让、返回 + 首页双键胶囊、毛玻璃、沉浸式滚动渐显与扩展插槽 |
| `vp-tabbar` | 底部标签栏：通栏与悬浮胶囊岛、底部安全区占位、双态图标与图片、角标红点、中间凸起大按钮、毛玻璃与异步切换拦截 |
| `vp-sticky` | 粘性吸顶：跨端吸顶/吸底、自定义偏移量、指定容器边缘平滑推出与固定态回调 |
| `vp-back-top` | 回到顶部：滚动超阈淡入显现、点击平滑回顶、三风格双形态、短文案、底部安全区避让与局部滚动联动 |
| `vp-index-bar` + `vp-index-anchor` | 索引栏与锚点：通讯录与城市字母检索、内置定高与整页双滚动模式、吸顶分组平滑顶推、右侧连续滑动定位、居中/侧边跟随气泡与轻震动反馈 |
| `vp-space` + `vp-space-item` | 间距布局：跨端水平/垂直/自动换行等距容器、行列双间距、等分铺满、单项弹性与行内分隔符 |
| `vp-sidebar` + `vp-sidebar-item` | 侧边导航：竖向分类导航栏、左侧指示条、无伪元素相邻反弧圆角、定高自动居中、徽标提醒与异步切换拦截 |
| `vp-transition` | 过渡动画：12 种内置进出场预设与数组组合、入/退场差异化时长与错峰延迟、缓动曲线与变换原点、自定义过渡类名、懒渲染与关闭销毁 |
| `vp-load-more` | 加载更多：独立列表底部四态状态条（加载更多/加载中/没有更多/失败重试）、双加载指示器、装饰分割线、圆点收尾与安全区适配 |
| `vp-alert` | 警告提示：页内静态五档语义提示框、柔和/实心/描边三变体、标题多行描述、顶部通栏横幅、操作按钮与可关闭 |
| `vp-share-sheet` | 分享面板：底部多行横向分享面板、微信/朋友圈/QQ/微博/链接/海报/二维码等内置图标预设、自定义渐变底块、角标与微信小程序原生转发 |
| `vp-descriptions` + `vp-descriptions-item` | 描述列表：键值对结构化详情展示、1–4 列网格、跨列合并、水平/垂直排布、带边框表格式、三档密度与 `items` 数据驱动 |
| `vp-watermark` | 水印：整页与局部容器防泄密水印、多行文字、图片与图文混排、砖墙交错、图片灰度去色、深浅色自适应与 Web 端防篡改自动重建 |
| `vp-page-list` | 分页列表：`request` 拉数、下拉刷新、上滑加载、失败重试、空态与回到顶部 |
| `vp-table` | 数据表格：扁平列配置与 `flatten` 拍平渲染、表头吸顶、左列冻结、排序与汇总行，支持表头 `colSpan` 合并与表体 `spanMethod` 跨行跨列合并 |
| `vp-waterfall` | 瀑布流：1–6 列与 `minColumnWidth` 响应式列数、智能最短列与实测列高双策略、增量追加不跳列、内置默认卡片与多列骨架占位 |

完整 API、主题变量与样式约定见在线文档 [`docs/`](docs/guide/getting-started.md) 及插件说明 [`uni_modules/vapor-ui/readme.md`](uni_modules/vapor-ui/readme.md)。

## 工具方法

```ts
import { createDate, solarToLunar, debounce, throttle, createId, createPersistedState, toast } from '@/uni_modules/vapor-ui/utils'
```

| 方法 | 说明 |
| --- | --- |
| `createDate()` | 链式日期：格式化、时间边界、日期加减 |
| `solarToLunar()` | 中国农历与二十四节气（1900–2100，遵循 GB/T 33661-2017，零第三方依赖） |
| `debounce()` / `throttle()` | 防抖 / 节流，支持 `leading` / `trailing` 与 `cancel()` / `flush()` / `pending()` |
| `createId()` | 随机 ID：支持前缀、长度与大小写 |
| `createPersistedState()` | Pinia 状态持久化插件：`pinia.use(createPersistedState())` 注册，store 中通过 `persist` 选项声明 |
| `request` / `createRequest()` / `download()` / `upload()` | axios 风格网络请求与文件传输：多实例、请求/响应拦截器、`baseURL` / `params` / `transform`、进度回调与 `abort()` 中断 |
| `toast` | 全局轻提示：`toast.show('已保存')` 或 `toast.show({ message, type, position, duration, icon, iconSize })`，需在页面放置 `<vp-toast />` |
| `notify` | 全局消息通知：`notify.primary/success/warning/danger/show/hide`，需在页面放置 `<vp-notify />` |
| `imagePreview` | 全局图片预览：`imagePreview.show(urlsOrOptions)` / `showImagePreview()` / `closeImagePreview()`，需在页面放置 `<vp-image-preview />`（无宿主自动降级 `uni.previewImage`） |
| `locale` | 内置轻量国际化：`setLocale` / `addLocale` / `followSystemLocale` / `useLocale`，默认内置简中、英文按需导入并支持自定义语种扩展 |
| `utils/upload.ts` | 供 `vp-upload` 与业务层复用的文件项构造、回显归一化、扩展名解析与响应 URL 提取 |

## 环境要求

- HBuilderX 5.38+
- uni-app x 蒸汽模式（`manifest.json` 中 `uni-app-x.vapor = true`）

## 目录结构

```
.
├── App.uvue                 # 应用入口
├── main.ts
├── manifest.json            # 蒸汽模式 / 样式隔离 2.0 配置
├── pages.json               # 页面路由
├── store/                   # Pinia 示例 store（持久化演示）
├── pages/                   # 演示页（index + 每组件一页）
├── docs/                    # VitePress 文档站（public/demo 为构建产物）
├── tools/
│   ├── build-demo.mjs       # H5 demo 发行 + 覆盖构建
│   ├── build-icons.js       # 图标映射表与 @font-face 自动生成
│   ├── demo-integrity.mjs   # demo 产物完整性检查
│   ├── pack-skill.mjs       # 打包 AI Skill 速查包
│   ├── contrast-check.js    # WCAG 对比度回归检查
│   ├── verify-request.mjs   # 请求与上传下载模块回归测试
│   ├── verify-form-group.mjs # 表单选择组通信回归测试
│   ├── verify-picker.mjs    # 选择器与日期时间选择器纯逻辑回归测试
│   ├── verify-calendar.mjs  # 日历选择器纯逻辑回归测试
│   ├── verify-select.mjs    # 下拉选择器纯逻辑回归测试
│   ├── verify-overlay.mjs   # 遮罩层纯逻辑回归测试
│   ├── verify-slider.mjs    # 滑块组件纯逻辑回归测试
│   ├── verify-collapse.mjs  # 折叠面板纯逻辑回归测试
│   ├── verify-safe-area.mjs # 安全区域纯逻辑回归测试
│   ├── verify-navbar.mjs    # 导航栏纯逻辑回归测试
│   ├── verify-tabbar.mjs    # 底部标签栏纯逻辑回归测试
│   ├── verify-locale.mjs    # 国际化与系统语言跟随回归测试
│   └── verify-utils.mjs     # 通用工具函数回归测试
└── uni_modules/vapor-ui/  # 组件库本体
    ├── components/          # 101 个组件
    ├── locale/              # 内置轻量国际化（core / system / zh-Hans / en）
    ├── utils/               # 日期 / 防抖 / 节流 / 随机 ID / Pinia 持久化 / 网络请求 / 轻提示 / 上传辅助
    ├── theme.scss           # 唯一色源与尺寸 token
    ├── readme.md            # 插件市场与基础用法说明
    └── changelog.md         # 版本更新日志
```

## 运行

1. 用 HBuilderX 打开本目录。
2. 「运行 → 运行到浏览器」可在 Web 端快速预览；「运行到手机或模拟器」可验证 App 端（蒸汽模式下需 5.38+）。
3. 首页可进入各组件的演示页。
4. `vp-tree` 的搜索示例用到内置 `input`（App 端属 `uni-form` 模块）。App 端若报「uni-form 模块不存在，请重新打自定义基座」，需重新制作包含该模块的自定义调试基座；基座不含 `uni-form` 时可临时关闭演示页该示例的 `searchable`，树形视图其余功能不受影响。
5. **在 PC 的 Android 模拟器上调试**：`manifest.json` 的 `abiFilters` 必须包含 `x86_64`。uni-app x 标准基座只含 `arm64-v8a`，x86_64 模拟器只能靠 native bridge 转译 arm64 原生库，基座会在启动阶段因 `libcronet` 崩溃并被系统反复拉起（HBuilderX 报「手机无响应」）。改完需重新云端打包自定义基座，并在设备选择窗口选「自定义基座-本地基座」运行；标准基座在 x86_64 模拟器上跑不了 uni-app x。arm64 真机不受此限制。

## 作为插件使用

将 `uni_modules/vapor-ui` 目录复制到项目的 `uni_modules/` 下即可，组件按 easycom 规则自动引入，无需 import 与注册：

```html
<vp-button>按钮</vp-button>
<vp-tag type="success">已完成</vp-tag>
<vp-card title="标题">内容</vp-card>
```

## 深色模式

组件已内置 `@media (prefers-color-scheme: dark)` 样式。

**本仓库作为宿主工程已完整接入跨端深色模式**：

- `manifest.json` 已开启 `app.defaultAppTheme: "auto"`、`web.darkmode: true` 及小程序 `darkmode: true` + `themeLocation: "theme.json"`；
- 根目录新增 `theme.json`，并在 `pages.json` 中通过 `@navBgColor` / `@tabBgColor` 等变量适配导航栏、页面底色与 TabBar；
- 首页内置全局「自动 / 浅色 / 深色」外观切换（App 端调用 `uni.setAppTheme`，Web 端动态切换样式表 `prefers-color-scheme` 媒体条件并同步导航栏/TabBar，小程序端自动跟随微信外观）。

在自己的工程中接入组件库时，`theme.json`、`defaultAppTheme` 与 `darkmode` 属于**宿主工程**的职责，完整配置步骤见在线文档 [`docs/guide/theming.md`](docs/guide/theming.md)。

## H5 演示构建

文档站里的手机预览来自 `docs/public/demo`，由 HBuilderX「发行 Web」生成。构建脚本会先删除 `unpackage/dist/build/web`，把新产物复制到临时目录并通过完整性校验后，再整体替换 `docs/public/demo`，因此不会累积不同 hash 的旧文件；校验或构建失败时旧产物保持不变。

```bash
# 本地构建（需已安装并启动 HBuilderX）
node tools/build-demo.mjs

# 只检查现有产物是否干净
node tools/demo-integrity.mjs
```

脚本会自动查找 HBuilderX CLI；找不到时可用 `HBUILDERX_HOME`（安装目录）或 `HBUILDERX_CLI`（cli 完整路径）指定。CI 在部署前用官方 Linux CLI（固定版本 + xvfb 虚拟显示）重新构建并覆盖 `docs/public/demo`，随后直接用于文档站构建与部署；若 CI 构建失败则回退到仓库中已提交的产物，不阻断文档发布。若 `publish` 要求登录，在仓库 Secrets 中配置 `HBUILDERX_USERNAME` / `HBUILDERX_PASSWORD`。

## 对比度回归检查

主题色板改动后，运行下列命令自动校验所有文字与功能性图形的对比度是否仍满足 WCAG AA：

```bash
node tools/contrast-check.js
```

脚本会编译各组件 `index.scss`，解析产物 CSS，按「同一组件 + 同一组修饰类」自动配对前景色与背景色，并按 WCAG 2.x 相对亮度公式计算：

- **文字**（`color`）：阈值 4.5:1，不达标则退出码为 1（可用于 CI 阻断）
- **品牌填充上的白字与反色文字**（实心按钮 / 实心标签 / 徽标）：阈值 4.5:1（WCAG AA），不达标则退出码为 1
- **功能性图形**（`loading` 组件描边）：阈值 3:1，不达标则退出码为 1
- **失效控件文字**（`--disabled` / `--placeholder` / `--muted`）、**品牌填充与页面底色**、**装饰性描边**：仅作提示，不阻断（WCAG 1.4.3 规定失效组件的文字没有对比度要求）

色板所有品牌填充上的文字均达到 4.5:1（WCAG AA），`tools/contrast-check.js` 中无例外登记；任何填充色不达标会直接阻断。

依赖 `sass`（通过 `npx` 自动获取，无需本地 `node_modules`），因此需要 Node.js 环境。

## 许可

[MIT](LICENSE)
