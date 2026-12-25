---
pageClass: has-phone-preview
---

# NoticeBar 通告栏

用于循环播放系统通知、活动公告与风险预警的提示栏组件，支持五档语义主题色、横向自适应跑马灯（原地暂停/恢复与可调速率延迟）、多行折行、多条纵向无缝轮播、可关闭与链接跳转模式及自定义前后插槽。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="notice-bar" title="NoticeBar 通告栏" />

## 基础用法

默认开启自适应横向滚动（`scrollable="auto"`）：当文案超出容器宽度时自动跑马灯循环播放，未超宽时保持静止展示。

```html
<vp-notice-bar
  text="欢迎使用 vapor-ui 蒸汽模式组件库，vp-notice-bar 支持横向跑马灯、多行折行、多条纵向无缝轮播与原地暂停恢复。"
  round
/>
<vp-notice-bar text="短文案未超宽时保持静止展示" round />
```

## 五档语义配色与描边

通过 `type` 切换 `warning`（默认）/ `primary` / `success` / `danger` / `info` 五档语义配色，支持 `round` 圆角与 `bordered` 柔和描边，自动适配深浅色模式：

```html
<vp-notice-bar type="warning" round bordered text="系统将于今晚 23:00 进行例行维护。" />
<vp-notice-bar type="primary" left-icon="info-circle" round bordered text="新版本已发布，支持跨端深浅色无缝切换。" />
<vp-notice-bar type="success" left-icon="check-circle" round bordered text="服务集群运行状态良好。" />
<vp-notice-bar type="danger" left-icon="warning-circle" round bordered text="检测到异常登录尝试，请及时核对安全设置。" />
<vp-notice-bar type="info" left-icon="bell" round bordered text="周报提交截止时间为每周五 18:00。" />
```

## 交互模式：可关闭与链接跳转

设置 `mode="closeable"` 展示关闭按钮（支持 `v-model:show` 受控与 `@close` 事件）；设置 `mode="link"` 展示右侧箭头与点击按压反馈：

```html
<vp-notice-bar
  v-model:show="visible"
  mode="closeable"
  type="primary"
  round
  text="点击右侧关闭图标可隐藏此通告栏。"
  @close="onClose"
/>

<vp-notice-bar
  mode="link"
  type="warning"
  round
  text="点击查看新版组件库升级指南"
  @click="onJump"
/>
```

## 多行折行与单行省略

- 开启 `wrapable` 自动关闭横向滚动并以多行折行完整展示，同时左侧图标与首行文字保持居中对齐；
- 设置 `:scrollable="false"` 可关闭滚动并以单行省略显示。

```html
<vp-notice-bar wrapable round text="较长的静态公告文本将按多行折行完整展示……" />
<vp-notice-bar :scrollable="false" round type="info" text="超出宽度的文本将自动截断并显示省略号……" />
```

## 速率、原地暂停与重置控制

通过 `speed`（px/s）与 `delay`（首轮停留毫秒）控制横向滚动节奏；通过 `paused` 属性或实例方法 `pause()` / `play()` / `reset()` 实现原地暂停、无缝续播与重置定位：

```html
<vp-notice-bar
  ref="noticeRef"
  :paused="isPaused"
  :speed="85"
  :delay="300"
  scrollable
  round
  text="支持随时原地暂停、从当前位置无缝续播与一键重置。"
  @replay="onReplay"
/>
```

## 纵向多条无缝轮播

将 `direction` 设为 `vertical` 并向 `text` 传入字符串数组，即可自动向上无缝轮播；配合 `#left-icon` 与 `#item` 作用域插槽可自由定制热点标签与单条排版：

```html
<vp-notice-bar
  direction="vertical"
  mode="link"
  type="primary"
  round
  :interval="2600"
  :text="notices"
  @click="onVerticalClick"
  @change="onVerticalChange"
/>

<vp-notice-bar
  direction="vertical"
  type="warning"
  round
  bordered
  left-icon=""
  :text="hotNotices"
>
  <template #left-icon>
    <vp-tag type="danger" size="mini" :plain="false" round>热点</vp-tag>
  </template>
  <template #item="{ item, index }">
    <text class="hot-text" :max-lines="1">{{ index + 1 }}. {{ item }}</text>
  </template>
</vp-notice-bar>
```

## 自定义颜色、渐变与插槽

`bg-color` 支持纯色与三参数 `linear-gradient`，`radius="999px"` 可呈现胶囊形态，`#right-icon` 可嵌入自定义操作按钮：

```html
<vp-notice-bar
  bg-color="linear-gradient(to right, #1d4ed8, #2563eb)"
  color="#ffffff"
  radius="999px"
  left-icon="bell-fill"
  text="渐变胶囊通告栏跨端兼容 Web / 微信小程序 / App"
>
  <template #right-icon>
    <text class="more-btn" @click.stop="onMore">详情</text>
  </template>
</vp-notice-bar>
```

## 属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `text` | `string \| string[]` | `''` | 通告内容；支持单条字符串或字符串数组（横向按 `separator` 拼接，纵向逐条轮播） |
| `type` | `'warning' \| 'primary' \| 'success' \| 'danger' \| 'info'` | `'warning'` | 语义主题配色 |
| `direction` | `'horizontal' \| 'vertical'` | `'horizontal'` | 滚动方向：横向跑马灯 / 纵向多条轮播 |
| `scrollable` | `boolean \| 'auto'` | `'auto'` | 滚动策略：`auto` 自适应溢出/多条滚动、`true` 强制滚动、`false` 禁用滚动 |
| `wrapable` | `boolean` | `false` | 是否开启多行折行（仅横向且未强制 `scrollable=true` 时生效） |
| `paused` | `boolean` | `false` | 是否暂停滚动或轮播（恢复时原地无缝继续） |
| `speed` | `number` | `60` | 横向跑马灯速率（单位 `px/s`，有效范围 `10`–`1000`） |
| `delay` | `number` | `1000` | 横向首轮开始滚动前的停留延迟（单位 `ms`，`0` 为立即滚动） |
| `interval` | `number` | `3000` | 纵向轮播切换间隔（单位 `ms`，最小 `500`） |
| `duration` | `number` | `360` | 纵向单次切换过渡时长（单位 `ms`） |
| `separator` | `string` | `'   '` | 横向模式下 `text` 传入数组时的条目分隔符 |
| `leftIcon` | `string` | `'sound'` | 左侧内置图标名（取自 `vp-icon`），传空串隐藏 |
| `leftIconSize` | `number \| string` | `16` | 左侧图标尺寸，数字按 px 处理 |
| `mode` | `'' \| 'closeable' \| 'link'` | `''` | 右侧内置动作模式：无 / 关闭按钮 / 链接箭头 |
| `rightIcon` | `string` | `''` | 自定义右侧图标名（优先级高于 `mode` 默认图标） |
| `rightIconSize` | `number \| string` | `16` | 右侧图标尺寸，数字按 px 处理 |
| `show` | `boolean` | `true` | 是否显示通告栏，支持 `v-model:show` 双向绑定 |
| `round` | `boolean` | `false` | 是否圆角卡片样式（8px 圆角） |
| `bordered` | `boolean` | `false` | 是否显示 1px 柔和语义描边 |
| `radius` | `number \| string` | `''` | 自定义圆角（覆盖 `round` 默认圆角），数字按 px 处理 |
| `color` | `string` | `''` | 自定义文字与默认图标颜色（优先级高于 `type`） |
| `bgColor` | `string` | `''` | 自定义背景色或三参数线性渐变（优先级高于 `type`） |
| `fontSize` | `number \| string` | `''` | 自定义文字字号，数字按 px 处理（默认 14px） |
| `customClass` | `string` | `''` | 根节点样式类 |
| `customTextClass` | `string` | `''` | 文字节点样式类 |

## 事件

| 事件 | 回调参数 | 说明 |
| --- | --- | --- |
| `click` | `(event: UniPointerEvent, index: number)` | 点击通告栏主体触发；纵向轮播回传当前展示项索引，横向恒为 `0` |
| `close` | `(event: UniPointerEvent)` | `mode="closeable"` 点击关闭按钮时触发 |
| `right-click` | `(event: UniPointerEvent)` | 点击非关闭态右侧图标或操作区时触发 |
| `update:show` | `(visible: boolean)` | 关闭后更新 `v-model:show` |
| `change` | `(index: number, text: string)` | 纵向轮播切换至新条目时触发 |
| `replay` | `()` | 横向跑马灯每完成一轮并重新开始下一轮时触发 |

## 插槽

| 插槽 | 作用域参数 | 说明 |
| --- | --- | --- |
| `default` | `{ text, direction }` | 自定义横向通告内容区 |
| `left-icon` | `{ type }` | 自定义左侧图标/前缀区域 |
| `right-icon` | `{ type, mode }` | 自定义右侧图标/操作区域 |
| `item` | `{ item, index }` | 自定义纵向轮播单条内容 |

## 方法

通过 `ref`（类型 `NoticeBarInstance`）调用：

| 方法 | 说明 |
| --- | --- |
| `reset()` | 重置滚动位置并重新测量容器与内容宽度（组件从隐藏容器切换可见时可主动调用） |
| `pause()` | 暂停当前滚动或纵向轮播 |
| `play()` | 恢复当前滚动或纵向轮播 |

## CSS 变量

| 变量 | 说明 |
| --- | --- |
| `--vp-notice-bar-{type}-bg` / `--vp-notice-bar-{type}-bg-dark` | 语义背景色 |
| `--vp-notice-bar-{type}-border` / `--vp-notice-bar-{type}-border-dark` | 语义描边色（`bordered` 开启时生效） |
| `--vp-notice-bar-{type}-text` / `--vp-notice-bar-{type}-text-dark` | 语义文字颜色 |

其中 `{type}` 取值为 `warning` / `primary` / `success` / `danger` / `info`。
