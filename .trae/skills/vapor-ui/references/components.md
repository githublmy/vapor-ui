# 组件 API 速查

所有组件通过 easycom 自动注册，模板中直接写 `<vp-*>`，不要手写 import。数值型属性用 `:` 绑定；布尔属性为 `true` 时用简写（`clearable`），默认值不用显式传。

## vp-button

按钮：5 类型 × 5 变体 × 4 尺寸。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `text` | string | `''` | 文字；默认插槽优先 |
| `type` | `primary \| success \| info \| warning \| danger` | `primary` | 配色 |
| `variant` | `solid \| plain \| dashed \| soft \| text` | `solid` | 变体 |
| `size` | `mini \| small \| medium \| large` | `medium` | 尺寸 |
| `round` | boolean | `false` | 胶囊圆角 |
| `block` | boolean | `false` | 宽度撑满 |
| `disabled` | boolean | `false` | 禁用，不派发 click |
| `loading` | boolean | `false` | 加载态，不派发 click |
| `icon` | string | `''` | 图标名，取 vp-icon 名称 |
| `iconSize` | number \| string | `''` | 图标尺寸，留空跟随字号档 |
| `hover` | boolean | `true` | 按压态 |
| `hoverStayTime` | number | `60` | 按压态保留毫秒 |
| `customClass` / `customTextClass` | string | `''` | 根节点 / 文字样式类 |

事件：`click(UniPointerEvent)`。插槽：`default`，作用域 `text/type/variant/size/disabled/loading`。

## vp-fab

悬浮按钮：固定四角悬浮（默认）与内联（`:fixed="false"`）双形态，支持扩展胶囊文案、自由拖拽磁吸贴边与象限感知 Speed Dial 操作菜单。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `open` (`v-model:open`) | boolean | `undefined` | 菜单展开状态（不传非受控，传入受控） |
| `fixed` | boolean | `true` | 是否固定悬浮在视口；`false` 退化为内联按钮 |
| `position` | `right-bottom \| left-bottom \| right-top \| left-top` | `right-bottom` | 固定模式初始停靠角 |
| `offsetX` / `offsetY` | number \| string | `16` / `24` | 距水平/垂直边缘偏移 |
| `zIndex` | number | `920` | 固定层级 |
| `type` | `primary \| success \| warning \| danger \| info \| default` | `primary` | 语义配色（`default` 为中性卡片风） |
| `variant` | `solid \| soft \| plain` | `solid` | 外观变体 |
| `size` | `small \| medium \| large` | `medium` | 尺寸（44 / 52 / 60px） |
| `shape` | `circle \| square` | `circle` | 正圆（有文案为胶囊）/ 圆角方形 |
| `icon` / `activeIcon` / `image` | string | `''` | 主图标 / 展开替换图标 / 自定义图片 |
| `iconSize` | number \| string | `''` | 图标或图片尺寸 |
| `text` | string | `''` | 扩展胶囊文案 |
| `showPlus` | boolean | `true` | 未传 `icon` 与 `image` 时是否渲染默认加号图标（`plus`） |
| `background` / `color` | string | `''` | 自定义背景（支持 `linear-gradient`）/ 前景色 |
| `badge` / `badgeMax` / `dot` | string \| number / number / boolean | `''` / `99` / `false` | 右上角徽标与小红点 |
| `shadow` / `hover` / `disabled` / `loading` | boolean | `true` / `true` / `false` / `false` | 阴影、按压反馈、禁用与加载态 |
| `draggable` / `dragAxis` / `magnetic` | boolean / `all \| x \| y` / `x \| y \| none` | `false` / `all` / `x` | 自由拖拽、轴向约束与磁吸贴边 |
| `gap` / `topInset` / `bottomInset` | number \| string | `16` / `0` / `0` | 拖拽边距与额外顶部/底部避让 |
| `safeAreaInsetTop` / `safeAreaInsetBottom` | boolean | `true` / `true` | 是否自动避让顶部/底部安全区 |
| `actions` | `FabAction[]` | `[]` | 操作菜单子项（`{ key, text, icon, image, color, background, badge, dot, disabled }`） |
| `direction` | `auto \| top \| bottom \| left \| right` | `auto` | 菜单展开方向；`auto` 按象限自动向上/向下，标签自动置于屏幕内侧 |
| `rotateOnOpen` / `overlay` / `overlayClosable` / `closeOnSelect` | boolean | `true` / `false` / `true` / `true` | 展开旋转 45° / 可选遮罩（默认无）/ 点遮罩关闭 / 选中关闭 |
| `customClass` / `customIconClass` / `customTextClass` | string | `''` | 主按钮 / 图标加号 / 文案样式类 |

事件：`update:open(open)`、`click(UniPointerEvent)`、`open()`、`close()`、`select(action, index)`、`drag-start(pos)`、`drag-move(pos)`、`drag-end(pos)`。
方法（ref `FabInstance`）：`open()`、`close()`、`toggle()`、`getPosition()`、`setPosition(x, y, animate?)`、`resetPosition(animate?)`。
插槽：`default`（作用域 `open/disabled/loading/dragging/type/variant/size`）、`action`（作用域 `action/index/open`）。

## vp-icon

图标：599 个内置字形（含标准别名共 601 个名称），6 档配色，支持自定义字体图标集（`prefix:name` / `registerIconSet` / `registerIconfont` / `registerIconfontCss` / `registerIcons`）、图片图标（URL / `/static/...` / `registerImageIcons` 浅深色双图）与单次 `fontFamily` 覆写。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `name` | string | `''` | 内置图标名、已注册 `prefix:name`、图片路径/URL，或配合 `fontFamily` 传 Unicode 码点；未命中时不渲染 |
| `prefix` | string | `''` | 已注册自定义图标集前缀（如 `biz`，等价于 `name="biz:xxx"`） |
| `fontFamily` | string | `''` | 显式指定自定义字体族（内联 `font-family` 覆盖默认 `vapor`） |
| `imageMode` | `IconImageMode` | `'aspectFit'` | 图片图标缩放与裁剪模式，仅图片分支生效 |
| `size` | number \| string | `''` | 数字按 px，带单位原样透传；留空走样式默认 16px，不压制 `customClass` |
| `type` | `default \| primary \| success \| warning \| danger \| info` | `default` | 配色（仅字体分支生效） |
| `color` | string | `''` | 自定义颜色，优先级高于 type（仅字体分支生效） |
| `onBg` | boolean | `false` | 压在品牌色块上的前景色（仅字体分支生效） |
| `customClass` | string | `''` | 根节点样式类 |

事件：`click(UniPointerEvent)`。自定义图标注册 API 见 `references/utils.md`。

## vp-text

文本：5 类型 × 5 字号。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `text` | string | `''` | 内容；默认插槽优先 |
| `type` | `default \| primary \| success \| warning \| danger \| error \| info` | `default` | 配色 |
| `size` | `mini \| small \| base \| medium \| large` | `medium` | 字号 |
| `bold` | boolean | `false` | 加粗 |
| `decoration` | `none \| underline \| line-through` | `none` | 装饰线 |
| `color` | string | `''` | 自定义颜色，优先级高于 type |
| `lines` | number | `-1` | 最大行数，超出省略 |
| `userSelect` | boolean | `false` | 可选中 |
| `prefix` / `suffix` | string | `''` | 前后缀文本 |
| `customClass` / `customTextClass` | string | `''` | 外层容器 / 内部文字样式类 |

事件：`click(UniPointerEvent)`。插槽：`default`，作用域 `text/type/size`。

## vp-read-more

展开更多：文本超过 `lines` 行时折叠省略并显示「展开更多」，展开后可收起；短文本自动隐藏按钮。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `text` | string | `''` | 正文；只支持字符串（组件会复制一份用于测量行数），不支持插槽 |
| `lines` | number | `3` | 折叠行数，最小 1 |
| `expanded` | boolean \| null | `null` | 是否展开；留空（`null`）为非受控，显式传 `true` / `false` 为受控模式，由外部在 `change` 中回写 |
| `expandText` / `collapseText` | string | `'展开更多'` / `'收起'` | 两种状态的按钮文案 |
| `size` | `mini \| small \| base \| medium \| large` | `medium` | 正文字号，与 vp-text 同档 |
| `type` | `default \| primary \| success \| warning \| error` | `default` | 正文配色 |
| `color` | string | `''` | 自定义正文颜色，优先级高于 type |
| `align` | `left \| center \| right \| justify` | `justify` | 正文水平对齐（text-align）；Android 对连续中文不支持 justify |
| `showIcon` | boolean | `true` | 按钮箭头 |
| `iconSize` | number | `12` | 箭头尺寸 |
| `toggleAlign` | `left \| center \| right` | `right` | 按钮对齐 |
| `toggleColor` | string | `''` | 按钮文字与箭头颜色，空则用主题色 |
| `customClass` / `customTextClass` / `customToggleClass` | string | `''` | 根容器 / 正文文字 / 按钮附加样式类 |

事件：`change(expanded)`；方法：`measure()`（容器宽度变化后重新测量）。
主题变量：`--vp-read-more-{type}-color`、`--vp-read-more-toggle-color`，以及对应 `-dark` 版本。

> 折叠高度按 `size` 档位行高计算（mini 16 / small 18 / base 20 / medium 22 / large 26 px），不要用 `customClass` 改 `font-size` / `line-height`，否则裁剪与判定会不一致。
> 折叠态同时用 `max-lines` 裁行与 `max-height = lines × 行高` 保底：部分平台 `text` 外层包装会让 `max-lines` 只影响绘制、不改变布局高度，因此裁剪容器必须保留 `min-height: 0`，否则 flex 子项的 `min-height: auto` 会把按钮顶到一整行之后。
> 省略号：官方说明 `max-lines` 超行时 Web 默认显示省略号、App 默认直接裁切，且 Web VDOM / 小程序暂不支持 `max-lines`（Web 蒸汽模式需 HBuilder 5.41+，本组件 Web 版本要求即 5.41，低版本退化为仅 max-height 裁剪）；组件在 text 上同时设了 `text-overflow: ellipsis`。`white-space` 默认值 App/Harmony 为 `keep`、Web 为 `pre-line`，含连续空白时各端排版不同。
> 正文末行到按钮的视觉间距固定 10px，各 `size` 档位的 `margin-top` 会反向补偿半行留白；用 `customToggleClass` 改按钮字号 / 行高会打破补偿，需自行重设 `margin-top`。

## vp-tag

标签：朴素 / 实心，胶囊圆角，4 档尺寸，支持前置图标、可关闭（`closable`）与可选中（`checkable`）模式。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `text` | string | `''` | 文字；默认插槽优先 |
| `type` | `primary \| success \| warning \| danger \| info` | `primary` | 配色 |
| `plain` | boolean | `true` | true 浅底彩字，false 实心 |
| `round` | boolean | `false` | 胶囊圆角 |
| `size` | `mini \| small \| medium \| large` | `medium` | 尺寸 |
| `show` (`v-model:show`) | boolean | `true` | 是否显示标签 |
| `closable` / `closeIcon` | boolean / string | `false` / `'close'` | 右侧关闭按钮与图标名 |
| `checkable` / `checked` / `defaultChecked` | boolean / `boolean \| null` / boolean | `false` / `null` / `false` | 可选模式、受控选中态（`v-model:checked`）与非受控初值 |
| `disabled` / `icon` | boolean / string | `false` / `''` | 禁用态 / 可选左侧前置图标 |
| `customClass` / `customTextClass` / `customCloseClass` | string | `''` | 根节点 / 文字 / 关闭按钮样式类 |

事件：`click(UniPointerEvent)`、`close(UniPointerEvent)`、`change(checked: boolean)`、`update:show(boolean)`、`update:checked(boolean)`。插槽：`default`，作用域 `text/type/plain/round/size/checked/closable/disabled`。

## vp-badge

徽标：数字 / 文字 / 圆点，数字超过 `max` 显示「max+」。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `text` | string \| number | `''` | 内容；纯数字超过 `max` 时显示「max+」 |
| `dot` | boolean | `false` | 圆点模式，忽略 `text` |
| `max` | number | `99` | 数字上限，`0` 不限制 |
| `show` | boolean | `true` | 是否显示 |
| `type` | `primary \| success \| warning \| danger \| info` | `danger` | 配色 |
| `customClass` / `customTextClass` | string | `''` | 徽标气泡 / 气泡文字样式类 |

插槽：`default`，被标记内容；传入后徽标定位到内容右上角。

## vp-count-down

倒计时：按 `format` 模板展示剩余时间，支持毫秒级刷新、截止时间戳、文本 / 数字色块两种形态。模板中缺少的较大单位会折算进下一级（如 `mm:ss` 显示总分钟数）。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `time` | number | `0` | 倒计时总时长（毫秒） |
| `endTime` | number | `0` | 截止时间戳（毫秒），大于 0 时优先于 `time` |
| `format` | string | `'HH:mm:ss'` | 格式模板：`DD` 天 / `HH` 时 / `mm` 分 / `ss` 秒 / `S`、`SS`、`SSS` 毫秒 |
| `autoStart` | boolean | `true` | 是否自动开始 |
| `millisecond` | boolean | `false` | 是否毫秒级渲染（约 30ms 刷新） |
| `variant` | `text \| block` | `text` | 纯文本 / 数字色块 |
| `type` | `default \| primary \| success \| warning \| danger` | `default` | 配色 |
| `size` | `small \| medium \| large` | `medium` | 尺寸 |
| `customClass` / `customTextClass` | string | `''` | 根节点 / 文字（色块）样式类 |

事件：`change(current: CountDownTimeData)`、`finish()`。方法（ref）：`start()`（归零后可直接重新开始）/ `pause()` / `reset()` / `getRemain()`。插槽：`default`，作用域 `current`（`total/days/hours/minutes/seconds/milliseconds`）与 `formatted`。内置全局共享时钟合批与 App 蒸汽模式 `list-view` 回收复用适配（长列表建议传 `endTime`、不开 `millisecond`）。

## vp-count-to

数字滚动：支持数值插值计数（`mode="count"`）与逐位纵向滚轮（`mode="roll"`）、纯文本与数字色块（`variant="block"`）、千分位与小数精度、正负数、前后缀、自定义 `formatter`、动态 `endVal` 无缝衔接及启停控制。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `startVal` | number | `0` | 起始数值 |
| `endVal` | number | `0` | 目标数值；变化时从当前显示值平滑过渡到新目标值 |
| `duration` | number | `1500` | 动画时长（ms），`0` 关闭动画直接到位 |
| `autoStart` | boolean | `true` | 挂载或重置时是否自动开始滚动 |
| `decimals` | number | `0` | 保留小数位数（`0 ~ 10`） |
| `decimal` | string | `'.'` | 小数点字符 |
| `separator` | string | `''` | 千分位分隔符，如 `','` |
| `prefix` / `suffix` | string | `''` | 前缀 / 后缀文案 |
| `mode` | `count \| roll` | `count` | 数值插值计数 / 逐位纵向滚轮 |
| `variant` | `text \| block` | `text` | 纯文本 / 数字色块 |
| `type` | `default \| primary \| success \| warning \| danger \| info` | `default` | 语义配色（兼容 `error`） |
| `size` | `small \| medium \| large \| xlarge` | `medium` | 尺寸档位 |
| `bold` | boolean | `false` | 是否加粗 |
| `color` | string | `''` | 自定义文字颜色（优先于 `type`） |
| `fontSize` | number \| string | `''` | 自定义字号，数字按 px，支持带单位字符串（`roll` 模式下改字号优先用此属性） |
| `easing` | `easeOutExpo \| easeOutCubic \| easeOutQuad \| linear` | `easeOutExpo` | 缓动曲线 |
| `formatter` | `(value: number) => string` | — | 自定义格式化函数，覆盖内置小数与千分位格式 |
| `customClass` / `customTextClass` / `customAffixClass` | string | `''` | 根节点 / 数字（色块） / 前后缀样式类 |

事件：`change(value, formatted)`、`finish(value, formatted)`、`click(event)`。方法（ref）：`start()` / `pause()` / `resume()` / `reset()` / `restart()` / `getCurrent()`。插槽：`default`（作用域 `value/formatted/text/sign/integer/decimal/decimalSymbol/prefix/suffix`）、`prefix`、`suffix`。内置全局共享帧时钟合批与 App 蒸汽模式 `list-view` 回收复用适配。

## vp-qrcode

二维码：零外部依赖 ISO/IEC 18004 编码（Version 1~40、L/M/Q/H 纠错、自动 Numeric/Alphanumeric/UTF-8 Byte），Canvas 2D 高清绘制，支持多种码点与码眼形态、渐变色、中心 Logo、状态遮罩刷新及导出保存。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `value` | string | `''` | 二维码内容（支持 UTF-8 中文/URL） |
| `size` | number \| string | `180` | 画布边长（px / rpx） |
| `errorLevel` | `L \| M \| Q \| H` | `M` | 纠错等级（带 Logo 建议设 `H`） |
| `color` | string \| string[] | `'#111827'` | 前景色或 2~5 色渐变数组 |
| `backgroundColor` | string | `'#ffffff'` | 背景与静区底色 |
| `margin` | number | `2` | 四周静区模块数（`0 ~ 10`） |
| `dotStyle` | `square \| rounded \| dots` | `square` | 数据码点形状 |
| `eyeStyle` | `square \| rounded \| circle` | `square` | 定位码眼形状 |
| `eyeColor` | string | `''` | 定位码眼独立颜色 |
| `icon` / `iconSize` | string / number \| string | `''` / `''` | 中心 Logo 图片与尺寸（自动限制遮挡上限） |
| `iconBackgroundColor` / `iconPadding` / `iconBorderRadius` | string / number / number | `'#ffffff'` / `4` / `6` | 中心 Logo 底衬样式 |
| `bordered` | boolean | `true` | 外层卡片边框 |
| `status` | `active \| loading \| expired \| scanned` | `active` | 状态遮罩 |
| `statusText` / `refreshText` | string | `''` | 覆盖遮罩提示与刷新按钮文案 |
| `customClass` | string | `''` | 根节点样式类 |

事件：`ready({ size, version, moduleCount })`、`refresh()`、`error({ code, message })`、`click(event)`。方法（ref）：`redraw()` / `toDataURL(type?, quality?)` / `toTempFilePath()` / `save(fileName?)`。插槽：`status({ status })`。

## vp-barcode

条形码：零外部依赖一维条形码独立组件，Canvas 2D 高清绘制，支持 11 种国际标准码制、自动校验码、商品码保护条分组明文、窄屏等比自适应与导出保存。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `value` | string | `''` | 条形码数据内容 |
| `format` | `CODE128 \| CODE128A \| CODE128B \| CODE128C \| EAN13 \| EAN8 \| UPCA \| CODE39 \| ITF14 \| ITF \| CODABAR` | `CODE128` | 条形码码制 |
| `width` / `height` | number \| string | `''` / `80` | 宽度（留空自适应，支持 `'100%'`）/ 条纹区高度 |
| `barWidth` | number | `2` | 单模块期望条宽（`1 ~ 6` px） |
| `lineColor` / `backgroundColor` | string | `'#111827'` / `'#ffffff'` | 条纹色与画布底色 |
| `margin` | number | `10` | 画布留白（px） |
| `displayValue` / `text` | boolean / string | `true` / `''` | 显示明文 / 自定义覆盖明文（不影响编码） |
| `textPosition` / `textAlign` | `bottom \| top` / `left \| center \| right` | `bottom` / `center` | 明文位置与对齐 |
| `textMargin` / `fontSize` / `fontWeight` / `textColor` | number / number / `normal \| bold` / string | `6` / `14` / `normal` / `''` | 明文样式 |
| `flat` | boolean | `false` | EAN / UPC 保护条是否等高平齐 |
| `mod43` | boolean | `false` | `CODE39` 是否附加 Mod 43 校验字符 |
| `bordered` | boolean | `true` | 外层卡片边框 |
| `customClass` | string | `''` | 根节点样式类 |

事件：`ready({ format, width, height, displayText, checkDigit })`、`error({ code, message, format })`、`click(event)`。方法（ref）：`redraw()` / `toDataURL(type?, quality?)` / `toTempFilePath()` / `save(fileName?)`。插槽：`error({ code, message })`。

## vp-circle-progress

环形进度：Canvas 2D 矢量一笔绘制（缺少 `uni-canvas` 模块时自动降级视图圆环），0-100，支持端点样式、逐帧插值动画与自定义中心内容。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `percentage` | number | `0` | 进度百分比，超出 0-100 自动收敛 |
| `size` | number \| string | `120` | 圆环直径，数字按 px，支持带单位字符串 |
| `strokeWidth` | number \| string | `6` | 圆环线宽，数字按 px，支持带单位字符串 |
| `lineCap` | `round \| butt` | `round` | 进度弧端点形状：圆头 / 平头（满环 100% 自动平口闭合） |
| `duration` | number | `300` | 进度变化动画时长（ms），`0` 关闭动画直接到位 |
| `color` | string | `''` | 进度环颜色，留空使用主题色（随浅/深色自动重绘） |
| `trackColor` | string | `''` | 轨道颜色，留空使用默认色（随浅/深色自动重绘） |
| `showText` | boolean | `true` | 是否显示中心内容 |
| `customClass` | string | `''` | 根节点样式类 |
| `customTextClass` | string | `''` | 中心百分比文字样式类 |

插槽：`default`，作用域 `percentage`；传入后替代中心百分比文字（`showText` 为 `true` 时生效）。

动画：采用逐帧 `easeOutCubic` 插值动画，支持任意幅度及跨 50% 连续平滑过渡与中途无缝打断，默认中心百分比同步滚动。

## vp-line-progress

线性进度：轨道 + 填充条，右侧可显示百分比。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `percentage` | number | `0` | 进度百分比，超出 0-100 自动收敛 |
| `height` | number \| string | `6` | 进度条高度，数字按 px |
| `strokeWidth` | number \| string | `''` | 进度条线宽（`height` 别名，有效值优先于 `height`） |
| `color` | string | `''` | 进度条颜色，留空使用主题色 |
| `trackColor` | string | `''` | 轨道颜色，留空使用默认色 |
| `showText` | boolean | `true` | 是否在右侧显示百分比或默认插槽 |
| `customClass` | string | `''` | 根节点样式类 |
| `customTextClass` | string | `''` | 右侧百分比文字样式类 |

插槽：`default`，作用域 `percentage`；传入后替代右侧百分比文字（`showText` 为 `true` 时生效）。

动画：填充条宽度带 160ms 过渡，大跳变也安全补间。

## vp-tabs

标签栏：等宽标签 + 下划线指示器，只负责标签栏，内容由使用方按选中值渲染。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `items` | `{ title: string; value?: number \| string; badge?: string; dot?: boolean }[]` | `[]` | 标签数据，按数组顺序等宽排列；`value` 为绑定值，不传回退索引；`badge` 显示数字/文字徽标，`dot` 显示小红点 |
| 插槽 `badge` | `item`, `index` | - | 自定义徽标内容，替代内置 badge/dot |
| `v-model` | number \| string | `0` | 当前选中标签的绑定值；优先匹配 `items` 的 `value`，未匹配时按索引收敛 |
| `scrollable` | boolean | `false` | 标签较多时开启横向滚动，标签宽度随文字自适应；选中项尽量对齐视口中心，首尾受边界限制 |
| `tabWidth` | number \| string | `0` | 标签宽度：数字按 px，字符串支持 `"96px"`/`"192rpx"`；`0` 按文字自适应 |
| `indicatorWidth` | number \| string | `0` | 下划线宽度：数字按 px，字符串支持 `"40px"`/`"80rpx"`；`0` 按文字宽度，设置后不超过标签宽度 |
| `showIndicator` | boolean | `true` | 是否显示底部下划线指示器 |
| `customClass` | string | `''` | 根节点样式类 |
| `activeClass` | string | `''` | 选中标签文字的样式类，用于自定义激活态（下划线只跟随其 `color`） |
| `inactiveClass` | string | `''` | 未选中标签文字的样式类 |

事件：`v-model`（值）、`change(value, index, item)`；点击当前标签不重复触发。
插槽：`badge`（`item`、`index`），自定义徽标内容，替代内置 `badge`/`dot`。
主题变量：`--vp-tabs-bg`、`--vp-tabs-text`、`--vp-tabs-active`、`--vp-tabs-badge`，以及对应 `-dark` 版本。

## vp-row / vp-col

布局：12 分栏。`vp-row` 是行容器，`vp-col` 是列容器，配合创建栅格布局；超过 12 栏自动换行。

**vp-row 属性**

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `gutter` | number \| string | `0` | 分栏间隔，每栏左右各占一半；数字按 px，支持静态带单位写法 `gutter="24rpx"`（无需冒号），也支持 `24rpx`/`1.2rem`/`30%` |
| `justify` | string | `'flex-start'` | 主轴对齐，取值同官方 justify-content：center / flex-start / flex-end / space-between / space-around / space-evenly |
| `align` | string | `'center'` | 交叉轴对齐，取值同官方 align-items：center / flex-start / flex-end / stretch |
| `customClass` | string | `''` | 根节点样式类 |

**vp-col 属性**

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `span` | number \| string | `0` | 占据栏数 0-12，`0` 表示宽度随内容 |
| `offset` | number \| string | `0` | 左偏移栏数 0-12 |
| `customClass` | string | `''` | 根节点样式类 |

列内文字对齐请在 `text` 组件上写 `text-align`（样式不继承，`text-align` 不适用于列容器 `view`）。
事件：`vp-row` 与 `vp-col` 均派发 `click(UniPointerEvent)`，`vp-col` 通过 `vp-row` 提供的上下文标记防重复触发（并向嵌套外层 `vp-row` 级联），不阻断更外层容器（如 `vp-card` / 列表项）的点击冒泡。
插槽：`vp-row` 默认插槽放 `vp-col`；`vp-col` 默认插槽作用域 props 为 `span` / `offset`。
实现：宽度用预置百分比表（`span/12`），gutter 用每栏左右 padding 各半，uvue 默认 `box-sizing: border-box`，不依赖 `gap`（蒸汽模式 5.33+ 才支持）/ `calc()` / 负 margin。gutter 尺寸复用统一 `normalizeSize` 约定（数字/纯数字按 px，带单位原样透传后折半）。

## vp-safe-area

安全区域：全面屏 / 刘海屏 / 灵动岛 / 手势条跨端适配组件，无插槽时纯占位，有插槽时自动切换包裹容器。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `position` | `'bottom' \| 'top' \| 'left' \| 'right' \| 'vertical' \| 'horizontal' \| 'all'` | `'bottom'` | 安全区方向预设；传入 `edges` 时以 `edges` 为准 |
| `edges` | `('top' \| 'right' \| 'bottom' \| 'left')[] \| null` | `null` | 自定义激活边集合；`null` 沿用 `position`，`[]` 全部关闭 |
| `disabled` | boolean | `false` | 临时收起安全区与 `extra` 留白（包裹模式仍渲染插槽，适合软键盘弹出） |
| `statusBar` | boolean | `false` | 顶部安全区改用 `var(--status-bar-height, 0px)`（自定义导航栏在微信小程序与 App 推荐开启） |
| `fixed` | boolean | `false` | 贴边固定定位（支持 `top` / `bottom` / `left` / `right` 单边锚定） |
| `placeholder` | boolean | `false` | `fixed` 时在原文档流生成等尺寸占位节点，防止遮挡正文 |
| `zIndex` | number | `900` | `fixed` 层级（低于 Web tabBar 998 与 `vp-overlay` 9100） |
| `background` | string | `''` | 自定义背景色（优先于 `surface` 与 CSS 变量） |
| `surface` | boolean | `false` | 启用深浅色表面底色（浅色 `#ffffff` / 深色 `#161b22`） |
| `extra` | number \| string | `0` | 激活边在安全区外额外叠加的留白尺寸（数字按 px） |
| `minSize` | number \| string | `0` | 单边最小兜底尺寸（数字按 px，仅支持 px/rpx，App 自动忽略百分比） |
| `inset` | number \| string \| null | `null` | 手动覆盖系统安全区尺寸（`0` 显式归零，`null`/空串跟随系统） |
| `customClass` | string | `''` | 主容器外部样式类 |
| `customContentClass` | string | `''` | 默认插槽内容区外部样式类 |

事件：`change(insets: { top, right, bottom, left, statusBarHeight })`。
插槽：默认插槽作用域 props 为 `{ insets }`。
方法（`ref`）：`getInsets()`、`refresh()`（重新读取系统安全区并重测 `fixed + placeholder` 尺寸）。
主题变量：`--vp-safe-area-bg`、`--vp-safe-area-surface-bg`，以及对应 `-dark` 版本。

## vp-navbar

导航栏：自定义顶部导航栏，内置状态栏占位、微信小程序胶囊避让、双键胶囊、自动返回拦截、毛玻璃与沉浸式滚动渐显。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `title` / `subtitle` | string | `''` | 主标题 / 副标题（单行超长自动省略） |
| `titleAlign` | `'center' \| 'left'` | `'center'` | 标题对齐方式；`center` 自动对称避让左右按钮与小程序胶囊 |
| `leftArrow` / `leftText` / `leftIcon` / `leftIconSize` / `leftDisabled` | boolean / string / number\|string | `true` / `''` / `'left'` / `20` / `false` | 左侧返回图标、文案、尺寸与禁用 |
| `showHome` / `homeIcon` / `homeUrl` / `homeOpenType` | boolean / string / `'reLaunch' \| 'switchTab' \| 'redirectTo'` | `false` / `'home'` / `''` / `'reLaunch'` | 首页按钮；与 `leftArrow` 同开组合为双键胶囊 |
| `autoBack` / `backDelta` / `beforeBack` | boolean / number / `() => boolean \| Promise<boolean>` | `false` / `1` / `null` | 自动 `navigateBack`、层数与同步/异步拦截钩子 |
| `rightText` / `rightIcon` / `rightIconSize` / `rightDisabled` | string / number\|string / boolean | `''` / `''` / `20` / `false` | 右侧操作文案、图标、尺寸与禁用 |
| `fixed` / `placeholder` / `zIndex` / `height` | boolean / number / number\|string | `false` / `false` / `900` / `44` | 固定吸顶、等高文档流占位、层级与主体高度 |
| `safeAreaInsetTop` / `statusBarHeight` / `avoidCapsule` | boolean / number\|string\|null / boolean | `true` / `null` / `true` | 顶部状态栏占位、手动覆盖高度与微信小程序右上角胶囊自动避让 |
| `border` / `shadow` / `transparent` / `blur` | boolean / boolean\|number\|string | `true` / `false` / `false` / `false` | 底线、阴影、全透明与毛玻璃背景模糊（`true` 默认 `12px`） |
| `immersive` / `scrollTop` / `scrollThreshold` / `immersiveColor` | boolean / number / number / string | `false` / `0` / `120` / `'#ffffff'` | 滚动渐显沉浸模式与顶部阶段前景色 |
| `background` / `color` / `titleColor` / `leftColor` / `rightColor` | string | `''` | 自定义背景（支持三参数 `linear-gradient`）与各区前景色 |
| `customClass` / `customTitleClass` / `customLeftClass` / `customRightClass` | string | `''` | 根节点 / 主标题 / 左右容器外部样式类 |

事件：`click-left(event)`、`click-home(event)`、`click-title(event)`、`click-right(event)`、`layout(metrics)`。
插槽：`#left`、`#title`、`#right`、`#bottom`（均透传 `{ metrics, immersiveProgress, isImmersiveLight }`）。
方法（`ref`）：`getMetrics()`、`refresh()`。
主题变量：`--vp-navbar-bg`、`-blur-bg`、`-title-color`、`-subtitle-color`、`-action-color`、`-disabled-color`、`-border-color`、`-hover-bg`、`-capsule-bg`、`-capsule-border`，以及对应 `-dark` 版本。

## vp-tabbar

底部标签栏：通栏贴底与悬浮胶囊岛双形态，内置底部安全区占位、双态图标/图片、角标红点、中间凸起大按钮、毛玻璃与异步切换拦截。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` / `modelValue` | number \| string | `0` | 当前选中值（优先匹配 `item.value`，否则按索引） |
| `items` | `TabbarItem[]` | `[]` | 项字段：`text` / `value` / `icon` / `activeIcon` / `image` / `activeImage` / `badge` / `badgeMax` / `dot` / `disabled` / `midButton` / `midButtonBg` / `midButtonColor` / `url` / `openType` |
| `shape` / `indicator` | `'default' \| 'floating'` / `'none' \| 'pill' \| 'dot'` | `'default'` / `'none'` | 通栏或悬浮胶囊岛；无 / 图标胶囊背板 / 底部圆点指示器 |
| `fixed` / `placeholder` / `zIndex` / `height` | boolean / number / number\|string | `false` / `false` / `900` / `50` | 固定贴底、等高文档流占位、层级与主体高度（默认对齐原生 50px） |
| `safeAreaInsetBottom` / `safeAreaBottom` | boolean / number\|string\|null | `true` / `null` | 底部安全区适配与手动覆盖高度 |
| `round` / `border` / `shadow` / `blur` / `background` | boolean / boolean / boolean\|null / boolean\|number\|string / string | `false` / `true` / `null` / `false` / `''` | 通栏顶部双圆角、边框、阴影（悬浮默认开）、毛玻璃与纯色/三参数渐变底色 |
| `activeColor` / `inactiveColor` / `iconSize` | string / number\|string | `''` / `''` / `22` | 选中/未选中前景色与图标尺寸 |
| `midButtonSize` / `midButtonOffset` | number\|string | `46` / `14` | 中间凸起按钮直径与上抬偏移 |
| `badgeMax` / `showZeroBadge` | number / boolean | `99` / `false` | 数字徽标截断上限与 0 是否展示 |
| `beforeChange` / `route` | `(v, i, item) => boolean \| Promise<boolean>` / boolean | `null` / `false` | 切换前同步/异步拦截钩子与自动路由跳转 |
| `customClass` / `customItemClass` | string | `''` | 根节点与单项外部样式类 |

事件：`update:modelValue(value)`、`change(value, index, item)`、`click-item(value, index, item)`、`mid-click(item, index)`、`layout(metrics)`。
插槽：`#item`、`#icon`、`#text`、`#badge`。
方法（`ref`）：`getMetrics()`、`refresh()`。
主题变量：`--vp-tabbar-bg`、`-blur-bg`、`-border-color`、`-floating-border`、`-active-color`、`-inactive-color`、`-disabled-color`、`-pill-bg`、`-badge-bg`、`-mid-bg`、`-mid-ring`，以及对应 `-dark` 版本。

## vp-steps / vp-step

步骤条：横向流程向导、纵向快递物流轨迹与审批进程，支持组合式 `<vp-step>` 与 `:items` 数组数据驱动。

- `vp-steps` 属性：`active` / `v-model:active`（`number`，默认 `0`，传总数表示全部完成）、`direction`（`'horizontal' | 'vertical'`，默认 `'horizontal'`）、`items`（`StepItemOption[]`）、`dot`（`boolean`，圆点+光晕模式）、`activeStatus`（`'wait' | 'process' | 'finish' | 'success' | 'warning' | 'error'`，默认 `'process'`）、`finishStatus`（默认 `'finish'`，可设 `'success'`）、`lineStyle`（`'solid' | 'dashed'`）、`timePosition`（`'bottom' | 'right' | 'left'`，默认 `'bottom'`）、`timeWidth`（默认 `68`）、`reverse`（`boolean`，倒序最新置顶）、`clickable`（`boolean`）、`activeColor` / `finishColor` / `inactiveColor`、`activeIcon` / `finishIcon`（默认 `'check'`）/ `inactiveIcon` / `errorIcon`（默认 `'close'`）/ `warningIcon`（默认 `'exclaimination'`）、`space`、`customClass`。
- `vp-steps` 事件：`update:active`、`change(index)`、`click-step({ index, name, status, title, disabled })`。
- `vp-steps` 插槽：`default`（放置 `vp-step`）、`item({ item, index, status, active })`（`items` 模式底部扩展区）。
- `vp-steps` 方法：`next()`、`prev()`、`go(index)`、`getStepCount()`。
- `vp-step` 属性：`title`、`desc`、`time`、`subTime`（`timePosition="left"` 次行时间）、`status`（单项覆盖状态）、`icon`、`iconSize`、`activeColor`、`disabled`、`index`、`name`、`tag`（标题右侧快捷状态胶囊）、`tagType`（`'primary' | 'success' | 'warning' | 'danger' | 'info' | ''`）、`customClass` / `customTitleClass` / `customDescClass` / `customTimeClass`。
- `vp-step` 插槽：`default({ index, status, active, isFirst, isLast })`、`icon`、`title`、`extra`、`desc`、`time`、`left`。

## vp-card

卡片：标题 / 副标题 / 边框 / 阴影 / 点击态。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `title` | string | `''` | 标题 |
| `subtitle` | string | `''` | 副标题 |
| `border` | boolean | `true` | 边框 |
| `shadow` | boolean | `false` | 阴影 |
| `hover` | boolean | `false` | 是否开启点击按压态（`click` 事件独立派发，不再受 `hover` 限制） |
| `hoverStayTime` | number | `100` | 点击态保留毫秒 |
| `customClass` | string | `''` | 根节点样式类 |
| `customHeaderClass` / `customTitleClass` / `customSubtitleClass` / `customBodyClass` / `customFooterClass` | string | `''` | 局部样式类 |

事件：`click(UniPointerEvent)`。
插槽：`default`（作用域 `title/subtitle`）、`header`（`title/subtitle`）、`footer`（`title`）。

## vp-cell / vp-cell-group

单元格：标题 / 内容值 / 说明 / 箭头 / 点击态；`vp-cell-group` 负责分组标题与外边框。

### vp-cell 属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `title` | string | `''` | 左侧标题 |
| `value` | string | `''` | 右侧内容值 |
| `label` | string | `''` | 标题下方说明 |
| `isLink` | boolean | `false` | 右侧箭头 |
| `hover` | boolean | `false` | 是否开启点击按压态（`isLink` 为 true 时默认也有按压态；`click` 始终派发） |
| `border` | boolean | `true` | 底部分隔线（位于 `vp-cell-group` 内时随组 `border` 联动） |
| `hoverStayTime` | number | `100` | 点击态保留毫秒 |
| `customClass` | string | `''` | 根节点样式类 |
| `customLeftClass` / `customRightClass` / `customTitleClass` / `customValueClass` / `customLabelClass` | string | `''` | 局部样式类 |

事件：`click(UniPointerEvent)`。
插槽：`title`、`label`、`value`（各自带同名作用域 prop）。

### vp-cell-group 属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `title` | string | `''` | 分组标题 |
| `border` | boolean | `true` | 分组顶部外边框 |
| `customClass` | string | `''` | 分组容器样式类 |
| `customTitleClass` | string | `''` | 分组标题样式类 |

插槽：`default`（组内单元格）、`title`（作用域 `title`）。

## vp-drag-cell

拖拽单元格：支持流式标签、单列列表与多列宫格拖拽排序，拖动中通过 `transform` 预览插空、松手后一次性提交 `v-model`；提供长按与手柄双模式、末尾固定 `#append` 入口与屏幕底部删除栏。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` / `modelValue` | `any[]` | `[]` | 可拖拽排序数组，松手提交后同步最新顺序或删除结果 |
| `column` | number \| string | `0` | 网格列数；`> 0` 按等宽网格排布，`0` 按横向流式折行排布 |
| `showClose` | boolean | `false` | 是否开启屏幕底部拖拽删除栏，拖入后松手删除 |
| `showAppend` | boolean | `true` | 非拖拽状态下是否显示末尾 `#append` 插槽 |
| `handleMode` | boolean | `false` | 是否启用手柄拖拽模式（无需长按，仅拖动手柄触发排序） |
| `disabled` | boolean | `false` | 是否禁用拖拽排序 |
| `longPressDuration` | number | `350` | 长按触发拖拽延迟（ms） |
| `activeScale` | number \| null | `null` | 拖拽激活项放大倍数（默认长按 `1.12`、手柄 `1`） |
| `transitionDuration` | number | `200` | 预览位移动画时长（ms） |
| `vibrate` | boolean | `false` | 进入拖拽态或滑入删除栏时是否触发短震动 |
| `deleteText` / `deleteActiveText` | string | `''` | 底部删除栏空闲与激活文案（留空跟随国际化） |
| `deleteBarHeight` / `safeAreaInsetBottom` / `zIndex` | number / boolean / number | `56` / `true` / `920` | 删除栏高度、底部安全区适配与层级基数 |
| `customClass` / `customItemClass` / `customHandleClass` / `customDeleteBarClass` | string | `''` | 根节点 / 单元项 / 手柄 / 删除栏外部样式类 |

事件：`update:modelValue(list)`、`change(list)`、`drag-start({ item, index })`、`sort({ list, fromIndex, toIndex, item })`、`delete({ list, index, item })`、`drag-end({ list, fromIndex, toIndex, deleted, changed })`。
插槽：`default`（`{ item, index, dragging, active }`）、`append`、`handle`（`{ item, index, active }`，不传时内置默认拖拽图标）、`delete-bar`（`{ active, text }`）。
方法（`ref`）：`measure()`、`cancelDrag()`、`isDragging()`。
主题变量：`--vp-drag-cell-delete-bg`、`--vp-drag-cell-delete-active-bg`、`--vp-drag-cell-delete-color`，以及对应 `-dark` 版本。

## vp-collapse / vp-collapse-item

折叠面板：多开 / 手风琴（`accordion`）、`default` / `inset` / `card` 外观、左右箭头、异步拦截与嵌套隔离；`vp-collapse-item` 支持脱离容器独立使用（`v-model:open` / `defaultOpen`）。

### vp-collapse 属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | `(string \| number)[] \| string \| number \| null` | `undefined` | 当前展开面板标识（多开为数组，手风琴为单值，全收起为空串 `''`）；未传走非受控 |
| `defaultValue` | 同上 | `null` | 非受控模式初始展开项 |
| `accordion` | boolean | `false` | 手风琴模式（每次最多展开一项） |
| `border` | boolean | `true` | 外边框与项间分隔线 |
| `variant` | `'default' \| 'inset' \| 'card'` | `'default'` | 通栏连续 / 内嵌圆角组 / 独立分块卡片 |
| `disabled` | boolean | `false` | 组级禁用 |
| `arrowPosition` | `'right' \| 'left'` | `'right'` | 折叠箭头位置 |
| `showArrow` | boolean | `true` | 是否显示折叠箭头 |
| `animated` | boolean | `true` | 是否开启平滑高度拉帘过渡与同步箭头旋转动效 |
| `lazyRender` | boolean | `true` | 首次展开前不挂载内容区，展开后保留状态 |
| `destroyOnClose` | boolean | `false` | 收起时卸载内容区插槽 |
| `beforeToggle` | `(payload) => boolean \| Promise<boolean>` | `null` | 切换前同步/异步拦截钩子，返回 `false` 取消 |
| `customClass` | string | `''` | 容器根节点样式类 |

事件：`change(value)`、`item-toggle({ name, expanded, activeNames })`。
方法：`toggleAll(options?)`、`open(name)`、`close(name)`、`toggle(name, expanded?)`、`getActiveNames()`。

### vp-collapse-item 属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `name` | `string \| number \| null` | `null` | 唯一标识（严格区分 `0` 与 `'0'`），未传按顺序自动分配不冲突序号 |
| `title` / `value` / `label` | string | `''` | 左侧标题 / 右侧辅助值 / 二级说明文字 |
| `icon` / `iconColor` | string | `''` | 左侧 `vp-icon` 图标名与颜色 |
| `disabled` / `readonly` | boolean | `false` | 禁用（置灰且不响应点击）/ 只读（保留原外观禁止点击） |
| `showArrow` / `arrowPosition` / `border` / `animated` / `lazyRender` / `destroyOnClose` | 对应类型 \| null | `null` | 未传时跟随 `vp-collapse`（末项自动隐藏底线） |
| `open` / `defaultOpen` | boolean \| null / boolean | `null` / `false` | 独立使用时受控（`v-model:open`）/ 非受控初值 |
| `hoverStayTime` | number | `100` | 按压态保留毫秒 |
| `customClass` / `customHeaderClass` / `customTitleClass` / `customLabelClass` / `customValueClass` / `customBodyClass` | string | `''` | 外部样式类 |

事件：`click({ name, expanded, disabled, readonly })`、`change(expanded)`、`update:open(expanded)`。
插槽：`default`（`expanded/itemName/disabled`）、`title`、`label`、`value`、`icon`、`arrow`。
方法：`toggle(expanded?)`。

## vp-input

单行输入框：标签、前后缀、密码、清除、四种外观、四档尺寸。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | string | `''` | 绑定值 |
| `name` | string | `''` | 表单控件名 |
| `type` | `text \| number \| digit \| idcard \| tel \| email \| url \| search \| nickname \| none \| safe-password` | `text` | 输入类型 |
| `password` | boolean | `false` | 密码掩码 |
| `passwordToggle` | boolean | `true` | 明文 / 密文切换 |
| `placeholder` / `placeholderStyle` / `placeholderClass` | string | `''` | 占位文案 / 内联样式 / 样式类 |
| `disabled` | boolean | `false` | 禁用 |
| `readonly` | boolean | `false` | 只读，外观不置灰 |
| `clearable` | boolean | `false` | 清除按钮 |
| `maxlength` | number | `-1` | 最大长度，-1 不限 |
| `autoFocus` | boolean | `false` | 首次自动聚焦 |
| `focus` | boolean | `false` | 自动聚焦（每次变化生效） |
| `confirmType` | string | `done` | 键盘确认文案 |
| `confirmHold` | boolean | `false` | 确认后保持键盘 |
| `cursor` / `selectionStart` / `selectionEnd` | number | `-1` | 光标位置 / 选区起止 |
| `cursorSpacing` | number | `0` | 光标与键盘距离（px） |
| `adjustPosition` | boolean | `true` | 键盘弹出上推页面 |
| `holdKeyboard` | boolean | `false` | 点击页面保持键盘 |
| `cursorColor` | string | `''` | 光标颜色 |
| `selectionClass` | string | `''` | 选区背景样式类 |
| `textContentType` | `'' \| oneTimeCode` | `''` | 文本区域语义 |
| `randomNumber` | boolean | `false` | 数字键盘随机排列 |
| `controlled` | boolean | `false` | 受控组件 |
| `alwaysSystem` | boolean | `false` | 强制系统键盘与 WebView input |
| `alwaysEmbed` | boolean | `false` | input 同层（仅 iOS） |
| `safePasswordCertPath` / `safePasswordNonce` / `safePasswordSalt` / `safePasswordCustomHash` | string | `''` | 安全键盘公钥 / 盐值 / 算法 |
| `safePasswordLength` / `safePasswordTimeStamp` | number | `0` | 安全键盘密码长度 / 时间戳 |
| `size` | `mini \| small \| medium \| large` | `medium` | 尺寸 |
| `variant` | `outlined \| filled \| underline \| none` | `outlined` | 外观 |
| `inputAlign` | `left \| center \| right` | `left` | 输入内容水平对齐 |
| `label` | string | `''` | 左侧标签 |
| `labelWidth` | number \| string | `0` | 标签宽度，0 自适应 |
| `prefix` / `suffix` | string | `''` | 前后缀文本 |
| `prefixIcon` / `suffixIcon` | string | `''` | 前后缀图标名 |
| `themeColor` | string | `''` | 常态边框色，聚焦不换色 |
| `customClass` | string | `''` | 根节点样式类 |
| `customInputClass` / `customLabelClass` / `customPrefixClass` / `customSuffixClass` / `customClearClass` | string | `''` | 局部样式类 |

事件：`change(value: string)`（每次输入触发，区别于原生失焦触发）、`input`、`focus`、`blur`、`confirm`、`keyboardheightchange`、`clear`。
插槽：`prefix`、`suffix`。方法：`focus()`、`blur()`、`clear()`。

## vp-number-box

数字输入框：加减按钮 + 手动输入，范围约束、整数 / 小数步长、显示精度、四档尺寸。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | number | — | 绑定值；留空回退到 `value` |
| `value` | number | `1` | 非 v-model 场景的初始值 |
| `min` | number | `0` | 最小值 |
| `max` | number | 无上限 | 最大值；不传即不设上限 |
| `step` | number | `1` | 步长，支持小数 |
| `disabled` | boolean | `false` | 禁用，按钮与输入框都不可操作 |
| `size` | `mini \| small \| medium \| large` | `medium` | 尺寸 |
| `precision` | number | `-1` | 显示小数位；`-1` 跟随 `step`，小于 step 精度时按 step 显示 |
| `inputWidth` | number \| string | `0` | 输入框宽度，数字按 px、带单位原样透传，0 用档位默认 |
| `customClass` / `customBtnClass` / `customInputClass` / `customIconClass` | string | `''` | 根节点 / 按钮 / 输入框 / 图标样式类 |

事件：`v-model` 回写（输入实时发生，值为 number）、`change(value: number)`（失焦或按钮确认时派发）、`focus(event)`、`blur(event)`。

注意：小数步长按整数缩放计算，无浮点尾差；输入派发值按 `[min, max]` 收敛，`"-"` / `"1."` / 空串等中间态只在显示层保留。

## vp-textarea

多行输入框：字数统计、自动增高、四种外观、四档尺寸。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | string | `''` | 绑定值 |
| `placeholder` | string | `''` | 占位文案 |
| `maxlength` | number | `-1` | 最大长度 |
| `showCount` | boolean | `false` | 字数统计 |
| `disabled` | boolean | `false` | 禁用 |
| `readonly` | boolean | `false` | 只读 |
| `focus` | boolean | `false` | 自动聚焦 |
| `autoHeight` | boolean | `false` | 自动增高，固定 height 失效 |
| `height` | number \| string | `0` | 固定高度，0 按档位 |
| `minHeight` / `maxHeight` | number \| string | `0` | 自动增高范围 |
| `confirmType` | string | `return` | 键盘确认文案 |
| `cursorColor` | string | `''` | 光标颜色 |
| `cursorSpacing` | number | `0` | 光标与键盘距离 px |
| `adjustPosition` | boolean | `true` | 键盘弹出上推页面 |
| `size` | `mini \| small \| medium \| large` | `medium` | 尺寸 |
| `variant` | `outlined \| filled \| underline \| none` | `outlined` | 外观 |
| `themeColor` | string | `''` | 常态边框色 |
| `customClass` | string | `''` | 根节点样式类 |
| `customInputClass` / `customCountClass` | string | `''` | 局部样式类 |

事件：`change(value: string)`、`input`、`focus`、`blur`、`confirm`、`linechange`、`keyboardheightchange`。
方法：`focus()`、`blur()`。

## vp-checkbox / vp-checkbox-group

多选：组内收集为数组，单项也可独立使用。

单项属性：

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `value` | string \| number \| boolean | `''` | 组内取值标识 |
| `v-model` | boolean | `false` | 独立使用时选中态 |
| `label` | string | `''` | 文案；默认插槽优先 |
| `disabled` | boolean | `false` | 禁用 |
| `shape` | `square \| circle` | `square` | 形状 |
| `size` | `mini \| small \| medium \| large` | `medium` | 尺寸 |
| `type` | `default \| check-only` | `''` | 形态（常规选框 / 纯对勾无外框）；空串跟随组 |
| `placement` | `left \| right` | `''` | 选框位置（在左 / 靠右且长文字换行）；空串跟随组 |
| `themeColor` | string | `''` | 选中填充色（纯对勾态为图标色）；空串跟随组 |
| `customClass` / `customBoxClass` / `customLabelClass` | string | `''` | 样式类 |

单项事件：`change`、`click`。插槽：`default`。

组属性：

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | `Array<string \| number \| boolean>` | `[]` | 已选值数组 |
| `disabled` | boolean | `false` | 整组禁用 |
| `direction` | `row \| column` | `column` | 排列方向 |
| `wrap` | boolean | `true` | 横向换行 |
| `type` | `default \| check-only` | `''` | 组内形态；单项优先 |
| `placement` | `left \| right` | `''` | 组内选框位置；单项优先 |
| `themeColor` | string | `''` | 组内选中色；单项优先 |
| `customClass` | string | `''` | 组容器样式类 |

组事件：`change(value: FieldValue[])`，按模板顺序输出。

## vp-radio / vp-radio-group

单选：组内收集为单值，单项也可独立使用。

单项属性：

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `value` | string \| number \| boolean | `''` | 组内取值标识 |
| `v-model` | boolean | `false` | 独立使用时选中态 |
| `label` | string | `''` | 文案；默认插槽优先 |
| `disabled` | boolean | `false` | 禁用 |
| `size` | `mini \| small \| medium \| large` | `medium` | 尺寸 |
| `type` | `default \| check \| check-only \| button` | `''` | 形态（圆环圆点 / 圆形对勾 / 纯对勾 / 连体按钮）；空串跟随组 |
| `placement` | `left \| right` | `''` | 选框位置（在左 / 靠右且长文字换行）；空串跟随组，对 button 无效 |
| `themeColor` | string | `''` | 选中颜色；空串跟随组 |
| `customClass` / `customBoxClass` / `customLabelClass` | string | `''` | 样式类 |

单项事件：`change`、`click`。插槽：`default`。

组属性：

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | string \| number \| boolean | `null` | 被选值 |
| `disabled` | boolean | `false` | 整组禁用 |
| `direction` | `row \| column` | `column` | 排列方向 |
| `wrap` | boolean | `true` | 横向换行 |
| `type` | `default \| check \| check-only \| button` | `''` | 组内形态；单项优先 |
| `placement` | `left \| right` | `''` | 组内选框位置；单项优先 |
| `themeColor` | string | `''` | 组内选中色；单项优先 |
| `customClass` | string | `''` | 组容器样式类 |

组事件：`change(value: FieldValue)`。

## vp-switch

开关：boolean 绑定，轨道文案（轨道宽度随文案自适应，取两态更长的那个），四档尺寸，颜色定制。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | boolean | `false` | 是否开启 |
| `disabled` | boolean | `false` | 禁用（不调钩子、不派发事件） |
| `beforeChange` | `(next) => boolean \| Promise<boolean>` | `null` | 变化前钩子，返回 false 取消本次切换 |
| `size` | `mini \| small \| medium \| large` | `medium` | 尺寸 |
| `offColor` / `onColor` | string | `''` | 关闭 / 开启轨道色 |
| `thumbColor` | string | `''` | 滑块色 |
| `onText` / `offText` | string | `''` | 轨道内文案 |
| `customClass` / `customTrackClass` / `customThumbClass` | string | `''` | 样式类 |

事件：`change(value: boolean)`、`click(value: boolean)`。
`beforeChange` 返回 false / Promise 解析为 false / 抛错 → 取消本次切换，不派发任何事件；`disabled` 时不执行钩子。

## vp-slider

滑块：单值或区间双滑块（`range`）、水平/垂直方向、小数步长、间断点、可点击刻度标注与拖拽气泡，自动联动 `vp-form-item` 表单校验。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | `number \| [number, number]` | `min`（区间为 `[min, min]`） | 当前值 |
| `min` / `max` / `step` | number | `0` / `100` / `1` | 范围与步长（支持小数） |
| `range` | boolean | `false` | 双滑块区间模式 |
| `vertical` / `height` | boolean / `number \| string` | `false` / `200` | 垂直方向与垂直轨道高度 |
| `disabled` / `readonly` | boolean | `false` | 禁用（置灰）/ 只读（保留原色不可拖动） |
| `size` | `mini \| small \| medium \| large` | `medium` | 尺寸档位 |
| `barHeight` / `thumbSize` | `number \| string` | `''` | 自定义轨道粗细 / 滑块直径 |
| `activeColor` / `inactiveColor` / `thumbColor` | string | `''` | 已选条 / 背景轨道 / 滑块配色（禁用态不生效） |
| `showValue` | boolean | `false` | 末端显示当前数值 |
| `showTooltip` | `boolean \| 'dragging' \| 'always' \| 'never'` | `'dragging'` | 气泡提示策略 |
| `formatTooltip` | `(value: number) => string` | `null` | 气泡与末端数值格式化 |
| `showStops` | boolean | `false` | 显示步长间断点（超 100 自动隐藏） |
| `marks` | `Record<string, string \| { label, color? }>` | `null` | 刻度标注（可点击跳转） |
| `customClass` / `customTrackClass` / `customBarClass` / `customThumbClass` / `customValueClass` | string | `''` | 外部样式类 |

事件：`changing(value)`、`change(value)`、`drag-start(value)`、`drag-end(value)`。
插槽：`thumb({ value, index, dragging })`、`end-thumb({ value, index, dragging })`。
方法：`measure()`。

## vp-image

图片：基于原生 `image`，增加加载中 / 失败占位、点击重试与预设圆角。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `src` | string | `''` | 图片地址，支持 /static 与网络 |
| `mode` | string | `scaleToFill` | 裁剪缩放模式，与官方 `image` 一致 |
| `radius` | `none \| small \| medium \| large \| pill \| circle` \| number | `small` | 预设圆角或数字 px；`circle` 为正圆（宽高需相等） |
| `lazyLoad` | boolean | `true` | 懒加载（仅 `page` / `scroll-view` 下有效；仅微信小程序、支付宝小程序、iOS 支持，Android 默认懒加载不可修改，Web / HarmonyOS 不支持） |
| `fadeShow` | boolean | `false` | 显示动画（仅 Android 支持） |
| `loadingText` | string | `加载中...` | 加载中文案 |
| `errorText` | string | `加载失败` | 失败文案 |
| `customClass` | string | `''` | 样式类 |

事件：`load`、`error`（含 `detail.errMsg`）、`retry`。
插槽：`loading` / `error` 自定义占位内容。

> `widthFix` / `heightFix` 只设置一维尺寸，另一维由原图比例决定。

## vp-avatar

头像：支持图片、文字（可选姓名缩写）、图标与插槽四种展示形态及自动降级，外层 `overflow: visible` 支持右下角 `#badge` 角标插槽。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `src` | string | `''` | 图片地址，空值或加载失败时自动降级展示 `#error` / `text` / `icon` |
| `mode` | ImageMode | `aspectFill` | 图片裁剪模式 |
| `text` | string | `''` | 文字头像内容 |
| `initials` | boolean | `false` | 按中英文姓名习惯自动提取 1~2 位缩写 |
| `icon` / `iconSize` | string / number \| string | `'user'` / `''` | 兜底图标名称（传 `''` 隐藏）与自定义尺寸 |
| `size` | `mini \| small \| medium \| large` \| number \| string | `medium` | 直径（24 / 32 / 40 / 56px 或自定义尺寸） |
| `shape` / `radius` | `circle \| square` / number \| string | `circle` / `''` | 形状与自定义圆角 |
| `type` / `plain` | `default \| primary \| success \| warning \| danger \| info` / boolean | `default` / `false` | 语义配色与朴素浅底风格 |
| `randomBgColor` | boolean | `false` | `type="default"` 时按文本/地址确定性分配语义色 |
| `bgColor` / `color` | string | `''` | 自定义背景（支持三参数渐变）与前景色 |
| `bordered` / `borderColor` / `hover` / `preview` | `boolean \| null` / string / boolean | `false`（组内继承 `true`）/ `''` / `false` | 2px 外框描边、描边色、按压反馈与点击大图预览 |
| `customClass` / `customTextClass` / `customBadgeClass` | string | `''` | 根节点 / 文字 / 角标样式类 |

事件：`click(event)`、`load(event)`、`error(event)`。
插槽：`default({ size, shape, failed })`、`error`、`badge`。

## vp-avatar-group

头像组：叠放容器，支持组合式子组件（插槽放置一组 `vp-avatar`）与 `items` 数据驱动双模式，自动统一下发尺寸/形状/隔离外框、负间距叠放与 `maxCount` 超限截断 `+N`。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `items` | `AvatarGroupItem[]` | `[]` | 数据驱动模式配置数组；未传使用默认插槽 |
| `maxCount` / `total` | number / `number \| null` | `0` / `null` | 最大展示数量（`0` 不限）与外部总人数覆盖 |
| `size` / `shape` / `radius` | `AvatarSize` / `circle \| square` / `number \| string` | `'medium'` / `'circle'` / `''` | 统一下发给组内头像的外观配置 |
| `gap` / `cascade` | `number \| string \| null` / `right-up \| left-up` | `null` / `'right-up'` | 相邻间距（留空自动约 -25% 叠放负间距）与层叠方向 |
| `bordered` / `borderColor` | boolean / string | `true` / `''` | 组内默认 2px 隔离外框与自定义描边色 |
| `showMore` / `moreText` / `moreMax` / `moreBgColor` / `moreColor` | boolean / string / number | `true` / `''` / `99` / `''` | 溢出 `+N` 计数块显隐、文案、上限与配色 |
| `preview` | boolean | `false` | `items` 模式下点击带图片头像预览整组图片 |
| `customClass` / `customMoreClass` | string | `''` | 容器 / 溢出块样式类 |

事件：`more({ count, total })`、`item-click(item, index, event)`。
插槽：`default`、`more({ count, total, text })`、`append`。

## vp-divider

分割线：支持水平与垂直方向、实线/虚线/点线、0.5px 细线、两端渐隐渐变、左中右文字与图标插槽。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `text` / `icon` | string | `''` | 水平分割线文案与左侧图标名 |
| `direction` | `horizontal \| vertical` | `horizontal` | 方向 |
| `contentPosition` / `sideWidth` | `left \| center \| right` / number \| string | `center` / `'32px'` | 水平文案位置与偏置短边宽度（`0` 贴边隐藏短边） |
| `dashed` / `lineStyle` | boolean / `solid \| dashed \| dotted` | `false` / `solid` | 虚线简写与线型 |
| `hairline` / `fade` | boolean | `true` / `false` | 0.5px 实线细线 / 水平实线两端渐隐 |
| `thickness` / `lineColor` | number \| string / string | `''` | 线粗与线条颜色（实线支持三参数 `linear-gradient`） |
| `textColor` / `textSize` | string / number \| string | `''` | 文字颜色与字号 |
| `margin` / `height` | number \| string | `''` | 外边距（支持 `0` 清零）/ 垂直分割线高度（默认 12px） |
| `customClass` / `customLineClass` / `customTextClass` | string | `''` | 根节点 / 线条 / 文字样式类 |

事件：`click(event)`。插槽：`default({ direction, contentPosition })`。

## vp-tree

树形视图：展开 / 单选 / 多选半选 / 搜索 / 虚拟列表。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `data` | Array | `[]` | 节点默认 `{ id, label, children, disabled }` |
| `v-model` | string \| number \| Array \| null | `null` | 单选为 key，多选为已勾选 key 数组 |
| `treeProps` | Object | `{}` | 字段映射 `{ key, label, children, disabled }`，支持属性名或函数 |
| `checkable` | boolean | `false` | 显示复选框（多选） |
| `checkStrictly` | boolean | `false` | 多选父子不联动（无半选态，`disabled` 仅禁用自身） |
| `selectableType` | `all \| leaf` | `all` | 可选策略 |
| `searchable` | boolean | `false` | 显示搜索框 |
| `expandedKeys` | Array | `[]` | 受控展开 key 列表 |
| `defaultExpandAll` | boolean | `false` | 默认展开全部 |
| `defaultExpandLevel` | number | `0` | 默认展开层级，0 不限 |
| `loading` | boolean | `false` | 加载态 |
| `loadingText` | string | `加载中...` | 加载文案 |
| `themeColor` | string | `''` | 主题色覆盖 |
| `indentWidth` | number | `18` | 每级缩进 px |
| `rowHeight` | number | `44` | 行高 px |
| `emptyText` | string | `暂无数据` | 空态文案 |
| `customClass` / `customNodeClass` / `customLabelClass` / `customSearchClass` | string | `''` | 样式类 |

事件：`node-click`、`check`、`expand`、`change`，回调对象含 `key/label/node/level/path/pathLabels/pathKeys/parentKey/parentKeys/parentLabel/parentPath/parentNode`。
方法：`setLoading`、`isLoading`、`expandAll`、`collapseAll`、`getCheckedKeys`、`getCheckedNodes`、`getIndeterminateKeys`、`getIndeterminateNodes`、`getSelectedKey`、`getSelectedNode`。

> `vp-tree` 支持 App / Web / 微信小程序；搜索框在 App 端依赖 `uni-form` 模块。

## vp-form / vp-form-item

表单容器 + 表单项：`v-model` 绑定整份表单数据，表单项 `prop` 对应字段路径（支持嵌套对象与数组下标）。控件照常用 `v-model` 绑定到同一字段。

### vp-form 属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | object | `null` | 表单数据 |
| `rules` | `Record<string, FormRule \| FormRule[]>` | `{}` | 规则表，键为字段路径，值为规则数组 |
| `errorType` | string \| string[] | `'message'` | 错误展示：`message` / `border-bottom` / `toast`（有 `<vp-toast />` 时优先纯文字 `vp-toast`，否则回退 `uni.showToast`） / `none`；数组可同时启用，包含 `none` 时关闭所有提示 |
| `validateTrigger` | `change \| blur \| submit \| Array` | `submit` | 默认触发时机，支持单值或数组如 `['change', 'blur']` |
| `labelPosition` | `left \| top` | `left` | 标签位置 |
| `labelWidth` | number \| string | `''` | 左布局标签宽度 |
| `labelAlign` | `left \| center \| right` | `left` | 标签对齐 |
| `border` | boolean | `false` | 字段分隔线（末项自动隐藏） |
| `customClass` | string | `''` | 样式类 |

事件：`v-model`、`validate(FormIssue | FormIssue[] | null)`（单字段校验发单对象，整表/`validateField` 发数组；`FormIssue` 为 `{ field, message, fieldValue, path }`）、`submit({ detail: { value, errors } })`。

方法：`validate(keepItem?, callback?)`、`validateField(names?, callback?)`（不传 `names` 校验全部）、`clearValidate(names?)`、`resetFields(names?)`、`reset(names?)`、`setRules(rules | null)`、`setValue(prop, value)`、`submit(keepItem?, callback?)`。

### vp-form-item 属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `prop` | string | `''` | 字段路径，支持 `a.b`、`list[0].x` |
| `rules` | `FormRule \| FormRule[] \| null` | `null` | 当前字段规则，覆盖表单同名规则列表 |
| `required` | boolean | `false` | 显示红色 `*`（必填仍由 rules 决定） |
| `label` / `description` | string | `''` | 标签 / 说明 |
| `showArrow` | boolean | `false` | 左布局行尾箭头 |
| `border` | boolean \| null | `null` | 底部分隔线，未传时跟随 `vp-form` 且末项自动隐藏 |
| `labelWidth` / `labelAlign` / `labelPosition` / `validateTrigger` | — | `''` | 不设置时跟随表单；`labelWidth="auto"` 可取消外层固定宽度；`validateTrigger` 支持单值或数组 |
| `errorMessage` | string \| boolean | `''` | 手动覆盖错误文案（联动 `border-bottom`），`false` 隐藏 |
| `customClass` / `customLabelClass` / `customDescriptionClass` / `customRequiredClass` / `customContentClass` / `customErrorMessageClass` / `customErrorClass` | string | `''` | 样式类 |

方法：`validate(trigger?, force?, notify?)`、`clearValidate()`、`setRules(rules)`、`setValue(value)`、`onFieldChange(value?, force?)`、`onFieldBlur(value?)`。

插槽：`default`（控件）、`label`（自定义标签）。

规则字段（`async-validator` 规范）：`required`、`whitespace`、`type`、`min` / `max` / `len`（数值类型或数值按大小，字符串/数组按长度）、`enum`、`pattern`、`transform`、`message`（字符串或函数，支持 `{label}` / `{min}` / `{max}` / `{len}`）、`trigger`（`'change' | 'blur' | 'submit'` 或数组如 `['change', 'blur']`）、`validator(rule, value, callback, source)`、`asyncValidator`、`defaultField`、`fields`。`type` 支持 `string` / `number` / `integer`（`int`） / `float` / `boolean`（`bool`） / `method` / `regexp` / `array` / `object` / `enum` / `date` / `url` / `email` / `hex` / `any` / `file` / `idcard` / `timestamp` / `url-https` / `url-web` / `url-scheme`。

> 内置输入与选择类控件（`vp-input` / `vp-textarea` / `vp-number-box` / `vp-code-input` / `vp-select` / `vp-picker` / `vp-datetime-picker` / `vp-calendar` / `vp-calendar-datetime` / `vp-cascader` / `vp-slider` / `vp-rate` / `vp-segmented`）会自动通知表单项触发 `blur` 校验；值变化由表单项监听完成 `change` 校验。自定义控件可从 `@/uni_modules/vapor-ui/utils` 导入 `VAPOR_FORM_FIELD_KEY` 与表单类型，注入后调用 `onFieldChange(value)` / `onFieldBlur(value)`。

### vp-toast 轻提示

状态由 `utils/toast.ts` 的模块级 `ref` 驱动，支持 `customClass` 根节点样式类（`externalClasses: ['custom-class']`）；页面根节点放置一次即可渲染：

```html
<template>
	<view class="page">
		<vp-button @click="save">保存</vp-button>
		<!-- 渲染宿主：只占提示自身高度，不遮挡页面交互 -->
		<vp-toast />
	</view>
</template>
```

```ts
import { toast } from '@/uni_modules/vapor-ui/utils'

toast.show('已保存')                                              // 默认：深色半透明底 + 白字，1500ms
toast.show({ message: '保存成功', type: 'success' })              // 类型背景 + 类型图标
toast.show({ message: '已收藏', icon: 'heart', iconSize: 24 })    // 自定义图标
toast.loading({ message: '提交中...', forbidClick: true })         // 加载态（默认 duration=0）+ 透明防穿透遮罩
toast.loading({ message: '支付中...', loadingType: 'dots', overlay: true })  // 三点脉冲 + 半透明暗色遮罩
toast.hide()                                                      // 手动关闭（150ms 淡出，立即释放防穿透拦截）
```

`ToastOptions`：`message`（`type="loading"` 时可省略或传 `''` 显示纯图标卡片，其余类型必填）、`type`（`none` / `success` / `error` / `warning` / `info` / `loading`）、`position`（`top` / `center` / `bottom`）、`duration`（普通默认 1500，`loading` 默认 0，`≤0` 不自动关闭）、`icon`（`vp-icon` 的 `name`，不存在则不显示，`loading` 态忽略）、`iconSize`（普通默认 16，`loading` 默认 28）、`loadingType`（`circular` / `dots`，仅 `loading` 态）、`forbidClick`（默认 `false`，透明全屏拦截点击与滚动）、`overlay`（默认 `false`，半透明暗色遮罩并自动启用防穿透）。

样式变量：`--vp-toast-bg` / `--vp-toast-text-color` / `--vp-toast-loading-color` / `--vp-toast-loading-track-color` / `--vp-toast-overlay-bg` / `--vp-toast-{type}-bg` 及对应 `-dark` 深色版。

## vp-modal

模态框：居中对话框，支持声明式（`v-model` + 插槽）与命令式（不传 `v-model` 放置 `<vp-modal />` 宿主，配合 `modal.confirm` / `modal.alert` 调用）双模式，内置确定按钮语义色与同步 / 异步 `beforeClose` 关闭拦截。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | `boolean \| null` | `null` | 是否显示；传布尔值为声明式受控，不传自动作为命令式宿主 |
| `title` | string | `''` | 标题；`header` 插槽优先 |
| `content` | string | `''` | 内容文字；默认插槽优先 |
| `showCancel` | boolean | `true` | 是否显示取消按钮 |
| `cancelText` | string \| null | `null` | 取消按钮文字，未传跟随语言包 |
| `confirmText` | string \| null | `null` | 确定按钮文字，未传跟随语言包 |
| `confirmType` | `primary \| danger \| warning \| success` | `primary` | 确定按钮语义配色 |
| `confirmLoading` | boolean | `false` | 外部受控的确定按钮加载态 |
| `beforeClose` | `(action: 'confirm' \| 'cancel' \| 'mask') => boolean \| void \| Promise<boolean \| void>` | `null` | 关闭前拦截钩子，返回 `false` / reject 阻止关闭，异步期间自动展示按钮加载态并锁定交互 |
| `maskClosable` | boolean | `false` | 点击遮罩关闭（按取消处理） |
| `zIndex` | number | `9300` | 弹窗层级 |
| `customClass` | string | `''` | 根节点样式类 |

事件：`confirm`、`cancel`、`update:modelValue`、`open`、`opened`、`close`、`closed`。方法（ref `ModalInstance`）：`close()`。
插槽：`default`（作用域 `title/content`）、`header`（`title`）、`footer`（`title/loading`，替代默认按钮）。

命令式调用（页面末尾放一次 `<vp-modal />`）：

```ts
import { modal } from '@/uni_modules/vapor-ui/utils'

const res = await modal.confirm({
	title: '删除确认',
	content: '删除后不可恢复，确定继续吗？',
	confirmText: '删除',
	confirmType: 'danger',
	beforeClose: async (action) => {
		if (action !== 'confirm') return true
		return await submitDelete()
	}
})
if (res.confirm) { /* ... */ }

await modal.alert('操作已完成')
modal.close()
```

`modal.show` / `modal.confirm` / `modal.alert` 始终 resolve 为 `{ confirm: boolean, cancel: boolean, action: 'confirm' | 'cancel' | 'mask' | 'close' }`，取消不抛错。

主题变量：`--vp-modal-width` / `--vp-modal-mask` / `--vp-modal-bg` / `--vp-modal-title-color` / `--vp-modal-text-color` / `--vp-modal-divider-color` / `--vp-modal-cancel-color` / `--vp-modal-confirm-color` / `--vp-modal-confirm-{danger,warning,success}-color` / `--vp-modal-button-active-bg` 及对应 `-dark`。

## vp-upload

上传：图片 / 视频 / 任意文件选择 + 自定义服务器上传；不接 uniCloud 服务空间，不含拖拽排序。

```html
<vp-upload ref="picker" v-model="files" action="https://example.com/upload" :auto-upload="false" />
```

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | `VpUploadFile[]` | `[]` | 文件列表，外部项按已上传回显 |
| `action` | string | `''` | 上传接口，留空只选择 |
| `name` | string | `'file'` | 上传字段名 |
| `header` / `formData` | object | `{}` | 请求头 / 额外表单字段 |
| `fileType` | `image \| video \| all \| mix` | `image` | 模板写 `file-type`；分别走 chooseImage / chooseVideo / chooseFile / chooseMedia（mix 仅 App 走 chooseMedia） |
| `fileExtname` | string \| string[] | `[]` | 后缀白名单，组件层与系统选择器双重过滤 |
| `limit` / `columns` | number | `9` / `3` | 最大文件数 / 宫格列数 |
| `maxSize` | number | `0` | 单文件最大字节数（`0` 不限制），超限派发 `oversize` |
| `beforeRead` / `beforeUpload` / `beforeDelete` | fn | `null` | 同步/异步入列校验替换、单文件上传前改参拦截与删除确认钩子 |
| `customUpload` | `VpUploadCustomUploader \| null` | `null` | 自定义上传器（替代 `uni.uploadFile`，不强依赖 `action`），支持回调 + `{ abort }` 与 `Promise` |
| `mode` | `grid \| list` | `grid` | 宫格 / 列表 |
| `autoUpload` / `disabled` / `showDelete` | boolean | `true` / `false` / `true` | 自动上传 / 禁用 / 删除按钮 |
| `title` / `urlKey` | string | `''` / `'url'` | 标题 / 从响应 JSON 取远端地址的字段 |
| `sourceType` / `sizeType` | string[] | `['album']` / `['original','compressed']` | 选择来源 / 图片质量 |
| `albumMode` / `camera` | string | `'system'` / `'back'` | 相册模式 / 摄像头 |
| `timeout` / `maxDuration` | number | `120000` / `10` | 上传超时（ms）/ 视频最长录制秒数 |

事件：`select(files)`、`oversize(files)`、`progress({ file, progress, totalBytesSent, totalBytesExpectedToSend })`、`success(file, data)`、`fail(file, message)`、`finish(files)`、`delete(file)`、`exceed(limit)`、`reject(names)`、`preview(file)`、`change(files)`。
方法：`choose()`、`upload()`、`abort(key?)`、`remove(key)`、`clear()`、`getFiles()`；插槽 `tips`。
文件项（外部项可不传 `key`，组件按「地址 + 文件名 + 大小」推导稳定值，重复回显不会误判为换了一批数据）：`key` / `name` / `path` / `url` / `size` / `fileType` / `thumb` / `status`（ready/uploading/success/fail）/ `progress` / `response` / `errorMessage`，类型从 `@/uni_modules/vapor-ui/utils/upload` 导入。
`abort()` 会把上传中项退回 `ready`，后续到达的 fail 回调不会覆盖该状态；HTTP 非 2xx 按失败处理。系统相册可能返回 `content://` 临时路径，长期使用请上传后使用返回的 `url`。

## vp-page-list

分页列表：内置下拉刷新（三态文案）、上滑加载更多、加载中 / 没有更多 / 失败重试 / 空态与回到顶部，基于内置 `list-view` 虚拟列表，支持 App / Web / 微信小程序（微信小程序端 `list-view` 不触发 `@refresherpulling`）。

```html
<view style="flex: 1">
	<vp-page-list :request="requestPage" :page-size="20" item-key="id">
		<template #default="{ item, index }">
			<view class="row">
				<text>{{ item.title }}</text>
			</view>
		</template>
	</vp-page-list>
</view>
```

```ts
// 返回数组：条数 < pageSize 视为没有更多
function requestPage(page : number, size : number) {
	return api.getList({ page, size })
}

// 返回对象：hasMore 优先，其次按 total 判断
async function requestPage(page : number, size : number) {
	const res = await api.getList({ page, size })
	return { list: res.rows, total: res.total }
}
```

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `request` | `(page, size) => any` | - | 分页请求函数，`page` 从 1 开始（仅列表模式配合 `list` / `setList()` 时可不传） |
| `list` | `any[]` | - | 直接传入列表数据（响应式直连零拷贝，支持 `push` / `splice` / 原地替换 / `sort` / 重赋值，不触发自动请求） |
| `listOnly` | boolean | `false` | 仅列表模式：强制关闭下拉刷新、上拉加载并隐藏加载中 / 没有更多 / 空态 / 错误等非列表状态 |
| `pageSize` | number | `20` | 每页条数 |
| `itemKey` | `string \| ((item, index) => string \| number)` | `'id'` | 每行唯一 `:key` 字段名或取值函数（取不到时兜底下标） |
| `itemType` | `string \| ((item, index) => number)` | `''` | 可选，多样式卡片复用池 `type` 字段名或取值函数（避开 `9001`～`9005`） |
| `autoLoad` | boolean | `true` | 挂载后是否自动加载第一页 |
| `refresherEnabled` | boolean | `true` | 是否开启下拉刷新 |
| `refresherThreshold` | number | `50` | 下拉触发阈值（px），刷新区高度同值 |
| `refresherMaxDragDistance` | number | `0`（默认阈值 × 1.5） | 下拉最大拖拽距离（px）；App / 小程序透传原生属性，Web 端作为指数阻尼下拉的渐近上限 |
| `refresherBackground` | string | `'transparent'` | 刷新区背景色 |
| `lowerThreshold` | number | `100` | 距底部多少 px 触发 `scrolltolower` 及加载更多 |
| `showScrollbar` | boolean | `false` | 是否显示滚动条 |
| `scrollWithAnimation` | boolean | `true` | 滚动定位是否使用过渡动画 |
| `showBackTop` | boolean | `true`（`listOnly` 时默认 `false`） | 是否启用回到顶部（两种模式均支持显式传 `true` / `false` 覆盖） |
| `backTopShowDistance` / `backTopHideDistance` | number | `400` / `300` | 显示 / 隐藏回到顶部的滚动距离（形成迟滞） |
| `loadingText` / `moreText` / `noMoreText` / `errorText` / `refreshErrorText` / `emptyText` | string | `'正在加载…'` / `'上滑加载更多'` / `'没有更多了'` / `'加载失败，点击重试'` / `''` / `'暂无数据'` | 状态、顶部刷新失败（为空时回退 `errorText`）与空态文案 |
| `refresherPullingText` / `refresherReleaseText` / `refresherRefreshingText` | string | `'下拉刷新'` / `'松开立即刷新'` / `'正在刷新…'` | 下拉三态文案（`refresherReleaseText` 仅 App / Web 生效，微信小程序不支持 `refresherpulling`） |
| `emptyHeight` | number | `320` | 空态高度兜底值（px）；正常按列表视口实测高度撑满，测量失败才用它 |
| `safeAreaInsetBottom` | boolean | `false` | 是否适配底部安全区（全屏无 tabBar 页面建议开启） |
| `customClass` / `customListClass` / `customStatusClass` / `customEmptyClass` / `customBackTopClass` / `customRefreshErrorClass` | string | `''` | 根节点 / `list-view` / 状态条 / 空态 / 回到顶部 / 顶部刷新失败提示条样式类 |

事件：`refresher-refresh`、`load-more(page)`、`success({ page, list, hasMore, total })`（`total` 为 -1 表示未提供）、`error({ page, error })`、`to-top`、`scroll(event)`、`scrolltolower(event)`。
插槽：`default`（作用域 `{ item, index }`，组件内部已同文件包裹 `list-item v-for` 触发蒸汽模式回收复用）、`empty`、`loading`（首屏加载骨架屏/动效，顶部对齐 + `min-height`）、`error`（`{ retry }`）、`refresh-error`（`{ retry }`）、`status`（`{ status, retry, loadMore }`）、`refresher`（`{ text, refreshing, distance }`）、`back-top`。
方法：`refresh()`、`silentRefresh()`、`loadMore()`、`retry()`、`reload()`、`scrollToTop()`、`setList(nextList, options?)`、`measure()`、`getList()`（返回浅拷贝）、`getPageNo()`、`getTotal()`、`getStatus()`、`isRefreshing()`；组件目录 `types.ts` 导出 `PageListInstance` 等类型。

状态机 `getStatus()` 返回 `idle` / `more` / `loading` / `noMore` / `error`。改 `request` / `pageSize` 或切换数据维度（如顶部 tab）不会自动重载，需调 `reload()`。
主题变量：`--vp-page-list-status-color`、`--vp-page-list-divider-color`、`--vp-page-list-spinner-color` / `-spinner-track`、`--vp-page-list-retry-color` / `-retry-bg` / `-retry-border`、`--vp-page-list-empty-color`、`--vp-page-list-refresher-color`、`--vp-page-list-refresh-error-bg` / `-refresh-error-color`、`--vp-page-list-back-top-bg`（默认半透明黑底 + 白色图标，深浅色一致）、`--vp-page-list-back-top-right` / `-bottom` 及对应 `-dark`。

约束：
- 页面根节点要有确定高度，组件靠 `flex: 1` 撑满；`list-view` 需要确定高度才能滚动。
- 组件内部已在同文件包裹 `list-item v-for`，请通过 `itemKey` 保证数据含唯一键，不要依赖下标；组件内部占用 `list-item` 的 `type` 值 `9001`～`9005`，使用 `itemType` 自定义多类型卡片请避开；如需在 `list-view` 下直接插 `sticky-header` / `sticky-section`，请直接在页面编写 `list-view`。
- `list-view` 在 App 端不支持 `padding`，留白写在默认插槽内的行容器元素上。
- 同一组件既有默认插槽又有具名插槽时，全部写成 `<template>` 形式，否则编译报 `Mixed v-slot usage`。
- 请求 reject 或同步抛错进入失败态：列表为空时整块空态显示 `errorText` 并可点击重试；列表非空时下拉刷新第 1 页失败在顶部展示轻提示条重试（保留旧列表与原底部状态），加载更多（第 2 页及以后）失败在底部状态条显示重试；静默刷新（`silentRefresh()`）失败时保留旧数据与原状态，仅派发 `@error`。同时存在顶部刷新失败与底部翻页失败时，`retry()` 优先重试顶部刷新。
- `@scrolltolower(event)` 与 `@load-more(page)` 区别：`@scrolltolower` 透传底层 `list-view` 物理触底事件（受 `lowerThreshold` 控制），常规分页、`list-only`、受控 `:list` 及任意状态滚动到底部均触发；`@load-more` 仅在 `:request` 分页触发第 2+ 页加载（含触底自动翻页、点击底部加载更多、调 `loadMore()` 或重试第 2+ 页）时派发。`:request` 模式下 `status === 'more'` 触底会先后触发 `@scrolltolower` 与 `@load-more`，请勿在传 `:request` 时于 `@scrolltolower` 中重复发分页请求。


## vp-overlay

遮罩层：全屏遮罩容器，支持透明度、自定义背景色、毛玻璃模糊、过渡时长与嵌入居中/自由排布内容；遮罩与内容为同级节点，点击插槽内容不误触关闭。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | boolean | `false` | 显隐 |
| `zIndex` | number | `9100` | 遮罩层级（低于 `vp-popup` 9200、`vp-modal` 9300、`vp-select` 9400、`vp-loading` 9500 与 `vp-toast` 9600） |
| `duration` | number | `220` | 入场/退场过渡时长（ms），`0` 禁用动画 |
| `opacity` | number \| null | `null` | 黑色背景不透明度（0 ~ 1），未传时跟随浅色 0.5 / 深色 0.6；`background` 优先 |
| `background` | string | `''` | 自定义遮罩背景色 |
| `blur` | number \| string | `0` | 背景毛玻璃模糊半径（`backdrop-filter: blur(...)`），数字按 px 处理 |
| `center` / `position` | boolean / `'' \| center \| bottom \| top \| left \| right` | `true` / `''` | 居中排布或指定五向停靠位置（`position` 优先） |
| `mask` / `maskClosable` | boolean | `true` / `true` | 是否渲染遮罩（关闭时按方向收缩且不锁滚动）/ 点击遮罩自动关闭 |
| `contentFade` / `contentWidth` / `contentHeight` | boolean / number \| string | `true` / `''` / `''` | 内容容器是否淡入淡出及显式尺寸（支持 `%` 相对视口） |
| `lockScroll` | boolean | `true` | Web 端锁定背景页面滚动（App/小程序端由遮罩拦截 touchmove） |
| `customClass` / `customMaskClass` / `customContentClass` | string | `''` | 根节点 / 遮罩背景层 / 内容容器样式类 |

事件：`click`、`open`、`opened`、`close`、`closed`、`active-change(active: boolean)`。插槽：`default`。主题变量：`--vp-overlay-bg` / `--vp-overlay-bg-dark`。

## vp-popup

弹出层 / 抽屉：支持 `bottom` / `top` / `left` / `right` / `center` 五向弹出、自动方向圆角、可选标题栏与关闭按钮、安全区适配与 Web 滚动锁。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | boolean | `false` | 显隐 |
| `position` | `bottom \| top \| left \| right \| center` | `'bottom'` | 弹出位置 |
| `round` | boolean | `false` | 按方向启用圆角 |
| `mask` / `maskClosable` | boolean | `true` / `true` | 是否显示遮罩 / 点击遮罩关闭 |
| `title` | string | `''` | 标题栏文案 |
| `closeable` / `closeIcon` | boolean / string | `false` / `'close'` | 关闭按钮与图标 |
| `width` / `height` | number \| string | `''` | 面板宽高 |
| `zIndex` | number | `9200` | 层级 |
| `safeAreaInsetBottom` / `safeAreaInsetTop` | boolean | `true` / `false` | 安全区适配 |
| `lockScroll` | boolean | `true` | Web 锁定背景滚动 |
| `customClass` / `customPanelClass` | string | `''` | 根节点 / 面板样式类 |

事件：`open`、`opened`、`close`、`closed`、`click-mask`。插槽：`default`、`header({ title })`、`footer`。

## vp-action-sheet

动作面板：基于 `vp-popup` 的底部操作菜单。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | boolean | `false` | 显隐 |
| `actions` | `ActionSheetItem[]` | `[]` | 选项数组（`name` / `subname` / `value` / `type` / `color` / `icon` / `disabled` / `loading`） |
| `title` / `description` | string | `''` | 顶部标题与说明 |
| `cancelText` | string | `'取消'` | 取消按钮文案，空串隐藏 |
| `round` / `maskClosable` / `closeOnClickAction` | boolean | `true` | 圆角 / 遮罩关闭 / 选中后自动关闭 |
| `safeAreaInsetBottom` / `zIndex` | boolean / number | `true` / `9200` | 底部安全区 / 层级 |

事件：`select(item, index)`、`cancel`、`close`。插槽：`default`、`header`。

## vp-loading

加载指示器：圆环旋转与三点脉冲，支持全屏遮罩卡片。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `show` | boolean | `true` | 是否显示 |
| `mode` | `circular \| dots` | `'circular'` | 样式 |
| `type` | `primary \| success \| warning \| danger \| info` | `'primary'` | 配色 |
| `size` | `small \| medium \| large \| number \| string` | `'medium'` | 尺寸 |
| `color` / `text` / `textSize` / `textColor` | string / number | `''` | 颜色与提示文案 |
| `vertical` / `overlay` / `zIndex` | boolean / number | `false` / `false` / `9500` | 垂直排列 / 全屏遮罩 / 层级 |

插槽：`default`（自定义提示文案）。

## vp-notice-bar

通告栏：五档语义配色提示条，支持横向自适应跑马灯（原地暂停/恢复）、多行折行、纵向多条无缝轮播与关闭/链接模式。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `text` | `string \| string[]` | `''` | 通告文本；横向数组自动按 `separator` 拼接，纵向数组逐条轮播 |
| `type` | `warning \| primary \| success \| danger \| info` | `'warning'` | 语义主题配色 |
| `direction` | `horizontal \| vertical` | `'horizontal'` | 滚动方向：横向跑马灯 / 纵向轮播 |
| `scrollable` | `boolean \| 'auto'` | `'auto'` | `auto` 溢出/多条自动滚动，`true` 强制滚动，`false` 禁用滚动 |
| `wrapable` / `paused` | boolean | `false` / `false` | 多行折行（横向非强制滚动）/ 暂停滚动并支持原地恢复 |
| `speed` / `delay` | number | `60` / `1000` | 横向速率（px/s）/ 首轮延迟（ms） |
| `interval` / `duration` | number | `3000` / `360` | 纵向轮播间隔（ms）/ 单次切换时长（ms） |
| `separator` | string | `'   '` | 横向数组拼接分隔符 |
| `leftIcon` / `leftIconSize` | string / number \| string | `'sound'` / `16` | 左侧图标（空串隐藏）与尺寸 |
| `mode` | `'' \| closeable \| link` | `''` | 右侧模式：无 / 关闭按钮 / 链接箭头 |
| `rightIcon` / `rightIconSize` | string / number \| string | `''` / `16` | 自定义右侧图标与尺寸 |
| `show` (`v-model:show`) | boolean | `true` | 是否显示 |
| `round` / `bordered` / `radius` | boolean / boolean / number \| string | `false` / `false` / `''` | 圆角卡片 / 1px 语义描边 / 自定义圆角 |
| `color` / `bgColor` / `fontSize` | string / string / number \| string | `''` | 自定义文字与默认图标色 / 背景色（支持三参数渐变）/ 字号 |
| `customClass` / `customTextClass` | string | `''` | 根节点 / 文字样式类 |

事件：`click(event, index)`、`close(event)`、`right-click(event)`、`update:show(visible)`、`change(index, text)`、`replay()`。
方法（ref `NoticeBarInstance`）：`reset()`、`pause()`、`play()`。
插槽：`default`（`text/direction`）、`left-icon`（`type`）、`right-icon`（`type/mode`）、`item`（纵向单条 `item/index`）。

## vp-empty

空状态：内置 5 种场景预设。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `type` | `default \| search \| network \| error \| permission` | `'default'` | 场景预设 |
| `icon` / `iconSize` | string / number \| string | `''` / `48` | 自定义图标与尺寸 |
| `image` / `imageSize` | string / number \| string | `''` / `120` | 自定义图片与尺寸 |
| `title` / `description` | string / `string \| null` | `''` / `null` | 标题与描述（未传描述时用预设文案，传 `""` 隐藏） |
| `buttonText` / `buttonType` / `buttonVariant` | string | `''` / `'primary'` / `'soft'` | 底部快捷按钮 |

事件：`action`。插槽：`image`、`description`、`default`。

## vp-search

搜索框：支持胶囊/方形、清除、只读跳转与前后插槽。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | string | `''` | 关键词 |
| `placeholder` | string | `'请输入搜索关键词'` | 占位提示 |
| `shape` / `size` | `round \| square` / `small \| medium \| large` | `'round'` / `'medium'` | 形状与尺寸 |
| `background` / `boxBackground` / `inputAlign` | string / string / `left \| center \| right` | `''` / `''` / `'left'` | 外层背景 / 输入盒背景 / 对齐 |
| `clearable` / `disabled` / `readonly` / `focus` | boolean | `true` / `false` / `false` / `false` | 清除 / 禁用 / 只读 / 聚焦 |
| `maxlength` | number | `-1` | 最大长度 |
| `showAction` / `actionText` / `leftIcon` | boolean / string | `false` / `'搜索'` / `'search'` | 右侧操作按钮与左图标 |

事件：`input`、`search`、`clear`、`action`、`click-input`、`focus`、`blur`。方法：`focus()`、`blur()`、`clear()`。插槽：`left`、`left-icon`、`right-icon`、`action`。

## vp-picker

滚轮选择器：自动识别单列、多列与 `children` 级联，支持弹窗与 `inline` 内嵌，联动 `vp-form-item`。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | `PickerValue \| PickerValue[] \| null` | `null` | 选中值 |
| `v-model:show` | boolean | `false` | 弹窗显隐 |
| `columns` | `PickerColumnItem[] \| PickerColumnItem[][]` | `[]` | 单列 / 多列 / 级联列数据 |
| `inline` | boolean | `false` | 是否内嵌展示 |
| `labelKey` / `valueKey` / `childrenKey` | string | `'label'` / `'value'` / `'children'` | 字段映射 |
| `title` / `confirmText` / `cancelText` | string | `''` / `'确定'` / `'取消'` | 工具栏文案 |
| `showToolbar` / `round` / `maskClosable` / `loading` | boolean | `true` / `true` / `true` / `false` | 工具栏 / 圆角 / 遮罩关闭 / 加载态 |
| `itemHeight` / `visibleItemCount` | number | `44` / `5` | 行高与可见行数 |

事件：`confirm(payload)`、`cancel`、`change(payload)`。方法：`getSelected()`。

## vp-datetime-picker

日期时间选择器：基于 `vp-picker`，支持 5 种模式、秒列扩展（`showSecond`）、闰年联动、上下界钳制与分/秒步长，联动 `vp-form-item`。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | `string \| number \| null` | `''` | 绑定值（格式化串或时间戳） |
| `v-model:show` | boolean | `false` | 弹窗显隐 |
| `mode` | `date \| datetime \| time \| year-month \| year` | `'date'` | 选择模式 |
| `minDate` / `maxDate` | `string \| number \| Date` | 前后 10 年 | 日期范围 |
| `minHour` / `maxHour` / `minMinute` / `maxMinute` | number | `0` / `23` / `0` / `59` | `time` 模式时分范围 |
| `showSecond` / `minSecond` / `maxSecond` | boolean / number / number | `false` / `0` / `59` | 秒列开关（`datetime` / `time` 生效）与 `time` 模式秒范围 |
| `minuteStep` / `secondStep` | number / number | `1` / `1` | 分钟步长与秒步长（1-30） |
| `valueFormat` | string | 按模式默认 | 输出格式模板，传 `'timestamp'` 输出毫秒时间戳 |
| `formatter` | `(type, value) => string` | 默认中文单位 | 自定义列文案 |
| `inline` / `title` / `showToolbar` / `loading` | boolean / string | `false` / `''` / `true` / `false` | 透传自 `vp-picker` |

事件：`confirm(payload)`、`cancel`、`change(payload)`。方法：`getSelected()`。

## vp-calendar

日历选择器：支持单选（`single`）、区间（`range`）与多选（`multiple`）三种模式，提供底部弹窗与 `inline` 内嵌、内置及自定义快捷选择、3 槽循环左右滑切月、面板内 4×3 年月速选、动态 4/5/6 行高、背景浅色月份水印、1900–2100 中国农历与 24 节气/传统节日、范围与自定义禁用及标注打点，联动 `vp-form-item` 与国际化。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | `string \| number \| Array<string \| number> \| null` | `''` | 绑定日期（`single` 为标量，`range` / `multiple` 为数组） |
| `mode` | `'single' \| 'range' \| 'multiple'` | `'single'` | 选择模式：单选 / 区间选择 / 多选 |
| `v-model:show` | boolean | `false` | 弹窗显隐（非 `inline` 模式） |
| `inline` | boolean | `false` | 是否内嵌展示（直接渲染日历面板，不包裹 `vp-popup`） |
| `title` / `confirmText` | `string \| null` | 语言包默认 | 弹窗标题与底部确认按钮文案 |
| `showHeader` / `showConfirm` | boolean | `true` / `true` | 弹窗头部显隐 / 确认按钮显隐（`single` / `range` 设 `false` 选齐即确认关闭） |
| `showShortcuts` / `shortcuts` | boolean / `CalendarShortcut[] \| null` | `true` / `null` | 快捷选择条（`single` 默认单日 5 项、`range` 默认近7天/近30天/本周/本月） |
| `minDate` / `maxDate` / `defaultDate` | `string \| number \| Date` | `''` | 可选日期上下界与未选中时的初始展示月份定位 |
| `allowSameDay` / `maxRange` / `allowDisabledInRange` | boolean / number / boolean | `false` / `0` / `false` | `range` 模式：允许同日 / 最大跨度天数 / 是否允许跨禁用日 |
| `rangeStartText` / `rangeEndText` / `rangeSameDayText` | `string \| null` | 语言包默认 | `range` 模式起止与同日底文（传 `""` 隐藏） |
| `maxCount` / `allowEmpty` | number / boolean | `0` / `false` | `multiple` 模式：最多可选天数 / 是否允许空选确认 |
| `firstDayOfWeek` | `0 \| 1` | `1` | 星期首列：`1` 周一起、`0` 周日起 |
| `showOtherMonth` / `showTodayBadge` / `showMonthMark` | boolean | `true` | 补位前后月日期 / 今天圆点标注 / 底层浅色月份数字水印 |
| `showLunar` / `showFestival` | boolean | `false` / `true` | 显示中国农历（1900–2100，事件载荷附带 `lunar`） / 优先展示并高亮节日与 24 节气 |
| `showYearSwitch` / `allowMonthPicker` / `swipeable` | boolean | `true` | 切年双箭头 / 年月速选面板 / 左右滑动切月 |
| `valueFormat` | string | `''` | 输出格式（默认 `YYYY-MM-DD`），传 `'timestamp'` 输出当天 0 点时间戳 |
| `disabledDate` / `markers` / `formatter` | fn / object / fn | `null` | 自定义禁用回调、静态日期标注映射（`topText`/`bottomText`/`dot`/`disabled`）与单元格格式化钩子 |
| `round` / `maskClosable` / `safeAreaInsetBottom` / `zIndex` | boolean / number | `true` / `true` / `true` / `9200` | 弹窗圆角、遮罩关闭、底部安全区与弹层层级 |

事件：`select(payload)`、`change(payload)`、`shortcut(payload)`、`confirm(payload)`、`over-range({ mode, max, count })`、`range-disabled({ start, end, disabledKey })`、`cancel`、`month-change({ year, month })`。方法：`goToMonth(year, month)`、`goToToday()`、`selectDate(date)`、`clear()`、`getSelected()`。

## vp-calendar-datetime

日历日期时间选择器：组合 `vp-popup`、`vp-calendar`（单选月历）与 `vp-picker`（紧凑时/分/秒滚轮），专用于单选年月日加时间，支持按列控制时/分/秒显隐、精确到时分秒的上下界范围、分/秒步长、默认时间、农历节气、弹窗与 `inline` 内嵌，并联动 `vp-form-item` 与国际化。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | `string \| number \| null` | `''` | 绑定日期时间值（格式化字符串或时间戳） |
| `v-model:show` | boolean | `false` | 弹窗显隐（非 `inline` 模式） |
| `inline` | boolean | `false` | 是否内嵌展示（不包裹 `vp-popup`） |
| `showTime` | boolean | `true` | 是否显示时间选择区（`false` 时隐藏时间条与全部时间列） |
| `showHour` / `showMinute` / `showSecond` | boolean | `true` | 分别控制「时」「分」「秒」滚轮列显隐，隐藏列自动归 0 且默认输出格式随之收敛 |
| `showTimeBar` / `showPreview` / `timeLabel` | boolean / boolean / `string \| null` | `true` / `true` / 语言包默认 | 时间信息条、右侧实时预览与左侧文案 |
| `title` / `showHeader` / `clearable` | `string \| null` / boolean / boolean | 语言包默认 / `true` / `true` | 弹窗标题、顶栏显隐、左侧按钮为「清空」（`false` 时为「取消」） |
| `clearText` / `cancelText` / `confirmText` | `string \| null` | 语言包默认 | 顶栏清空 / 取消 / 确定按钮文案 |
| `minDate` / `maxDate` | `string \| number \| Date` | `''` | 可选日期时间上下界（支持 `YYYY-MM-DD HH:mm:ss` 等格式） |
| `defaultDate` / `defaultTime` | `string \| number \| Date` / string | `''` | 空值时的默认定位日期与默认初始时间（如 `'23:59:59'`） |
| `minHour` / `maxHour` / `minMinute` / `maxMinute` / `minSecond` / `maxSecond` | number | `0`/`23`/`0`/`59`/`0`/`59` | 每日可选时/分/秒窗口 |
| `minuteStep` / `secondStep` | number | `1` / `1` | 分钟与秒步长（1–30） |
| `valueFormat` | string | 按可见列默认 | 输出格式（默认随可见列为 `YYYY-MM-DD HH:mm:ss` / `YYYY-MM-DD HH:mm` / `YYYY-MM-DD`），传 `'timestamp'` 输出毫秒时间戳 |
| `timeFormatter` / `timeItemHeight` / `timeVisibleItemCount` | fn / number / number | 语言包默认 / `38` / `3` | 时间列文案格式化、单行高度与可见行数 |
| `showShortcuts` / `shortcuts` / `firstDayOfWeek` | boolean / `CalendarShortcut[] \| null` / `0 \| 1` | `false` / `null` / `1` | 日历快捷选择与星期起始日 |
| `showOtherMonth` / `showTodayBadge` / `showMonthMark` / `showLunar` / `showFestival` | boolean | `true`/`true`/`true`/`false`/`true` | 补位前后月、今日圆点、月份水印、农历与节气节日 |
| `showYearSwitch` / `allowMonthPicker` / `swipeable` | boolean | `true` | 切年双箭头、年月速选与左右滑切月 |
| `disabledDate` / `markers` / `dayFormatter` | fn / object / fn | `null` | 日历自定义禁用、静态日期标注与单元格格式化 |
| `round` / `maskClosable` / `safeAreaInsetBottom` / `zIndex` | boolean / number | `true` / `true` / `true` / `9200` | 弹窗圆角、遮罩关闭、底部安全区与弹层层级 |

事件：`change(payload)`、`confirm(payload)`、`clear`、`cancel`、`month-change({ year, month })`。方法：`getSelected()`、`goToMonth(year, month)`、`goToToday()`、`clear()`。

## vp-select

跟随表单控件展开的浮层下拉选择器（类似 Element Plus Select），下方空间不足时自动向上翻转，支持单选/多选折叠、自定义字段、本地筛选与远程搜索分页重试，并自动联动 `vp-form-item`。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | `string \| number \| Array \| null` | `null` | 单选绑定业务值或 `null`，多选绑定数组 |
| `options` | `SelectOption[]` | `[]` | 选项列表（支持对象数组或字符串/数字简写数组） |
| `labelKey` / `valueKey` / `disabledKey` | string / fn | `'label'` / `'value'` / `'disabled'` | 自定义选项字段名（`disabledKey` 支持 `(item, index) => boolean` 函数） |
| `multiple` / `clearable` / `disabled` | boolean | `false` | 多选、可清空、禁用 |
| `placeholder` | string | `'请选择'` | 占位文案 |
| `collapseCount` | number | `0` | 多选最大展示标签数（超量折叠 `+N`，每个标签可点 × 单独移除） |
| `size` / `variant` | 枚举 | `'medium'` / `'outlined'` | 与 `vp-input` 对齐的四档尺寸与四种外观（含 `none`） |
| `inputAlign` | `left \| center \| right` | `'left'` | 触发框内容与占位文案的水平对齐方式 |
| `themeColor` | string | `''` | 自定义激活与选中主题色 |
| `filterMode` | `none \| local \| remote` | `'none'` | 搜索模式 |
| `searchPlaceholder` / `debounce` | string / number | `'输入关键词搜索'` / `300` | 搜索占位与防抖间隔（ms，本地与远程搜索均生效） |
| `loading` / `finished` / `errorText` / `emptyText` | boolean / string | `false` / `false` / `''` / `'暂无选项'` | 远程加载、末页、失败重试与空态 |
| `virtual` / `wrap` | boolean | `false` / `false` | 开启 `list-view` 虚拟长列表复用；超长选项文案是否允许换行（仅非虚拟模式） |
| `maxHeight` / `zIndex` | number | `240` / `9400` | 列表最大高度（px）与浮层基础层级（默认高于 `vp-popup` 9200 与 `vp-modal` 9300） |

事件：`change(value)`、`remove-tag(value)`、`clear`、`open`、`close`、`search(keyword)`、`load-more(keyword)`、`retry(keyword)`。插槽：`option({ option, index, selected })`、`empty`、`loading({ rows })`。方法：`open()`、`close()`、`toggle()`、`clear()`。

## vp-skeleton / vp-skeleton-item

骨架屏容器与原子占位块：内置 `paragraph` / `list` / `card` / `avatar-text` 预设与 `repeat` 多组重复，支持 `pulse` 呼吸脉冲与 `shimmer` 扫光动画及 `#template` 自由拼装。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `loading` | boolean | `true` | `true` 显示骨架，`false` 展示默认插槽内容 |
| `preset` | `paragraph \| list \| card \| avatar-text` | `'paragraph'` | 内置预设结构 |
| `repeat` / `repeatGap` | number / number \| string | `1` / `16` | 多组重复数（1–20）与组间距 |
| `title` / `titleWidth` | boolean / number \| string | `true` / `'40%'` | 标题行显隐与宽度（`paragraph`） |
| `rows` / `rowWidth` / `rowHeight` / `rowGap` | number / string \| Array | `3` / `''` | 段落行数（0–20）与行宽/行高/行距 |
| `avatar` / `avatarSize` / `avatarShape` | boolean / size / `circle \| square` | `false` / `40` / `'circle'` | 头像占位配置 |
| `round` / `animated` / `animation` / `bgColor` / `fadeIn` | — | `false` / `true` / `'pulse'` / `''` / `true` | 胶囊圆角、动效开关与模式（`pulse`/`shimmer`/`none`）、底色、淡入 |

`vp-skeleton-item` 属性：`variant`（`text`/`title`/`rect`/`circle`/`avatar`/`image`/`button`）、`width` / `height` / `size` / `radius` / `round` / `animated` / `animation` / `bgColor`（未传时继承父 `vp-skeleton`）。插槽：`template`、`default`。

## vp-swipe-action / vp-swipe-action-group

左右滑动操作单元格与手风琴互斥组：支持 `leftActions` / `rightActions` 按钮配置与 `#left` / `#right` 插槽双模式、横纵方向锁定、橡皮筋阻尼、轻扫吸附与异步 `beforeClose` 拦截。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `name` | `string \| number` | `''` | 行标识，随事件与 `beforeClose` 回传 |
| `leftActions` / `rightActions` | `SwipeActionOption[]` | `[]` | 左右操作按钮配置（`key/text/type/color/bgColor/icon/iconSize/width/disabled/loading`） |
| `disabled` / `threshold` / `autoClose` / `closeOnClickContent` | — | `false` / `0.35` / `true` / `true` | 禁用、展开阈值（0.1–0.9）、点击按钮自动收起、展开态点击内容收起 |
| `beforeClose` | `(payload) => boolean \| void \| Promise` | `null` | 收起前拦截钩子，返回 `false` 阻止收起 |

事件：`open({ position, name })`、`close({ position, name })`、`action-click({ position, index, action, name })`、`click(event)`。方法：`open(position)`、`close()`、`getStatus()`、`measure()`。
`vp-swipe-action-group` 属性：`accordion`（默认 `true`）、`disabled`；方法：`closeAll()`。

## vp-rate

星级评分控件：支持半星（`allowHalf`）、触摸与鼠标滑动连续评分（`touchable`）、再次点击清零（`clearable`）、只读精确小数展示、自定义图标或字符、按分值动态变色与文案，自动联动 `vp-form-item`。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | number | `0` | 当前分值 |
| `count` | number | `5` | 图标总数（1–20） |
| `allowHalf` / `clearable` / `readonly` / `disabled` / `touchable` | boolean | `false` / `false` / `false` / `false` / `true` | 半星、点击清零、只读、禁用、滑动评分 |
| `size` / `gutter` | `'mini' \| 'small' \| 'medium' \| 'large' \| number \| string` | `'medium'` / `6` | 图标尺寸与间距 |
| `icon` / `voidIcon` / `character` | string | `'star-fill'` / `'star'` / `''` | 激活/未激活图标名或自定义字符 |
| `color` / `voidColor` / `disabledColor` / `colors` | string / `string[] \| Record<number, string>` | `''` / `null` | 颜色定制与按分值映射颜色 |
| `showScore` / `scoreTemplate` / `texts` | boolean / string / `string[]` | `false` / `'{value}'` / `[]` | 右侧分值或分级评价文案 |

事件：`change(value)`。插槽：`text({ value, text })`。

## vp-code-input

验证码与支付密码分格输入框：支持 `box` / `underline` / `filled` 三种外观与 `gap="0"` 连体方框、2–12 位长度、字符类型过滤与自动大写、圆点/字符掩码、闪烁光标与系统一次性验证码自动填充，联动 `vp-form-item`。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | string | `''` | 输入值 |
| `length` | number | `6` | 格数（2–12） |
| `mode` | `box \| underline \| filled` | `'box'` | 外观模式 |
| `type` / `uppercase` | `number \| text \| alphanumeric` / boolean | `'number'` / `false` | 字符过滤类型与自动大写 |
| `mask` / `maskChar` | boolean / string | `false` / `''` | 掩码开关与自定义掩码符（空串默认实心圆点） |
| `size` / `boxWidth` / `boxHeight` / `fontSize` / `gap` / `radius` | — | `'medium'` / `8` | 尺寸与间距（`gap="0"` 连体） |
| `bold` / `cursor` / `autoFocus` / `disabled` / `readonly` / `error` / `activeColor` / `customKeyboard` / `focused` | — | `true` / `true` / `false`... | 加粗、光标、自动聚焦、禁/只读、错误态、激活色、外部虚拟键盘接管与受控聚焦态 |

事件：`change(value)`、`finish(value)`、`focus(event)`、`blur(event)`、`click()`。方法：`focus()`、`blur()`、`clear()`。

## vp-sticky

跨端粘性吸顶 / 吸底容器，固定时自动维持文档流等高占位不跳动，支持偏移量、限位容器平滑推出与局部 `scroll-view` 滚动驱动。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `position` | `'top' \| 'bottom'` | `'top'` | 吸附位置 |
| `offsetTop` / `offsetBottom` | `number \| string` | `0` | 吸顶/吸底偏移量（数字按 px，支持 rpx） |
| `zIndex` / `disabled` | number / boolean | `850` / `false` | 层级与禁用开关 |
| `scrollTop` | `number \| null` | `null` | 外部滚动距离（普通页面滚动可省略，嵌套 `scroll-view` 时传入） |
| `containerSelector` / `containerHeight` | `string` / `number \| string` | `''` | 限位容器选择器或高度（滚出容器边缘平滑推出） |
| `includeNavBar` / `shadow` / `background` | boolean / boolean / string | `true` / `false` / `''` | Web 端自动叠加原生导航栏高度 / 吸顶轻阴影 / 背景色 |

事件：`change(fixed: boolean)`、`scroll({ scrollTop, isFixed })`。插槽：`default({ fixed })`。方法：`refresh()`、`isFixed()`。

## vp-popover

锚定触发元素的轻量气泡弹出框与文字提示（Tooltip），支持 12 方位自动定位与空间不足自动翻转。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | `boolean \| null` | `null` | 受控显隐（不传为非受控点击切换） |
| `content` / `actions` | string / `PopoverAction[]` | `''` / `[]` | Tooltip 文案 / 操作菜单项（`text/value/icon/color/disabled/badge/dot/divided`） |
| `placement` | 12 方位枚举 | `'bottom'` | `top` / `bottom` / `left` / `right` 及 `-start` / `-end` 后缀 |
| `theme` / `trigger` | `'light' \| 'dark'` / `'click' \| 'manual'` | `'light'` / `'click'` | 浅/深气泡主题与触发方式 |
| `showArrow` / `autoFlip` / `offset` / `maxWidth` | — | `true` / `true` / `10` / `240` | 箭头、自动翻转、间距与最大宽度 |
| `overlay` / `closeOnClickOutside` / `closeOnClickAction` / `disabled` / `block` / `zIndex` | — | `false` / `true` / `true` / `false` / `false` / `9400` | 遮罩、外点关闭、选项关闭、禁用、块级、层级 |

事件：`update:modelValue(boolean)`、`open()`、`close()`、`select(action, index)`。插槽：`default`（触发元素）、`content({ close })`、`action({ action, index })`。方法：`open()`、`close()`、`toggle()`、`updatePosition()`。

## vp-dropdown-menu / vp-dropdown-item

列表多维下拉筛选菜单容器与子项，支持内置单选列表、自定义筛选面板插槽、上下双方向展开与 `vp-sticky` 吸顶组合。

`vp-dropdown-menu` 属性：`direction`（`'down' | 'up'`）、`activeColor`、`overlay`（`true`）、`closeOnClickOverlay`（`true`）、`duration`（`200`）、`border`（`true`）、`shadow`（`false`）、`round`（`true`）、`maxHeight`（`360`）、`zIndex`（`9150`）；方法：`close()`。

`vp-dropdown-item` 属性：`v-model`（`string | number | null`）、`title`、`lockTitle`、`options`（`{ label?, text?, value, desc?, icon?, disabled? }[]`）、`disabled`、`beforeToggle`（`(nextOpen) => boolean | Promise`）、`titleClass`、`customPanelClass`。事件：`change(value, option)`、`open` / `opened` / `close` / `closed`。插槽：`default({ close })`。方法：`toggle(show?)`、`close()`。

## vp-tree-select

由 `vp-tree` 与 `vp-popup` 组合封装的树形选择器，支持内置表单触发框与受控弹窗（`showTrigger="false"` + `v-model:show`）双形态，自动联动 `vp-form-item`。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | `TreeSelectKey \| TreeSelectKey[] \| null` | `null` | 单选为节点原始 key 或 `null`，多选为原始 key 数组 |
| `v-model:show` / `showTrigger` | boolean | `false` / `true` | 弹窗显隐双向绑定与是否渲染内置触发框 |
| `data` / `treeProps` | `any[]` / `TreeSelectPropsConfig` | `[]` / `{}` | 树数据与 `{ key, label, children, disabled }` 字段映射（字符串或函数） |
| `multiple` / `checkStrictly` / `selectableType` | boolean / boolean / `'all' \| 'leaf'` | `false` / `false` / `'all'` | 多选半选、父子不联动、仅选叶子节点 |
| `showCheckedStrategy` / `showPath` / `pathSeparator` | `'all' \| 'parent' \| 'leaf'` / boolean / string | `'all'` / `false` / `' / '` | 多选回显策略与完整路径展示 |
| `closeOnSelect` / `autoExpandSelected` | boolean | `false` / `true` | 单选点击即提交关闭 / 打开自动展开已选祖先链 |
| `placeholder` / `clearable` / `disabled` / `readonly` / `collapseCount` | — | — | 触发框占位、清空、禁用、只读与多选 `+N` 折叠 |
| `size` / `variant` / `inputAlign` / `themeColor` | — | `'medium'` / `'outlined'` / `'left'` / `''` | 触发框尺寸、外观、对齐与自定义主题色 |
| `searchable` / `defaultExpandAll` / `defaultExpandLevel` / `expandedKeys` | — | `false` / `false` / `0` / `[]` | 搜索高亮、默认展开与受控展开列表 |
| `title` / `showHeader` / `showSummary` / `showExpandActions` | — | — / `true` / `true` / `false` | 弹层顶栏、已选摘要栏与展开/收起按钮 |
| `popupPosition` / `popupWidth` / `treeHeight` / `round` / `maskClosable` / `zIndex` | — | `'bottom'` / `''` / `360` / `true` / `true` / `9200` | 弹层方向（`bottom`/`right`/`left`/`center`）、宽度、树高与层级 |

事件：`change(value, payload)`、`confirm(payload)`、`cancel`、`clear`、`remove-tag(value, node)`、`open`、`close`、`node-click`、`check`、`expand`、`update:expandedKeys`。插槽：`trigger`、`header`、`footer`。方法：`open()`、`close()`、`clear()`、`expandAll()`、`collapseAll()`、`getSelectedNode()`、`getSelectedNodes()`、`getIndeterminateKeys()`、`getIndeterminateNodes()`。

## vp-cascader

多级步进树形级联选择器，提供底部弹窗（`v-model:show`）与内嵌（`inline`）两种形态，联动 `vp-form-item`。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | `CascaderValue \| CascaderValue[] \| null` | `null` | 选中值（`emitPath=false` 为末级值，`emitPath=true` 为路径数组） |
| `v-model:show` / `inline` | boolean | `false` | 弹窗显隐与内嵌模式 |
| `options` | `CascaderOption[]` | `[]` | 树形选项数据 |
| `emitPath` / `checkStrictly` | boolean | `false` | 完整路径数组绑定 / 允许任意中间层级确认 |
| `lazy` / `load` | boolean / `(node, level) => Promise` | `false` / `null` | 异步子节点懒加载 |
| `title` / `placeholder` / `confirmText` / `activeColor` | string | — | 标题、未选占位、确认文案、激活色 |
| `showHeader` / `closeable` / `closeOnFinish` / `listHeight` | — | `true` / `true` / `true` / `320` | 标题栏、关闭按钮、选完自动关闭、列表高 |
| `labelKey` / `valueKey` / `childrenKey` / `disabledKey` / `leafKey` / `descKey` | string | `'label'` / `'value'` / `'children'` / `'disabled'` / `'isLeaf'` / `'desc'` | 自定义字段映射 |

事件：`change({ value, tabIndex, selectedOptions, values, labels })`、`finish({ value, values, selectedOptions, labels })`、`close()`。插槽：`header({ title })`、`option({ option, selected, index })`、`empty`。方法：`reset()`。

## vp-grid / vp-grid-item

均分宫格容器与子项：支持 1–8 列配置、无重叠网格线与 `gutter` 独立间距卡片双形态、`square` 正方形格子、金刚区彩色图标底块、徽标红点与自动路由跳转。

`vp-grid` 属性：`columnNum`（`4`，1–8）、`iconSize`（`24`）、`gutter`（`0`）、`border`（`true`）、`center`（`true`）、`square`（`false`）、`clickable`（`true`）、`direction`（`'vertical' | 'horizontal'`）、`reverse`（`false`）、`bgColor`、`radius`、`customClass`；方法：`measure()`。

`vp-grid-item` 属性：`text`、`icon`、`iconColor`、`iconSize`、`iconBg`（支持三参数渐变）、`badge`、`badgeMax`（`99`）、`dot`、`disabled`、`url`、`linkType`（`'navigateTo' | 'redirectTo' | 'switchTab' | 'reLaunch'`）、`customClass`。事件：`click({ index, text, url })`。插槽：`default`、`icon`、`text`。

## vp-segmented

分段控制器：内置平滑滑动指示块，支持字符串简写与对象数组选项、通栏等宽与自适应双形态、图标徽标及同步/异步拦截，联动 `vp-form-item`。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | `string \| number` | `''` | 当前选中值（严格相等匹配） |
| `options` | `Array<string \| number \| SegmentedOption>` | `[]` | 选项（`{ label?, value, icon?, disabled?, badge?, dot? }`） |
| `size` / `block` / `round` / `disabled` | — | `'medium'` / `true` / `false` / `false` | 尺寸（`small`/`medium`/`large`）、等宽/自适应、胶囊圆角、整组禁用 |
| `beforeChange` | `(value, option) => boolean \| Promise<boolean>` | `null` | 切换前同步/异步拦截钩子 |
| `activeColor` / `activeBg` | string | `''` | 自定义激活文字色与滑块底色 |

事件：`change(value, option, index)`。插槽：`item({ option, index, active, disabled })`。方法：`measure()`。

## vp-pagination

分页器：多页码形态在页数较多时自动折叠两端为省略号且可见按钮数恒定，简洁形态仅显示「当前页 / 总页数」。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | `number` | `1` | 当前页码（从 1 开始，越界时钳制显示） |
| `total` / `pageSize` | `number` | `0` / `10` | 总条数与每页条数，用于推导总页数 |
| `pageCount` | `number` | `0` | 直接指定总页数，大于 `0` 时优先；总页数至少为 `1` |
| `mode` | `'multi' \| 'simple'` | `'multi'` | 多页码 / 简洁 |
| `size` | `'small' \| 'medium' \| 'large'` | `'medium'` | 尺寸档位 |
| `maxButtons` | `number` | `5` | 多页码最多可见按钮数（含首尾页与省略号），范围 5~15，偶数自动补奇 |
| `round` / `arrow` / `disabled` / `hideOnSinglePage` | `boolean` | `false` | 圆形按钮、箭头图标上下页、整体禁用、单页隐藏 |
| `prevText` / `nextText` | `string` | `''` | 上 / 下一页文案，为空取语言词条 `pagination.prev` / `pagination.next` |

事件：`change(page)`、`update:modelValue(page)`。插槽：`prev({ disabled })`、`next({ disabled })`、`page({ page, active })`、`info({ current, pageCount })`。方法：`goTo(page)`、`prev()`、`next()`。

## vp-code

验证码倒计时：获取验证码按钮与「待获取 → 发送中 → 倒计时 → 重新获取」状态机。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `seconds` | number | `60` | 倒计时总秒数（1 ~ 86400） |
| `startText` / `changeText` / `endText` / `loadingText` | string | `''` | 各状态文案，留空取国际化词条；`changeText` 支持 `{seconds}` 或 `X` 占位符 |
| `variant` | `text \| plain \| soft \| solid` | `text` | 外观 |
| `type` | `primary \| success \| warning \| danger \| info` | `primary` | 语义配色 |
| `size` | `mini \| small \| medium \| large` | `medium` | 尺寸 |
| `round` / `block` / `showDivider` | boolean | `false` | 胶囊圆角 / 撑满 / 左侧分隔线（嵌入 `vp-input` 后缀） |
| `disabled` / `loading` | boolean | `false` | 禁用 / 外部受控加载态 |
| `autoStart` | boolean | `true` | 通过 `beforeSend` 后是否自动开始倒计时 |
| `keepRunning` / `uniqueKey` | boolean / string | `false` / `'default'` | 持久化截止时间，切页与刷新后恢复；`uniqueKey` 区分业务场景 |
| `beforeSend` | `() => boolean \| void \| Promise<boolean \| void>` | `null` | 返回 `false` 或 reject 取消本次倒计时 |
| `hover` / `hoverStayTime` | boolean / number | `true` / `60` | 按压态 |
| `customClass` / `customTextClass` | string | `''` | 根节点 / 文案样式类 |

事件：`click(event)`、`start()`、`change(seconds)`、`end()`、`status-change(status)`。
方法（ref `CodeInstance`）：`start(seconds?)`、`reset()`、`pause()`、`resume()`、`getRemain()`、`getCanGetCode()`、`getStatus()`。
插槽：`default`，作用域 `status/seconds/text/canGetCode/disabled/loading`。
主题变量：`--vp-code-{type}-text` / `-bg` / `-soft-bg` / `-border`、`--vp-code-divider-color`，及对应 `-dark` 版本。

## vp-slide-verify

滑动验证：拼图滑块（`puzzle`）与滑动解锁条（`bar`）双模式，内嵌与居中弹窗双形态。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | boolean | `false` | 是否已验证通过 |
| `mode` | `puzzle \| bar` | `puzzle` | 验证模式 |
| `popup` / `show` (`v-model:show`) | boolean | `false` | 弹窗形态 / 弹窗显隐 |
| `title` | string | `''` | 弹窗标题 |
| `overlayClosable` / `closeOnSuccess` / `closeDelay` | boolean / boolean / number | `true` / `true` / `550` | 点遮罩关闭 / 通过后自动关闭 / 延迟 ms |
| `width` / `stageHeight` / `pieceSize` / `barHeight` / `radius` | number \| string | `''` / `156` / `44` / `44` / `8` | 尺寸与圆角 |
| `image` / `images` | string / string[] | `''` / `[]` | 自定义背景图 / 图片池（加载失败回退内置场景） |
| `serverBgImage` / `serverPuzzleImage` / `puzzleY` / `serverPieceWidth` / `serverPieceHeight` | string / number | `''` / `0` | 服务端双图模式 |
| `tolerance` | number | `6` | 本地判定像素容差（1 ~ 30） |
| `checkTrail` / `minDuration` | boolean / number | `false` / `120` | 防瞬移轨迹检查与最短耗时 |
| `hintText` / `successText` / `failText` / `verifyingText` | string | `''` | 各状态文案 |
| `showDuration` / `showRefresh` / `autoRefreshOnFail` / `failResetDelay` | boolean / number | `true` / `true` / `true` / `580` | 成功附耗时 / 刷新按钮 / 失败自动刷新 / 回弹延迟 |
| `disabled` | boolean | `false` | 禁用 |
| `verify` | `(payload) => boolean \| { pass, message? } \| Promise<...>` | `null` | 自定义同步 / 异步校验，设置后不再做本地判定 |
| `customClass` | string | `''` | 根节点样式类 |

事件：`update:modelValue`、`update:show`、`success(payload)`、`fail(payload)`、`refresh()`、`drag-start()`、`drag-move({ offsetX, ratio })`、`drag-end({ offsetX, ratio, duration })`、`close()`。
`payload`：`{ mode, offsetX, targetX, diff, ratio, duration, trail, yVariance, message }`。
方法（ref `SlideVerifyInstance`）：`reset()`、`refresh()`、`open()`、`close()`、`getVerified()`、`getStatus()`。
主题变量：`--vp-slide-verify-{track-bg,active-color,success-color,fail-color,thumb-bg,hint-color}`，及对应 `-dark` 版本。

## vp-captcha

图形验证码：Canvas 2D 本地字符 / 算术题验证码与服务端图片模式。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `mode` | `alphanumeric \| math \| image` | `alphanumeric` | 模式，传入 `src` 自动切 `image` |
| `value` / `src` | string | `''` | 固定文本 / 服务端图片地址或 Base64 |
| `length` | number | `4` | 字符长度（2 ~ 8） |
| `charType` / `charset` | `mixed \| number \| letter \| upper \| lower` / string | `mixed` / `''` | 字符类型 / 自定义字符集 |
| `difficulty` | `easy \| medium \| hard` | `medium` | 干扰难度 |
| `interferenceLines` / `interferenceDots` | number | `-1` | 显式干扰线 / 噪点数量，`-1` 跟随 `difficulty` |
| `size` / `width` / `height` | `small \| medium \| large` / number \| string | `medium` / `''` | 尺寸（92×32 / 112×36 / 132×44） |
| `bgColor` / `radius` / `bordered` | string / number \| string / boolean | `''` / `6` / `true` | 背景 / 圆角 / 边框 |
| `ignoreCase` / `clickToRefresh` / `cooldown` | boolean / boolean / number | `true` / `true` / `300` | 忽略大小写 / 点击刷新 / 防抖 ms |
| `showRefreshIcon` / `expireSeconds` | boolean / number | `false` / `0` | 刷新角标 / 自动过期秒数 |
| `status` / `disabled` | `active \| loading \| expired \| error` / boolean | `active` / `false` | 外部受控状态 / 禁用 |
| `customClass` | string | `''` | 根节点样式类 |

事件：`change/refresh({ code, displayText, mode })`、`expire()`、`error(event)`、`click(event)`。
方法（ref `CaptchaInstance`）：`refresh()`、`validate(input)`、`getCode()`、`getDisplayText()`、`toDataURL(type?, quality?)`。
插槽：`status`，作用域 `status`。
主题变量：`--vp-captcha-{bg,border,overlay-bg,overlay-text}`，及对应 `-dark` 版本。注意本地验证码答案保存在前端，涉及安全的场景请用服务端图片模式。
## vp-number-keyboard

安全数字键盘：支持 3 列经典（`default`）与 4 列右侧大确认键（`custom`）双主题、随机防窥乱序、小数位限制与 `vp-code-input` 无缝联动。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model:show` / `v-model` | boolean / string | `false` / `''` | 显隐与绑定输入值 |
| `theme` / `mode` | `'default' \| 'custom'` / `'number' \| 'digit' \| 'idcard'` | `'default'` / `'number'` | 双主题与预设模式 |
| `extraKey` | `string \| string[] \| null` | `null` | 自定义扩展键（最多 2 项，如 `['00', '.']`） |
| `title` / `showSecurity` / `showHeader` | string / boolean / `boolean \| null` | `''` / `false` / `null` | 安全标题栏与显隐 |
| `closeButtonText` / `showCloseButton` / `showDeleteKey` / `deleteButtonText` | — | 语言包 / `true` / `true` / `''` | 完成与删除键配置（长按退格连删） |
| `randomKeyOrder` / `maxlength` / `decimalLimit` | boolean / number / number | `false` / `0` / `-1` | 打开随机洗牌、最大长度与小数位数上限 |
| `mask` / `maskClosable` / `closeOnConfirm` / `vibrate` / `safeAreaInsetBottom` / `zIndex` | — | `false` / `true` / `true` / `false` / `true` / `9250` | 遮罩、确认收起、震动、底部安全区与层级 |
| `confirmColor` / `confirmDisabled` / `confirmLoading` | string / boolean / boolean | `''` / `false` / `false` | `custom` 主题确认大按钮状态与底色 |

事件：`input(key)`、`delete()`、`confirm(value)`、`close()`、`show()`、`hide()`。插槽：`title`、`extra-left`。方法：`close()`、`shuffle()`。

## vp-notify

顶/底部滑入式语义通知横幅：支持命令式宿主（不传 `v-model`，配合 `utils/notify.ts` 的 `notify` API）与声明式（`v-model` + 插槽）双模式。

| 属性 / Options | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | `boolean \| null` | `null` | `null` 为页面命令式宿主，`boolean` 为声明式受控 |
| `message` / `type` | string / `'primary' \| 'success' \| 'warning' \| 'danger'` | `''` / `'primary'` | 文案与四档语义配色 |
| `duration` / `position` / `offset` | number / `'top' \| 'bottom'` / `number \| string` | `3000` / `'top'` / `0` | 自动关闭时长（<=0 常驻）、位置与额外偏移 |
| `safeAreaInsetTop` / `safeAreaInsetBottom` | boolean | `false` / `true` | 状态栏（自定义导航栏页开启）与底部手势条安全区适配 |
| `icon` / `closeable` / `card` | string / boolean / boolean | `''` / `false` / `false` | 图标（`'none'` 隐藏）、关闭按钮、圆角浮卡形态 |
| `color` / `background` / `zIndex` | string / string / number | `''` / `''` / `9650` | 自定义文字色、背景色/渐变与层级 |

命令式 API：`notify.primary(msg)` / `notify.success(msg)` / `notify.warning(msg)` / `notify.danger(msg)` / `notify.show(opts)` / `notify.hide()`。事件：`click`、`close`、`opened`、`closed`。插槽：`default({ message, type })`。方法：`close()`。

## vp-table

双层拍平轻量数据表格：单组件以扁平 `columns` / `data` 驱动（无需 `<vp-table-column>`），纯展示单元格、表头与汇总行自动按父子兄弟成组 `flatten` 拍平，行容器坐标反算派发 `cell-click`。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `columns` / `data` | `TableColumn[]` / `TableRow[]` | `[]` / `[]` | 扁平列配置（`field`/`title`/`width`/`minWidth`/`align`/`headerAlign`/`fixed`/`sortable`/`sortMethod`/`ellipsis`/`formatter`/`customCell`/`customHeader`/`summable`/`cellClass`/`hidden`/`colSpan`）与数据数组；`colSpan` 合并其后相邻表头（仅在所属分区内生效，跨区自动截断，表体仍按原列渲染） |
| `rowKey` | `string \| ((row, idx) => string \| number)` | `''` | 行键字段名或函数（默认 `row.id` / `row.key` / 索引） |
| `size` / `stripe` / `border` / `round` | — | `'medium'` / `false` / `false` / `true` | 密度档位（`small`/`medium`/`large`）、斑马纹、完整网格边框、外框圆角 |
| `showHeader` / `ellipsis` / `showIndex` / `indexTitle` / `indexWidth` | — | `true` / `false` / `false` / `'#'` / `48` | 表头、全表默认单行省略（默认 `false` 允许自动换行并支持左右冻结列三区行高自动对齐，设为 `true` 开启全表单行省略，单列 `col.ellipsis` 可单独覆盖；虚拟滚动与 `spanMethod` 强制单行）、自动序号列（有左固定列时随左固定） |
| `selectable` / `selectionType` / `v-model:selectedRowKeys` / `selectionWidth` / `rowSelectable` | — | `false` / `'checkbox'` / `[]` / `44` / `null` | 行选择列（多选复选框含半选全选 / 单选）与行级禁用 |
| `expandable` / `v-model:expandedRowKeys` / `expandWidth` / `expandHeight` / `accordion` / `rowExpandable` / `expandRowByClick` | — | `false` / `[]` / `40` / `0` / `false` / `null` / `false` | 展开行（`#expand` 插槽）、手风琴与行级控制 |
| `tree` / `treeProps` / `treeField` / `treeIndent` / `v-model:treeExpandedKeys` / `defaultExpandAll` / `checkStrictly` / `lazy` / `loadChildren` | — | `false` / `{ children, hasChildren }` / `''` / `16` / `[]` / `false` / `false` / `false` / `null` | 树形表格（嵌套缩进展开、父子联动勾选与行级半选态、独立勾选切换、树内同级排序与异步懒加载） |
| `maxHeight` / `virtual` / `virtualThreshold` / `virtualBuffer` / `rowHeight` / `headerHeight` | — | `''` / `false` / `40` / `16` / `0` / `0` | 吸顶纵滚、大表固定槽位池纵向虚拟滚动与显式行高/表头高 |
| `highlightCurrentRow` / `v-model:currentRowKey` / `clickable` | boolean / `string \| number \| null` / boolean | `false` / `null` / `true` | 当前高亮行与按压态反馈 |
| `v-model:sortBy` / `v-model:sortOrder` / `remoteSort` | string / `'asc' \| 'desc' \| ''` / boolean | `''` / `''` / `false` | 排序态与远程排序开关 |
| `showSummary` / `summaryText` / `summaryMethod` / `summaryScope` | boolean / string / fn / `'root' \| 'leaf' \| 'all'` | `false` / `''` / `null` / `''` | 底部汇总行（默认自动数值求和；树表默认仅汇总顶层根节点防重复累加） |
| `loading` / `loadingText` / `emptyText` / `showScrollbar` | — | `false` / `''` / `''` / `false` | 加载态、空态与滚动条显隐 |

表体合并：传入 `spanMethod({ row, rowIndex, column, colIndex })`，返回 `{ rowSpan, colSpan }` / `[rowSpan, colSpan]` / 数字（等价 `colSpan`）；仅对合并起点调用，跨行跨列按剩余行列与所属分区自动截断，与冻结列、虚拟滚动、选择列、序号列、`#cell` 插槽兼容；合计行可用 `summarySpanMethod`（同上载荷，`row` 为汇总行数据对象）合并；暂不支持与 `tree` / `expandable` 同用。

事件：`row-click({ row, rowIndex, rowKey })`、`cell-click({ row, column, value, rowIndex, colIndex })`、`sort-change({ field, order, column })`、`selection-change({ keys, rows })`、`select({ row, rowIndex, rowKey, selected, keys, rows })`、`select-all({ selected, keys, rows })`、`expand-change({ row, rowIndex, rowKey, expanded, expandedKeys })`、`tree-expand-change({ row, rowIndex, rowKey, level, expanded, expandedKeys })`。插槽：`cell({ row, column, value, rowIndex, colIndex })`（推荐仅在需自定义的列上标记 `customCell: true`，其余列自动走 `flatten` 拍平）、`header({ column, colIndex })`、`expand({ row, rowIndex, rowKey })`、`empty`、`loading`。方法：`clearSort()`、`sort(field, order)`、`setCurrentRow(key)`、`toggleRowSelection(key, selected?)`、`toggleAllSelection()`、`clearSelection()`、`getSelectionRows()`、`toggleRowExpansion(key, expanded?)`、`expandAll()`、`collapseAll()`、`toggleTreeExpansion(key, expanded?)`、`expandAllTree()`、`collapseAllTree()`、`scrollToRow(index)`、`scrollToTop()`、`scrollToLeft()`、`refreshLayout()`。

## vp-back-top

回到顶部：页面滚动达到阈值后自动淡入显现，点击平滑滚回页首或指定位置；支持中性表面 / 品牌实心 / 深墨半透明三风格、圆/方形、三档尺寸、短文案、自定义渐变、底部安全区自动避让与局部 `scroll-view` 联动。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `scrollTop` | `number \| null` | `null` | 外部传入当前滚动距离（px）；不传时自动监听页面滚动（微信小程序未传时需在页面声明 `onPageScroll(() => {})`） |
| `offset` / `targetTop` / `duration` | number | `400` / `0` / `300` | 显示阈值（`0` 始终显示）、目标位置（px）与滚动动画时长（ms，`0` 立即跳转） |
| `autoScroll` / `visible` / `fixed` | boolean / `boolean \| null` / boolean | `true` / `null` / `true` | 是否自动调用 `uni.pageScrollTo`、受控显隐、是否固定悬浮（`false` 内联预览） |
| `right` / `left` / `bottom` | `number \| string` | `16` / `''` / `24` | 固定停靠边距（px / rpx）；传有效 `left` 时靠左停靠 |
| `safeAreaInsetBottom` / `zIndex` | boolean / number | `true` / `920` | 避让底部安全区与 Web 底部栏、固定层级 |
| `type` / `size` / `shape` | `'default' \| 'primary' \| 'dark'` / `'small' \| 'medium' \| 'large'` / `'circle' \| 'square'` | `'default'` / `'medium'` / `'circle'` | 视觉主题、尺寸档位与形状 |
| `icon` / `iconSize` / `text` | string / `number \| string` / string | `'totop'` / `''` / `''` | 内置图标名（空串可纯文字）、图标尺寸、图标下方短文案 |
| `background` / `color` | string | `''` | 自定义背景（支持三参数 `linear-gradient`）与前景色 |
| `shadow` / `hover` / `disabled` | boolean | `true` / `true` / `false` | 阴影、按压反馈与禁用 |
| `customClass` / `customIconClass` / `customTextClass` | string | `''` | 按钮、图标、文案外部样式类 |

事件：`click(event)`、`change(visible: boolean)`。插槽：`default({ scrollTop, visible })`。方法（`ref`）：`scrollToTop(options?: { top?: number, duration?: number })`、`isVisible()`、`getScrollTop()`。主题变量：`--vp-back-top-default-{bg|border|color|hover-bg}`、`--vp-back-top-primary-{bg|color|hover-bg}`、`--vp-back-top-dark-{bg|color|border-dark}`、`--vp-back-top-shadow`，以及对应 `-dark` 版本。

## vp-swiper

轮播图：跨端轮播视图容器，支持数据驱动（字符串或对象数组）与 `#item` 自定义滑块插槽、四种跨端一致指示器（`pill` / `dot` / `line` / `number`）与 9 方位（含 `outside` 外部定位）、露边卡片缩放、纵向轮播、底部渐变标题栏与左右切换箭头。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `list` | `(string \| SwiperItemRecord)[]` | `[]` | 数据源（支持 URL 字符串数组或含 `url`/`image`/`src`、`title`、`badge`、`background`、`key`/`id` 的对象数组） |
| `v-model` / `initialIndex` | `number \| null` / number | `null` / `0` | 受控当前索引 / 非受控初始索引 |
| `keyName` / `titleKey` | string | `'url'` / `'title'` | 对象图片地址与标题字段名 |
| `height` / `radius` / `imageMode` / `background` | — | `180` / `'medium'` / `'aspectFill'` / `''` | 高度、圆角（`none`/`small`/`medium`/`large` 或 px）、图片裁剪模式与背景色 |
| `showTitle` / `autoplay` / `interval` / `duration` | — | `false` / `true` / `3500` / `400` | 底部渐变标题栏、自动切换、间隔（500~60000ms）与动画时长（0~3000ms） |
| `circular` / `vertical` / `disableTouch` / `disableBounce` / `easingFunction` | — | `true` / `false` / `false` / `false` / `'default'` | 衔接循环、纵向滑动、禁触控、禁回弹（App 蒸汽模式）、缓动曲线 |
| `previousMargin` / `nextMargin` / `itemSpacing` / `cardScale` | `number \| string` / `boolean \| number` | `0` / `0` / `0` / `false` | 露边卡片前后边距、滑块间距、非激活卡片缩放（`true` 为 `0.9` 或 `0.7~0.99`） |
| `indicator` / `indicatorType` / `indicatorPosition` | boolean / `'pill' \| 'dot' \| 'line' \| 'number'` / string | `true` / `'pill'` / `''` | 指示器显隐、形态与方位（`bottom`/`bottom-left`/`bottom-right`/`top`/`top-left`/`top-right`/`left`/`right`/`outside`，留空横向 `bottom` 纵向 `right`） |
| `indicatorColor` / `indicatorActiveColor` / `indicatorClickable` / `hideIndicatorOnSingle` | — | `''` / `''` / `true` / `true` | 指示器配色、点击跳转与单图隐藏 |
| `showArrows` / `emptyText` / `customClass` / `customIndicatorClass` | — | `false` / `null` / `''` / `''` | 左右切换箭头、空态文案与外部样式类 |

事件：`update:modelValue(index)`、`change({ current, source, item })`、`animationfinish({ current, source, item })`、`transition({ dx, dy })`、`click({ index, item })`。插槽：`item({ item, index, active })`、`indicator({ current, total })`、`empty`。方法（`ref`）：`prev()`、`next()`、`goto(index)`、`getCurrent()`。主题变量：`--vp-swiper-{bg|empty-color|indicator-color|indicator-active-color|indicator-outside-color|indicator-outside-active-color|number-bg|number-color|badge-bg|badge-color|title-color|arrow-bg}`（含对应 `-dark` 版本）。

## vp-image-preview

图片预览：全屏沉浸式图片查看器，支持声明式（`v-model` + 插槽）与命令式宿主（不传 `v-model`，配合 `utils` 中 `imagePreview.show()` / `showImagePreview()` 调用，无宿主自动降级 `uni.previewImage`）双模式；内置虚拟 3 槽窗口与自研全端手势（双指中心缩放、双击定点放大、放大平移与边缘切图、1x 下拉关闭、90° 旋转、加载失败重试、Web 滚轮缩放与键盘快捷键）。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` / `v-model:current` / `startPosition` | `boolean \| null` / `number \| null` / number | `null` / `null` / `0` | 显隐控制（`null` 为命令式宿主模式）、受控当前索引与起始页索引 |
| `images` | `(string \| ImagePreviewItemRecord)[]` | `[]` | 图片列表（URL 字符串或含 `url`/`src`/`image`、`title`、`description`、`thumb`、`alt` 的对象） |
| `loop` / `minZoom` / `maxZoom` / `doubleTapScale` / `doubleTapZoom` | — | `true` / `1` / `3` / `2` / `true` | 循环切换、缩放倍率边界（`0.5~2` / `1~10`）与双击缩放 |
| `swipeToClose` / `closeOnClickImage` / `closeOnEsc` | boolean | `true` / `true` / `true` | 下拉关闭、单击图片关闭（`false` 时单击切换操作栏沉浸显隐）、Web 按 Esc 关闭 |
| `showIndex` / `showIndicators` / `closeable` / `showToolbar` / `rotatable` / `downloadable` / `autoDownload` / `showArrows` | boolean | `true` / `false` / `true` / `true` / `true` / `false` / `true` / `false` | 顶栏页码、底部圆点、关闭按钮、操作工具条、旋转、保存下载与左右切图箭头 |
| `background` / `zIndex` / `duration` / `customClass` | — | `'#000000'` / `9550` / `220` / `''` | 背景遮罩色、层级（低于 `vp-toast` 9600）、过渡时长与外部样式类 |

事件：`update:modelValue`、`update:current`、`open`、`opened`、`close({ index, item, source })`、`closed`、`change({ index, item })`、`scale({ index, scale })`、`rotate({ index, rotate })`、`click({ index, item })`、`longpress({ index, item })`、`download`、`download-success`、`download-error`。插槽：`header`、`index`、`toolbar`、`footer`、`cover`（均透传 `{ index, total, item, scale, rotate }`）。方法（`ref`）：`open(index?)`、`close()`、`prev()`、`next()`、`swipeTo(index)`、`zoomIn()`、`zoomOut()`、`setScale(scale)`、`rotateLeft()`、`rotateRight()`、`resetTransform()`、`getCurrent()`。主题变量：`--vp-image-preview-{bg|toolbar-bg|control-bg|control-color|text-color|desc-color|indicator-color|indicator-active-color}`。

## vp-index-bar / vp-index-anchor

通讯录、城市选择与品牌字母快速检索容器，支持内置定高 `<scroll-view>` 局部滚动与整页滚动双模式、分组吸顶平滑顶推、右侧连续滑动定位及居中/侧边跟随气泡。

```html
<vp-index-bar ref="barRef" :height="420" tip-position="side" scroll-animation @change="onChange">
  <view v-for="group in groups" :key="group.index">
    <vp-index-anchor :index="group.index" :title="group.title" />
    <vp-cell v-for="item in group.items" :key="item" :title="item" clickable />
  </view>
</vp-index-bar>
```

| 属性（`vp-index-bar`） | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `indexList` | `(string\|number)[] \| null` | `null` | 自定义右侧索引列表；留空自动按已渲染 `vp-index-anchor` 派生 |
| `height` | `number\|string` | `''` | 传入后启用内置 `scroll-view` 局部滚动，留空跟随页面滚动 |
| `sticky` | `boolean` | `true` | 分组标题栏吸顶与下一分组平滑顶推 |
| `stickyOffsetTop` | `number\|string` | `0` | 页面滚动模式下吸顶距顶部偏移（px / rpx） |
| `includeNavBar` | `boolean` | `true` | 页面滚动模式下 Web 端是否自动叠加原生导航栏高度 |
| `scrollTop` | `number\|null` | `null` | 外部受控滚动位置（嵌套在外部 `scroll-view` 时传入） |
| `highlightColor` | `string` | `''` | 自定义高亮主色（激活圆点、侧边气泡与吸顶标题） |
| `showTip` | `boolean` | `true` | 点击/滑动索引栏是否展示大字母气泡 |
| `tipPosition` | `'center'\|'side'` | `'center'` | 气泡位置：居中浮层 / 跟随手指侧边水滴气泡 |
| `scrollAnimation` | `boolean` | `false` | 点击跳转是否启用平滑滚动动画 |
| `vibrate` | `boolean` | `false` | 滑动切换字母时是否触发轻震动（App / 微信） |
| `zIndex` | `number` | `850` | 吸顶与索引栏层级 |
| `showScrollbar` | `boolean` | `false` | 内置 `scroll-view` 是否显示滚动条 |
| `customClass` / `customSidebarClass` | `string` | `''` | 根节点与右侧索引栏外部样式类 |

`vp-index-anchor` 属性：`index`（必填，`string|number`）、`title`（分组标题，默认展示 `String(index)`）、`customClass`；默认插槽透传 `{ index, title, active }`。
`vp-index-bar` 事件：`select(index)`、`change(index)`、`scroll({ scrollTop, activeIndex })`、`scroll-to({ index, top })`。插槽：`default`、`sticky({ index, title })`、`tip({ index, title })`。方法（`ref`）：`scrollTo(index)`、`refresh()`、`getActiveIndex()`。主题变量：`--vp-index-bar-{anchor-bg|anchor-color|anchor-active-color|sticky-bg|sticky-border|sidebar-bg|sidebar-color|active-bg|active-color|tip-bg|tip-color|side-tip-bg|side-tip-color}`（含 `-dark`）。

### vp-space / vp-space-item 间距布局

跨端弹性间距容器，规避 uni-app x App 端不支持 CSS `gap` 的问题；推荐使用 `vp-space-item` 包裹子项以保证三端完全一致。

`vp-space` 属性：

| 属性 | 类型 | 默认 | 说明 |
| --- | --- | --- | --- |
| `direction` | `'horizontal' \| 'vertical'` | `'horizontal'` | 排列方向 |
| `size` | `'mini' \| 'small' \| 'medium' \| 'large' \| number \| string \| Array<number \| string>` | `'small'` | 间距大小（预设 4/8/12/16px，支持 `[col, row]` 二元组） |
| `wrap` | `boolean` | `false` | 水平排列时是否自动换行 |
| `align` | `'start' \| 'center' \| 'end' \| 'stretch' \| 'baseline' \| ''` | `''` | 交叉轴对齐 |
| `justify` | `'start' \| 'center' \| 'end' \| 'space-between' \| 'space-around' \| 'space-evenly'` | `'start'` | 主轴对齐 |
| `fill` | `boolean` | `false` | 铺满容器宽度（水平不换行时子项等分占满） |
| `split` | `string` | `''` | 水平不换行时的行内文本分隔符 |

`vp-space-item` 属性：`flex?: number | string`（单项弹性占比）、`customClass`。插槽：`default`、`split`。主题变量：`--vp-space-split-color`（含 `-dark`）。

### vp-sidebar / vp-sidebar-item 侧边导航

竖向分类导航栏，支持声明式子组件与 `items` 数据驱动双模式、无伪元素反弧圆角与定高自动居中滚动。

`vp-sidebar` 属性：

| 属性 | 类型 | 默认 | 说明 |
| --- | --- | --- | --- |
| `v-model` | `number \| string` | `0` | 当前激活项标识（匹配 `name`，未传回退索引） |
| `items` | `SidebarItemOption[]` | `[]` | 数据驱动菜单项数组 |
| `width` / `height` | `number \| string` | `88` / `''` | 宽与定高（传入 `height` 自动启用纵向滚动居中） |
| `activeColor` | `string` | `''` | 自定义激活文字与指示条色 |
| `showLine` / `lineWidth` / `lineHeight` | `boolean` / `number \| string` | `true` / `3` / `16` | 左侧激活指示条 |
| `roundedCorner` | `boolean` | `true` | 相邻项外圆角反弧过渡效果 |
| `beforeChange` | `(value, payload) => boolean \| Promise<boolean>` | `null` | 同步/异步切换拦截 |

`vp-sidebar-item` 属性：`title`、`name`、`icon`、`badge`、`badgeMax`（99）、`dot`、`disabled`。事件：`change(value, payload)`。方法：`scrollTo(value)`、`getActiveValue()`。插槽：`default`、`item({ item, index, active, disabled })`、`title({ active, disabled })`。

### vp-load-more 加载更多

独立的列表底部四态状态条，适用于原生 `onReachBottom` 与非 `vp-page-list` 场景。

| 属性 | 类型 | 默认 | 说明 |
| --- | --- | --- | --- |
| `status` | `'loadmore' \| 'loading' \| 'nomore' \| 'error'` | `'loadmore'` | 当前加载状态 |
| `loadmoreText` / `loadingText` / `nomoreText` / `errorText` | `string \| null` | 语言包默认 | 四态自定义文案 |
| `loadingMode` | `'circular' \| 'dots'` | `'circular'` | 加载指示器样式 |
| `line` / `lineStyle` | `boolean` / `'solid' \| 'dashed' \| 'dotted'` | `true` / `'solid'` | 两侧装饰分割线 |
| `isDot` | `boolean` | `false` | `nomore` 状态以圆点替代文字 |
| `safeAreaInsetBottom` | `boolean` | `false` | 是否叠加底部安全区 |

事件：`loadmore()`、`retry()`、`click(status)`。插槽：`default({ status, text })`、`loadmore`、`loading`、`nomore`、`error`。

### vp-alert 警告提示

页内静态语义提示框，支持五档语义色与三种外观变体。

| 属性 | 类型 | 默认 | 说明 |
| --- | --- | --- | --- |
| `v-model:show` | `boolean` | `true` | 是否显示 |
| `type` | `'info' \| 'primary' \| 'success' \| 'warning' \| 'danger' \| 'error'` | `'info'` | 语义类型 |
| `variant` | `'soft' \| 'solid' \| 'outline'` | `'soft'` | 外观变体 |
| `title` / `description` | `string` | `''` | 标题与多行辅助描述 |
| `showIcon` / `icon` | `boolean` / `string` | `true` / `''` | 左侧语义图标 |
| `closable` / `closeText` | `boolean` / `string` | `false` / `''` | 关闭按钮与自定义关闭文案 |
| `actionText` | `string` | `''` | 右侧快捷操作文字按钮 |
| `center` / `round` / `bordered` / `banner` | `boolean` | `false`/`true`/`true`/`false` | 排版、圆角、描边与通栏横幅形态 |

事件：`update:show`、`close`、`action`、`click`。插槽：`default`、`icon`、`title`、`action`、`close`。

### vp-share-sheet 分享面板

基于 `vp-popup` 的底部多渠道分享面板，支持一维单行与二维多行分组横向滚动。

| 属性 | 类型 | 默认 | 说明 |
| --- | --- | --- | --- |
| `v-model` | `boolean` | `false` | 是否显示 |
| `options` | `ShareSheetOption[] \| ShareSheetOption[][]` | `[]` | 渠道选项（内置 `wechat`/`moments`/`qq`/`weibo`/`link`/`poster`/`qrcode`/`download`/`more` 图标预设，支持 `image`/`bgColor`/`badge`/`disabled`/`openType`） |
| `title` / `description` | `string` | `''` | 顶部标题与副说明 |
| `cancelText` | `string \| null` | 语言包默认 | 取消文案，传 `""` 隐藏 |
| `round` / `maskClosable` / `closeOnClickOption` / `safeAreaInsetBottom` | `boolean` | `true` | 弹层交互与安全区 |

事件：`select(option, index, rowIndex)`、`cancel`、`close`。插槽：`header`、`title`、`description`、`option({ option, index, rowIndex })`、`footer`。

### vp-descriptions / vp-descriptions-item 描述列表

结构化键值对详情展示容器，空值自然留空，`0` / `false` 正常展示。

`vp-descriptions` 属性：

| 属性 | 类型 | 默认 | 说明 |
| --- | --- | --- | --- |
| `title` / `extra` | `string` | `''` | 顶部标题与右侧附加说明 |
| `items` | `DescriptionsItemOption[]` | `[]` | 数据驱动条目数组 |
| `column` | `number` | `1` | 每行列数（1 ~ 4） |
| `direction` | `'horizontal' \| 'vertical'` | `'horizontal'` | 标签与值排布方向 |
| `border` / `card` / `colon` | `boolean` | `false` / `true` / `false` | 表格全边框、卡片外框与冒号 |
| `size` | `'small' \| 'medium' \| 'large'` | `'medium'` | 密度档位 |
| `labelWidth` / `labelAlign` / `contentAlign` | `number \| string` / `'left' \| 'center' \| 'right'` | `''` / `'left'` / `'left'` | 标签宽度与水平对齐 |

`vp-descriptions-item` 属性：`label`、`value`、`span`（默认 1）、`labelWidth`、`labelAlign`、`contentAlign`。插槽：`default`、`title`、`extra`、`label`、`value`。

### vp-signature 手写签名

零外部依赖的跨端 Canvas 2D 手写电子签名组件，支持二次贝塞尔平滑曲线与速度感应笔锋、多步撤销/重做、透明底与矢量去白边自动裁剪、防伪水印及横签模式自动 270° 旋正。

| 属性 | 类型 | 默认 | 说明 |
| --- | --- | --- | --- |
| `width` / `height` | `number \| string` | `'100%'` / `''` | 整体宽与画布高（留空时常规 `220px`，横签 `420px`） |
| `penColor` / `lineWidth` | `string` / `number` | `'#111827'` / `3` | 画笔颜色与基础粗细（`1 ~ 24px`） |
| `pressure` / `minWidth` / `maxWidth` | `boolean` / `number` | `true` / `0` / `0` | 速度感应动态笔锋与线宽上下限 |
| `backgroundColor` / `exportBackgroundColor` | `string` | `'#ffffff'` / `''` | 展示与导出背景色（支持 `'transparent'`） |
| `exportType` / `exportQuality` | `'png' \| 'jpeg'` / `number` | `'png'` / `1` | 导出格式与质量 |
| `exportTrim` / `trimPadding` | `boolean` / `number` | `false` / `12` | 基于矢量包围盒自动去白边裁剪与四周留白 |
| `landscape` / `exportRotate` | `boolean` / `0\|90\|180\|270` | `false` / 自动 | 横签模式（工具栏侧置旋转 90°，默认导出 270° 旋正） |
| `guideLine` / `placeholder` | `'none'\|'baseline'\|'grid'` / `string` | `'baseline'` / `''` | 书写参考线与空白引导提示（不写入导出图） |
| `watermark` / `watermarkColor` / `exportWatermark` | `string` / `string` / `boolean` | `''` / `'rgba(15, 23, 42, 0.08)'` / `false` | 斜向平铺防伪水印与是否随导出写入 |
| `showToolbar` / `showPenPicker` | `boolean` | `true` / `false` | 操作栏与画笔颜色/粗细切换条显隐 |
| `penColors` / `penWidths` | `string[]` / `number[]` | 4 色 / `[2, 3.5, 6]` | 快捷色板与粗细档位 |
| `bordered` / `disabled` / `readonly` / `maxHistory` | `boolean` / `number` | `true`/`false`/`false`/`50` | 外框、禁用、只读与最大撤销深度 |

事件：`ready`、`start`、`drawing`、`end`、`change`、`undo`、`redo`、`clear`、`confirm`、`empty`、`error`。插槽：`placeholder`、`toolbar`。方法：`undo()`、`redo()`、`clear()`、`isEmpty()`、`redraw()`、`getStrokes()`、`setStrokes(strokes)`、`setPenColor(color)`、`setLineWidth(width)`、`toDataURL(opts?)`、`toTempFilePath(opts?)`、`save(fileName?, opts?)`、`confirm(opts?)`。

## vp-watermark

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `content` | `string \| string[]` | `''` | 水印文字（支持 `\n` 换行或字符串数组多行） |
| `image` | `string` | `''` | 图片水印地址（可与 `content` 组合为图文混排） |
| `imageWidth` / `imageHeight` | `number` | `0` | 图片绘制宽高（px）；`<= 0` 按比例自动适配 |
| `width` / `height` | `number` | `120` / `64` | 单个水印内容区宽高（px） |
| `gapX` / `gapY` | `number` | `60` | 水印水平 / 垂直间距（px） |
| `offsetX` / `offsetY` | `number` | `0` | 水印起始偏移（px） |
| `rotate` | `number` | `-22` | 旋转角度（deg，`-180 ~ 180`） |
| `stagger` | `boolean` | `true` | 奇偶行错位砖墙交错排布 |
| `opacity` | `number` | `1` | 整体不透明度（`0 ~ 1`） |
| `color` | `string` | `''` | 文字色；留空随浅/深色主题自适应 |
| `fontSize` / `lineHeight` | `number` | `14` / `0` | 字号（px）与行高（`<= 0` 自动 `1.45×`） |
| `fontWeight` / `fontStyle` / `fontFamily` | `string \| number` | `'normal'` / `'normal'` / `'sans-serif'` | 字重 / 斜体 / 字体族 |
| `textAlign` | `'left' \| 'center' \| 'right'` | `'center'` | 多行文字对齐 |
| `imageTextGap` | `number` | `6` | 图文垂直间距（px） |
| `grayscale` | `boolean` | `false` | 图片水印灰度去色（Web / 微信小程序生效） |
| `fullPage` | `boolean` | `true` | `true` 整页视口覆盖（`fixed`）；`false` 局部包裹默认插槽（`absolute`） |
| `zIndex` | `number` | `880` | 遮罩层层级 |
| `visible` | `boolean` | `true` | 受控显隐 |
| `monitor` | `boolean` | `true` | Web 端 `MutationObserver` 防篡改自动重建 |
| `customClass` | `string` | `''` | 根节点外部样式类 |

事件：`ready`、`tamper`、`error`。插槽：`default`。方法：`refresh()`、`getDataURL()`。

## vp-image-cropper

零依赖跨端图片裁剪组件，支持全屏弹窗与内嵌面板双形态、矩形/圆形透明裁切、多比例预设、8 向拖拽缩放与松手自动回中、双指/滚轮焦点缩放、90° 旋转、`-45°~+45°` 自由微调刻尺及镜像翻转导出。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | `boolean` | `false` | 弹窗模式控制显隐 |
| `src` | `string` | `''` | 待裁剪图片地址 |
| `popup` / `height` | `boolean` / `number \| string` | `true` / `'460px'` | 全屏弹窗模式与内嵌面板高度 |
| `shape` / `aspectRatio` | `'rect' \| 'circle'` / `number` | `'rect'` / `0` | 裁剪形状与固定宽高比（`circle` 强制 `1:1`，`<= 0` 为自由比例） |
| `aspectRatios` | `CropperAspectPresetInput[]` | `[]` | 快捷比例预设（`'free'`/`'1:1'`/`'4:3'`/`'3:4'`/`'16:9'`/`'9:16'`/`'3:2'`/`'2:3'`/`'circle'` 或自定义对象） |
| `resizable` / `autoCenter` / `autoCover` | `boolean` | `true` | 8 向手柄缩放、松手等比回中、无黑边覆盖边界约束 |
| `minScale` / `maxScale` / `doubleTapZoom` | `number` / `boolean` | `1` / `5` / `true` | 缩放上下限与双击缩放 |
| `rotatable` / `showAngleSlider` / `flippable` / `showReset` / `showChooseImage` | `boolean` | `true`/`false`/`true`/`true`/`false` | 工具栏功能与 `-45°~+45°` 微调刻尺开关 |
| `gridLines` / `showSizeBadge` | `'always'\|'dragging'\|'none'` / `boolean` | `'always'` / `true` | 九宫格参考线与顶栏实时输出分辨率胶囊 |
| `outputWidth` / `outputHeight` / `maxOutputSize` | `number` | `0` / `0` / `2048` | 指定输出分辨率或最大单边像素限制 |
| `exportType` / `exportQuality` / `backgroundColor` / `roundOutput` | `'png'\|'jpeg'` / `number` / `string` / `boolean` | `'png'` / `0.92` / `'transparent'` / `true` | 导出格式、质量、背景色（JPEG 自动补白底）与 PNG 透明正圆裁切 |
| `maskColor` / `minCropSize` / `padding` / `zIndex` | `string` / `number` | `'rgba(0,0,0,0.62)'` / `80` / `24` / `9540` | 遮罩色、最小框边长、安全内边距与弹窗层级 |
| `showToolbar` / `closeOnConfirm` / `closeOnCancel` / `closeOnEsc` | `boolean` | `true` | 底部工具栏与弹窗关闭控制 |
| `title` / `cancelText` / `confirmText` / `customClass` | `string` | `''` | 文案覆写与外部样式类 |

事件：`update:modelValue`、`ready`、`change`、`confirm`、`cancel`、`choose-image`、`error`。插槽：`header({ scope })`、`footer({ scope })`。方法：`crop(opts?)`、`rotateLeft()`、`rotateRight()`、`setFineRotate(deg)`、`flipX()`、`flipY()`、`zoomIn(step?)`、`zoomOut(step?)`、`setAspectRatio(ratio, shape?)`、`reset()`、`chooseImage()`、`getCropData()`。

## vp-transition

跨端过渡动画容器，内置 12 种预设与数组自由组合，支持入/退场差异化时长与错峰延迟、缓动曲线、变换原点、自定义过渡类名、首屏 `appear`、懒渲染与关闭销毁及高频切换中途无缝打断。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `show` | `boolean` | `false` | 是否展示内容并触发进出场过渡 |
| `name` | `TransitionName \| TransitionName[]` | `'fade'` | 预设（`fade` / `fade-up` / `fade-down` / `fade-left` / `fade-right` / `slide-up` / `slide-down` / `slide-left` / `slide-right` / `zoom` / `zoom-out` / `bounce`）、数组组合或 `'custom'` |
| `duration` / `delay` | `number \| { enter?: number; leave?: number }` | `220` / `0` | 过渡时长与延迟（ms），传 `0` 禁用动画 |
| `timingFunction` | `string \| { enter?: string; leave?: string }` | `''` | 缓动曲线（留空使用默认，`bounce` 入场默认弹性曲线）；支持 `ease`/`linear`/`spring`/`snappy` 与 `cubic-bezier(...)` |
| `distance` / `origin` | `number \| string` / `string` | `20` / `''` | `fade-*` 微移距离（px/rpx/%）与 `transform-origin` 基点 |
| `appear` / `lazyRender` / `destroyOnClose` | `boolean` | `false` / `true` / `false` | 首屏入场 / 初始懒挂载 / 退场后销毁插槽内容 |
| `customClass` / `customStyle` | `string` | `''` | 根节点外部样式类与附加内联样式 |
| `enterClass` / `enterActiveClass` / `enterToClass` | `string` | `''` | 入场起始帧 / 过程 / 目标态外部类名 |
| `leaveClass` / `leaveActiveClass` / `leaveToClass` | `string` | `''` | 退场起始帧 / 过程 / 目标态外部类名 |

事件：`before-enter`、`enter`、`after-enter`、`before-leave`、`leave`、`after-leave`、`mounted-change(mounted)`、`click`。插槽：`default({ mounted, phase, display })`。方法：`getPhase()`。微信小程序如需严格懒挂载与关闭销毁，可在父模板子节点结合 `@mounted-change` + `v-if` 使用。

## vp-plate-keyboard

中国大陆机动车辆号牌专用虚拟键盘（GA 36-2018），支持 31 省简称对称键位、普通 7 位/特种 7 位与新能源 8 位切换、按位防误触禁用（自动屏蔽 `I` / `O`）、自动省↔字母切页、内置可点选改字的实时槽位预览栏与国标合法性校验。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` / `v-model:show` | `string` / `boolean` | `''` / `false` | 车牌号字符串（自动转大写去空格中点）与键盘显隐 |
| `v-model:newEnergy` | `boolean \| null` | `null` | 是否启用 8 位新能源模式；`null` 为非受控自适应，传入布尔值时受控同步 |
| `allowNewEnergy` / `allowSpecial` | `boolean` | `true` / `true` | 允许 8 位新能源车牌 / 允许普通 7 位末位特种字（`港澳学警挂领使`） |
| `smartDisabled` | `boolean` | `true` | 按光标位防误触禁用（第 1 位仅省、第 2 位仅字母、屏蔽 `I`/`O`、特种字仅限 7 位末位）；非标/园区号牌可设为 `false` |
| `showHeader` / `showPlateBar` | `boolean` | `true` / `true` | 顶栏与内置实时车牌槽位预览栏显隐 |
| `title` / `confirmText` / `deleteButtonText` | `string` | `''` | 自定义标题、确认文案与删除键文案（留空跟随语言包/图标） |
| `showConfirm` / `showClear` / `confirmColor` | `boolean` / `string` | `true` / `true` / `''` | 确认/清空按钮显隐与确认按钮自定义背景色 |
| `confirmDisabled` / `requireValid` | `boolean` | `false` / `false` | 手动禁用确认 / 未满足完整合法国标号牌格式时自动禁用确认 |
| `closeOnConfirm` / `autoFinish` | `boolean` | `true` / `true` | 确认后自动收起 / 输满目标位数自动派发 `finish` |
| `mask` / `maskClosable` / `vibrate` | `boolean` | `false` / `true` / `false` | 半透明遮罩、点击遮罩关闭与按键轻震动 |
| `safeAreaInsetBottom` / `zIndex` / `customClass` | `boolean` / `number` / `string` | `true` / `9250` / `''` | 底部安全区适配、层级（高于 `vp-popup` 9200、低于 `vp-modal` 9300）与外部样式类 |

事件：`input(key)`、`delete`、`clear`、`change(value)`、`finish(value, detail)`、`confirm(value, detail)`、`tab-change(tab)`、`cursor-change(cursor)`、`show`、`hide`、`close`。插槽：`header-left`、`title`、`header-right`。方法：`open()`、`close()`、`clear()`、`switchTab(tab)`、`focusSlot(index)`、`validate()`。

## vp-waterfall

跨端多列瀑布流布局容器，支持 `1 ~ 6` 列与 `minColumnWidth` 响应式自适应列数、`auto` / `measure` / `order` 三种排布模式、分页追加不跳列、原位更新与单项删除保序、默认内置图文卡片、首屏多列骨架占位与 `loadStatus` 底部加载状态条集成。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `list` | `any[]` | `[]` | 瀑布流数据源数组 |
| `columns` / `minColumnWidth` / `maxColumns` | `number` / `number \| string` / `number` | `2` / `0` / `6` | 固定列数（`1~6`）；设置 `minColumnWidth > 0` 时按容器宽度自动派生列数（上限 `maxColumns`） |
| `columnGap` / `rowGap` / `padding` | `number \| string` / `number \| string \| [v, h]` | `10` / `10` / `0` | 列间距、同列卡片垂直间距与外容器内边距 |
| `mode` | `'auto' \| 'measure' \| 'order'` | `'auto'` | `auto` 智能最短列（有尺寸/估值时同步秒排，无提示回退实测）、`measure` 始终实测列高、`order` 顺序轮询 |
| `itemKey` | `string \| ((item, index) => string \| number)` | `'id'` | 唯一键字段名（支持点路径）或提取函数 |
| `widthKey` / `heightKey` / `aspectRatioKey` | `string` | `'width'` / `'height'` / `'aspectRatio'` | 媒体尺寸与宽高比元数据字段名 |
| `extraHeight` / `minImageHeight` / `maxImageHeight` | `number` | `0` / `0` / `0` | 按比例估算总高时叠加的附加区域高度及媒体高度上下限钳制（px） |
| `estimateHeight` | `(item, index, columnWidth) => number \| null \| undefined` | — | 自定义高度估算函数（`auto` 模式下优先采用） |
| `addTime` | `number` | `30` | 实测列高模式下逐项插入的节流等待时长（`0~500` ms） |
| `imageKey` / `titleKey` / `descKey` / `imageMode` | `string` | `'image'` / `'title'` / `'desc'` / `''` | 未传 `#default` 插槽时的默认内置卡片字段映射与图片裁剪模式 |
| `cardRadius` / `cardBorder` / `cardShadow` / `clickable` | `number \| string` / `boolean` | `12` / `true` / `false` / `true` | 默认内置卡片圆角、细描边、轻阴影与点击反馈 |
| `loading` / `skeletonCount` / `showEmpty` / `emptyText` / `loadingText` | `boolean` / `number` / `string` | `false` / `6` / `true` / `''` / `''` | 首屏多列骨架占位与空态控制 |
| `loadStatus` / `safeAreaInsetBottom` | `'' \| 'loadmore' \| 'loading' \| 'nomore' \| 'error'` / `boolean` | `''` / `false` | 底部集成 `vp-load-more` 状态条与全面屏安全区占位 |
| `customClass` / `customColumnClass` / `customItemClass` | `string` | `''` | 根节点、单列容器与单项包裹容器外部样式类 |

事件：`item-click({ item, index, column, columnIndex, key })`、`layout-complete({ columnCount, columnWidth, columnHeights, totalCount })`、`column-change(columnCount)`、`load-more`、`retry`。插槽：`default({ item, index, column, columnIndex, columnWidth, imageHeight, itemKey })`、`header`、`footer`、`empty`、`loading`。方法：`relayout()`、`clear()`、`remove(key)`、`measure()`、`getColumns()`、`getColumnHeights()`。
