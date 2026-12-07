# 主题定制

全部组件的配色与尺寸均来自单一源 `theme.scss`，各组件通过 `@import '../../theme.scss';` 引入后派生自己的配色 / 尺寸 map，修改 `theme.scss` 即可全局联动。

## 配色

色板参考 uView Pro 的成熟体系，功能色分四档，职责互不重叠：

- **品牌色**（`$vapor-color-*`）：primary `#2979ff` / success `#19be6b` / warning `#ff9900` / danger `#fa3534` / info `#909399`。用于实心底色、描边、loading 指示器。
- **浅色底**（`$vapor-color-*-light`）：用于 soft 变体与朴素标签的底色。
- **按下态**（`$vapor-color-*-active`）：实心按钮按下时的底色。
- **禁用态**（`$vapor-color-*-disabled`）：朴素标签的描边色。
- **文字色**（`$vapor-color-*-text`）：同色相加深到 ≥ 4.5:1——primary `#2563eb` / success `#107a45` / warning `#c2410c` / danger `#d0271f` / info `#6d7077`，用于一切「文字压在背景上」的场景。
- 中性色沿用 uView Pro 的灰阶：文字 `#303133` / `#606266` / `#6d7077`，边框 `#dcdfe6`，分割线 `#e4e7ed`，浅底 `#f3f4f6`。

## 尺寸

`$vapor-size-*` 系列原子 token（高度 / 字号 / 行高 / 圆角 / 内边距），`button` / `tag` / `text` 的尺寸 map 全部由此派生，保证同名档位（`mini` / `small` / `medium` / `large`）跨组件一致。

## 对比度

组件内所有文字 / 文字型图标均按 WCAG 2.x 相对亮度公式验算，浅色与深色模式全部达到 AA（≥ 4.5:1）：

| 场景 | 对比度区间 |
| --- | --- |
| 中性文字（标题 / 正文 / 次要） | 4.96 ~ 17.14:1 |
| 功能色文字（白底：`vapor-text`、朴素 / 虚线 / 文字按钮） | 4.87 ~ 5.40:1 |
| 功能色文字（浅色底：朴素标签、柔和按钮） | 4.51 ~ 4.83:1 |
| 深色模式功能色（深底） | 5.15 ~ 17.14:1 |

唯一低于 WCAG 门槛的是**实心按钮 / 实心标签上的白字**：success `#19be6b` 为 2.44:1、warning `#ff9900` 为 2.14:1，低于 1.4.11 的 3:1 非文本对比度。这两个色值取自 uView Pro，为保持与主流组件库一致的明亮观感而保留，已在 `tools/contrast-check.js` 中登记为**显式例外**（其它任何填充色低于 3:1 仍会阻断）。需要更高对比度时，用 CSS 变量覆盖即可，例如 `--vapor-button-success-bg`、`--vapor-tag-success-solid`。

## 覆盖 CSS 变量

组件内部同时暴露 CSS 变量并提供亮色 fallback，可在使用方覆盖：

```css
.vapor-tag {
	/* 新色板 primary 功能色为 #2563eb，浅底由 mix() 派生 */
	--vapor-tag-primary-bg: #e5ecfd;
	--vapor-tag-primary-text: #2563eb;
}
```

## 按钮变量

| 变量 | 用途 |
| --- | --- |
| `--vapor-button-{type}-bg` / `-bg-dark` | 实心变体底色与边框色 |
| `--vapor-button-{type}-on-bg` / `-on-bg-dark` | 实心变体文字色 |
| `--vapor-button-{type}-border` / `-border-dark` | 朴素 / 虚线变体边框色 |
| `--vapor-button-{type}-fg` / `-fg-dark` | 朴素 / 虚线 / 文字变体文字色 |
| `--vapor-button-{type}-soft-bg` / `-soft-bg-dark` | 柔和变体底色 |
| `--vapor-button-{type}-soft-fg` / `-soft-fg-dark` | 柔和变体文字色 |
| `--vapor-button-plain-bg` / `-plain-bg-dark` | 朴素 / 虚线变体底色 |

`{type}` 取值为 `primary` / `success` / `info` / `warning` / `danger`。

## 文本变量

| 变量 | 用途 |
| --- | --- |
| `--vapor-text-{type}-color` | 文本配色 |
| `--vapor-text-{type}-color-dark` | 深色模式文本配色 |

`{type}` 取值为 `default` / `primary` / `success` / `warning` / `error`。

## 标签变量

| 变量 | 用途 |
| --- | --- |
| `--vapor-tag-{type}-bg` | 朴素风格底色 |
| `--vapor-tag-{type}-border` | 朴素风格边框色 |
| `--vapor-tag-{type}-text` | 朴素风格文字色 |
| `--vapor-tag-{type}-solid` | 实心风格底色与边框色 |
| `--vapor-tag-{type}-on-solid` | 实心风格文字色 |
| `--vapor-tag-{type}-bg-dark` / `-border-dark` / `-text-dark` | 深色模式朴素风格配色 |
| `--vapor-tag-{type}-solid-dark` / `-on-solid-dark` | 深色模式实心风格配色 |

`{type}` 取值为 `primary` / `success` / `warning` / `danger` / `info`。

## 卡片变量

| 变量 | 用途 |
| --- | --- |
| `--vapor-card-bg` | 卡片背景色 |
| `--vapor-card-border-color` | 卡片边框色 |
| `--vapor-card-hover-bg` | 卡片点击态背景色 |
| `--vapor-card-title-color` | 卡片标题文字色 |
| `--vapor-card-subtitle-color` | 卡片副标题文字色 |
| `--vapor-card-divider-color` | 页尾分隔线颜色 |
| `--vapor-card-bg-dark` / `-border-color-dark` / `-hover-bg-dark` | 深色模式配色 |
| `--vapor-card-title-color-dark` / `-subtitle-color-dark` / `-divider-color-dark` | 深色模式文字与分隔线配色 |

## 单元格变量

| 变量 | 用途 |
| --- | --- |
| `--vapor-cell-bg` | 单元格背景色 |
| `--vapor-cell-hover-bg` | 单元格点击态背景色 |
| `--vapor-cell-title-color` | 标题文字色 |
| `--vapor-cell-value-color` | 内容值文字色 |
| `--vapor-cell-label-color` | 说明文字颜色 |
| `--vapor-cell-arrow-color` | 右侧箭头颜色 |
| `--vapor-cell-bg-dark` / `-hover-bg-dark` | 深色模式背景配色 |
| `--vapor-cell-title-color-dark` / `-value-color-dark` / `-label-color-dark` / `-arrow-color-dark` | 深色模式文字配色 |

## 树形视图变量

| 变量 | 说明 |
| --- | --- |
| `--vapor-tree-row-bg` | 节点行背景色 |
| `--vapor-tree-selected-bg` | 单选选中行背景色 |
| `--vapor-tree-primary` | 主题色（复选框选中态等填充） |
| `--vapor-tree-primary-text` | 主题色文字档（命中高亮、清除按钮） |
| `--vapor-tree-label-color` | 节点文字颜色 |
| `--vapor-tree-label-disabled-color` | 禁用节点文字颜色 |
| `--vapor-tree-arrow-color` | 展开箭头颜色 |
| `--vapor-tree-check-border` / `-check-bg` | 复选框描边与底色 |
| `--vapor-tree-check-disabled-bg` / `-check-disabled-border` | 禁用 / 不可选复选框配色 |
| `--vapor-tree-search-bg` / `-search-input-bg` | 搜索栏与输入框底色 |
| `--vapor-tree-loading-track` / `-loading-text-color` | 加载指示器配色 |
| `--vapor-tree-empty-color` | 空态文字颜色 |
| `--vapor-tree-*-dark` | 上述变量的深色模式取值 |

## 图标变量

| 变量 | 说明 |
| --- | --- |
| `--vapor-icon-default-color` | 默认图标颜色 |
| `--vapor-icon-primary-color` | 主题色图标 |
| `--vapor-icon-success-color` | 成功色图标 |
| `--vapor-icon-warning-color` | 警告色图标 |
| `--vapor-icon-danger-color` | 危险色图标 |
| `--vapor-icon-info-color` | 信息色图标 |
| `--vapor-icon-on-bg-color` | 压在品牌色块上的前景色（实心按钮图标、复选框对勾），浅色模式为白色 |
| `--vapor-icon-*-color-dark` | 上述变量的深色模式取值 |

图标默认取各色板的「文字色档」，与页面底色对比度 ≥ 4.5:1（高于 WCAG 1.4.11 对图形内容 3:1 的要求）。

## 输入框变量

`--vapor-input-bg`、`--vapor-input-bg-filled`、`--vapor-input-border-color`、`--vapor-input-border-underline`、`--vapor-input-color`、`--vapor-input-label-color`、`--vapor-input-prefix-color`、`--vapor-input-suffix-color`、`--vapor-input-placeholder-color`、`--vapor-input-clear-hover-bg`，以及深色模式对应的 `-dark` 版本。

## 多选框 / 单选框变量

| 变量 | 说明 |
| --- | --- |
| `--vapor-checkbox-bg` / `-border` | 方框底色与描边色 |
| `--vapor-checkbox-primary` | 选中时的填充色 |
| `--vapor-checkbox-disabled-bg` / `-disabled-border` | 禁用时方框底色与描边色 |
| `--vapor-checkbox-text` / `-text-disabled` | 文案颜色与禁用时文案颜色 |
| `--vapor-checkbox-*-dark` | 上述变量的深色模式取值 |
| `--vapor-radio-bg` / `-border` | 圆环底色与描边色 |
| `--vapor-radio-primary` | 选中时圆环与圆点的颜色（按钮形态为选中段底色） |
| `--vapor-radio-disabled-bg` / `-disabled-border` | 禁用时圆环底色与描边色（按钮形态为禁用段底色与描边色） |
| `--vapor-radio-text` / `-text-disabled` | 文案颜色与禁用时文案颜色 |
| `--vapor-radio-on-text` | 按钮形态选中段上的文案颜色 |
| `--vapor-radio-*-dark` | 上述变量的深色模式取值 |

组容器（`vapor-checkbox-group` / `vapor-radio-group`）只有排列方向与换行；`vapor-radio-group` 在按钮形态（`type="button"`）下同样不垫轨道背景，分段各自保留自带底色与描边。

## 开关变量

| 变量 | 说明 |
| --- | --- |
| `--vapor-switch-off-bg` / `-on-bg` | 关闭 / 开启时轨道底色 |
| `--vapor-switch-disabled-bg` | 禁用时轨道底色 |
| `--vapor-switch-thumb-bg` / `-thumb-disabled-bg` | 滑块底色与禁用时滑块底色 |
| `--vapor-switch-text-on` / `-text-off` | 开启 / 关闭时轨道内文案颜色 |
| `--vapor-switch-*-dark` | 上述变量的深色模式取值 |

## 宿主工程的深色模式

组件已内置 `@media (prefers-color-scheme: dark)` 样式，但**宿主工程需要完成配置，媒体查询才会生效**。以下配置属于宿主工程职责，组件库不附带这些文件（它们会污染使用者的工程）。

App 端只需让应用主题跟随系统：

```jsonc
// manifest.json
{
	"app": {
		"defaultAppTheme": "auto"
	}
}
```

小程序端额外需要 `darkmode` 与 `themeLocation`，并把 `theme.json` 放在**宿主工程根目录**（与 `pages.json` 同级，路径大小写敏感，不能放在 `static/` 下）：

```jsonc
// manifest.json
{
	"mp-weixin": { "darkmode": true, "themeLocation": "theme.json" },
	"mp-alipay": { "darkmode": true, "themeLocation": "theme.json" }
}
```

```jsonc
// pages.json：导航栏与页面背景色改用主题变量
{
	"globalStyle": {
		"navigationBarTextStyle": "@navTxtStyle",
		"navigationBarBackgroundColor": "@navBgColor",
		"backgroundColor": "@bgColor",
		"backgroundTextStyle": "@bgTxtStyle"
	}
}
```

```jsonc
// theme.json（宿主工程根目录）：仅能用于 pages.json 中的 @ 引用
{
	"light": {
		"navBgColor": "#F8F8F8",
		"navTxtStyle": "black",
		"bgColor": "#F8F8F8",
		"bgTxtStyle": "dark"
	},
	"dark": {
		"navBgColor": "#0F1216",
		"navTxtStyle": "white",
		"bgColor": "#0F1216",
		"bgTxtStyle": "light"
	}
}
```

> 注意：uni-app x 的 `app` 节点只识别 `defaultAppTheme`，`darkmode` / `themeLocation` 是小程序端的配置项。App 端与 Web 端的 `theme.json` 固定读取工程根目录。

## 样式实现约定

- 每个组件目录下的 `index.scss` 存放全部样式，组件内通过 `<style lang="scss">@import './index.scss';</style>` 引入。
- 蒸汽模式仅支持 class 选择器，SCSS 嵌套产物统一为独立 class 或复合 class，不使用后代 / 子代选择器。
- 蒸汽模式样式不继承，文字样式全部落在 `<text>` 自身。
- App 平台不支持 `:active` 伪类，点击态统一使用 `hover-class` 实现。
- 蒸汽模式不支持 `gap`，元素间距统一使用 `margin`。
- App 平台不支持伪元素，字体图标一律 unicode 直显；`@font-face` 的 `src` 按平台条件编译区分（App 用本地 ttf、Web 用本地 woff2、小程序用 base64 内嵌）。
- 样式隔离策略 2.0 下，父组件（页面）样式不作用于子组件。需要定制组件根节点时，使用组件开放的外部样式类（`custom-class` 等）或内联 `style`（内联样式不受隔离影响）。
