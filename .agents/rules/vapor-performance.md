---
description: uni-app x（蒸汽模式）App 性能优化与 flatten 拍平开发规范，源自官方 performance.html 文档
---

# uni-app x 性能优化规则（蒸汽模式优先）

> 源自官方文档：[uni-app x 的 App 性能优化](https://doc.dcloud.net.cn/uni-app-x/performance.html) 与 [拍平（flatten）限制说明](https://doc.dcloud.net.cn/uni-app-x/component/common.html#flatten)，适用于本仓库 `vapor-ui` 组件库及页面开发。

## 1. 控制 DOM 数量、嵌套层数与 `flatten` 拍平

- **严控 DOM 放大器**：网格、日历、长列表项等高频重复结构尽量压扁嵌套层级，避免无意义包裹 `<view>`，列表项优先使用内置组件与字体图标，避免层层封装的自定义组件。
- **蒸汽模式优先使用 `flatten` 拍平**：对大批量 `view`、`text`、`image`（如日历 35–42 格、星期栏、速选网格）加 `flatten`，将子节点直接绘制到父容器上，减少原生视图数量并兼顾 Web / 小程序跨端（Web 与小程序自动忽略 `flatten`）。
- **`flatten` 必守限制**：
  - `flatten` 是初始化属性，不支持动态修改；拍平后无法获取底层原生 view 对象。
  - 拍平节点**不支持事件（`@click`/`@touch`）、`hover-class`、`user-select` 与 `takeSnapshot`**。高频点击网格（如日历、色板、速选盘）统一采用**外层单容器 `@click` + `getBoundingClientRectAsync()` 坐标反算**（小程序端配合唯一 `id`）。
  - 拍平节点不支持 `z-index`、`background-image`、`background-clip`、`pointer-events`、`position: fixed` 与渲染属性类 `transition`；且 App 端拍平节点内使用 `position: absolute` 可能出现层叠倒置。需要前景/背景分层（如日历背景月份水印）时，将背景层与拍平网格容器拆为同级非拍平兄弟节点用 `z-index` 分层，网格内部继续全量 `flatten`。
  - **鸿蒙平台相邻拍平原则**：仅当存在**至少两个相邻节点（兄弟或直接父子）同时拍平**时才能提升性能，孤立单节点（如按钮内唯一 `<text>`）不要加 `flatten`。
- **默认隐藏弹层懒挂载**：弹窗、抽屉等默认关闭的重组件在未打开时不预渲染内部面板，打开时挂载、关闭动画结束（`@closed`）后回收，避免拖慢页面入场动画。
- **内置组件性能与兼容约束**：`<swiper-item>` 在蒸汽模式下固定为 `position: absolute`，切勿覆盖其 `position`；`<scroll-view>` 横向滚动使用 `direction="horizontal"`，不使用已废弃的 `scroll-x`。

## 2. 优化排版效率

- 优先缩减 DOM 数量与嵌套深度。
- 为容器、图片及高频重复的 `<text>` **指定明确的宽高与主轴尺寸**（如显式 `height` / `line-height`），减少文字测量与由子节点反推父容器尺寸的递归排版。
- CSS 单位排版性能：**`px > rpx > %`**；使用百分比时确保父节点已有明确宽高，不依赖子节点撑开。

## 3. 控制 Vue 响应式更新范围

- **将高频小状态与大结构解耦**：避免把频繁变化的单点状态（如当前选中日期 `selectedKey`、激活索引）放进大型网格/列表 `computed` 依赖中导致整批对象重建；大结构只计算静态骨架，选中态按细粒度绑定到具体节点。
- 列表中存在高频独立交互（如单条收藏/勾选状态）时，尽量收敛更新粒度或拆为最小独立单元，避免牵连整列表重绘。

## 4. 长列表规范

- **蒸汽模式**：直接使用内置 `list-view` / `waterflow`（已内置 DOM 与实例全面复用），无需手写虚拟列表或分批加载；保持 `list-item` 与 `list-view` 同文件且第一组 `v-for` 带 `:key`。
- **VDOM 模式**：常规分页使用 `list-view` / `waterflow`；本地一次性加载海量数据时考虑 `uni-recycle-view` 或闲时分批加载（滚动与下拉刷新期间暂停分批）。

## 5. 动画与手势联动

- 固定动效使用 CSS `transition` / `@keyframes`（蒸汽模式 5.31+）或 `animation-view`；可编程与跟手动效使用 `UniElement.animate` 或 `requestAnimationFrame`。
- `touch` / `scroll` 高频位移必须使用 **`transform`**（严禁修改 `left`/`top`/`width`/`height` 触发每帧重排），并通过 `ref`/`id` 直接操作元素 API，跳过 Vue 模板响应链路以稳定在 16ms 帧预算内。
- 折叠展开等会改变下方大量兄弟节点位置的场景，避免对高度做逐帧动画，改为直接切换高度 + 子内容做淡入/位移过渡，使下方元素只重排一次。

## 6. 避免阻塞 UI 主线程

- uni-app x 脚本默认运行在 UI 主线程，`onLoad` 与页面入场动画并发执行：
  - 联网请求与图片加载在独立线程执行，适合放 `onLoad`；
  - 耗时初始化逻辑延后到 `onReady`，避免卡顿转场动画；
  - CPU 密集型计算使用 `Worker` 异步处理。

## 7. 构建配置与性能验收

- **Android `.so` 库压缩权衡**：`manifest.json` 中 Android 蒸汽模式默认压缩 `.so` 库以减小包体积但会降低性能，对性能敏感的正式包可配置为不压缩。
- **禁止用调试基座评判性能**：HBuilderX 真机调试包含热更新与 sourcemap，耗时与帧率数据一律在 **release 正式包** 上采集验收。

## 资料索引

- 官方性能优化文档：`https://doc.dcloud.net.cn/uni-app-x/performance.html`
- 本地知识库：`C:\Users\lumengyu\.agents\knowledges\uni-agent\uni-app-x\docs\performance.md`
- 拍平限制说明：`C:\Users\lumengyu\.agents\knowledges\uni-agent\uni-app-x\docs\component\common.md`（`#flatten`）
