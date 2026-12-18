# 蒸汽模式（Vapor）项目规则

## 项目前提
- 本项目是 uni-app x 蒸汽模式项目：`manifest.json` 的 `uni-app-x` 节点应包含布尔值 `"vapor": true` 和字符串 `"styleIsolationVersion": "2"`。
- 视图层（template/style）编译为字节码或机器码；逻辑层（script）运行在 JavaScript 引擎，不再按 UTS 编译（UTS 插件除外）。
- 编译到 Web / 小程序时自动以 VDOM 模式运行，不要为此写端差异分支；确需区分插件双模式时用 `#ifdef VUE3-VAPOR`。
- 版本要求：HBuilderX 5.0+（鸿蒙）、5.11+（iOS）、5.21+（Android）；最低系统 Android 6.0+（target 36）、iOS 15+、鸿蒙 API 20+。

## Vue 语法
- 仅使用组合式 API（`<script setup>`），禁止选项式 API。
- 不支持 mixin，复用逻辑抽成 composable 函数。
- 不要为了兼容擅自新增 `lang="uts"` 或批量删除类型；页面/组件脚本本就按 JS 运行。
- 响应式统一使用 `ref`，不使用 `reactive`。

## CSS
- 运行时不支持复杂关系选择器（后代、子代、相邻、兄弟等），只支持简单 class 选择器和分组选择器。
- 层级关系用 BEM 类名表达：`.parent__child`，不要写 `.parent .child`。
- scss 为编译时方案，可正常使用；样式统一 scss，写在页面/组件内，非必要不新增全局样式。
- 样式隔离仅支持 2.0：组件默认 `isolated`，外部同名 class 不生效；需要被外部影响时在 `defineOptions` 中设置 `styleIsolation` 为 `app` 或 `app-and-page`。
- 保持既有 ucss 约束：仅 flex 与绝对定位；文字样式只写在 `text`/`button`；`z-index` 仅同级生效；长度仅 px/rpx/%；不用伪类与伪元素。
- `@keyframes` 可直接使用：Web 4.0+，App 蒸汽模式 Android / iOS / HarmonyOS 均自 5.31 起支持。
- `@media` 在 App 蒸汽模式仅支持 `prefers-color-scheme`（5.25+），尺寸适配仍用 `uni.getWindowInfo`。

## 组件
- 不支持 UTS 兼容模式组件，只支持标准模式组件（native-view 方式）。
- 布尔属性默认值规范化：`scroll-view`、`swiper` 等部分组件布尔属性默认值由 true 改为 false，依赖默认值时必须显式传值。
- `list-view` 复用：`list-item` 的 `v-for` 必须带 `:key`；`list-item` 与 `list-view` 必须写在同一个 uvue 文件内（不要把 list-item 包成组件）；一个 `list-view` 下只有第一个带 `:key` 的 `v-for` 可复用，其余会被编译为 view。
- `list-view` 已内置实例/DOM 全面复用，不要再手写复用长列表或分批加载。
- `swiper`：可用 `indicator-class`、`indicator-active-class`、`<template v-slot:indicator>`、3D 轮播；`swiper-item` 的 position 固定为 absolute；默认高度 150px，按内容撑开用 `auto-height`。
- `view`、`text`、`image` 支持 flatten 拍平；绘制线条、文字优先用拍平的 view/text，而不是 Drawable。

## 原生能力
- uvue 页面中不能直接调用 Android/iOS 原生 API（UTSAndroid、UTSiOS 在蒸汽模式页面中不可用），需收敛到 UTS 插件，并保持原接口与业务行为。
- UTS 插件仍可操作 UI；高频跨语言数据（如蓝牙）优先用 ArrayBuffer 共享内存。
- 平台专用代码必须用条件编译包裹，不要把一个平台的规则推广到其他平台。

## 验证
- 蒸汽模式不加载 `uniappx-syntax-checker` 静态语法检查，改完代码直接依赖真实编译验证。
- 编译通过不等于运行通过：需启动到目标平台，验证首屏、路由、返回、控制台与关键交互。
- 性能只在 release 包上测；debug 运行明显偏慢，不要用 debug 数据下结论。
- Vapor DevTools 仅支持 `app-android`、`app-ios`、`app-harmony`，需 HBuilderX 5.31+；iOS 真机要求与电脑同一局域网。

## 资料索引
- 总览：`C:\Users\lumengyu\.agents\knowledges\uni-agent\uni-app-x\docs\app-vapor.md`
- 性能优化：`.trae/rules/vapor-performance.md`（源自 `https://doc.dcloud.net.cn/uni-app-x/performance.html`）
- 选择器与样式隔离：同目录 `docs/css/common/selector.md`、`docs/css/common/style-isolation.md`
- 迁移：`C:\Users\lumengyu\.trae-cn\skills\migrate-uniappx-vdom-to-vapor\SKILL.md`
- DevTools：`C:\Users\lumengyu\.trae-cn\skills\uniappx-vapor-devtools\SKILL.md`
- 公开知识库：`https://gitcode.com/dcloud/uni-agent-knowledges.git`
