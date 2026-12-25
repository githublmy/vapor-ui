---
pageClass: has-phone-preview
---

# DropdownMenu 下拉筛选菜单

移动端列表页多维筛选条组件，由 `vp-dropdown-menu` 容器与 `vp-dropdown-item` 子项组合使用；支持内置单选列表、自定义筛选面板插槽、向下/向上双方向展开、同步/异步 `beforeToggle` 拦截、同页菜单互斥，并可无缝嵌套于 `vp-sticky` 实现吸顶筛选栏。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="dropdown-menu" title="DropdownMenu 下拉筛选菜单" />

## 基础用法

```html
<vp-dropdown-menu>
  <vp-dropdown-item v-model="category" :options="categoryOptions" />
  <vp-dropdown-item v-model="sort" :options="sortOptions" />
</vp-dropdown-menu>
```

## 自定义筛选面板与吸顶组合

```html
<vp-sticky shadow>
  <vp-dropdown-menu>
    <vp-dropdown-item v-model="sort" :options="sortOptions" />
    <vp-dropdown-item title="筛选" lock-title>
      <template #default="{ close }">
        <view class="filter-panel">
          <!-- 自定义表单或开关 -->
          <vp-button @click="close">确认筛选</vp-button>
        </view>
      </template>
    </vp-dropdown-item>
  </vp-dropdown-menu>
</vp-sticky>
```

## 向上展开与自定义高亮色

```html
<vp-dropdown-menu direction="up" active-color="#107a45">
  <vp-dropdown-item v-model="range" :options="rangeOptions" />
</vp-dropdown-menu>
```

## API

### vp-dropdown-menu Props

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `direction` | `'down' \| 'up'` | `'down'` | 面板展开方向 |
| `activeColor` | `string` | `''` | 标题与选中项激活主题色，留空跟随组件库品牌色 |
| `overlay` | `boolean` | `true` | 是否显示半透明遮罩 |
| `closeOnClickOverlay` | `boolean` | `true` | 点击遮罩或菜单外部是否自动关闭 |
| `duration` | `number` | `200` | 展开/收起过渡时长（`ms`） |
| `border` | `boolean` | `true` | 菜单条底部是否显示 1px 分隔线 |
| `shadow` | `boolean` | `false` | 菜单条是否显示轻阴影 |
| `round` | `boolean` | `true` | 下拉面板外边缘是否圆角 |
| `maxHeight` | `number` | `360` | 下拉内容区最大高度（`px`） |
| `zIndex` | `number` | `9150` | 浮层基础层级 |
| `customClass` | `string` | `''` | 根节点外部样式类 |

### vp-dropdown-item Props

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | `string \| number \| null` | `null` | 当前选中值（严格区分 `0` 与 `'0'`） |
| `title` | `string` | `''` | 菜单项默认标题（未匹配 `options` 或 `lockTitle` 时展示） |
| `lockTitle` | `boolean` | `false` | 锁定标题，不随选中选项文案替换 |
| `options` | `DropdownOption[]` | `[]` | 选项列表（`{ label?, text?, value, desc?, icon?, disabled? }`） |
| `disabled` | `boolean` | `false` | 是否禁用当前项 |
| `beforeToggle` | `(nextOpen: boolean) => boolean \| void \| Promise` | `null` | 展开/收起前拦截钩子，返回 `false` 取消操作 |
| `titleClass` / `customPanelClass` | `string` | `''` | 菜单标题项 / 下拉面板外部样式类 |

### vp-dropdown-item Events

| 事件 | 参数 | 说明 |
| --- | --- | --- |
| `update:modelValue` | `value: string \| number` | 选中值变化同步 |
| `change` | `(value, option)` | 选中项改变时触发 |
| `open` / `opened` | — | 开始展开 / 展开动画结束 |
| `close` / `closed` | — | 开始收起 / 收起动画结束 |

### Slots 与方法

- `vp-dropdown-item` 默认插槽透传 `{ close }`，用于构建自定义筛选面板。
- `vp-dropdown-menu` 暴露 `close()`；`vp-dropdown-item` 暴露 `toggle(show?)` 与 `close()`。
