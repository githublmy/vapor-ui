# 快速开始

面向 uni-app x **蒸汽（Vapor）模式**的组件库。仓库包含两部分：

- **宿主工程**（仓库根目录）：可直接用 HBuilderX 打开运行，演示全部组件用法。
- **插件包**（`uni_modules/vapor-ui/`）：可独立发布的 uni_modules 组件库。

## 环境要求

- HBuilderX 5.38+
- uni-app x 蒸汽模式（`manifest.json` 中 `uni-app-x.vapor = true`）

## 安装

将 `uni_modules/vapor-ui` 目录复制到项目的 `uni_modules/` 下，或在插件市场搜索安装。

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

## 组件清单

| 组件 | 说明 |
| --- | --- |
| [vp-button](/components/button) | 按钮，5 档语义色 × 5 种变体 × 4 档尺寸，支持图标 |
| [vp-text](/components/text) | 文本，5 档语义色 × 5 档字号，支持装饰线 / 超行省略 / 前后缀 |
| [vp-tag](/components/tag) | 标签，朴素与实心两种风格，支持胶囊圆角 |
| [vp-badge](/components/badge) | 徽标，数字 / 文字 / 圆点角标，支持最大值截断与包裹内容 |
| [vp-card](/components/card) | 卡片，标题 / 副标题 / 边框 / 阴影 / 点击态，三个插槽 |
| [vp-row / vp-col](/components/layout) | 布局，12 分栏 / 间隔 / 偏移 / 水平与垂直对齐 |
| [vp-cell](/components/cell) | 单元格，标题 / 内容值 / 说明 / 跳转箭头，三个具名插槽 |
| [vp-tree](/components/tree) | 树形视图，展开收起 / 单选 / 复选多选半选 / 搜索 / 虚拟列表 |
| [vp-page-list](/components/page-list) | 分页列表，下拉刷新 / 上滑加载 / 失败重试 / 空态 / 回到顶部 / 虚拟列表 |
| [vp-form](/components/form) | 表单容器与表单项：字段收集 / 规则校验 / 错误提示 / 标签布局 |
| [vp-input](/components/input) | 输入框，标签 / 前后缀 / 密码切换 / 清除 / 3 外观 × 4 尺寸 |
| [vp-textarea](/components/textarea) | 文本域，多行输入 / 字数统计 / 长度限制 / 自动增高 / 3 外观 × 4 尺寸 |
| [vp-checkbox](/components/checkbox) | 多选框，方形 / 圆形 / 组内多选值数组 / 禁用 / 4 尺寸 |
| [vp-radio](/components/radio) | 单选框，组内单选单值 / 禁用 / 4 尺寸 / 按钮形态 |
| [vp-switch](/components/switch) | 开关，两项状态切换 / 轨道内文案 / 4 尺寸 / 颜色定制 |
| [vp-icon](/components/icon) | 图标，内置 599 个 iconfont 字形，6 档语义色 |

## 运行演示

1. 用 HBuilderX 打开仓库根目录。
2. 「运行 → 运行到浏览器」可在 Web 端快速预览；「运行到手机或模拟器」可验证 App 端。
3. 首页可进入各组件的演示页。

> `vp-tree` 的搜索示例、`vp-input` 与 `vp-textarea` 用到内置 `input` / `textarea`（App 端属 `uni-form` 模块）。App 端若报「uni-form 模块不存在，请重新打自定义基座」，需重新制作包含该模块的自定义调试基座；不开启相关功能时组件不渲染 `input` / `textarea`，不依赖该模块。

## 许可

[MIT](https://github.com/githublmy/vapor-ui/blob/main/LICENSE)
