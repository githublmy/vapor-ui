## 1.55.3 (2027-01-02)
- 修复 `vp-pagination` 分页器：总页数缩小导致当前页越界时，自动将钳制后的页码通过 `update:modelValue` 回写给 `v-model`，避免显示页码与绑定值不一致；页码列表改用稳定 key 渲染，翻页时节点复用更准确。
## 1.55.2 (2027-01-02)
- 文档站新增国内访问地址 `https://vaporui.top/`，国内网络访问更快；原 GitHub Pages 地址保留作为备用。同步更新插件说明中的文档入口并放大显示。
## 1.55.1 (2027-01-02)
- 增强 `vp-page-list` 触底事件能力：对外暴露 `@scrolltolower`（`UniScrollToLowerEvent`）事件，受 `lowerThreshold` 控制，在常规分页、`list-only` 纯列表与受控 `:list` 模式下滚动触底均原样透传；常规分页在可加载状态下触底时先派发 `@scrolltolower` 再执行内部加载更多与 `@load-more`，便于自管数据增量加载、游标分页、完读埋点及触底联动等场景使用。
## 1.55.0 (2027-01-01)
- 新增 `vp-code` 验证码倒计时组件：内置待获取 / 发送中 / 倒计时 / 重新获取四态状态机，支持 `text` / `plain` / `soft` / `solid` 四种外观与五档语义色、四档尺寸、胶囊圆角与撑满；支持同步 / 异步 `beforeSend` 前置拦截（执行期间自动展示发送中并锁定重复点击）、`keepRunning` + `uniqueKey` 切页与刷新后恢复倒计时、`autoStart` 手动启动、`{seconds}` / `X` 文案占位符、`showDivider` 嵌入 `vp-input` 后缀分隔线与默认作用域插槽；提供 `start` / `pause` / `resume` / `reset` / `getRemain` / `getCanGetCode` / `getStatus` 实例方法，新增 `code` 中英文词条与 `--vp-code-*`（含 `-dark`）主题变量。
- 新增 `vp-slide-verify` 滑动验证组件：提供拼图滑块（`puzzle`）与滑动解锁条（`bar`）双模式、内嵌与居中弹窗（`popup` + `v-model:show`）双形态；内置 6 套零依赖 Canvas 2D 矢量场景底图与自定义缺口拼图，支持 `image` / `images` 业务图片、服务端「带缺口底图 + 拼图块」双图接入（`serverBgImage` / `serverPuzzleImage` / `puzzleY`）；拖拽期间采集耗时、轨迹与 Y 轴方差，支持 `tolerance` 像素容差、`checkTrail` 防瞬移检查、同步 / 异步 `verify` 服务端校验、失败抖动回弹与自动刷新、弹窗通过后自动关闭及无 Canvas 环境纯视图降级；提供 `reset` / `refresh` / `open` / `close` / `getVerified` / `getStatus` 实例方法，新增 `slideVerify` 中英文词条与 `--vp-slide-verify-*`（含 `-dark`）主题变量。
- 新增 `vp-captcha` 图形验证码组件：基于 Canvas 2D 本地生成字母数字字符与加 / 减 / 乘算术题验证码（默认剔除 `0/O/o/1/I/l` 易混淆字符），字符带随机旋转、贝塞尔干扰线与噪点；支持 `length` / `charType` / `charset` 字符集、`easy` / `medium` / `hard` 干扰难度、三档尺寸（高度对齐 `vp-input`）与自定义宽高、浅深色自动重绘、点击防抖刷新、`expireSeconds` 自动过期遮罩、服务端图片模式（`src`）与无 Canvas 视图兜底；提供 `refresh` / `validate` / `getCode` / `getDisplayText` / `toDataURL` 实例方法，新增 `captcha` 中英文词条与 `--vp-captcha-*`（含 `-dark`）主题变量。
## 1.54.0 (2027-01-01)
- 新增 `vp-waterfall` 瀑布流组件：支持 1~6 列与 `minColumnWidth` / `maxColumns` 响应式自适应列数、`columnGap` / `rowGap` / `padding` 间距配置及 `auto`（基于 `width`+`height` / `aspectRatio` / `height` / `estimateHeight` + `extraHeight` 零闪烁同步最短列排布，缺失尺寸时自动回退真实 DOM 列高渐进测量）/ `measure`（始终实测列高平衡）/ `order`（顺序轮询）三种排布策略；支持分页尾部增量追加不跳列、原位数据更新不重排与单项删除保序；默认作用域插槽透传 `{ item, index, column, columnIndex, columnWidth, imageHeight, itemKey }`，未传默认插槽时提供内置圆角图文卡片（支持 `imageKey` / `titleKey` / `descKey` / `imageMode` / `cardRadius` / `cardBorder` / `cardShadow`）；内置首屏多列交错骨架占位（`loading` / `skeletonCount`）、空态与 `#header` / `#footer` / `#empty` / `#loading` 插槽，并支持通过 `loadStatus` 集成 `vp-load-more` 及底部安全区适配；提供 `relayout` / `clear` / `remove` / `measure` / `getColumns` / `getColumnHeights` 实例方法，新增 `waterfall` 中英文语言包词条与 `--vp-waterfall-*`（含 `-dark`）深浅色主题变量。
## 1.53.0 (2027-01-01)
- 增强 `vp-table` 单元格多行自动换行与冻结列动态行高对齐：新增表级 `ellipsis` 属性（默认 `false`，默认允许单元格多行自动换行；设为 `true` 可开启全表单行省略），并支持通过单列 `columns[i].ellipsis` 独立覆写；换行单元格自动支持无空格长单号/URL 断行与显式 `\n` 换行符；解除左右冻结列（`fixed: 'left' | 'right'`）的强制单行限制，在普通表、吸顶限高表（`maxHeight`）与树形表下自动批量测量左固定、中间滚动与右固定三区的每行自然高度并按最大值逐行齐平，排序、树节点展开/收起、数据变更与容器尺寸变化时自动重算（虚拟滚动与 `spanMethod` 表体合并层仍保持单行定高），`scrollToRow` 与 `refreshLayout` 同步适配动态行高。
## 1.52.0 (2027-01-01)
- 新增 `vp-tree-select` 树形选择器组件：由 `vp-tree` 与 `vp-popup` 组合封装，支持内置表单触发框（四档尺寸与四种外观）与受控弹窗（`showTrigger="false"` + `v-model:show`）双形态、底部/侧边抽屉/居中弹层及 `#trigger` / `#header` / `#footer` 插槽；支持单选与多选半选、父子不联动（`checkStrictly`）、仅选叶子（`selectableType="leaf"`）、单选点击即关（`closeOnSelect`）、多选标签联动移除与 `collapseCount` 折叠、`showCheckedStrategy`（`all` / `parent` / `leaf`）回显策略、`showPath` 完整层级路径展示、关键字搜索高亮、自动展开已选祖先分支及 `vp-form-item` 表单校验联动；提供 `open` / `close` / `clear` / `expandAll` / `collapseAll` / `getSelectedNode` / `getSelectedNodes` / `getIndeterminateKeys` / `getIndeterminateNodes` 实例方法，并新增 `treeSelect` 中英文语言包词条与 `--vp-tree-select-*`（含 `-dark`）主题变量。
- 统一 `vp-input`、`vp-search`、`vp-select`（触发框与搜索栏）与 `vp-tree-select` 的清除图标为线框圆形 `close-circle`。
## 1.51.0 (2027-01-01)
- 增强 `vp-table` 表体合并单元格：新增 `spanMethod` 属性，回调接收 `{ row, rowIndex, column, colIndex }` 并返回 `{ rowSpan, colSpan }` / `[rowSpan, colSpan]` / 单数字，按合并矩阵渲染跨行跨列单元格；跨行跨列自动按剩余行列与所属分区截断，兼容冻结列、横纵滚动、虚拟滚动、选择列、序号列、`#cell` 插槽、行点击与单元格点击，新增 `summarySpanMethod` 支持合计行合并（payload.row 为汇总行数据对象），暂不支持与 `tree` / `expandable` 同用；同步更新文档、演示页与回归测试。
## 1.50.0 (2027-01-01)
- 增强 `vp-table` 表头横向合并：列配置新增 `colSpan`，在合并起点列上设置后自动合并其后相邻列的表头并按被合并列宽累加渲染，被覆盖列不再单独渲染表头；支持表头吸顶、左侧冻结、中间滚动、右侧冻结两种渲染模式及全部三种分区，`colSpan` 跨分区时自动截断到分区末尾；合并格的标题、对齐、排序与 `#header` 插槽沿用起点列配置，表体仍按原列逐格渲染并与 `cell-click` 坐标反算保持一致；同步更新 `table` 文档与演示页。
## 1.49.0 (2026-12-31)
- 增强 `vp-datetime-picker`（`datetime-logic.ts`）与 `vp-calendar-datetime` 对齐补齐秒列能力：新增 `showSecond`（默认关闭保持向后兼容）、`minSecond`、`maxSecond` 与 `secondStep` 属性，在 `datetime` 与 `time` 模式下支持 6 列/3 列精确到秒选择、默认格式自动切换为 `YYYY-MM-DD HH:mm:ss` / `HH:mm:ss`、分/秒步长级联进位与上下界精准钳制；同步补充 `datetimePicker.second` 中英文语言包词条。
- 增强 `vp-upload` 文件校验钩子与自定义上传器：新增 `maxSize`（配 `oversize` 事件）、同步/异步 `beforeRead`（支持拦截与本地压缩替换）、`beforeUpload`（支持取消与动态覆写 `action` / `header` / `formData` / `timeout` / `filePath`）、`beforeDelete` 删除确认钩子，以及不强依赖 `action` 的 `customUpload` 自定义上传器（同时支持回调 + `{ abort }` 与 `Promise` 两种写法，并自动复用进度、并发队列、重试与 Android `content://` 落盘能力）；同步补充 `upload.oversize` / `upload.beforeUploadFailed` 中英文词条及 `utils` 公共类型/辅助函数导出。
- 增强 `vp-table` 行选择、展开行、树形表格与大表纵向虚拟滚动：新增 `selectable` / `selectionType`（`checkbox` 多选含全选半选态与 `radio` 单选）/ `v-model:selectedRowKeys` / `rowSelectable` 行级禁用与 `toggleRowSelection` / `toggleAllSelection` / `clearSelection` / `getSelectionRows` 方法；新增 `expandable` / `#expand` 详情插槽 / `v-model:expandedRowKeys` / `accordion` 手风琴 / `rowExpandable` / `expandRowByClick` / `expandHeight`（冻结列与虚拟滚动下三区严格齐平）与 `toggleRowExpansion` / `expandAll` / `collapseAll` 方法；新增 `tree` / `treeProps` / `treeField` / `treeIndent` / `v-model:treeExpandedKeys` / `defaultExpandAll` / `checkStrictly` / `lazy` / `loadChildren` / `summaryScope` 树形表格能力与 `toggleTreeExpansion` / `expandAllTree` / `collapseAllTree` 方法，支持嵌套缩进展开、父子联动勾选与行级半选态、独立勾选切换、树内同级排序、异步懒加载及默认根级汇总防重复累加；新增 `virtual` / `virtualThreshold` / `virtualBuffer`（默认 `16`）纵向虚拟滚动与 `scrollToRow` 精准定位，采用恒定高度轨道、固定槽位环形池原地复用、滚动方向速度前瞻缓冲、轻量字形勾选/展开标记及小程序 `enable-passive` / 轨道行线衬底，消除 Android 与小程序高速滑动时的短暂白屏并完整兼容左右冻结列、勾选、排序与汇总行；同步新增 `table` 交互词条及 `--vp-table-selected-bg` / `--vp-table-checkbox-*` / `--vp-table-expand-bg` 深浅色主题变量，修复左右冻结列滑至最右侧时右侧阴影未隐藏的问题并补齐右固定列深色样式，同时优化序号列在千行以上四位编号下的水平内边距。
## 1.48.2 (2026-12-31)
- 优化 `utils` 与 `locale` 模块的 Tree-Shaking 打包体积：消除 `request` 默认实例、`locale` 默认语言包注册表与响应式订阅、`toast` / `notify` / `modal` / `image-preview` / `icon` 状态单例及 `id` / `lunar` / `form` / `theme-state` 的模块顶层初始化副作用，并在 `package.json` 补充 `sideEffects` 白名单声明；无论从 `@/uni_modules/vapor-ui/utils` 统一出口导入还是按子路径导入，未使用的工具与插件均不再被打入正式环境产物。
## 1.48.1 (2026-12-31)
- 增强 `vp-icon` 自定义图标扩展能力并打通全库图标联动：新增 `registerIconSet`、`registerIcons`、`registerIconfont`、`registerIconfontCss`、`registerImageIcons`、`unregisterIconSet`、`unregisterImageIcons`、`hasIcon`、`resolveIcon` 与 `loadIconFont`（从 `utils` 统一导出），支持命名图标集（`prefix:name` 语法与 `prefix` 属性）、直接解析 `iconfont.json` 与 `iconfont.css`、默认命名空间扩展与覆写内置图标、多种码点格式自动归一化，以及按端（App / Web / 小程序）去重调用 `uni.loadFontFace` 加载自定义字体（自动将协议相对链接 `//...` 补全为 `https://...` 并适配 Web 子路径基址）；支持图片图标直传（URL / 本地静态路径 / `data:image`）与浅/深色双图自动切换；`vp-icon` 新增 `prefix`、`fontFamily`（单次字体族覆写）与 `imageMode` 属性，并将 `vp-button`、`vp-tag`、`vp-toast`、`vp-notify`、`vp-fab`、`vp-back-top`、`vp-collapse-item` 的图标校验统一接入 `hasIcon`，使自定义字体图标与图片图标在全库带 `icon` 属性的组件中直接生效。
## 1.48.0 (2026-12-31)
- 新增 `vp-calendar-datetime` 日历日期时间选择器组件：组合 `vp-popup`、`vp-calendar`（单选月历）与 `vp-picker`（紧凑时/分/秒滚轮），在一屏内同时完成年月日与时间单选；支持通过 `showTime`、`showHour`、`showMinute`、`showSecond` 灵活控制时、分、秒显示，默认输出格式（`YYYY-MM-DD HH:mm:ss` / `YYYY-MM-DD HH:mm` / `YYYY-MM-DD HH` / `YYYY-MM-DD`）与时间信息条实时预览随可见列自动联动且隐藏列统一归 `0`；支持顶部清空/取消与确定操作栏、精确到时分秒的 `minDate` / `maxDate` 与每日 `minHour`~`maxSecond` 范围交集钳制、`minuteStep` / `secondStep` 分秒步长对齐、`defaultDate` / `defaultTime` 默认初始值、自定义 `valueFormat` 与 `'timestamp'` 输出、农历与节气节日、底部弹窗与 `inline` 内嵌双形态，并自动联动 `vp-form-item` 校验；同步新增 `calendarDatetime` 中英文语言包词条与 `--vp-calendar-datetime-*`（含 `-dark`）深浅色主题变量。
## 1.47.1 (2026-12-31)
- 优化 `vp-image-cropper` 图片裁剪交互、生命周期与三端导出稳定性：修复双指捏合两指先后抬起时偶发跳过边界回弹与 `change` 派发的问题；修复全屏弹窗关闭重开（含关闭过渡期内快速重开）触发重复 `ready` 或状态残留的问题，并在关闭弹窗后自动回收隐藏导出画布；修复命令式 `setFineRotate` 与二次拖拽微调刻尺归零后未回落至初始缩放的问题；统一换图与加载失败期间的手势/实例方法交互拦截，并在 `chooseImage()` 换图时重置旧图固有尺寸；优化旋转后的水平/垂直翻转为严格按屏幕坐标系镜像，同步圆形遮罩过渡动画，并防止 Web 端输入框聚焦时误触快捷键；增强导出容错与边界处理（补充协议相对 URL 的 CORS 支持、源图加载超时保护、App/小程序 Base64 中转临时文件自动清理、按实际 DataURL MIME 头部对齐导出类型与后缀、极窄舞台锁定比例不越界及满幅自由框回中缩放下限保护）。
## 1.47.0 (2026-12-30)
- 升级 `vp-form` / `vp-form-item` 表单校验规则格式，全面遵循 `async-validator` 规范：规则表改为字段路径直接映射规则数组（`Record<string, FormRule | FormRule[]>`，移除外层 `{ rules: [...] }` 包装与旧 DB Schema 字段）；支持 `required`、`whitespace`、`type`（新增 `hex` / `regexp` / `method` / `enum` / `any`，强化 `idcard` 真实日期与校验位检查及 `url-web` 完整 URL 校验）、`min` / `max` / `len`（数值类型或数字按大小比较，字符串与数组按长度比较）、`enum`、`pattern`、`transform`、`message`（支持字符串与函数，占位符统一为 `{label}` / `{min}` / `{max}` / `{len}`）、`trigger`（`change` / `blur` / `submit` 单值或数组如 `['change', 'blur']`）、`validator`、`asyncValidator`、`defaultField` 与 `fields`；错误项 `FormIssue` 统一为 `{ field, message, fieldValue, path }`，并同步更新中英文默认校验词条及 `utils` 统一类型导出（`FormInstance`、`FormItemInstance`、`VAPOR_FORM_FIELD_KEY` 等）。
- 修复 `vp-form` / `vp-form-item` 与表单控件联动问题：修复空字符串 `message` 误判校验通过、单条规则多约束默认文案误报、`errorType` 数组含 `none` 时未关闭全部提示、`labelAlign="center" | "right"` 与 `required` 组合时星号与文字错位、`description` 未跟随 `labelAlign`、`validateTrigger` 非法值未回退及 `validate(..., force)` 未强制执行全部规则的问题；`validateField()` 不传字段名时校验全部已注册字段，`vp-form-item` 新增 `labelWidth="auto"` 覆盖外层固定宽度并让手动 `errorMessage` 联动 `border-bottom` 错误下划线；统一 `vp-cascader`、`vp-code-input`、`vp-rate`、`vp-segmented` 与表单项的 `blur` 校验联动契约。
## 1.46.0 (2026-12-29)
- 新增 `vp-plate-keyboard` 车牌号专用键盘组件：面向中国大陆机动车辆号牌（GA 36-2018），内置 31 个省级行政区简称 4 行对称键盘、数字与标准 QWERTY 字母键位及 7 位特种号牌尾字（`港 / 澳 / 学 / 警 / 挂 / 领 / 使`）；支持普通 7 位与新能源 8 位车牌一键切换（含非受控自适应与 `v-model:newEnergy` 受控同步）、内置可点选定点改字的实时车牌槽位预览栏（区分未开启虚线、已开启未聚焦实线与聚焦高亮三态并支持未满 7 位或空第 8 格再次点击退出新能源）、按光标位自动省份↔字母切页与国标按位防误触禁用（自动屏蔽 `I` / `O` 及非合法位按键，可通过 `smartDisabled="false"` 解锁非标/园区号牌输入）、长按连续退格、`requireValid` 严格合规确认、半透明遮罩与底部安全区适配；提供 `open()` / `close()` / `clear()` / `switchTab()` / `focusSlot()` / `validate()` 实例方法、`validatePlateNumber` / `formatPlateDisplay` 纯函数、`plateKeyboard` 中英文词条与 `--vp-plate-keyboard-*`（含 `-dark`）主题变量。
## 1.45.1 (2026-12-29)
- 修复 `vp-transition` 过渡动画容器在 `name="custom"` 自定义类名模式下传入 `enterActiveClass` / `leaveActiveClass` 时，App（Android）蒸汽模式因非活跃阶段内联 `transition-duration: 0ms` 残留覆盖外部自定义类而导致旋转/缩放等过渡动效失效的问题；并将退场首帧延迟统一调整为 `30ms`，避免高刷合并首帧跳过退场动画。
## 1.45.0 (2026-12-29)
- 新增 `vp-transition` 过渡动画容器组件：内置 12 种跨端进出场预设（`fade`、`fade-up` / `fade-down` / `fade-left` / `fade-right`、`slide-up` / `slide-down` / `slide-left` / `slide-right`、`zoom`、`zoom-out`、`bounce`）与预设名数组自由组合（自动构建同构 `transform` 插值序列），支持单值或 `{ enter, leave }` 差异化入/退场时长（`duration`）与延迟（`delay`，适配列表错峰交错入场）、内置缓动别名（`spring` / `snappy` 等）与自定义 `cubic-bezier(...)`、位移距离（`distance`）、变换原点（`origin`，清空自动复位）、`name="custom"` 与 6 阶段外部过渡类名（`enterClass` / `enterActiveClass` / `enterToClass` / `leaveClass` / `leaveActiveClass` / `leaveToClass`）、首屏 `appear` 入场、懒渲染（`lazyRender`）与退场销毁（`destroyOnClose`）、高频切换中途无缝打断回弹、稳态清除 `transform` 不干扰内部 `fixed` 定位、完整 6 阶段生命周期回调与 `mounted-change` 事件、默认插槽作用域透传及 `getPhase()` 实例方法。
## 1.44.0 (2026-12-29)
- 新增 `vp-image-cropper` 图片裁剪组件：零外部依赖跨端支持全屏暗房弹窗（`popup="true"` + `v-model`）与内嵌面板（`popup="false"`）双形态；支持矩形（`rect`）与自动锁定 1:1 的正圆（`circle`）双裁剪形状（零大扩散 `box-shadow` 跨端遮罩，导出 PNG 时支持 `roundOutput` 圆形透明蒙版，JPEG 自动回退白底）、自定义或内置多档比例预设切换（`aspectRatio` / `aspectRatios`）、8 向手柄自由/锁定比例拖拽缩放与松手等比放大自动回中（`resizable` / `autoCenter`）、单指阻尼平移与双指/滚轮定点焦点缩放、双击放大/还原、90° 快捷旋转、`-45° ~ +45°` 精细角度微调刻尺（`showAngleSlider`，拉斜自动补偿覆盖、归零平滑回落）、水平/垂直镜像翻转、任意角度局部轴无黑边覆盖边界约束（`autoCover`）、指定分辨率或最大边长保护导出（`outputWidth` / `outputHeight` / `maxOutputSize`）、`crop()` / `rotateLeft()` / `rotateRight()` / `setFineRotate()` / `flipX()` / `flipY()` / `zoomIn()` / `zoomOut()` / `setAspectRatio()` / `reset()` / `chooseImage()` / `getCropData()` 实例方法；同步新增 `$vp-z-image-cropper`（`9540`）层级令牌、`imageCropper` 中英文词条及 `--vp-image-cropper-*` 主题变量。
## 1.43.0 (2026-12-29)
- 新增 `vp-watermark` 防泄密水印组件：零外部依赖跨端支持全屏视口覆盖（`fullPage="true"`）与局部容器包裹（`fullPage="false"`）双模式、单行/多行文本（字符串 `\n` 或数组）、图片水印与图文混排（支持子路径基址解析与低不透明度自动文字补偿）、像素级图片灰度去色（`grayscale`）、奇偶行砖墙交错排布（`stagger`）、旋转角度/间距/偏移/字形/对齐定制、浅深色主题自动适配、`visible` 受控显隐、`refresh()` / `getDataURL()` 实例方法，以及 Web 端基于 `MutationObserver` 的防篡改自动重建（`monitor` / `@tamper`）。Web 与微信小程序端采用离屏 Canvas 2D 3×3 周期环绕无缝瓦片与单节点平铺，App 蒸汽模式采用原生 `flatten` 拍平网格瓦片并保持三端一致的点击与滚动穿透体验；同步新增 `$vp-z-watermark`（`880`）层级令牌。
- 增强 `useDarkMode()` 在 Web 端的深色主题联动，自动识别 `data-demo-theme` / `data-theme` / `color-scheme` 动态换肤状态。
## 1.42.0 (2026-12-29)
- 新增 `vp-signature` 手写电子签名组件：零外部依赖跨端 Canvas 2D 实现，支持二次贝塞尔中点插值平滑笔迹、速度感应动态笔锋（`pressure` / `minWidth` / `maxWidth`）、多步撤销/重做（`maxHistory`）、画笔颜色与粗细快捷切换（`showPenPicker`）、签字基线与方格辅助参考线（`guideLine`）、斜向平铺防伪水印（`watermark` / `exportWatermark`）、透明底与矢量包围盒去白边自动裁剪导出（`exportBackgroundColor` / `exportTrim` / `trimPadding`）、PNG / JPEG 格式输出、横签模式与 `0° / 90° / 180° / 270°` 自动旋正（`landscape` / `exportRotate`）、只读态与矢量笔迹读写（`getStrokes` / `setStrokes`）、`toDataURL` / `toTempFilePath` / `save` / `confirm` 实例方法、`signature` 中英文词条及 `--vp-signature-*`（含 `-dark`）主题变量。
## 1.41.0 (2026-12-29)
- 新增 `vp-qrcode` 二维码独立组件：零外部依赖实现 ISO/IEC 18004 标准二维码编码（Version 1~40、L/M/Q/H 纠错、UTF-8 中文与纯数字自动压缩、8 掩码寻优），基于 Canvas 2D 高清绘制，支持方块/圆角/圆点码点、直角/圆角/圆形定位码眼、单色与渐变配色、中心 Logo 叠加、`active`/`loading`/`expired`/`scanned` 状态遮罩与刷新、`redraw()` / `toDataURL()` / `toTempFilePath()` / `save()` 实例方法、`qrcode` 中英文词条及 `--vp-qrcode-*`（含 `-dark`）主题变量。
- 新增 `vp-barcode` 条形码独立组件：零外部依赖支持 `CODE128`（自动 A/B/C 切换）、`CODE128A/B/C`、`EAN13`、`EAN8`、`UPCA`、`CODE39`（可选 `mod43`）、`ITF14`、`ITF` 与 `CODABAR` 共 11 种码制，内置 GS1 校验码自动补算与合法性校验、保护条下探分组明文与 `flat` 平齐模式、自定义明文排版与脱敏覆盖、窄屏等比自适应、非法数据错误态、`redraw()` / `toDataURL()` / `toTempFilePath()` / `save()` 实例方法、`barcode` 中英文词条及 `--vp-barcode-*`（含 `-dark`）主题变量。
## 1.40.0 (2026-12-29)
- 新增 `vp-count-to` 数字滚动组件：支持数值插值计数（`mode="count"`）与逐位纵向滚轮（`mode="roll"`）双动画模式、纯文本与数字色块（`variant="block"`）双展示形态、`startVal` / `endVal` 动态无缝衔接、正负数与 `-0` 归零防护、小数位数与千分位分隔符、前后缀与自定义 `formatter`、`easeOutExpo` / `easeOutCubic` / `easeOutQuad` / `linear` 四种缓动曲线、`default` / `prefix` / `suffix` 插槽、`start()` / `pause()` / `resume()` / `reset()` / `restart()` / `getCurrent()` 实例方法、全局共享帧时钟合批及 `--vp-count-to-*`（含 `-dark`）主题变量。
## 1.39.0 (2026-12-28)
- 新增 `vp-space` / `vp-space-item` 间距布局组件：支持水平单行、水平自动换行（`wrap`）、纵向堆叠（`direction="vertical"`）、预设档位与 `[列间距, 行间距]` 双间距（`size`）、主交叉轴对齐、等分铺满（`fill`）、单项弹性占比（`flex`）与行内分隔符（`split` / `#split`），规避跨端 CSS `gap` 差异，并新增 `--vp-space-split-color`（含 `-dark`）主题变量。
- 新增 `vp-sidebar` / `vp-sidebar-item` 侧边导航组件：支持声明式子组件与 `items` 数据驱动双模式、左侧激活指示条、相邻项外圆角反弧过渡（`roundedCorner`）、传入 `height` 自动启用纵向滚动并居中激活项、前置图标/徽标/红点提醒、禁用态、同步/异步 `beforeChange` 切换拦截及 `scrollTo()` / `getActiveValue()` 实例方法，并新增 `sidebar.ariaLabel` 中英文词条与 `--vp-sidebar-*`（含 `-dark`）主题变量。
- 新增 `vp-load-more` 加载更多状态条组件：独立支持 `loadmore` / `loading` / `nomore` / `error` 四态、旋转圆环与三点脉冲双加载指示器、两侧装饰分割线（实/虚/点线）、极简圆点收尾（`isDot`）、底部安全区占位（`safeAreaInsetBottom`）、点击加载与失败重试事件，并新增 `loadMore` 中英文词条与 `--vp-load-more-*`（含 `-dark`）主题变量。
- 新增 `vp-alert` 页内警告提示框组件：支持 `info` / `primary` / `success` / `warning` / `danger`（兼容 `error`）五档语义色、`soft` / `solid` / `outline` 三种外观变体、标题与多行辅助描述、顶部通栏横幅（`banner`）、居中排布、右侧快捷操作按钮（`actionText`）、可关闭（`v-model:show` / `closable` / `closeText`）与五处插槽，并新增 `alert.close` 中英文词条与 `--vp-alert-*`（含 `-dark`）主题变量。
- 新增 `vp-share-sheet` 分享面板组件：基于 `vp-popup` 支持一维单行与二维多行分组横向滚动、内置常用渠道图标与配色预设（`wechat` / `moments` / `qq` / `weibo` / `link` / `poster` / `qrcode` / `download` / `more`）、自定义图片与三参数渐变底块、角标与副说明、禁用项及微信小程序 `openType="share"` 原生转发透传，并新增 `shareSheet.cancel` 中英文词条与 `--vp-share-sheet-*`（含 `-dark`）主题变量。
- 新增 `vp-descriptions` / `vp-descriptions-item` 描述列表组件：支持组合式与 `items` 数据驱动双模式、`1 ~ 4` 列网格排布、任意 `span` 跨列合并与行尾/末行自动补齐、水平与垂直标签方向、带边框表格式（`border`）、三档密度（`size`）及严格空值留空（`0` / `false` 正常展示），并新增 `--vp-descriptions-*`（含 `-dark`）主题变量。
## 1.38.1 (2026-12-28)
- 修复微信小程序端 11 个复合组件（`vp-popup`、`vp-modal`、`vp-loading`、`vp-action-sheet`、`vp-picker`、`vp-datetime-picker`、`vp-calendar`、`vp-cascader`、`vp-table`、`vp-index-bar`、`vp-index-anchor`）在 `styleIsolationVersion: "2"` 下外部样式类（`externalClasses`）无法透传至内层子组件的问题，统一通过动态样式类绑定透传。
- 修复微信小程序端节点测量与跨页切换偶发异常：为 `vp-read-more`、`vp-calendar` 网格点击坐标反算与 `vp-page-list` 补齐小程序测量标识与组件上下文，并在公共测量工具新增跨端 `afterNextTick` 调度，规避页面卸载残留导致 `vp-select` 下拉面板与 `vp-read-more` 溢出测量挂起的问题。
- 拆分收敛 `vp-image-preview`、`vp-select`、`vp-calendar`、`vp-table` 等高复杂度组件的手势、加载、遮罩、选区与样式计算逻辑，精简单文件结构，对外 API 与行为保持完全兼容。
## 1.38.0 (2026-12-27)
- 新增 `vp-index-bar` / `vp-index-anchor` 索引栏组件：支持内置定高 `<scroll-view>` 局部滚动与整页滚动双模式（及外部受控 `scrollTop` + `scroll-to` 联动），内置分组标题栏自动吸顶与下一分组平滑顶推；未传 `indexList` 时自动由已渲染锚点派生索引列表适配搜索过滤；支持右侧点击与连续滑动定位、矮容器自适应紧凑缩放、居中浮层（`center`）与侧边水滴浮标（`side`）双形态大字母气泡、自定义高亮色（`highlightColor`）、轻震动反馈（`vibrate`）、`#sticky` / `#tip` 作用域插槽及 `scrollTo()` / `refresh()` / `getActiveIndex()` 实例方法，并新增 `indexBar.ariaLabel` 中英文词条与 `--vp-index-bar-*`（含 `-dark`）主题变量。
## 1.37.0 (2026-12-27)
- 新增 `vp-swiper` 轮播图组件：支持字符串与对象数组数据驱动及 `#item` 自定义滑块插槽，内置 `pill` / `dot` / `line` / `number` 四形态跨端指示器与 9 方位（含 `outside` 外部定位）、露边卡片缩放（`previousMargin` / `nextMargin` / `itemSpacing` / `cardScale`）、纵向轮播、底部渐变标题栏、角标标签、左右切换箭头、`v-model` 双向绑定与 `prev()` / `next()` / `goto()` / `getCurrent()` 实例方法，新增 `swiper` 中英文词条与 `--vp-swiper-*` 主题变量。
- 新增 `vp-image-preview` 图片预览组件与 `imagePreview` 命令式 API：支持声明式（`v-model` / `v-model:current` + 插槽）与命令式宿主（`imagePreview.show()` / `showImagePreview()` / `closeImagePreview()`，无宿主自动降级 `uni.previewImage`）双模式；内置虚拟 3 槽窗口与自研跨端手势引擎，支持左右切换、循环翻页、双指中心捏合缩放、双击定点放大/还原、放大平移与边缘无缝切图、1x 下拉跟手缩小关闭、90° 旋转、加载失败重试及 Web 端滚轮缩放与键盘快捷键；提供安全区自适应顶/底栏、标题与说明、圆点指示器、缩放/旋转/保存工具条、五处作用域插槽与实例方法，新增 `$vp-z-image-preview`（9550）层级令牌、`imagePreview` 中英文词条与 `--vp-image-preview-*` 主题变量。
## 1.36.1 (2026-12-27)
- 增强 `vp-table` 数据表格：支持右侧冻结列 `fixed: 'right'`，可与左侧冻结列同时启用，形成「左固定 + 中间滚动 + 右固定」三区布局，普通模式与 `maxHeight` 吸顶模式均支持表头、表体、汇总行对齐及点击坐标反算；固定列超宽时左右共同按比例收紧并优先保留中间滚动区（至少 80px），全部列冻结时自动退化为单区全宽并保持原列序；容器富余空间仅补给中间滚动列，同步 `fixed` 类型定义、列布局字段（`isFixedRight`、`fixedRightColumns`、`fixedRightTotalWidth`）与文档演示。
## 1.36.0 (2026-12-26)
- 新增 `vp-back-top` 回到顶部组件：页面滚动达到阈值（`offset`，默认 `400px`）自动平滑淡入显现，点击按可配时长（`duration`）滚动至页首或目标位置（`targetTop`），内置回顶动画防闪烁与反向滑动即时打断；提供中性表面（`default`）/ 品牌实心（`primary`）/ 深墨半透明（`dark`）三种风格、正圆（长文案自动扩展为胶囊）与圆角方形、三档尺寸、图标与短文案、纯色/三参数渐变定制及默认作用域插槽；支持 `right` / `left` / `bottom` 停靠、全面屏底部安全区自动避让、`fixed="false"` 内联展示、受控 `visible` / `scrollTop` 与 `autoScroll="false"` 局部滚动联动，暴露 `scrollToTop()` / `isVisible()` / `getScrollTop()` 方法，并新增 `backTop.ariaLabel` 国际化无障碍词条与 `--vp-back-top-*`（含 `-dark`）主题变量。
## 1.35.0 (2026-12-26)
- 新增 `vp-pagination` 分页器组件：提供多页码与简洁（`mode="simple"`，显示当前页 / 总页数）两种形态，多页码形态页数较多时自动折叠两端为省略号且可见按钮数恒定（`maxButtons`，范围 5~15）；总页数可由 `total` + `pageSize` 推导或通过 `pageCount` 直接指定；支持三档尺寸、圆形页码（`round`）、箭头图标上下页（`arrow`）、自定义文案、整体禁用、仅一页时隐藏（`hideOnSinglePage`）及 `prev` / `next` / `page` / `info` 插槽，提供 `change` 事件与 `goTo()` / `prev()` / `next()` 实例方法，并新增 `pagination` 中英文语言包词条与 `--vp-pagination-*`（含 `-dark`）主题变量。
- 调整 `vp-table` 数据表格列字段配置与 `sort-change` 事件载荷：由 `key` 统一替换为 `field`，与行唯一键 `rowKey` 区分更清晰。
## 1.34.1 (2026-12-26)
- 修复 `vp-popover` 气泡弹出框在 Android 上打开动画结束后阴影才延迟闪出的问题：外层定位壳扩大透明留边以完整包住卡片外溢阴影，同步校正小三角箭头偏移；并将气泡投影收敛为更紧凑的 `0 4px 12px`，阴影范围更克制。
## 1.34.0 (2026-12-26)
- 新增 `vp-table` 数据表格组件：采用拍平式扁平列配置（`columns` / `data`）与蒸汽模式 `flatten` 视图拍平渲染（纯展示数据格、表头格与汇总格父子兄弟成组拍平，行容器坐标反算 `cell-click`，按列标记 `customCell: true` 隔离 `#cell` 自定义插槽）；支持自适应列宽、左侧冻结列（`fixed: 'left'`）、`maxHeight` 表头吸顶与双向滚动、表头点击三态排序（本地/远程/自定义比较器）、底部自动/自定义汇总行（`showSummary` / `summaryMethod`）、自动序号列、斑马纹、全网格边框、三档密度、当前行高亮、加载态与空态，并新增 `table` 中英文语言包词条与 `--vp-table-*`（含 `-dark`）主题变量。
## 1.33.1 (2026-12-26)
- 增强 `vp-toast` 轻提示组件与 `toast` 命令式 API：新增 `type="loading"` 加载态及 `toast.loading()` / `showLoadingToast()` 快捷方法，支持 `circular` 圆环旋转与 `dots` 三点脉冲两种加载指示器（`loadingType`）、无文案纯图标正方形 HUD 卡片、无参调用自动取当前语言包 `common.loading`、默认常驻不自动关闭（`duration: 0`）及连续调用平滑更新文案不中断动画。
- `vp-toast` 新增 `forbidClick` 防穿透遮罩与 `overlay` 半透明暗色蒙层能力：开启后渲染全屏拦截层并同步锁定 Web 端页面滚动，阻止提交与加载期间误触底层交互；淡出或切页清理时立即解除点击拦截与滚动锁，同时扩展 `toast.success` / `error` / `warning` / `info` 第二参数兼容传入附加配置对象，并开放 `--vp-toast-loading-color`、`--vp-toast-loading-track-color`、`--vp-toast-overlay-bg`（含 `-dark`）主题变量。
## 1.33.0 (2026-12-26)
- 新增 `vp-grid` / `vp-grid-item` 宫格组件：支持 1–8 列均分网格、无重叠网格线与 `gutter` 间距卡片双形态、`square` 正方形格子、`direction` 横向/纵向与 `reverse` 倒置排列；宫格项支持 `iconBg` 彩色图标底块（含三参数渐变）、数字徽标与小红点、禁用态、路由跳转（`url` / `linkType`）及 `#default` / `#icon` / `#text` 自定义插槽。
- 新增 `vp-segmented` 分段控制器组件：支持字符串/数字简写与对象数组选项、平滑滑动指示块、通栏等宽与紧凑自适应（`block`）双形态、三档尺寸、胶囊圆角（`round`）、图标/徽标/红点、单项与整体禁用、同步/异步 `beforeChange` 切换拦截与自定义配色，并联动 `vp-form-item` 表单校验。
- 新增 `vp-number-keyboard` 安全数字键盘组件并增强 `vp-code-input`：提供 3 列经典（`default`）与 4 列右侧大动作栏（`custom`）双主题、纯数字/小数金额/身份证模式、自定义扩展键（最多 2 项）、`maxlength` 与 `decimalLimit` 小数位约束、每次打开随机防窥乱序（`randomKeyOrder`）、长按连续退格、安全标题栏、按键震动与底部安全区适配；`vp-code-input` 同步新增 `customKeyboard`、`focused` 与 `click` 事件，支持全程由安全数字键盘接管而不拉起系统键盘。
- 新增 `vp-notify` 消息通知组件与 `notify` 命令式 API：支持命令式宿主（`<vp-notify />` + `notify.primary/success/warning/danger/show/hide`）与声明式（`v-model` + `#default` 插槽）双模式、多页隔离清理、顶部/底部滑入、通栏横幅与圆角浮卡（`card`）形态、四档语义配色、自定义背景渐变与图标、状态栏/安全区自动避让及可关闭常驻提醒，并新增 `notify` / `numberKeyboard` 中英文语言包词条与 `$vp-z-notify`（9650）层级令牌。
## 1.32.0 (2026-12-26)
- 新增 `vp-sticky` 粘性吸顶组件：跨端支持顶部吸顶（`position="top"`）与底部吸底（`position="bottom"`），自动保持原文档流等高占位避免内容跳动；支持自定义偏移量（`offsetTop` / `offsetBottom`）、指定限位容器边缘平滑推出（`containerSelector` / `containerHeight`）、外部局部 `scroll-view` 的 `scrollTop` 驱动、Web 端原生导航栏自动避让（`includeNavBar`）、吸顶轻阴影（`shadow`）、固定态作用域插槽及 `refresh()` / `isFixed()` 实例方法。
- 新增 `vp-popover` 气泡弹出框组件：锚定触发元素的轻量浮层，集操作菜单（`actions`，含图标、角标、红点、分隔线、自定义颜色与禁用项）、文字提示 Tooltip（`content`）与 `#content` / `#action` 自定义插槽于一体；支持 12 方位自动定位、剩余空间不足自动翻转（`autoFlip`）、屏幕安全边距夹紧与始终对准锚点中心的动态箭头，提供 `light` / `dark` 双主题、受控与非受控模式、可选背景遮罩及 `open()` / `close()` / `toggle()` / `updatePosition()` 实例方法。
- 新增 `vp-dropdown-menu` / `vp-dropdown-item` 下拉筛选菜单组件：支持等宽多维筛选条、单选选项列表（含图标、副说明与禁用态）、`#default` 自定义筛选面板插槽、`lockTitle` 锁定标题、向下/向上双方向展开（`direction`）、同步/异步 `beforeToggle` 拦截、自定义激活色、同页菜单互斥及与 `vp-sticky` 组合吸顶筛选。
- 新增 `vp-cascader` 级联选择器组件：用于省市区、多级分类与组织架构步进选择，提供底部弹窗（`v-model:show`）与内嵌（`inline`）双形态；支持末级单值与完整路径数组（`emitPath`）、自定义数据源字段映射、任意中间层级确认（`checkStrictly`）、异步子节点懒加载（`lazy` + `load`）及失败点击重试，自动联动 `vp-form-item` 表单校验并内置中英文语言包词条。
## 1.31.1 (2026-12-25)
- 增强 `vp-modal` 模态框：新增命令式调用 API（`modal.confirm` / `modal.alert` / `modal.show` / `modal.close`，页面末尾放置不绑定 `v-model` 的 `<vp-modal />` 即可作为渲染宿主，支持多页归属隔离、页面卸载自动清理与无宿主时降级 `uni.showModal`，Promise 始终 resolve 为 `{ confirm, cancel, action }` 并支持连续 `await` 弹窗）；新增同步 / 异步 `beforeClose` 关闭拦截（返回 `false` 或 reject 阻止关闭，异步等待期间自动展示按钮加载指示器并锁定按钮与遮罩点击）、`confirmLoading` 受控加载态、`confirmType`（`primary` / `danger` / `warning` / `success`）确定按钮语义配色及 `--vp-modal-confirm-{danger,warning,success}-color`（含 `-dark`）主题变量，同时透传 `open` / `opened` / `close` / `closed` 生命周期事件并暴露 `close()` 实例方法。
- 修复 `vp-overlay` 在微信小程序端经历 `reLaunch` 或页面切换后，因全局 `nextTick` 等待已销毁实例 `setData` 回调挂起而导致遮罩及基于遮罩层的弹窗（`vp-modal` / `vp-popup` 等）偶发停留在透明态无法显现的问题。
## 1.31.0 (2026-12-25)
- 新增 `vp-skeleton` / `vp-skeleton-item` 骨架屏组件：支持 `paragraph` / `list` / `card` / `avatar-text` 四种内置预设布局与 `repeat` 多组重复、`loading` 切换真实内容淡入、`pulse` 呼吸脉冲与 `shimmer` 扫光动画、`round` 胶囊圆角、自定义底色及 `#template` 自由拼装原子块（`text` / `title` / `rect` / `circle` / `avatar` / `image` / `button`），并开放 `--vp-skeleton-*` 深浅色主题变量。
- 新增 `vp-swipe-action` / `vp-swipe-action-group` 滑动单元格组件：支持左右操作按钮数组与 `#left` / `#right` 自定义插槽双模式、横纵方向锁定防滚动冲突、橡皮筋阻尼、轻扫速度与阈值吸附、展开态点击内容自动收起、异步 `beforeClose` 拦截、`open` / `close` / `getStatus` / `measure` 实例方法、手风琴互斥组与 `closeAll()` 及 `--vp-swipe-action-*` 深浅色主题变量。
- 新增 `vp-rate` 评分组件：支持整数与半星（`allowHalf`）、触摸与鼠标横向滑动连续评分（`touchable`）、再次点击清零（`clearable`）、只读精确小数展示、自定义图标或字符、按分值动态变色（`colors`）、分级文案（`texts`）与分数模板（`showScore` / `scoreTemplate`），联动 `vp-form-item` 表单校验与国际化无障碍文案（`rate.ariaLabel`）并开放 `--vp-rate-*` 主题变量。
- 新增 `vp-code-input` 验证码 / 密码格输入组件：支持 `box` / `underline` / `filled` 三种外观与 `gap="0"` 连体模式、2–12 位可配长度、`number` / `text` / `alphanumeric` 字符过滤与 `uppercase` 自动大写、圆点及自定义字符掩码、聚焦闪烁光标、错误态高亮、一次性验证码自动填充、`finish` 事件、`focus` / `blur` / `clear` 实例方法，联动 `vp-form-item` 表单校验与国际化无障碍文案（`codeInput.ariaLabel`）并开放 `--vp-code-input-*` 主题变量。
## 1.30.0 (2026-12-25)
- 新增 `vp-avatar-group` 头像组组件并扩展 `vp-avatar`：`vp-avatar-group` 支持组合式子组件（插槽放置一组 `vp-avatar`）与 `items` 数据驱动双模式，提供自动负间距叠放（支持正负自定义 `gap`）、`maxCount` 超限截断显示尾部 `+N` 计数块、`total` 外部总人数覆盖、`cascade`（`right-up` / `left-up`）层叠方向、统一下发 `size` / `shape` / `radius` / `bordered` / `borderColor`、`items` 模式全组大图预览（`preview`）、`more` / `item-click` 事件、`#more` / `#append` 插槽及 `--vp-avatar-group-more-*`（含 `-dark`）主题变量；`vp-avatar` 同步支持 `borderColor` 自定义描边色与组级配置继承。
- `vp-tag` 扩展可关闭与可选中交互形态：新增 `closable` / `closeIcon` / `show`（支持 `v-model:show`、点击关闭按钮阻止冒泡并派发 `close` 事件，接入国际化无障碍文案 `tag.close`）、`checkable` / `checked`（`v-model:checked` 受控与 `defaultChecked` 非受控切换，派发 `change` 事件，未选中呈中性灰芯片并开放 `--vp-tag-unchecked-*` 深浅色主题变量）、`disabled` 禁用态、`icon` 前置图标及 `customCloseClass` 外部样式类。
- `vp-calendar` 扩展日期区间（`mode="range"`）与多选（`mode="multiple"`）模式：支持连续色带视觉衔接、跨周圆角、起止与同日底文（`rangeStartText` / `rangeEndText` / `rangeSameDayText`）、`allowSameDay`、`maxRange`、`allowDisabledInRange`（跨越禁用日自动重置起点并派发 `range-disabled`）、`maxCount`、`allowEmpty`、`over-range` 事件、区间内置「近7天 / 近30天 / 本周 / 本月」与多选数组快捷项、新增 `clear()` 实例方法及 `--vp-calendar-range-*`（含 `-dark`）主题变量，单选模式保持完全向后兼容。
## 1.29.0 (2026-12-25)
- 新增 `vp-notice-bar` 通告栏组件：支持 `warning` / `primary` / `success` / `danger` / `info` 五档语义配色与深浅色自适应，`round` 圆角、`bordered` 描边、`radius`、`color`、`bgColor`（支持三参数 `linear-gradient`）与 `fontSize` 定制；提供横向自适应双份无缝跑马灯（自动溢出检测、可调 `speed` / `delay`、App 端共享帧时钟直写位移与 Web/小程序端关键帧双轨驱动、`paused` 原地暂停恢复与 `replay` 事件）、`wrapable` 多行折行、`scrollable="false"` 单行省略，以及 `direction="vertical"` 多条纵向无缝轮播（`interval` / `duration`、`change` 与 `click(event, index)` 精准索引回传）；支持 `mode="closeable"`（含 `v-model:show` 与国际化无障碍读屏文案 `noticeBar.close`）和 `mode="link"`，提供 `default` / `left-icon` / `right-icon` / `item` 作用域插槽、`reset()` / `pause()` / `play()` 实例方法及 `--vp-notice-bar-*`（含 `-dark`）主题变量。
## 1.28.0 (2026-12-25)
- 新增 `vp-avatar` 头像组件：支持图片、文字（可选 `initials` 按中英文姓名习惯自动提取 1~2 位缩写并自适应字号）、图标与自定义插槽四种形态及自动降级；提供 `circle` / `square` 形状与自定义 `radius`、`mini` / `small` / `medium` / `large` 四档预设与自定义尺寸、中性灰与 5 档语义实心/朴素（`plain`）色板、`randomBgColor` 确定性随机底色、`bgColor` 渐变背景、`bordered` 叠放外框、`hover` 按压反馈、`preview` 大图预览、`#error` / `#badge` 插槽及 `--vp-avatar-*`（含 `-dark`）深浅色主题变量。
- 新增 `vp-divider` 分割线组件：支持 `horizontal`（水平）与 `vertical`（行内垂直）双方向、`solid` / `dashed` / `dotted` 线型、`hairline` 0.5px 细线、`fade` 水平两端渐隐效果、自定义粗细与三参数渐变配色、水平左/中/右文案位置（`contentPosition` / `sideWidth`）、图标与默认插槽、外边距清零及 `--vp-divider-*`（含 `-dark`）深浅色主题变量。
## 1.27.12 (2026-12-25)
- `vp-toast` 新增 `customClass` 属性与 `externalClasses: ['custom-class']` 外部样式类通道，与组件库其余组件保持一致的样式定制方式。
- 完善无障碍读屏文案国际化支持：`vp-input`（清除输入 / 显示或隐藏密码）、`vp-number-box`（减少 / 增加）、`vp-popup`（关闭弹窗）、`vp-search`（清除搜索）与 `vp-upload`（删除文件）的 `aria-label` 接入内置 `locale` 语言包（`zh-Hans` / `en`），切换语种时同步更新。
- 优化组件库内部结构与层叠顺序令牌：清理插件包内未被引用的冗余历史文件以精简包体，并将 `vp-fab`、`vp-safe-area`、`vp-navbar`、`vp-tabbar`、`vp-drag-cell`、`vp-select`、`vp-modal`、`vp-popup`、`vp-loading` 的默认 `z-index` 统一收敛至 `$vp-z-*` / `VP_Z_INDEX`。
## 1.27.11 (2026-12-24)
- 优化 `vp-input` 与 `vp-search` 的图标：清除图标由叉号 `close` 改为圆形 `close-circle-fill`；前后缀图标、`vp-input` 密码显隐图标与 `vp-search` 左侧图标整体调大一档（`vp-input` 前后缀与密码眼睛 15 / 17 / 19 / 22，`vp-search` 左侧图标 16 / 18 / 20），圆形清除图标按视觉体量比同档图标小 2px，使清除、眼睛、前后缀图标看起来大小一致。
## 1.27.10 (2026-12-24)
- 修复 `vp-circle-progress` 在微信小程序开发态下触发 Vue 告警 `Avoid app logic that relies on enumerating keys on a component instance` 的问题：创建画布上下文时改传原生组件实例，不再把 Vue 实例代理交给微信内部枚举，其余端行为不变。
## 1.27.9 (2026-12-24)
- 重构 `vp-circle-progress` 环形进度条底层绘制与过渡引擎：由双半圆 CSS 边框拼接升级为跨端 `<canvas>` 2D 矢量 `arc()` 一笔绘制（显式绑定画布尺寸、自动按设备 `pixelRatio` 高清缩放，内收抗锯齿边缘防裁平，并补齐首次 layout 二次校准与支付宝小程序 `@ready` 适配），彻底消除 90° 分色边框缝与 6 点钟半圆裁剪接缝；新增逐帧 `easeOutCubic` 插值动画（优先使用 `CanvasContext.requestAnimationFrame`，兼容兜底 `setTimeout`），支持任意幅度及跨 50% 的连续顺滑过渡与中途无缝打断；新增 `lineCap`（`'round' | 'butt'`，默认 `'round'`）与 `duration`（默认 `300ms`，`0` 关闭动画）属性，并接入全端 `useDarkMode()` 深浅色自动重绘、Web `prefers-reduced-motion` 适配及缺少 `uni-canvas` 模块（如旧自定义基座）时的自动视图降级兜底。
## 1.27.8 (2026-12-24)
- 优化 `vp-navbar` 左右操作按钮（`.vp-navbar__action`）的按压反馈：移除按压时的灰色圆角背景色块，改为仅通过降低前景不透明度（浅色 `opacity: 0.45` / 深色及沉浸态 `opacity: 0.55`）使图标与文案变浅，跨浅色、深色与沉浸透明模式均保持一致且无底框残留。
## 1.27.7 (2026-12-23)
- 修复 `vp-page-list` 在 App 蒸汽模式下动态切换系统/应用深浅色主题后，滚动复用回收池中的旧缓存项导致卡片部分浅色、部分深色（及同卡片内局部样式不一致）的问题：监听 App 主题变化重建 `<list-view>` 清空回收池，并在重新挂载后无动画恢复原滚动位置（期间触发 `reload()` / `scrollToTop()` 自动取消恢复）。
## 1.27.6 (2026-12-23)
- 升级 `theme.scss` 设计令牌与视觉色阶：统一浅色冷灰中性色阶并加深品牌实心色（primary `#2563eb` / success `#107a45` / warning `#b45309` / danger `#d0271f` / info `#64748b`），使全库实心按钮、实心标签及文字对比度均达到 WCAG AA（≥ 4.5:1）；集中定义间距（4px 栅格）、圆角、中性阴影、统一缓动曲线（`cubic-bezier(0.22, 1, 0.36, 1)`）与舒适中文行高令牌。
- 完善深色模式表面层级与对比度契约：建立三级深色阶面（页底 `#0f1216` → 卡片容器 `#161b22` → 浮层/抬升表面 `#1c2229`），修复 `vp-tabs` 徽标、`vp-upload` 删除按钮、`vp-calendar` 选中态、`vp-tabbar` 默认中间凸起按钮及 `vp-tag` / `vp-text` / `vp-fab` 在深色模式下的对比度问题；将 `vp-button` 深色朴素/虚线变体底色调整为透明，统一 `vp-line-progress`、`vp-circle-progress` 与 `vp-upload` 进度轨道在浅深色下的默认可见度；移除 `vp-slider`、`vp-tabbar` 的彩色光晕与 `vp-card` 深色卡片阴影。
- 统一弹层与浮层层叠顺序阶梯（`VP_Z_INDEX` / `$vp-z-*`）：收敛为常驻导航 `900` → 悬浮按钮/拖拽代理 `920/930` → `vp-overlay` `9100` → `vp-popup`（含 `vp-action-sheet` / `vp-picker` / `vp-datetime-picker` / `vp-calendar`）`9200` → `vp-modal` `9300` → `vp-select` `9400` → `vp-loading` `9500` → `vp-toast` `9600`，`vp-select` 嵌套在 `vp-popup` / `vp-modal` 内默认不再被遮挡。
- 优化动效性能与无障碍体验：`vp-line-progress`、`vp-upload` 与 `vp-slider` 进度条过渡改由 `transform` 合成层位移/缩放驱动，收敛 `vp-fab` 与按压缩放反馈；补齐 `vp-step` / `vp-steps` 的 `flex-direction` 声明与 `vp-tabbar` 悬浮态嵌套圆角对齐；Web 端新增键盘 `:focus-visible` 焦点环、`prefers-reduced-motion` 减弱动效适配、数字等宽对齐（`tabular-nums`）及核心表单/操作控件 ARIA 语义属性。
## 1.27.5 (2026-12-23)
- 修复 `vp-select` 下拉面板展开时在遮罩层滑动、长按滑动或长按原地松手无法关闭下拉框的问题：监听遮罩 `touchstart` / `touchmove` / `touchend` / `touchcancel` 及 Web 端 `wheel` 事件，滑动位移达到阈值或滚轮滚动时立即收起面板，长按松手或微滑被系统吞掉 `click` 时延时兜底关闭（防底层点击穿透），同时保持面板内部滚动互不干扰。
## 1.27.4 (2026-12-22)
- 精简组件库内部架构与公共模块：抽取跨端节点几何测量（`utils/rect.ts`）、视口与安全区读取（`utils/viewport.ts`）、拖拽手势（`utils/pointer-drag.ts`）、子项注册（`utils/child-registry.ts`）、文本输入与单/多选共享逻辑及样式（`utils/text-input.ts`、`utils/form-option.ts`、`styles/_input-variants.scss`、`styles/_form-option.scss`），减少全库重复代码与样式体积；拆分 `vp-page-list` Web 端下拉刷新引擎，合并 `vp-count-down` 时钟调度器与 `vp-calendar` 年月速选网格。
- 优化多端组件实现细节：`vp-fab` 合并固定与内联模式下的 `#action` 插槽节点（规避微信小程序同名插槽冲突）并改用内置 `vp-icon` `plus` 图标；`vp-collapse-item` 收敛为 Web / App 端 `UniElement.animate` + 小程序端 CSS 过渡双轨实现；`vp-step` 状态标签复用 `vp-tag`；`vp-loading` 补齐微信小程序 `custom-class` 透传。
- 修复 `utils/theme-state.ts` 在 App 端条件编译下的 ASI 语法告警，以及 `utils/rect.ts` 在 Android 蒸汽模式下误解包带 `.value` 属性原生节点（如 `UniTextElement`）导致的测量异常。
## 1.27.2 (2026-12-22)
- 优化 `vp-form` / `vp-form-item` 与 `utils/form.ts` 表单性能与内部实现：建立归一化规则索引与路径/正则缓存以消除高频重复查找和扫描，移除无消费者深响应包装与首屏重复深拷贝，整表校验支持并发执行并按字段顺序汇总结果，精简 `vp-form-item` 计算属性并压扁多余容器层级。
- 优化 `vp-form` 的 `error-type="toast"` 错误提示：页面已挂载 `<vp-toast />` 时优先以纯文字 `vp-toast` 弹出，未挂载时自动回退至 `uni.showToast`。
- 优化 `vp-checkbox` / `vp-checkbox-group`、`vp-radio` / `vp-radio-group` 与 `utils/form-field.ts`：多选组选中态判断与按模板顺序重排改用 `Set` 查表与零拷贝遍历，单选框仅在按钮分段形态下按需订阅组变更通知，并抽离多选与单选共享的尺寸、主题色与值同步逻辑。
## 1.27.1 (2026-12-22)
- 修复 `vp-toast` / `utils/toast.ts` 在页面弹出普通定时提示尚未消失时直接返回上一页（或切换其他页面）会再次弹出同一提示的问题：归属页离开（`deactivateToastHost`）及切换至其他页面宿主（`activateToastHost`）时均立即清空归属旧页的当前提示与定时器，同时保留同页 `setup`/`onLoad`/`onShow` 提前触发提示的首宿主认领机制。
## 1.27.0 (2026-12-21)
- 新增 `vp-steps` / `vp-step` 步骤条组件：支持横向向导与纵向时间轴（`direction`）、组合式子组件与 `items` 数组数据驱动双模式、`dot` 圆点与光晕高亮、`lineStyle` 实线/虚线连接、`reverse` 倒序最新置顶（自动适配视觉首末项与连线着色）以及 `timePosition`（`bottom` / `right` / `left`）三种时间戳排布，满足订单流转、快递物流轨迹与审批进程等场景；内置 `wait` / `process` / `finish` / `success` / `warning` / `error` 六种状态与单项 `status` 覆盖、快捷状态胶囊 `tag`、自定义图标与配色、`clickable` 点击切换与 `disabled` 禁用态，暴露 `next()` / `prev()` / `go()` / `getStepCount()` 实例方法、`default` / `icon` / `title` / `extra` / `desc` / `time` / `left` 作用域插槽及 `--vp-steps-*`（含 `-dark`）深浅色主题变量。
## 1.26.3 (2026-12-21)
- 优化 `vp-calendar` 日历选择器「今天」单元格底部标识：移除默认的「今 / Today」短文案，改为 `6px` 圆点标注（选中态呈反色白点，未选中态呈主题色圆点，开启农历或配置自定义 `bottomText` 时仍优先展示文字，支持通过 `showTodayBadge`、`markers[dateKey].dot` 与 `formatter` 控制显隐）。
## 1.26.2 (2026-12-21)
- 优化 `vp-page-list` 分页列表默认下拉刷新距离：`refresherThreshold` 默认值由 `60` 调整为 `50`，`refresherMaxDragDistance` 未传时的默认上限由 `阈值 × 2`（`120px`）调整为 `阈值 × 1.5`（`75px`），下拉区域视觉比例更紧凑。
- 优化 `vp-page-list` Web（H5）端下拉刷新手感：改用内置指数阻尼曲线与纯 GPU `translate3d` 合成驱动（拖拽期间合帧直写位移、减少重排与重渲染），支持起步预热合成层、过阈值平滑变重、松手弹性回弹与刷新区居中对齐，并在滚动容器启用 `overscroll-behavior-y: contain` 避免触发外层页面下拉。
## 1.26.1 (2026-12-20)
- `vp-radio` / `vp-radio-group` 与 `vp-checkbox` / `vp-checkbox-group` 新增选框位置属性 `placement`（`'left' | 'right'`，默认 `'left'`）：设为 `'right'` 时选框靠右对齐，纵向排列或独立使用时自动铺满整行，左侧长文字自动换行且不挤压右侧选框，支持组级下发与单项覆盖。
- `vp-radio` / `vp-radio-group` 扩展 `type` 形态：在 `default`（圆环圆点）与 `button`（连体分段按钮）基础上新增 `check`（选中时实心圆 + 反色对勾）与 `check-only`（无外框，选中后仅显示默认主题色对勾）；`vp-checkbox` / `vp-checkbox-group` 同步新增 `type`（`'default' | 'check-only'`），并支持在 `vp-radio-group` / `vp-checkbox-group` 上统一设置 `themeColor`（单项可覆盖）。
## 1.26.0 (2026-12-20)
- 新增 `vp-drag-cell` 可拖拽排序单元格组件：支持流式标签（`column="0"`）、单列列表与多列等宽宫格（`column > 0`）拖拽排序，采用「预览态 `transform` 实时插空 + 松手提交 `v-model`」两阶段机制；提供默认长按拖拽（`longPressDuration` / `activeScale` / 滑动防误触取消）与 `handleMode` 手柄拖拽双模式（内置默认手柄并支持 `#handle` 自定义）、`disabled` 禁用与 `vibrate` 震动反馈；支持 `#append` 末尾固定追加入口（`showAppend`）与 `showClose` 屏幕底部删除栏（自动适配安全区、国际化文案与 App 端独立代理浮层，支持 `deleteText` / `deleteActiveText` / `#delete-bar` 定制），派发 `change` / `drag-start` / `sort` / `delete` / `drag-end` 事件，暴露 `measure()` / `cancelDrag()` / `isDragging()` 实例方法及 `--vp-drag-cell-*`（含 `-dark`）深浅色主题变量。
## 1.25.0 (2026-12-20)
- 新增 `vp-fab` 悬浮按钮组件：支持固定四角悬浮（自动避让顶部/底部安全区与 `topInset` / `bottomInset`）与 `:fixed="false"` 内联双形态；提供 6 种语义配色（含 `default` 中性卡片风）× 3 种外观变体（`solid` / `soft` / `plain`）× 3 档尺寸（`small` / `medium` / `large`）、正圆与圆角方形、纯色/渐变背景、内置纯视图十字加号与 `vp-icon` / 自定义图片、Extended FAB 扩展胶囊文案（`text`）、角标红点（`badge` / `dot`）、加载与禁用态；支持 `draggable` 跨端自由拖拽、`dragAxis` 轴向约束与 `magnetic`（`x` / `y` / `none`）智能磁吸贴边；传入 `actions` 可展开按按钮实时象限自动选择方向与内侧标签的 Speed Dial 操作菜单（支持 `v-model:open`、四向轻位移微缩放淡入展开动效、可选 `overlay` 背景遮罩、图标旋转与 `activeIcon`），暴露 `open()` / `close()` / `toggle()` / `getPosition()` / `setPosition()` / `resetPosition()` 实例方法、`default` / `action` 作用域插槽及 `--vp-fab-*`（含 `-dark`）深浅色主题变量。
## 1.24.2 (2026-12-20)
- 优化 `vp-image` 图片组件平台兼容性：`lazyLoad` 仅在微信小程序、支付宝小程序与 iOS 端透传原生 `lazy-load` 属性，`fadeShow` 仅在 Android 端透传原生 `fade-show` 属性，避免在不支持的平台输出无效属性。
- 优化 `vp-page-list` 分页列表平台兼容性：`direction`、`refresher-max-drag-distance` 与 `@scrollend` 仅在 App 与微信小程序端绑定，`@refresherpulling` 仅在 App 与 Web 端绑定，Web 端保持刷新区最大高度限制与回顶锁兜底。
## 1.24.1 (2026-12-20)
- `vp-tree` 树形视图多选模式新增 `checkStrictly` 属性（默认 `false`），与 Element Plus `check-strictly` 行为一致：开启后父子节点复选框互不关联，勾选或取消勾选仅作用于当前节点自身且不产生半选态（`getIndeterminateKeys()` / `getIndeterminateNodes()` 返回空数组）；节点 `disabled` 仅禁用自身而不向子节点继承，禁用父节点下的未禁用子节点仍可正常勾选。
## 1.24.0 (2026-12-20)
- 新增 `vp-count-down` 倒计时组件：支持 `time` 时长与 `endTime` 截止时间戳两种计时来源，`format` 模板支持 `DD` / `HH` / `mm` / `ss` / `S` / `SS` / `SSS` 占位符且缺失的较大单位自动折算；支持 `millisecond` 毫秒级渲染、`text` 纯文本与 `block` 数字色块两种形态、5 种语义配色与 3 档尺寸；内置全局共享时钟合批驱动与 App 蒸汽模式 `list-view` 回收复用适配（`onRecycle` / `onReuse`），切后台恢复后不漂移；提供 `change` / `finish` 事件、`start()` / `pause()` / `reset()` / `getRemain()` 实例方法（归零后调用 `start()` 可直接重新开始）、透传 `current` / `formatted` 的默认作用域插槽及 `--vp-count-down-*`（含 `-dark`）深浅色主题变量。
## 1.23.2 (2026-12-20)
- 重构 `vp-collapse` / `vp-collapse-item` 折叠动效：改用实测像素高度同步平滑拉帘过渡（`220ms cubic-bezier(0.4, 0, 0.2, 1)`），移除易引发首帧双闪与内容延迟的淡入关键帧，使面板容器高度、内容显露与箭头旋转严格同帧同步；展开完成后自动回写 `height: auto` 以适配动态内容与嵌套折叠面板，二次展开命中缓存高度即时启动。
- 修复 `vp-collapse-item` 在 App（Android 蒸汽模式）及 Web 端偶发折叠动画丢失（含页面初次进入时默认展开项首次收起无过渡）的问题：App 与 Web 端改用 `UniElement.animate` 显式起止高度关键帧驱动，微信小程序等端保留 CSS `height` 过渡兜底，并支持展开或收起中途被打断时按缓动进度平滑折返。
## 1.23.1 (2026-12-19)
- 优化 `vp-tabbar` 底部标签栏点击交互：移除标签项按压背景色块与中间凸起按钮（`midButton`）按压透明度反馈，并在 Web 端禁用默认触屏高亮，同时移除不再使用的 `hoverStayTime` 属性与 `--vp-tabbar-hover-bg` 主题变量。
- 组件库内部结构优化：将 App 蒸汽模式深色主题状态监听模块（`theme-state.ts`）由 `vp-collapse` 目录抽离至公共目录 `utils/theme-state.ts`，消除 `vp-navbar` 与折叠面板之间的跨组件目录耦合。
## 1.23.0 (2026-12-19)
- 新增 `vp-navbar` 导航栏组件：默认高度 `44px` 对齐原生导航栏，支持顶部状态栏安全占位（`safeAreaInsetTop` / `statusBarHeight`）、微信小程序右上角胶囊自动避让（`avoidCapsule`）、`fixed` 固定吸顶与 `placeholder` 等高文档流占位、`center` / `left` 标题对齐与副标题、返回 + 首页双键胶囊（`showHome` / `homeUrl` / `homeOpenType`）、`autoBack` 与异步 `beforeBack` 拦截、品牌纯色与三参数 `linear-gradient` 渐变、毛玻璃模糊（`blur`）、透明与 `immersive` + `scrollTop` 沉浸式滚动渐显、`#left` / `#title` / `#right` / `#bottom` 作用域插槽、`layout` 事件、`getMetrics()` / `refresh()` 实例方法及 `--vp-navbar-*`（含 `-dark`）深浅色主题变量。
- 新增 `vp-tabbar` 底部标签栏组件：默认高度 `50px` 对齐原生 `tabBar`，支持经典通栏贴底（含 `round` 顶部双圆角）与悬浮胶囊岛（`shape="floating"`）外观形态、全面屏底部安全区占位（`safeAreaInsetBottom` / `safeAreaBottom`）、`fixed` 固定定位与 `placeholder` 等高文档流占位、`icon` / `activeIcon` 与 `image` / `activeImage` 双态切换、数字上限截断角标（`badge` / `badgeMax` / `showZeroBadge`）与 `dot` 红点、中间凸起大按钮（`midButton` / `midButtonSize` / `midButtonOffset` / `midButtonBg`）、`blur` 毛玻璃、`indicator`（`pill` / `dot`）激活指示器、异步 `beforeChange` 切换拦截、`route` 路由跳转、`click-item` / `mid-click` / `layout` 事件、`#item` / `#icon` / `#text` / `#badge` 作用域插槽、`getMetrics()` / `refresh()` 实例方法及 `--vp-tabbar-*`（含 `-dark`）深浅色主题变量。
## 1.22.0 (2026-12-19)
- 新增 `vp-safe-area` 安全区域组件：同时支持纯占位与默认插槽包裹两种形态，提供 `bottom` / `top` / `left` / `right` / `vertical` / `horizontal` / `all` 方向预设与 `edges` 自由边组合、顶部 `statusBar` 状态栏模式（兼容微信小程序与自定义导航栏）、`minSize` 最小兜底、`extra` 额外留白、`inset` 手动覆盖、`disabled` 动态收起（适配软键盘弹起场景）、`fixed` 贴边固定定位与 `placeholder` 自动文档流占位、深浅色 `surface` 底色、`--vp-safe-area-bg` / `--vp-safe-area-surface-bg` 主题变量，以及 `change` 事件与 `getInsets()` / `refresh()` 实例方法。
## 1.21.0 (2026-12-19)
- 新增 `vp-collapse` / `vp-collapse-item` 折叠面板组件：支持多开与手风琴（`accordion`）、受控 `v-model` 与非受控 `defaultValue`（严格区分 `0` 与 `'0'`，缺省 `name` 自动避让冲突序号）、`default` / `inset` / `card` 三种外观变体（自动隐藏末项底线与首项外距）、左右箭头位置（`arrowPosition`）、`icon` / `label` / `value` / `disabled` / `readonly` 与六大作用域插槽、嵌套隔离与 `vp-collapse-item` 脱离容器独立使用（`v-model:open` / `defaultOpen`）；采用一次性高度切换 + 箭头旋转过渡 + 正文轻量淡入位移规避逐帧重排，内置 App 蒸汽模式深色按压态防闪白、`lazyRender` / `destroyOnClose`、防并发重入异步 `beforeToggle` 拦截钩子及 `toggleAll` / `open` / `close` / `toggle` / `getActiveNames` 实例方法。
## 1.20.0 (2026-12-19)
- 新增 `vp-slider` 滑块组件：纯视图跨端实现（不依赖内置 `slider` 与 `uni-form` 原生模块），同步支持 App（Android / iOS / HarmonyOS）、Web（触屏 + 桌面端鼠标拖拽）与微信小程序；支持单滑块与区间双滑块（`range`，含交叉拖动自动交换边界与重叠自然分离）、水平与垂直方向（`vertical` / `height`）、整数与小数步长（高精度规整 + 非整除末段上限吸附）、步长间断点（`showStops`，自动上限保护）、可点击跳转刻度标注（`marks`）、拖拽/常驻/关闭气泡提示（`showTooltip` / `formatTooltip`）、末端数值显示（`showValue`）、4 档尺寸与自定义粗细配色、`#thumb` / `#end-thumb` 插槽、禁用/只读态、深浅色自适应及 `vp-form-item` 表单校验联动。
- 同步补齐 `vp-slider` 演示页、组件文档、主题变量、`tools/verify-slider.mjs` 回归测试（及 500 项 WCAG AA 对比度门禁校验）与 AI Skill 速查包。
## 1.19.1 (2026-12-19)
- 新增中国农历与二十四节气转换工具 `utils/lunar.ts`（并从 `utils/index.ts` 统一导出 `solarToLunar`、`getSolarTerm`、`getLunarFestival`、`getSolarFestival`、`getLunarDayLabel`、`getLunarYearGanZhi`、`getLunarYearZodiac` 与 `LunarDate`）：依据国家标准《GB/T 33661-2017》内置 1900–2100 年 20 位压缩农历码表与 2-bit 节气查表，完整连续覆盖 1900-01-01 至 2100-12-31，零第三方依赖且不依赖平台 `Intl` 扩展，精确处理 2025–2029 连续五年腊月廿九除夕、闰月与 24 节气。
- `vp-calendar` 新增内置农历展示能力：提供 `showLunar`（默认 `false`）与 `showFestival`（默认 `true`）属性，支持在日期下方展示农历初一月名（如「冬月」「闰六月」）、农历日、传统节日、公历常见节日与 24 节气，并通过 `--vp-calendar-festival-color`（含 `-dark`）高亮节日与节气；保持原有 `flatten` 拍平结构零新增渲染节点，开启 `showLunar` 后 `select` / `change` / `confirm` / `shortcut` 事件与 `getSelected()` 返回的载荷自动附带 `payload.lunar` 完整农历信息。
- 同步更新 `vp-calendar` 农历弹窗与内嵌开关演示、VitePress 在线文档（新增 `docs/tools/lunar.md` 与最新 Web 预览产物）、AI Skill 速查包及 `tools/verify-calendar.mjs` 73,414 天全区间回归测试。
## 1.19.0 (2026-12-19)
- 新增 `vp-calendar` 日历选择器组件：通用单选月历，支持底部弹窗与 `inline` 内嵌双形态、内置（今天/昨天/明天/一周前/一周后）与自定义 `shortcuts` 快捷选择、3 槽循环 `swiper` 左右滑动切月、面板内 4×3 年月速选跳转、按真实月份动态 4/5/6 行高度排布、网格底层居中浅色月份数字水印（`showMonthMark`）、日期上下界（`minDate`/`maxDate`）与自定义禁用（`disabledDate`）、静态标注/打点（`markers`）及 `formatter` 格式化、自定义 `valueFormat`（含 `'timestamp'`），自动联动 `vp-form-item` 表单校验与 `zh-Hans`/`en` 国际化。
- 蒸汽模式性能优化：`vp-calendar` 采用网格全量 `flatten` 拍平 + 外层单容器 `getBoundingClientRectAsync()` 坐标反算点击 + 弹窗关闭态懒挂载；同时按官方拍平限制与鸿蒙「≥2 相邻节点」原则，对 `vp-picker`（联动 `vp-datetime-picker`）滚轮项、`vp-select` 虚拟/常规列表选项行与骨架屏、`vp-tree` 行内标签及搜索高亮分段实施定向 `flatten` 拍平，规避事件/动画/插槽与孤立单节点陷阱。
- 工程规范与配套更新：补充 uni-app x 蒸汽模式性能优化规则与自检清单（`docs/guide/vapor-checklist.md`），同步补齐 `vp-calendar` 演示页、组件文档、主题变量、AI Skill 速查包与 `tools/verify-calendar.mjs` 回归测试。
## 1.18.1 (2026-12-18)
- 修复 `vp-search` 受控模式与交互边界问题：`onActionClick` 统一按受控/非受控取值避免派发未同步值或 IME 组词草稿；`inputAlign` 为 `center`/`right` 时通过动态 `placeholder-class` 同步对齐占位文案；`innerFocus` 与 `disabled`/`readonly` 联动防解除禁用后意外聚焦；`onBlur`/`onClear` 兜底复位 Web 端 IME 组词状态；补充 `leftIcon`/`background`/`boxBackground` 空值与空白字符防御。
- 优化 `vp-search` 跨端样式并补全文档：`.vp-search__left` 补充 `flex-shrink: 0`、`.vp-search__box` 补充 `min-width: 0`，新增只读态文字样式类（Web 端保留正常不透明度）及 App 端图标光学对齐修正，并在文档 `docs/components/search.md` 补全 `Slots` 说明。
## 1.18.0 (2026-12-18)
- 新增 `vp-overlay` 遮罩层组件：采用节点常驻 + `display: none` 隐藏策略规避 App 端反复卸载 `fixed` 节点残留触摸层的问题，遮罩背景与默认插槽内容拆分为同级节点（点击内容区不误触关闭，且背景透明度与毛玻璃模糊不影响插槽清晰度）。
- 支持 `v-model` 显隐控制、`zIndex`（默认 `9995`）、`duration` 过渡时长（支持 `0` 禁用动画与退场中途平滑回弹）、`opacity` / `background` 定制底色、`blur` 毛玻璃模糊（`backdrop-filter`）、`center` / `position`（五向停靠与左上角自由排布）、`mask` 无遮罩收缩模式、`contentFade` / `contentWidth` / `contentHeight`、`maskClosable`、`lockScroll`（接入共享 Web 滚动锁与 App/小程序手势拦截）、`customMaskClass` 及 `click` / `open` / `opened` / `close` / `closed` / `active-change` 事件，内置浅/深色模式与 `--vp-overlay-bg` / `--vp-overlay-bg-dark` 变量。
- `vp-modal`、`vp-popup`（及下层依赖它的 `vp-action-sheet` / `vp-picker` / `vp-datetime-picker`）与 `vp-loading`（`overlay` 全屏遮罩模式）均重构为基于 `vp-overlay` 遮罩层实现，移除重复显隐状态机、独立 Web 滚动锁与 `vp-modal/scroll-lock.ts` 垫片，完整保留 `--vp-modal-mask` / `--vp-popup-mask` / `--vp-loading-overlay-bg`、无遮罩收缩交互、面板缩放/五向滑入动效与全部现有 API。
- 同步新增 `vp-overlay` 演示页、文档、`tools/verify-overlay.mjs` 回归测试与 AI Skill 速查包。
## 1.17.1 (2026-12-18)
- `vp-input`、`vp-textarea`、`vp-select` 新增 `variant="none"` 无样式外观变体（去除边框、背景、圆角与内边距，禁用/只读/展开态保持无边框透明底且忽略 `themeColor` 边框色），`vp-input` 与 `vp-select` 新增 `inputAlign`（`'left' | 'center' | 'right'`）内容水平对齐属性。
- `vp-form` 内部新增表单项顺序登记机制，开启 `border` 时自动隐藏最后一项底部分隔线；`vp-form-item` 新增 `border?: boolean | null` 属性支持单项显式覆盖分隔线显隐。
- 统一主题分割线配色：`$vp-divider` 与 `$vp-border` 统一为 `#dcdfe6`（深色模式 `#2b323b`），`vp-page-list` 浅色底部分割线同步改用 `$vp-divider`；同步更新演示页、组件文档与 AI Skill 速查包。
## 1.17.0 (2026-12-18)
- 新增零外部依赖的函数式国际化模块 `locale`（同步从 `utils/index.ts` 导出）：默认内置简体中文（`zh-Hans`），英文包（`locale/lang/en.ts`）按需导入并支持 Tree-Shaking；提供 `setLocale`、`addLocale`、`getLocale`、`hasLocale`、`setFallbackLocale`、`getLocaleMessages`、`normalizeLocale`（BCP 47 归一化）、`t`、`useLocale`、`subscribeLocale` 及深合并局部词条热覆写与原型污染防护。
- 新增跨端系统语言检测与跟随模块 `locale/system.ts`：提供 `getSystemLocale`、`followSystemLocale` 与 `syncSystemLocale`，通过条件编译隔离各端 API 差异（Web / 微信 / 支付宝小程序自动监听 `uni.onLocaleChange`，App 端读取 `uni.getAppBaseInfo` / `uni.getDeviceInfo` 并支持 `onAppShow` 同步）。
- 12 个含内置文案的组件（`vp-action-sheet`、`vp-modal`、`vp-picker`、`vp-datetime-picker` 含年月日时分滚轮单位、`vp-empty`、`vp-image`、`vp-page-list`、`vp-read-more`、`vp-search`、`vp-select`、`vp-tree`、`vp-upload`）及 2 个核心工具（`utils/form.ts` 表单默认校验提示、`utils/request/utils.ts` 网络错误码描述）全面接入国际化，保持外部 `props` 最高优先级及空串隐藏语义向后兼容。
## 1.16.0 (2026-12-18)
- 新增 `vp-select` 下拉选择组件：跟随表单控件浮层展开、空间不足自动向上翻转、全屏遮罩防滚动脱节（H5 端不锁 `html` 避免回顶），支持单选/多选可单独移除的 Tag 标签与 `collapse-count` 折叠、四档尺寸与三种外观对齐 `vp-input`（下拉面板同步缩放）及 `vp-form-item` 表单校验联动。
- 支持自定义 `label-key` / `value-key` / `disabled-key`（`disabled-key` 支持字段名与 `(item, index) => boolean` 函数），复用 `utils/function` 的 `debounce` 实现本地筛选与远程搜索分页重试，提供常规 `scroll-view` 与 `virtual`（`list-view` 虚拟长列表）双模式、超长文本省略与 `wrap` 换行、深处选中项自动回显定位，以及 `#option` / `#empty` / `#loading`（默认内置骨架占位）插槽。
## 1.15.3 (2026-12-17)
- 阻断级与跨端样式修复：修复 `vp-tree` 缺失 `joinClasses` 导入导致非空树渲染报错的问题并补齐搜索栏/节点行/复选框 `display: flex`；修复 `vp-popup` 无遮罩模式在 App 端因父节点 `pointer-events: none` 屏蔽交互的问题并按方向收缩定位容器、补齐安全区回退；消除 `vp-loading`、`vp-checkbox`、`vp-radio` 深色模式中的 App 不支持嵌套 `var()` 回退，消除 `vp-toast` 与 `vp-read-more` 的 CSS 变量嵌套赋值，并补全全库组件遗漏的 `display: flex`。
- 表单与输入修复：修复 `vp-form` / `vp-form-item` / `utils/form.ts` 的 `skipNextChange()` 微任务顺序倒置、`lastEmittedModel` 改用 `toRaw()` 判等、`formRulesForTrigger` 结合默认触发时机防 `submit` 规则误触发、`props.rules` 动态监听、`blur` 不打断在途 `validating`、`validateFunction` 回调布尔/空 `Error` 语义及数组尾部删除空洞；修复 `vp-search` 非受控 `maxlength` 清空与 Web IME、`vp-number-box` 非受控同步与清空不死锁/严格十进制校验、`vp-input` / `vp-textarea` 下划线禁用态与 `height` 覆写、`vp-switch` 短文案对齐与防折行、选择组禁用防御。
- 展示、弹层与列表导航修复：修复 `vp-button` 小程序 `stopPropagation` 守卫与 `customTextClass` 单层挂载、`vp-text` / `vp-tag` 跨端插槽样式类与 `lines` 小数边界、`vp-circle-progress` / `vp-line-progress` 单位校验与 `customTextClass`、`vp-card` 副标题换行空格、`vp-row` / `vp-col` 点击去重避免吞掉无监听列冒泡；修复 `vp-toast` 无宿主常驻跨页泄漏、`vp-datetime-picker` 紧凑/欧式自定义 `valueFormat` 优先解析与边界重钳制、`vp-picker` App 暗色渐变与主题监听及多列原地更新、`vp-modal` 支持 `zIndex` 与页脚防压缩、`vp-action-sheet` 动态高度滚动；修复 `vp-tabs` 并发测量与短内容滚动钳制、`vp-tree` 剪枝与懒加载调和、`vp-page-list` 回顶阈值与切入受控归位、`vp-upload` 并发调度队列/幂等结算/微信参数钳制/键名优先级对齐、`vp-image` 与 `vp-cell` 跨端布局；补充回归测试与 `vp-tabs` 的 `measure()` 方法文档。
## 1.15.2 (2026-12-17)
- 修复 `vp-tabs` 在 App 端未传 `active-class` 时默认下划线指示器不显示的问题：避免无条件调用 `setProperty('background-color', '')` 将默认背景色清空为透明；动态清空 `active-class` 时 App 端自动回填默认激活文字色，微信小程序端保留 `currentColor` 跟随并锁定指示器几何尺寸。
## 1.15.1 (2026-12-17)
- 上传与展开更多核心修复：修复 `vp-upload` 中断/卸载/清空时反向覆盖父级 `v-model` 与多发中间态事件，补齐选择器与上传生命周期守卫、异常兜底、微信 `mix` 与原图预览优先；修复 `vp-read-more` 受控展开语义（`expanded` 默认 `null`）、空文本清零高度、拆分 `customTextClass` 防测量污染并监听窗口变化重测。
- 表单、输入与选择器修复：修复 `vp-form` / `vp-form-item` / `utils/form.ts` 规则查表、reactive 规则快照、`RegExp`/`Date` 比对、危险路径全量预检、`validateExpression` 异常保护与 `Error` 回调归一化；修复 `vp-input` / `vp-textarea` / `vp-number-box` / `vp-checkbox` / `vp-radio` / `vp-switch` 的聚焦兼容、Web 端 IME 组词保护、键盘失焦丢 `@change`、禁用态对比度与卸载注销；修复 `vp-picker` / `vp-datetime-picker` 空 `children` 识别、级联失配不沿用旧分支、`minuteStep` 下界进位、倒置边界、自定义 `valueFormat` 反向解析、暗黑蒙层适配与跨帧禁用回弹。
- 展示、容器、布局与图标优化：修复 `vp-popup` 悬浮关闭按钮避让安全区与 HarmonyOS 首帧样式顺序、`vp-action-sheet` 超 7 项纵向滚动与深色禁用态、`vp-modal` 按窗口高度动态计算 `max-height`、`vp-cell` 移除 App 端不支持的百分比 `max-width` 并与 `vp-cell-group` 边框联动、`vp-card` / `vp-cell` 解耦 `click` 与 `hover`、`vp-row` / `vp-col` 嵌套点击防穿透与偏移上限收敛、`vp-tabs` / `vp-tree` / `vp-page-list` / `vp-image` / `vp-toast` / `vp-text` / `vp-tag` / `vp-badge` / `vp-button` / `vp-loading` / `vp-empty` / `vp-search` 跨端兼容与无障碍对比度；优化 `vp-icon` 默认字号不压制 `customClass`、补充截断图标名标准别名并移除 `icons.ts` 顶层副作用，全库组件样式显式补齐 `display: flex`。
- 工具库与工程质检：修复 `utils/request` 上传下载 `abort()` 监听器泄漏、`isBinaryData` 误判与 `fulfilled: null` 拦截器兼容；加固 `style.ts` / `layout.ts` / `scroll-lock.ts` / `toast.ts` / `persist.ts`；升级 `tools/contrast-check.js` 实现 434 项 WCAG AA 全量 0 阻断通过，新增 `tools/verify-utils.mjs` 并接入 CI 门禁，同步更新文档、插件说明、`page-meta.json` 与 AI Skill 速查包。
## 1.15.0 (2026-12-16)
- 新增 `vp-popup` 弹出层（五向弹层与抽屉、自动方向圆角、标题栏/关闭按钮、安全区适配、退场防穿透过渡及共享滚动锁 `utils/scroll-lock.ts`）与 `vp-action-sheet` 动作面板（语义色、左侧图标、二级说明、禁用/加载态、自定义内容插槽与关闭防重入）。
- 新增 `vp-loading` 加载指示器（圆环旋转与三点脉冲、尺寸/配色定制、水平/垂直布局与全屏遮罩卡片）、`vp-empty` 空状态（五种场景预设与快捷操作按钮）及 `vp-search` 搜索框（胶囊/方形、无聚焦描边、外层 `background` 与输入盒 `boxBackground` 独立配色、清除、只读跳转、操作按钮与前后插槽）。
- 新增 `vp-picker` 滚轮选择器（单列/多列/级联自动识别、禁用项跳过回弹、弹窗延迟挂载防滚轮高度塌陷、内嵌模式与表单校验联动）与 `vp-datetime-picker` 日期时间选择器（五种模式、闰年与简写边界范围自动钳制、分钟步长、自定义格式化）。
- 同步补齐 7 个组件的演示页、VitePress 文档、Web 在线预览产物（`docs/public/demo`）、AI Skill 速查包与 `tools/verify-picker.mjs` 回归测试，并修复 `tools/build-demo.mjs` 在 Windows 中文路径下同步产物异常退出的问题。
## 1.14.9 (2026-12-16)
- 图标与基础工具：修复 `tools/build-icons.js` 生成非法双竖线 `IconName` 类型与过时变量名并重新生成图标资源；修复 `style.ts` 数组类名拼接与尺寸归一化、`layout.ts` 12 分栏百分比累加超 100%、`date.ts` 微秒/空格时区/负时间戳/转义字面量、`function.ts` `debounce`/`throttle` 无挂起 `flush` 与闭包残留、`id.ts` 冷启动碰撞与空参兜底、`persist.ts` 的 `paths: []`/嵌套路径/原型污染防御与去重写入。
- 网络请求（`utils/request`）：修复未闭合注释、微信小程序传 `null` 可选字段报错、预检取消竞态与 `holder`/`abortToken` 释放遗漏、快捷方法参数覆盖顺序、重复 `abort` 覆盖原因、`mergeConfig` header 优先级与 RFC 3986 scheme 校验，并在 `utils/index.ts` 补齐缺失导出。
- 上传与表单体系：修复 `vp-upload` 自身 `update:modelValue` 回流误触发 `abortAll()` 导致并发互杀、Android `content://` 拷贝竞态、扩展名前导点与 `mode="list"` 缺少重试入口；修复 `vp-form` / `vp-form-item` / `utils/form.ts` 规则互斥漏检、`/g` 正则震荡、4 参异步 `callback`、同步回流与单路径数组解析；移除 `vp-textarea` 违规 `box-sizing: border-box`，修复 `vp-input` / `vp-textarea` / `vp-radio` / `vp-checkbox` / `vp-switch` / `vp-number-box` 的 `null` 值崩溃、代理对截断、动态换值串台、异步卸载竞态与浮点精度等问题。
- 展示与交互组件：修复 `vp-icon` 原型查表、`vp-text` / `vp-tag` 小程序插槽更新与多行省略、`vp-read-more` 受控展开与行高测量、`vp-image` 空 `src` 死等与跨帧重试、`vp-col` 点击阻断外层容器、`vp-badge` `<text>` 变换失效与 `NaN` 显示、`vp-circle-progress` 跨 50% 跳变、`vp-modal` 首帧点击穿透、`vp-toast` 多页宿主隔离与离页清理常驻提示、`vp-tabs` 测量竞态与缩容滚动偏移、`vp-tree` 环路防护与禁用节点勾选推导，以及 `vp-page-list` 项类型冲突、受控空列表不显示 `#empty` 与并发下拉刷新卡死等问题；同步补充 `package.json` 微信分包 `treeShaking` 配置与 `$vp-color-error-*` 主题别名。
## 1.14.8 (2026-12-16)
- 修复 `vp-page-list` 在 H5（Web）端下拉刷新可无限拉到底的问题：新增 `refresherMaxDragDistance` 属性（默认取 `refresherThreshold × 2`，即 `120px`，不小于 `refresherThreshold`），App / 微信小程序透传至 `list-view`，Web 端直接限制内置 `.uni-scroll-view-refresher` 的 `maxHeight` 并同步收敛 `distance`。
- 优化 `vp-modal` 入场与退场过渡：保持节点常驻、`display: none` 隐藏以规避 App 端残留触摸层，通过 CSS `transition`（`180ms` ease-out）实现遮罩渐显与面板缩放平滑过渡；退场立即开启 `pointer-events: none` 防止过渡期拦截触摸，且支持退场中断后直接平滑回弹。
## 1.14.7 (2026-12-16)
- 优化 `vp-page-list` 的 `list` 属性数据链路：通过 `renderList` 直接透传外部响应式数组（零拷贝），完整支持初始空数组及后续 `push` / `splice` / 原地替换元素 / 修改单条字段 / `sort` / `reverse` / 重新赋值，同时保留列表清空或缩短时对回到顶部按钮的联动复核。
## 1.14.6 (2026-12-16)
- `vp-page-list` 新增 `listOnly` 纯列表模式与 `list` 直接数据属性（`request` 改为可选）：开启 `listOnly` 后强制关闭下拉刷新与上拉加载，隐藏加载中 / 没有更多 / 空态 / 首屏失败 / 顶部刷新失败等全部非列表状态，同时 `showBackTop` 在 `listOnly` 模式下默认变为 `false`（仍支持显式传 `true` / `false` 覆盖）。
## 1.14.5 (2026-12-16)
- **Breaking Change**：重构 `vp-page-list` 列表项渲染方式以原生支持 App 蒸汽模式编译期 DOM / 实例回收复用——组件在同文件 `<list-view>` 第一个子节点内直接封装 `<list-item v-for>`，默认插槽作用域由 `{ list }` 升级为单行 `{ item, index }`（使用方无需再手写 `<list-item>` 与 `v-for`）。
- `vp-page-list` 新增 `itemKey`（默认 `'id'`，支持字段名或取值函数）与 `itemType`（多样式卡片拆分复用缓存池，避开内部保留的 `9001~9004`）属性，并在 `types.ts` 导出 `PageListItemKey` / `PageListItemType` 类型；同步更新演示页、文档与 AI Skill 速查包。
## 1.14.4 (2026-12-16)
- 优化 `vp-page-list` 默认视觉与图标提示：下拉刷新增加箭头旋转指示与中性灰旋转圆环，首屏加载升级为居中旋转圆环 + 文案，底部加载状态补齐加载圆环、`arrowup` 上滑提示、左右分割线（没有更多）及透明底带 `reload` 图标的重试胶囊，首屏失败改为失败图标 + 透明底重试胶囊，顶部刷新失败条补齐右侧 `reload` 图标与细底边线，并新增 `--vp-page-list-spinner-color` / `-spinner-track`、`--vp-page-list-divider-color` 等主题变量（含深色模式）。
## 1.14.3 (2026-12-16)
- 调整 `vp-page-list` 下拉刷新默认释放文案：`refresherReleaseText` 默认值由「松手立即刷新」改为「松开立即刷新」。
## 1.14.2 (2026-12-16)
- `vp-page-list` 新增微信小程序（5.38）支持，覆盖 App / Web / 微信小程序；独立导出 `types.ts`（`PageListInstance`、`PageListStatus`、`PageListSuccessEvent`、`PageListErrorEvent`、`PageListSetListOptions`）。
- `vp-page-list` 增强能力：新增 `silentRefresh()` 静默刷新、`setList(nextList, options?)` 局部更新（默认 `abortPending: true` 作废在途请求防回写覆盖）与 `measure()` 视口重测；新增 `loading`（适配骨架屏）、`error`、`refresh-error`、`status` 插槽，以及 `showScrollbar`、`scrollWithAnimation`、`refreshErrorText`、`safeAreaInsetBottom`、`customRefreshErrorClass` 属性和底部/顶部提示相关 CSS 变量。
- 修复 `vp-page-list` 边界与竞态问题：已有数据时下拉刷新第 1 页失败改为顶部轻提示条重试，保留旧列表与底部状态；`refresh()` 在关闭 `refresherEnabled` 时统一派发 `refresher-refresh` 并允许打断第 2+ 页加载；首屏返回空列表（未显式声明 `hasMore`）时直接判定无更多；增强回到顶部迟滞阈值兜底、1200ms 兜底解锁复核与列表缩短后的延时复核。
- 调整 `vp-page-list` 默认中性提示配色为更柔和的浅灰：空态 / 首屏失败大图标浅色 `#c0c4cc`、深色 `#64748b`，空态 / 首屏失败 / 首屏加载、底部状态条、重试按钮与下拉刷新文案浅色 `#aaaaaa`、深色 `#64748b`（保留 CSS 变量覆盖与顶部刷新失败警告条红色语义）。
## 1.14.1 (2026-12-16)
- `vp-page-list` 的 `reset()` 更名为 `reload()`。
## 1.14.0 (2026-12-16)
- 新增 `vp-page-list` 分页列表：基于 `list-view` 虚拟列表，支持 App / Web / 微信小程序；由 `request(page, size)` 拉数，返回数组或 `{ list, total }`，默认插槽写 `list-item`。
- 内置下拉刷新（三态文案）、上滑加载更多、加载中 / 没有更多 / 失败重试、空态与回到顶部；空态与首屏失败态按列表视口撑满、图标 + 文案居中，回到顶部为半透明黑底白图标。
- 提供 `idle` 未请求态（`auto-load="false"` 时不误报空数据）与 `retry()` 失败重试；事件与插槽统一横线命名（`refresher-refresh` / `load-more` / `to-top` / `back-top`），`success` 回传 `total`。
## 1.13.1 (2026-12-14)
- 修复 `vp-modal` 反复开关后整页点不动（App 端）：显隐严格等于 `modelValue`，关闭改为 `display: none` 隐藏，不再依赖入场 / 退场动画、定时器或节点卸载。
- 修复同一帧连点两次会派发两次 `confirm`。
## 1.13.0 (2026-12-13)
- 新增 `vp-switch` 的 `beforeChange` 变化前钩子：在状态提交前调用，参数为将要切换到的值；返回 `false` 取消本次切换，返回 `Promise<boolean>` 可等待异步确认，其余返回值（含 `undefined`）一律放行。取消时不派发任何事件，`disabled` 时钩子不执行。
- 修复 `vp-switch` 禁用态自定义颜色不置灰：`disabled` 时不再注入内联底色，`onColor` / `offColor` / `thumbColor` 让位于 `--vp-switch-*-disabled-*` 置灰规则；禁用态要改色请覆盖对应 CSS 变量。
- 修复 `vp-switch` 轨道内文案被裁：轨道宽度按文案自适应（取 `onText` / `offText` 中更长者），多字中文与英文不再截断，切换时宽度不跳变。
- 新增 `vp-upload` 上传组件：图片 / 视频 / 任意文件选择，宫格与列表两种视图，不依赖 uniCloud 服务空间、不含拖拽排序。
- 按 `image` / `video` / `all` / `mix` 分别调用 `uni.chooseImage` / `uni.chooseVideo` / `uni.chooseFile` / `uni.chooseMedia`；App 的 `mix` 走 chooseMedia，其他端回退到 chooseFile。
- 组件层统一做后缀过滤、去重与数量截断，避免依赖各端 API 不一致的过滤行为；超出数量派发 `exceed`，被过滤的文件名派发 `reject`。
- 属性 `file-mediatype` 更名为 `file-type`：表达「打开哪个系统面板」，与文件项自身的 `fileType` 区分；`image` / `video` / `all` / `mix` 取值不变。
- 上传走 `uni.uploadFile` 自定义接口：进度、HTTP 非 2xx 判失败、中断退回待上传、失败重试、删除前中断任务；响应按 `url-key` 解析远端地址。
- 外部项不带 `key` 时按「`url` / `path` + 文件名 + 大小」推导稳定 key：v-model 重新归一化不再被判成「换了列表」，单向绑定下不会误中断进行中的上传；外部自带 key 优先，列表内重复 key 后出现的项退回随机 key。
## 1.12.0 (2026-12-12)
- 新增 `vp-read-more` 展开更多：文本超过 `lines` 行时折叠省略，并显示「展开更多」按钮，展开后可再次收起；短文本自动隐藏按钮。
- 溢出判定用同宽、不限行的透明测量副本量自然高度，与 `lines × 行高` 比较，展开状态下判定保持稳定；首屏宽度未就绪时自动重试，避免误判。
- 支持 `text` / `lines` / `expanded`（受控）/ `expandText` / `collapseText` / `size` / `type` / `color` / `toggleAlign` / `showIcon` / `iconSize` / `toggleColor`，派发 `change`。
## 1.11.1 (2026-12-12)
- 修复 `vp-modal` 的 `custom-class` 不生效：补 `externalClasses` 声明，打开外部类通道，与其余组件约定一致。
## 1.11.0 (2026-12-12)
- 新增 `vp-row` / `vp-col` 布局组件：12 分栏，`span` / `offset` 支持 0-12，`gutter` 按每栏左右各半分配，`justify` / `align` 控制对齐，两组件均派发 `click` 且列点击不冒泡到行。
## 1.10.0 (2026-12-12)
- 新增 `vp-number-box` 数字输入框：支持 v-model、范围 / 步长 / 精度 / 宽度配置与 4 档尺寸，小数按整数缩放规避浮点尾差。
- `max` 默认不设上限，显式传入才收敛；输入实时同步并按范围与精度收敛，显示保留中间态、失焦收敛；`change` 仅在失焦 / 按钮确认时派发。
## 1.9.0 (2026-12-12)
- 新增 `vp-image` 图片组件：基于原生 `image`，支持加载中 / 失败占位与点击重试、预设圆角（含圆形）、`loading` / `error` 插槽，并透传 `mode` / `lazy-load` / `fade-show`。
## 1.8.0 (2026-12-12)
- 新增 `vp-text` 的 `base` 字号档（14px / 20px 行高），与 `vp-cell`、`vp-tree` 等次要文字档位对齐。
- 修复 `vp-text` 设置 `lines` 后只裁剪行数、不显示省略号：根节点补 `text-overflow: ellipsis`（省略号必须与 `max-lines` 设在同一节点）。
- 文档：`vp-text` 字号改为 5 档说明；注明 `custom-class` 建议只放颜色 / 字号等文字样式，布局样式会在多段子节点上重复生效。
## 1.7.1 (2026-12-11)
- 调整 `vp-toast` 默认图标尺寸 `18` → `16`：字形墨迹与 14px 提示文字视觉等高，各端观感一致。
- 修复 `vp-toast` 在 H5 端图标比文字偏高约 2px：Web 端图标改为下移，与文字视觉居中。
## 1.7.0 (2026-12-11)
- 新增 `vp-modal` 模态框：居中对话框，`v-model` 控制显隐，内置标题、内容与确定 / 取消按钮；默认点击遮罩不关闭，传 `mask-closable` 后按取消处理。
- 入退场渐显 + 面板缩放动画；遮罩拦截 `touchmove` 防止页面滚动穿透，H5 额外锁定页面 `overflow`。
- 支持 `header` / 默认 / `footer` 插槽自定义页头、内容与按钮区，异步提交可在页脚插槽中用 `vp-button` 的 loading 实现。
## 1.6.4 (2026-12-11)
- 修复 `vp-checkbox` / `vp-radio` 的 `theme-color` 在深色模式下不生效：深色样式回退读取浅色变量，自定义主题色在系统深色主题下仍保持。
- 补充 `vp-tree` 的平台支持说明：仅 App / Web，微信小程序不支持。
## 1.6.3 (2026-12-11)
- 修复 `vp-checkbox` / `vp-radio` 在组内未提供 `value` 时串选：缺省项不再登记为同一个空值，改为不参与组取值并打印告警；`value` 默认值由 `''` 改为 `null`，`click` 事件参数类型同步为 `FieldValue | null`。
## 1.6.2 (2026-12-11)
- 调整尺寸 token `$vp-size-height`：`medium` 40px → 36px、`large` 50px → 46px，`mini` / `small` 不变；`vp-input` 默认高度随之变矮，`vp-button` 同步调整。
## 1.6.1 (2026-12-11)
- `vp-tabs` 的 `items` 支持 `value` 字段，`v-model` 绑定该值，`change` 回传 `(value, index, item)`；未传 `value` 的标签回退为索引。
## 1.6.0 (2026-12-11)
- 新增 `vp-tabs` 标签栏：等宽标签 + 下划线指示器，`v-model` 绑定选中索引，`change` 回传 `(index, item)`。
- 支持 `scrollable` 横向滚动（选中项自动居中）、`tab-width`、`indicator-width`、`show-indicator` 与 `active-class` / `inactive-class` 自定义样式。
- `items` 支持 `badge` / `dot`，并提供 `badge` 作用域插槽自定义徽标内容。
- 演示页、组件文档、AI Skill 速查包与组件清单同步更新为 20 个组件。
## 1.5.0 (2026-12-09)
- 新增 `vp-circle-progress` 环形进度条：纯 CSS 双半圆裁剪绘制，支持 `percentage` / `size` / `strokeWidth` / `color` / `trackColor` / `showText`，中心默认显示百分比，也可通过默认插槽自定义内容；相邻进度差不超过 10 时带 160ms 补间，大跳变直接到位，避免左右半圆反向旋转的错误中间态。
- 新增 `vp-line-progress` 线性进度条：轨道 + 填充条，支持 `percentage` / `height` / `color` / `trackColor` / `showText`，右侧默认显示百分比；填充宽度带 160ms 过渡，大跳变也能安全补间。
- 演示页、组件文档、AI Skill 速查包与组件清单同步新增两个组件。
## 1.4.0 (2026-12-09)
- 请求模块新增 `download()` / `upload()`：Promise 化 `uni.downloadFile` / `uni.uploadFile`，复用实例的 `baseURL` / `params` / `headers` / `timeout` / `validateStatus`，支持 `onProgress` 进度回调与 `abort()` / `getTask()` / `abortToken` 中断，默认只认 2xx，失败统一 `RequestError`（新增 `TRANSFER_INIT_FAILED`）。
- 请求模块拆分：任务状态与中断 / 失败结算抽到 `task.ts`，上传下载实现在 `transfer.ts`，错误码中文映射在请求与传输之间共用。
- 上传 / 下载非 2xx 时补最小响应对象，`error.status` / `error.response.status` 取真实状态码；`response.config.headers` 回写归一后的请求头，与请求模块一致。
## 1.3.4 (2026-12-09)
- 调整 `vp-cell`、`vp-card` 点击态底色：由 `$vp-fill`（#f3f4f6）改为新增的 `$vp-fill-light`（#fafafa），按压反馈更轻盈；深色模式不变。
## 1.3.3 (2026-12-09)
- 调整 `vp-cell` 右侧跳转箭头图标：`arrowright` → `right`。
## 1.3.2 (2026-12-09)
- 修复 `vp-button` 的 `round` 胶囊圆角不生效：`.vp-button--round` 写在尺寸档位之前，被同优先级的尺寸圆角覆盖；现将该规则移到尺寸循环之后，与 `vp-tag` 保持一致。
## 1.3.1 (2026-12-09)
- 修复 `vp-button` 在小程序端默认插槽内容不随父级数据更新：`<slot>` 放在 `<text>` 内时，父组件数据变化不会刷新插槽，表现为点击后按钮上的次数一直不变（App / Web 正常）。模板按平台分叉，仅 `MP` 分支改用 `<view>` 包裹 slot（文字样式靠继承生效），其他平台保持原结构。
- 修复 `vp-input` 在小程序端清除按钮与密码明文切换图标点不动：图标上的 `@touchstart.stop` 会编译成 `catchtouchstart`，微信基础库中 touchstart 被 catch 后同节点 tap 不再触发。移除该修饰符，图标改为普通 view 承载 `@click`；同时去掉点击时的灰色背景（`hover-class` 与对应样式），并放开输入框的 `min-width`、固定图标 `flex-shrink: 0`，避免窄容器下图标被原生 input 挤占。
- 修复 `vp-textarea` 字数统计出现「21/20」：原生 maxlength 只截断显示，输入事件里的值仍可能超限，`onInput` 现在按 maxlength 收敛后再写回。小程序 / Web 端输入框补 `width: 100%` 与 `min-width: 0`，消除未开启字数统计时右侧的空白。
## 1.3.0 (2026-12-08)
- 新增 `vp-badge` 徽标：支持数字 / 文字 / 圆点三种形态，数字超过 `max`（默认 99）显示「99+」，`max` 传 0 不限制；5 档语义色，支持 `show` 显隐。
- 传入默认插槽时进入包裹模式，徽标绝对定位到内容右上角，可用于图标、头像等消息提醒；浅色模式品牌色底白字，深色模式亮色底深色字。
## 1.2.1 (2026-12-08)
- `vp-toast` 新增 `icon` 参数：可传入 `vp-icon` 的图标名，优先级高于 `type` 默认图标；名称不存在时不显示图标。新增 `iconSize` 参数控制图标尺寸（默认 18）。
- 主题：品牌色 success `#19be6b` → `#0f9950`、warning `#ff9900` → `#cf8200`、danger / error `#fa3534` → `#d93633`，实心底色更沉稳不刺眼，白字对比度分别提升到 3.69:1 / 3.07:1 / 4.64:1；同步调整对应的按下态与禁用态色值，对比度检查脚本取消全部例外登记。
## 1.2.0 (2026-12-08)
- 新增 `vp-toast` 轻提示：页面根节点放置一次作为渲染宿主，配合 `utils/toast.ts` 的 `toast` API 使用；支持 `none` / `success` / `error` / `warning` / `info` 五种类型图标、`top` / `center` / `bottom` 三个位置、自定义时长与手动关闭。
- 新增 `utils/toast.ts`：`toast` / `showToast` / `hideToast` / `TOAST_DEFAULT_DURATION` 及 `ToastType` / `ToastPosition` / `ToastOptions` 类型，状态为模块级 `ref` 单例，多页面共享。
- 淡出使用 `@keyframes`（蒸汽模式三端 5.31+ 支持），定位容器只占提示自身高度，不遮挡页面交互；入场不做动画，避免首次挂载时动画在首帧后重放造成闪烁。
- `vp-toast` 传入 `type` 时背景改用对应主题色，默认不传类型保持深色半透明底；图标与文字按 20px 行高做视觉居中对齐。
## 1.1.5 (2026-12-08)
- 新增 `vp-cell-group` 单元格组：支持分组标题、顶部外边框、自定义标题插槽与自定义样式类。
- `vp-cell` 新增 `border` 属性（默认 `true`）：底部渲染分隔线，放入分组后分隔相邻单元格；独立使用时传 `:border="false"` 关闭。
## 1.1.4 (2026-12-08)
- 字号统一改用主题档位：`vp-button`、`vp-input`、`vp-textarea` 的写死字号改为引用 `$vp-size-font`，消除与尺寸档位的双来源（视觉不变）。
## 1.1.3 (2026-12-08)
- 修复 `vp-form-item` 必填星号 `*` 与 label 文字垂直错位：星号放大到 20px 后墨迹偏上，视觉中心比 15px 文字高约 4px，现下移 4px 对齐。
## 1.1.2 (2026-12-08)
- 修复 `vp-radio` / `vp-checkbox` 的 `value`（`vp-radio` 另含 `type`）在运行时变化后未重新登记：登记表仍保留旧值，旧值永远命中、新值永不命中，卸载时按新值注销还会漏掉旧登记项，登记表随列表增删无限增长；按钮形态的首末段也会按旧形态切分。
- 新增 `utils/form-field.ts` 的 `retrack()`：原地改写登记项并保留登记位置，维持「登记顺序即模板书写顺序」的约定（多选组据此排输出数组、按钮形态据此判断紧邻分段）。
- 修复 `tools/verify-request.mjs` 沿用 1.1.0 旧命名（`createVaporRequest` / `VaporRequestError` / `isVaporRequestError`）导致用例全部失败。
- 新增 `tools/verify-form-group.mjs`：组通信机制（登记 / 注销 / 改写 / 分段判断 / 退订）回归测试。
- 调整 `vp-form-item` 字号：label 默认 14px → 15px，必填星号 `*` 14px → 20px；两者行高保持 20px，不影响行距。
- 字号统一改用主题档位：`$vp-size-font` 新增 `base: 14px`；`vp-card` 标题改为 15px、副标题改为 12px，`vp-tree` 辅助文字改为 12px，`vp-cell`、`vp-form-item` 改为引用档位（视觉不变）。
## 1.1.1 (2026-12-07)
- **Breaking Change**: `utils/` 通用方法与类型去掉品牌前缀，采用语义化命名。
  - `vaporDate()` → `createDate()`，`VpDate` → `DateTime`
  - `vaporRequest` → `request`，`createVpRequest()` → `createRequest()`，`VpRequestError` → `RequestError`
  - `isVpRequestError()` → `isRequestError()`
  - 请求类型 `VpMethod` / `VpResponse` / `VpRequestConfig` / `VpAxiosInstance` 等 → `HttpMethod` / `HttpResponse` / `RequestConfig` / `HttpClient` 等
  - 表单类型 `VpFormPath` / `VpFormContext` / `VpFormRule` 等 → `FormPath` / `FormContext` / `FormRule` 等
- 修复重命名后 `utils/date.ts` 内部校验函数与导出入口 `createDate()` 同名导致的编译报错，内部函数改为 `buildDate()`。
- 重建 AI 技能包 `docs/public/skills/vapor-ui.zip` 为新命名版本，zip 条目改用正斜杠分隔，兼容 macOS / Linux 的 `unzip`。
## 1.1.0 (2026-12-07)
- **Breaking Change**: 所有组件前缀从 `vapor-` 重命名为 `vp-`，规避 Vue 内置指令冲突风险。
  - 组件目录：`vapor-button/` → `vp-button/`（共 16 个组件目录）
  - 组件文件：`vapor-button.uvue` → `vp-button.uvue`
  - 组件标签：`<vapor-button>` → `<vp-button>`
  - BEM class：`.vapor-button__text--primary` → `.vp-button__text--primary`
  - CSS 变量：`--vapor-button-primary-bg` → `--vp-button-primary-bg`
  - SCSS 变量：`$vapor-color-primary` → `$vp-color-primary`
  - 组件注册名：`VaporButton` → `VpButton`
  - 使用方式：easycom 自动扫描 `uni_modules/*/components/vp-*`，无需手动注册
  - **迁移指南**：升级后需全局替换模板中的 `<vapor-` 为 `<vp-`，并检查自定义样式是否引用了 `.vapor-*` 或 `--vapor-*`

## 1.0.14 (2026-12-07)
- `vp-input` 补齐原生 `input` 属性透传：`name`、`autoFocus`、`confirmHold`、`cursor`、`cursorSpacing`、`selectionStart` / `selectionEnd`、`holdKeyboard`、`placeholderStyle` / `placeholderClass`、`selectionClass`、`textContentType`、`randomNumber`、`controlled`、`alwaysSystem`、`alwaysEmbed`、`safePassword*` 系列；`type` 增加 `none` / `safe-password`。
- `vp-input` 新增 `keyboardheightchange` 事件（`event.detail = { height, duration }`），与 `vp-textarea` 对齐；`change` 保持「每次输入触发」语义，与原生失焦触发的 `change` 不同。
- 修复多选框组 / 单选框组的内存泄漏：`utils/form-field.ts` 的 `onCountChanged` 改为返回退订函数，并新增 `untrack()` 注销单项；`vp-checkbox` / `vp-radio` 卸载时退订回调并注销登记，动态增删（`v-if` / 列表渲染）不再残留回调与登记项，末段判断也不会停在已卸载的项上。
- 修复 `vp-radio` 按钮形态在组内混合 `type="default"` 单项时的错乱：首末段判断由「全部登记项的序号」改为「紧邻的分段」，圆环项会把两侧按钮隔断成各自独立的首末段，按钮不再拖着半截方形边缘；按钮组内的圆环项补充与相邻分段的间距（横向留左右、纵向留上下）。
- 调整 `vp-radio-group` 组级按钮形态：去掉组容器垫底的浅色轨道，分段各自保留自带底色与描边，只有选中段填主题色（与 `docs/components/radio.md` 描述同步）。
- 清理冗余实现：删除 `vp-checkbox` / `vp-radio` 中未被样式消费的 `--vp-*-primary-text` 内联变量、`vp-cell` 空壳的根节点 class 计算，以及组通信中已无调用方的 `count()`；`vp-switch` 文案 class 改用统一的 `joinClasses` 合并。
## 1.0.13 (2026-12-07)
- 新增 axios 风格网络请求模块 `utils/request/`：多实例、请求与响应拦截器、`baseURL` / `params` / `transform*` / `validateStatus`，Promise 化 `uni.request`，支持 `abort()` 与 `createAbortSource()` 令牌中断，失败统一为 `VpRequestError`（默认仅 2xx 成功）。
- 调用形态：`http.get('/user', { params })`、`http({ method, url, data })` 均可；请求头统一用 `headers`，官方字段名 `header` 作为别名兼容。
## 1.0.12 (2026-12-06)
- 修复 form：`vp-form-item` 必填星号（`*`）颜色由亮红 `#fa3534` 调整为更深的错误文案色 `#d0271f`
## 1.0.11 (2026-12-06)
- 修复 form：`deleteFormPath()` 与 `formPathKey()` / `getFormPath()` / `setFormPath()` / `updateFormPath()` 一致，删除前拒绝 `__proto__` / `prototype` / `constructor` 等可能污染原型的路径段，避免删除操作穿透原型链。
## 1.0.10 (2026-12-06)
- 修复 form 校验放行非法值：`format:'date'` 不再把 `NaN` / `Infinity` 当作合法日期；`number` / `int` / `double` / `long` 拒绝 `Infinity` 与 `0x` / `0b` / `0o` 等非十进制写法；`float` 接受任意有限数值（`1` 与 `1.0` 视为浮点，不再误判失败）。
- 修复 tree：`defaultExpandAll` 开启时，树数据异步刷新后同样丢弃已不存在的选中 / 勾选 key，避免 `getCheckedKeys()` 等返回失效节点。
- 修复 form：`setRules()` 只清真正变化的字段的错误提示，不再误清其他字段的校验红字，与 `watch(props.rules)` 行为一致。
## 1.0.9 (2026-12-06)
- 新增 `vp-form` 表单与 `vp-form-item` 表单项：`v-model` 绑定整份表单数据，表单项通过 `prop` 对应字段路径，支持嵌套对象与数组下标路径（如 `profile.nickname`、`users[0].name`）。
- 校验规则支持 `required`、`format` / `arrayType`（string / number / int / float / boolean / array / object / email / url / idcard / date / timestamp 等）、`range`、`pattern`、`minimum` / `maximum`、`exclusiveMinimum` / `exclusiveMaximum`、`minLength` / `maxLength`、`validateExpression` 与 `validateFunction`，失败文案支持 `{label}` 等占位符。
- 支持 `label-position` / `label-width` / `label-align` / `border` / `show-arrow` 布局，`validate-trigger`（bind / blur / submit）与 `error-type`（message / border-bottom / toast / none，可传字符串或数组同时启用多种）错误提示，并提供 `validate` / `validateField` / `clearValidate` / `resetFields` / `setRules` / `setValue` / `submit` 方法。
- `vp-input` / `vp-textarea` 放在表单项内时，失焦会自动通知表单项完成 blur 校验；其余控件由表单项监听绑定数据变化完成 bind 校验。
## 1.0.8 (2026-12-06)
- 优化组件属性类型：`vp-input` 的 `type` / `confirmType` / `size` / `variant`，`vp-textarea` 的 `confirmType` / `size` / `variant`，`vp-checkbox-group` / `vp-radio-group` 的 `direction`、`vp-radio-group` 的 `type`、`vp-tree` 的 `selectableType` 改为字面量联合类型，HBuilderX 编辑模板时会提示可选值。
## 1.0.7 (2026-12-06)
- 新增 Pinia 状态持久化插件 `createPersistedState()`：通过 `defineStore` 的 `persist` 选项开启，支持整个 state 或 `paths` 指定字段、全局 / store 级 `prefix`、完整 `key` 与写入防抖 `debounce`；store 首次创建时自动从 `uni.getStorageSync` 恢复，状态变化后写回，仅持久化 `ref` state。
## 1.0.6 (2026-12-06)
- 新增工具方法模块 `@/uni_modules/vapor-ui/utils`：链式日期 `vaporDate()`（默认当前时间，支持任意格式模板、年 / 月 / 日 / 时 / 分 / 秒边界与加减）、防抖 `debounce()`、节流 `throttle()`（均支持 `leading` / `trailing`，返回最后一次调用结果并暴露 `cancel()` / `flush()` / `pending()`）、随机 ID `createId()`（支持前缀、长度与大小写）。
- 修复多选框组 / 单选框组的值判等：改为先比较类型再比较值，`1` 与 `'1'`、`true` 与 `1` 不再被误判为同一项，与文档「按原始值比对」的约定一致。
## 1.0.5 (2026-12-06)
- 新增 vp-checkbox 多选框与 vp-checkbox-group 多选框组：`value` 标识单项、组的 `v-model` 绑定已选项的值数组，支持方形 / 圆形两种形状、禁用与组级禁用、`direction` / `wrap` 排列控制、4 档尺寸与 `themeColor` 定制，取值按原始值比对（`1` 与 `'1'` 视为两项）。
- 新增 vp-radio 单选框与 vp-radio-group 单选框组：与多选框共用一套组通信机制（`utils/form-field.ts`），组的 `v-model` 绑定被选项的单值，支持禁用与组级禁用、4 档尺寸、`themeColor` 定制，以及 `type="button"` 的按钮形态（整项为一段连体按钮，选中只以背景色表达、文案反白，首末段补外侧圆角）；形态可设在组上由单项跟随（单项优先），组级按钮形态下组容器垫一层与未选中段同色的浅色圆角轨道，选中段的圆角处露出轨道色而非页面底色。
- 新增 vp-switch 开关：`v-model` 绑定 boolean，支持轨道内文案（`onText` / `offText`）、禁用、4 档尺寸，`onColor` / `offColor` / `thumbColor` 定制轨道与滑块颜色；滑块位置不依赖绝对定位，由组件按状态输出「滑块在前 / 文案在前」两种子树顺序实现。
- 组与单项的选中态一律由绑定值推导，组件内部不另存状态；组通过 `provide` 暴露选中判断、开关回调与单项登记，通道名用字符串而非 `Symbol`（uni_modules 插件与宿主工程是两个模块实例，`Symbol` 身份不通用）。
- 与 uni-app x 内置 checkbox / radio 源码对齐的行为：单项点击用 `@click.stop` 不冒泡；多选组输出的值数组按模板书写顺序排列；单选点已选中的项不取消选中。
## 1.0.4 (2026-12-05)
- 新增 vp-textarea 文本域：多行输入，支持字数统计（`showCount`，超出 `maxlength` 上限时标红）、长度限制（`maxlength`，`-1` 不限制）、自动增高（`autoHeight` + `minHeight` / `maxHeight`）、禁用 / 只读、3 种外观（描边 / 浅灰底 / 下划线）× 4 档尺寸，以及 `focus` / `blur` / `confirm` / `linechange` / `keyboardheightchange` 等事件与 `focus()` / `blur()` 组件方法。
## 1.0.3 (2026-12-05)
- 修复 tree：`getCheckedKeys()` / `getIndeterminateKeys()` / `getSelectedKey()` 与 `v-model`、`change` 事件保持一致，统一返回节点原始 key 类型；`check` / `expand` 事件的 `checkedKeys` / `expandedKeys` 同步还原，不再混用内部字符串索引。
- 优化 tree：树数据异步刷新后调和内部选中 / 勾选 / 展开状态，丢弃已不存在的节点 key，受控 `expandedKeys` / `v-model` 以 props 为准重新应用；`checkable`、`defaultExpandAll` 动态切换时正确迁移状态。
- 优化 tree：平台声明与实际验证范围对齐，仅声明 App 平台（目前 App-Android 实测通过），小程序 / Web 端不再声明支持。
- 修复 tag：`customClass` 同时作用到内部文本，便于外部样式定制可见文字外观。
## 1.0.2 (2026-12-05)
优化tree组件
## 1.0.1 (2026-12-05)

修改文档。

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

组件库内的图标统一走 `vp-icon`；配色与尺寸 token 来自 `theme.scss`，深色模式随系统主题切换。各组件的属性、事件、插槽与主题变量详见 [readme.md](readme.md)。
