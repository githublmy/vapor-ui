# 主题定制

全部组件的配色与尺寸均来自单一源 `theme.scss`，各组件通过 `@import '../../theme.scss';` 引入后派生自己的配色 / 尺寸 map，修改 `theme.scss` 即可全局联动。

## 配色

色板功能色分五档，职责互不重叠：

- **品牌色**（`$vp-color-*`）：primary `#2563eb` / success `#107a45` / warning `#b45309` / danger `#d0271f` / info `#64748b`。用于实心底色、描边、loading 指示器，白字对比度全部达到 WCAG AA（≥ 4.5:1）。
- **浅色底**（`$vp-color-*-light`）：用于 soft 变体与朴素标签的底色。
- **按下态**（`$vp-color-*-active`）：实心按钮按下时的底色。
- **禁用态**（`$vp-color-*-disabled`）：朴素标签的描边色。
- **文字色**（`$vp-color-*-text`）：同色相保证压在白底与浅色底上均 ≥ 4.5:1——primary `#1d4ed8` / success `#0f703f` / warning `#a54806` / danger `#c2221b` / info `#525e70`，用于一切「文字压在背景上」的场景。
- **中性色灰阶**：浅色采用统一冷灰阶——文字 `#111827` / `#374151` / `#5f6b7c`，边框 `#dce2ec`，分割线 `#e2e8f0`，浅底 `#f1f5f9`，页底 `#f4f6fa`；深色建立三级表面阶差——页底 `#0f1216` → 卡片/容器 `#161b22` → 浮层/抬升表面 `#1c2229`（芯片控件 `#252d38`）。

## 尺寸与基础令牌

`theme.scss` 集中提供全库共享的基础令牌：

- **尺寸**（`$vp-size-*`）：`mini` / `small` / `medium` / `large` 高度按 4px 栅格对齐（`24 / 32 / 36 / 44px`），配套中文舒适行高（`16 / 18 / 22 / 24 / 28px`），`button` / `input` / `select` / `tag` / `text` 由此统一派生。
- **间距、圆角与阴影**：`$vp-space-1` ~ `$vp-space-12`（4px 步进）、`$vp-radius-xs` ~ `$vp-radius-full` 与浅深色中性阴影 `$vp-shadow-*`（深色卡片默认无阴影，依赖表面阶差与细描边区分层级）。
- **动效与层级**：统一单条缓动曲线 `$vp-ease: cubic-bezier(0.22, 1, 0.36, 1)` 与三档时长 `$vp-duration-fast/base/enter`（`150 / 180 / 220ms`）；层叠顺序由 `$vp-z-*` 与 `utils/style.ts` 的 `VP_Z_INDEX` 同源维护：吸顶 `850` → 水印 `880` → 常驻导航 `900` → 悬浮按钮/拖拽代理 `920 / 930` → 遮罩 `9100` → 弹层 `9200` → 模态框 `9300` → 下拉面板 `9400` → 全屏加载 `9500` → 图片裁剪 `9540` → 图片预览 `9550` → 轻提示 `9600` → 消息通知 `9650`。

## 对比度

组件内所有文字、实心按钮/标签上的白字与深色反色字均按 WCAG 2.x 相对亮度公式验算，浅色与深色模式全部达到 AA（≥ 4.5:1）：

| 场景 | 对比度标准 |
| --- | --- |
| 中性文字（标题 / 正文 / 次要） | ≥ 4.5:1（AA） |
| 实心品牌填充上的白字（primary 5.17 / success 5.40 / warning 5.02 / danger 5.37 / info 4.76） | ≥ 4.5:1（AA） |
| 功能色文字（白底与浅色底：文本、朴素 / 虚线 / 柔和 / 文字按钮与标签） | ≥ 4.5:1（AA） |
| 深色模式功能色与反色文字 | ≥ 4.5:1（AA） |

## 覆盖 CSS 变量

组件内部同时暴露 CSS 变量并提供亮色 fallback，可在使用方覆盖：

```css
.vp-tag {
	/* 新色板 primary 功能色为 #2563eb，浅底由 mix() 派生 */
	--vp-tag-primary-bg: #e5ecfd;
	--vp-tag-primary-text: #2563eb;
}
```

## 按钮变量

| 变量 | 用途 |
| --- | --- |
| `--vp-button-{type}-bg` / `-bg-dark` | 实心变体底色与边框色 |
| `--vp-button-{type}-on-bg` / `-on-bg-dark` | 实心变体文字色 |
| `--vp-button-{type}-border` / `-border-dark` | 朴素 / 虚线变体边框色 |
| `--vp-button-{type}-fg` / `-fg-dark` | 朴素 / 虚线 / 文字变体文字色 |
| `--vp-button-{type}-soft-bg` / `-soft-bg-dark` | 柔和变体底色 |
| `--vp-button-{type}-soft-fg` / `-soft-fg-dark` | 柔和变体文字色 |
| `--vp-button-plain-bg` / `-plain-bg-dark` | 朴素 / 虚线变体底色 |

`{type}` 取值为 `primary` / `success` / `info` / `warning` / `danger`。

## 文本变量

| 变量 | 用途 |
| --- | --- |
| `--vp-text-{type}-color` | 文本配色 |
| `--vp-text-{type}-color-dark` | 深色模式文本配色 |

`{type}` 取值为 `default` / `primary` / `success` / `warning` / `error`。

## 展开更多变量

| 变量 | 用途 |
| --- | --- |
| `--vp-read-more-{type}-color` | 正文配色 |
| `--vp-read-more-{type}-color-dark` | 深色模式正文配色 |
| `--vp-read-more-toggle-color` | 展开 / 收起按钮文字与箭头颜色 |
| `--vp-read-more-toggle-color-dark` | 深色模式按钮配色 |

`{type}` 取值为 `default` / `primary` / `success` / `warning` / `error`。

## 标签变量

| 变量 | 用途 |
| --- | --- |
| `--vp-tag-{type}-bg` | 朴素风格底色 |
| `--vp-tag-{type}-border` | 朴素风格边框色 |
| `--vp-tag-{type}-text` | 朴素风格文字色 |
| `--vp-tag-{type}-solid` | 实心风格底色与边框色 |
| `--vp-tag-{type}-on-solid` | 实心风格文字色 |
| `--vp-tag-unchecked-bg` / `-unchecked-border` / `-unchecked-text` | 可选标签未选中态中性底色、边框与文字色 |
| `--vp-tag-{type}-bg-dark` / `-border-dark` / `-text-dark` | 深色模式朴素风格配色 |
| `--vp-tag-{type}-solid-dark` / `-on-solid-dark` | 深色模式实心风格配色 |
| `--vp-tag-unchecked-*-dark` | 深色模式可选标签未选中态配色 |

`{type}` 取值为 `primary` / `success` / `warning` / `danger` / `info`。

## 徽标变量

| 变量 | 用途 |
| --- | --- |
| `--vp-badge-{type}-bg` | 徽标背景色 |
| `--vp-badge-{type}-text` | 徽标文字色 |
| `--vp-badge-{type}-bg-dark` / `--vp-badge-{type}-text-dark` | 深色模式配色 |

`{type}` 取值为 `primary` / `success` / `warning` / `danger` / `info`。

## 倒计时变量

| 变量 | 用途 |
| --- | --- |
| `--vp-count-down-{type}-text` | 文本形态文字色与色块分隔符颜色 |
| `--vp-count-down-{type}-block-bg` | 色块底色 |
| `--vp-count-down-{type}-block-text` | 色块文字色 |
| `--vp-count-down-{type}-text-dark` / `-block-bg-dark` / `-block-text-dark` | 深色模式配色 |

`{type}` 取值为 `default` / `primary` / `success` / `warning` / `danger`。

## 数字滚动变量

| 变量 | 用途 |
| --- | --- |
| `--vp-count-to-{type}-text` | 文本、前后缀与色块分隔符颜色 |
| `--vp-count-to-{type}-block-bg` | 数字色块底色 |
| `--vp-count-to-{type}-block-text` | 数字色块文字色 |
| `--vp-count-to-{type}-block-border` | 数字色块描边色 |
| `--vp-count-to-{type}-text-dark` / `-block-bg-dark` / `-block-text-dark` / `-block-border-dark` | 深色模式配色 |

`{type}` 取值为 `default` / `primary` / `success` / `warning` / `danger` / `info`。

## 二维码与条形码变量

| 变量 | 用途 |
| --- | --- |
| `--vp-qrcode-bg` / `--vp-qrcode-border` / `--vp-qrcode-radius` | 二维码容器底色、边框色与圆角 |
| `--vp-qrcode-overlay-bg` / `--vp-qrcode-overlay-text` | 二维码状态遮罩底色与文字色 |
| `--vp-qrcode-action-bg` / `--vp-qrcode-action-color` / `--vp-qrcode-scanned-bg` | 二维码过期刷新按钮与已扫描徽章配色 |
| `--vp-qrcode-error-bg` / `--vp-qrcode-error-text` | 二维码异常提示底色与文字色 |
| `--vp-barcode-bg` / `--vp-barcode-border` / `--vp-barcode-radius` | 条形码容器底色、边框色与圆角 |
| `--vp-barcode-error-bg` / `--vp-barcode-error-text` | 条形码数据无效提示底色与文字色 |
| 以上变量追加 `-dark` 后缀 | 深色模式配色 |

## 卡片变量

| 变量 | 用途 |
| --- | --- |
| `--vp-card-bg` | 卡片背景色 |
| `--vp-card-border-color` | 卡片边框色 |
| `--vp-card-hover-bg` | 卡片点击态背景色 |
| `--vp-card-title-color` | 卡片标题文字色 |
| `--vp-card-subtitle-color` | 卡片副标题文字色 |
| `--vp-card-divider-color` | 页尾分隔线颜色 |
| `--vp-card-bg-dark` / `-border-color-dark` / `-hover-bg-dark` | 深色模式配色 |
| `--vp-card-title-color-dark` / `-subtitle-color-dark` / `-divider-color-dark` | 深色模式文字与分隔线配色 |

## 单元格变量

| 变量 | 用途 |
| --- | --- |
| `--vp-cell-bg` | 单元格背景色 |
| `--vp-cell-hover-bg` | 单元格点击态背景色 |
| `--vp-cell-title-color` | 标题文字色 |
| `--vp-cell-value-color` | 内容值文字色 |
| `--vp-cell-label-color` | 说明文字颜色 |
| `--vp-cell-arrow-color` | 右侧箭头颜色 |
| `--vp-cell-bg-dark` / `-hover-bg-dark` | 深色模式背景配色 |
| `--vp-cell-title-color-dark` / `-value-color-dark` / `-label-color-dark` / `-arrow-color-dark` | 深色模式文字配色 |

## 折叠面板变量

| 变量 | 用途 |
| --- | --- |
| `--vp-collapse-bg` / `--vp-collapse-item-bg` / `--vp-collapse-card-bg` | 容器背景色、通栏项背景色与内嵌/独立卡片背景色 |
| `--vp-collapse-border-color` / `-divider-color` / `-body-divider-color` | 外边框色、项间分隔线与头部/正文分隔线颜色 |
| `--vp-collapse-hover-bg` | 头部点击按压态背景色 |
| `--vp-collapse-title-color` / `-label-color` / `-value-color` / `-disabled-color` | 标题、二级说明、右侧值与禁用态文字色 |
| `--vp-collapse-body-bg` | 展开内容区背景色（默认透出项背景） |
| `--vp-collapse-*-dark` / `--vp-collapse-hover-surface-bg-dark` | 上述变量的深色模式取值（`inset` / `card` 按压态对应 `-hover-surface-bg-dark`） |

## 树形视图变量

| 变量 | 说明 |
| --- | --- |
| `--vp-tree-row-bg` | 节点行背景色 |
| `--vp-tree-selected-bg` | 单选选中行背景色 |
| `--vp-tree-primary` | 主题色（复选框选中态等填充） |
| `--vp-tree-primary-text` | 主题色文字档（命中高亮、清除按钮） |
| `--vp-tree-label-color` | 节点文字颜色 |
| `--vp-tree-label-disabled-color` | 禁用节点文字颜色 |
| `--vp-tree-arrow-color` | 展开箭头颜色 |
| `--vp-tree-check-border` / `-check-bg` | 复选框描边与底色 |
| `--vp-tree-check-disabled-bg` / `-check-disabled-border` | 禁用 / 不可选复选框配色 |
| `--vp-tree-search-bg` / `-search-input-bg` | 搜索栏与输入框底色 |
| `--vp-tree-loading-track` / `-loading-text-color` | 加载指示器配色 |
| `--vp-tree-empty-color` | 空态文字颜色 |
| `--vp-tree-*-dark` | 上述变量的深色模式取值 |

## 图标变量

| 变量 | 说明 |
| --- | --- |
| `--vp-icon-default-color` | 默认图标颜色 |
| `--vp-icon-primary-color` | 主题色图标 |
| `--vp-icon-success-color` | 成功色图标 |
| `--vp-icon-warning-color` | 警告色图标 |
| `--vp-icon-danger-color` | 危险色图标 |
| `--vp-icon-info-color` | 信息色图标 |
| `--vp-icon-on-bg-color` | 压在品牌色块上的前景色（实心按钮图标、复选框对勾），浅色模式为白色 |
| `--vp-icon-*-color-dark` | 上述变量的深色模式取值 |

图标默认取各色板的「文字色档」，与页面底色对比度 ≥ 4.5:1（高于 WCAG 1.4.11 对图形内容 3:1 的要求）。

## 输入框变量

`--vp-input-bg`、`--vp-input-bg-filled`、`--vp-input-border-color`、`--vp-input-border-underline`、`--vp-input-color`、`--vp-input-label-color`、`--vp-input-prefix-color`、`--vp-input-suffix-color`、`--vp-input-placeholder-color`，以及深色模式对应的 `-dark` 版本。

## 多选框 / 单选框变量

| 变量 | 说明 |
| --- | --- |
| `--vp-checkbox-bg` / `-border` | 方框底色与描边色 |
| `--vp-checkbox-primary` | 选中时的填充色 |
| `--vp-checkbox-disabled-bg` / `-disabled-border` | 禁用时方框底色与描边色 |
| `--vp-checkbox-text` / `-text-disabled` | 文案颜色与禁用时文案颜色 |
| `--vp-checkbox-*-dark` | 上述变量的深色模式取值 |
| `--vp-radio-bg` / `-border` | 圆环底色与描边色 |
| `--vp-radio-primary` | 选中时圆环与圆点的颜色（按钮形态为选中段底色） |
| `--vp-radio-disabled-bg` / `-disabled-border` | 禁用时圆环底色与描边色（按钮形态为禁用段底色与描边色） |
| `--vp-radio-text` / `-text-disabled` | 文案颜色与禁用时文案颜色 |
| `--vp-radio-on-text` | 按钮形态选中段上的文案颜色 |
| `--vp-radio-*-dark` | 上述变量的深色模式取值 |

组容器（`vp-checkbox-group` / `vp-radio-group`）只有排列方向与换行；`vp-radio-group` 在按钮形态（`type="button"`）下同样不垫轨道背景，分段各自保留自带底色与描边。

## 开关变量

| 变量 | 说明 |
| --- | --- |
| `--vp-switch-off-bg` / `-on-bg` | 关闭 / 开启时轨道底色 |
| `--vp-switch-disabled-bg` | 禁用时轨道底色 |
| `--vp-switch-thumb-bg` / `-thumb-disabled-bg` | 滑块底色与禁用时滑块底色 |
| `--vp-switch-text-on` / `-text-off` | 开启 / 关闭时轨道内文案颜色 |
| `--vp-switch-*-dark` | 上述变量的深色模式取值 |

## 滑块变量

| 变量 | 说明 |
| --- | --- |
| `--vp-slider-track-bg` / `-track-disabled-bg` | 未选背景轨道颜色与禁用态轨道色 |
| `--vp-slider-active-bg` / `-active-disabled-bg` | 已选激活条颜色与禁用态激活条色 |
| `--vp-slider-thumb-bg` / `-thumb-border` | 滑块填充色与描边色 |
| `--vp-slider-thumb-disabled-bg` / `-thumb-disabled-border` | 禁用态滑块填充色与描边色 |
| `--vp-slider-stop-bg` / `-stop-active-bg` | 未选区与已选区步长间断点颜色 |
| `--vp-slider-tooltip-bg` / `-tooltip-color` | 拖拽气泡底色与文字色 |
| `--vp-slider-value-color` / `-value-disabled-color` | 末端数值文字色与禁用态文字色 |
| `--vp-slider-mark-color` / `-mark-active-color` / `-mark-disabled-color` | 刻度标注默认、激活与禁用态文字色 |
| `--vp-slider-*-dark` | 上述变量的深色模式取值 |

## 遮罩层变量

| 变量 | 说明 |
| --- | --- |
| `--vp-overlay-bg` | 浅色模式默认遮罩背景色（默认 `rgba(0, 0, 0, 0.5)`） |
| `--vp-overlay-bg-dark` | 深色模式默认遮罩背景色（默认 `rgba(0, 0, 0, 0.6)`） |

## 通告栏变量

| 变量 | 用途 |
| --- | --- |
| `--vp-notice-bar-{type}-bg` | 语义背景色 |
| `--vp-notice-bar-{type}-border` | 语义描边色（`bordered` 开启时生效） |
| `--vp-notice-bar-{type}-text` | 语义文字颜色 |
| `--vp-notice-bar-{type}-*-dark` | 上述变量的深色模式取值 |

`{type}` 取值为 `warning` / `primary` / `success` / `danger` / `info`。

## 日历选择器变量

| 变量 | 说明 |
| --- | --- |
| `--vp-calendar-bg` / `-divider` | 日历面板背景色与标题/页脚分隔线颜色 |
| `--vp-calendar-title-color` / `-weekday-color` | 年月标题与星期栏文字色 |
| `--vp-calendar-shortcut-bg` / `-color` | 快捷选项默认底色与文字色 |
| `--vp-calendar-shortcut-active-bg` / `-active-border` / `-active-color` | 快捷选项激活态底色、描边与文字色 |
| `--vp-calendar-mark-color` | 日历网格底层居中月份数字水印颜色 |
| `--vp-calendar-day-color` / `-weekend-color` | 普通与周末日期文字色 |
| `--vp-calendar-festival-color` | 农历节日与二十四节气副文案高亮色 |
| `--vp-calendar-today-bg` / `-today-color` | 今天未选中态浅底与文字色 |
| `--vp-calendar-active-bg` / `-active-color` | 选中日期（含区间起止）实心底色与文字色 |
| `--vp-calendar-range-bg` / `-range-color` | 区间中间连贯色带背景与文字色 |
| `--vp-calendar-dot-color` | 底部标记圆点颜色 |
| `--vp-calendar-confirm-bg` / `-confirm-color` | 底部确认按钮背景色与文字色 |
| `--vp-calendar-*-dark` | 上述变量的深色模式取值 |

## 日历日期时间选择器变量

| 变量 | 说明 |
| --- | --- |
| `--vp-calendar-datetime-bg` / `-divider` / `-hover-bg` | 面板背景色、分隔线与顶栏按钮按压底色 |
| `--vp-calendar-datetime-title-color` / `-cancel-color` / `-confirm-color` | 顶栏标题、清空/取消与确定文字色 |
| `--vp-calendar-datetime-time-label-color` / `-preview-color` | 时间条左侧标签色与右侧预览高亮色 |
| `--vp-calendar-datetime-*-dark` | 上述变量的深色模式取值 |

## 头像与头像组变量

| 变量 | 用途 |
| --- | --- |
| `--vp-avatar-bg` / `--vp-avatar-text-color` | 默认中性底色与文字色 |
| `--vp-avatar-border-color` | `bordered` 外框描边颜色 |
| `--vp-avatar-{type}-bg` / `--vp-avatar-{type}-fg` | 语义实心底色与前景色 |
| `--vp-avatar-{type}-plain-bg` / `--vp-avatar-{type}-plain-fg` | 语义朴素浅底与前景色 |
| `--vp-avatar-group-more-bg` / `--vp-avatar-group-more-color` | 头像组 `+N` 溢出计数块底色与文字色 |
| `--vp-avatar-*-dark` / `--vp-avatar-group-more-*-dark` | 上述变量的深色模式取值 |

`{type}` 取值为 `primary` / `success` / `warning` / `danger` / `info`。

## 分割线变量

| 变量 | 用途 |
| --- | --- |
| `--vp-divider-line-color` / `--vp-divider-line-color-dark` | 分割线线条颜色 |
| `--vp-divider-text-color` / `--vp-divider-text-color-dark` | 分割线文字颜色 |

## 安全区域变量

| 变量 | 用途 |
| --- | --- |
| `--vp-safe-area-bg` | 默认背景色（缺省 `transparent`） |
| `--vp-safe-area-surface-bg` | 开启 `surface` 时的表面底色（缺省 `#ffffff`） |
| `--vp-safe-area-bg-dark` / `--vp-safe-area-surface-bg-dark` | 深色模式默认底色与表面底色（表面底色缺省 `#161b22`） |

## 导航栏变量

| 变量 | 用途 |
| --- | --- |
| `--vp-navbar-bg` / `--vp-navbar-blur-bg` | 导航栏背景色与毛玻璃半透明背景色 |
| `--vp-navbar-title-color` / `--vp-navbar-subtitle-color` | 主标题与副标题文字色 |
| `--vp-navbar-action-color` / `--vp-navbar-disabled-color` | 左右操作文案色与禁用文字色 |
| `--vp-navbar-border-color` / `--vp-navbar-hover-bg` | 底部分割线与按钮按压态底色 |
| `--vp-navbar-capsule-bg` / `--vp-navbar-capsule-border` | 返回 + 首页双键胶囊底色与描边/竖线色 |
| `--vp-navbar-*-dark` | 上述全部导航栏变量的深色模式版本 |

## 底部标签栏变量

| 变量 | 用途 |
| --- | --- |
| `--vp-tabbar-bg` / `--vp-tabbar-blur-bg` | 底栏背景色与毛玻璃半透明背景色 |
| `--vp-tabbar-border-color` / `--vp-tabbar-floating-border` | 通栏顶部分割线与悬浮胶囊外描边色 |
| `--vp-tabbar-active-color` / `--vp-tabbar-inactive-color` | 选中与未选中态文字与指示器颜色 |
| `--vp-tabbar-disabled-color` | 禁用态文字色 |
| `--vp-tabbar-pill-bg` / `--vp-tabbar-badge-bg` | 胶囊指示器背板色与角标/红点底色 |
| `--vp-tabbar-mid-bg` / `--vp-tabbar-mid-ring` | 中间凸起大按钮背景色与外圈描边色 |
| `--vp-tabbar-*-dark` | 上述全部底部标签栏变量的深色模式版本 |

## 悬浮按钮变量

| 变量 | 用途 |
| --- | --- |
| `--vp-fab-<type>-bg` / `-bg-active` / `-on-bg` | 实心悬浮按钮底色、按下态底色与前景色 |
| `--vp-fab-<type>-soft-bg` / `-soft-fg` | 柔和浅底悬浮按钮底色与前景色 |
| `--vp-fab-plain-bg` / `--vp-fab-<type>-border` / `-fg` | 描边悬浮按钮底色、边框与前景色 |
| `--vp-fab-default-bg` / `-bg-active` / `-border` / `-fg` | `type="default"` 中性卡片风悬浮按钮底色、按下态、边框与前景色 |
| `--vp-fab-shadow` / `--vp-fab-drag-shadow` | 悬浮阴影与拖拽浮起阴影 |
| `--vp-fab-overlay-bg` | 操作菜单展开背景遮罩色 |
| `--vp-fab-badge-bg` / `-badge-text` / `-badge-border` | 徽标/红点底色、文字色与外描边色 |
| `--vp-fab-action-bg` / `-border` / `-fg` / `-shadow` | 操作菜单子按钮底色、描边、缺省字色与阴影 |
| `--vp-fab-action-label-bg` / `-label-color` | 操作菜单子项标签胶囊底色与文字色 |
| `--vp-fab-*-dark` | 上述全部悬浮按钮变量的深色模式版本 |

## 回到顶部变量

| 变量 | 用途 |
| --- | --- |
| `--vp-back-top-default-bg` / `-border` / `-color` / `-hover-bg` | 中性表面底色、描边、前景色与按压底色 |
| `--vp-back-top-primary-bg` / `-color` / `-hover-bg` | 品牌实心底色、前景色与按压底色 |
| `--vp-back-top-dark-bg` / `-color` / `-border-dark` | 深墨半透明底色、前景色与深色描边 |
| `--vp-back-top-shadow` | 悬浮阴影 |
| `--vp-back-top-*-dark` | 上述回到顶部变量的深色模式版本 |

## 轮播图变量

| 变量 | 用途 |
| --- | --- |
| `--vp-swiper-bg` / `--vp-swiper-bg-dark` | 视口与卡片默认背景色 |
| `--vp-swiper-empty-color` / `-dark` | 空态与加载失败文案颜色 |
| `--vp-swiper-indicator-color` / `-active-color` | 内部指示器常态与激活色 |
| `--vp-swiper-indicator-outside-color` / `-active-color`（含 `-dark`） | 外部指示器（`outside`）常态与激活色 |
| `--vp-swiper-number-bg` / `-color` | 数字指示器胶囊底色与文字色 |
| `--vp-swiper-badge-bg` / `-color` | 右上角标签胶囊底色与文字色 |
| `--vp-swiper-title-color` | 底部标题文字色 |
| `--vp-swiper-arrow-bg` | 左右切换箭头底色 |

## 图片预览变量

| 变量 | 用途 |
| --- | --- |
| `--vp-image-preview-bg` | 全屏背景遮罩色 |
| `--vp-image-preview-toolbar-bg` | 顶部页码、关闭按钮、标题卡片与底部工具条底色 |
| `--vp-image-preview-control-bg` / `-color` | 按钮次级底色与图标/倍率文字色 |
| `--vp-image-preview-text-color` / `-desc-color` | 标题、页码与说明文案色 |
| `--vp-image-preview-indicator-color` / `-active-color` | 底部圆点指示器常态与激活色 |

## 索引栏变量

| 变量 | 用途 |
| --- | --- |
| `--vp-index-bar-anchor-bg` / `--vp-index-bar-anchor-bg-dark` | 分组锚点标题栏背景色 |
| `--vp-index-bar-anchor-color` / `-dark` | 分组锚点常态文字色 |
| `--vp-index-bar-anchor-active-color` / `-dark` | 分组锚点激活与吸顶文字色 |
| `--vp-index-bar-sticky-bg` / `-border`（含 `-dark`） | 吸顶分组栏底色与底边框色 |
| `--vp-index-bar-sidebar-bg` / `-color`（含 `-dark`） | 右侧索引栏胶囊底色与常态字母色 |
| `--vp-index-bar-active-bg` / `-color`（含 `-dark`） | 右侧激活字母圆点底色与反色文字 |
| `--vp-index-bar-tip-bg` / `-color`（含 `-dark`） | 居中大字母气泡底色与文字色 |
| `--vp-index-bar-side-tip-bg` / `-color`（含 `-dark`） | 侧边跟随水滴气泡底色与文字色 |

## 间距布局变量

| 变量 | 用途 |
| --- | --- |
| `--vp-space-split-color` / `--vp-space-split-color-dark` | 行内分隔符文字颜色 |

## 侧边导航变量

| 变量 | 用途 |
| --- | --- |
| `--vp-sidebar-bg` / `-active-bg` / `-hover-bg`（含 `-dark`） | 未激活轨道底色、激活项表面色与按压态底色 |
| `--vp-sidebar-text-color` / `-active-text-color` / `-disabled-text-color`（含 `-dark`） | 常态、激活态与禁用态文字颜色 |
| `--vp-sidebar-indicator-color` / `-badge-bg`（含 `-dark`） | 左侧激活指示条颜色与右上角徽标底色 |

## 加载更多变量

| 变量 | 用途 |
| --- | --- |
| `--vp-load-more-text-color` / `-action-color` / `-error-color`（含 `-dark`） | 常规文案、`loadmore` 操作文案与 `error` 重试文案颜色 |
| `--vp-load-more-line-color` / `-dot-color`（含 `-dark`） | 两侧分割线与圆点收尾颜色 |

## 警告提示变量

| 变量 | 用途 |
| --- | --- |
| `--vp-alert-{type}-bg` / `-border` / `-text`（含 `-dark`） | `soft` 变体五档语义底色、描边色与标题/操作文字色 |
| `--vp-alert-{type}-solid-bg` / `--vp-alert-solid-text`（含 `-dark`） | `solid` 变体实心底色与反色文字 |
| `--vp-alert-outline-bg` / `--vp-alert-{type}-outline-border` / `--vp-alert-desc-color`（含 `-dark`） | `outline` 变体底色、描边与辅助描述文字色 |

## 分享面板变量

| 变量 | 用途 |
| --- | --- |
| `--vp-share-sheet-bg` / `-title-color` / `-desc-color` / `-divider`（含 `-dark`） | 面板底色、标题、副说明与多行分隔线色 |
| `--vp-share-sheet-icon-bg` / `-name-color` / `-option-desc-color` / `-badge-bg`（含 `-dark`） | 渠道圆形底块、名称、副说明与徽标色 |
| `--vp-share-sheet-gap-bg` / `-cancel-color` / `-cancel-hover-bg`（含 `-dark`） | 取消按钮分隔条、文字与按压底色 |
| `--vp-share-sheet-row-height` / `--vp-share-sheet-row-desc-height` | 单行渠道区高度（默认 `106px`；含副说明行默认 `124px`） |

## 描述列表变量

| 变量 | 用途 |
| --- | --- |
| `--vp-descriptions-bg` / `-card-border` / `-border-color` / `-label-bg`（含 `-dark`） | 容器底色、卡片外框、表格网格线与标签单元格浅底色 |
| `--vp-descriptions-title-color` / `-extra-color` / `-label-color` / `-value-color`（含 `-dark`） | 标题、右侧附加文本、标签与内容文字颜色 |

## 拖拽单元格变量

| 变量 | 用途 |
| --- | --- |
| `--vp-drag-cell-delete-bg` / `--vp-drag-cell-delete-active-bg` | 底部删除栏空闲与激活背景色 |
| `--vp-drag-cell-delete-color` | 底部删除栏文字色 |
| `--vp-drag-cell-*-dark` | 上述全部拖拽单元格变量的深色模式版本 |

## 步骤条变量

| 变量 | 用途 |
| --- | --- |
| `--vp-steps-active-color` / `-active-text-color` / `-active-on-bg` / `-active-ring-bg` | 进行中节点底色、高亮标题色、实心节点反色字与圆点外光晕环底色 |
| `--vp-steps-finish-color` / `-finish-bg` / `-finish-text-color` | 已完成节点描边、浅底与图标/序号色 |
| `--vp-steps-success-color` / `-success-bg` / `-success-text-color` | 成功通过态节点描边、浅底、图标与完成段连线色 |
| `--vp-steps-warning-color` / `-warning-text-color` / `-warning-on-bg` / `-warning-ring-bg` | 告警/退回态节点、标题与光晕色 |
| `--vp-steps-error-color` / `-error-text-color` / `-error-on-bg` / `-error-ring-bg` | 驳回/异常态节点、标题与光晕色 |
| `--vp-steps-line-color` / `-line-active-color` | 未到达与已通过连接线颜色 |
| `--vp-steps-node-bg` / `-wait-border-color` / `-wait-text-color` / `-dot-wait-color` | 待处理节点底色、描边、序号与圆点颜色 |
| `--vp-steps-title-color` / `-wait-title-color` / `-desc-color` / `-desc-active-color` / `-wait-desc-color` / `-time-color` | 标题、描述与时间文本各状态色 |
| `--vp-steps-disabled-color` / `-disabled-bg` / `-disabled-border-color` | 禁用态颜色 |
| `--vp-steps-*-dark` | 上述全部步骤条变量的深色模式版本 |

## 骨架屏变量

| 变量 | 说明 |
| --- | --- |
| `--vp-skeleton-bg` / `--vp-skeleton-bg-dark` | 骨架块背景色 |
| `--vp-skeleton-radius` / `--vp-skeleton-rect-radius` | 文本与矩形/图片骨架圆角 |
| `--vp-skeleton-card-bg` / `-card-border`（含 `-dark`） | `card` 预设卡片底色与边框色 |

## 滑动单元格变量

| 变量 | 说明 |
| --- | --- |
| `--vp-swipe-action-bg` / `--vp-swipe-action-bg-dark` | 主体内容层背景色 |
| `--vp-swipe-action-{type}-bg` / `-bg-dark` | 语义按钮底色（`primary` / `success` / `warning` / `danger` / `info`） |
| `--vp-swipe-action-{type}-color` / `-color-dark` | 语义按钮文字色 |

## 评分变量

| 变量 | 说明 |
| --- | --- |
| `--vp-rate-active-color` / `--vp-rate-active-color-dark` | 字符模式激活色 |
| `--vp-rate-void-color` / `--vp-rate-void-color-dark` | 字符模式未激活色 |
| `--vp-rate-disabled-color` / `--vp-rate-disabled-color-dark` | 禁用态前景色 |
| `--vp-rate-text-color` / `--vp-rate-text-color-dark` | 右侧辅助文案与分数颜色 |

## 验证码输入变量

| 变量 | 说明 |
| --- | --- |
| `--vp-code-input-bg` / `-filled-bg` / `-border-color` | 独立方框底色、浅底填充色与常态边框色 |
| `--vp-code-input-active-color` / `-error-color` / `-cursor-color` | 聚焦态边框色、错误态边框色与光标色 |
| `--vp-code-input-color` / `-disabled-bg` / `-disabled-border` / `-disabled-color` | 格内字符与圆点色、禁用态各色 |
| `--vp-code-input-*-dark` | 上述验证码输入变量的深色模式版本 |

## 手写签名变量

| 变量 | 说明 |
| --- | --- |
| `--vp-signature-bg` / `-border` / `-radius` / `-board-bg` | 签名板容器底色、描边、圆角与画布底色 |
| `--vp-signature-toolbar-bg` / `-divider` / `-placeholder` | 工具栏底色、分隔线与自定义占位文字色 |
| `--vp-signature-active-ring` / `-chip-bg` / `-chip-active-bg` / `-dot-color` | 色板高亮环、笔粗档位底色与圆点色 |
| `--vp-signature-action-bg` / `-action-border` / `-action-color` / `-action-disabled` | 撤销/重做/清空按钮背景、边框与文字色 |
| `--vp-signature-confirm-bg` / `-error-bg` / `-error-text` | 确认按钮背景色与错误层底色/文字色 |
| `--vp-signature-*-dark` | 上述手写签名变量的深色模式版本 |

## 图片裁剪变量

| 变量 | 说明 |
| --- | --- |
| `--vp-image-cropper-bg` | 暗房舞台画布背景色（默认 `#0b0d11`） |
| `--vp-image-cropper-bar-bg` | 顶部栏、底部控制面板与状态浮卡背景色（默认 `#141820`） |
| `--vp-image-cropper-pill-bg` | 尺寸徽标、角度胶囊、比例选项与取消按钮背景色（默认 `#1f2633`） |
| `--vp-image-cropper-mask-color` | 裁剪框外部默认暗色遮罩颜色（默认 `rgba(0, 0, 0, 0.62)`） |
| `--vp-image-cropper-text-color` / `-subtext-color` | 标题/主文案颜色与次级工具文字颜色 |

## 车牌号键盘变量

| 变量 | 说明 |
| --- | --- |
| `--vp-plate-keyboard-bg` / `-header-bg` / `-border-color` / `-shadow` | 键盘底盘背景、顶栏/槽位栏背景、边框与上浮投影 |
| `--vp-plate-keyboard-title-color` / `-clear-color` | 顶栏标题与清空按钮文字颜色 |
| `--vp-plate-keyboard-confirm-bg` / `-confirm-active-bg` / `-confirm-color` | 确认按钮背景、按压态背景与文字颜色 |
| `--vp-plate-keyboard-slot-bg` / `-slot-border` / `-slot-active-bg` / `-slot-active-border` / `-slot-active-color` | 车牌槽位默认态与聚焦态底色、边框及文字颜色 |
| `--vp-plate-keyboard-ev-bg` / `-ev-border` / `-ev-active-border` / `-ev-color` | 新能源第 8 格底色、待机/就绪边框、聚焦边框与文字颜色 |
| `--vp-plate-keyboard-key-bg` / `-key-active-bg` / `-key-muted-bg` / `-key-muted-active-bg` / `-key-color` / `-key-disabled-color` | 普通键与功能键底色、按压色、文字色及禁用文字色 |
| `--vp-plate-keyboard-*-dark` | 上述车牌号键盘变量的深色模式版本 |

## 树形选择器变量

| 变量 | 说明 |
| --- | --- |
| `--vp-tree-select-bg` / `-bg-filled` / `-bg-disabled` | 触发框默认、填充与禁用背景色 |
| `--vp-tree-select-border-color` / `-border-underline` / `-focus-border` / `-border-disabled` | 触发框边框、下划线、展开高亮与禁用边框色 |
| `--vp-tree-select-color` / `-placeholder-color` / `-color-disabled` | 触发框文字、占位符与禁用文字色 |
| `--vp-tree-select-tag-bg` / `-tag-border` / `-tag-color` / `-tag-close-hover-bg` | 多选已选标签背景、边框、文字与关闭按压色 |
| `--vp-tree-select-count-bg` / `-count-disabled-bg` / `-active-color` | 多选折叠 `+N` 徽标底色与主题强调文字色 |
| `--vp-tree-select-popup-bg` / `-body-bg` / `-divider` / `-hover-bg` | 弹层底色、树主体底色、分隔线与按钮按压底色 |
| `--vp-tree-select-title-color` / `-cancel-color` / `-confirm-color` | 弹层顶栏标题、取消与确定文字色 |
| `--vp-tree-select-summary-bg` / `-summary-color` | 弹层已选摘要栏底色与文字色 |
| `--vp-tree-select-*-dark` | 上述树形选择器变量的深色模式版本 |

## 瀑布流变量

| 变量 | 说明 |
| --- | --- |
| `--vp-waterfall-card-bg` / `-card-border` / `-card-hover-bg` / `-card-radius` | 默认内置卡片底色、描边色、按压底色与圆角 |
| `--vp-waterfall-media-bg` | 默认内置卡片图片占位底色 |
| `--vp-waterfall-title-color` / `-desc-color` | 默认内置卡片标题与说明文字色 |
| `--vp-waterfall-empty-color` | 空态提示文字颜色 |
| `--vp-waterfall-skeleton-card-bg` / `-skeleton-bg` | 首屏多列骨架卡片底色与占位块底色 |
| `--vp-waterfall-*-dark` | 上述瀑布流变量的深色模式版本 |

## 宿主工程的深色模式

全部组件均已内置 `@media (prefers-color-scheme: dark)` 样式，但**宿主工程必须完成对应配置，原生导航栏、TabBar、页面底色与媒体查询才会协同生效**。以下配置属于宿主工程职责，组件库插件包不附带这些文件（避免污染使用者工程）。

### 1. 配置 `manifest.json`

按目标平台开启深色模式开关（修改后需重新编译运行）：

```jsonc
// manifest.json
{
	"app": {
		// App 端跟随系统主题：可取 "auto" | "light" | "dark"，默认 "light"
		// 不设为 "auto" 时，App 端 @media (prefers-color-scheme: dark) 默认不触发
		"defaultAppTheme": "auto"
	},
	"web": {
		"darkmode": true
	},
	"mp-weixin": {
		"darkmode": true,
		"themeLocation": "theme.json"
	},
	"mp-alipay": {
		"darkmode": true,
		"themeLocation": "theme.json"
	}
}
```

> 注意：`app` 节点只识别 `defaultAppTheme`；`darkmode` / `themeLocation` 用于 Web 与小程序端。App 端与 Web 端的 `theme.json` 固定读取工程根目录。

### 2. 创建根目录 `theme.json` 并在 `pages.json` 引用

将 `theme.json` 放在**宿主工程根目录**（与 `pages.json` 同级，路径大小写敏感，不能放在 `static/` 下），分别定义 `light` 与 `dark` 两套变量，用于在页面创建第一帧即适配原生导航栏、页面底色与 TabBar，避免切页闪白/闪黑：

```json
// theme.json（宿主工程根目录：仅用于 pages.json 的 @ 引用，uvue 样式不可直接引用）
{
	"light": {
		"navBgColor": "#ffffff",
		"navTxtStyle": "black",
		"bgColor": "#f4f6fa",
		"bgTxtStyle": "dark",
		"tabBgColor": "#ffffff",
		"tabColor": "#64748b",
		"tabSelectedColor": "#2563eb",
		"tabBorderStyle": "black"
	},
	"dark": {
		"navBgColor": "#161b22",
		"navTxtStyle": "white",
		"bgColor": "#0f1216",
		"bgTxtStyle": "light",
		"tabBgColor": "#161b22",
		"tabColor": "#94a3b8",
		"tabSelectedColor": "#5b9bff",
		"tabBorderStyle": "white"
	}
}
```

在 `pages.json` 中通过 `@变量名` 引用（同时避免在单页 `style` 中写死浅色 `backgroundColor`）：

```jsonc
// pages.json
{
	"globalStyle": {
		"navigationBarTextStyle": "@navTxtStyle",
		"navigationBarBackgroundColor": "@navBgColor",
		"backgroundColor": "@bgColor",
		"backgroundTextStyle": "@bgTxtStyle"
	},
	"tabBar": {
		"color": "@tabColor",
		"selectedColor": "@tabSelectedColor",
		"backgroundColor": "@tabBgColor",
		"borderStyle": "@tabBorderStyle",
		"list": [
			// 如需深浅色不同图标，也可在 theme.json 中配置 @iconPath 引用
		]
	}
}
```

### 3. 在 `App.uvue` 与业务页面中适配样式

在 `App.uvue` 中统一声明 `page` 的浅色与深色背景，确保短内容页面与滚动回弹区域底色一致：

```scss
/* App.uvue */
page {
	background-color: #f4f6fa;
}

@media (prefers-color-scheme: dark) {
	page {
		background-color: #0f1216;
	}
}
```

业务页面自身样式直接使用 `@media (prefers-color-scheme: dark)` 覆写颜色即可（与组件库保持一致，零 JS 开销）。

### 4. 运行时切换深色模式（跟随系统 / 浅色 / 深色）

各平台对运行时手动切换的支持存在差异，推荐按平台条件编译处理（完整跨端实现可参考本仓库示例工程的 `utils/demo-theme.ts`）：

- **App 端（蒸汽模式 HBuilderX 5.25+）**：直接调用 `uni.setAppTheme` 即可一站式切换 `theme.json` 导航栏/TabBar 以及全部组件与页面的 `@media (prefers-color-scheme: dark)` 样式，并通过 `uni.onAppThemeChange` 同步业务状态：

```ts
// 切换为 'auto'（跟随系统）| 'light'（浅色）| 'dark'（深色）
uni.setAppTheme({
	theme: 'dark',
	fail: () => {}
})

// 监听实际生效主题变化（回调参数 res.appTheme 为 'light' | 'dark'）
uni.onAppThemeChange((res) => {
	console.log('当前生效主题:', res.appTheme)
})
```

- **Web 端（H5）**：默认随浏览器 `prefers-color-scheme` 自动切换；若需要像本仓库示例站一样支持在页面内手动切换 `auto / light / dark`，可在 `#ifdef WEB` 中动态调整同源样式表的 `CSSMediaRule` 媒体条件（配合 `MutationObserver` 覆盖异步分包样式），并同步调用 `uni.setNavigationBarColor` / `uni.setTabBarStyle` 更新导航栏与 TabBar。
- **小程序端（微信 / 支付宝）**：框架不提供运行时强制覆盖宿主外观的 API，配置 `darkmode: true` 与 `themeLocation: "theme.json"` 后会自动跟随微信/系统外观变化，可通过 `uni.getAppBaseInfo().hostTheme` 与 `uni.onHostThemeChange` 读取当前主题。

### 5. App 蒸汽模式深色适配注意事项

- **按压态 `hover-class` 需独立深色类**：App 蒸汽模式动态挂载 `hover-class` 时不命中 `@media (prefers-color-scheme: dark)` 内的同名覆盖，直接写同一类会导致深色模式按下闪浅色底。应将深色按压类（如 `.entry--hover-dark`）写在顶层且置于 `@media` 块之后，按当前主题动态绑定 `:hover-class="isDark ? 'entry--hover-dark' : 'entry--hover'"`。
- **禁止对 `min-height` 等属性写百分比**：App 端 `min-height` / `max-height` / `min-width` / `max-width` 仅支持 `px`/`rpx`，写 `min-height: 100%` 会直接编译报错；页面铺满底色请交给 `App.uvue` 的 `page` 选择器或 `flex: 1`。
- **异步栏位 API 安全调用**：`uni.setNavigationBarColor` / `uni.setTabBarStyle` / `uni.setTabBarItem` 需在页面栈存在且位于 TabBar 页时调用，并传入 `fail: () => {}` 避免未捕获 Promise 异常。

## 样式实现约定

- 每个组件目录下的 `index.scss` 存放全部样式，组件内通过 `<style lang="scss">@import './index.scss';</style>` 引入。
- 蒸汽模式仅支持 class 选择器，SCSS 嵌套产物统一为独立 class 或复合 class，不使用后代 / 子代选择器。
- 蒸汽模式样式不继承，文字样式全部落在 `<text>` 自身。
- App 平台不支持 `:active` 伪类，点击态统一使用 `hover-class` 实现。
- `gap` 在蒸汽模式 5.33+ 支持；为兼容低版本编译器，组件库内部间距仍统一使用 `margin` / `padding`。
- App 平台不支持伪元素，字体图标一律 unicode 直显；`@font-face` 的 `src` 按平台条件编译区分（App 用本地 ttf、Web 用本地 woff2、小程序用 base64 内嵌）。
- 样式隔离策略 2.0 下，父组件（页面）样式不作用于子组件。需要定制组件根节点时，使用组件开放的外部样式类（`custom-class` 等）或内联 `style`（内联样式不受隔离影响）。
