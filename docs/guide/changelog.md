# 更新日志

## 1.55.3 (2027-01-02)

- **修复 `vp-pagination` 分页器**：
  - 总页数缩小导致当前页越界时，自动将钳制后的页码通过 `update:modelValue` 回写给 `v-model`，避免显示页码与绑定值不一致。
  - 页码列表改用稳定 key 渲染，翻页时节点复用更准确。

## 1.55.2 (2027-01-02)

- **文档站新增国内访问地址**：
  - 新增国内访问地址 `https://vaporui.top/`，国内网络访问更快；原 GitHub Pages 地址保留作为备用。
  - 插件说明中的文档入口同步更新并放大显示。

## 1.55.1 (2027-01-02)

- **增强 `vp-page-list` 触底事件能力**：
  - 对外暴露 `@scrolltolower`（`UniScrollToLowerEvent`）事件，受 `lowerThreshold` 阈值控制，在常规 `:request` 分页、`list-only` 纯列表与受控 `:list` 模式及任意加载状态下滚动触底均原样透传。
  - 常规分页处于可加载状态（`more`）且未在刷新中滚动触底时，先派发 `@scrolltolower` 再执行内部自动翻页与 `@load-more`，支持游标分页、外部自管数据增量加载、完读埋点与触底交互联动等场景。

## 1.55.0 (2027-01-01)

- **新增 `vp-code` 验证码倒计时组件**：
  - 内置待获取 / 发送中 / 倒计时 / 重新获取四态自动流转，支持 `text` / `plain` / `soft` / `solid` 四种外观、五档语义色、四档尺寸、胶囊圆角与撑满宽度，`showDivider` 可直接嵌入 `vp-input` 后缀。
  - 支持同步 / 异步 `beforeSend` 前置拦截（返回 `false` 或 reject 取消倒计时，执行期间展示发送中并锁定重复点击）、`keepRunning` + `uniqueKey` 切页与刷新后恢复倒计时、`autoStart=false` 手动启动，以及 `{seconds}` / `X` 文案占位符与默认作用域插槽。
  - 提供 `start()` / `pause()` / `resume()` / `reset()` / `getRemain()` / `getCanGetCode()` / `getStatus()` 实例方法，新增 `code` 中英文词条与 `--vp-code-*`（含 `-dark`）主题变量。
- **新增 `vp-slide-verify` 滑动验证组件**：
  - 提供拼图滑块（`puzzle`）与滑动解锁条（`bar`）双模式，支持内嵌与居中弹窗（`popup` + `v-model:show`）双形态，弹窗通过后可自动关闭。
  - 内置 6 套零依赖 Canvas 2D 矢量场景底图，支持 `image` / `images` 业务图片与服务端「带缺口底图 + 拼图块」双图接入；拖拽期间采集耗时、轨迹与 Y 轴方差。
  - 支持 `tolerance` 像素容差、`checkTrail` 防瞬移检查、同步 / 异步 `verify` 服务端校验、失败抖动回弹与自动刷新，环境缺少 `canvas` 模块时降级为纯视图拼图。
  - 提供 `reset()` / `refresh()` / `open()` / `close()` / `getVerified()` / `getStatus()` 实例方法，新增 `slideVerify` 中英文词条与 `--vp-slide-verify-*`（含 `-dark`）主题变量。
- **新增 `vp-captcha` 图形验证码组件**：
  - 基于 Canvas 2D 本地生成字母数字字符与加 / 减 / 乘算术题验证码，默认剔除 `0/O/o/1/I/l` 易混淆字符，字符带随机旋转、贝塞尔干扰线与噪点，浅深色自动重绘。
  - 支持 `length` / `charType` / `charset` 字符集、`easy` / `medium` / `hard` 干扰难度、三档尺寸（高度对齐 `vp-input`）、点击防抖刷新、`expireSeconds` 自动过期遮罩与服务端图片模式（`src`）。
  - 提供 `refresh()` / `validate()` / `getCode()` / `getDisplayText()` / `toDataURL()` 实例方法，新增 `captcha` 中英文词条与 `--vp-captcha-*`（含 `-dark`）主题变量。

## 1.54.0 (2027-01-01)

- **新增 `vp-waterfall` 瀑布流组件**：
  - 支持 `1 ~ 6` 列与基于 `minColumnWidth` / `maxColumns` 的响应式自适应列数（窗口尺寸变化自动重排并派发 `column-change`），支持 `columnGap`、`rowGap` 与单值 / `[上下, 左右]` 外容器 `padding`。
  - 提供 `auto`（智能最短列：具备 `estimateHeight`、`width` + `height`、`aspectRatio` 或显式 `height` 时叠加 `extraHeight` 零闪烁同步入列，缺失高度提示时自动回退实测列高队列）、`measure`（始终测量各列真实渲染高度逐项补短，支持 `addTime` 节流）与 `order`（顺序轮询）三种排布策略，并支持 `minImageHeight` / `maxImageHeight` 媒体高度钳制。
  - 原生识别分页尾部追加、原位对象更新与单项保序删除，避免翻页跳列与点赞/删除触发整页闪烁；默认作用域插槽透传 `{ item, index, column, columnIndex, columnWidth, imageHeight, itemKey }`，未传默认插槽时开箱渲染内置图文卡片（支持 `cardRadius` / `cardBorder` / `cardShadow` / `imageMode`）。
  - 内置首屏多列交错骨架占位（`loading` / `skeletonCount`）、空态、`#header` / `#footer` / `#empty` / `#loading` 插槽、`loadStatus` 底部加载条集成与 `safeAreaInsetBottom` 安全区适配；暴露 `relayout()` / `clear()` / `remove()` / `measure()` / `getColumns()` / `getColumnHeights()` 实例方法，并新增 `waterfall` 中英文词条与 `--vp-waterfall-*`（含 `-dark`）主题变量。

## 1.53.0 (2027-01-01)

- **增强 `vp-table` 单元格多行自动换行与冻结列动态行高对齐**：
  - 新增表级 `ellipsis` 属性（默认 `false`，默认允许单元格多行自动换行；设为 `true` 可一键开启全表单行省略），单列仍可通过 `columns[i].ellipsis` 单独覆写单行省略或自动换行；换行单元格支持无空格长串（订单号、URL 等）断行并保留显式 `\n` 换行符。
  - 解除左右冻结列（`fixed: 'left' | 'right'`）的强制单行限制，普通表、吸顶限高表（`maxHeight`）与树形表开启换行时自动按批测量左固定区、中间滚动区与右固定区的每行自然高度并按三区最大值逐行齐平，在排序、树节点展开/收起、数据更新或容器宽度变化时自动重算；虚拟滚动与 `spanMethod` 表体合并层仍保持单行定高。
  - `scrollToRow()` 与 `refreshLayout()` 同步适配动态行高，吸顶限高模式在数据总高小于 `maxHeight` 时自动收紧视口高度。

## 1.52.0 (2027-01-01)

- **新增 `vp-tree-select` 树形选择器组件**：
  - 由 `vp-tree` 与 `vp-popup` 组合封装，同时支持内置表单触发框（对齐 `vp-input` / `vp-select` 的四档尺寸与四种外观变体）和受控弹窗（`showTrigger="false"` + `v-model:show`）双形态，支持 `bottom` / `right` / `left` / `center` 弹层方向（左右抽屉内树区自动铺满高度）以及 `#trigger`、`#header`、`#footer` 作用域插槽。
  - 支持单选与多选（含半选态、父子不联动 `checkStrictly`、仅选叶子节点 `selectableType="leaf"` 与单选点击即关 `closeOnSelect`），完整透传自定义字段映射 `treeProps`、关键字搜索高亮 `searchable`、加载态、默认展开层级与受控 `v-model:expandedKeys`，打开弹层时默认自动展开已选节点的祖先分支（`autoExpandSelected`）。
  - 支持多选触发框可移除标签（移除时按树联动规则自动重算父子勾选态避免残留脏父 key）、`collapseCount` 超出折叠 `+N`、`showCheckedStrategy`（`all` / `parent` / `leaf`）回显策略、`showPath` + `pathSeparator` 完整层级路径展示，以及弹层已选摘要与一键展开/收起/清空快捷操作栏。
  - 自动联动 `vp-form-item` 表单校验，提供 `open()` / `close()` / `clear()` / `expandAll()` / `collapseAll()` / `getSelectedNode()` / `getSelectedNodes()` / `getIndeterminateKeys()` / `getIndeterminateNodes()` 实例方法，新增 `treeSelect` 中英文语言包词条与 `--vp-tree-select-*`（含 `-dark`）主题变量。
- **统一输入与选择类组件清除图标风格**：将 `vp-input`、`vp-search`、`vp-select`（触发框与搜索栏）与 `vp-tree-select` 的清除图标统一为线框圆形 `close-circle`。

## 1.51.0 (2027-01-01)

- **增强 `vp-table` 表体合并单元格**：
  - 新增 `spanMethod` 属性（`({ row, rowIndex, column, colIndex }) => { rowSpan, colSpan } | [rowSpan, colSpan] | number`），按合并矩阵渲染跨行 / 跨列单元格，跨行列数按剩余行列与所属分区自动截断。
  - 新增 `summarySpanMethod` 支持合计行合并；兼容冻结列、横纵滚动、虚拟滚动、行选择列、序号列、`#cell` 插槽与行 / 单元格点击事件；暂不支持与 `tree`、`expandable` 同时使用。

## 1.50.0 (2027-01-01)

- **增强 `vp-table` 表头横向合并（`colSpan`）**：
  - 列配置新增 `colSpan`，在合并起点列上设置后自动合并其后相邻列的表头，合并格宽度取被合并列宽累加，被覆盖列不再单独渲染表头；合并格的标题、对齐、排序与 `#header` 插槽沿用起点列配置。
  - 合并仅在左侧冻结、中间滚动、右侧冻结各自所属分区内生效，跨分区时自动截断到分区末尾；表体仍按原列逐格渲染，`cell-click` 坐标反算不受影响。

## 1.49.0 (2026-12-31)

- **增强 `vp-datetime-picker` 秒列选择能力（对齐 `vp-calendar-datetime`）**：
  - 新增 `showSecond`（默认关闭保持既有用法不变）、`minSecond`、`maxSecond` 与 `secondStep` 属性，在 `datetime` 与 `time` 模式下支持 6 列 / 3 列秒级滚轮选择，开启后默认格式自动切换为 `YYYY-MM-DD HH:mm:ss` / `HH:mm:ss`，`DatetimeParts` 统一包含 `second` 字段（未开启时自动归 `0`）。
  - 完善精确到秒的边界解析（`maxDate` 省略秒自动补齐 `:59`）、分/秒步长级联进位与越界级联钳制，并补充 `datetimePicker.second` 中英文词条。
- **增强 `vp-upload` 文件校验钩子与自定义上传器**：
  - 新增 `maxSize` 单文件大小限制（配 `oversize` 事件）、支持同步/异步的 `beforeRead`（入列前校验或替换压缩后文件项）、`beforeUpload`（上传前校验或按文件动态覆盖 `action` / `header` / `formData` / `timeout` / `filePath`）与 `beforeDelete`（删除前确认拦截）。
  - 新增 `customUpload` 自定义上传器（配置后不强依赖 `action`），同时支持「回调 + `{ abort }`」与 `Promise` 两种写法，完整复用进度上报、并发控制、中断、失败重试及 Android `content://` 自动缓存落盘；同步补充 `upload.oversize` / `upload.beforeUploadFailed` 中英文词条。
- **增强 `vp-table` 行选择、展开行、树形表格与大表纵向虚拟滚动**：
  - **行选择**：新增 `selectable`、`selectionType`（`checkbox` 多选含全选/半选态与 `radio` 单选）、`v-model:selectedRowKeys`、`selectionWidth`、`rowSelectable` 行级禁用，派发 `selection-change` / `select` / `select-all`，并暴露 `toggleRowSelection`、`toggleAllSelection`、`clearSelection`、`getSelectionRows`。
  - **展开行**：新增 `expandable`、`#expand` 详情插槽、`v-model:expandedRowKeys`、`expandWidth`、`expandHeight`、`accordion` 手风琴互斥、`rowExpandable`、`expandRowByClick`，派发 `expand-change` 并暴露 `toggleRowExpansion`、`expandAll`、`collapseAll`；与冻结列或虚拟滚动组合时自动锁定三区等高对齐。
  - **树形表格与父子联动勾选**：新增 `tree`、`treeProps`、`treeField`、`treeIndent`、`v-model:treeExpandedKeys`、`defaultExpandAll`、`checkStrictly`、`lazy`、`loadChildren` 与 `summaryScope`，派发 `tree-expand-change` 并暴露 `toggleTreeExpansion`、`expandAllTree`、`collapseAllTree`；支持嵌套 `children` 缩进展开、父子级联勾选与行级半选态（跳过禁用节点且支持 `checkStrictly` 切换为独立勾选）、树内同级排序、异步懒加载子节点及默认根级汇总防父子重复累加。
  - **大表虚拟滚动**：新增 `virtual`、`virtualThreshold`、`virtualBuffer`（默认 `16`）与 `scrollToRow(index)`，采用定高轨道、固定槽位环形池原地复用、滚动方向速度前瞻缓冲、轻量字形勾选/展开图标及小程序 `enable-passive` / 轨道行线衬底，避免 Android 与小程序高速滑动时出现短暂白屏，并完整兼容左右冻结列、表头全选、排序与底部汇总行；优化序号列水平内边距以完整容纳千行以上编号，修复左右冻结列横滑至最左/中间/最右边界时的双侧阴影独立显隐并补齐右固定列深色样式，新增 `table` 交互词条与 `--vp-table-selected-bg` / `--vp-table-checkbox-*` / `--vp-table-expand-bg` 深浅色主题变量。

## 1.48.2 (2026-12-31)

- **优化 `utils` 与 `locale` 模块的 Tree-Shaking 按需打包**：
  - 消除 `request` 默认实例、`locale` 语言包注册表与响应式订阅，以及 `toast`、`notify`、`modal`、`image-preview`、`icon`、`id`、`lunar`、`form`、`theme-state` 的模块顶层初始化副作用，并补充 `package.json` 的 `sideEffects` 白名单声明（仅保留样式与 `.uvue`/`.vue` 文件）。
  - 从 `@/uni_modules/vapor-ui/utils` 统一出口按需导入任意工具函数时，未使用的请求、国际化、命令式弹窗与自定义图标等模块均会被自动 Tree-Shaking 剔除，不再打入正式环境产物；同时继续兼容各模块子路径直接导入。

## 1.48.1 (2026-12-31)

- **增强 `vp-icon` 自定义图标扩展通道并打通全库组件联动**：
  - **自定义字体图标集**：新增 `registerIconSet`、`registerIcons`、`registerIconfont`、`registerIconfontCss`、`parseIconfontJson`、`parseIconfontCss`、`unregisterIconSet` 与 `loadIconFont`（经 `@/uni_modules/vapor-ui/utils` 导出），支持 `prefix:name` 命名空间与默认空间扩充/覆写内置图标、自动归一化 `\ue601` / `e601` / `0xe601` / `&#xe601;` / 十进制数字等多种码点格式、直接解析 `iconfont.json` 与 `iconfont.css`，以及按平台（`app` / `web` / `mp`）配置字体资源并自动去重调用 `uni.loadFontFace`（自动将协议相对链接 `//...` 补全为 `https://...` 并适配 Web 子路径基址）。
  - **图片图标与浅/深色双图**：`vp-icon` 自动识别图片 URL、本地静态路径与 `data:image` 切入 `<image>` 渲染（拦截不安全协议），并新增 `registerImageIcons` / `unregisterImageIcons` 支持注册命名图片图标及 `{ light, dark }` 深浅色双图自动切换。
  - **单次覆写与全库联动**：`vp-icon` 新增 `prefix`、`fontFamily` 与 `imageMode` 属性；`vp-button`、`vp-tag`、`vp-toast`、`vp-notify`、`vp-fab`、`vp-back-top`、`vp-collapse-item` 统一接入 `hasIcon` 校验，自定义字体图标与图片图标无需改造即可在全库带 `icon` 属性的组件中直接使用。

## 1.48.0 (2026-12-31)

- **新增 `vp-calendar-datetime` 日历日期时间选择器组件**：
  - 组合 `vp-popup`、`vp-calendar`（单选月历）与 `vp-picker`（紧凑时/分/秒滚轮），在单屏内同时完成年月日与时间单选，支持底部弹窗与 `inline` 内嵌双形态。
  - 支持通过 `showTime`、`showHour`、`showMinute`、`showSecond` 自由控制时间区及「时 / 分 / 秒」各列显隐；默认输出格式（`YYYY-MM-DD HH:mm:ss`、`YYYY-MM-DD HH:mm`、`YYYY-MM-DD HH`、`YYYY-MM-DD`）与时间条实时预览自动跟随可见列切换，隐藏的时间列在 `parts` 与 `timestamp` 中自动归 `0`。
  - 支持顶部清空（`clearable="false"` 时切换为取消）与确定操作栏、精确到时分秒的 `minDate` / `maxDate` 与每日时间窗口（`minHour`~`maxSecond`）交集钳制、`minuteStep` / `secondStep` 步长对齐、`defaultDate` / `defaultTime` 默认初始值、自定义 `valueFormat` 模板及 `'timestamp'` 毫秒时间戳输出，并透传农历、节气节日、快捷项、禁用日期与标注能力。
  - 提供 `getSelected()`、`goToMonth()`、`goToToday()`、`clear()` 实例方法，自动联动 `vp-form-item` 表单校验；新增 `calendarDatetime` 中英文词条与 `--vp-calendar-datetime-*`（含 `-dark`）深浅色主题变量。

## 1.47.1 (2026-12-31)

- **修复与优化 `vp-image-cropper` 图片裁剪手势、弹窗生命周期与跨端导出**：
  - **手势与交互**：修复双指捏合松手（两指先后离屏）时误判为单击而跳过边界回弹与 `change` 派发的问题；修复命令式 `setFineRotate` 及二次拖拽角度刻尺归零后无法回落到初始缩放倍率的问题；优化旋转后的水平/垂直翻转为严格按屏幕坐标系镜像；同步圆形遮罩内环过渡动画；Web 端键盘快捷键自动忽略输入控件焦点；换图或加载失败期间统一拦截手势与实例方法操作并在 `chooseImage()` 时重置旧图固有尺寸。
  - **弹窗生命周期与显存回收**：修复弹窗关闭后同图重开触发重复 `ready` 事件以及关闭过渡期内快速重开残留编辑状态的问题；弹窗关闭后自动回收非 Web 端隐藏导出 `<canvas>` 资源，并缓存舞台原点避免首次双指捏合焦点跳变。
  - **导出稳定性与几何边界**：Web 端 CORS 判断兼容协议相对 URL（`//...`）；为三端导出加载源图增加超时保护；自动清理 App / 小程序端 Base64 源图导出的中转临时文件；按实际导出的 DataURL MIME 头部对齐 `CropperResult.type` 与临时文件后缀；修复极窄舞台下锁定比例拖拽手柄可能突破 `padding` 边界及满幅自由框回中跌破 `minScale` 的边界问题。

## 1.47.0 (2026-12-30)

- **升级 `vp-form` / `vp-form-item` 校验格式，全面对齐 `async-validator` 规范**：
  - 规则表统一为字段路径直接映射规则数组（`Record<string, FormRule | FormRule[]>`），移除外层 `{ rules: [...] }` 包装及旧 DB Schema 字段（`format`、`errorMessage`、`validateTrigger`、`validateFunction`、`validateExpression`、`minimum` / `maximum`、`minLength` / `maxLength`、`arrayType`、`range`）。
  - 完整支持 `required`、`whitespace`、`type`（补齐 `hex` / `regexp` / `method` / `enum` / `any`，强化 `idcard` 真实日历日期与校验码检查及 `url-web` 完整 URL 校验）、`min` / `max` / `len`（数值类型或数字按大小比较，字符串与数组按长度比较）、`enum`、`pattern`、`transform`、`message`（支持字符串或函数，占位符统一为 `{label}` / `{min}` / `{max}` / `{len}`）、`trigger`（`change` / `blur` / `submit` 单值或数组如 `['change', 'blur']`，移除 `bind`）、`validator`、`asyncValidator`、`defaultField` 与 `fields`。
  - 校验失败项 `FormIssue` 统一为 `{ field, message, fieldValue, path }`；同步更新中英文默认表单校验词条（新增 `whitespace` / `type` / `enum` / `len` / `length`），并从 `uni_modules/vapor-ui/utils` 统一导出 `FormInstance`、`FormItemInstance`、`FormRule`、`FormRules`、`FormIssue`、`FormTriggerOption` 与 `VAPOR_FORM_FIELD_KEY`。
- **修复 `vp-form` / `vp-form-item` 参数边界与子控件联动问题**：
  - 修复规则 `message` 为空串时绕过校验误判通过、单条规则组合多个约束时默认错误文案误报、以及 `errorType` 数组包含 `none` 时未关闭全部提示的问题。
  - 修复 `labelAlign="center" | "right"` 与 `required` 组合时红色星号与标签分离错位的问题，并使 `description` 与纯星号标记同步遵循 `labelAlign`。
  - `vp-form` 的 `validateTrigger` 增加白名单归一化且支持数组配置，`validateField()` 不传字段名时校验全部已注册字段，`setRules()` 深拷贝传入规则避免外部原地修改规避变更检测，`setValue()` 统一返回 Promise。
  - `vp-form-item` 的 `labelWidth` 改用跨端单位归一化并支持传入 `'auto'` 取消外层固定宽度，`validate(..., force)` 透传 `force` 强制执行全部规则，手动传入 `errorMessage` 时同步联动 `border-bottom` 错误下划线。
  - 统一 `vp-cascader`、`vp-code-input`、`vp-rate`、`vp-segmented` 与表单项的联动契约：由表单项监听 `v-model` 完成 `change` 校验，控件仅在失焦或选定落点通过 `nextTick(() => formField.onFieldBlur())` 无参触发 `blur` 校验。

## 1.46.0 (2026-12-29)

- **新增 `vp-plate-keyboard` 车牌号专用键盘组件**：
  - 依据 GA 36-2018 规范内置中国大陆 31 个省级行政区简称 4 行对称键盘、数字与标准 QWERTY 字母键位以及 7 位特种号牌尾字（`港 / 澳 / 学 / 警 / 挂 / 领 / 使`，可通过 `allowSpecial="false"` 关闭），适用于智慧停车、新能源充电桩、高速 ETC、洗车保养与园区门禁等场景。
  - 内置实时车牌槽位预览栏（`showPlateBar`），支持点击任意已填槽位定点覆写改字、点击第 8 格一键切换普通 7 位与新能源 8 位车牌（区分未开启虚线、已开启未聚焦实线与聚焦高亮三态，且支持未满 7 位或空第 8 格再次点击可逆退回 7 位）；支持非受控自适应与 `v-model:newEnergy` 受控双向同步。
  - 默认开启 `smartDisabled` 按位防误触：第 1 位仅省、第 2 位仅字母、全程屏蔽易混淆字母 `I` / `O`、特种尾字仅限普通 7 位末位可用，并自动联动省份↔数字字母切页；园区等非标号牌可关闭 `smartDisabled` 解锁全部键位。
  - 支持长按连续退格、`requireValid` 严格国标校验（覆盖普通 7 位、特种 7 位及大小型 8 位新能源号牌）、`autoFinish` 输满自动派发 `finish`、`mask` 半透明遮罩、按键轻震动（`vibrate`）与底部安全区适配；提供 `open()` / `close()` / `clear()` / `switchTab()` / `focusSlot()` / `validate()` 实例方法、顶栏三处具名插槽、`plateKeyboard` 中英文语言包词条与 `--vp-plate-keyboard-*`（含 `-dark`）深浅色主题变量。

## 1.45.1 (2026-12-29)

- **修复 `vp-transition` 自定义类名模式在 Android 蒸汽模式下的过渡失效问题**：
  - 使用 `name="custom"` 并传入 `enter-active-class` / `leave-active-class` 时，非活跃阶段不再写入内联 `transition-duration: 0ms` 与 `transition-delay: 0ms`，避免 Android 蒸汽模式残留内联时长覆盖外部自定义类的过渡配置。
  - 将退场首帧延迟统一调整为 `30ms`（与入场首帧对齐），避免刷新周期内合并首帧导致跳过退场过渡。

## 1.45.0 (2026-12-29)

- **新增 `vp-transition` 过渡动画容器组件**：
  - 内置 12 种跨端进出场预设（`fade`、`fade-up` / `fade-down` / `fade-left` / `fade-right`、`slide-up` / `slide-down` / `slide-left` / `slide-right`、`zoom`、`zoom-out`、`bounce`），支持通过 `name` 传入预设名数组自由组合（如 `['fade', 'slide-up']`、`['slide-right', 'zoom']`），自动生成同构 `transform` 插值序列。
  - 支持单值或 `{ enter, leave }` 对象独立配置过渡时长（`duration`）与延迟（`delay`，配合 `appear` 可轻松实现列表卡片错峰交错入场）；`timing-function` 内置 `ease` / `ease-in` / `ease-out` / `ease-in-out` / `linear` / `spring` / `snappy` 别名并支持自定义 `cubic-bezier(...)` 与 `{ enter, leave }` 差异化曲线；支持自定义微移距离（`distance`）与变换基点（`origin`，动态清空时自动复位 `50% 50%`）。
  - 支持 `name="custom"` 与 6 阶段外部过渡类名（`enterClass` / `enterActiveClass` / `enterToClass` / `leaveClass` / `leaveActiveClass` / `leaveToClass`），完整兼容跨端样式隔离；未传 `enterActiveClass` / `leaveActiveClass` 时自动承接 `duration` / `delay` / `timingFunction` 参数。
  - 内置 6 阶段状态机，高频连续切换时支持中途平滑打断回弹；退场期自动屏蔽点击防误触，入场稳态自动清除 `transform: none` 避免破坏内部 `position: fixed` 子元素定位；支持 `lazy-render`（默认开启）与 `destroy-on-close` 挂载控制，提供完整 6 个生命周期事件、`mounted-change` 挂载态事件（便于小程序配合 `v-if` 严格销毁重建）、默认插槽作用域透传（`{ mounted, phase, display }`）及 `getPhase()` 实例方法。

## 1.44.0 (2026-12-29)

- **新增 `vp-image-cropper` 图片裁剪组件**：
  - 零外部依赖跨端支持全屏暗房弹窗（`popup="true"` + `v-model`）与内嵌面板（`popup="false"`）双形态，内置全面屏顶部/底部安全区自适应、关闭态懒挂载与 Web 端键盘快捷键（`Esc` / `Enter` / `R` / `+` / `-` / `0`）。
  - 支持矩形（`rect`）与自动锁定 1:1 的正圆（`circle`）两种裁剪框，采用纯容器拼接与圆环镂空遮罩实现三端无锯齿 60fps 渲染；PNG 导出支持 `roundOutput` 透明正圆蒙版，JPEG 导出自动补白底防黑边。
  - 支持自由比例与固定宽高比（`aspectRatio`），并可通过 `aspectRatios` 开启底部快捷比例切换条（内置 `free` / `1:1` / `4:3` / `3:4` / `16:9` / `9:16` / `3:2` / `2:3` / `circle` 及自定义比例对象）；提供 8 向可拖拽缩放手柄与松手等比放大自动回中（`resizable` / `autoCenter`）。
  - 支持单指跟手拖拽平移（带阻尼回弹）、双指中心捏合与 Web 滚轮定点焦点缩放、双击切换放大/还原、90° 快捷左/右旋、`-45° ~ +45°` 自由微调角度刻尺（`showAngleSlider`）以及水平/垂直镜像翻转，任意角度下基于旋转局部轴精确约束无黑边覆盖（`autoCover`）。
  - 屏幕预览变换与跨端 Canvas 2D 导出完全同构（Web 离屏 Canvas、微信小程序优先 `OffscreenCanvas`、App 蒸汽模式按需一次性离屏 `<canvas>` 落盘），支持指定输出尺寸与 `maxOutputSize` 防爆显存保护；提供 `#header` / `#footer` 作用域插槽、`crop()` / `rotateLeft()` / `rotateRight()` / `setFineRotate()` / `flipX()` / `flipY()` / `setAspectRatio()` / `reset()` / `chooseImage()` / `getCropData()` 等实例方法，并新增 `$vp-z-image-cropper`（`9540`）层级令牌、`imageCropper` 中英文词条与 `--vp-image-cropper-*` 主题变量。

## 1.43.0 (2026-12-29)

- **新增 `vp-watermark` 防泄密水印组件**：
  - 零外部依赖支持全屏视口覆盖（`fullPage="true"`）与局部容器包裹（`fullPage="false"`）双模式，透传所有点击与滚动交互不阻挡业务操作。
  - 支持单行与多行文本（字符串 `\n` 换行或字符串数组）、图片水印与图文上下混排（自动按比例适配图片尺寸，Web 端自动解析子路径静态资源基址，低 `opacity` 下自动补偿默认文字不透明度），并提供像素级图片灰度去色（`grayscale`）。
  - 支持奇偶行错位砖墙排布（`stagger`）、任意旋转角度（`rotate`）、水平与垂直间距/起始偏移、字号/字重/斜体/多行对齐定制以及浅深色主题默认配色自适应。
  - Web 与微信小程序端通过离屏 Canvas 2D 生成 3×3 周期环绕无缝瓦片并采用单节点 `background-image: repeat` 平铺；App 蒸汽模式采用原生 `flatten` 拍平轻量网格瓦片，三端共享同一锚点几何坐标系。
  - 提供 Web 端基于 `MutationObserver` 的防篡改守护（`monitor`，检测节点移除或样式/类名篡改后自动重建并触发 `@tamper`）、`visible` 受控显隐、`refresh()` 与 `getDataURL()` 实例方法，并新增 `$vp-z-watermark`（`880`）层级令牌。
- **Web 动态深色主题联动**：`useDarkMode()` 在 Web 端补充监听文档根节点的 `data-demo-theme` / `data-theme` / `color-scheme` 变更，手动切换站点外观时实时联动更新。

## 1.42.0 (2026-12-29)

- **新增 `vp-signature` 手写电子签名组件**：
  - 零外部依赖基于跨端 Canvas 2D 实现，采用二次贝塞尔中点插值平滑曲线与速度感应动态笔锋（`pressure` / `minWidth` / `maxWidth`），支持单点落墨、桌面端鼠标拖拽与移动端防滚屏锁止，默认空白引导提示由 Canvas 2D 原生绘制，三端一致无遮挡。
  - 支持多步撤销 / 重做（`maxHistory`）、画笔色板与粗细快捷切换（`showPenPicker` / `penColors` / `penWidths`）、底部签字基线与方格辅助线（`guideLine`）、透明棋盘格底纹预览及斜向平铺防伪水印（`watermark` / `exportWatermark`）。
  - 支持纯净导出 PNG / JPEG，内置 `exportBackgroundColor="transparent"` 透明底导出、基于矢量墨迹包围盒的自动去白边裁剪（`exportTrim` / `trimPadding`），以及 `landscape` 横签模式（工具栏侧置旋转 90°，默认按 `270°` 自动旋正为正向横向签名图）。
  - 提供 `#placeholder` / `#toolbar` 插槽、`readonly` / `disabled` 状态控制、`getStrokes()` / `setStrokes()` 矢量笔迹序列化回显、`undo()` / `redo()` / `clear()` / `redraw()` / `toDataURL()` / `toTempFilePath()` / `save()` / `confirm()` 实例方法，并新增 `signature` 中英文词条与 `--vp-signature-*`（含 `-dark`）主题变量。

## 1.41.0 (2026-12-29)

- **新增 `vp-qrcode` 二维码独立组件**：
  - 零外部依赖实现 ISO/IEC 18004 标准二维码编码，支持 Version 1~40 与 `L` / `M` / `Q` / `H` 四档纠错等级、Numeric / Alphanumeric / UTF-8 Byte 自动最优编码（完整支持中文与 Emoji）及 8 掩码最优惩罚分选择。
  - 基于 Canvas 2D 高清绘制，支持 `square` / `rounded` / `dots` 数据码点形态、`square` / `rounded` / `circle` 定位码眼形态、单色与 2~5 色线性渐变及独立码眼配色；支持叠加中心 Logo（自动限制安全遮挡比例并预留圆角白底）。
  - 内置 `active` / `loading` / `expired` / `scanned` 状态遮罩、点击刷新事件、`#status` 插槽、`qrcode` 中英文语言包词条、`--vp-qrcode-*`（含 `-dark`）主题变量，以及 `redraw()` / `toDataURL()` / `toTempFilePath()` / `save()` 实例方法。
- **新增 `vp-barcode` 条形码独立组件**：
  - 零外部依赖支持 `CODE128`（自动最优 A/B/C 子集切换）、`CODE128A`、`CODE128B`、`CODE128C`、`EAN13`、`EAN8`、`UPCA`、`CODE39`（可选 `mod43` 校验位）、`ITF14`、`ITF` 与 `CODABAR` 共 11 种国际标准码制。
  - 支持 EAN / UPC / ITF-14 缺校验位自动计算补齐与完整位数合法性校验、经典保护条下探与分组明文排版（及 `flat` 平齐模式）、明文置顶/置底/脱敏覆盖文案、`width="100%"` 窄屏等比防裁切自适应、非法数据错误态与 `#error` 插槽，新增 `barcode` 中英文词条、`--vp-barcode-*`（含 `-dark`）主题变量及 `redraw()` / `toDataURL()` / `toTempFilePath()` / `save()` 实例方法。

## 1.40.0 (2026-12-29)

- **新增 `vp-count-to` 数字滚动组件**：
  - 面向成交额、指标看板、收益统计与大屏计数等场景，同时提供数值插值计数（`mode="count"`）与机械里程表式逐位纵向滚轮（`mode="roll"`）两种滚动模式，以及纯文本（`variant="text"`）与数字色块（`variant="block"`）两种展示形态。
  - 支持 `startVal` / `endVal` 正向递增、反向递减与正负数滚动，动态修改 `endVal` 时从当前展示值无缝衔接至新目标值；内置 `decimals` 小数位数（含 `-0` 归零防护）、`decimal` 小数点、`separator` 千分位分隔符、`prefix` / `suffix` 前后缀与自定义 `formatter` 函数。
  - 提供 `easeOutExpo` / `easeOutCubic` / `easeOutQuad` / `linear` 四种缓动曲线、6 档语义配色、4 档预设尺寸与 `fontSize` / `color` / `bold` 定制、`change` / `finish` / `click` 事件、`default`（透传 `value` / `formatted` / `text` / `sign` / `integer` / `decimal` / `decimalSymbol`）与 `prefix` / `suffix` 插槽，以及 `start()` / `pause()` / `resume()` / `reset()` / `restart()` / `getCurrent()` 实例方法。
  - 内置全局共享帧时钟合批驱动、App 蒸汽模式 `list-view` 回收复用适配与 `--vp-count-to-*`（含 `-dark`）深浅色主题变量。

## 1.39.0 (2026-12-28)

- **新增 `vp-space` / `vp-space-item` 间距布局组件**：
  - 面向按钮组、标签云、输入操作条与纵向表单卡片堆叠场景，支持水平单行、水平自动换行（`wrap`）与纵向堆叠（`direction="vertical"`），跨端规避 CSS `gap` 支持差异。
  - 支持 `mini` / `small` / `medium` / `large` 预设、数字/带单位长度及 `[列间距, 行间距]` 二元组配置，提供主/交叉轴对齐、`fill` 等分铺满、单项 `flex` 占比、行内文本/插槽分隔符（`split` / `#split`）与 `--vp-space-split-color`（含 `-dark`）主题变量。
- **新增 `vp-sidebar` / `vp-sidebar-item` 侧边导航组件**：
  - 适用于外卖点餐、电商全部分类与双栏设置页，支持声明式子组件与 `items` 数组数据驱动双模式，提供左侧激活指示条与相邻项外圆角反弧过渡效果（`roundedCorner`）。
  - 传入 `height` 自动启用内置纵向滚动并将当前激活项平滑居中，支持前置图标、数字徽标与小红点、禁用态、同步/异步 `beforeChange` 切换拦截、`scrollTo()` / `getActiveValue()` 实例方法、`sidebar.ariaLabel` 中英文词条及 `--vp-sidebar-*`（含 `-dark`）主题变量。
- **新增 `vp-load-more` 加载更多状态条组件**：
  - 独立封装列表底部四态状态条（`loadmore` / `loading` / `nomore` / `error`），适用于页面原生滚动与非 `vp-page-list` 列表底部。
  - 支持 `circular` / `dots` 双加载形态、两侧实/虚/点线装饰分割线、极简圆点收尾（`isDot`）、自定义配色字号、底部安全区占位（`safeAreaInsetBottom`）、点击加载与失败重试事件、`loadMore` 中英文词条及 `--vp-load-more-*`（含 `-dark`）主题变量。
- **新增 `vp-alert` 页内警告提示框组件**：
  - 嵌入页面内容流的静态语义提示框，支持 `info` / `primary` / `success` / `warning` / `danger`（兼容 `error`）五档语义配色与 `soft`（柔和浅底）/ `solid`（实心强调）/ `outline`（描边卡片）三种外观变体。
  - 支持标题与多行辅助描述、顶部通栏横幅（`banner`）、居中排布、右侧快捷操作按钮（`actionText`）、可关闭控制（`v-model:show` / `closable` / `closeText`）、五处具名插槽、`alert.close` 中英文词条及 `--vp-alert-*`（含 `-dark`）主题变量。
- **新增 `vp-share-sheet` 分享面板组件**：
  - 基于 `vp-popup` 的底部多渠道分享面板，支持一维单行与二维多行分组横向滚动，内置微信、朋友圈、QQ、微博、复制链接、生成海报、二维码、下载与更多等渠道图标预设。
  - 支持自定义图片与三参数线性渐变底块、角标与副说明、禁用项、微信小程序 `openType="share"` 原生转发透传、`header` / `title` / `description` / `option` / `footer` 插槽、`shareSheet.cancel` 中英文词条及 `--vp-share-sheet-*`（含 `-dark`）主题变量。
- **新增 `vp-descriptions` / `vp-descriptions-item` 描述列表组件**：
  - 面向订单明细、工单/审批单据与设备档案的结构化键值对展示容器，支持组合式子组件与 `items` 数据驱动双模式、`1 ~ 4` 列自适应网格排布及任意 `span` 跨列合并（行尾与末行自动补齐剩余列）。
  - 支持水平与垂直排布方向、带边框表格式（`border`）、圆角卡片外框（`card`）、三档密度（`size`）、冒号开关、标签宽度与对齐覆盖及 `--vp-descriptions-*`（含 `-dark`）主题变量；空值默认留空不兜底横线，`0` 与 `false` 正常展示。

## 1.38.1 (2026-12-28)

- **修复微信小程序端复合组件外部样式类穿透失效**：
  - 涉及 `vp-popup`、`vp-modal`、`vp-loading`、`vp-action-sheet`、`vp-picker`、`vp-datetime-picker`、`vp-calendar`、`vp-cascader`、`vp-table`、`vp-index-bar`、`vp-index-anchor` 共 11 个组件，移除 `styleIsolationVersion: "2"` 下导致外部样式类丢失的静态模板占位写法，统一走动态属性透传，并同步更新《蒸汽模式检查清单》中的相关说明。
- **修复微信小程序端节点测量与跨页调度异常**：
  - 为 `vp-read-more`（展开更多溢出判定）、`vp-calendar`（日历网格单容器点击坐标反算）与 `vp-page-list`（视口高度测量）补齐小程序端节点标识与组件实例上下文，修复小程序端「展开更多」按钮不显现与网格点击反算失效。
  - 公共测量工具新增跨端 `afterNextTick` 调度，规避微信小程序页面卸载残留导致后续页面 `vp-select` 下拉面板打不开或 `vp-read-more` 测量挂起的问题。
- **高复杂度组件内部模块拆分**：
  - 将 `vp-image-preview`、`vp-select`、`vp-calendar`、`vp-table` 等组件的手势交互、图片加载、遮罩处理、日期选区与样式计算拆分为独立子模块，提升可维护性，对外属性、事件与插槽保持完全兼容。

## 1.38.0 (2026-12-27)

- **新增 `vp-index-bar` / `vp-index-anchor` 索引栏组件**：
  - 面向通讯录、城市选择、品牌字母列表等长列表快速检索场景，同时支持传入 `height` 开启内置 `<scroll-view>` 局部滚动与留空跟随页面滚动双模式（并支持外部受控 `scrollTop` + `scroll-to` 事件联动）。
  - 支持分组标题栏自动吸顶（`sticky`）与下一分组进入时的平滑顶推过渡；不传 `indexList` 时自动按当前渲染的 `<vp-index-anchor>` 顺序派生右侧索引列表，天然适配搜索过滤动态收窄。
  - 右侧索引栏支持点击与按住上下连续滑动定位（自动紧凑缩放适配矮容器，兼顾 Web 鼠标拖拽）、居中浮层（`tipPosition="center"`）与侧边跟随水滴浮标（`tipPosition="side"`）双形态大字母提示气泡、自定义高亮色（`highlightColor`）、可选轻震动反馈（`vibrate`）、`#sticky` / `#tip` 作用域插槽及 `scrollTo()` / `refresh()` / `getActiveIndex()` 实例方法，并新增 `indexBar.ariaLabel` 中英文词条与 `--vp-index-bar-*`（含 `-dark`）深浅色主题变量。

## 1.37.0 (2026-12-27)

- **新增 `vp-swiper` 轮播图组件**：
  - 支持 URL 字符串数组与结构化对象数组数据驱动（`list` / `keyName` / `titleKey`）以及 `#item` 自定义滑块插槽，内置图片加载失败占位、右上角角标（`badge`）与底部三参数渐变标题栏（`showTitle`）。
  - 内置四种跨端一致的指示器形态（`pill` 拉伸胶囊、`dot` 圆点、`line` 短线条、`number` 数字徽章）与 9 方位定位（含置于轮播图下方的 `outside` 外部定位），支持点击指示点切换（`indicatorClickable`）、单图自动隐藏及 `#indicator` / `#empty` 插槽。
  - 支持 `previousMargin` / `nextMargin` / `itemSpacing` / `cardScale` 露边卡片缩放轮播、`vertical` 纵向轮播、`showArrows` 左右悬浮切换箭头、`v-model` 双向绑定、`prev()` / `next()` / `goto()` / `getCurrent()` 实例方法，并新增 `swiper` 中英文语言包词条与 `--vp-swiper-*` 主题变量。
- **新增 `vp-image-preview` 图片预览组件与 `imagePreview` 命令式 API**：
  - 同时支持声明式（`v-model` / `v-model:current` + 插槽）与命令式宿主（页面放置不绑定 `v-model` 的 `<vp-image-preview />`，通过 `imagePreview.show()` / `showImagePreview()` / `closeImagePreview()` 调用，未挂载宿主时自动降级 `uni.previewImage`）双模式。
  - 基于虚拟 3 槽窗口与自研跨端手势引擎，全端一致支持左右滑动切换、循环翻页（`loop`）、双指中心捏合缩放、双击定点放大/还原、放大后平移及边缘无缝切图、1x 态下拉跟手缩小关闭（`swipeToClose`）、90° 旋转、加载失败点击重试及 Web 端滚轮定点缩放与键盘快捷键。
  - 提供顶部页码与关闭按钮（全面屏安全区自适应）、标题与说明卡片、底部圆点指示器、缩放/倍率还原/旋转/保存工具条（`showToolbar` / `rotatable` / `downloadable`）、左右切换箭头（`showArrows`）、单击沉浸显隐模式（`closeOnClickImage="false"`）、`#header` / `#index` / `#toolbar` / `#footer` / `#cover` 作用域插槽与实例方法，并新增 `$vp-z-image-preview`（9550）层级令牌、`imagePreview` 中英文语言包词条与 `--vp-image-preview-*` 主题变量。

## 1.36.1 (2026-12-27)

- **增强 `vp-table` 数据表格：支持右侧冻结列 `fixed: 'right'`**
  - 可与左侧冻结列同时启用，形成「左固定 + 中间滚动 + 右固定」三区布局，普通滚动模式与 `maxHeight` 吸顶模式均支持表头、表体、汇总行对齐及点击坐标反算。
  - 固定列超宽时左右共同按比例收紧并优先保留中间滚动区（至少 80px），全部列冻结时自动退化为单区全宽并保持原列序；容器富余空间仅补给中间滚动列。
  - 同步 `fixed` 类型定义、列布局字段（`isFixedRight`、`fixedRightColumns`、`fixedRightTotalWidth`）与组件文档、演示示例。

## 1.36.0 (2026-12-26)

- **新增 `vp-back-top` 回到顶部组件**：
  - 页面滚动达到设定阈值（`offset`，默认 `400px`，传 `0` 始终显示）后自动平滑淡入显现，点击后以可配置时长（`duration`）平滑滚动至页首或指定位置（`targetTop`）；回顶动画期间自动防闪烁，并支持用户反向滑动即时打断恢复判定。
  - 提供 `default`（中性表面）、`primary`（品牌实心）与 `dark`（深墨半透明）三种风格、`circle`（正圆，长文案自动扩展为胶囊）与 `square`（圆角方形）两种形状、`small` / `medium` / `large` 三档尺寸，支持自定义图标、短文案、纯色/三参数渐变背景及默认作用域插槽（透传 `{ scrollTop, visible }`）。
  - 支持 `right` / `left` / `bottom` 灵活定位、全面屏底部安全区与 Web 底部栏自动避让（`safeAreaInsetBottom`）、`fixed="false"` 内联展示、受控 `visible` / `scrollTop` 与 `autoScroll="false"` 局部 `scroll-view` 联动；暴露 `scrollToTop()` / `isVisible()` / `getScrollTop()` 实例方法，新增 `backTop.ariaLabel` 中英文无障碍词条与 `--vp-back-top-*`（含 `-dark`）主题变量。

## 1.35.0 (2026-12-26)

- **新增 `vp-pagination` 分页器组件**：
  - 提供「多页码」与「简洁」（`mode="simple"`，显示当前页 / 总页数）两种形态；多页码形态页数较多时自动折叠两端为省略号，可见按钮数恒定（`maxButtons`，范围 5~15），翻页时宽度不抖动。
  - 总页数可由 `total` + `pageSize` 向上取整推导，或通过 `pageCount` 直接指定（至少 1 页）；当前页越界时自动钳制显示。
  - 支持三档尺寸、圆形页码（`round`）、箭头图标上下页（`arrow`）、自定义上 / 下一页文案、整体禁用、仅一页时隐藏（`hideOnSinglePage`）及 `prev` / `next` / `page` / `info` 插槽；提供 `change` 事件与 `goTo()` / `prev()` / `next()` 实例方法。
  - 新增 `pagination` 中英文语言包词条与 `--vp-pagination-*`（含 `-dark`）深浅色主题变量。
- **优化 `vp-table` 数据表格列字段命名**：
  - 将 `TableColumn` 的列字段配置与 `sort-change` 事件载荷中的 `key` 统一调整为 `field`，与行唯一键 `rowKey` 语义解耦。

## 1.34.1 (2026-12-26)

- **修复 `vp-popover` 气泡弹出框阴影延迟闪出**：
  - 修复 Android 上打开动画结束后阴影才延迟出现的问题：外层定位壳扩大透明留边以完整包住卡片外溢阴影，并同步校正小三角箭头偏移，四个方位箭头仍紧贴卡片边缘。
  - 气泡投影收敛为 `0 4px 12px`，阴影范围更紧凑克制。

## 1.34.0 (2026-12-26)

- **新增 `vp-table` 数据表格组件**：
  - 采用双层拍平架构：单组件通过扁平 `columns` / `data` 驱动，无需嵌套列子组件；纯展示单元格、表头与汇总单元格采用父子兄弟成组 `flatten` 拍平渲染，并由行容器单事件委托坐标反算 `cell-click`，在标记 `customCell: true` 的列上按需隔离 `#cell` 插槽以保留内部按钮/标签等完整交互。
  - 支持列宽 px / 百分比与弹性列自适应填满、三档密度（`small` / `medium` / `large`）、斑马纹（`stripe`）、网格边框（`border`）、自动序号列（`showIndex`）、点击高亮当前行（`v-model:currentRowKey`）、表头三态排序（本地/远程/自定义比较器）、底部汇总行（自动数值求和或 `summaryMethod`）、左侧冻结列（`fixed: 'left'`，横滚自动浮现右边缘投影）、`maxHeight` 表头吸顶与双向滚动、加载态与居中空态，以及 `table` 中英文语言包词条。

## 1.33.1 (2026-12-26)

- **增强 `vp-toast` 轻提示与 `toast` 命令式 API**：
  - 新增 `type="loading"` 加载态与 `toast.loading()` / `showLoadingToast()` 快捷方法：提供 `circular` 圆环旋转与 `dots` 三点脉冲（`loadingType`）双加载样式、带文案与纯图标正方形 HUD 形态，无参调用自动使用国际化 `common.loading` 文案，默认常驻（`duration: 0`），支持连续调用无缝更新进度文案并以 `toast.success()` / `toast.hide()` 收尾。
  - 新增 `forbidClick` 防穿透遮罩与 `overlay` 半透明暗色蒙层：在提交、支付等场景阻断底层点击穿透与页面滚动（`overlay: true` 自动启用点击拦截），调用 `toast.hide()` 进入淡出或页面切换时立即释放交互与滚动锁。
  - 扩展 `toast.success` / `error` / `warning` / `info` 第二个参数，在保持位置字符串兼容的同时支持传入附加配置对象（如 `{ forbidClick: true, duration: 2000 }`），并新增 `--vp-toast-loading-color`、`--vp-toast-loading-track-color`、`--vp-toast-overlay-bg`（含 `-dark`）主题变量。

## 1.33.0 (2026-12-26)

- **新增 `vp-grid` / `vp-grid-item` 宫格组件**：
  - 支持 1–8 列均分网格、无重叠细网格边线与 `gutter` 独立间距卡片双形态、`square` 正方形格子、`direction` 横向/纵向与 `reverse` 顺序反转。
  - 宫格项支持 `iconBg` 图标圆角底色（兼容三参数线性渐变）、右上角数字徽标与小红点、禁用态、自动路由跳转（`url` / `linkType`）及 `#default` / `#icon` / `#text` 三个自定义插槽。
- **新增 `vp-segmented` 分段控制器组件**：
  - 支持字符串/数字简写与完整对象数组选项，内置平滑滑动指示块，提供通栏等宽（`block`）与内容自适应双形态、三档尺寸、胶囊圆角（`round`）、图标/徽标/红点与单项/整体禁用。
  - 支持同步/异步 `beforeChange` 切换拦截、自定义滑块与激活配色，并自动联动 `vp-form-item` 表单校验。
- **新增 `vp-number-keyboard` 安全数字键盘组件**：
  - 提供经典 3 列（`default`）与带右侧大删除/完成键的 4 列支付风（`custom`）双主题，内置纯数字（`number`）、金额小数（`digit`）与身份证（`idcard`）三种模式，支持最多 2 个自定义扩展键（如 `['00', '.']`）、`maxlength` 与 `decimalLimit` 小数位约束。
  - 支持每次弹起随机打乱 0–9 键位（`randomKeyOrder`）、长按连续退格、安全标题栏（`showSecurity`）、按键轻震动、底部安全区适配与 `shuffle()` / `close()` 方法；同步为 `vp-code-input` 新增 `customKeyboard` 与 `focused` 属性，实现不唤起系统软键盘的无缝密码输入联动。
- **新增 `vp-notify` 消息通知组件与 `notify` 命令式 API**：
  - 支持命令式宿主（不传 `v-model`，从 `@/uni_modules/vapor-ui/utils` 导入 `notify.primary` / `success` / `warning` / `danger` / `show` / `hide`）与声明式（`v-model` + `#default` 插槽）双模式，多页切换自动隔离并清理通知。
  - 内置四档语义配色、顶部/底部滑入、通栏横幅与圆角浮卡（`card`）双形态、自定义背景渐变与图标、自动避让状态栏/安全区以及常驻可关闭按钮（`closeable`）。

## 1.32.0 (2026-12-25)

- **新增 `vp-sticky` 粘性吸顶组件**：
  - 支持顶部吸顶与底部吸底（`position`），固定时自动维持文档流等高占位防止下方内容跳动；支持自定义偏移量（`offsetTop` / `offsetBottom`）、吸顶轻阴影（`shadow`）与自定义背景色。
  - 支持 `containerSelector` / `containerHeight` 限位容器边缘平滑推出，既支持页面滚动自动触发，也可传入 `scrollTop` 适配嵌套 `<scroll-view>` 局部吸顶；默认插槽透传 `{ fixed }` 状态，暴露 `refresh()` 与 `isFixed()` 方法。
- **新增 `vp-popover` 气泡弹出框组件**：
  - 集成操作菜单（`actions`，支持图标、角标、红点、分隔线、自定义颜色与禁用项）、文字提示 Tooltip（`content`）与 `#content` / `#action` 自定义插槽三种形态。
  - 支持 12 方位自动定位、空间不足自动翻转（`autoFlip`）、屏幕安全边距夹紧与始终指向锚点中心的动态箭头；提供 `light` / `dark` 主题、受控（`v-model`）与非受控模式、可选暗色遮罩与同页气泡互斥。
- **新增 `vp-dropdown-menu` / `vp-dropdown-item` 下拉筛选菜单组件**：
  - 支持多维筛选标题栏、内置单选列表（支持图标、副说明与禁用态）、`#default` 自定义筛选面板插槽与 `lockTitle` 锁定标题，支持向下 / 向上（`direction`）双方向展开与同页菜单互斥。
  - 浮层紧贴菜单条边缘裁剪滑出，切换其余筛选维度无需先收起；支持自定义激活主题色、同步/异步 `beforeToggle` 拦截以及与 `vp-sticky` 组合吸顶。
- **新增 `vp-cascader` 级联选择器组件**：
  - 提供底部弹窗（`v-model:show`）与内嵌（`inline`）两种形态，支持多级横向面包屑导航回切重选与自定义字段映射（`labelKey` / `valueKey` / `childrenKey` / `disabledKey` / `leafKey` / `descKey`）。
  - 支持末级单值与完整路径数组（`emitPath`）、任意中间层级提交（`checkStrictly`）、异步子节点懒加载（`lazy` + `load`）及失败重试，并自动联动 `vp-form-item` 表单校验。

## 1.31.1 (2026-12-25)

- **增强 `vp-modal` 模态框**：
  - 新增命令式调用 API（从 `@/uni_modules/vapor-ui/utils` 导入 `modal`，提供 `modal.confirm` / `modal.alert` / `modal.show` / `modal.close`）：在页面根节点末尾放置不绑定 `v-model` 的 `<vp-modal />` 即可作为渲染宿主，与同页声明式 `<vp-modal v-model="..." />` 互不干扰；Promise 始终 resolve 为 `{ confirm, cancel, action }`，支持无缝连续 `await` 确认、多页隔离与卸载清理，并在页面未挂载宿主时自动降级至 `uni.showModal`。
  - 新增 `beforeClose` 同步 / 异步关闭拦截钩子：接收 `action`（`'confirm' | 'cancel' | 'mask'`），返回 `false` 或 Promise reject 时阻止关闭并保持弹窗打开；异步等待期间触发按钮自动展示加载指示器，同时锁定按钮与遮罩点击以防重入，同步放行零闪烁。
  - 新增 `confirmLoading` 外部受控加载态与 `confirmType`（`primary` / `danger` / `warning` / `success`）确定按钮语义配色，开放 `--vp-modal-confirm-{danger,warning,success}-color`（含 `-dark`）主题变量，透传 `open` / `opened` / `close` / `closed` 事件并暴露 `close()` 实例方法。
- **修复 `vp-overlay` 微信小程序端入场过渡挂起问题**：
  - 规避小程序端 `reLaunch` 或页面切换后全局 `nextTick` 偶发挂起导致遮罩层与上层弹窗（`vp-modal` / `vp-popup` 等）停留在 `opacity: 0` 的问题。

## 1.31.0 (2026-12-25)

- **新增 `vp-skeleton` / `vp-skeleton-item` 骨架屏组件**：
  - 提供 `paragraph` / `list` / `card` / `avatar-text` 四种内置预设布局与 `repeat` 多组重复（1–20 组），`loading` 切换真实内容时支持轻柔淡入过渡。
  - 支持 `pulse` 呼吸脉冲与 `shimmer` 扫光两种跨端动效（自动适配 `prefers-reduced-motion`），以及胶囊圆角（`round`）、自定义行列宽高与底色。
  - 配套 `vp-skeleton-item` 原子块支持 `text` / `title` / `rect` / `circle` / `avatar` / `image` / `button` 七种形态，可在 `#template` 插槽内自由组合并自动继承父级动效与配色配置。
- **新增 `vp-swipe-action` / `vp-swipe-action-group` 滑动单元格组件**：
  - 支持 `leftActions` / `rightActions` 数据驱动按钮（5 档语义配色、图标、加载态与禁用态）及 `#left` / `#right` 自定义插槽双模式，自动测量左右操作区真实宽度。
  - 内置横纵方向锁定防页面滚动冲突、超拉橡皮筋阻尼、轻扫速度与阈值吸附、展开态点击内容自动收起及异步 `beforeClose` 关闭拦截，暴露 `open` / `close` / `getStatus` / `measure` 方法。
  - 配套 `vp-swipe-action-group` 支持手风琴互斥（`accordion`，同时仅允许展开一项）、组级禁用与 `closeAll()` 一键收起。
- **新增 `vp-rate` 评分组件**：
  - 支持整数与半星（`allowHalf`）评分、触摸与鼠标横向滑动连续评分（`touchable`）、再次点击清零（`clearable`）及只读态精确小数展示。
  - 支持自定义图标（`icon` / `voidIcon`）或字符（`character`）、按分值动态变色（`colors`）、分级评价文案（`texts`）与分数模板（`showScore` / `scoreTemplate`），并自动联动 `vp-form-item` 表单校验与国际化无障碍读屏文案（`rate.ariaLabel`）。
- **新增 `vp-code-input` 验证码 / 密码格输入组件**：
  - 支持 `box` / `underline` / `filled` 三种外观模式与 `gap="0"` 连体方框，提供 2–12 位可配长度、`number` / `text` / `alphanumeric` 字符过滤与 `uppercase` 自动大写、圆点及自定义字符掩码（`mask` / `maskChar`）、聚焦闪烁光标与错误态高亮。
  - 默认透传 `textContentType="oneTimeCode"` 支持系统短信验证码自动填充，提供 `focus()` / `blur()` / `clear()` 实例方法与 `finish` 填满事件，自动联动 `vp-form-item` 表单校验与国际化无障碍读屏文案（`codeInput.ariaLabel`）。

## 1.30.0 (2026-12-25)

- **新增 `vp-avatar-group` 头像组组件并扩展 `vp-avatar`**：
  - 支持组合式子组件（默认插槽放置一组 `vp-avatar`）与 `items` 数据驱动双模式，自动统一下发 `size` / `shape` / `radius` / `bordered` / `borderColor`（单项显式属性优先覆盖）。
  - 提供按尺寸自动推导的叠放负间距（支持正负自定义 `gap`）、`cascade`（`right-up` / `left-up`）层叠顺序、`maxCount` 截断折叠显示尾部 `+N` 计数块、`total` 外部总人数覆盖、`items` 模式整组大图预览（`preview`）、`#more` / `#append` 插槽、`more` / `item-click` 事件及 `--vp-avatar-group-more-*` 深浅色主题变量。
  - `vp-avatar` 新增 `borderColor` 自定义描边色属性并支持在组内自动继承外观与显隐裁切。
- **`vp-tag` 新增可关闭与可选中形态**：
  - 新增 `closable`、`closeIcon` 与 `show`（支持 `v-model:show`），点击关闭按钮阻止冒泡并派发 `close` 事件，关闭按钮无障碍读屏文案接入 `tag.close` 语言包。
  - 新增 `checkable`、`checked`（支持 `v-model:checked` 受控与 `defaultChecked` 非受控）及 `change` 事件，未选中时呈现中性芯片样式并支持 `--vp-tag-unchecked-*` 深浅色主题变量，选中后高亮为对应语义配色。
  - 新增 `icon` 左侧前置图标、`disabled` 禁用态与 `customCloseClass` 外部样式类。
- **`vp-calendar` 新增区间选择（`range`）与多选（`multiple`）模式**：
  - `mode="range"` 支持连续色带与跨周圆角衔接、可定制起止/同日底文（`rangeStartText` / `rangeEndText` / `rangeSameDayText`）、`allowSameDay`、`maxRange` 与 `allowDisabledInRange`（跨越禁用日拦截并自动以点击日重置起点，派发 `range-disabled`），内置「近7天 / 近30天 / 本周 / 本月」快捷项（随语言包切换）。
  - `mode="multiple"` 支持多日期点选与反选、去重升序输出、`maxCount` 上限校验、`allowEmpty` 空选确认控制与自定义数组快捷项。
  - 新增 `over-range` 事件、`clear()` 实例方法与 `--vp-calendar-range-*` 深浅色主题变量，原有单选模式保持完全向后兼容。

## 1.29.0 (2026-12-25)

- **新增 `vp-notice-bar` 通告栏组件**：
  - 内置 `warning` / `primary` / `success` / `danger` / `info` 五档语义主题色（深浅色自适应），支持 `round` 圆角、`bordered` 柔和描边、自定义圆角 / 字体大小 / 背景色（含三参数 `linear-gradient`）及 `--vp-notice-bar-*` 主题变量。
  - 支持横向双份无缝跑马灯（自动溢出判定、自定义 `speed` 速率与 `delay` 首轮延迟、原地暂停与无缝续播、App 端共享 VSync 帧时钟直写位移与 Web / 小程序端原生关键帧双轨驱动），以及 `wrapable` 多行折行与单行省略模式。
  - 支持 `direction="vertical"` 多条公告纵向无缝轮播（自定义 `interval` / `duration` 与 `#item` 作用域插槽），点击与切换均回传当前真实条目索引。
  - 提供 `mode="closeable"`（支持 `v-model:show` 与国际化关闭读屏文案 `noticeBar.close`）和 `mode="link"` 交互模式、`default` / `left-icon` / `right-icon` / `item` 四个插槽及 `reset()` / `pause()` / `play()` 实例方法。

## 1.28.0 (2026-12-25)

- **新增 `vp-avatar` 头像组件**：
  - 支持图片、文字（可选 `initials` 智能姓名缩写与字号自适应）、内置图标与默认插槽四种展示形态及自动降级。
  - 提供圆形 / 圆角方形、四档预设与自定义尺寸、语义实心/朴素配色与 `randomBgColor` 确定性随机色、`bordered` 叠放外框、`preview` 点击大图预览、右下角 `#badge` 状态角标插槽与 `--vp-avatar-*` 深浅色主题变量。
- **新增 `vp-divider` 分割线组件**：
  - 支持水平与行内垂直（`direction="vertical"`）两种方向，提供实线 / 虚线 / 点线、0.5px 细线（`hairline`）、两端渐隐（`fade`）及自定义粗细与三参数渐变线色。
  - 支持左 / 中 / 右文案对齐（`contentPosition` / `sideWidth`，传 `0` 贴边隐藏短边）、图标与默认插槽，以及 `--vp-divider-*` 深浅色主题变量。

## 1.27.12 (2026-12-25)

- **完善 `vp-toast` 外部样式类支持**：新增 `customClass` 属性与 `externalClasses: ['custom-class']` 通道，支持宿主页面直接为轻提示根节点附加样式类。
- **补齐无障碍读屏文案国际化**：`vp-input`（清除输入 / 显示或隐藏密码）、`vp-number-box`（减少 / 增加）、`vp-popup`（关闭弹窗）、`vp-search`（清除搜索）与 `vp-upload`（删除文件）的 `aria-label` 接入 `locale` 语言包（`zh-Hans` / `en`），随语言切换自动更新。
- **精简插件包结构并统一层叠顺序令牌**：清理插件包内未被引用的冗余文件，并将各悬浮、导航与弹层组件的默认 `z-index` 统一收敛至 `$vp-z-*` 与 `VP_Z_INDEX`。

## 1.27.11 (2026-12-24)

- **优化 `vp-input` / `vp-search` 图标**：
  - 清除图标由叉号改为圆形 `close-circle-fill`，尺寸比同档图标小 2px（`vp-input` 13 / 15 / 17 / 20，`vp-search` 14 / 16 / 18），视觉上与眼睛、前后缀图标大小一致。
  - `vp-input` 前后缀图标与密码显隐眼睛图标统一调大为 15 / 17 / 19 / 22，`vp-search` 左侧图标调大为 16 / 18 / 20。

## 1.27.10 (2026-12-24)

- **修复 `vp-circle-progress` 微信小程序开发态告警**：创建画布上下文时改传原生组件实例，不再触发 Vue 的 `Avoid app logic that relies on enumerating keys on a component instance` 告警，其余端行为不变。

## 1.27.9 (2026-12-24)

- **重构 `vp-circle-progress` 环形进度条绘制与动画引擎**：
  - 底层由双半圆 CSS 边框拼接升级为跨端 `<canvas>` 2D 矢量 `arc()` 一笔绘制，自动按设备 `pixelRatio` 高清缩放并内收抗锯齿边距，消除 90° 分色边框缝与 6 点钟半圆裁剪接缝。
  - 新增逐帧 `easeOutCubic` 插值动画，支持任意幅度及跨 `50%` 连续平滑过渡与中途无缝打断，默认中心百分比文字同步滚动，并在 Web 端遵循 `prefers-reduced-motion: reduce`。
  - 新增 `lineCap`（`'round' | 'butt'`，默认 `'round'`）与 `duration`（默认 `300ms`，传 `0` 关闭动画）属性；接入全端深浅色自动重绘，在缺少 `uni-canvas` 模块（如旧自定义基座）的运行环境中自动降级为视图圆环兜底。

## 1.27.8 (2026-12-24)

- **优化 `vp-navbar` 左右操作按钮按压反馈**：移除按压时的灰色圆角背景色块，改为通过降低前景不透明度（浅色 `0.45` / 深色及沉浸态 `0.55`）弱化图标与文案，在浅色、深色与沉浸透明模式下表现一致且无底框残留。

## 1.27.7 (2026-12-23)

- **修复 `vp-page-list` 在 App 蒸汽模式动态切换深浅色主题后的卡片样式错乱**：监听应用主题变化自动重建 `<list-view>` 以清空回收复用池，并在重新挂载后无动画恢复原滚动位置（期间调用 `reload()` / `scrollToTop()` 时自动取消恢复）。

## 1.27.6 (2026-12-23)

- **设计令牌与色板体系升级**：
  - 统一浅色冷灰中性色阶（文字 `#111827` / `#374151` / `#5f6b7c`，边框 `#dce2ec`，浅底 `#f1f5f9`），并加深品牌实心色（primary `#2563eb` / success `#107a45` / warning `#b45309` / danger `#d0271f` / info `#64748b`），使全库实心按钮、实心标签与文字对比度全部达到 WCAG AA（≥ 4.5:1）。
  - 在 `theme.scss` 集中补充 4px 栅格间距、圆角、中性阴影、统一缓动曲线（`cubic-bezier(0.22, 1, 0.36, 1)`）与中文舒适行高令牌，统一各组件尺寸、圆角与字号下限（最低 `11px`）。
- **深色模式表面阶差与对比度修复**：
  - 建立三级深色表面层级（页底 `#0f1216` → 卡片/容器 `#161b22` → 浮层/抬升表面 `#1c2229`），移除 `vp-slider`、`vp-tabbar` 的彩色光晕投影与 `vp-card` 深色卡片阴影，将 `vp-button` 深色朴素/虚线变体底色调整为透明。
  - 修复 `vp-tabs` 徽标、`vp-upload` 删除按钮、`vp-calendar` 选中日、`vp-tabbar` 默认中间凸起按钮以及 `vp-tag` / `vp-text` / `vp-fab` 在深色模式下的前背景对比度问题；将 `vp-line-progress`、`vp-circle-progress` 与 `vp-upload` 默认进度轨道色对齐至 `$vp-border` / `$vp-border-dark`，保障浅深色下的轨道清晰度。
- **统一弹层层叠顺序（`z-index`）阶梯**：
  - 通过 `VP_Z_INDEX` 与 `$vp-z-*` 收敛全库层级：常驻导航 `900` → 悬浮按钮/拖拽代理 `920/930` → `vp-overlay` `9100` → `vp-popup`（含 `vp-action-sheet` / `vp-picker` / `vp-datetime-picker` / `vp-calendar`）`9200` → `vp-modal` `9300` → `vp-select` `9400` → `vp-loading` `9500` → `vp-toast` `9600`。`vp-select` 嵌套在弹窗内时默认位于浮层上方，不再被外层弹窗遮挡。
- **动效性能与无障碍优化**：
  - `vp-line-progress`、`vp-upload` 与 `vp-slider` 的进度条过渡改用 `transform` 合成层位移/缩放驱动，收敛 `vp-fab` 展开曲线与按压缩放反馈；补齐 `vp-step` / `vp-steps` 的 `flex-direction` 声明，修正 `vp-tabbar` 悬浮态内部项嵌套圆角。
  - Web 端新增 `:focus-visible` 键盘焦点环、`prefers-reduced-motion` 减弱动效适配、`tabular-nums` 等宽数字对齐及核心交互/表单控件的 ARIA 语义属性。

## 1.27.5 (2026-12-23)

- 修复 `vp-select` 下拉面板展开时在遮罩层滑动、长按滑动或长按原地松手无法关闭下拉框的问题：监听遮罩触摸事件及 Web 端滚轮事件，滑动位移达到阈值或滚轮滚动时立即收起面板，长按松手或微滑被系统吞掉 `click` 时延时兜底关闭（防底层点击穿透），同时保持面板内部滚动互不干扰。

## 1.27.4 (2026-12-22)

- **全库组件内部架构精简与公共能力收敛**：
  - 抽离跨端节点几何测量（`utils/rect.ts`）、视口与安全区读取（`utils/viewport.ts`）、触摸/鼠标拖拽手势（`utils/pointer-drag.ts`）、父子项注册（`utils/child-registry.ts`）以及文本输入与单/多选共享逻辑及样式（`utils/text-input.ts`、`utils/form-option.ts`、`styles/_input-variants.scss`、`styles/_form-option.scss`），在保持全部组件 API 向后兼容的前提下显著降低重复实现与样式冗余。
  - 拆分 `vp-page-list` Web 端下拉刷新状态机为独立模块，合并 `vp-count-down` 秒级/毫秒级时钟调度器及 `vp-calendar` 月/年速选网格实现，统一各组件对深色模式监听与通用尺寸/颜色/日期工具的复用。
- **跨端组件细节优化与缺陷修复**：
  - `vp-fab` 将固定悬浮与内联模式合并为唯一 `#action` 插槽节点（规避微信小程序同名插槽冲突），默认加号图标改用内置 `vp-icon`（`plus`）。
  - `vp-collapse-item` 精简折叠高度过渡链路（Web / App 走 `UniElement.animate`，微信小程序走 CSS `transition`）；`vp-step` 状态胶囊改复用 `vp-tag`；`vp-loading` 补齐微信小程序 `custom-class` 透传。
  - 修复 `utils/theme-state.ts` 在 App 端条件编译下的 ASI 语法告警，修复 `utils/rect.ts` 在 Android 蒸汽模式下误解包带 `.value` 属性的原生节点导致 `vp-read-more` 等组件测量失效的问题。

## 1.27.2 (2026-12-22)

- **优化 `vp-form` / `vp-form-item` 表单性能与错误提示体验**：
  - **规则索引与校验提速**：建立归一化规则索引与路径/正则缓存，消除无规则字段全表扫描与单次校验多次重复查表；整表校验改为并发执行并按字段顺序汇总错误，等价动态规则重建不再误取消在途异步校验。
  - **减重响应式与节点层级**：移除表单内部无消费者的深响应包装、挂载/卸载期重复数组拷贝与首屏双倍深拷贝初始模型；精简 `vp-form-item` 计算属性并压扁多余容器层级。
  - **错误弹窗优先使用 `vp-toast`**：`error-type="toast"` 在页面已挂载 `<vp-toast />` 宿主时优先以纯文字 `vp-toast` 弹出，未挂载时自动回退至 `uni.showToast`。
- **优化表单选择类组件（`vp-checkbox` / `vp-radio` 及组组件）**：
  - 多选组选中态判断与按模板顺序重排改用 `Set` 查表与零拷贝遍历；单选框仅在按钮分段形态下按需订阅组变更通知，消除普通单选组挂载/卸载期的广播开销，并复用共享的尺寸映射、主题色继承与值同步逻辑。

## 1.27.1 (2026-12-22)

- 修复 `vp-toast` / `utils/toast.ts` 在页面弹出普通定时提示尚未消失时直接返回上一页（或切换其他页面）会再次弹出同一提示的问题：归属页离开及切换至其他页面宿主时均立即清空归属旧页的当前提示与定时器，同时保留同页提前触发提示的首宿主认领机制。

## 1.27.0 (2026-12-21)

- **新增步骤条组件 `vp-steps` / `vp-step`**：
  - **多场景布局与双声明模式**：支持横向流程向导与纵向时间轴（`direction="horizontal" | "vertical"`），同时提供组合式 `<vp-step>` 子组件与 `:items` 数组数据驱动（含 `#item` 扩展插槽）两种用法，适配订单流程、快递物流轨迹、审批进程等场景。
  - **快递物流与时间轴增强**：提供 `dot` 圆点与当前态光晕外环、`reverse` 倒序最新置顶（视觉首末项与连线着色自动适配）、`timePosition` 三种时间戳排布（`bottom` 描述下方 / `right` 标题同行右侧 / `left` 轴线左侧独立时间列，配合 `time` / `subTime` / `timeWidth`），以及 `solid` / `dashed` 实虚线连接。
  - **审批进程与状态体系**：支持 `wait` / `process` / `finish` / `success` / `warning` / `error` 六种语义状态，可通过容器 `activeStatus` / `finishStatus` 全局控制或单个 `vp-step` 的 `status` 独立覆盖；内置标题右侧快捷状态胶囊（`tag` / `tagType`）、`clickable` 点击切换与 `disabled` 禁用、自定义图标与配色、`next()` / `prev()` / `go()` / `getStepCount()` 实例方法、`default` / `icon` / `title` / `extra` / `desc` / `time` / `left` 作用域插槽及 `--vp-steps-*`（含 `-dark`）深浅色主题变量。

## 1.26.3 (2026-12-21)

- **优化 `vp-calendar` 日历选择器「今天」单元格底部标识**：
  - 移除默认的「今 / Today」底部短文案，改为更简洁的 `6px` 底部圆点标注（选中态展示反色白点，未选中态展示主题色圆点），并同步放大日期底部圆点尺寸以提升辨识度。
  - 开启 `showLunar` 显示农历或为当天配置 `markers[dateKey].bottomText` 时仍优先展示文字；可通过 `:show-today-badge="false"`、`markers[dateKey].dot = false` 或 `formatter` 关闭默认圆点。

## 1.26.2 (2026-12-21)

- **优化 `vp-page-list` 下拉刷新默认距离与 Web（H5）端阻尼手感**：
  - **更紧凑的默认下拉距离**：`refresherThreshold` 默认值由 `60px` 调整为 `50px`，`refresherMaxDragDistance` 未传时的默认上限由 `阈值 × 2`（`120px`）调整为 `阈值 × 1.5`（`75px`）。
  - **Web 端丝滑阻尼下拉刷新**：Web 端不再使用内置 `list-view` 的 1:1 线性直拉，改用连续光滑的指数阻尼曲线与纯 GPU `translate3d` 合帧合成驱动（避免拖拽期逐帧重排与重渲染），起步轻快、越拉越沉、松手弹性回弹；刷新区在超过阈值后保持垂直居中以消除上方多余空白，同时避免顶部下拉冒泡触发外层页面滚动或整页刷新。

## 1.26.1 (2026-12-20)

- **`vp-radio` / `vp-radio-group` 与 `vp-checkbox` / `vp-checkbox-group` 支持右侧选框与纯对勾形态**：
  - **右侧选框（`placement="right"`）**：支持在组级统一设置或单项单独覆盖；纵向排列或独立使用时自动铺满整行，左侧长文字自动换行且不挤压右侧选框。
  - **对勾形态与组级主题色**：`vp-radio` / `vp-radio-group` 的 `type` 新增 `check`（实心圆形对勾）与 `check-only`（无外框，选中后仅显示默认主题色对勾，未选中留空占位不抖动）；`vp-checkbox` / `vp-checkbox-group` 同步新增 `type="check-only"`；两个组组件均新增 `themeColor` 属性用于统一覆盖选中色（单项 `themeColor` 优先）。

## 1.26.0 (2026-12-20)

- **新增可拖拽排序单元格组件 `vp-drag-cell`**：
  - **两阶段平滑拖拽排序**：支持 `column="0"` 流式标签折行与 `column > 0` 单列/多列等宽宫格排布；拖动过程中通过 `transform` 实时预览插空位移而不频繁改写外部 `v-model`，松手后一次性提交最终顺序并派发 `update:modelValue` / `change` / `sort` / `drag-end` 事件。
  - **长按与手柄双交互模式**：默认长按触发（可配置 `longPressDuration`、`activeScale` 与 `vibrate` 震动反馈），等待期间手指滑动超阈值自动取消长按以免干扰页面滚动；开启 `handleMode` 后无需长按即可拖动右侧手柄即时排序（不传 `#handle` 时内置默认拖拽图标），支持 `disabled` 动态禁用。
  - **尾部追加入口与底部删除栏**：提供 `#append` 末尾固定插槽（`showAppend` 控制显隐，不参与排序与删除）；开启 `showClose` 后拖动中在屏幕底部展示语义危险色删除栏（自动适配底部安全区与 `zh-Hans` / `en` 国际化文案，App 端自动启用独立代理浮层规避滚动容器切 `fixed` 异常），支持自定义 `deleteText` / `deleteActiveText` / `#delete-bar` 插槽，暴露 `measure()` / `cancelDrag()` / `isDragging()` 实例方法及 `--vp-drag-cell-*`（含 `-dark`）主题变量。

## 1.25.0 (2026-12-20)

- **新增悬浮按钮组件 `vp-fab`**：
  - **固定四角悬浮与内联双形态**：默认以 `position: fixed` 悬浮在视口（支持 `right-bottom` / `left-bottom` / `right-top` / `left-top` 四角停靠、自定义 `offsetX` / `offsetY` 与 `zIndex`），自动避让顶部与底部全面屏安全区并支持 `topInset` / `bottomInset` 额外避让导航栏/底栏；设置 `:fixed="false"` 可作为内联按钮嵌入普通容器。
  - **多外观与扩展胶囊形态**：提供 6 种语义配色（含 `default` 中性卡片风）× 3 种变体（`solid` / `soft` / `plain`）× 3 档尺寸（`small` / `medium` / `large`）、正圆与圆角方形切换，支持纯色与三参数 `linear-gradient` 渐变背景；默认内置零字体依赖的纯视图十字加号，同时支持 `vp-icon` / 自定义图片图标、传入 `text` 自动横向展开为 Extended FAB 胶囊按钮，以及 `badge` / `dot` 角标、`loading` 加载态与 `disabled` 禁用态。
  - **全端自由拖拽与智能磁吸贴边**：开启 `draggable` 支持移动端触摸与 Web 桌面端鼠标拖拽，提供 `dragAxis`（`all` / `x` / `y`）轴向约束与 `magnetic`（`x` / `y` / `none`）松手平滑吸边，全程钳制在 `gap` 与安全区边界内并响应窗口尺寸变化；派发 `drag-start` / `drag-move` / `drag-end` 事件。
  - **象限感知操作菜单（Speed Dial）**：传入 `actions` 自动升级为可展开操作菜单，提供 `v-model:open` 受控与非受控双模式、`auto` 方向按按钮实时所在屏幕象限自动向上/向下展开且子项标签始终置于屏幕内侧、主图标 45° 旋转或 `activeIcon` 切换、可选背景遮罩（默认不显示），暴露 `open()` / `close()` / `toggle()` / `getPosition()` / `setPosition()` / `resetPosition()` 实例方法、`default` / `action` 作用域插槽及 `--vp-fab-*`（含 `-dark`）主题变量。

## 1.24.2 (2026-12-20)

- **优化 `vp-image` 原生属性平台兼容性**：`lazyLoad` 仅在微信小程序、支付宝小程序与 iOS 端透传原生 `lazy-load` 属性（Android 端默认懒加载不支持修改，Web 与 HarmonyOS 蒸汽模式不支持），`fadeShow` 仅在 Android 端透传原生 `fade-show` 属性。
- **优化 `vp-page-list` 原生能力平台兼容性**：`direction`、`refresher-max-drag-distance` 与 `@scrollend` 仅在 App 与微信小程序端绑定，`@refresherpulling` 仅在 App 与 Web 端绑定，规避非兼容平台的无效属性与事件绑定（Web 端保持最大刷新高度限制与回顶锁兜底）。

## 1.24.1 (2026-12-20)

- **`vp-tree` 树形视图新增 `checkStrictly` 父子不联动模式**：
  - 在多选模式（`checkable`）下支持 `checkStrictly`（默认 `false`），行为与 Element Plus `check-strictly` 一致：勾选/取消勾选及受控 `v-model` 赋值均仅作用于节点自身，不级联影响父节点或子节点，不产生半选态（`getIndeterminateKeys()` / `getIndeterminateNodes()` 返回空数组）。
  - 开启 `checkStrictly` 后，节点的 `disabled` 仅禁用当前节点自身，不再向子节点继承，禁用父节点下未禁用的子节点仍可正常展开与勾选。

## 1.24.0 (2026-12-20)

- **新增倒计时组件 `vp-count-down`**：
  - **灵活的计时来源与格式模板**：支持 `time` 毫秒时长与 `endTime` 截止时间戳（优先级更高）两种来源，`format` 模板支持 `DD` / `HH` / `mm` / `ss` / `S` / `SS` / `SSS` 占位符，模板中缺失的较大单位自动折算进下一级（如 `mm:ss` 显示总分钟数）；`time` / `endTime` 变化时自动重置。
  - **精准计时与长列表合批优化**：基于截止时间点实时校准，切后台返回即刻同步不漂移；内置全局共享时钟将同类倒计时合并到单一周期内批量刷新（无订阅自动停表、到期前精确对齐 `finish`），并适配 App 蒸汽模式 `list-view`（含 `vp-page-list`）的回收复用生命周期（`onRecycle` / `onReuse`）。
  - **两种展示形态与主题**：`text` 纯文本与 `block` 数字色块形态，`default` / `primary` / `success` / `warning` / `danger` 语义配色与 `small` / `medium` / `large` 尺寸，开放 `--vp-count-down-*`（含 `-dark`）深浅色主题变量。
  - **控制与扩展**：`autoStart` 控制自动开始，提供 `start()`（归零后可直接重新开始）/ `pause()` / `reset()` / `getRemain()` 实例方法、`change` / `finish` 事件，以及透传 `current` / `formatted` 的默认作用域插槽用于自定义排版。

## 1.23.2 (2026-12-20)

- **优化 `vp-collapse` / `vp-collapse-item` 折叠动效**：改用实测像素高度同步平滑拉帘过渡（`220ms cubic-bezier(0.4, 0, 0.2, 1)`），移除原有淡入关键帧，消除展开与内容显示不同步、首帧双闪及起手顿挫感；内容保持完整不透明度与箭头旋转同帧同步展开收起，展开完成后自动回写 `height: auto` 以兼容动态内容与嵌套折叠面板，二次展开命中缓存高度即时起步。
- **修复 Android 蒸汽模式与 Web 端折叠动画偶发丢失问题**：App 与 Web 端改用 `UniElement.animate` 显式起止像素高度关键帧驱动（微信小程序端保留 CSS `height` 过渡兜底），彻底解决页面初次进入时默认展开项首次点击收起无过渡的问题，并支持展开或收起中途被打断时按缓动曲线无缝反向折返。

## 1.23.1 (2026-12-19)

- **优化 `vp-tabbar` 点击反馈**：移除常规标签项的点击按压背景色块与中间凸起按钮（`midButton`）的按压透明度反馈，并在 Web 端禁用默认触屏高亮，同步移除 `hoverStayTime` 属性与 `--vp-tabbar-hover-bg` 主题变量。
- **优化组件内部共享依赖**：将 App 蒸汽模式深色主题状态监听模块（`theme-state.ts`）从 `vp-collapse` 提升至公共工具目录 `utils/theme-state.ts`，消除 `vp-navbar` 对折叠面板目录的跨组件耦合。
- **示例与文档目录分类细化**：将原有的「基础与反馈」拆分为独立的「基础组件」与「反馈组件」两个分类，便于快速检索定位。

## 1.23.0 (2026-12-19)

- **新增导航栏组件 `vp-navbar`**：
  - **跨端顶部安全占位与小程序胶囊避让**：默认高度 `44px` 对齐原生导航栏，内置 `safeAreaInsetTop`（`var(--status-bar-height, 0px)`）与 `statusBarHeight` 手动覆盖；微信小程序端自动读取右上角胶囊几何尺寸并预留右侧避让内边距（`avoidCapsule`），同时对称收缩居中标题区域，避免遮挡与重叠。
  - **灵活的标题、返回与首页双键胶囊**：支持主标题 + 副标题（单行超长自动省略）、`center` / `left` 两种标题对齐方式、左侧返回与 `showHome` 双键胶囊 / 独立首页图标；提供 `autoBack`、`backDelta`、`beforeBack` 同步/异步拦截钩子及 `homeUrl` / `homeOpenType`（单页栈自动回退首页）。
  - **多表面风格、沉浸式滚动渐显与插槽扩展**：背景层与内容层解耦，支持纯色与三参数 `linear-gradient` 渐变、毛玻璃模糊（`blur`）、`transparent` 全透明、`shadow` 阴影、`border` 分割线以及 `immersive` + `scrollTop` / `scrollThreshold` / `immersiveColor` 滚动渐显；提供 `fixed` 固定吸顶与 `placeholder` 等高占位、`#left` / `#title` / `#right` / `#bottom` 作用域插槽、`layout` 事件、`getMetrics()` / `refresh()` 实例方法及 `--vp-navbar-*`（含 `-dark`）全套主题变量。
- **新增底部标签栏组件 `vp-tabbar`**：
  - **多外观形态与底部安全区占位**：默认高度 `50px` 对齐原生 `tabBar`，支持经典通栏贴底（可选 `round` 顶部双圆角）与圆角悬浮胶囊岛（`shape="floating"`）外观形态；默认自适应全面屏底部安全区（`safeAreaInsetBottom` / `safeAreaBottom` 手动覆盖），支持 `fixed` 固定底栏与 `placeholder` 零抖动等高文档流占位。
  - **双态图标、角标红点与中间凸起大按钮**：数据驱动 `items` 支持 `icon` / `activeIcon` 双态图标与 `image` / `activeImage` 自定义图片自动切换、数字 `badge`（支持 `badgeMax` 上限截断与 `showZeroBadge`）及 `dot` 红点提示；支持 `midButton` 中间凸起发布大按钮（可定制尺寸、上抬偏移、纯色或三参数 `linear-gradient` 渐变背景与独立 `mid-click` 事件）。
  - **丰富视觉与交互扩展**：支持 `blur` 半透明毛玻璃背景、`indicator`（`none` / `pill` 柔和胶囊背板 / `dot` 极简圆点）、`disabled` 单项禁用、带并发防重入的同步/异步 `beforeChange` 切换拦截、`route` 内置页面跳转、`click-item` 重复点击当前项回调、`#item` / `#icon` / `#text` / `#badge` 作用域插槽、`layout` 事件、`getMetrics()` / `refresh()` 实例方法及 `--vp-tabbar-*`（含 `-dark`）深浅色主题变量。

## 1.22.0 (2026-12-19)

- **新增安全区域组件 `vp-safe-area`**：
  - **纯占位与内容包裹双形态**：不传默认插槽时作为轻量安全区占位块，传入默认插槽后自动切换为包裹容器并通过作用域插槽透传实时安全区距离 `{ insets }`；支持 `bottom` / `top` / `left` / `right` / `vertical` / `horizontal` / `all` 七种方向预设，并支持通过 `edges` 数组自由组合任意边。
  - **跨端顶部状态栏、最小兜底与额外留白**：默认基于原生 `env(safe-area-inset-*, 0px)` 自适应 App 页面与设备安全区，提供 `statusBar` 切换顶部为 `var(--status-bar-height, 0px)` 以适配自定义导航栏与微信小程序状态栏；支持 `minSize`（无手势条设备最小兜底）、`extra`（安全区外叠加留白，不依赖 `calc()`）、`inset` 手动覆盖及 `disabled` 动态收起安全区（适用于软键盘弹起场景）。
  - **贴边固定定位、自动占位与主题表面色**：支持 `fixed` 单边固定定位（兼容如 `position="bottom"` 搭配 `edges="['bottom','left','right']"` 的横屏固定底栏）、`placeholder` 自动文档流等尺寸占位、`zIndex`、`background` 与深浅色自适应 `surface` 底色，暴露 `getInsets()` / `refresh()` 实例方法、`change` 事件与 `--vp-safe-area-bg` / `--vp-safe-area-surface-bg`（含 `-dark`）主题变量。

## 1.21.0 (2026-12-19)

- **新增折叠面板组件 `vp-collapse` / `vp-collapse-item`**：
  - **多开、手风琴与独立形态**：支持 `v-model` 受控与非受控（`defaultValue`）双模式，严格区分数字 `0` 与字符串 `'0'`，未传 `name` 自动分配不冲突序号；支持 `accordion` 手风琴互斥、`vp-collapse-item` 脱离容器独立使用（`v-model:open` / `defaultOpen`）以及多层嵌套隔离。
  - **三种外观与丰富头部能力**：内置 `default`（通栏连续，自动隐藏末项底线）、`inset`（内嵌圆角分组）与 `card`（独立分块卡片）三种外观变体；支持 `icon` / `iconColor` / `label` / `value`、左右箭头位置（`arrowPosition`）、`disabled` / `readonly` / `showArrow` 及 `#title` / `#label` / `#value` / `#icon` / `#arrow` / `#default` 六个作用域插槽。
  - **高性能动效、异步拦截与批量控制**：遵循蒸汽模式性能规范，展开时一次性切换容器高度并配合固定尺寸箭头容器旋转过渡 + 内容轻量淡入位移关键帧，避免下方节点逐帧重排；内置 App 蒸汽模式深色按压态防闪白处理、默认 `lazyRender` 懒渲染与可选 `destroyOnClose`、支持并发防重入的异步 `beforeToggle` 拦截钩子，以及 `toggleAll`（默认保护禁用项）/ `open` / `close` / `toggle` / `getActiveNames` 实例方法。

## 1.20.0 (2026-12-19)

- **新增滑块组件 `vp-slider`**：
  - **纯视图跨端交互**：不依赖内置 `<slider>` 与 `uni-form` 模块，统一覆盖 App（Android / iOS / HarmonyOS）、Web（触屏与桌面端 `window` 鼠标拖拽）与微信小程序；支持多指触控隔离、快速点击测量挂起兜底及 `measure()` 暴露方法。
  - **完整数值与区间能力**：支持单滑块与区间双滑块（`range`，任一手柄可平滑拖过另一手柄自动翻转区间，两手柄重叠时向任意方向自然分离）、水平与垂直布局（`vertical` + `height`）、整数与小数步长（最大小数位整数域归整，消除 IEEE-754 尾差，非整除末段靠近上限自动吸附至精确 `max`）。
  - **刻度、气泡与表单联动**：支持步长间断点（`showStops`，超 100 自动防节点爆炸）、可点击跳转刻度标注（`marks`）、`showTooltip`（`'dragging'` / `'always'` / `'never'` / boolean）与 `formatTooltip` 格式化、末端数值展示（`showValue`）、4 档尺寸与自定义颜色粗细、`#thumb` / `#end-thumb` 自定义滑块插槽、`disabled` / `readonly` 及 `vp-form-item` 表单校验自动联动。
- **文档、演示与回归校验同步**：
  - 新增 `vp-slider` 演示页、组件文档（`docs/components/slider.md`）、主题变量文档、AI Skill 速查包，新增 `tools/verify-slider.mjs` 纯逻辑回归测试并纳入 CI 质量门禁（500 项 WCAG AA 对比度校验全量通过）。

## 1.19.1 (2026-12-19)

- **新增中国农历与二十四节气转换工具（`utils/lunar.ts`）**：
  - 遵循国家标准《GB/T 33661-2017 农历的编算和颁行》（东经 120° 北京时间 UTC+8），内置 1900–2100 年 20 位压缩农历码表与 2-bit 二十四节气查表，完整连续覆盖 `1900-01-01` 至 `2100-12-31`，零第三方依赖且不依赖平台 `Intl` 扩展，App / 微信小程序 / Web 端表现完全一致。
  - 统一从 `@/uni_modules/vapor-ui/utils` 导出 `solarToLunar`、`getSolarTerm`、`getLunarFestival`、`getSolarFestival`、`getLunarDayLabel`、`getLunarYearGanZhi`、`getLunarYearZodiac` 及 `LunarDate` 类型，精确处理 2025–2029 连续五年腊月廿九除夕、2030 大年三十回归、闰月（含 2033 闰冬月）与闰月不计传统节日等历法边界。
- **`vp-calendar` 内置农历与节气节日支持**：
  - 新增 `showLunar`（默认 `false`）与 `showFestival`（默认 `true`）属性，底部副文案严格按 `formatter` > `markers.bottomText` > 传统节日 / 公历节日 / 24 节气 > 农历初一月份名 > 农历日优先级渲染，新增 `--vp-calendar-festival-color`（含 `-dark`）主题变量用于节日与节气主色高亮。
  - 完整复用现有 `flatten` 拍平结构（零新增渲染节点），并在开启 `showLunar` 时于 `select` / `change` / `confirm` / `shortcut` 事件载荷及 `getSelected()` 返回值中自动附带 `payload.lunar`（干支纪年、生肖、农历月日、节气与节日）。
- **文档、演示与回归校验同步**：
  - 更新 `vp-calendar` 演示页（新增「农历与节气节日」弹窗项与内嵌「显示农历」切换开关）并同步 Web 在线预览产物；新增 [农历工具 solarToLunar](/tools/lunar) 独立文档页，同步更新 `calendar` / `theming` / `getting-started` / `README` 与 AI Skill 速查包，扩充 `tools/verify-calendar.mjs`（含 73,414 天全区间连续性与 492 项对比度校验）。

## 1.19.0 (2026-12-19)

- **新增日历选择器组件 `vp-calendar`**：
  - **单选月历与双形态**：支持基于 `vp-popup` 的底部弹窗与 `inline` 内嵌展示，提供 `v-model` / `v-model:show` 双向绑定、`valueFormat` 自定义输出格式（支持 `'timestamp'` 毫秒时间戳），自动联动 `vp-form-item` 表单校验与内置国际化（`zh-Hans` / `en`）。
  - **快捷选择与流畅导航**：内置「今天 / 昨天 / 明天 / 一周前 / 一周后」横向快捷条并支持自定义 `shortcuts`（值支持字符串、时间戳、`Date` 或动态工厂函数，自动联动范围禁用），支持 `:show-confirm="false"` 点选即关；内置 3 槽循环 `swiper` 左右滑动切月、上下年/月按钮与面板内 4×3 年月速选跳转，提供 `goToMonth()` / `goToToday()` / `selectDate()` / `getSelected()` 暴露方法。
  - **动态行高、月份水印与日期标注**：按当月真实周数自动渲染 4/5/6 行（不浪费底部多余行），支持网格底层居中浅色月份数字水印（`showMonthMark`）、周一/周日起始列（`firstDayOfWeek`）、日期上下界（`minDate` / `maxDate`）、自定义禁用回调（`disabledDate`）、静态 `markers`（上下角标文字、标记圆点、禁用态）与 `formatter` 钩子。
  - **高性能渲染设计**：日历网格、星期栏与年月速选格全量应用 `flatten` 拍平，高频日期点击通过外层单容器 + `getBoundingClientRectAsync()` 坐标反算实现（零单元格事件监听），弹窗关闭动画结束后卸载内部日历面板以减轻页面首屏压力；前景网格与背景水印采用非拍平同级 `z-index` 分层，避免 App 端拍平子树层叠倒置。
- **既有高频组件定向 `flatten` 拍平优化**：
  - 依据 uni-app x 官方性能指南与鸿蒙「至少两个相邻节点同时拍平」原则，对全库 40 个组件完成拍平审计后实施克制、零副作用的定向优化：
    - `vp-picker`（连带受益 `vp-datetime-picker`）：`<picker-view-column>` 内滚轮项（`.vp-picker__item` + `.vp-picker__item-text`）成对拍平。
    - `vp-select`：虚拟列表（`list-view`）与普通列表（`scroll-view`）默认选项行内部（复选框/文案/单选勾与内部图标）及定位骨架屏行成组拍平，外层行容器保持非拍平以保留按压态、`@click` 与 `#option` 自定义插槽。
    - `vp-tree`：节点行右侧标签区（单行省略文本与搜索高亮多段 `<text>`）成组拍平，保留行点击、箭头旋转过渡动画与复选框交互。
- **文档、测试与工程规范同步**：
  - 新增 `vp-calendar` 演示页、文档、主题变量、`tools/verify-calendar.mjs` 回归测试（及 490 项 WCAG AA 对比度全量校验），更新 AI Skill 速查包与 uni-app x 蒸汽模式性能优化自检清单。

## 1.18.1 (2026-12-18)

- **修复 `vp-search` 受控模式、对齐与状态边界问题**：
  - `onActionClick` 统一按受控 / 非受控模式取值（与 `onConfirm`、`showClear` 一致），避免父级拦截更新或 Web 端 IME 组词未上屏时派发未同步值 / 拼音草稿。
  - `placeholder-class` 动态联动 `inputAlign`（`center` / `right`），解决微信小程序与部分原生端占位文案未同步对齐的问题。
  - `innerFocus` 初始化与监听联动 `disabled` / `readonly`，禁用或只读时自动复位，避免解除禁用后意外弹起键盘；`onBlur` 与 `onClear` 兜底复位 Web 端 `isComposing` 状态；为 `leftIcon`、`background`、`boxBackground` 补充空值与空白字符防御。
- **优化 `vp-search` 跨端布局样式并补全文档**：
  - `.vp-search__left` 补充 `flex-shrink: 0`、`.vp-search__box` 补充 `min-width: 0`，防止窄容器挤压；新增只读态文字样式类（浅/深色模式及 Web 端不置灰）与 App 端图标光学对齐修正；在 `docs/components/search.md` 补全 `Slots` API 表格。

## 1.18.0 (2026-12-18)

- **新增遮罩层组件 `vp-overlay`**：
  - 全屏遮罩容器，采用与 `vp-popup` / `vp-modal` 同源的节点常驻 + CSS `transition` 策略，规避 App 端反复卸载 `position: fixed` 节点残留原生触摸层的问题；支持退场立即释放触摸（`pointer-events: none`）与退场中途平滑回弹。
  - **同级分离结构**：遮罩背景与默认插槽内容拆为同级节点，点击插槽内容区域不会误冒泡关闭遮罩；遮罩拦截 `touchmove.stop.prevent` 防背景滚动穿透，内容容器仅 `touchmove.stop` 保持内部 `scroll-view` 正常滚动，Web 端同步接入共享滚动锁 `utils/scroll-lock.ts`。
  - **视觉与交互能力**：支持 `opacity`（`0 ~ 1`，仅作用于遮罩背景）、`background` 自定义底色、`blur` 背景毛玻璃高斯模糊（基于 `backdrop-filter`，不模糊插槽内容）、`duration` 自定义过渡时长（`0` 为无动画）、`center` / `position`（五向停靠与左上角自由排布）、`mask` 无遮罩收缩模式、`contentFade` / `contentWidth` / `contentHeight`、`maskClosable`、`zIndex`（默认 `9995`）、`customMaskClass` 与 `click` / `open` / `opened` / `close` / `closed` / `active-change` 事件，内置浅/深色模式及 `--vp-overlay-bg` / `--vp-overlay-bg-dark` 主题变量。
  - **`vp-modal` / `vp-popup` / `vp-loading` 复用重构**：`vp-modal`、`vp-popup`（含其承载的 `vp-action-sheet` / `vp-picker` / `vp-datetime-picker`）与 `vp-loading` 全屏遮罩模式均重构为基于 `vp-overlay` 遮罩层构建，统一复用常驻显隐状态机、触摸拦截与共享 Web 滚动锁（全库消除重复滚动锁代码），同时完整保留 `--vp-modal-mask` / `--vp-popup-mask` / `--vp-loading-overlay-bg` 主题变量、无遮罩容器收缩、面板动效与全部既有 API 行为。
  - 同步补全演示页、组件文档、`tools/verify-overlay.mjs` 回归测试与 AI Skill 速查包。

## 1.17.1 (2026-12-18)

- **输入与选择组件无边框形态及对齐增强**：
  - `vp-input`、`vp-textarea`、`vp-select` 新增 `variant="none"` 无样式变体，去除边框、背景、圆角与内边距（禁用 / 只读 / 展开态及深色模式均保持无框透明底，且不写入 `themeColor` 边框色），便于直接嵌入卡片表单项等外框容器。
  - `vp-input` 与 `vp-select` 新增 `inputAlign`（`'left' | 'center' | 'right'`，默认 `'left'`），与 `vp-search` 对齐；`vp-input` 同步对齐输入文字与占位文案，`vp-select` 同时支持单选文案与多选标签对齐。
- **表单分隔线体验优化**：
  - `vp-form` 内部维护表单项登记顺序（不依赖 `prop`），开启 `border` 后自动隐藏最后一项底部分隔线；`vp-form-item` 新增 `border?: boolean | null`（默认 `null` 跟随表单），支持单项显式开启或关闭底部分隔线。
- **主题分割线配色统一**：
  - `theme.scss` 中 `$vp-divider` / `$vp-divider-dark` 与 `$vp-border` / `$vp-border-dark` 统一为 `#dcdfe6` / `#2b323b`，`vp-page-list` 浅色分割线同步改用 `$vp-divider`；同步补全无边框表单演示、组件文档与 AI Skill 速查包。

## 1.17.0 (2026-12-18)

- **新增内置轻量函数式国际化体系（`locale`）**：
  - 零第三方依赖，默认内置简体中文（`zh-Hans`），英文语言包（`@/uni_modules/vapor-ui/locale/lang/en`）及自定义语种按需导入、完整支持 Tree-Shaking；支持 BCP 47 语言标签归一化（`zh-CN`/`zh_CN` → `zh-Hans`、`zh-TW`/`zh-HK` → `zh-Hant`、`en-US` → `en`）、点路径查找、`{var}` 占位符插值、回退链、`addLocale()` 局部词条热覆写及深合并防原型污染。
  - **跨端系统语言跟随**：新增 `getSystemLocale()`、`followSystemLocale()` 与 `syncSystemLocale()`，Web / 微信 / 支付宝小程序自动通过 `uni.getLocale()` / `uni.onLocaleChange()` 实时同步，App 端通过条件编译读取 `uni.getAppBaseInfo()` / `uni.getDeviceInfo()`（零新增原生模块与权限），未命中已注册语种时静默回退默认语言。
  - **全库组件与工具全面接入**：完成 `vp-action-sheet`、`vp-modal`、`vp-picker`、`vp-datetime-picker`（含年月日时分滚轮单位）、`vp-empty`（5 种场景预设）、`vp-image`、`vp-page-list`、`vp-read-more`、`vp-search`、`vp-select`、`vp-tree`、`vp-upload` 共 12 个组件，以及 `utils/form.ts`（12 条表单默认校验提示）与 `utils/request/utils.ts`（10 个网络错误码描述）的国际化改造，保留组件显式 `props` 最高优先级及空串隐藏语义。

## 1.16.0 (2026-12-18)

- **新增表单下拉选择组件 `vp-select`**：
  - 跟随表单控件等宽展开的浮层下拉选择器（类似 Element Plus `el-select`），下方空间不足时自动向上翻转；采用全屏透明遮罩拦截面板外与触发框上的 `touchmove` 及 Web 端滚轮事件，避免展开期间底层页面拖动导致浮层脱节，且不改动 `html`/`body` 的 `overflow` 防止 H5 页面回顶。
  - **单选 / 多选标签与表单联动**：支持数字 `0` 与字符串 `'0'` 严格区分、可清空（`clearable`）与整框禁用；多选态（`multiple`）以可单独移除的 Tag 标签呈现并派发 `remove-tag`，支持 `collapse-count` 折叠超出项为 `+N` 及多行标签自动增高重定位；四档尺寸（`mini` / `small` / `medium` / `large`，下拉面板行高/字号/图标同步联动）与三种外观（`outlined` / `filled` / `underline`）对齐 `vp-input`，并自动联动 `vp-form` / `vp-form-item` 校验。
  - **搜索、分页、虚拟长列表与扩展插槽**：支持自定义 `label-key` / `value-key` / `disabled-key`（`disabled-key` 同时支持字段名字符串与 `(item, index) => boolean` 函数），复用 `utils/function` 的 `debounce` 支持本地筛选（`filter-mode="local"`）与远程搜索分页重试（`filter-mode="remote"`、`@search` / `@load-more` / `@retry`）；内置常规 `scroll-view` 与虚拟长列表 `virtual`（`list-view` + `list-item`）双模式，支持超长文本单行省略与 `wrap` 换行、深处选中项自动居中回显定位及 `#option` / `#empty` / `#loading`（默认内置轻量骨架占位）三个插槽。

## 1.15.3 (2026-12-17)

- **阻断与 App 端 CSS 兼容性修复**：
  - `vp-tree`：补齐缺失的 `joinClasses` 导入（修复非空树渲染抛出 `ReferenceError`），为 `.vp-tree__search-bar` / `.vp-tree__row` / `.vp-tree__check-box` 补齐 `display: flex` 避免微信小程序布局堆叠；同时优化 `normalizeExternalCheckedKeys` 剪枝、跳过 `v-model` 自回流、`watch(treeItems)` 捕获懒加载/原地增删，并在反选子节点时清理祖先残留 key。
  - `vp-popup`：无遮罩模式改按 `position` 收缩定位容器（替代父级 `pointer-events: none`），修复 App 端面板与关闭按钮无法点击的问题；无遮罩时 Web 端不再锁背景滚动，安全区 `env()` 补齐 `, 0px` 回退。
  - `vp-loading` / `vp-checkbox` / `vp-radio` / `vp-toast` / `vp-read-more`：全面消除 App 端不支持的嵌套 `var(--a, var(--b, fallback))` 与 CSS 变量嵌套赋值，`vp-loading-card` 的 `max-width` 改为 App 合法的 `260px`；`vp-checkbox` / `vp-radio` 通过内联同步写入 `--vp-*-primary-dark` 保持 `themeColor` 深浅色一致生效。
- **表单与输入体系修复**：
  - `vp-form` / `vp-form-item` / `utils/form.ts`：修复 `skipNextChange()` 微任务顺序倒置（防止 `resetFields()` 误触校验与 `setValue()` 重复校验）、`lastEmittedModel` 改用 `toRaw()` 判等避免误取消异步校验、`formRulesForTrigger` 结合字段默认触发时机防 `submit` 规则在 `blur`/`bind` 被误触发、`vp-form-item` 监听自身 `props.rules` 动态变化并避免 `blur` 打断在途 `validating`；修复 `validateFunction` 的 `callback(false)` / `callback(true)` / `callback(new Error())` 语义、`url-https`/`url-web` 大小写不敏感与 `deleteFormPath` 尾部数组收缩。
  - `vp-search` / `vp-number-box` / `vp-input` / `vp-textarea` / `vp-switch` / 选择组：修复 `vp-search` 非受控 `maxlength` 截断清空内容、补齐 Web IME 保护与受控回正；修复 `vp-number-box` 非受控同步、清空后加减按钮死锁、越界步进偏差与严格十进制校验；修复 `vp-input` / `vp-textarea` 下划线变体禁用态权重、Web IME 防重、`onClear` 受控回正、`autoFocus` 兼容与 `vp-textarea` 较小 `height` 被 `min-height` 锁死问题；修复 `vp-switch` 短文案对齐与折行，补全选择组 `disabled` 防御与全库遗漏的 `display: flex`。
- **基础展示、弹层与选择器修复**：
  - `vp-button` / `vp-text` / `vp-tag` / `vp-read-more` / `vp-circle-progress` / `vp-line-progress` / `vp-card` / `vp-row` / `vp-col` / `vp-icon` / `vp-badge`：补齐 `vp-button` 小程序 `stopPropagation` 守卫、`iconGlyphs` 判空与 `customTextClass` 单层挂载；修复 `vp-text` / `vp-tag` 小程序默认插槽 `customTextClass` 丢失与非小程序双层 `<text>` 覆盖 `customClass` 配色、`vp-text` 小数 `lines` 边界、`vp-tag` 全端 `align-self: flex-start`；`vp-read-more` 补齐 `danger`/`info`、`iconSize` 归一化与实测行高复位；`vp-circle-progress` / `vp-line-progress` 收敛合法尺寸并新增 `customTextClass`；修复 `vp-card` 副标题换行空格与 `vp-row` / `vp-col` 按事件引用精准去重（无 `@click` 的列不再吞掉父行点击）。
  - `vp-toast` / `utils/toast.ts` / `vp-picker` / `vp-datetime-picker` / `vp-modal` / `vp-action-sheet`：修复无宿主或 `onLoad`/`setup` 早于宿主挂载触发常驻提示导致的跨页幽灵弹窗；修复 `vp-datetime-picker` 紧凑数字（`YYYYMMDDHHmm`）与欧式（`DD/MM/YYYY`）格式优先按 `valueFormat` 解析、非法月日校验及边界变化重钳制缓存；修复 `vp-picker` App 端 `linear-gradient(to bottom/to top)` 暗色蒙层、`onAppThemeChange`/`onOsThemeChange` 主题监听与多列原地更新；`vp-modal` 新增 `zIndex` 属性并加固页脚不压缩；`vp-action-sheet` 改按窗口高度与项高动态启用滚动。
- **列表、媒体、导航与测试文档**：
  - `vp-tabs` / `vp-page-list` / `vp-upload` / `vp-image` / `vp-cell`：修复 `vp-tabs` 短内容 `targetScrollLeft` 漏钳 `max <= 0`、`measureLayout` 改用同一次 `Promise.all` 并发采样与 `restartMeasure` 清旧坐标；修复 `vp-page-list` 在 `backTopHideDistance === 0` 时无法隐藏回顶按钮及切入受控 `:list` 状态残留；`vp-upload` 新增上传并发队列（上限 4）、`TaskRecord.settled` 幂等结算、对齐 `deriveUploadKey` 字段优先级、`deep` 监听 `modelValue`、微信小程序 `count`/`maxDuration` 参数钳制与预览空串过滤；优化 `vp-image` 同源 `src` 短路及 `vp-cell` 长 `value` 不压没左侧标题。
  - 同步补充 `tools/verify-utils.mjs` 与 `tools/verify-picker.mjs` 回归用例，并在 `docs/components/tabs.md` 补齐 `measure()` 暴露方法文档。

## 1.15.2 (2026-12-17)

- **修复（`vp-tabs` App 端下划线不显示）**：
  - 修复未传入 `active-class` 时 `syncIndicatorColor()` 调用 `setProperty('background-color', '')` 导致 App 原生渲染层将默认下划线清空为透明的问题，未写入过自定义颜色时不再覆盖 `.vp-tabs__indicator` 默认/深色主题背景。
  - 修复动态清空 `active-class` 后的颜色恢复策略：Web 端调用 `removeProperty`，App 端自动从激活文字读取默认主题色回填；微信小程序端保留 `#ifdef MP-WEIXIN` 下的 `currentColor` 通道并锁定高度/内边距/边框防外部样式污染。

## 1.15.1 (2026-12-17)

- **核心缺陷修复（上传与展开更多）**：
  - `vp-upload`：拆分静默内部中断 `abortInternal`，修复外部 `v-model` 更新、卸载或 `clear()` 时中断任务反向覆盖父级绑定值与多发事件的问题；补齐选择器/上传生命周期守卫、`startHttpUpload` 异常兜底、Android `content://` 安全扩展名、鸿蒙 `tempFilePaths` 兜底、微信 `mix` 与原图预览优先。
  - `vp-read-more`：`expanded` 默认值改为 `null` 区分非受控与受控模式；空文本与测量重试失败自动清零高度；拆分 `customTextClass` 防容器内边距污染行高测量，并监听 `uni.onWindowResize` 随视口重测。
- **表单、输入与选择器增强**：
  - `vp-form` / `vp-form-item` / `utils/form.ts`：修复规则查表、reactive 规则快照、`RegExp`/`Date` 比对、失焦去重范围、换 `prop` 清理校验、危险路径全量预检、`validateExpression` 异常保护与 `validateFunction` 支持 `Error` 实例。
  - `vp-input` / `vp-textarea` / `vp-number-box` / `vp-checkbox` / `vp-radio` / `vp-switch`：补齐 `innerFocus` 聚焦兼容、受控过滤回正、Web 端 IME 组词保护、数字框失焦 `@change` 与外部改值同步、禁用态对比度及卸载可靠注销。
  - `vp-picker` / `vp-datetime-picker`：修复空 `children: []` 按单列识别、级联父层失配不沿用旧分支子值、异步列加载初值回显、跨帧禁用回弹、暗黑主题蒙层适配、`minuteStep` 下界进位、倒置边界重解析及自定义 `valueFormat`（含 `[...]` 转义）反向解析。
- **弹层、容器、展示、布局与图标优化**：
  - `vp-popup` / `vp-action-sheet` / `vp-modal` / `vp-loading` / `vp-empty` / `vp-search`：修复悬浮关闭按钮避让安全区、超 7 项动作面板纵向滚动（`direction="vertical"`）、模态框按 `uni.getWindowInfo()` 动态计算最大高度（规避 App 端不支持百分比 `max-height`）、加载指示器浅色 3:1 对比度、空态大图标自动扩圆与搜索框表单失焦校验联动。
  - `vp-page-list` / `vp-tree` / `vp-tabs` / `vp-image` / `vp-toast` / `vp-circle-progress` / `vp-line-progress`：升级分页列表浅/深色状态文案与加载环对比度达标 WCAG AA、修复回顶与在途请求竞态、树形组件搜索态全树可选性判定与禁用继承、标签栏分离 `Map` ref 与视口变化重测。
  - `vp-button` / `vp-text` / `vp-tag` / `vp-badge` / `vp-card` / `vp-cell` / `vp-cell-group` / `vp-row` / `vp-col` / `vp-icon`：解耦卡片/单元格 `click` 与 `hover`、`vp-cell-group` 联动子项边框、移除 `vp-cell` 不支持的百分比 `max-width`、嵌套栅格点击防穿透与 `span + offset <= 12` 收敛、补齐 `customTextClass` 与小程序端排版；`vp-icon` 默认字号不压制 `customClass`、补充截断图标名标准别名并移除 `icons.ts` 顶层副作用恢复 Tree-Shaking；全库 37 组件 SCSS 显式补齐 `display: flex`。
- **公共工具、质检门禁与文档同步**：
  - 修复 `utils/request` 上传下载 `abort()` 令牌监听器泄漏、`isBinaryData` 误判与 `fulfilled: null` 拦截器兼容；加固 `style.ts` / `layout.ts` / `scroll-lock.ts` / `toast.ts` / `persist.ts`。
  - 升级 `tools/contrast-check.js`（批量编译提速、覆盖 `rgba` 与多容器宿主及全部加载图形，434/434 全部达标），新增 `tools/verify-utils.mjs` 并接入 GitHub Actions 质量门禁；同步更新 `page-meta.json`、精简 `uni_modules/vapor-ui/readme.md`、完善在线文档与 AI Skill 速查包。

## 1.15.0 (2026-12-16)

- **新增弹层底座与动作面板**：
  - `vp-popup` 弹出层：支持 `bottom` / `top` / `left` / `right` / `center` 五个方向、自动方向圆角、可选标题栏与悬浮关闭按钮、顶部/底部安全区适配、退场防穿透平滑过渡，以及抽离至 `utils/scroll-lock.ts` 的 H5 公共滚动锁（与 `vp-modal` 共享引用计数）。
  - `vp-action-sheet` 动作面板：基于 `vp-popup` 构建，支持标题/说明、语义色、左侧图标、二级说明、禁用与加载态、关闭防重入及自定义内容插槽。
- **新增独立状态与搜索组件**：
  - `vp-loading` 加载指示器：支持 `circular` 圆环旋转与 `dots` 三点脉冲、尺寸/配色定制、水平/垂直布局与全屏遮罩卡片模式（支持 `lockScroll`）。
  - `vp-empty` 空状态：内置 `default` / `search` / `network` / `error` / `permission` 五种预设，支持自定义图片、标题、快捷按钮与多插槽扩展。
  - `vp-search` 搜索框：支持胶囊/方形样式、清爽无聚焦边框视觉、外层容器 `background` 与内层输入盒 `boxBackground` 独立配色、清除按钮、只读跳转（`click-input`）、右侧动作按钮与前后扩展插槽。
- **新增表单选择器体系**：
  - `vp-picker` 滚轮选择器：基于原生 `picker-view` + `vp-popup`，自动识别单列、多列与 `children` 级联数据结构，支持禁用项自动跳过回弹、弹窗展示后延迟挂载滚轮以保障 App 蒸汽模式正常滚动、`inline` 内嵌模式、动态切换列数据与 `vp-form-item` 校验联动。
  - `vp-datetime-picker` 日期时间选择器：基于 `vp-picker` 构建，支持 `date` / `datetime` / `time` / `year-month` / `year` 五种模式、闰年天数与简写边界（如 `max-date="2026"`）自动钳制、`minuteStep` 分钟步长及 `timestamp` / 自定义模板输出。
- **同步与工具修复**：补齐 7 个组件的演示页、VitePress 文档、首页入口、H5 在线预览产物（`docs/public/demo`）、AI Skill 速查包，新增 `tools/verify-picker.mjs` 回归测试，并修复 `tools/build-demo.mjs` 在 Windows Node 22 中文路径下 `fs.cpSync` 崩溃问题。

## 1.14.9 (2026-12-16)

- **图标与基础工具**：修复 `tools/build-icons.js` 生成非法双竖线 `IconName` 联合类型与过时变量名并重建图标产物；修复 `style.ts` 数组类名与尺寸归一化、`layout.ts` 12 分栏百分比累加超 `100%`、`date.ts` 微秒 / 空格时区 / 负时间戳 / 字面量转义、`function.ts` `debounce`/`throttle` 无挂起 `flush` 与闭包残留、`id.ts` 冷启动撞车与空参兜底，以及 `persist.ts` 的 `paths: []` / 嵌套路径 / 原型污染防御 / 去重写入。
- **网络请求（`utils/request`）**：闭合 `types.ts` 未闭合注释；省略 `uni.request` / `downloadFile` / `uploadFile` 中的 `null` 可选字段以兼容微信小程序；修复预检取消竞态与全退出路径资源释放、快捷方法参数覆盖顺序、重复 `abort` 覆盖原因、`mergeConfig` header 优先级及 RFC 3986 scheme 校验，并在 `utils/index.ts` 补齐缺失导出。
- **上传与表单体系**：修复 `vp-upload` 自身 `update:modelValue` 回流误触发 `abortAll()` 导致并发互杀、Android `content://` 拷贝竞态、扩展名前导点与 `mode="list"` 重试入口缺失；修复 `vp-form` / `vp-form-item` / `utils/form.ts` 规则互斥漏检、`/g` 正则震荡、4 参异步 `callback`、同步回流与单路径数组解析；移除 `vp-textarea` 违规 `box-sizing: border-box`，修复 `vp-input` / `vp-textarea` / `vp-checkbox` / `vp-radio` / `vp-switch` / `vp-number-box` 的 `null` 值崩溃、代理对截断、动态换值串台、异步卸载竞态与浮点精度等问题。
- **展示与交互组件**：修复 `vp-icon` 原型查表、`vp-text` / `vp-tag` 小程序插槽更新与多行省略、`vp-read-more` 受控展开与行高测量、`vp-image` 空 `src` 死等与跨帧重试、`vp-col` 点击阻断外层容器、`vp-badge` `<text>` 变换失效与 `NaN` 显示、`vp-circle-progress` 跨 50% 过渡跳变、`vp-modal` 首帧点击穿透、`vp-toast` 多页宿主隔离与离页清理常驻提示、`vp-tabs` 测量竞态与动态缩容滚动偏移、`vp-tree` 环路防护与禁用节点勾选推导，以及 `vp-page-list` 项类型冲突、受控空列表不显示 `#empty` 与并发下拉刷新卡死等问题。
- **配置与文档**：`package.json` 补充微信小程序 `treeShaking` 声明，`theme.scss` 补齐 `$vp-color-error-*` 别名并修正注释，`readme.md` 补全请求与上传工具文档。

## 1.14.8 (2026-12-16)

- **修复（H5 下拉刷新限高）**：修复 `vp-page-list` 在 Web（H5）端下拉刷新可一路拉到底的问题；新增 `refresherMaxDragDistance` 属性（默认取 `refresherThreshold × 2`，即 `120px`，不小于 `refresherThreshold`），App / 微信小程序透传至 `list-view`，Web 端直接限制内置 `.uni-scroll-view-refresher` 容器的 `maxHeight` 并同步收敛 `refresher` 插槽的 `distance`。
- **优化（`vp-modal` 平滑过渡）**：在保持节点常驻、`display: none` 隐藏规避 App 端残留触摸层的前提下，改用 CSS `transition`（`180ms` ease-out）实现遮罩渐显与面板 `0.9 → 1` 缩放过渡；关闭时立即设为 `pointer-events: none` 防止过渡期拦截触摸，退场期间再次打开可直接从中间态平滑回弹。

## 1.14.7 (2026-12-16)

- **性能优化**：优化 `vp-page-list` 的 `list` 属性响应式链路，改为通过 `renderList` 直接透传外部响应式数组（消除每次变更的数组浅拷贝开销），完整支持初始空数组及后续 `push` / `splice` / 原地替换元素 / 直接修改单条字段 / `sort` / `reverse` / 重新赋值，并保留列表清空或缩短时对回到顶部按钮的联动复核。

## 1.14.6 (2026-12-16)

- **纯列表模式**：`vp-page-list` 新增 `listOnly` 属性与 `list` 直接数据属性（`request` 改为可选），适合仅需虚拟列表复用、不需要分页交互的场景；开启 `listOnly` 后强制关闭下拉刷新与上拉加载，隐藏加载中 / 没有更多 / 空态 / 首屏失败 / 顶部刷新失败等所有非列表状态。
- **回到顶部默认值联动**：`showBackTop` 在普通分页模式下仍默认 `true`，在 `listOnly` 模式下默认改为 `false`，两种模式均支持显式传 `true` / `false` 覆盖。
- **同步**：更新 `vp-page-list` 演示页（案例十改为 `list-only` 纯列表演示）、组件文档、Web 在线预览产物与 AI Skill 速查包。

## 1.14.5 (2026-12-16)

- **Breaking Change（蒸汽模式真回收复用）**：重构 `vp-page-list` 列表项渲染方式，将 `<list-item v-for>` 直接封装在组件同文件 `<list-view>` 的第一个子节点内，App 蒸汽模式下默认触发编译期 DOM / 实例回收复用；默认插槽作用域由 `{ list }` 升级为单行 `{ item, index }`，业务方无需再自行编写 `<list-item>` 与 `v-for`。
- **新增属性与类型**：`vp-page-list` 新增 `itemKey`（默认 `'id'`，支持字段名或取值函数）与 `itemType`（多样式卡片按不同整数拆分缓存池，避开内部保留的 `9001`～`9004`），`types.ts` 同步导出 `PageListItemKey`、`PageListItemType`。
- **同步**：更新 `vp-page-list` 演示页、文档说明、Web 在线预览产物与 AI Skill 速查包。

## 1.14.4 (2026-12-16)

- **视觉与图标优化**：升级 `vp-page-list` 各默认提示态表现，补充图标与动效指引：
  - 下拉刷新区新增下拉箭头（超过阈值平滑旋转 180°）与中性灰旋转加载圆环；
  - 首屏加载态由纯文字升级为居中旋转加载圆环 + 文案；
  - 底部状态条补齐加载中圆环、可继续加载 `arrowup` 图标、没有更多左右分割线，以及带 `reload` 图标的透明底描边重试胶囊；
  - 首屏失败与顶部刷新失败条同步优化重试图标指引，新增 `--vp-page-list-spinner-color` / `-spinner-track`、`--vp-page-list-divider-color` 主题变量（含深色模式）。

## 1.14.3 (2026-12-16)

- **文案调整**：`vp-page-list` 的 `refresherReleaseText` 默认值由「松手立即刷新」改为「松开立即刷新」。

## 1.14.2 (2026-12-16)

- **平台与类型**：`vp-page-list` 新增微信小程序（5.38）支持，覆盖 App / Web / 微信小程序；新增 `types.ts` 导出 `PageListInstance`、`PageListStatus`、`PageListSuccessEvent`、`PageListErrorEvent`、`PageListSetListOptions`。
- **能力增强**：`vp-page-list` 新增 `silentRefresh()` 静默刷新、`setList(nextList, options?)` 局部更新（默认 `abortPending: true` 作废在途请求）与 `measure()` 视口重测；新增 `loading`、`error`、`refresh-error`、`status` 插槽，以及 `showScrollbar`、`scrollWithAnimation`、`refreshErrorText`、`safeAreaInsetBottom`、`customRefreshErrorClass` 属性。
- **边界修复**：已有数据时刷新第 1 页失败改为顶部轻提示条重试；`refresh()` 在关闭 `refresherEnabled` 时统一派发 `refresher-refresh` 并允许打断翻页加载；首屏返回空列表（未显式声明 `hasMore`）时直接判定无更多；增强回到顶部兜底解锁与列表缩短后的显隐复核。
- **视觉调整**：`vp-page-list` 默认中性提示改为柔和浅灰（空态 / 首屏失败大图标浅色 `#c0c4cc`、深色 `#64748b`；空态 / 首屏失败 / 首屏加载、底部状态条、重试按钮与下拉刷新文案浅色 `#aaaaaa`、深色 `#64748b`）。

## 1.14.1 (2026-12-16)

- `vp-page-list` 的 `reset()` 更名为 `reload()`。

## 1.14.0 (2026-12-16)

- **新增**：`vp-page-list` 分页列表——基于 `list-view` 虚拟列表，仅支持 App / Web；由 `request(page, size)` 拉数（返回数组或 `{ list, total }`），默认插槽写 `list-item`。
- **内置能力**：下拉刷新（三态文案）、上滑加载更多、加载中 / 没有更多 / 失败重试、空态与回到顶部；空态与首屏失败态按列表视口撑满、图标 + 文案居中，回到顶部为半透明黑底白图标。
- **接口约定**：事件与插槽统一横线命名（`refresher-refresh` / `load-more` / `to-top` / `back-top`），`success` 回传 `total`；`auto-load="false"` 时停留在 `idle` 未请求态，失败后可调 `retry()` 重试。

## 1.13.0 (2026-12-13)

- **新增**：`vp-upload` 上传组件——图片 / 视频 / 任意文件选择，宫格与列表两种视图，支持进度、中断、失败重试、删除与预览；不接入 uniCloud 服务空间，不含拖拽排序。
- **选择**：按 `file-type` 分别调用 `chooseImage` / `chooseVideo` / `chooseFile` / `chooseMedia`；后缀过滤、去重与数量截断在组件层完成，各端行为一致。
- **上传**：走 `uni.uploadFile` 自定义接口，HTTP 非 2xx 判失败，`abort()` 后状态退回 `ready`，`url-key` 解析响应中的远端地址。
- **属性命名**：选择类型的属性为 `file-type`（原名 `file-mediatype`），取值 `image` / `video` / `all` / `mix` 不变；注意它与文件项自身的 `fileType`（`image` / `video` / `audio` / `file`）不是一回事。
- **回显稳定性**：外部传入的文件项不带 `key` 时，组件按「地址 + 文件名 + 大小」推导稳定 key，单向绑定（只传初始列表、不接回写）重新渲染不会被判成「换了列表」而中断正在上传的任务。
- **新增**：`vp-switch` 变化前钩子 `beforeChange`——参数为将要切换到的值，返回 `false` 取消本次切换，可返回 `Promise<boolean>` 等待异步确认（如先弹确认框）；取消不派发任何事件，`disabled` 时不执行钩子。
- **修复**：`vp-switch` 禁用态的自定义颜色不再盖掉置灰——`disabled` 时不再写内联底色，`onColor` / `offColor` / `thumbColor` 让位于 `--vp-switch-*-disabled-*` 变量。
- **修复**：`vp-switch` 轨道文案被裁——轨道宽度随文案自适应，取 `onText` / `offText` 中更长者，多字中文与英文不再截断。

## 1.12.0 (2026-12-12)

- **新增**：`vp-read-more` 展开更多——文本超过 `lines` 行自动折叠省略并显示「展开更多」，展开后可收起，短文本自动隐藏按钮。
- **实现**：用同宽、不限行的透明测量副本量自然高度，与 `lines × 行高` 比较判断超行；首屏宽度未就绪时自动重试。
- **支持**：`text` / `lines` / `expanded`（受控）/ `expandText` / `collapseText` / `size` / `type` / `color` / `toggleAlign` / `showIcon` / `iconSize` / `toggleColor`，派发 `change`。

## 1.11.1 (2026-12-12)

- **修复**：`vp-modal` 的 `custom-class` 不生效——补 `externalClasses` 声明，打开外部类通道，与其余组件约定一致。

## 1.11.0 (2026-12-12)

- **新增**：`vp-row` / `vp-col` 布局组件，12 分栏，`span` / `offset` 支持 0-12，`gutter` 按每栏左右各半分配，`justify` / `align` 控制对齐；两组件均派发 `click`，列点击不冒泡到行。
- **同步**：演示页、组件文档、首页入口与组件清单注册。

## 1.10.0 (2026-12-12)

- **新增**：`vp-number-box` 数字输入框，支持 `v-model`、范围约束、整数 / 小数步长、显示精度与输入宽度、禁用态与 4 档尺寸；小数按整数缩放规避浮点尾差。
- **行为**：`max` 默认不设上限，显式传入才收敛；输入实时同步并按范围与精度收敛，显示保留中间态、失焦再收敛；`change` 仅在失焦 / 按钮确认时派发。

## 1.9.0 (2026-12-12)

- **新增**：`vp-image` 图片组件，基于原生 `image`，支持加载中 / 失败占位与点击重试、5 档预设圆角（含圆形）、`loading` / `error` 插槽，并透传 `mode` / `lazy-load` / `fade-show`。

## 1.8.0 (2026-12-12)

- **新增**：`vp-text` 支持 `base` 字号档（14px / 20px 行高），与 `vp-cell`、`vp-tree` 等次要文字档位对齐。
- **修复**：`vp-text` 设置 `lines` 后只裁剪行数、不显示省略号，根节点补 `text-overflow: ellipsis`（省略号必须与 `max-lines` 设在同一节点）。
- **文档**：`vp-text` 字号改为 5 档说明；注明 `custom-class` 建议只放颜色 / 字号等文字样式，布局样式会在多段子节点上重复生效。

## 1.7.1 (2026-12-11)

- **调整**：`vp-toast` 默认图标尺寸 `18` → `16`，字形墨迹与 14px 提示文字视觉等高，各端观感统一。
- **修复**：`vp-toast` 在 H5 端图标比文字偏高约 2px，Web 端图标改为下移，与文字视觉居中。

## 1.7.0 (2026-12-11)

新增 `vp-modal` 模态框：

- **新增**：`vp-modal` 模态框，`v-model` 控制显隐，内置标题、内容与确定 / 取消按钮；默认点击遮罩不关闭，传 `mask-closable` 后按取消处理。
- **新增**：入场渐显 + 面板缩放动画、退场反向动画，及遮罩滚动穿透处理（遮罩拦截 `touchmove`，H5 额外锁定页面滚动）。
- **新增**：`header` / 默认 / `footer` 插槽，可自定义页头、内容与按钮区；异步提交用页脚插槽配合 `vp-button` 的 loading。

## 1.6.4 (2026-12-11)

- **修复**：`vp-checkbox` / `vp-radio` 的 `theme-color` 在深色模式下不生效——深色样式回退读取浅色变量，自定义主题色在系统深色主题下仍保持。
- **文档**：补充 `vp-tree` 的平台支持说明，仅支持 App / Web，微信小程序不支持。

## 1.6.3 (2026-12-11)

- **修复**：`vp-checkbox` / `vp-radio` 在组内未提供 `value` 时串选——缺省项不再登记为同一个空值，改为不参与组取值并打印告警；`value` 默认值由 `''` 改为 `null`，`click` 事件参数类型同步为 `FieldValue | null`。

## 1.6.2 (2026-12-11)

- **调整**：尺寸 token `$vp-size-height` 的 `medium` 由 40px 调整为 36px、`large` 由 50px 调整为 46px，`mini` / `small` 保持不变；`vp-input` 默认高度随之变矮，`vp-button` 同步调整。

## 1.6.1 (2026-12-11)

- **新增**：`vp-tabs` 的 `items` 支持 `value` 字段，`v-model` 绑定该值，`change` 回传 `(value, index, item)`；未传 `value` 的标签回退为索引。

## 1.6.0 (2026-12-11)

新增 `vp-tabs` 标签栏：

- **新增**：`vp-tabs` 标签栏，等宽标签 + 下划线指示器，`v-model` 绑定选中索引，`change` 回传 `(index, item)`。
- **新增**：`scrollable` 横向滚动（选中项自动居中）、`tab-width`、`indicator-width`、`show-indicator` 与 `active-class` / `inactive-class` 自定义样式。
- **新增**：`items` 支持 `badge` / `dot`，并提供 `badge` 作用域插槽自定义徽标内容。
- **同步**：演示页、组件文档、AI Skill 速查包与 README 组件清单更新为 20 个组件。

## 1.5.0 (2026-12-09)

新增两个进度展示组件：

- **新增**：`vp-circle-progress` 环形进度条，纯 CSS 绘制，支持直径、线宽、进度色与轨道色定制，中心显示百分比或默认插槽；小步变化带 160ms 补间，大跳变直接到位。
- **新增**：`vp-line-progress` 线性进度条，轨道 + 填充条，支持高度、颜色与轨道色定制，右侧可显示百分比；宽度变化带 160ms 过渡。
- **同步**：演示页、组件文档、AI Skill 速查包与 README 组件清单更新为 19 个组件。

## 1.4.0 (2026-12-09)

- **新增**：请求模块新增 `download()` / `upload()`，Promise 化 `uni.downloadFile` / `uni.uploadFile`，继承实例的 `baseURL`、`params`、`headers`、`timeout` 与状态码校验，支持进度回调、`abort()` / `getTask()` / `abortToken` 中断，默认只认 2xx。
- **调整**：请求模块的任务状态与中断 / 失败结算抽成 `task.ts`，上传下载独立为 `transfer.ts`；拦截器不参与文件传输。
- **修复**：上传 / 下载非 2xx 时 `error.status` / `error.response.status` 能取到真实 HTTP 状态码；`response.config.headers` 回写归一后的请求头，与请求模块一致。

## 1.3.4 (2026-12-09)

- **调整**：`vp-cell`、`vp-card` 点击态底色由 `$vp-fill`（#f3f4f6）改为新增的 `$vp-fill-light`（#fafafa），按压反馈更轻盈；深色模式不变。

## 1.3.3 (2026-12-09)

- **调整**：`vp-cell` 右侧跳转箭头图标由 `arrowright` 改为 `right`。

## 1.3.2 (2026-12-09)

- **修复**：`vp-button` 的 `round` 胶囊圆角不生效。`.vp-button--round` 规则位于尺寸档位之前，被同优先级的尺寸圆角覆盖，现移到尺寸循环之后，与 `vp-tag` 保持一致。

## 1.3.1 (2026-12-09)

- **修复**：`vp-button` 在小程序端默认插槽内容不随父级数据更新（`<slot>` 放在 `<text>` 内时插槽不刷新，表现为点击后按钮上的次数不变）；App / Web 不受影响，模板仅在小程序分支改用 `<view>` 包裹插槽。
- **修复**：`vp-input` 在小程序端清除按钮与密码明文切换图标点不动（`@touchstart.stop` 编译为 `catchtouchstart` 后同节点 `tap` 不再触发），并去掉图标点击时的灰色背景、固定图标 `flex-shrink` 避免被输入框挤压。
- **修复**：`vp-textarea` 字数统计出现「21/20」（输入事件的值按 `maxlength` 收敛后再写回）；小程序 / Web 端输入框补 `width: 100%`，消除未开启统计时右侧的空白。

## 1.3.0 (2026-12-08)

新增 `vp-badge` 徽标：

- **新增**：`vp-badge` 支持数字 / 文字 / 圆点三种形态；数字超过 `max`（默认 99）显示「99+」，`max` 传 `0` 不限制；支持 5 档语义色与 `show` 显隐。
- **新增**：传入默认插槽后进入包裹模式，徽标定位到内容右上角，可用于图标、头像等消息提醒。

## 1.2.1 (2026-12-08)

- **新增**：`vp-toast` 支持 `icon` 参数，可传入 `vp-icon` 的图标名覆盖类型默认图标，名称不存在时不显示图标；支持 `iconSize` 设置图标尺寸（默认 18）。
- **调整**：主题品牌色 success `#19be6b` → `#0f9950`、warning `#ff9900` → `#cf8200`、danger / error `#fa3534` → `#d93633`，实心底色更沉稳，白字对比度提升到 3.69:1 / 3.07:1 / 4.64:1，同步调整按下态与禁用态。

## 1.2.0 (2026-12-08)

新增 `vp-toast` 轻提示：

- **新增**：`vp-toast` 组件，支持 `none` / `success` / `error` / `warning` / `info` 五种类型图标、`top` / `center` / `bottom` 三个展示位置、自定义时长与手动关闭。
- **新增**：`utils/toast.ts` 提供 `toast` / `showToast` / `hideToast`，状态为模块级 `ref` 单例，多页面共享；页面根节点放置一次 `<vp-toast />` 作为渲染宿主。

## 1.1.5 (2026-12-08)

新增 `vp-cell-group` 单元格组：

- **新增**：`vp-cell-group`，支持分组标题、顶部外边框、自定义标题插槽与自定义样式类。
- **新增**：`vp-cell` 的 `border` 属性（默认 `true`），底部渲染分隔线用于分隔相邻单元格；独立使用时传 `:border="false"` 关闭。

## 1.1.4 (2026-12-08)

- **调整**：`vp-button`、`vp-input`、`vp-textarea` 的写死字号改为引用 `$vp-size-font` 主题档位，消除与尺寸档位的双来源（视觉不变）。

## 1.1.3 (2026-12-08)

修复 `vp-form-item` 必填星号与 label 文字的垂直对齐：

- **修复**：必填星号 `*` 放大到 20px 后墨迹偏上，视觉中心比 15px 的 label 文字高约 4px；现为星号增加 4px 上边距，与文字垂直居中对齐。

## 1.1.2 (2026-12-08)

修复单选 / 多选组在运行时改写子项值后的登记错乱：

- **修复**：`vp-radio` / `vp-checkbox` 的 `value`（`vp-radio` 另含 `type`）运行时变化后未重新登记，登记表仍保留旧值——旧值永远命中、新值永不命中，卸载时按新值注销还会漏掉旧登记项，登记表随列表增删无限增长；按钮形态的首末段也会按旧形态切分。
- **新增**：`utils/form-field.ts` 的 `retrack()`，原地改写登记项并保留登记位置，维持「登记顺序即模板书写顺序」的约定（多选组据此排输出数组、按钮形态据此判断紧邻分段）。
- **修复**：`tools/verify-request.mjs` 沿用 1.1.0 旧命名（`createVaporRequest` / `VaporRequestError` / `isVaporRequestError`）导致用例全部失败。
- **新增**：`tools/verify-form-group.mjs`，覆盖组通信机制（登记 / 注销 / 改写 / 分段判断 / 退订）的回归测试。
- **调整**：`vp-form-item` 字号，label 默认 14px → 15px，必填星号 `*` 14px → 20px；两者行高保持 20px，不影响行距。
- **调整**：字号统一改用主题档位，`$vp-size-font` 新增 `base: 14px`；`vp-card` 标题改为 15px、副标题改为 12px，`vp-tree` 辅助文字改为 12px，`vp-cell`、`vp-form-item` 改为引用档位（视觉不变）。

## 1.1.1 (2026-12-07)

`utils/` 通用方法与类型去掉品牌前缀：

- **Breaking：方法与入口**：`vaporDate()` → `createDate()`、`vaporRequest` → `request`、`createVpRequest()` → `createRequest()`。
- **Breaking：类型命名**：`VpDate` → `DateTime`、`VpRequestError` → `RequestError`、`isVpRequestError()` → `isRequestError()`；请求类型 `VpMethod` / `VpResponse` / `VpRequestConfig` / `VpAxiosInstance` 等改为 `HttpMethod` / `HttpResponse` / `RequestConfig` / `HttpClient` 等；表单类型 `VpForm*` 改为 `Form*`。
- 修复重命名后 `utils/date.ts` 内部校验函数与导出入口 `createDate()` 同名导致的编译报错（内部函数改为 `buildDate()`）。
- 同步重建 AI 技能包 `docs/public/skills/vapor-ui.zip`，zip 条目改用正斜杠分隔，兼容 macOS / Linux 的 `unzip`。

## 1.1.0 (2026-12-07)

组件前缀 `vapor-` → `vp-`：

- **Breaking：组件改名**：16 个组件目录、组件标签、BEM class、CSS 变量、SCSS 变量与组件注册名（`VaporButton` → `VpButton`）全部改名，easycom 自动扫描新目录。升级需全局替换模板中的 `<vapor-` 为 `<vp-`，并检查自定义样式是否引用 `.vapor-*` / `--vapor-*`。

## 1.0.14 (2026-12-07)

新增 `vp-input` 原生能力透传，并修复选择类组件的内存泄漏与按钮形态问题：

- **`vp-input` 原生属性透传**：补齐 `name`、`autoFocus`、`confirmHold`、`cursor`、`cursorSpacing`、`selectionStart` / `selectionEnd`、`holdKeyboard`、`placeholderStyle` / `placeholderClass`、`selectionClass`、`textContentType`、`randomNumber`、`controlled`、`alwaysSystem`、`alwaysEmbed` 与 `safePassword*` 系列；`type` 增加 `none`（聚焦不弹键盘）与 `safe-password`（安全键盘）。`placeholder-class` / `selection-class` 同时加入 externalClasses，可在页面样式中定制。
- **`vp-input` 新增 `keyboardheightchange` 事件**：`event.detail = { height, duration }`，与 `vp-textarea` 对齐；`change` 仍保持「每次输入触发」语义，与原生失焦触发的 `change` 不同。
- **组内单项登记泄漏**：`vp-checkbox` / `vp-radio` 动态增删（`v-if` / 列表渲染）时，组内登记表与数量变化回调只增不减，造成内存驻留，且末段判断会停在已卸载的项上。现在 `onCountChanged()` 返回退订函数，并新增 `untrack()` 注销单项，两个组件在卸载时完成退订与注销。
- **radio 按钮形态混合项错乱**：组设 `type="button"`、单项设 `type="default"` 时，首末段按「全部登记项的序号」计算，圆环项既渲染成圆环又被当作轨道中的一段，相邻按钮拖着半截方形边缘。首末段改为按「紧邻的分段」判断，圆环项会把两侧按钮隔断成各自独立的首末段；按钮组内的圆环项补充与相邻分段的间距（横向留左右、纵向留上下）。
- **组级按钮形态不再垫轨道**：`vp-radio-group` 的按钮形态去掉组容器垫底的浅色轨道，分段各自保留自带底色与描边，只有选中段填主题色。
- **冗余清理**：删除 `vp-checkbox` / `vp-radio` 中未被样式消费的 `--vp-*-primary-text` 内联变量、`vp-cell` 空壳的根节点 class 计算，以及组通信中已无调用方的 `count()`；`vp-switch` 文案 class 改用统一的 `joinClasses` 合并。

## 1.0.13 (2026-12-07)

新增 axios 风格网络请求模块 `utils/request/`：

- 支持多实例：`createRequest()` 派生独立实例（默认导出 `request`），各自维护 `baseURL` / 超时 / 默认请求头与拦截器。
- 请求与响应拦截器：`interceptors.request.use()` / `interceptors.response.use()`，按注册顺序组成链，可统一注入 token、改写返回值或处理错误。
- 支持 `baseURL` / `params`（自动拼接到 query）/ `transformRequest` / `transformResponse` / `validateStatus`（默认仅 2xx 视为成功）。
- `uni.request` Promise 化，调用形态同时支持 `http.get('/user', { params })` 与 `http({ method, url, data })`；请求头统一用 `headers`，官方字段名 `header` 作为别名兼容。
- 失败统一为 `RequestError`（含 `status` / `code` / `config` / `response` / `cause`），可用 `isRequestError()` 判定。
- 支持 `abort()` 中断进行中的请求与 `createAbortSource()` 令牌中断；中断令牌以 id 判等而非比较闭包，并支持退订，避免回调累积。

## 1.0.12 (2026-12-06)

修复表单项必填星号的可读性：

- `vp-form-item` 必填 `*` 的颜色由亮红 `#fa3534` 调整为错误文案同色 `#d0271f`，浅色页面上的文字对比度由 3.52:1 提升到 4.95:1，达到 WCAG AA（4.5:1）；自定义 `--vp-form-item-required-color` 仍可覆盖。

## 1.0.11 (2026-12-06)

修复表单 `deleteFormPath()` 的路径安全：

- 删除字段前与 `formPathKey()` / `getFormPath()` / `setFormPath()` / `updateFormPath()` 一致，校验路径全部段，拒绝 `__proto__` / `prototype` / `constructor` 等可能污染原型的路径，避免删除操作穿透原型链。

## 1.0.10 (2026-12-06)

修复表单校验与树组件两处状态问题：

- **表单校验放行非法值**：`format:'date'` 不再把 `NaN` / `Infinity` 当作合法日期；`number` / `int` / `double` / `long` 拒绝 `Infinity` 与 `0x` / `0b` / `0o` 等非十进制写法；`float` 接受任意有限数值（`1` 与 `1.0` 视为浮点，不再误判失败）。
- **`setRules()` 误清全部字段**：更新单个字段规则时只清真正变化的字段的错误提示，不再误清其他字段的校验红字。
- **tree 残留失效 key**：`defaultExpandAll` 开启时，树数据异步刷新后同样丢弃已不存在的选中 / 勾选 key，`getCheckedKeys()` 等不再返回失效节点。

## 1.0.9 (2026-12-06)

新增 `vp-form` 表单与 `vp-form-item` 表单项：

- `v-model` 绑定整份表单数据，表单项通过 `prop` 对应字段路径，支持嵌套对象与数组下标路径（如 `profile.nickname`、`users[0].name`）。
- 支持 `required`、`format` / `arrayType`、`range`、`pattern`、数值范围、长度范围、自定义表达式与校验函数，失败文案支持 `{label}` 等占位符。
- 支持左标签 / 顶部标签布局、`label-width` / `label-align` / `border` / `show-arrow`，以及 `validate-trigger`（bind / blur / submit）与 `error-type`（message / border-bottom / toast / none，支持字符串或数组）。
- 提供 `validate` / `validateField` / `clearValidate` / `resetFields` / `setRules` / `setValue` / `submit` 方法。
- `vp-input` / `vp-textarea` 在表单项内失焦会自动触发 blur 校验；其余控件由表单项监听数据变化完成 bind 校验。

## 1.0.8 (2026-12-06)

优化组件属性的代码提示：

- `vp-input` 的 `type` / `confirmType` / `size` / `variant`
- `vp-textarea` 的 `confirmType` / `size` / `variant`
- `vp-checkbox-group` / `vp-radio-group` 的 `direction`，`vp-radio-group` 的 `type`
- `vp-tree` 的 `selectableType`

以上属性由普通字符串改为字面量联合类型，在 HBuilderX 中输入属性值时可直接提示可选值。

## 1.0.7 (2026-12-06)

新增 Pinia 状态持久化插件 `createPersistedState()`（`@/uni_modules/vapor-ui/utils`）：

- 通过 `defineStore` 的 `persist` 选项声明持久化，支持整个 state 或 `paths` 指定字段。
- 支持全局 / store 级 `prefix`、完整 `key` 与写入防抖 `debounce`。
- store 首次创建时自动从 `uni.getStorageSync` 恢复，状态变化后写回 `uni.setStorageSync`。
- 仅持久化 `ref` state，自动排除 computed 与 methods；未声明 `persist` 的 store 不受影响。
- 文档与演示站新增「Pinia 状态持久化」示例页，修改昵称 / 计数即可观察 storage 快照与恢复效果。

## 1.0.6 (2026-12-06)

新增工具方法（`@/uni_modules/vapor-ui/utils`）：

| 方法 | 说明 |
| --- | --- |
| `createDate()` | 链式日期：不传参取当前时间，支持任意格式模板与年 / 月 / 日 / 时 / 分 / 秒单位，提供 `startOf` / `endOf` / `add` / `subtract` / `daysInMonth` / `isLeapYear` / `isValid` / `toDate` / `timestamp` 等能力 |
| `debounce()` | 防抖：支持 `leading` / `trailing` 与等待时间配置，返回最后一次调用结果，并暴露 `cancel()` / `flush()` / `pending()` |
| `throttle()` | 节流：支持 `leading` / `trailing` 与间隔配置，返回最后一次调用结果，并暴露 `cancel()` / `flush()` / `pending()` |
| `createId()` | 随机 ID：支持前缀、长度（1–128）与大小写，同一毫秒内连续生成也不重复 |

修复 `vp-checkbox-group` / `vp-radio-group` 的值判等：改为先比较类型再比较值，`1` 与 `'1'`、`true` 与 `1` 不再被误判为同一项，与文档中的「按原始值比对」约定一致。

## 1.0.5 (2026-12-06)

新增表单选择类组件：

| 组件 | 说明 |
| --- | --- |
| `vp-checkbox` | 多选框：方形 / 圆形两种形状、禁用 / 组级禁用、4 档尺寸、主题色定制与默认插槽 |
| `vp-checkbox-group` | 多选框组：收集组内多个复选框的值数组，`direction` / `wrap` 控制排列；值数组按模板书写顺序输出 |
| `vp-radio` | 单选框：组内单选单值、独立使用时 `v-model` 绑定 boolean、禁用 / 组级禁用、4 档尺寸，`type="button"` 支持按钮形态（连体分段、首末段圆角，形态可设在组上由单项跟随） |
| `vp-radio-group` | 单选框组：收集组内多个单选框的被选值，`direction` / `wrap` 控制排列 |
| `vp-switch` | 开关：两项状态切换、轨道内文案（`onText` / `offText`）、4 档尺寸、轨道与滑块颜色定制 |

行为约定（与 uni-app x 内置 `checkbox` / `checkbox-group` / `radio` / `radio-group` 源码对齐）：

- 单项点击用 `@click.stop` 拦截，不冒泡到外层容器。
- 多选组输出的值数组按**模板书写顺序**排列，不随勾选顺序漂移。
- 单选框点已选中的项不取消选中，避免出现「单选里没有任何项被选」。
- 单选 / 多选的选中态一律由绑定值推导，组与单项都不另存内部状态。

## 1.0.4 (2026-12-05)

- 新增 vp-textarea 文本域：多行输入，支持字数统计（`showCount`，超出 `maxlength` 上限时标红）、长度限制（`maxlength`，`-1` 不限制）、自动增高（`autoHeight` + `minHeight` / `maxHeight`）、禁用 / 只读、3 种外观（描边 / 浅灰底 / 下划线）× 4 档尺寸，以及 `focus` / `blur` / `confirm` / `linechange` / `keyboardheightchange` 等事件与 `focus()` / `blur()` 组件方法。

## 1.0.3 (2026-12-05)

- 修复 tree：`getCheckedKeys()` / `getIndeterminateKeys()` / `getSelectedKey()` 与 `v-model`、`change` 事件保持一致，统一返回节点原始 key 类型；`check` / `expand` 事件的 `checkedKeys` / `expandedKeys` 同步还原，不再混用内部字符串索引。
- 优化 tree：树数据异步刷新后调和内部选中 / 勾选 / 展开状态，丢弃已不存在的节点 key，受控 `expandedKeys` / `v-model` 以 props 为准重新应用；`checkable`、`defaultExpandAll` 动态切换时正确迁移状态。
- 优化 tree：平台声明与实际验证范围对齐，仅声明 App 平台（目前 App-Android 实测通过），小程序 / Web 端不再声明支持。
- 修复 tag：`customClass` 同时作用到内部文本，便于外部样式定制可见文字外观。

## 1.0.2 (2026-12-05)

- 优化 tree 组件。

## 1.0.1 (2026-12-05)

- 修改文档。

## 1.0.0 (2026-12-05)

当前版本包含以下组件：

| 组件 | 说明 |
| --- | --- |
| `vp-button` | 按钮：5 档语义色 × 5 种变体（实心 / 朴素 / 虚线 / 柔和 / 文字）× 4 档尺寸，支持图标与自定义图标尺寸、胶囊圆角、宽度撑满、禁用、加载态与按压态反馈 |
| `vp-text` | 文本：5 档语义色 × 4 档字号，支持加粗、装饰线、自定义颜色、超行省略、文本选择，以及前缀 / 后缀文本 |
| `vp-tag` | 标签：5 档语义色，朴素（浅底彩字）与实心两种风格，支持胶囊圆角与 4 档尺寸 |
| `vp-card` | 卡片：标题、副标题、边框、阴影与点击态，提供页头 / 内容区 / 页尾三个插槽 |
| `vp-cell` | 单元格：标题、内容值、说明文字、跳转箭头与点击态，提供标题 / 说明 / 内容值三个具名插槽 |
| `vp-tree` | 树形视图：展开 / 收起、单选高亮、复选框多选与半选态、搜索定位、节点禁用、加载态与空态，基于 `list-view` 虚拟列表实现，大数据量下只渲染可见行 |
| `vp-input` | 输入框：左侧标签、前后缀文本与图标、密码明文切换、清除按钮、禁用 / 只读、聚焦态、3 种外观（描边 / 浅灰底 / 下划线）× 4 档尺寸、10 种输入类型 |
| `vp-icon` | 图标：内置 599 个 iconfont 字形，支持尺寸、6 档语义色、自定义颜色，以及压在品牌色块上的前景色 |

组件库内的图标统一走 `vp-icon`；配色与尺寸 token 来自 `theme.scss`，深色模式随系统主题切换。
