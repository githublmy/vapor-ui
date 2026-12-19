---
pageClass: has-phone-preview
---

# Tree 树形视图

树形视图：展开 / 收起、单选高亮、复选框多选与半选态、搜索定位、节点禁用、加载态，基于 `list-view` 虚拟列表实现，大数据量下只渲染可见行。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="tree" title="Tree 树形视图" />

## 单选

```html
<vp-tree :data="treeData" v-model="selectedKey" @node-click="onNodeClick"></vp-tree>
```

## 多选

`checkable` 为 `true` 显示复选框，`v-model` 为已完全勾选的 key 数组（不含半选态）：

```html
<vp-tree :data="treeData" v-model="checkedKeys" checkable @check="onCheck"></vp-tree>
```

需要父子节点互不关联（与 Element Plus `check-strictly` 一致）时，加上 `check-strictly`：勾选节点仅作用于自身、不产生半选态，且节点的 `disabled` 仅禁用自身（子节点仍可勾选）：

```html
<vp-tree :data="treeData" v-model="checkedKeys" checkable check-strictly @check="onCheck"></vp-tree>
```

## 节点结构

节点默认结构 `{ id, label, children, disabled }`，可用 `treeProps` 映射自定义字段：

```ts
const treeData = [
	{
		id: 1,
		label: '一级节点',
		children: [
			{ id: 11, label: '二级节点' },
			{ id: 12, label: '禁用节点', disabled: true }
		]
	}
]
```

## 属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `data` | `Array` | `[]` | 树数据，节点默认结构 `{ id, label, children, disabled }` |
| `v-model` | `string \| number \| Array \| null` | `null` | 绑定值。单选为节点 key，多选为已完全勾选的 key 数组（不含半选态）；内部按字符串比对，对外输出还原节点原始 key 类型 |
| `treeProps` | `Object` | `{}` | 节点字段映射 `{ key, label, children, disabled }`，每个字段支持属性名或函数两种写法 |
| `checkable` | `boolean` | `false` | 是否显示复选框（多选模式） |
| `checkStrictly` | `boolean` | `false` | 在显示复选框的情况下，是否严格遵循父子不互相关联的做法；开启后勾选互不影响、不产生半选态，且 `disabled` 仅禁用节点自身（子节点仍可勾选） |
| `selectableType` | `string` | `'all'` | 节点可选策略：`all` 全部可选；`leaf` 只能选中叶子节点，父节点仅可展开 |
| `searchable` | `boolean` | `false` | 是否显示搜索框 |
| `searchPlaceholder` | `string` | `'输入关键字搜索'` | 搜索框占位提示文案 |
| `searchEmptyText` | `string` | `'未找到匹配结果'` | 搜索无匹配结果时的提示文案 |
| `expandedKeys` | `Array` | `[]` | 已展开的节点 key 列表（支持 `v-model:expandedKeys` 双向绑定） |
| `defaultExpandAll` | `boolean` | `false` | 是否默认展开全部节点（异步加载完成后同样生效） |
| `defaultExpandLevel` | `number` | `0` | 默认展开的层级上限，`0` 表示不限制 |
| `loading` | `boolean` | `false` | 是否加载中，加载时隐藏列表与搜索框 |
| `loadingText` | `string` | `'加载中...'` | 加载中提示文案 |
| `themeColor` | `string` | `''` | 覆盖组件库主色（复选框选中态、命中高亮、清除按钮、加载指示器） |
| `indentWidth` | `number` | `18` | 每级缩进像素 |
| `rowHeight` | `number` | `44` | 行高像素 |
| `emptyText` | `string` | `'暂无数据'` | 空数据提示文案 |
| `customClass` | `string` | `''` | 根节点样式类 |
| `customNodeClass` | `string` | `''` | 节点行样式类 |
| `customLabelClass` | `string` | `''` | 节点文本样式类 |
| `customSearchClass` | `string` | `''` | 搜索栏样式类 |

## 事件

| 事件 | 说明 | 参数 |
| --- | --- | --- |
| `node-click` | 单选模式下点击了节点文本 | `{ key, label, node, level, path, pathLabels, pathKeys, parentKey, parentKeys, parentLabel, parentPath, parentNode }` |
| `check` | 多选模式下勾选状态变化 | 同上 + `checked`、`checkedKeys`（不含半选态，还原节点原始 key 类型） |
| `expand` | 展开状态变化 | 同上 + `expanded`、`expandedKeys`（还原节点原始 key 类型） |
| `update:expandedKeys` | 正常态展开列表变化，供 `v-model:expandedKeys` 使用 | 已展开节点原始 key 数组（搜索态临时折叠不触发） |
| `change` | 选中值变化，与 `v-model` 一致 | 单选为节点原始 key，多选为已勾选 key 数组 |

## 组件方法

通过 ref 调用：`setLoading(visible)`、`isLoading()`、`expandAll()`、`collapseAll()`、`getCheckedKeys()`、`getCheckedNodes()`、`getIndeterminateKeys()`、`getIndeterminateNodes()`、`getSelectedKey()`、`getSelectedNode()`。其中 `getCheckedKeys()`、`getIndeterminateKeys()`、`getSelectedKey()` 与 `v-model` / `change` 事件一致，返回节点原始 key 类型；节点对象里的 `key` 为内部字符串索引，原始值见 `rawKey`。

## 说明

> `vp-tree` 支持 App（Android / iOS / HarmonyOS）、Web 与微信小程序。组件基于内置 `list-view` / `list-item` 实现，二者必须写在同一个 `.uvue` 文件内，否则 `list-item` 不会复用。

> **基座依赖**：`searchable` 搜索框使用内置 `input` 组件，App 端属 `uni-form` 模块。App 端若提示「uni-form 模块不存在，请重新打自定义基座」，说明当前基座是在引入本组件之前制作的、不含该模块，需要重新制作包含 `uni-form` 的自定义调试基座；不开启 `searchable` 时组件不渲染 `input`，不依赖该模块。
