---
pageClass: has-phone-preview
---

# Collapse 折叠面板

将一组内容收纳在可展开 / 收起的折叠区域中：由 `vp-collapse`（容器）与 `vp-collapse-item`（面板项）配合使用，也支持 `vp-collapse-item` 脱离容器独立使用；支持多开与手风琴模式、`default` / `inset` / `card` 三种外观、左右箭头位置、异步 `beforeToggle` 拦截、懒渲染、嵌套折叠与 `toggleAll` 批量控制。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="collapse" title="Collapse 折叠面板" />

## 基础用法

默认支持同时展开多个面板，通过 `v-model` 绑定当前展开项的 `name` 数组（严格区分数字 `0` 与字符串 `'0'`）。不传 `v-model` 时进入非受控模式，可配合 `default-value` 设置默认展开项：

```html
<vp-collapse v-model="activeNames" @item-toggle="onItemToggle">
	<vp-collapse-item name="1" title="什么是蒸汽模式？">
		<text>视图层编译为字节码或机器码，逻辑层运行在标准 JS 引擎上。</text>
	</vp-collapse-item>
	<vp-collapse-item name="2" title="平滑过渡与动态内容">
		<text>按实测高度平滑展开与收起，内容与容器同步展现，展开后自动回写 height: auto。</text>
	</vp-collapse-item>
</vp-collapse>
```

## 手风琴模式

开启 `accordion` 后每次最多展开一个面板，`v-model` 绑定单个 `string | number`（全部收起时为空字符串 `''`）：

```html
<vp-collapse v-model="activeName" accordion>
	<vp-collapse-item name="step1" title="1. 导入组件库" value="推荐">
		<text>通过 easycom 自动注册，无需手动 import。</text>
	</vp-collapse-item>
	<vp-collapse-item name="step2" title="2. 配置深色模式">
		<text>开启 defaultAppTheme 与 darkmode 后自动联动。</text>
	</vp-collapse-item>
</vp-collapse>
```

## 外观变体与头部信息

`variant` 提供三种视觉风格：
- `default`（默认）：通栏连续列表，自动隐藏最后一项底部多余分隔线；
- `inset`：内嵌圆角分组容器；
- `card`：独立圆角分块卡片，非首项自动补充卡片间距。

`vp-collapse-item` 支持配置 `icon`、`icon-color`、`label`（二级说明）与 `value`（右侧辅助文案）：

```html
<vp-collapse v-model="activeNames" variant="inset">
	<vp-collapse-item
		name="security"
		icon="safetycertificate"
		icon-color="#2563eb"
		title="账号与安全"
		label="密码、双因素认证与设备管理"
		value="已保护"
	>
		<text>建议开启登录设备提醒。</text>
	</vp-collapse-item>
</vp-collapse>

<vp-collapse v-model="cardNames" variant="card">
	<vp-collapse-item name="c1" icon="file-text" title="物流信息" value="运输中">
		<text>预计明日 18:00 前送达。</text>
	</vp-collapse-item>
</vp-collapse>
```

## 箭头位置、禁用与只读

- `arrow-position="left"`：将折叠箭头移至标题左侧（展开时顺时针旋转 90°）；
- `disabled`：整体置灰并阻断点击（支持设置在容器或单项上）；
- `readonly`：保留正常外观配色，禁止手动点击切换，但仍可受外部 `v-model` 或实例方法控制；
- `:show-arrow="false"`：隐藏折叠箭头（可按容器或单项分别控制）。

```html
<vp-collapse v-model="activeNames" variant="inset" arrow-position="left">
	<vp-collapse-item name="a" title="正常项">内容</vp-collapse-item>
	<vp-collapse-item name="b" title="禁用项" disabled>内容</vp-collapse-item>
	<vp-collapse-item name="c" title="只读项" readonly>内容</vp-collapse-item>
	<vp-collapse-item name="d" title="隐藏箭头" :show-arrow="false">内容</vp-collapse-item>
</vp-collapse>
```

## 批量控制与实例方法

通过模板 `ref` 可调用 `toggleAll`、`open`、`close`、`toggle` 与 `getActiveNames`。`toggleAll` 默认开启 `skipDisabled: true`，会保护禁用项维持原有展开状态：

```html
<vp-collapse ref="collapseRef" v-model="activeNames">
	<vp-collapse-item name="m1" title="模块 A">内容 A</vp-collapse-item>
	<vp-collapse-item name="m2" title="模块 B" disabled>内容 B</vp-collapse-item>
	<vp-collapse-item name="m3" title="模块 C">内容 C</vp-collapse-item>
</vp-collapse>
```

```ts
collapseRef.value?.toggleAll(true)  // 全部展开（跳过禁用项）
collapseRef.value?.toggleAll(false) // 全部收起（跳过禁用项）
collapseRef.value?.toggleAll()      // 自动反选
collapseRef.value?.toggleAll({ expanded: false, skipDisabled: false }) // 强制全部收起
```

## 异步切换拦截（beforeToggle）

传入 `before-toggle` 钩子可在面板展开 / 收起前执行同步或异步校验（返回 `false` 或 rejected Promise 时取消本次切换），内置并发防重入锁：

```html
<vp-collapse v-model="activeNames" :before-toggle="onBeforeToggle">
	<vp-collapse-item name="private" title="敏感配置">机密内容</vp-collapse-item>
</vp-collapse>
```

```ts
function onBeforeToggle({ name, expanded }) {
	if (name == 'private' && expanded) {
		return checkPermission() // 返回 boolean 或 Promise<boolean>
	}
	return true
}
```

## 自定义插槽与嵌套使用

`vp-collapse-item` 提供 `default`、`title`、`label`、`value`、`icon`、`arrow` 六个作用域插槽，并支持在面板内容中直接嵌套子级 `vp-collapse`（各层 `provide` 上下文天然隔离）：

```html
<vp-collapse v-model="activeNames" variant="card">
	<vp-collapse-item name="custom">
		<template #title="{ expanded }">
			<text>{{ expanded ? '已展开' : '点击查看' }}</text>
		</template>
		<template #arrow="{ expanded }">
			<text>{{ expanded ? '收起' : '展开' }}</text>
		</template>
		<text>面板正文内容</text>
	</vp-collapse-item>
</vp-collapse>
```

## 独立使用 `vp-collapse-item`

不需要成组管理时，可单独渲染一个 `vp-collapse-item`，支持 `v-model:open` 受控或 `default-open` 非受控：

```html
<vp-collapse-item v-model:open="showDetail" title="高级选项">
	<text>展开后展示的补充设置项</text>
</vp-collapse-item>
```

## vp-collapse 属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | `string \| number \| (string \| number)[] \| null` | `undefined` | 当前展开面板的 `name`；多开模式为数组，手风琴模式为单值（全收起为空串 `''`）；未传时走非受控模式 |
| `defaultValue` | `string \| number \| (string \| number)[] \| null` | `null` | 非受控模式下默认展开的面板标识 |
| `accordion` | `boolean` | `false` | 是否开启手风琴模式（每次最多展开一项） |
| `border` | `boolean` | `true` | 是否显示外边框与项间分隔线 |
| `variant` | `'default' \| 'inset' \| 'card'` | `'default'` | 外观变体：通栏连续 / 内嵌圆角分组 / 独立分块卡片 |
| `disabled` | `boolean` | `false` | 是否禁用全部面板项 |
| `arrowPosition` | `'right' \| 'left'` | `'right'` | 折叠箭头所在位置 |
| `showArrow` | `boolean` | `true` | 是否显示折叠箭头图标（子项可单独覆盖） |
| `animated` | `boolean` | `true` | 是否开启平滑高度拉帘过渡与同步箭头旋转动效 |
| `lazyRender` | `boolean` | `true` | 是否懒渲染内容区（首次展开前不挂载插槽，展开后保持挂载） |
| `destroyOnClose` | `boolean` | `false` | 收起面板时是否卸载内容区插槽 |
| `beforeToggle` | `(payload: CollapseTogglePayload) => boolean \| Promise<boolean>` | `null` | 展开 / 收起前拦截钩子，返回 `false` 取消本次切换 |
| `customClass` | `string` | `''` | 容器根节点样式类 |

## vp-collapse 事件

| 事件 | 说明 | 参数 |
| --- | --- | --- |
| `change` | 展开面板集合变化时触发 | `value: CollapseName \| CollapseName[]` |
| `item-toggle` | 单个面板展开或收起完成时触发 | `{ name, expanded, activeNames }` |

## vp-collapse 方法

通过模板 `ref` 调用：

| 方法名 | 参数 | 返回值 | 说明 |
| --- | --- | --- | --- |
| `toggleAll` | `options?: boolean \| { expanded?: boolean; skipDisabled?: boolean }` | `void` | 批量全部展开、全部收起或自动反选（默认跳过禁用项，不触发异步 `beforeToggle`） |
| `open` | `name: string \| number` | `Promise<boolean>` | 展开指定面板（遵守手风琴互斥与 `beforeToggle`） |
| `close` | `name: string \| number` | `Promise<boolean>` | 收起指定面板 |
| `toggle` | `name: string \| number, expanded?: boolean` | `Promise<boolean>` | 切换或强制设置指定面板展开状态 |
| `getActiveNames` | — | `(string \| number)[]` | 获取当前所有已展开面板的标识数组副本 |

## vp-collapse-item 属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `name` | `string \| number \| null` | `null` | 面板唯一标识（严格区分 `0` 与 `'0'`）；未传时自动按顺序分配不冲突的序号 |
| `title` | `string` | `''` | 左侧标题 |
| `value` | `string` | `''` | 右侧辅助内容 |
| `label` | `string` | `''` | 标题下方的二级说明文字 |
| `icon` | `string` | `''` | 标题左侧 `vp-icon` 图标名 |
| `iconColor` | `string` | `''` | 左侧图标自定义颜色（禁用态自动让位于禁用置灰） |
| `disabled` | `boolean` | `false` | 是否禁用当前项 |
| `readonly` | `boolean` | `false` | 是否只读（保留原外观，禁止点击切换） |
| `showArrow` | `boolean \| null` | `null` | 是否显示箭头；未传时跟随外层 `vp-collapse`，独立使用默认 `true` |
| `arrowPosition` | `'right' \| 'left' \| null` | `null` | 箭头位置；未传时跟随外层 `vp-collapse`，独立使用默认 `'right'` |
| `border` | `boolean \| null` | `null` | 是否显示分隔线；未传时跟随外层 `vp-collapse`（末项自动隐藏），独立使用默认 `true` |
| `open` | `boolean \| null` | `null` | 独立使用时配合 `v-model:open` 控制展开状态 |
| `defaultOpen` | `boolean` | `false` | 独立使用且未传 `open` 时的初始展开态 |
| `animated` | `boolean \| null` | `null` | 是否开启动效；未传时跟随外层 `vp-collapse` |
| `lazyRender` | `boolean \| null` | `null` | 是否懒渲染内容区；未传时跟随外层 `vp-collapse` |
| `destroyOnClose` | `boolean \| null` | `null` | 收起时是否销毁内容；未传时跟随外层 `vp-collapse` |
| `hoverStayTime` | `number` | `100` | 手指松开后点击按压态保留毫秒数 |
| `customClass` | `string` | `''` | 面板项根节点样式类 |
| `customHeaderClass` | `string` | `''` | 面板头部区域样式类 |
| `customTitleClass` | `string` | `''` | 标题文字样式类 |
| `customLabelClass` | `string` | `''` | 二级说明文字样式类 |
| `customValueClass` | `string` | `''` | 右侧值文字样式类 |
| `customBodyClass` | `string` | `''` | 展开内容区容器样式类 |

## vp-collapse-item 事件

| 事件 | 说明 | 参数 |
| --- | --- | --- |
| `click` | 点击面板头部时触发（禁用态不触发） | `{ name, expanded, disabled, readonly }` |
| `change` | 当前面板展开状态变化时触发 | `expanded: boolean` |
| `update:open` | 独立使用时配合 `v-model:open` 同步状态 | `expanded: boolean` |

## vp-collapse-item 插槽

| 插槽名 | 作用域参数 | 说明 |
| --- | --- | --- |
| `default` | `{ expanded, itemName, disabled }` | 展开内容区 |
| `title` | `{ title, expanded, disabled }` | 自定义标题区域 |
| `label` | `{ label, expanded, disabled }` | 自定义标题下方说明区域 |
| `value` | `{ value, expanded, disabled }` | 自定义右侧内容区域 |
| `icon` | `{ expanded, disabled }` | 自定义左侧图标区域 |
| `arrow` | `{ expanded, disabled }` | 自定义折叠箭头区域 |

## vp-collapse-item 方法

| 方法名 | 参数 | 返回值 | 说明 |
| --- | --- | --- | --- |
| `toggle` | `expanded?: boolean` | `Promise<boolean>` | 切换或强制设置当前面板展开态（位于 `vp-collapse` 内时自动委托给容器） |

## 性能与样式说明

- **同步平滑高度拉帘过渡**：App 与 Web 端基于 `UniElement.animate` 显式像素高度关键帧（微信小程序端自动回退为 CSS `height` 过渡）执行 `220ms cubic-bezier(0.4, 0, 0.2, 1)` 平滑拉帘动画，内层保持完整不透明度随容器高度实时展现（无淡入延迟），箭头与面板同帧起步并支持中途打断无缝折返；二次展开命中缓存高度即时启动，展开完成后自动回写 `height: auto` 兼容动态内容、异步图片与嵌套折叠面板，长列表也可传 `:animated="false"` 一键关闭过渡。
- **App 端深色按压态**：组件内部已处理 App 蒸汽模式下 `hover-class` 动态挂载不命中 `@media` 的差异，深色模式下点击头部不会闪烁浅色底色。
- **主题定制**：支持 `--vp-collapse-bg`、`--vp-collapse-item-bg`、`--vp-collapse-card-bg`、`--vp-collapse-border-color`、`--vp-collapse-divider-color`、`--vp-collapse-body-divider-color`、`--vp-collapse-hover-bg`、`--vp-collapse-title-color`、`--vp-collapse-label-color`、`--vp-collapse-value-color`、`--vp-collapse-disabled-color`、`--vp-collapse-body-bg` 及对应 `-dark` 变量，详见 [主题定制](/guide/theming)。
