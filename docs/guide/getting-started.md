# 快速开始

面向 uni-app x **蒸汽（Vapor）模式**的组件库。仓库包含两部分：

- **宿主工程**（仓库根目录）：可直接用 HBuilderX 打开运行，演示全部组件用法。
- **插件包**（`uni_modules/vapor-ui/`）：可独立发布的 uni_modules 组件库。

## 环境要求

- HBuilderX 5.38+
- uni-app x 蒸汽模式（`manifest.json` 中 `uni-app-x.vapor = true`）

## 安装

支持以下两种方式安装：

1. **通过 HBuilderX / DCloud 插件市场导入（推荐）**：前往插件市场 [vapor-ui（DCloud 插件市场）](https://ext.dcloud.net.cn/plugin?id=31241)（`https://ext.dcloud.net.cn/plugin?id=31241`），点击「使用 HBuilderX 导入插件」即可自动导入到项目的 `uni_modules/` 目录。
2. **手动复制**：将仓库中的 `uni_modules/vapor-ui` 目录复制到项目的 `uni_modules/` 下。

安装后即可通过 easycom 直接使用，无需 import 与注册：

```html
<template>
	<vp-button>按钮</vp-button>
	<vp-text type="success">文本</vp-text>
	<vp-tag type="success">已完成</vp-tag>
	<vp-card title="标题">
		自定义内容
	</vp-card>
	<vp-cell title="单元格" value="内容值" is-link></vp-cell>
	<vp-input v-model="value" placeholder="请输入内容" clearable></vp-input>
</template>
```

## 组件清单（共 101 个）

| 组件 | 说明 |
| --- | --- |
| [vp-button](/components/button) | 按钮，5 档语义色 × 5 种变体 × 4 档尺寸，支持图标、加载与禁用 |
| [vp-fab](/components/fab) | 悬浮按钮，四角悬浮与内联双形态、扩展胶囊文案、自由拖拽磁吸贴边与智能象限展开操作菜单 |
| [vp-icon](/components/icon) | 图标，内置 599 个 iconfont 字形（含标准别名共 601 个名称），6 档语义色 |
| [vp-text](/components/text) | 文本，7 档语义色 × 5 档字号，支持装饰线 / 超行省略 / 前后缀 |
| [vp-read-more](/components/read-more) | 展开更多，超行折叠省略与展开/收起切换 |
| [vp-tag](/components/tag) | 标签，朴素与实心两种风格，支持胶囊圆角、前置图标、可关闭（`closable`）与可选中（`checkable`） |
| [vp-badge](/components/badge) | 徽标，数字 / 文字 / 圆点角标，支持最大值截断与包裹内容 |
| [vp-count-down](/components/count-down) | 倒计时，格式模板 / 毫秒级渲染 / 截止时间戳 / 数字色块，支持开始、暂停与重置 |
| [vp-count-to](/components/count-to) | 数字滚动，数值插值计数与逐位纵向滚轮、数字色块、千分位小数、前后缀、多种缓动与启停控制 |
| [vp-qrcode](/components/qrcode) | 二维码，零依赖标准 ISO/IEC 18004 编码、方块/圆角/圆点码点与定位码眼、渐变配色、中心 Logo、状态遮罩刷新及导出保存 |
| [vp-barcode](/components/barcode) | 条形码，零依赖支持 CODE128 / EAN13 / EAN8 / UPCA / CODE39 / ITF14 / ITF / CODABAR 共 11 种码制、自动校验码、保护条分组排版与导出保存 |
| [vp-circle-progress](/components/circle-progress) | 环形进度，Canvas 2D 矢量圆环、端点样式、逐帧平滑动画与中心自定义插槽 |
| [vp-line-progress](/components/line-progress) | 线性进度，条形填充与右侧百分比展示 |
| [vp-steps / vp-step](/components/steps) | 步骤条，横向向导、纵向快递物流时间轴、审批多状态流转、`reverse` 倒序与 `items` 数据驱动 |
| [vp-card](/components/card) | 卡片，标题 / 副标题 / 边框 / 阴影 / 点击态，三个插槽 |
| [vp-row / vp-col](/components/layout) | 布局，12 分栏 / 间隔 / 偏移 / 水平与垂直对齐 |
| [vp-grid / vp-grid-item](/components/grid) | 宫格，1–8 列均分网格、金刚区图标底块、间距卡片、正方形格子、角标与路由跳转 |
| [vp-segmented](/components/segmented) | 分段控制器，平滑滑动指示块、等宽与紧凑双形态、图标徽标、单项禁用与异步切换拦截 |
| [vp-pagination](/components/pagination) | 分页器，多页码自动省略号与简洁双形态、三档尺寸、圆形页码、箭头图标、单页隐藏 |
| [vp-safe-area](/components/safe-area) | 安全区域，刘海屏 / 手势条四边占位与内容包裹、状态栏、最小兜底、额外留白与固定底栏占位 |
| [vp-navbar](/components/navbar) | 导航栏，自定义顶部导航栏、状态栏占位、小程序胶囊避让、双键胶囊、毛玻璃与沉浸式滚动渐显 |
| [vp-tabbar](/components/tabbar) | 底部标签栏，通栏与悬浮胶囊岛、底部安全区占位、双态图标、角标红点、中间凸起按钮与毛玻璃 |
| [vp-sticky](/components/sticky) | 粘性吸顶，跨端吸顶/吸底固定容器、自定义偏移量、指定容器边缘平滑推出与阴影回调 |
| [vp-back-top](/components/back-top) | 回到顶部，滚动超阈自动淡入、点击平滑回顶、三风格双形态、短文案、底部安全区避让与局部滚动联动 |
| [vp-index-bar / vp-index-anchor](/components/index-bar) | 索引栏与锚点，城市选择/通讯录字母检索、内置定高与整页双模式、吸顶顶推、滑动定位与居中/侧边跟随气泡 |
| [vp-space / vp-space-item](/components/space) | 间距布局，跨端水平/垂直/自动换行等距容器、行列双间距、等分铺满、单项弹性与行内分隔符 |
| [vp-sidebar / vp-sidebar-item](/components/sidebar) | 侧边导航，竖向分类导航栏、左侧指示条、反弧圆角过渡、定高滚动居中、徽标与异步切换拦截 |
| [vp-transition](/components/transition) | 过渡动画，12 种进出场预设与数组组合、入/退场独立时长延迟、缓动原点、自定义类名、懒渲染与关闭销毁 |
| [vp-cell / vp-cell-group](/components/cell) | 单元格与分组，标题 / 内容值 / 说明 / 跳转箭头，具名插槽 |
| [vp-drag-cell](/components/drag-cell) | 拖拽单元格，流式标签、单列列表与多列宫格拖拽排序，支持长按与手柄双模式、尾部固定追加入口与底部删除栏 |
| [vp-swipe-action / vp-swipe-action-group](/components/swipe-action) | 滑动单元格与互斥组，左滑/右滑操作按钮与插槽、方向锁定防滚动冲突、轻扫吸附、异步 `beforeClose` 与手风琴互斥 |
| [vp-collapse / vp-collapse-item](/components/collapse) | 折叠面板与面板项，多开 / 手风琴 / 三种外观 / 异步 `beforeToggle` / 懒渲染 / 嵌套与独立使用 |
| [vp-image](/components/image) | 图片，裁剪模式、预设圆角、加载中占位与失败点击重试 |
| [vp-swiper](/components/swiper) | 轮播图，数据驱动与 `#item` 自定义滑块插槽、四形态跨端指示器（含外部定位）、露边卡片缩放、纵向轮播、底部渐变标题与左右切换箭头 |
| [vp-image-preview](/components/image-preview) | 图片预览，声明式与 `imagePreview` 命令式双模式、双指/双击缩放、放大平移与边缘无缝切图、90° 旋转、下拉跟手关闭、保存下载与自定义插槽 |
| [vp-avatar / vp-avatar-group](/components/avatar) | 头像与头像组，图片 / 文字缩写 / 图标自动降级、圆与方形、语义色与随机色、大图预览、角标插槽及叠放截断头像组 |
| [vp-divider](/components/divider) | 分割线，水平与垂直方向、实/虚/点线、0.5px 细线、两端渐隐与左中右文字插槽 |
| [vp-tree](/components/tree) | 树形视图，展开收起 / 单选 / 复选多选半选 / 搜索 / 虚拟列表 |
| [vp-page-list](/components/page-list) | 分页列表，下拉刷新 / 上滑加载 / 失败重试 / 空态 / 回到顶部 / 虚拟列表 |
| [vp-table](/components/table) | 数据表格，拍平列配置 / flatten 渲染 / 表头吸顶 / 左列冻结 / 排序 / 汇总行 |
| [vp-waterfall](/components/waterfall) | 瀑布流，1–6 列与响应式自适应列数、智能最短列同步与实测列高平衡、增量追加不跳列、多列骨架与内置默认卡片 |
| [vp-tabs](/components/tabs) | 标签栏，等宽与横向滚动模式、下划线指示器、徽标与红点 |
| [vp-toast](/components/toast) | 轻提示，配合 `toast.show()` 使用，支持类型图标与位置 |
| [vp-notify](/components/notify) | 消息通知，顶/底部滑入语义横幅与浮卡，支持 `notify` 命令式调用、状态栏避让与自定义插槽 |
| [vp-modal](/components/modal) | 模态框，居中对话框，支持页头 / 内容 / 页脚插槽 |
| [vp-overlay](/components/overlay) | 遮罩层，全屏遮罩、透明度、自定义背景色、毛玻璃模糊与嵌入内容 |
| [vp-popup](/components/popup) | 弹出层，上下左右居中五向弹层与抽屉、圆角与安全区适配 |
| [vp-action-sheet](/components/action-sheet) | 动作面板，底部操作菜单，支持语义色、图标、二级说明、禁用与加载态 |
| [vp-loading](/components/loading) | 加载指示器，圆环旋转 / 三点脉冲，支持垂直排列与全屏遮罩 |
| [vp-notice-bar](/components/notice-bar) | 通告栏，五档语义配色、横向跑马灯、原地暂停恢复、多行折行、纵向多条轮播与关闭/链接模式 |
| [vp-popover](/components/popover) | 气泡弹出框，12 方位自动翻转、操作菜单、文字提示 Tooltip 与自定义内容插槽 |
| [vp-dropdown-menu / vp-dropdown-item](/components/dropdown-menu) | 下拉筛选菜单，多维筛选条、单选选项与自定义筛选面板、上下双方向展开与吸顶组合 |
| [vp-load-more](/components/load-more) | 加载更多，独立列表底部四态状态条、双形态加载指示器、装饰分割线、圆点收尾与安全区适配 |
| [vp-alert](/components/alert) | 警告提示，页内五档语义提示框、柔和/实心/描边三变体、标题多行描述、通栏横幅与可关闭 |
| [vp-share-sheet](/components/share-sheet) | 分享面板，底部多行横向分享面板、微信/朋友圈/海报等内置图标预设、角标与小程序原生转发 |
| [vp-empty](/components/empty) | 空状态，5 种场景预设，支持图片与快捷按钮 |
| [vp-skeleton / vp-skeleton-item](/components/skeleton) | 骨架屏与原子骨架块，段落 / 列表 / 卡片 / 头像预设、多组重复、脉冲与扫光动画及 `#template` 自定义拼装 |
| [vp-descriptions / vp-descriptions-item](/components/descriptions) | 描述列表，键值对结构化详情展示、1–4 列网格、跨列合并、水平/垂直方向、表格式边框与数据驱动 |
| [vp-watermark](/components/watermark) | 水印，整页与局部容器防泄密水印、多行文字、图片与图文混排、砖墙交错、图片灰度去色、深浅色自适应与 Web 端防篡改守护 |
| [vp-form / vp-form-item](/components/form) | 表单容器与表单项：字段收集 / 规则校验 / 错误提示 / 标签布局 |
| [vp-input](/components/input) | 输入框，标签 / 前后缀 / 密码切换 / 清除 / 4 外观 × 4 尺寸 |
| [vp-code-input](/components/code-input) | 验证码输入，方框 / 底线 / 浅底、连体支付密码掩码、字符过滤与自动大写、闪烁光标及自定义键盘联动 |
| [vp-code](/components/code) | 验证码倒计时，获取验证码按钮与倒计时状态机、异步前置拦截、切页持久化与四种外观 |
| [vp-slide-verify](/components/slide-verify) | 滑动验证，拼图滑块与滑动解锁条、内嵌与弹窗双形态、服务端双图接入与轨迹采集 |
| [vp-captcha](/components/captcha) | 图形验证码，字符与算术题 Canvas 绘制、服务端图片模式、自动过期与一键校验 |
| [vp-number-keyboard](/components/number-keyboard) | 安全数字键盘，3 列经典与 4 列右侧确认双主题、打开随机乱序、小数位控制与验证码联动 |
| [vp-plate-keyboard](/components/plate-keyboard) | 车牌号键盘，31 省简称对称键位、普通 7 位与新能源 8 位切换、实时槽位预览栏、按位防误触（屏蔽 `I`/`O`）、特种尾字与合规校验 |
| [vp-number-box](/components/number-box) | 数字输入框，加减步进 / 范围 / 小数步长 / 精度显示 |
| [vp-textarea](/components/textarea) | 文本域，多行输入 / 字数统计 / 长度限制 / 自动增高 / 4 外观 × 4 尺寸 |
| [vp-checkbox / vp-checkbox-group](/components/checkbox) | 多选框与组，方形 / 圆形 / 组内多选值数组 / 禁用 / 4 尺寸 |
| [vp-radio / vp-radio-group](/components/radio) | 单选框与组，组内单选单值 / 禁用 / 4 尺寸 / 按钮形态 |
| [vp-switch](/components/switch) | 开关，两项状态切换 / 轨道内文案 / 异步 `beforeChange` / 4 尺寸 |
| [vp-slider](/components/slider) | 滑块，单值与区间双滑块 / 水平与垂直模式 / 小数步长 / 间断点 / 刻度标注与气泡提示 |
| [vp-rate](/components/rate) | 评分，整数与半星选择、触摸/鼠标滑动评分、点击清零、分级颜色与文案、只读精确小数及表单校验联动 |
| [vp-search](/components/search) | 搜索框，胶囊 / 方形外观、清除按钮、只读跳转与右侧操作按钮 |
| [vp-select](/components/select) | 下拉选择，跟随表单浮层展开、自动翻转、多选可移除标签、本地/远程搜索、虚拟长列表与表单校验联动 |
| [vp-tree-select](/components/tree-select) | 树形选择器，组合 `vp-tree` 与 `vp-popup`，支持表单触发框与受控弹窗、单/多选半选、标签联动移除、路径展示、搜索高亮与侧边抽屉 |
| [vp-cascader](/components/cascader) | 级联选择器，多级步进树形选择、弹窗与内嵌双形态、路径数组、任意级确认与异步懒加载 |
| [vp-picker](/components/picker) | 滚轮选择器，单列 / 多列 / 级联，支持底部弹窗与内嵌模式 |
| [vp-datetime-picker](/components/datetime-picker) | 日期时间选择器，5 种模式、范围限制与分钟步长 |
| [vp-calendar](/components/calendar) | 日历选择器，单选 / 区间（`range`）/ 多选（`multiple`）月历、内置/自定义快捷选择、年月速选、农历与节气节日、日期标注，支持弹窗与内嵌 |
| [vp-calendar-datetime](/components/calendar-datetime) | 日历日期时间选择器，单选月历叠加紧凑时/分/秒滚轮，支持按列控制时分秒显隐、精确范围、分/秒步长、农历与弹窗/内嵌双形态 |
| [vp-upload](/components/upload) | 上传，图片 / 视频 / 任意文件选择、宫格与列表、进度中断与失败重试 |
| [vp-signature](/components/signature) | 手写签名，二次贝塞尔平滑笔迹与速度笔锋、撤销重做、笔色粗细切换、透明底与去白边裁剪、防伪水印、横签自动旋正与导出保存 |
| [vp-image-cropper](/components/image-cropper) | 图片裁剪，全屏弹窗与内嵌面板双形态、矩形/圆形透明裁切、多比例预设、8 向拖拽缩放与自动回中、90° 旋转、-45°~+45° 微调刻尺与翻转导出 |

## 运行演示

1. 用 HBuilderX 打开仓库根目录。
2. 「运行 → 运行到浏览器」可在 Web 端快速预览；「运行到手机或模拟器」可验证 App 端。
3. 首页支持按模块筛选组件、中英文双语检索，并内置全局 **外观主题（自动 / 浅色 / 深色）** 与 **语言（自动 / 中文 / EN）** 切换，一处切换全站生效。
4. 宿主工程接入深色模式的完整配置步骤见 [主题定制 · 宿主工程的深色模式](/guide/theming#宿主工程的深色模式)。

> `vp-tree` 与 `vp-select` 的搜索示例、`vp-input`、`vp-textarea`、`vp-number-box` 与 `vp-search` 用到内置 `input` / `textarea`（App 端属 `uni-form` 模块）。App 端若报「uni-form 模块不存在，请重新打自定义基座」，需重新制作包含该模块的自定义调试基座；不开启相关功能时组件不渲染 `input` / `textarea`，不依赖该模块。

## 许可

[MIT](https://github.com/githublmy/vapor-ui/blob/main/LICENSE)
