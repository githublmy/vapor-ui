# vapor-ui

面向 uni-app x **蒸汽（Vapor）模式**的轻量级跨端组件库，支持 App（Android / iOS / HarmonyOS）、Web 与微信小程序，内置深色模式自适应与 easycom 自动注册。

## 📖 完整文档与在线预览

### 🚀 国内访问（推荐）：<https://vapor-ui-k27btwzo.edgeone.dev/>

### 🌐 GitHub Pages（备用）：<https://githublmy.github.io/vapor-ui/>

## 核心内容

- **基础组件**：按钮（`vp-button`）、悬浮按钮（`vp-fab`）、图标（`vp-icon`，内置 599 个字形 / 601 个图标名称）、标签页（`vp-tabs`）、分段控制器（`vp-segmented`）、分页器（`vp-pagination`）、宫格（`vp-grid` / `vp-grid-item`）、12 分栏布局（`vp-row` / `vp-col`）、间距布局（`vp-space` / `vp-space-item`）、侧边导航（`vp-sidebar` / `vp-sidebar-item`）、过渡动画（`vp-transition`）、安全区域（`vp-safe-area`）、导航栏（`vp-navbar`）、底部标签栏（`vp-tabbar`）、粘性吸顶（`vp-sticky`）、回到顶部（`vp-back-top`）、索引栏（`vp-index-bar` / `vp-index-anchor`）
- **反馈组件**：轻提示（`vp-toast`）、消息通知（`vp-notify`）、模态框（`vp-modal`）、遮罩层（`vp-overlay`）、弹出层（`vp-popup`）、动作面板（`vp-action-sheet`）、分享面板（`vp-share-sheet`）、加载指示器（`vp-loading`）、加载更多（`vp-load-more`）、通告栏（`vp-notice-bar`）、警告提示（`vp-alert`）、气泡弹出框（`vp-popover`）、下拉筛选菜单（`vp-dropdown-menu` / `vp-dropdown-item`）
- **数据展示**：文本（`vp-text`）、展开更多（`vp-read-more`）、标签（`vp-tag`）、徽标（`vp-badge`）、倒计时（`vp-count-down`）、数字滚动（`vp-count-to`）、二维码（`vp-qrcode`）、条形码（`vp-barcode`）、环形/线性进度条（`vp-circle-progress` / `vp-line-progress`）、步骤条（`vp-steps` / `vp-step`）、卡片（`vp-card`）、描述列表（`vp-descriptions` / `vp-descriptions-item`）、单元格与分组（`vp-cell` / `vp-cell-group`）、拖拽单元格（`vp-drag-cell`）、滑动单元格与组（`vp-swipe-action` / `vp-swipe-action-group`）、折叠面板（`vp-collapse` / `vp-collapse-item`）、图片（`vp-image`）、轮播图（`vp-swiper`）、图片预览（`vp-image-preview`）、头像与头像组（`vp-avatar` / `vp-avatar-group`）、分割线（`vp-divider`）、空状态（`vp-empty`）、骨架屏（`vp-skeleton` / `vp-skeleton-item`）、水印（`vp-watermark`）、虚拟列表分页（`vp-page-list`）、数据表格（`vp-table`）、瀑布流（`vp-waterfall`）、虚拟列表树形视图（`vp-tree`）
- **常用表单**：表单校验（`vp-form` / `vp-form-item`）、输入框（`vp-input`）、验证码输入（`vp-code-input`）、验证码倒计时（`vp-code`）、滑动验证（`vp-slide-verify`）、图形验证码（`vp-captcha`）、安全数字键盘（`vp-number-keyboard`）、车牌号键盘（`vp-plate-keyboard`）、数字步进器（`vp-number-box`）、文本域（`vp-textarea`）、多选/单选与分组（`vp-checkbox` / `vp-checkbox-group` / `vp-radio` / `vp-radio-group`）、开关（`vp-switch`）、滑块（`vp-slider`）、评分（`vp-rate`）、搜索框（`vp-search`）、下拉选择（`vp-select`）、树形选择器（`vp-tree-select`）、级联选择器（`vp-cascader`）、滚轮选择器（`vp-picker`）、日期时间选择器（`vp-datetime-picker`）、日历选择器（`vp-calendar`）、日历日期时间选择器（`vp-calendar-datetime`）、文件上传（`vp-upload`）、手写签名（`vp-signature`）、图片裁剪（`vp-image-cropper`）
- **工具方法**：链式时间处理（`createDate`）、中国农历与二十四节气（`solarToLunar`）、防抖与节流（`debounce` / `throttle`）、随机 ID（`createId`）、全局轻提示与弹窗/预览控制器（`toast` / `notify` / `modal` / `imagePreview`）、内置轻量国际化（`locale`）
- **Pinia 状态持久化**：`createPersistedState()` 插件，基于 `uni` 本地存储，支持全量/按路径持久化、自定义前缀与防抖写入
- **网络请求**：axios 风格 `request` / `createRequest()` 与文件上传下载（`upload()` / `download()`），支持多实例、请求/响应拦截器、`baseURL` / `params` 序列化、进度回调与 `abort()` 中断

## 环境要求

- HBuilderX 5.38+
- uni-app x 蒸汽模式（`manifest.json` 中开启 `uni-app-x.vapor = true`）

## 快速使用

将本目录放入项目的 `uni_modules/` 下（或在插件市场直接导入），组件按 easycom 规则免引入直接使用：

```html
<template>
	<vp-button>按钮</vp-button>
	<vp-input v-model="value" placeholder="请输入内容" clearable />
</template>
```

工具与请求模块按需从 `@/uni_modules/vapor-ui/utils` 导入：

```ts
import { createDate, solarToLunar, debounce, createPersistedState, createRequest, toast } from '@/uni_modules/vapor-ui/utils'
```

## 国际化（i18n）

组件库默认内置简体中文（`zh-Hans`），其他语言包按需导入（不引入不进入构建产物）：

```ts
import { setLocale, addLocale, followSystemLocale } from '@/uni_modules/vapor-ui/locale'
import en from '@/uni_modules/vapor-ui/locale/lang/en'

// 方式一：按系统语言自动跟随（按需传入要支持的语言包，未命中时静默回退简体中文）
followSystemLocale({ en })

// 方式二：手动切换为英文（同时驱动组件默认文案、表单校验与请求错误提示实时更新）
setLocale('en', en)

// 切回简体中文
setLocale('zh-Hans')

// 局部覆写单个组件文案或扩展自定义语种
addLocale('zh-Hans', { modal: { confirm: '我知道了' } })
```

## 许可

MIT
