---
pageClass: has-phone-preview
---

# Alert 警告提示

嵌入页面内容流内的静态语义提示框，适用于表单规则说明、审核驳回原因、风险告警与顶部状态横幅；支持 `info` / `primary` / `success` / `warning` / `danger` 五档语义配色、`soft` / `solid` / `outline` 三种外观变体、标题与多行描述、通栏 `banner` 形态、右侧快捷操作按钮及可关闭控制。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="alert" title="Alert 警告提示" />

## 基础用法

```html
<vp-alert type="info" title="系统将在每日凌晨自动备份。" />
<vp-alert type="primary" title="已支持多端深浅色自适应。" />
<vp-alert type="success" title="实名认证已通过。" />
<vp-alert type="warning" title="会员权益将于 3 天后到期。" />
<vp-alert type="danger" title="检测到异常登录，请修改密码。" />
```

## 多行描述、操作按钮与可关闭

```html
<vp-alert
  v-model:show="visible"
  type="warning"
  title="实名资料审核驳回"
  description="营业执照扫描件边缘不完整，请重新拍摄清晰照片后提交。"
  action-text="去修改"
  closable
  @action="onEdit"
  @close="onClose"
/>
```

## 外观变体与通栏横幅

```html
<!-- 实心强调 -->
<vp-alert type="primary" variant="solid" title="实心高强调提示" closable />

<!-- 描边卡片 -->
<vp-alert type="danger" variant="outline" title="描边卡片提示" description="层次清晰克制。" />

<!-- 顶部通栏横幅 -->
<vp-alert type="warning" banner title="当前处于演示环境，数据不会真实入库。" />
```

## API

### Props

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `show` (`v-model:show`) | `boolean` | `true` | 是否显示 |
| `type` | `'info' \| 'primary' \| 'success' \| 'warning' \| 'danger' \| 'error'` | `'info'` | 语义类型（`error` 自动归一化为 `danger`） |
| `variant` | `'soft' \| 'solid' \| 'outline'` | `'soft'` | 外观变体：柔和浅底 / 实心强调 / 描边卡片 |
| `title` | `string` | `''` | 主标题文案 |
| `description` | `string` | `''` | 辅助详细描述（支持多行） |
| `showIcon` | `boolean` | `true` | 是否展示左侧语义图标 |
| `icon` | `string` | `''` | 自定义左侧图标名（留空按 `type` 自动匹配） |
| `closable` | `boolean` | `false` | 是否显示关闭按钮 |
| `closeText` | `string` | `''` | 自定义关闭文字按钮（传入后替代默认叉号图标） |
| `center` | `boolean` | `false` | 是否居中排布内容 |
| `round` | `boolean` | `true` | 是否启用圆角卡片外观 |
| `bordered` | `boolean` | `true` | `soft` 变体下是否显示语义细描边 |
| `banner` | `boolean` | `false` | 通栏横幅模式（去圆角与左右边框） |
| `actionText` | `string` | `''` | 右侧快捷操作文字按钮 |
| `customClass` | `string` | `''` | 根节点外部样式类 |

### Events

| 事件 | 参数 | 说明 |
| --- | --- | --- |
| `update:show` | `visible: boolean` | 关闭时同步显隐状态 |
| `close` | — | 点击关闭按钮时触发 |
| `action` | — | 点击右侧快捷操作按钮时触发 |
| `click` | `event: UniPointerEvent` | 点击警告框整体时触发 |

### Slots

| 插槽 | 说明 |
| --- | --- |
| `default` | 自定义描述内容区域 |
| `icon` | 自定义左侧图标 |
| `title` | 自定义标题区域 |
| `action` | 自定义右侧操作区 |
| `close` | 自定义关闭按钮 |

## 样式定制

| CSS 变量 | 说明 |
| --- | --- |
| `--vp-alert-{type}-bg` / `--vp-alert-{type}-bg-dark` | `soft` 变体各语义背景色 |
| `--vp-alert-{type}-border` / `--vp-alert-{type}-border-dark` | `soft` 变体各语义描边色 |
| `--vp-alert-{type}-text` / `--vp-alert-{type}-text-dark` | 各语义标题与操作文字色 |
| `--vp-alert-{type}-solid-bg` / `--vp-alert-{type}-solid-bg-dark` | `solid` 变体实心底色 |
| `--vp-alert-solid-text` / `--vp-alert-solid-text-dark` | `solid` 变体反色文字 |
| `--vp-alert-outline-bg` / `--vp-alert-outline-bg-dark` | `outline` 变体卡片底色 |
| `--vp-alert-desc-color` / `--vp-alert-desc-color-dark` | 辅助描述文字颜色 |
