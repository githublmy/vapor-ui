# vapor-ui

面向 uni-app x **蒸汽（Vapor）模式**的轻量级跨端组件库，支持 App（Android / iOS / HarmonyOS）、Web 与微信小程序，内置深色模式自适应与 easycom 自动注册。

📖 **完整文档与在线预览**：<https://githublmy.github.io/vapor-ui/>

## 核心内容

- **基础组件**：按钮（`vp-button`）、图标（`vp-icon`，内置 599 个字形）、轻提示（`vp-toast`）、模态框（`vp-modal`）、弹出层（`vp-popup`）、动作面板（`vp-action-sheet`）、加载指示器（`vp-loading`）、标签页（`vp-tabs`）、12 分栏布局（`vp-row` / `vp-col`）
- **数据展示**：文本（`vp-text`）、展开更多（`vp-read-more`）、标签（`vp-tag`）、徽标（`vp-badge`）、环形/线性进度条（`vp-circle-progress` / `vp-line-progress`）、卡片（`vp-card`）、单元格与分组（`vp-cell` / `vp-cell-group`）、图片（`vp-image`）、空状态（`vp-empty`）、虚拟列表分页（`vp-page-list`）、虚拟列表树形视图（`vp-tree`）
- **常用表单**：表单校验（`vp-form` / `vp-form-item`）、输入框（`vp-input`）、数字步进器（`vp-number-box`）、文本域（`vp-textarea`）、多选/单选与分组（`vp-checkbox` / `vp-radio`）、开关（`vp-switch`）、搜索框（`vp-search`）、下拉选择（`vp-select`）、滚轮选择器（`vp-picker`）、日期时间选择器（`vp-datetime-picker`）、文件上传（`vp-upload`）
- **工具方法**：链式时间处理（`createDate`）、防抖与节流（`debounce` / `throttle`）、随机 ID（`createId`）、全局轻提示控制器（`toast`）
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
import { createDate, debounce, createPersistedState, createRequest, toast } from '@/uni_modules/vapor-ui/utils'
```

## 许可

MIT
