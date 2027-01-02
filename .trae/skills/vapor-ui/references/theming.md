# 主题定制

全部配色与尺寸来自单一源 `uni_modules/vapor-ui/theme.scss`，各组件 `@import` 后派生自己的 map。改 `theme.scss` 全局联动；业务侧优先覆盖 CSS 变量。

## 色板

| 语义 | 品牌色（白字 ≥ 4.5:1） | 文字色（浅底 ≥ 4.5:1） |
| --- | --- | --- |
| primary | `#2563eb` | `#1d4ed8` |
| success | `#107a45` | `#0f703f` |
| warning | `#b45309` | `#a54806` |
| danger | `#d0271f` | `#c2221b` |
| info | `#64748b` | `#525e70` |

中性色：浅色文字 `#111827` / `#374151` / `#5f6b7c`，边框 `#dce2ec`，分割线 `#e2e8f0`，浅底 `#f1f5f9`，页底 `#f4f6fa`；深色三层阶面页底 `#0f1216` → 卡片 `#161b22` → 浮层 `#1c2229`（芯片 `#252d38`）。

基础 token：`$vp-size-*` 派生 `mini` / `small` / `medium` / `large`（高度 `24 / 32 / 36 / 44px`），`$vp-space-*`（4px 栅格）、`$vp-radius-*`、`$vp-shadow-*`、`$vp-ease` 与 `$vp-z-*`（`850 / 880 / 900 / 920 / 9100 / 9200 / 9300 / 9400 / 9500 / 9540 / 9550 / 9600 / 9650`）跨组件一致。

## 覆盖 CSS 变量

变量定义在组件根 class 上，业务侧同名覆盖即可：

```css
.vp-tag {
  --vp-tag-primary-bg: #e5ecfd;
  --vp-tag-primary-text: #2563eb;
}
```

深色模式变量统一加 `-dark` 后缀，组件已内置 `@media (prefers-color-scheme: dark)`。

## 按钮

`--vp-button-{type}-bg` / `-bg-dark`、`-on-bg` / `-on-bg-dark`、`-border` / `-border-dark`、`-fg` / `-fg-dark`、`-soft-bg` / `-soft-bg-dark`、`-soft-fg` / `-soft-fg-dark`、`--vp-button-plain-bg` / `-plain-bg-dark`。

`{type}`：`primary` / `success` / `info` / `warning` / `danger`。

> 直接给 `customClass` 写 `background-color` 会被复合类压过，改色请覆盖上面的变量。

## 文本

`--vp-text-{type}-color`、`--vp-text-{type}-color-dark`。

`{type}`：`default` / `primary` / `success` / `warning` / `error`。

## 展开更多

`--vp-read-more-{type}-color`、`--vp-read-more-{type}-color-dark`（正文），`--vp-read-more-toggle-color` / `-dark`（按钮）。

`{type}`：`default` / `primary` / `success` / `warning` / `error`。

## 标签

`--vp-tag-{type}-bg`、`-border`、`-text`、`-solid`、`-on-solid`、`--vp-tag-unchecked-{bg|border|text}`（可选标签未选中态），以及对应 `-dark` 版本。

`{type}`：`primary` / `success` / `warning` / `danger` / `info`。

## 徽标

`--vp-badge-{type}-bg`、`-text`，以及对应 `-dark` 版本。

`{type}`：`primary` / `success` / `warning` / `danger` / `info`。

## 倒计时

`--vp-count-down-{type}-text`、`-block-bg`、`-block-text`，以及对应 `-dark` 版本。

`{type}`：`default` / `primary` / `success` / `warning` / `danger`。

## 数字滚动

`--vp-count-to-{type}-text`、`-block-bg`、`-block-text`、`-block-border`，以及对应 `-dark` 版本。

`{type}`：`default` / `primary` / `success` / `warning` / `danger` / `info`。

## 二维码与条形码

- `--vp-qrcode-bg`、`-border`、`-radius`、`-overlay-bg`、`-overlay-text`、`-action-bg`、`-action-color`、`-scanned-bg`、`-error-bg`、`-error-text`，以及对应 `-dark` 版本。
- `--vp-barcode-bg`、`-border`、`-radius`、`-error-bg`、`-error-text`，以及对应 `-dark` 版本。

## 环形进度

`--vp-circle-progress-color`、`-track`、`-text`，以及对应 `-dark` 版本。

## 线性进度

`--vp-line-progress-color`、`-track`、`-text`，以及对应 `-dark` 版本。

## 标签页

`--vp-tabs-bg`、`-text`、`-active`（选中文字色与下划线颜色），以及对应 `-dark` 版本。

## 卡片

`--vp-card-bg`、`-border-color`、`-hover-bg`、`-title-color`、`-subtitle-color`、`-divider-color`，以及 `-dark` 版本。

## 单元格

`--vp-cell-bg`、`-hover-bg`、`-title-color`、`-value-color`、`-label-color`、`-arrow-color`，以及 `-dark` 版本。

## 折叠面板

`--vp-collapse-bg`、`-item-bg`、`-card-bg`、`-border-color`、`-divider-color`、`-body-divider-color`、`-hover-bg`、`-title-color`、`-label-color`、`-value-color`、`-disabled-color`、`-body-bg`，以及 `-dark` 版本（`inset` / `card` 深色按压态为 `--vp-collapse-hover-surface-bg-dark`）。

## 图片

`--vp-image-bg`、`-loading-text`、`-error-text`，以及 `-dark` 版本。

## 头像与头像组

`--vp-avatar-bg`、`-text-color`、`-border-color`、`--vp-avatar-{primary|success|warning|danger|info}-{bg|fg|plain-bg|plain-fg}`、`--vp-avatar-group-more-bg`、`--vp-avatar-group-more-color`，以及 `-dark` 版本。

## 分割线

`--vp-divider-line-color`、`-text-color`，以及 `-dark` 版本。

## 输入框

`--vp-input-bg`、`-bg-filled`、`-border-color`、`-border-underline`、`-color`、`-label-color`、`-prefix-color`、`-suffix-color`、`-placeholder-color`、`-clear-hover-bg`，以及 `-dark` 版本。

## 多选框 / 单选框

多选：`--vp-checkbox-bg`、`-border`、`-primary`、`-disabled-bg`、`-disabled-border`、`-text`、`-text-disabled`，以及 `-dark`。

单选：`--vp-radio-bg`、`-border`、`-primary`、`-disabled-bg`、`-disabled-border`、`-text`、`-text-disabled`、`-on-text`（按钮形态选中文字），以及 `-dark`。

## 开关

`--vp-switch-off-bg`、`-on-bg`、`-disabled-bg`、`-thumb-bg`、`-thumb-disabled-bg`、`-text-on`、`-text-off`，以及 `-dark`。

## 滑块

`--vp-slider-track-bg`、`-track-disabled-bg`、`-active-bg`、`-active-disabled-bg`、`-thumb-bg`、`-thumb-border`、`-thumb-disabled-bg`、`-thumb-disabled-border`、`-stop-bg`、`-stop-active-bg`、`-tooltip-bg`、`-tooltip-color`、`-value-color`、`-value-disabled-color`、`-mark-color`、`-mark-active-color`、`-mark-disabled-color`，以及 `-dark`。

## 树形视图

`--vp-tree-row-bg`、`-selected-bg`、`-primary`、`-primary-text`、`-label-color`、`-label-disabled-color`、`-arrow-color`、`-check-border`、`-check-bg`、`-check-disabled-bg`、`-check-disabled-border`、`-search-bg`、`-search-input-bg`、`-loading-track`、`-loading-text-color`、`-empty-color`，以及 `-dark`。

## 分页列表

`--vp-page-list-status-color`、`-divider-color`、`-spinner-color` / `-spinner-track`、`-retry-color` / `-retry-bg`（默认透明）/ `-retry-border`、`-empty-color`、`-refresher-color`、`-refresh-error-bg` / `-refresh-error-color`、`-back-top-bg`（默认半透明黑底，深浅色一致）、`-back-top-right` / `-back-top-bottom`，以及 `-dark`（`-back-top-*` 除外）。

## 图标

`--vp-icon-{default|primary|success|warning|danger|info}-color`、`--vp-icon-on-bg-color`，以及 `-dark` 版本。

## 轻提示

`--vp-toast-bg` / `--vp-toast-text-color`（默认与加载态深色半透明底 + 白字）、`--vp-toast-loading-color`、`--vp-toast-loading-track-color`、`--vp-toast-overlay-bg`、`--vp-toast-text-on-color-dark`，以及类型背景 `--vp-toast-{success|error|warning|info}-bg` 与对应 `-dark` 版本。

## 遮罩层

`--vp-overlay-bg`（默认 `rgba(0, 0, 0, 0.5)`）、`--vp-overlay-bg-dark`（默认 `rgba(0, 0, 0, 0.6)`）。

## 通告栏

`--vp-notice-bar-{warning|primary|success|danger|info}-{bg|border|text}`，以及对应 `-dark` 版本。

## 安全区域

`--vp-safe-area-bg`（默认 `transparent`）、`--vp-safe-area-surface-bg`（默认 `#ffffff`），以及对应 `-dark` 版本（`--vp-safe-area-surface-bg-dark` 默认 `#161b22`）。

## 导航栏

`--vp-navbar-bg`、`-blur-bg`、`-title-color`、`-subtitle-color`、`-action-color`、`-disabled-color`、`-border-color`、`-hover-bg`、`-capsule-bg`、`-capsule-border`，以及对应 `-dark` 版本。

## 底部标签栏

`--vp-tabbar-bg`、`-blur-bg`、`-border-color`、`-floating-border`、`-active-color`、`-inactive-color`、`-disabled-color`、`-pill-bg`、`-badge-bg`、`-mid-bg`、`-mid-ring`，以及对应 `-dark` 版本。

## 悬浮按钮

`--vp-fab-{primary|success|warning|danger|info}-{bg|bg-active|on-bg|soft-bg|soft-fg|border|fg}`、`--vp-fab-plain-bg`、`--vp-fab-default-{bg|bg-active|border|fg}`、`--vp-fab-shadow` / `-drag-shadow`、`--vp-fab-overlay-bg`、`--vp-fab-badge-{bg|text|border}`、`--vp-fab-action-{bg|border|fg|shadow|label-bg|label-color}`，以及对应 `-dark` 版本。

## 拖拽单元格

`--vp-drag-cell-delete-bg`、`--vp-drag-cell-delete-active-bg`、`--vp-drag-cell-delete-color`，以及对应 `-dark` 版本。

## 步骤条

`--vp-steps-active-color`、`-active-text-color`、`-active-on-bg`、`-active-ring-bg`、`-finish-color`、`-finish-bg`、`-finish-text-color`、`-success-color`、`-success-bg`、`-success-text-color`、`-warning-color`、`-warning-text-color`、`-warning-on-bg`、`-warning-ring-bg`、`-error-color`、`-error-text-color`、`-error-on-bg`、`-error-ring-bg`、`-line-color`、`-line-active-color`、`-node-bg`、`-wait-border-color`、`-wait-text-color`、`-dot-wait-color`、`-title-color`、`-wait-title-color`、`-desc-color`、`-desc-active-color`、`-wait-desc-color`、`-time-color`、`-disabled-color`、`-disabled-bg`、`-disabled-border-color`，以及对应 `-dark` 版本。

## 日历选择器

`--vp-calendar-bg`、`--vp-calendar-divider`、`--vp-calendar-title-color`、`--vp-calendar-shortcut-bg` / `-color` / `-active-bg` / `-active-border` / `-active-color`、`--vp-calendar-weekday-color`、`--vp-calendar-mark-color`（底层月份数字水印）、`--vp-calendar-day-color` / `-weekend-color`、`--vp-calendar-festival-color`（农历节日/节气高亮）、`--vp-calendar-today-bg` / `-color`、`--vp-calendar-active-bg` / `-color`、`--vp-calendar-range-bg` / `-color`（区间中间色带）、`--vp-calendar-dot-color`、`--vp-calendar-confirm-bg` / `-color`，以及对应 `-dark` 版本。

## 日历日期时间选择器

`--vp-calendar-datetime-bg`、`--vp-calendar-datetime-divider`、`--vp-calendar-datetime-hover-bg`、`--vp-calendar-datetime-title-color`、`--vp-calendar-datetime-cancel-color`、`--vp-calendar-datetime-confirm-color`、`--vp-calendar-datetime-time-label-color`、`--vp-calendar-datetime-preview-color`，以及对应 `-dark` 版本（内部日历网格与时间滚轮沿用 `--vp-calendar-*` 与 `--vp-picker-*` 变量）。

## 骨架屏

`--vp-skeleton-bg`、`--vp-skeleton-radius`、`--vp-skeleton-rect-radius`、`--vp-skeleton-card-bg`、`--vp-skeleton-card-border`，以及对应 `-dark` 版本。

## 滑动单元格

`--vp-swipe-action-bg`、`--vp-swipe-action-{primary|success|warning|danger|info}-{bg|color}`，以及对应 `-dark` 版本。

## 评分

`--vp-rate-active-color`、`--vp-rate-void-color`、`--vp-rate-disabled-color`、`--vp-rate-text-color`，以及对应 `-dark` 版本。

## 验证码输入

`--vp-code-input-bg`、`-filled-bg`、`-border-color`、`-active-color`、`-error-color`、`-color`、`-cursor-color`、`-disabled-bg`、`-disabled-border`、`-disabled-color`，以及对应 `-dark` 版本。

## 数据表格

`--vp-table-bg`、`-radius`、`-header-bg`、`-header-color`、`-sort-active-color`、`-text-color`、`-index-color`、`-stripe-bg`、`-current-bg`、`-hover-bg`、`-border-color`、`-row-border-color`、`-fixed-divider`、`-summary-bg`、`-summary-color`、`-empty-color`、`-loading-bg`，以及对应 `-dark` 版本。

## 分页器

`--vp-pagination-bg`、`-border`、`-text-color`、`-active-bg`、`-active-color`、`-hover-bg`、`-disabled-bg`、`-disabled-color`、`-ellipsis-color`、`-info-color`、`-info-active-color`，以及对应 `-dark` 版本。

## 回到顶部

`--vp-back-top-default-{bg|border|color|hover-bg}`、`--vp-back-top-primary-{bg|color|hover-bg}`、`--vp-back-top-dark-{bg|color|border-dark}`、`--vp-back-top-shadow`，以及对应 `-dark` 版本。

## 轮播图

`--vp-swiper-bg`、`-empty-color`、`-indicator-color`、`-indicator-active-color`、`-indicator-outside-color`、`-indicator-outside-active-color`、`-number-bg`、`-number-color`、`-badge-bg`、`-badge-color`、`-title-color`、`-arrow-bg`，其中容器、空态与外部指示器提供对应 `-dark` 版本。

## 图片预览

`--vp-image-preview-bg`、`-toolbar-bg`、`-control-bg`、`-control-color`、`-text-color`、`-desc-color`、`-indicator-color`、`-indicator-active-color`。

## 索引栏

`--vp-index-bar-anchor-bg`、`-anchor-color`、`-anchor-active-color`、`-sticky-bg`、`-sticky-border`、`-sidebar-bg`、`-sidebar-color`、`-active-bg`、`-active-color`、`-tip-bg`、`-tip-color`、`-side-tip-bg`、`-side-tip-color`，以及对应 `-dark` 版本。

## 间距布局

`--vp-space-split-color`，以及对应 `-dark` 版本。

## 侧边导航

`--vp-sidebar-bg`、`-active-bg`、`-hover-bg`、`-text-color`、`-active-text-color`、`-disabled-text-color`、`-indicator-color`、`-badge-bg`，以及对应 `-dark` 版本。

## 加载更多

`--vp-load-more-text-color`、`-action-color`、`-error-color`、`-line-color`、`-dot-color`，以及对应 `-dark` 版本。

## 警告提示

`--vp-alert-{info|primary|success|warning|danger}-{bg|border|text|solid-bg|outline-border}`、`--vp-alert-solid-text`、`--vp-alert-outline-bg`、`--vp-alert-desc-color`，以及对应 `-dark` 版本。

## 分享面板

`--vp-share-sheet-bg`、`-title-color`、`-desc-color`、`-divider`、`-icon-bg`、`-badge-bg`、`-name-color`、`-option-desc-color`、`-gap-bg`、`-cancel-color`、`-cancel-hover-bg`（及对应 `-dark` 版本），以及 `--vp-share-sheet-row-height`、`--vp-share-sheet-row-desc-height`。

## 描述列表

`--vp-descriptions-bg`、`-card-border`、`-border-color`、`-label-bg`、`-title-color`、`-extra-color`、`-label-color`、`-value-color`，以及对应 `-dark` 版本。

## 手写签名

`--vp-signature-bg`、`-border`、`-radius`、`-board-bg`、`-placeholder`、`-toolbar-bg`、`-divider`、`-active-ring`、`-chip-bg`、`-chip-active-bg`、`-dot-color`、`-action-bg`、`-action-border`、`-action-color`、`-action-disabled`、`-confirm-bg`、`-error-bg`、`-error-text`，以及对应 `-dark` 版本。

## 图片裁剪

`--vp-image-cropper-bg`、`-bar-bg`、`-pill-bg`、`-mask-color`、`-text-color`、`-subtext-color`。

## 车牌号键盘

`--vp-plate-keyboard-bg`、`-header-bg`、`-border-color`、`-shadow`、`-title-color`、`-clear-color`、`-confirm-bg`、`-confirm-active-bg`、`-confirm-color`、`-slot-bg`、`-slot-border`、`-slot-active-bg`、`-slot-active-border`、`-slot-active-color`、`-ev-bg`、`-ev-border`、`-ev-active-border`、`-ev-color`、`-dot-color`、`-key-bg`、`-key-active-bg`、`-key-muted-bg`、`-key-muted-active-bg`、`-key-color`、`-key-disabled-color`，以及对应 `-dark` 版本。

## 树形选择器

`--vp-tree-select-bg`、`-bg-filled`、`-bg-disabled`、`-border-color`、`-border-underline`、`-focus-border`、`-border-disabled`、`-color`、`-placeholder-color`、`-color-disabled`、`-tag-bg`、`-tag-border`、`-tag-color`、`-tag-close-hover-bg`、`-count-bg`、`-count-disabled-bg`、`-active-color`、`-popup-bg`、`-body-bg`、`-divider`、`-hover-bg`、`-title-color`、`-cancel-color`、`-confirm-color`、`-summary-bg`、`-summary-color`，以及对应 `-dark` 版本。

## 瀑布流

`--vp-waterfall-card-bg`、`-card-border`、`-card-hover-bg`、`-card-radius`、`-media-bg`、`-title-color`、`-desc-color`、`-empty-color`、`-skeleton-card-bg`、`-skeleton-bg`，以及对应 `-dark` 版本。

## 验证码倒计时

`--vp-code-{type}-text`、`--vp-code-{type}-bg`、`--vp-code-{type}-soft-bg`、`--vp-code-{type}-border`（`type` 为 `primary` / `success` / `warning` / `danger` / `info`）、`--vp-code-divider-color`，以及对应 `-dark` 版本。

## 滑动验证

`--vp-slide-verify-track-bg`、`-active-bg`、`-active-color`、`-active-text`、`-success-bg`、`-success-color`、`-success-text`、`-fail-bg`、`-fail-color`、`-fail-text`、`-thumb-bg`、`-thumb-border`、`-hint-color`、`-title-color`、`-border`、`-stage-bg`，以及对应 `-dark` 版本。

## 图形验证码

`--vp-captcha-bg`、`-border`、`-overlay-bg`、`-overlay-text`，以及对应 `-dark` 版本。

## 宿主深色模式配置

组件内置 `@media (prefers-color-scheme: dark)`，宿主需完成配置才会协同生效：

1. `manifest.json`：

```jsonc
{
  "app": { "defaultAppTheme": "auto" },
  "web": { "darkmode": true },
  "mp-weixin": { "darkmode": true, "themeLocation": "theme.json" },
  "mp-alipay": { "darkmode": true, "themeLocation": "theme.json" }
}
```

2. 根目录新建 `theme.json`（与 `pages.json` 同级，大小写敏感），定义 `light` / `dark` 的 `navBgColor`、`navTxtStyle`、`bgColor`、`bgTxtStyle`、`tabBgColor`、`tabColor`、`tabSelectedColor`、`tabBorderStyle`，并在 `pages.json` 用 `@变量名` 引用。
3. `App.uvue` 中为 `page` 配置浅色底色与 `@media (prefers-color-scheme: dark)` 深色底色。
4. App 运行时手动切换调用 `uni.setAppTheme({ theme: 'auto' | 'light' | 'dark' })` + `uni.onAppThemeChange`（蒸汽模式 5.25+ 自动驱动全部 `@media`）；Web 端默认随浏览器切换，需手动切换时可参考示例工程 `utils/demo-theme.ts`；小程序跟随宿主主题并通过 `uni.onHostThemeChange` 监听。
5. 注意：App 蒸汽模式 `hover-class` 动态挂载不命中 `@media` 覆盖，需拆分顶层深色按压类（置于 `@media` 块后）并动态绑定 `:hover-class`；`min-height` 等仅支持 `<length>` 禁止写 `100%`。
