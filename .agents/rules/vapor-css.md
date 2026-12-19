# 蒸汽模式 CSS 速查

完整属性支持度以 `C:\Users\lumengyu\.agents\knowledges\uni-agent\uni-app-x\docs\css\<属性名>.md` 的兼容性表为准，本文件只列高频易错项。

## 选择器（App 蒸汽模式）
| 写法 | 是否支持 | 替代方案 |
|---|---|---|
| `.class`、`.a, .b`、`.a.b` | 支持 | — |
| `page` | 支持 | 页面根样式用 `page {}` |
| `*`、`tag`、`#id`、`[attr]` | 不支持 | 改用 class |
| `.a .b`、`.a > .b`、`.a + .b`、`.a ~ .b` | 不支持 | BEM：`.a__b` |
| `:active`、`:first-child`、`:nth-child()` | 不支持 | 点击态用 `hover-class`，条件样式用动态 class |
| `::before`、`::after`、`::placeholder` | 不支持 | 图标用 unicode 直显；占位符用 `placeholder-class` |

- 只有 CSS 声明中**最后一个选择器**的变化会触发 DOM 更新。依赖父级 class 切换来改变子元素样式不会生效。
- class 名只允许 `A-Z a-z 0-9 _ -`。

## 样式与布局
- 样式不继承，不支持 `inherit`、`unset`；文字相关样式只能写在 `text`、`button` 上。
- `display` 仅支持 `flex` 和 `none`，默认 `flex`，且 `flex-direction` 默认 `column`。用 flex 时显式写出方向。
- 布局只用 flex 和绝对定位；`z-index` 只在同级兄弟节点之间生效。
- 组件默认样式隔离（2.0）：外部全局/页面同名 class 不影响组件。需要外部控制时用 `defineOptions({ styleIsolation: 'app' | 'app-and-page' })` 或 `externalClasses`。
- 不使用 `scoped`；需要穿透时按 `:deep()` 文档处理。

## 单位
- 仅 `px`、`rpx`、百分比；App 端不支持 `em`、`rem`、`vh`、`vw` 等（`line-height` 支持 `em`）。
- **禁止对仅支持 `<length>` 的属性使用百分比 `%`**（否则 `uni:app-uvue-css` 编译直接报错）：
  - **不支持 `%`**：`min-height`、`max-height`、`min-width`、`max-width`、`font-size`、`line-height`、`letter-spacing`、`border-width`（含四边）、`box-shadow`、`text-shadow`、`text-decoration-thickness`。页面/容器铺满视口请用 `page` 背景色或 `flex: 1`，严禁写 `min-height: 100%` / `max-height: 80%` / `max-width: 90%`。
  - **支持 `%`**：`width`、`height`、`padding*`、`margin*`、`top`/`right`/`bottom`/`left`、`border-radius`（含四角）、`flex-basis`、`transform-origin`（使用 `%` 时需确保父节点有明确尺寸）。
- `linear-gradient` 在 App 端仅支持三参数 `linear-gradient(<direction>, <color-start>, <color-stop>)`，不使用角度值、超过两个色标或百分比位置。
- 无单位长度在 App 按 px 处理，但 Web 视为无效，跨端必须带单位。
- 组件库内部固定尺寸统一 px；仅宽度自适应场景用 rpx 或百分比。

## At-rules 与函数
- `@font-face`：支持，但只认 `font-family` 和 `src`，字体样式写到具体 text 上。
- `@keyframes`：支持。Web 4.0+；App 蒸汽模式 Android / iOS / HarmonyOS 均自 5.31 起支持，可直接使用。旧版本或不支持场景再用 `UniElement.animate` 兜底。
- `@media`：App 仅支持 `prefers-color-scheme`（5.25+）；尺寸适配用 `uni.getWindowInfo` 或 `<match-media>`。
- `@supports` 不支持。
- 函数仅用 `url()`、`rgb()`、`rgba()`、`var()`、`env()`；`calc()` 文档存在但项目约定不使用。
- `input` / `textarea` 不要设置 `box-sizing: border-box`，H5 下可能导致无法聚焦。

## 常见症状对照
| 症状 | 原因 |
|---|---|
| 子元素样式不随父级 class 变化 | 依赖了非末尾选择器或关系选择器 |
| 组件样式被全局 class 覆盖失效 | 样式隔离 2.0 生效，属预期 |
| 文字颜色写在 view 上无效 | 文字样式不继承，需写到 text |
| 动态 class 切换后样式错乱 | 检查是否用了分组/复合之外的选择器 |
| 深色模式按下 `hover-class` 闪浅色底 | App 蒸汽模式 `hover-class` 动态挂载不命中 `@media (prefers-color-scheme: dark)` 内覆盖；需将深色按压类（如 `.xxx--hover-dark`）写在顶层且位于 `@media` 之后，按当前主题动态绑定 `:hover-class` |
