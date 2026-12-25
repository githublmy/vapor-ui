---
pageClass: has-phone-preview
---

# Popover 气泡弹出框

锚定触发元素的轻量浮层组件，集操作菜单（`actions`）、文字提示 Tooltip（`content`）与自定义内容插槽（`#content`）于一体；支持 12 个方位自动定位、空间不足自动翻转、屏幕边缘安全夹紧以及始终指向触发元素中心的动态小三角箭头。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="popover" title="Popover 气泡弹出框" />

## 操作菜单模式

```html
<vp-popover :actions="actions" placement="bottom-start" @select="onSelect">
  <vp-button icon="menu">更多操作</vp-button>
</vp-popover>
```

## 文字提示（Tooltip）

```html
<vp-popover
  theme="dark"
  placement="top"
  content="实付金额已自动扣除满减优惠与积分抵扣，不含运费。"
>
  <vp-button variant="soft" icon="question-circle">费用说明</vp-button>
</vp-popover>
```

## 自定义内容与受控开关

```html
<vp-popover v-model="open" placement="bottom-end" overlay>
  <vp-button>自定义气泡</vp-button>
  <template #content="{ close }">
    <view class="tip-card">
      <text>任意自定义图文内容</text>
      <vp-button size="mini" @click="close">知道了</vp-button>
    </view>
  </template>
</vp-popover>
```

## API

### Props

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `v-model` | `boolean \| null` | `null` | 受控显隐状态；不传或 `null` 时走非受控点击切换 |
| `content` | `string` | `''` | 文字提示内容（Tooltip 模式） |
| `actions` | `PopoverAction[]` | `[]` | 操作菜单项数组（`{ text, value?, icon?, color?, disabled?, badge?, dot?, divided? }`） |
| `placement` | `PopoverPlacement` | `'bottom'` | 12 个弹出方位：`top` / `bottom` / `left` / `right` 及 `-start` / `-end` 后缀 |
| `theme` | `'light' \| 'dark'` | `'light'` | 视觉主题：`light` 跟随系统浅/深色，`dark` 恒为深色高对比气泡 |
| `trigger` | `'click' \| 'manual'` | `'click'` | 触发方式：点击触发器切换 / 手动受控 |
| `showArrow` | `boolean` | `true` | 是否显示指向触发锚点的小三角箭头 |
| `autoFlip` | `boolean` | `true` | 首选方位剩余空间不足且对侧更充裕时自动翻转 |
| `offset` | `number` | `10` | 气泡与触发锚点间距（`px`） |
| `maxWidth` | `number \| string` | `240` | 气泡最大宽度 |
| `overlay` | `boolean` | `false` | 是否显示半透明暗色背景遮罩 |
| `closeOnClickOutside` | `boolean` | `true` | 点击气泡外部是否自动关闭 |
| `closeOnClickAction` | `boolean` | `true` | 点击菜单项后是否自动关闭 |
| `disabled` | `boolean` | `false` | 是否禁用弹出 |
| `block` | `boolean` | `false` | 触发容器是否铺满父级宽度 |
| `zIndex` | `number` | `9400` | 浮层基础层级 |
| `customClass` / `customPanelClass` | `string` | `''` | 根节点 / 气泡卡片外部样式类 |

### Events

| 事件 | 参数 | 说明 |
| --- | --- | --- |
| `update:modelValue` | `value: boolean` | 显隐变化同步 |
| `open` | — | 气泡打开时触发 |
| `close` | — | 气泡关闭时触发 |
| `select` | `(action: PopoverAction, index: number)` | 点击操作菜单项时触发 |

### Slots

| 插槽 | 作用域 | 说明 |
| --- | --- | --- |
| `default` | — | 触发元素 |
| `content` | `{ close: () => void }` | 自定义浮层内容 |
| `action` | `{ action: PopoverAction, index: number }` | 自定义单个操作菜单项 |

### 方法（ref）

| 方法 | 说明 |
| --- | --- |
| `open()` / `close()` / `toggle()` | 打开 / 关闭 / 切换气泡 |
| `updatePosition()` | 重新测量锚点与气泡尺寸并刷新定位 |
