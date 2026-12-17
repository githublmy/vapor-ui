# 蒸汽模式约束

vapor-ui 面向 uni-app x **蒸汽（Vapor）模式**。生成代码时必须遵守以下限制，否则样式在 App 端会失效或报错。

## 选择器

- 只支持 **class 选择器**。
- 不支持后代选择器 `.parent .child`、子代选择器 `.parent > .child`、标签选择器、ID 选择器、属性选择器。
- 需要提高权重时不能用嵌套，改用复合 class（如 `.vp-button--solid.vp-button--primary`）或内联 `style`。

## 样式继承

- 样式**不继承**。给 `view` 设置 `color` / `font-size`，子节点 `text` 不会继承。
- 文字样式必须写在 `<text>` 自身，或使用组件提供的 `custom*Class`。

## 布局

- **`gap` 在蒸汽模式 5.33+ 支持**。需兼容低版本时用子项 `margin`。
- App 端绝对定位不可靠，避免依赖 `position: absolute` 做关键布局。
- 组件内部已按此约束实现；业务页面同样适用。

## 点击态

- App 平台不支持 `:active` 伪类。
- 点击态统一用 `hover-class`（组件已封装，业务里自定义点击态也用 `hover-class`）。

## 伪元素与字体图标

- App 平台不支持 `::before` / `::after`。
- 图标统一用 `vp-icon`，不要用 iconfont 的 Font Class 写法或伪元素。
- 组件内字体图标以 unicode 直显；`@font-face` 的 `src` 按平台条件编译。

## 样式隔离

- 样式隔离策略 2.0：父组件（页面）样式不作用于子组件。
- 定制组件根节点用 `custom-class` 或组件提供的 `customXxxClass`。
- 内联 `style` 不受隔离影响，可用于一次性覆盖。

## 单位

- 尺寸属性：数字按 px；字符串带单位原样透传给 CSS。
- 支持 `px` / `%` / `rpx`（App 实测）。`em` / `rem` 在 App 端未验证。
- `750rpx` 等于屏幕宽度。

## 组件使用

- 组件名统一 `vp-*`，easycom 自动注册，不要手写 import 与注册。
- 数值型属性用 `:` 绑定：`:maxlength="20"`，不要写 `maxlength="20"`。
- 不要自造不存在的组件或属性；先查 `references/components.md`。

## 平台与基座

- 输入类组件（`vp-input`、`vp-textarea`、`vp-tree` 的搜索框）基于内置 `input` / `textarea`，App 端依赖 `uni-form` 模块。
- 若提示「uni-form 模块不存在」，需重新制作包含该模块的自定义调试基座。
- `vp-tree` 基于内置 `list-view` / `list-item`，支持 App / Web / 微信小程序。
- `vp-page-list` 基于内置 `list-view` / `list-item`，支持 App / Web / 微信小程序（微信小程序端 `list-view` 不触发 `@refresherpulling`）；`list-view` 在 App 端不支持 `padding`，`list-item` 不支持 `margin` / `position`，左右留白加在 `list-item` 内部元素上；页面根节点需有确定高度，组件靠 `flex: 1` 撑满。
