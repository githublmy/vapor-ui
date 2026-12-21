---
pageClass: has-phone-preview
---

# Steps 步骤条

引导用户按照流程完成任务或清晰展示事件流转进度：由 `vp-steps`（容器）与 `vp-step`（步骤项）组合使用，同时支持通过 `items` 数组数据驱动一键渲染。适用于订单向导、快递物流轨迹、审批进程与时间轴等常见场景。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="steps" title="Steps 步骤条" />

## 基础横向步骤条

默认横向展示（`direction="horizontal"`），通过 `active`（支持 `v-model:active`）指定当前激活步骤索引（从 `0` 开始；传步骤总数时表示全部已完成），并可通过模板 `ref` 调用 `next()` / `prev()` / `go()` 控制进度：

```html
<vp-steps ref="stepsRef" v-model:active="active">
	<vp-step title="提交订单" desc="12-20 09:12" />
	<vp-step title="买家付款" desc="12-20 09:15" />
	<vp-step title="商家发货" desc="12-20 14:20" />
	<vp-step title="确认收货" desc="预计次日达" />
</vp-steps>
```

```ts
stepsRef.value?.next() // 前进一步
stepsRef.value?.prev() // 后退一步
stepsRef.value?.go(0)  // 跳转到第 1 步
```

## 快递物流轨迹（纵向 / 圆点 / 左侧时间轴 / 倒序）

设置 `direction="vertical"` 开启纵向时间轴，搭配 `dot` 圆点高亮光晕、`time-position="left"` 左侧独立时间列（配合 `time` + `sub-time`）以及 `reverse` 最新节点置顶，可快速构建快递物流追踪页面，并通过默认插槽放入派件员联系方式等操作条：

```html
<vp-steps
	direction="vertical"
	dot
	time-position="left"
	:time-width="58"
	:active="3"
	reverse
>
	<vp-step title="商家已发货" desc="包裹已出库，等待揽收" time="12-19" sub-time="18:40" />
	<vp-step title="已揽收" desc="【杭州市】余杭仓配中心已揽件" time="12-19" sub-time="21:15" />
	<vp-step title="运输中" desc="快件到达【上海浦东转运中心】" time="12-20" sub-time="06:52" />
	<vp-step title="派送中" desc="【上海市】张江网点派件员正在派送" time="12-21" sub-time="09:28" tag="最新">
		<view class="courier-bar">
			<text>派件员：138-****-8826</text>
		</view>
	</vp-step>
</vp-steps>
```

## 审批进程（多状态覆盖 / 快捷状态标签 / 审批意见卡片）

设置 `finish-status="success"` 让已通过节点呈语义绿色，配合 `active-status`（如 `'process'` / `'warning'` / `'error'`）或单个 `vp-step` 的 `status` 属性覆盖任意节点状态；设置 `time-position="right"` 让时间与标题同行右对齐，`tag` 显示状态胶囊，默认插槽嵌入审批人头像与审批意见卡片：

```html
<vp-steps
	direction="vertical"
	time-position="right"
	:active="2"
	finish-status="success"
	active-status="error"
>
	<vp-step title="发起采购申请" time="12-20 10:05" tag="已提交" desc="林晓 · 研发部" />
	<vp-step title="直属主管审批" time="12-20 11:42" tag="已同意">
		<view class="comment-card">
			<text>李明：排期合理，同意采购。</text>
		</view>
	</vp-step>
	<vp-step title="财务复核" time="12-21 09:15" tag="已驳回">
		<view class="comment-card">
			<text>周晴：本季度预算已用完，请下季度重新申报。</text>
		</view>
	</vp-step>
	<vp-step title="行政采购入库" tag="待处理" desc="财务通过后自动流转" />
</vp-steps>
```

## 自定义图标、虚线连接与点击切换

为 `vp-step` 设置 `icon` 展示内置 `vp-icon` 图标，`line-style="dashed"` 切换为虚线连接，开启 `clickable` 后点击非禁用步骤即可切换当前激活项并触发 `click-step`：

```html
<vp-steps
	v-model:active="active"
	clickable
	line-style="dashed"
	active-color="#0f9950"
	@click-step="onStepClick"
>
	<vp-step name="auth" title="身份核验" icon="idcard" />
	<vp-step name="bind" title="绑定账户" icon="bank" />
	<vp-step name="sign" title="签署协议" icon="audit" />
	<vp-step name="done" title="开通成功" icon="safetycertificate" disabled />
</vp-steps>
```

## 数据驱动模式（items）

适合后端直接返回物流或审批数组时零样板渲染，同时支持通过 `#item` 作用域插槽为每个步骤追加底部扩展内容：

```html
<vp-steps direction="vertical" :active="1" :items="stepItems">
	<template #item="{ item, index, active }">
		<text v-if="active">当前执行第 {{ index + 1 }} 步：{{ item.title }}</text>
	</template>
</vp-steps>
```

## vp-steps 属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `active` / `v-model:active` | `number` | `0` | 当前激活步骤索引（从 0 开始；传步骤总数表示全部已完成） |
| `direction` | `'horizontal' \| 'vertical'` | `'horizontal'` | 排列方向：横向步骤条 / 纵向时间轴 |
| `items` | `StepItemOption[]` | `[]` | 数据驱动模式步骤配置数组；未传时使用默认插槽放置 `vp-step` |
| `dot` | `boolean` | `false` | 圆点模式（以精简圆点与高亮光晕替代序号/图标节点） |
| `activeStatus` | `StepStatus` | `'process'` | 当前激活步骤状态（`'wait' \| 'process' \| 'finish' \| 'success' \| 'warning' \| 'error'`） |
| `finishStatus` | `StepStatus` | `'finish'` | 已完成步骤状态，可设为 `'finish'`（主题色）或 `'success'`（绿色） |
| `lineStyle` | `'solid' \| 'dashed'` | `'solid'` | 连接线样式：实线 / 虚线 |
| `timePosition` | `'bottom' \| 'right' \| 'left'` | `'bottom'` | 纵向模式下时间戳位置：描述下方 / 标题同行右侧 / 轴线左侧独立时间列 |
| `timeWidth` | `number \| string` | `68` | `timePosition="left"` 时左侧时间列宽度（数字按 px） |
| `reverse` | `boolean` | `false` | 倒序展示（最新步骤置顶/置左，首末连线与高亮自动适配） |
| `clickable` | `boolean` | `false` | 是否允许点击非禁用步骤切换并派发 `update:active` |
| `activeColor` | `string` | `''` | 自定义激活态高亮主色 |
| `finishColor` | `string` | `''` | 自定义已完成态颜色（留空时跟随 `activeColor`） |
| `inactiveColor` | `string` | `''` | 自定义未到达态（`wait`）颜色 |
| `activeIcon` | `string` | `''` | 激活态默认 `vp-icon` 图标名（留空时显示步骤序号） |
| `finishIcon` | `string` | `'check'` | 已完成态默认 `vp-icon` 图标名（传 `''` 时显示序号） |
| `inactiveIcon` | `string` | `''` | 未到达态默认 `vp-icon` 图标名（留空时显示序号） |
| `errorIcon` | `string` | `'close'` | 错误/驳回态默认 `vp-icon` 图标名 |
| `warningIcon` | `string` | `'exclaimination'` | 告警/退回态默认 `vp-icon` 图标名 |
| `space` | `number \| string` | `''` | 自定义纵向步间底部间距或横向单步最小宽度 |
| `customClass` | `string` | `''` | 容器根节点样式类 |

## vp-steps 事件

| 事件 | 说明 | 参数 |
| --- | --- | --- |
| `update:active` | 支持 `v-model:active` 双向绑定 | `index: number` |
| `change` | 步骤索引变化时触发 | `index: number` |
| `click-step` | 点击非禁用步骤项时触发 | `{ index, name, status, title, disabled }` |

## vp-steps 插槽

| 插槽名 | 作用域参数 | 说明 |
| --- | --- | --- |
| `default` | — | 放置一组 `vp-step` 子组件 |
| `item` | `{ item, index, status, active }` | `items` 数据驱动模式下每个步骤底部的扩展内容区 |

## vp-steps 方法

通过模板 `ref` 调用：

| 方法名 | 参数 | 返回值 | 说明 |
| --- | --- | --- | --- |
| `next` | — | `number` | 前进一步（上限为步骤总数） |
| `prev` | — | `number` | 后退一步（下限为 0） |
| `go` | `index: number` | `number` | 跳转到指定步骤索引 |
| `getStepCount` | — | `number` | 获取当前步骤总数 |

## vp-step 属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `title` | `string` | `''` | 步骤标题 |
| `desc` | `string` | `''` | 步骤描述说明 |
| `time` | `string` | `''` | 时间文本（如 `'12-21 14:30'` 或 `'12-21'`） |
| `subTime` | `string` | `''` | 辅助时间（`timePosition="left"` 时展示在主时间下方，如 `'14:30'`） |
| `status` | `StepStatus \| ''` | `''` | 单独覆盖当前步骤状态；留空时由容器 `active` 自动推导 |
| `icon` | `string` | `''` | 自定义 `vp-icon` 图标名 |
| `iconSize` | `number \| string` | `''` | 自定义图标字号（默认 `13`） |
| `activeColor` | `string` | `''` | 单项覆盖激活/高亮色 |
| `disabled` | `boolean` | `false` | 禁用当前步骤（`clickable` 模式下不可点击且置灰） |
| `index` | `number \| null` | `null` | 显式顺序索引（动态在列表头部插入节点时传入可确保顺序与连线精准） |
| `name` | `string \| number \| null` | `null` | 步骤业务标识，透传给 `click-step` 事件 |
| `tag` | `string` | `''` | 标题右侧快捷状态胶囊文案 |
| `tagType` | `'primary' \| 'success' \| 'warning' \| 'danger' \| 'info' \| ''` | `''` | 快捷状态胶囊语义色；留空时随步骤状态自动映射 |
| `customClass` | `string` | `''` | 步骤项根节点样式类 |
| `customTitleClass` | `string` | `''` | 标题文字样式类 |
| `customDescClass` | `string` | `''` | 描述文字样式类 |
| `customTimeClass` | `string` | `''` | 时间文字样式类 |

## vp-step 插槽

| 插槽名 | 作用域参数 | 说明 |
| --- | --- | --- |
| `default` | `{ index, status, active, isFirst, isLast }` | 步骤底部自定义扩展内容区（审批意见卡片、派件员操作条等） |
| `icon` | `{ index, status, active }` | 自定义指示节点（如头像、品牌徽标） |
| `title` | `{ title, index, status, active }` | 自定义标题区域 |
| `extra` | `{ index, status, active }` | 纵向标题行右侧扩展区域 |
| `desc` | `{ desc, index, status, active }` | 自定义描述区域 |
| `time` | `{ time, subTime, index, status, active }` | 自定义底部时间区域 |
| `left` | `{ time, subTime, index, status, active }` | 自定义 `timePosition="left"` 左侧时间列 |

## 主题定制

支持 `--vp-steps-active-color`、`--vp-steps-active-text-color`、`--vp-steps-active-on-bg`、`--vp-steps-active-ring-bg`、`--vp-steps-finish-color`、`--vp-steps-finish-bg`、`--vp-steps-finish-text-color`、`--vp-steps-success-color`、`--vp-steps-success-bg`、`--vp-steps-success-text-color`、`--vp-steps-warning-color`、`--vp-steps-error-color`、`--vp-steps-line-color`、`--vp-steps-line-active-color`、`--vp-steps-title-color`、`--vp-steps-desc-color`、`--vp-steps-time-color`、`--vp-steps-disabled-color` 及对应 `-dark` 深色变量，详见 [主题定制](/guide/theming)。
