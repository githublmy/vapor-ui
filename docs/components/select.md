---
pageClass: has-phone-preview
---

# Select 下拉选择

跟随表单控件展开的浮层下拉选择器（类似 Element Plus `el-select`）。点击触发框后，选项面板与触发框等宽贴合展开，下方空间不足时自动向上翻转；单选后自动收起，多选支持连续勾选与数量折叠；内置本地搜索、远程搜索分页重试，并自动联动 `vp-form` / `vp-form-item` 表单校验。

> 需要在底部滚轮中选择多列或省市区级联时，请使用 [Picker 滚轮选择器](/components/picker)。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="select" title="Select 下拉选择" />

## 基础用法（单选与清空）

支持数字 `0` 作为合法选项值，数字 `0` 与字符串 `'0'` 严格区分；点击清除图标后单选重置为 `null`。

```html
<template>
  <vp-select v-model="cityId" :options="cities" placeholder="请选择城市" clearable />
</template>

<script setup lang="ts">
import { ref } from 'vue'

const cityId = ref<number | null>(0)
const cities = [
  { label: '杭州', value: 0 },
  { label: '成都', value: 1 },
  { label: '厦门', value: 2 }
]
</script>
```

## 多选标签与折叠显示

开启 `multiple` 后 `v-model` 绑定数组，已选项在触发框内以标签（Tag）形式展示，点标签右侧 `×` 可直接单独移除该项并触发 `remove-tag` 事件；设置 `collapse-count` 可将超出项折叠为 `+N`，不影响实际已选值。

```html
<template>
  <vp-select
    v-model="departments"
    :options="options"
    multiple
    clearable
    :collapse-count="2"
    placeholder="请选择部门"
    @remove-tag="onRemoveTag"
  />
</template>

<script setup lang="ts">
import { ref } from 'vue'

const departments = ref<string[]>(['dev', 'market', 'finance'])
const options = [
  { label: '研发中心', value: 'dev' },
  { label: '市场中心', value: 'market' },
  { label: '财务中心', value: 'finance' },
  { label: '人事中心', value: 'hr' },
  { label: '职能中心', value: 'office', disabled: true }
]
</script>
```

## 自定义字段与本地搜索

通过 `label-key` / `value-key` / `disabled-key` 映射接口字段，其中 `disabled-key` 也支持传入函数 `(item, index) => boolean` 动态判断禁用态；开启 `filter-mode="local"` 后按显示名本地过滤，不影响当前已选值。

```html
<template>
  <vp-select
    v-model="shopId"
    :options="shops"
    label-key="name"
    value-key="id"
    disabled-key="closed"
    filter-mode="local"
    placeholder="请选择门店"
    search-placeholder="输入门店名"
    empty-text="没有匹配的门店"
    clearable
  />

  <!-- 函数式禁用判定（原始值数组与对象数组均支持） -->
  <vp-select
    v-model="level"
    :options="[5, 8, 10, 15, 20]"
    :disabled-key="(v) => v > 10"
  />
</template>
```

## 虚拟长列表（`virtual`）

默认使用 `scroll-view`（全端兼容、定位精准）；当需要一次性承载几百～数千条本地 `options` 时，开启 `virtual` 可切换为 `list-view` + `list-item` 虚拟列表回收复用：

```html
<template>
  <vp-select
    v-model="branchId"
    :options="bigOptions"
    virtual
    filter-mode="local"
    placeholder="从 1000 个网点中选择"
    clearable
  />
</template>
```

## 自定义插槽（`#option` / `#empty`）

普通列表（`scroll-view`）与虚拟长列表（`virtual`）均支持 `#option` 与 `#empty` 插槽。在 `#option` 中可通过 `option.raw` 读取原始业务字段；虚拟列表下建议保持每行节点结构稳定以提升复用性能。

```html
<template>
  <!-- 普通列表自定义选项与空态 -->
  <vp-select v-model="planId" :options="planOptions" size="large" filter-mode="local" clearable>
    <template #option="{ option, selected }">
      <view class="slot-row">
        <text class="slot-name">{{ option.label }}</text>
        <text class="slot-price">{{ option.raw.price }}</text>
        <vp-icon v-if="selected" name="check" :size="16" type="primary" />
      </view>
    </template>
    <template #empty>
      <text class="slot-empty">暂无匹配套餐</text>
    </template>
  </vp-select>

  <!-- 虚拟长列表自定义选项与空态 -->
  <vp-select v-model="nodeId" :options="nodeOptions" virtual filter-mode="local" clearable>
    <template #option="{ option, selected }">
      <view class="slot-row">
        <text class="slot-name">{{ option.label }}</text>
        <text class="slot-region">{{ option.raw.region }}</text>
        <view class="slot-check">
          <vp-icon v-if="selected" name="check" :size="15" type="primary" />
        </view>
      </view>
    </template>
    <template #empty>
      <text class="slot-empty">未检索到匹配节点</text>
    </template>
  </vp-select>
</template>
```

## 远程搜索、分页与重试

设置 `filter-mode="remote"` 时：

- 展开面板自动触发 `search('')` 加载第一页；
- 输入关键词在 `debounce` 防抖间隔结束后触发 `search(keyword)`；
- 列表滚到底部或点击「加载更多」触发 `load-more(keyword)`；
- 传入 `error-text` 时展示失败文案与「重试」入口，点击触发 `retry(keyword)`。

```html
<template>
  <vp-select
    v-model="memberId"
    :options="rows"
    filter-mode="remote"
    placeholder="请选择成员"
    search-placeholder="输入成员姓名"
    :max-height="176"
    :loading="loading"
    :finished="finished"
    :error-text="errorText"
    clearable
    @search="onSearch"
    @load-more="onLoadMore"
    @retry="onRetry"
  />
</template>
```

## 表单校验联动

放入 `vp-form-item` 中即可自动联动校验（支持 `change` / `blur` / `submit` 触发时机）；在搜索框中输入关键词不会触发选值校验。

```html
<template>
  <vp-form v-model="model" :rules="rules" validate-trigger="change" label-width="76">
    <vp-form-item label="负责部门" prop="department" required>
      <vp-select
        v-model="model.department"
        :options="options"
        filter-mode="local"
        theme-color="#7c3aed"
        clearable
      />
    </vp-form-item>
  </vp-form>
</template>
```

## API

### Props

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | `string \| number \| Array \| null` | `null` | 单选绑定业务值或 `null`，多选绑定数组 |
| `options` | `SelectOption[]` | `[]` | 选项列表，支持对象数组或字符串/数字简写数组 |
| `labelKey` | string | `'label'` | 显示名字段（同时作为本地搜索匹配字段） |
| `valueKey` | string | `'value'` | 唯一业务值字段（支持字符串与数字） |
| `disabledKey` | `string \| ((item: any, index: number) => boolean)` | `'disabled'` | 禁用标记字段名或动态判定函数 |
| `multiple` | boolean | `false` | 开启多选 |
| `clearable` | boolean | `false` | 已有选中值时显示清除按钮 |
| `disabled` | boolean | `false` | 禁用整个选择框 |
| `placeholder` | string | `'请选择'` | 未选中时的占位文案 |
| `collapseCount` | number | `0` | 多选最多展示的标签数量，`0` 表示全部展示不折叠 |
| `size` | `'mini' \| 'small' \| 'medium' \| 'large'` | `'medium'` | 尺寸档位，与 `vp-input` 对齐 |
| `variant` | `'outlined' \| 'filled' \| 'underline' \| 'none'` | `'outlined'` | 外观样式，与 `vp-input` 对齐（`none` 为无边框、无背景、无水平内边距） |
| `inputAlign` | `'left' \| 'center' \| 'right'` | `'left'` | 触发框内容与占位文案的水平对齐方式，与 `vp-input` 对齐 |
| `themeColor` | string | `''` | 自定义激活与选中主题色，留空跟随组件库主题色 |
| `filterMode` | `'none' \| 'local' \| 'remote'` | `'none'` | 搜索模式：关闭 / 本地筛选 / 远程搜索 |
| `searchPlaceholder` | string | `'输入关键词搜索'` | 搜索框占位文案 |
| `debounce` | number | `300` | 搜索输入防抖间隔（ms），本地筛选与远程搜索均生效；传 `0` 则实时触发 |
| `loading` | boolean | `false` | 远程加载中状态，暂停触底加载 |
| `finished` | boolean | `false` | 远程列表是否已到末页，停止触发 `load-more` |
| `errorText` | string | `''` | 失败提示文案，非空时显示重试入口 |
| `emptyText` | string | `'暂无选项'` | 空态提示文案 |
| `virtual` | boolean | `false` | 开启虚拟列表（`list-view` 回收复用），适合大量本地选项；默认使用 `scroll-view` |
| `wrap` | boolean | `false` | 超长选项文案是否允许换行展示（仅常规 `scroll-view` 模式生效；虚拟列表与触发框保持单行省略） |
| `maxHeight` | number | `240` | 选项列表最大高度（px） |
| `zIndex` | number | `9400` | 浮层基础层级（默认高于 `vp-popup` 9200 与 `vp-modal` 9300） |
| `customClass` | string | `''` | 根节点样式类 |
| `customPanelClass` | string | `''` | 下拉面板样式类 |

### Events

| 事件 | 参数 | 说明 |
| --- | --- | --- |
| `change` | `value: SelectModelValue` | 用户选择、取消选择或清空导致值变化时触发 |
| `remove-tag` | `value: SelectValue` | 多选模式下点击标签关闭图标单独移除某项时触发 |
| `clear` | — | 点击清除按钮时触发 |
| `open` | — | 下拉面板展开时触发 |
| `close` | — | 下拉面板收起时触发 |
| `search` | `keyword: string` | 远程模式下展开（传 `''`）或输入防抖结束后触发 |
| `load-more` | `keyword: string` | 远程模式下滚到底部或点击「加载更多」时触发 |
| `retry` | `keyword: string` | 点击错误提示中的「重试」按钮时触发 |

### Slots

| 插槽 | 作用域参数 | 说明 |
| --- | --- | --- |
| `option` | `{ option, index, selected }` | 自定义单行选项渲染 |
| `empty` | — | 自定义空态内容 |
| `loading` | `{ rows }` | 自定义长列表初始定位加载期间的过渡占位（默认展示内置骨架行，`rows` 为建议行数） |

### Methods

| 方法 | 说明 |
| --- | --- |
| `open()` | 展开下拉面板 |
| `close()` | 收起下拉面板 |
| `toggle()` | 切换展开/收起 |
| `clear()` | 清空当前选中值 |

## 样式定制

| CSS 变量 | 说明 |
| --- | --- |
| `--vp-select-bg` / `--vp-select-bg-dark` | 触发框底色 |
| `--vp-select-border-color` / `--vp-select-border-color-dark` | 触发框描边色 |
| `--vp-select-focus-border` / `--vp-select-focus-border-dark` | 展开态描边与多选框填充色 |
| `--vp-select-color` / `--vp-select-color-dark` | 选中值文字色 |
| `--vp-select-placeholder-color` / `--vp-select-placeholder-color-dark` | 占位文字色 |
| `--vp-select-tag-bg` / `--vp-select-tag-bg-dark` | 多选已选标签底色 |
| `--vp-select-tag-border` / `--vp-select-tag-border-dark` | 多选已选标签描边色 |
| `--vp-select-tag-color` / `--vp-select-tag-color-dark` | 多选已选标签文字色 |
| `--vp-select-panel-bg` / `--vp-select-panel-bg-dark` | 下拉面板底色 |
| `--vp-select-panel-border` / `--vp-select-panel-border-dark` | 下拉面板描边色 |
| `--vp-select-panel-radius` | 下拉面板圆角（默认 `8px`） |
| `--vp-select-option-color` / `--vp-select-option-color-dark` | 选项文字色 |
| `--vp-select-active-color` / `--vp-select-active-color-dark` | 选中选项与操作按钮文字色 |
| `--vp-select-option-hover-bg` / `--vp-select-option-hover-bg-dark` | 按下态与键盘高亮行底色 |
| `--vp-select-status-color` / `--vp-select-status-color-dark` | 页脚状态与空态文字色 |
| `--vp-select-skeleton-bg` / `--vp-select-skeleton-bg-dark` | 默认过渡骨架条底色 |

## 注意事项

- Web 端支持键盘操作：聚焦触发框可按 `Enter` / `Space` / 方向键展开，展开后支持 `ArrowUp` / `ArrowDown` 移动高亮、`Enter` 确认选择、`Esc` 收起并回焦，远程搜索框内可按 `Tab` 跳转至「重试」或「加载更多」。
- 远程搜索过程中，组件会记住已选项的展示名称；若编辑页初始值尚未在当前页 `options` 中出现，建议先把已选对应项一并传入 `options`，否则初次展示会先回退显示业务值。
- `vp-select` 默认 `zIndex` 为 `9400`，已位于 `vp-popup`（`9200`）与 `vp-modal`（`9300`）之上；若外层自定义了更高层级弹窗，再按需通过 `:z-index` 调高即可。
- 开启 `virtual` 后底层使用 `list-view`（不支持支付宝小程序），受虚拟回收机制影响，远距离 `scroll-into-view` 为预估定位；常规数据量或远程分页场景保持默认 `scroll-view` 即可。
