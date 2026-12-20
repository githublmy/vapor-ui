---
pageClass: has-phone-preview
---

# DragCell 拖拽单元格

可拖拽排序容器组件，支持流式标签、单列列表与多列宫格排序。采用「拖拽预览态 + 松手提交态」两阶段设计：拖动中通过 `transform` 实时预览插空动画而不频繁改写外部 `v-model`，松手后一次性提交最新顺序或删除结果；提供长按拖拽与手柄拖拽双模式、尾部固定追加入口与屏幕底部删除栏。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="drag-cell" title="DragCell 拖拽单元格" />

## 基础用法（流式标签排序）

默认 `column="0"` 按横向流式折行排布，长按单元项约 `350ms` 进入拖拽态并微放大预览，轻触内容区仍正常响应 `@click`：

```html
<vp-drag-cell v-model="tagList" @change="onTagChange">
  <template #default="{ item, index }">
    <view class="tag-slot">
      <view class="tag-item" @click="onClickTag(item, index)">
        <text class="tag-text">{{ item }}</text>
      </view>
    </view>
  </template>
</vp-drag-cell>
```

```ts
const tagList = ref(['Vapor', 'TypeScript', '跨端', '暗黑模式'])

function onTagChange(list: string[]) {
  console.log('最新顺序：', list)
}
```

## 宫格排序与单列列表

设置 `:column="3"` 按 3 列等宽网格排布，设置 `:column="1"` 按单列列表排布：

```html
<!-- 三列宫格 -->
<vp-drag-cell v-model="gridList" :column="3">
  <template #default="{ item }">
    <view class="grid-slot">
      <view class="grid-card">
        <text class="grid-title">{{ item.name }}</text>
      </view>
    </view>
  </template>
</vp-drag-cell>

<!-- 单列列表（建议外层预留左右留白，避免长按放大时被边缘裁切） -->
<vp-drag-cell v-model="singleList" :column="1">
  <template #default="{ item }">
    <view class="list-slot">
      <view class="list-card">
        <text class="list-title">{{ item.name }}</text>
      </view>
    </view>
  </template>
</vp-drag-cell>
```

## 底部删除栏与尾部追加入口

开启 `show-close` 后，进入拖拽态时屏幕底部会自动显示红色删除栏（自动适配底部安全区与国际化文案），将元素拖入底部删除栏松手即可删除；搭配 `#append` 插槽可在列表末尾展示固定新增入口（不参与拖拽排序，也不会写入 `v-model`）：

```html
<vp-drag-cell
  v-model="imageList"
  :column="3"
  show-close
  :show-append="imageList.length < 9"
  @delete="onImageDelete"
>
  <template #default="{ item, index }">
    <view class="img-slot">
      <image class="img-item" :src="item" mode="aspectFill" @click="previewImage(index)" />
    </view>
  </template>
  <template #append>
    <view class="img-slot">
      <view class="img-add" @click="chooseImages">
        <vp-icon name="plus" :size="24" type="info" />
      </view>
    </view>
  </template>
</vp-drag-cell>
```

## 自定义删除

支持两种自定义删除方式：通过 `#delete-bar` 插槽与 CSS 变量定制底部拖拽删除栏的外观与交互文案，或关闭 `show-close` 后在卡片内放置自定义关闭按钮实现点击删除（支持二次确认）：

```html
<!-- 方式一：自定义底部删除栏（插槽 + 高度 + 文案 + 主题变量） -->
<view class="custom-del-wrap">
  <vp-drag-cell
    v-model="groupList"
    :column="3"
    show-close
    :delete-bar-height="68"
    delete-text="拖到这里移出分组"
    delete-active-text="松手确认移出"
    @delete="onCustomDelete"
  >
    <template #default="{ item }">
      <view class="card-slot">
        <view class="card-box">
          <text class="card-name">{{ item.name }}</text>
        </view>
      </view>
    </template>
    <template #delete-bar="{ active, text }">
      <view class="bar-inner">
        <vp-icon :name="active ? 'close' : 'delete'" :size="18" color="#ffffff" />
        <view class="bar-texts">
          <text class="bar-title">{{ text }}</text>
          <text class="bar-sub">{{ active ? '松开手指后将从分组移除' : '可随时拖回取消删除' }}</text>
        </view>
      </view>
    </template>
  </vp-drag-cell>
</view>

<!-- 方式二：卡片角标点击删除（可配合二次确认弹窗） -->
<vp-drag-cell v-model="docList" :column="3">
  <template #default="{ item, index }">
    <view class="card-slot">
      <view class="badge-card">
        <view
          class="badge-close"
          <!-- #ifdef WEB -->
          @pointerdown.stop="onNoop"
          <!-- #endif -->
          <!-- #ifndef WEB -->
          @touchstart.stop="onNoop"
          <!-- #endif -->
          @click.stop="onConfirmRemove(item, index)"
        >
          <vp-icon name="close" :size="11" color="#ffffff" />
        </view>
        <text class="badge-title">{{ item.name }}</text>
      </view>
    </view>
  </template>
</vp-drag-cell>
```

```scss
/* 通过 CSS 变量自定义删除栏空闲态与命中态底色 */
.custom-del-wrap {
  --vp-drag-cell-delete-bg: #1e293b;
  --vp-drag-cell-delete-active-bg: #b91c1c;
  --vp-drag-cell-delete-color: #ffffff;
}
```

## 手柄拖拽排序

开启 `handle-mode` 后不再需要长按，仅拖动右侧手柄即可即时排序，内容区可正常点击与滚动页面；不传 `#handle` 插槽时内置默认拖拽图标，传入 `#handle` 可完全自定义手柄样式：

```html
<vp-drag-cell v-model="payList" :column="1" handle-mode @sort="onSort">
  <template #default="{ item, index }">
    <view class="pay-slot">
      <view class="pay-row">
        <text class="pay-rank">{{ index + 1 }}</text>
        <text class="pay-name">{{ item }}</text>
      </view>
    </view>
  </template>
  <template #handle="{ item }">
    <view class="pay-grip">
      <vp-icon name="menu" :size="18" type="info" />
    </view>
  </template>
</vp-drag-cell>
```

> 提示：手柄默认绝对定位在单元项右上角，建议内容区右侧预留空间避免遮挡正文；在微信小程序中自定义 `#handle` 时请保留作用域参数（如 `#handle="{ item }"`）。

## 实例方法控制

通过 ref 获取 `DragCellInstance` 实例，可主动重新测量布局、中断拖拽或读取拖拽状态：

```ts
import type { DragCellInstance } from '@/uni_modules/vapor-ui/components/vp-drag-cell/types'

const dragCellRef = ref<DragCellInstance | null>(null)

await dragCellRef.value?.measure()
dragCellRef.value?.cancelDrag()
const dragging = dragCellRef.value?.isDragging()
```

## 属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `modelValue` (`v-model`) | `any[]` | `[]` | 可拖拽排序的数据源，松手提交后同步最新数组 |
| `column` | `number \| string` | `0` | 网格列数；`> 0` 按等宽网格排布，`0` 按横向流式折行排布 |
| `showClose` | `boolean` | `false` | 是否显示屏幕底部拖拽删除栏，拖入后松手可删除当前项 |
| `showAppend` | `boolean` | `true` | 非拖拽状态下是否显示末尾 `#append` 固定插槽入口 |
| `handleMode` | `boolean` | `false` | 是否启用手柄拖拽模式（无需长按，仅拖动手柄触发排序） |
| `disabled` | `boolean` | `false` | 是否禁用拖拽排序 |
| `longPressDuration` | `number` | `350` | 长按进入拖拽态的延迟时间（ms，仅非手柄模式生效） |
| `activeScale` | `number \| null` | `null` | 拖拽激活项放大倍数；默认长按模式为 `1.12`，手柄模式为 `1` |
| `transitionDuration` | `number` | `200` | 预览排序时其他项位移动画时长（ms） |
| `vibrate` | `boolean` | `false` | 进入拖拽态及滑入底部删除栏时是否触发短震动反馈 |
| `deleteText` | `string` | `''` | 底部删除栏空闲提示文案，留空跟随国际化 `dragCell.deleteIdle` |
| `deleteActiveText` | `string` | `''` | 拖入删除栏时的激活文案，留空跟随国际化 `dragCell.deleteActive` |
| `deleteBarHeight` | `number` | `56` | 底部删除栏主体高度（px，不含底部安全区） |
| `safeAreaInsetBottom` | `boolean` | `true` | 底部删除栏是否自动适配全面屏底部安全区 |
| `zIndex` | `number` | `920` | 底部删除栏层级基数（拖拽浮层自动加 `10`） |
| `customClass` | `string` | `''` | 根节点自定义样式类 |
| `customItemClass` | `string` | `''` | 单元格项自定义样式类 |
| `customHandleClass` | `string` | `''` | 拖拽手柄容器自定义样式类 |
| `customDeleteBarClass` | `string` | `''` | 底部删除栏自定义样式类 |

## 事件

| 事件 | 参数 | 说明 |
| --- | --- | --- |
| `update:modelValue` | `value: any[]` | 排序完成或删除完成后同步 `v-model` |
| `change` | `value: any[]` | 排序完成或删除完成后触发，参数为最新数组 |
| `drag-start` | `payload: DragCellDragStartEvent` | 进入拖拽态时触发（`{ item, index }`） |
| `sort` | `payload: DragCellSortEvent` | 排序位置发生变化并提交时触发（`{ list, fromIndex, toIndex, item }`） |
| `delete` | `payload: DragCellDeleteEvent` | 拖入底部删除栏松手删除后触发（`{ list, index, item }`） |
| `drag-end` | `payload: DragCellDragEndEvent` | 每次拖拽结束时触发（`{ list, fromIndex, toIndex, deleted, changed }`） |

## 插槽

| 插槽 | 作用域参数 | 说明 |
| --- | --- | --- |
| `default` | `{ item, index, dragging, active }` | 渲染每一个可排序项，视觉形态完全自由定制 |
| `append` | — | 列表末尾固定入口，不参与排序与删除，不写入 `v-model` |
| `handle` | `{ item, index, active }` | 手柄模式下的自定义拖拽手柄（不传时内置默认拖拽图标） |
| `delete-bar` | `{ active, text }` | 自定义底部删除栏内容 |

## 方法

| 方法 | 返回值 | 说明 |
| --- | --- | --- |
| `measure()` | `Promise<void>` | 手动重新测量容器与各子项几何布局 |
| `cancelDrag()` | `void` | 主动取消当前拖拽或长按并复位 |
| `isDragging()` | `boolean` | 查询当前是否处于拖拽态 |

## CSS 变量

| 变量 | 默认值（浅色 / 深色） | 说明 |
| --- | --- | --- |
| `--vp-drag-cell-delete-bg` / `--vp-drag-cell-delete-bg-dark` | `#d93633` / `#d93633` | 底部删除栏空闲背景色 |
| `--vp-drag-cell-delete-active-bg` / `--vp-drag-cell-delete-active-bg-dark` | `#c22d2b` / `#c22d2b` | 拖入底部删除栏时的激活背景色 |
| `--vp-drag-cell-delete-color` / `--vp-drag-cell-delete-color-dark` | `#ffffff` / `#ffffff` | 底部删除栏文字颜色 |

## 使用建议

- 宫格与单列模式下建议保持每个单元项尺寸稳定，以获得一致的碰撞手感与插空预览。
- 本组件面向小中型标签组、快捷入口宫格、九宫格图片排序与表单项调序，不适合超长虚拟滚动列表或跨屏自动滚屏拖拽场景。
- 拖动过程中不建议由父组件频繁整体替换 `v-model` 数组，统一在 `change` / `sort` / `delete` 回调后再做外部联动。
