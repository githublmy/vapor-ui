# 主题定制

全部配色与尺寸来自单一源 `uni_modules/vapor-ui/theme.scss`，各组件 `@import` 后派生自己的 map。改 `theme.scss` 全局联动；业务侧优先覆盖 CSS 变量。

## 色板

| 语义 | 品牌色 | 文字色（≥ 4.5:1） |
| --- | --- | --- |
| primary | `#2979ff` | `#2563eb` |
| success | `#19be6b` | `#107a45` |
| warning | `#ff9900` | `#c2410c` |
| danger | `#fa3534` | `#d0271f` |
| info | `#909399` | `#6d7077` |

中性色：文字 `#303133` / `#606266` / `#6d7077`，边框 `#dcdfe6`，分割线 `#e4e7ed`，浅底 `#f3f4f6`。

尺寸 token：`$vapor-size-*` 派生 `mini` / `small` / `medium` / `large`，跨组件同名档位一致。

## 覆盖 CSS 变量

变量定义在组件根 class 上，业务侧同名覆盖即可：

```css
.vapor-tag {
  --vapor-tag-primary-bg: #e5ecfd;
  --vapor-tag-primary-text: #2563eb;
}
```

深色模式变量统一加 `-dark` 后缀，组件已内置 `@media (prefers-color-scheme: dark)`。

## 按钮

`--vapor-button-{type}-bg` / `-bg-dark`、`-on-bg` / `-on-bg-dark`、`-border` / `-border-dark`、`-fg` / `-fg-dark`、`-soft-bg` / `-soft-bg-dark`、`-soft-fg` / `-soft-fg-dark`、`--vapor-button-plain-bg` / `-plain-bg-dark`。

`{type}`：`primary` / `success` / `info` / `warning` / `danger`。

> 直接给 `customClass` 写 `background-color` 会被复合类压过，改色请覆盖上面的变量。

## 文本

`--vapor-text-{type}-color`、`--vapor-text-{type}-color-dark`。

`{type}`：`default` / `primary` / `success` / `warning` / `error`。

## 标签

`--vapor-tag-{type}-bg`、`-border`、`-text`、`-solid`、`-on-solid`，以及对应 `-dark` 版本。

`{type}`：`primary` / `success` / `warning` / `danger` / `info`。

## 卡片

`--vapor-card-bg`、`-border-color`、`-hover-bg`、`-title-color`、`-subtitle-color`、`-divider-color`，以及 `-dark` 版本。

## 单元格

`--vapor-cell-bg`、`-hover-bg`、`-title-color`、`-value-color`、`-label-color`、`-arrow-color`，以及 `-dark` 版本。

## 输入框

`--vapor-input-bg`、`-bg-filled`、`-border-color`、`-border-underline`、`-color`、`-label-color`、`-prefix-color`、`-suffix-color`、`-placeholder-color`、`-clear-hover-bg`，以及 `-dark` 版本。

## 多选框 / 单选框

多选：`--vapor-checkbox-bg`、`-border`、`-primary`、`-disabled-bg`、`-disabled-border`、`-text`、`-text-disabled`，以及 `-dark`。

单选：`--vapor-radio-bg`、`-border`、`-primary`、`-disabled-bg`、`-disabled-border`、`-text`、`-text-disabled`、`-on-text`（按钮形态选中文字），以及 `-dark`。

## 开关

`--vapor-switch-off-bg`、`-on-bg`、`-disabled-bg`、`-thumb-bg`、`-thumb-disabled-bg`、`-text-on`、`-text-off`，以及 `-dark`。

## 树形视图

`--vapor-tree-row-bg`、`-selected-bg`、`-primary`、`-primary-text`、`-label-color`、`-label-disabled-color`、`-arrow-color`、`-check-border`、`-check-bg`、`-check-disabled-bg`、`-check-disabled-border`、`-search-bg`、`-search-input-bg`、`-loading-track`、`-loading-text-color`、`-empty-color`，以及 `-dark`。

## 图标

`--vapor-icon-{default|primary|success|warning|danger|info}-color`、`--vapor-icon-on-bg-color`，以及 `-dark` 版本。

## 宿主深色模式配置

组件内置深色样式，但宿主需开启媒体查询才会生效。

App（`manifest.json`）：

```jsonc
{ "app": { "defaultAppTheme": "auto" } }
```

小程序（`manifest.json`）：

```jsonc
{
  "mp-weixin": { "darkmode": true, "themeLocation": "theme.json" },
  "mp-alipay": { "darkmode": true, "themeLocation": "theme.json" }
}
```

`theme.json` 放宿主工程根目录（与 `pages.json` 同级，大小写敏感），`pages.json` 用 `@navBgColor` 等引用。

> App 端 `app` 节点只识别 `defaultAppTheme`；`darkmode` / `themeLocation` 是小程序配置。
