---
pageClass: has-phone-preview
---

# TreeSelect 树形选择器

由 `vp-tree` 与 `vp-popup` 组合封装的**树形选择器**，用于部门架构、地区分类、权限菜单等层级数据选择。支持内置表单触发框（对齐 `vp-input` / `vp-select` 外观与尺寸）与受控弹窗（`show-trigger="false"` + `v-model:show`）双形态，内置单选与多选半选态、父子不联动（`checkStrictly`）、仅选叶子节点、多选标签折叠与联动移除、完整层级路径展示、关键字搜索高亮、自动展开已选祖先分支、底部/侧边/居中弹层，并自动联动 `vp-form-item` 表单校验与国际化。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="tree-select" title="TreeSelect 树形选择器" />

## 基础用法（单选 / 搜索 / 路径展示）

直接放进表单或页面即可开箱使用，默认点击触发框弹出底部树选择面板；开启 `searchable` 支持关键字过滤高亮，开启 `show-path` 显示完整层级路径，开启 `show-expand-actions` 在弹窗摘要栏提供一键展开/收起：

```html
<template>
  <vp-tree-select
    v-model="deptId"
    :data="orgTree"
    title="选择所属部门"
    placeholder="请选择部门"
    clearable
    searchable
    show-path
    show-expand-actions
    @confirm="onConfirm"
  />
</template>

<script setup lang="ts">
import type { TreeSelectPayload } from '@/uni_modules/vapor-ui/components/vp-tree-select/types'

const deptId = ref<string | number | null>('1-1-1')
const orgTree = [
  {
    id: '1',
    label: '总部',
    children: [
      {
        id: '1-1',
        label: '技术中心',
        children: [
          { id: '1-1-1', label: '前端组' },
          { id: '1-1-2', label: '后端组' }
        ]
      }
    ]
  }
]

function onConfirm(payload: TreeSelectPayload) {
  console.log(payload.value, payload.labels, payload.paths, payload.nodes)
}
</script>
```

## 仅选叶子节点与点击即关闭

设置 `selectable-type="leaf"` 限制仅叶子节点可选（点击父节点仅切换展开/收起）；单选模式下开启 `close-on-select` 后，点击可选节点即直接提交并关闭弹窗：

```html
<vp-tree-select
  v-model="leafId"
  :data="orgTree"
  title="选择末级小组"
  placeholder="仅可选末级小组"
  selectable-type="leaf"
  close-on-select
  clearable
  searchable
  default-expand-all
/>
```

## 多选模式、标签折叠与回显策略

开启 `multiple` 启用复选框多选与半选态，触发框以可移除标签展示已选项（移除标签时自动按树联动规则同步更新 `v-model`），配合 `collapse-count` 限制标签数量超出以 `+N` 折叠，配合 `show-checked-strategy` 控制触发框回显粒度：

- `'all'`（默认）：展示全部已选节点
- `'parent'`：父节点全选时合并仅展示最顶层父节点
- `'leaf'`：仅展示叶子节点

```html
<vp-tree-select
  v-model="deptIds"
  :data="orgTree"
  title="选择协作部门"
  placeholder="请选择部门"
  multiple
  clearable
  searchable
  show-checked-strategy="parent"
  :collapse-count="3"
  @remove-tag="onRemoveTag"
/>
```

若需要父子节点互相独立勾选（无半选态，且节点 `disabled` 仅禁用自身），开启 `check-strictly`：

```html
<vp-tree-select
  v-model="strictIds"
  :data="orgTree"
  multiple
  check-strictly
  clearable
/>
```

## 受控弹窗与侧边抽屉

将 `:show-trigger="false"` 并绑定 `v-model:show`，可搭配 `vp-cell` 或自定义按钮呼出弹层；通过 `popup-position="right"` 可切换为右侧抽屉树选择器（抽屉内树区自动铺满剩余高度）：

```html
<template>
  <vp-cell title="审批部门" :value="deptLabel" is-link hover @click="show = true" />

  <vp-tree-select
    v-model="deptIds"
    v-model:show="show"
    :show-trigger="false"
    :data="orgTree"
    title="右侧抽屉筛选"
    popup-position="right"
    multiple
    searchable
    clearable
    show-checked-strategy="parent"
    @confirm="onConfirm"
  />
</template>
```

## 自定义字段映射与表单校验

通过 `tree-props`（支持字段名字符串或取值函数）适配任意后端数据结构，并自动联动 `vp-form` / `vp-form-item` 的 `async-validator` 校验规则：

```html
<vp-form ref="formRef" v-model="form" :rules="rules">
  <vp-form-item label="主责部门" prop="deptId" required>
    <vp-tree-select
      v-model="form.deptId"
      :data="customTree"
      :tree-props="{ key: 'code', label: 'title', children: 'items', disabled: (n) => n.locked === true }"
      selectable-type="leaf"
      clearable
    />
  </vp-form-item>
</vp-form>
```

## API

### Props

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | `TreeSelectKey \| TreeSelectKey[] \| null` | `null` | 绑定值；单选为节点原始 key 或 `null`，多选为原始 key 数组 |
| `v-model:show` | boolean | `false` | 控制弹窗显隐（使用内置触发框时可不绑定，由组件自动管理） |
| `data` | `TreeSelectNode[]` | `[]` | 树形数据源，默认节点结构 `{ id, label, children, disabled }` |
| `treeProps` | `TreeSelectPropsConfig` | `{}` | 字段映射 `{ key, label, children, disabled }`，支持属性名字符串或取值函数 |
| `multiple` | boolean | `false` | 是否开启多选模式（复选框 + 半选态） |
| `checkStrictly` | boolean | `false` | 多选模式下是否父子不互相关联 |
| `selectableType` | `'all' \| 'leaf'` | `'all'` | 可选策略：`all` 全部节点可选 / `leaf` 仅叶子节点可选 |
| `showCheckedStrategy` | `'all' \| 'parent' \| 'leaf'` | `'all'` | 多选触发框与摘要栏的回显策略（`checkStrictly` 模式下不折叠） |
| `showPath` | boolean | `false` | 触发框与摘要栏是否展示完整层级路径 |
| `pathSeparator` | string | `' / '` | 层级路径拼接分隔符（`showPath` 开启时生效） |
| `closeOnSelect` | boolean | `false` | 单选模式下点击可选节点是否立即确认并关闭弹窗 |
| `autoExpandSelected` | boolean | `true` | 打开弹窗时是否自动展开已选节点的所有祖先层级 |
| `showTrigger` | boolean | `true` | 是否显示内置表单触发框；设为 `false` 时仅作为受控弹窗 |
| `placeholder` | `string \| null` | 语言包默认 | 触发框未选占位文案 |
| `clearable` | boolean | `false` | 是否可清空（触发框显示清除图标，弹窗摘要栏提供清空按钮） |
| `disabled` | boolean | `false` | 是否禁用 |
| `readonly` | boolean | `false` | 是否只读（展示选中内容但不响应点击、清除与标签移除） |
| `collapseCount` | number | `0` | 多选触发框最多展示的标签数量，超出折叠为 `+N`（`0` 不折叠） |
| `size` | `'mini' \| 'small' \| 'medium' \| 'large'` | `'medium'` | 触发框尺寸档位（对齐 `vp-input` / `vp-select`） |
| `variant` | `'outlined' \| 'filled' \| 'underline' \| 'none'` | `'outlined'` | 触发框外观样式 |
| `inputAlign` | `'left' \| 'center' \| 'right'` | `'left'` | 触发框内容水平对齐方式 |
| `themeColor` | string | `''` | 自定义主题色（透传至 `vp-tree` 并作用于激活态、计数徽标与确认按钮） |
| `searchable` | boolean | `false` | 弹窗内是否显示树关键字搜索框（App 端需基座包含 `uni-form` 模块） |
| `searchPlaceholder` / `searchEmptyText` | `string \| null` | 语言包默认 | 搜索框占位文案与无匹配结果提示文案 |
| `defaultExpandAll` / `defaultExpandLevel` | boolean / number | `false` / `0` | 是否默认展开全部节点及默认展开层级上限 |
| `expandedKeys` | `TreeSelectKey[]` | `[]` | 已展开节点 key 列表（支持 `v-model:expandedKeys`） |
| `indentWidth` / `rowHeight` | number | `18` / `44` | 树每级缩进与节点行高（px） |
| `loading` / `loadingText` / `emptyText` | boolean / `string \| null` | `false` / 语言包默认 | 加载中状态、加载文案与空态文案 |
| `title` / `cancelText` / `confirmText` / `clearText` | `string \| null` | 语言包默认 | 弹窗标题、取消、确定与清空按钮文案 |
| `showHeader` | boolean | `true` | 是否显示弹窗顶部操作栏 |
| `showSummary` | boolean | `true` | 是否显示弹窗已选摘要/快捷操作栏（无选中且未开展开操作时自动隐藏） |
| `showExpandActions` | boolean | `false` | 是否在弹窗摘要栏显示「展开全部 / 收起全部」按钮 |
| `popupPosition` | `'bottom' \| 'right' \| 'left' \| 'center'` | `'bottom'` | 弹层弹出方向 |
| `popupWidth` | `number \| string` | `''` | 弹层宽度（`left` / `right` 默认 `'82%'`，`center` 默认 `'88%'`） |
| `treeHeight` | `number \| string` | `360` | 弹窗内树视图区域高度（数字按 px 处理，支持 `px` / `rpx`；左右抽屉自动撑满） |
| `round` / `maskClosable` / `lockScroll` | boolean | `true` | 弹层圆角、点击遮罩关闭、打开锁定背景滚动（Web） |
| `safeAreaInsetBottom` / `safeAreaInsetTop` | boolean | `true` / `false` | 底部与顶部安全区适配（左右抽屉自动开启顶部安全区） |
| `zIndex` | number | `9200` | 弹层层级 |
| `customClass` / `customPopupClass` / `customTreeClass` | string | `''` | 根节点、弹窗容器与内部树视图的外部样式类 |

### Events

| 事件 | 参数 | 说明 |
| --- | --- | --- |
| `change` | `(value, payload: TreeSelectPayload)` | 确认提交、清空或移除标签导致绑定值变化时触发 |
| `confirm` | `payload: TreeSelectPayload` | 点击确定或单选 `closeOnSelect` 落定时触发，含 `{ value, keys, labels, paths, nodes, indeterminateKeys, indeterminateNodes }` |
| `cancel` | — | 点击取消或点击遮罩关闭弹窗时触发 |
| `clear` | — | 点击触发框清除按钮或调用 `clear()` 时触发 |
| `remove-tag` | `(value: TreeSelectKey, node: TreeSelectNodeInfo \| null)` | 多选触发框移除单个标签时触发 |
| `open` / `close` | — | 弹层打开 / 关闭时触发 |
| `node-click` | `event: TreeSelectNodeInfo` | 透传内部 `vp-tree` 单选节点点击事件 |
| `check` | `event: TreeSelectCheckEvent` | 透传内部 `vp-tree` 多选勾选变化事件 |
| `expand` | `event: TreeSelectExpandEvent` | 透传内部 `vp-tree` 展开/收起事件 |

### Slots

| 插槽 | 作用域参数 | 说明 |
| --- | --- | --- |
| `trigger` | `{ open, close, visible, disabled, readonly, hasSelection, label, tags, collapsed, selectedNodes }` | 自定义触发区域 |
| `header` | `{ title, cancel, confirm, clear, hasDraft, draftCount }` | 自定义弹窗顶部操作栏 |
| `footer` | `{ confirm, cancel, clear, hasDraft, draftCount }` | 自定义弹窗底部页脚 |

### Methods

| 方法 | 说明 |
| --- | --- |
| `open()` / `close()` | 打开 / 关闭选择弹窗 |
| `clear()` | 清空当前已选值 |
| `expandAll()` / `collapseAll()` | 展开 / 收起弹窗内树全部节点 |
| `getSelectedNode()` | 单选模式下返回当前选中节点信息（未选或多选返回 `null`） |
| `getSelectedNodes()` | 返回当前全部已选节点完整信息数组 |
| `getIndeterminateKeys()` / `getIndeterminateNodes()` | 多选模式下返回当前半选节点的原始 key 列表与完整信息数组 |

## 样式定制

支持以下 CSS 变量（深色模式变量加 `-dark` 后缀）；树形列表与弹层遮罩分别沿用 [Tree 样式定制](/components/tree#样式定制) 与 [Popup 样式定制](/components/popup#样式定制)：

| 变量 | 用途 |
| --- | --- |
| `--vp-tree-select-bg` / `-bg-filled` / `-bg-disabled` | 触发框默认、填充与禁用背景色 |
| `--vp-tree-select-border-color` / `-border-underline` / `-focus-border` / `-border-disabled` | 触发框边框、下划线、展开高亮与禁用边框色 |
| `--vp-tree-select-color` / `-placeholder-color` / `-color-disabled` | 触发框文字、占位符与禁用文字色 |
| `--vp-tree-select-tag-bg` / `-tag-border` / `-tag-color` / `-tag-close-hover-bg` | 多选已选标签背景、边框、文字与关闭按压色 |
| `--vp-tree-select-count-bg` / `-count-disabled-bg` / `-active-color` | 多选 `+N` 计数徽标底色与主题强调文字色 |
| `--vp-tree-select-popup-bg` / `-body-bg` / `-divider` / `-hover-bg` | 弹层面板底色、树容器底色、分隔线与按钮按压底色 |
| `--vp-tree-select-title-color` / `-cancel-color` / `-confirm-color` | 弹窗顶栏标题、取消与确定文字色 |
| `--vp-tree-select-summary-bg` / `-summary-color` | 弹窗已选摘要栏底色与文字色 |
