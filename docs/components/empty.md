---
pageClass: has-phone-preview
---

# Empty 空状态

独立的空状态占位组件，内置数据为空、搜索无果、网络异常、加载失败、无权限 5 种预设，并支持自定义图片、标题与快捷操作按钮。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="empty" title="Empty 空状态" />

## 基础用法

```html
<vp-empty />
<vp-empty type="search" />
<vp-empty type="network" button-text="重新加载" @action="reload" />
```

## 自定义插槽

```html
<vp-empty icon="shopping" title="购物车还是空的" description="去逛逛热门好物吧">
  <vp-button size="small" round @click="goHome">去逛逛</vp-button>
</vp-empty>
```

## API

### Props

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `type` | `default \| search \| network \| error \| permission` | `'default'` | 预设场景，决定默认图标与默认描述 |
| `icon` | string | `''` | 覆盖预设图标名，取自 `vp-icon` |
| `iconSize` | number \| string | `48` | 图标尺寸 |
| `image` | string | `''` | 自定义图片地址，传入后替代图标 |
| `imageSize` | number \| string | `120` | 自定义图片尺寸 |
| `title` | string | `''` | 可选主标题 |
| `description` | `string \| null` | `null` | 描述文案，未传时回退预设文案；显式传空串 `""` 可隐藏 |
| `buttonText` | string | `''` | 底部快捷按钮文案，传非空值时渲染 `vp-button` |
| `buttonType` | `primary \| success \| warning \| danger \| info` | `'primary'` | 快捷按钮语义色 |
| `buttonVariant` | `solid \| plain \| soft` | `'soft'` | 快捷按钮变体 |
| `customClass` | string | `''` | 根节点样式类 |

### Events

| 事件 | 参数 | 说明 |
| --- | --- | --- |
| `action` | — | 点击内置快捷按钮时触发 |

### Slots

| 插槽 | 说明 |
| --- | --- |
| `image` | 自定义顶部视觉区域 |
| `description` | 自定义描述文字区域 |
| `default` | 自定义底部操作区（优先于 `buttonText`） |

## 样式定制

| CSS 变量 | 说明 |
| --- | --- |
| `--vp-empty-icon-bg` / `--vp-empty-icon-bg-dark` | 默认图标圆形底色 |
| `--vp-empty-title-color` / `--vp-empty-title-color-dark` | 主标题文字色 |
| `--vp-empty-desc-color` / `--vp-empty-desc-color-dark` | 描述文字色 |
