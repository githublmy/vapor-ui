---
pageClass: has-phone-preview
---

# Descriptions 描述列表

成组展示结构化键值对详情的容器，由 `vp-descriptions` 与 `vp-descriptions-item` 组合构成，常用于订单明细、审批单据、设备与资产档案；支持组合式子组件与 `items` 数据驱动双模式、`1 ~ 4` 列网格排布、任意 `span` 跨列合并、水平/垂直标签方向、带边框表格式与三档密度。

空值（`null` / `undefined` / 空白字符串）默认保持自然留空，不额外填充占位横线；数值 `0` 与布尔 `false` 按有效值正常展示。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="descriptions" title="Descriptions 描述列表" />

## 基础用法

```html
<vp-descriptions title="订单信息" extra="已完成" :label-width="84" content-align="right">
  <vp-descriptions-item label="订单编号" value="VP202612280091" />
  <vp-descriptions-item label="下单时间" value="2026-12-28 14:32:08" />
  <vp-descriptions-item label="支付金额">
    <vp-text type="danger" bold>¥299.00</vp-text>
  </vp-descriptions-item>
  <vp-descriptions-item label="订单状态">
    <vp-tag type="success" size="small" round>已签收</vp-tag>
  </vp-descriptions-item>
</vp-descriptions>
```

## 带边框多列与跨列合并

```html
<vp-descriptions title="审批单据" border :column="2" direction="vertical">
  <vp-descriptions-item label="申请人" value="陈明轩" />
  <vp-descriptions-item label="所属部门" value="基础架构组" />
  <vp-descriptions-item label="申请事由" :span="2" value="用于多端真机测试集群扩容采购。" />
</vp-descriptions>
```

## 数据驱动（`items`）

```html
<vp-descriptions border :column="1" :label-width="92" :items="serverItems" />
```

## API

### Descriptions Props

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `title` | `string` | `''` | 顶部标题 |
| `extra` | `string` | `''` | 标题栏右侧附加说明 |
| `items` | `DescriptionsItemOption[]` | `[]` | 数据驱动条目数组，传入非空数组时自动渲染 |
| `column` | `number` | `1` | 每行列数（`1 ~ 4`） |
| `direction` | `'horizontal' \| 'vertical'` | `'horizontal'` | 标签与值的排列方向 |
| `border` | `boolean` | `false` | 是否启用表格式全边框与标签浅灰底 |
| `card` | `boolean` | `true` | 是否使用圆角卡片表面包裹 |
| `size` | `'small' \| 'medium' \| 'large'` | `'medium'` | 间距与字号密度 |
| `colon` | `boolean` | `false` | 非边框水平模式下是否在标签末尾显示冒号 |
| `labelWidth` | `number \| string` | `''` | 水平模式下统一标签宽度 |
| `labelAlign` | `'left' \| 'center' \| 'right'` | `'left'` | 标签文字对齐方式 |
| `contentAlign` | `'left' \| 'center' \| 'right'` | `'left'` | 内容文字对齐方式 |
| `customClass` | `string` | `''` | 根节点外部样式类 |

### DescriptionsItem Props

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `label` | `string` | `''` | 标签文字 |
| `value` | `string \| number \| boolean \| null` | `null` | 展示内容（空值留空，`0` / `false` 正常展示） |
| `span` | `number` | `1` | 占用的列数，超出本行剩余列时自动换至下一行 |
| `labelWidth` | `number \| string` | `''` | 单项覆盖水平模式标签宽度 |
| `labelAlign` | `'left' \| 'center' \| 'right' \| ''` | `''` | 单项覆盖标签对齐 |
| `contentAlign` | `'left' \| 'center' \| 'right' \| ''` | `''` | 单项覆盖内容对齐 |
| `customClass` | `string` | `''` | 根节点外部样式类 |

### Slots

| 组件 / 插槽 | 作用域参数 | 说明 |
| --- | --- | --- |
| `vp-descriptions` `#default` | — | 放置一组 `vp-descriptions-item` |
| `vp-descriptions` `#title` / `#extra` | — | 自定义标题与右侧附加区域 |
| `vp-descriptions` `#label` / `#value` | `{ item, index }` / `{ item, index, value }` | `items` 模式下自定义标签与内容 |
| `vp-descriptions-item` `#default` / `#label` | — | 自定义单项内容与标签 |

## 样式定制

| CSS 变量 | 说明 |
| --- | --- |
| `--vp-descriptions-bg` / `--vp-descriptions-bg-dark` | 卡片与表格表面底色 |
| `--vp-descriptions-card-border` / `--vp-descriptions-card-border-dark` | 卡片外描边色 |
| `--vp-descriptions-border-color` / `--vp-descriptions-border-color-dark` | 表格网格边框色 |
| `--vp-descriptions-label-bg` / `--vp-descriptions-label-bg-dark` | 带边框模式下标签单元格底色 |
| `--vp-descriptions-title-color` / `--vp-descriptions-title-color-dark` | 标题文字颜色 |
| `--vp-descriptions-label-color` / `--vp-descriptions-label-color-dark` | 标签文字颜色 |
| `--vp-descriptions-value-color` / `--vp-descriptions-value-color-dark` | 内容文字颜色 |
