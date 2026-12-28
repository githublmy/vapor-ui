---
pageClass: has-phone-preview
---

# LoadMore 加载更多

独立的列表底部状态栏组件，适用于页面原生滚动（`onReachBottom`）、自定义列表或非 `vp-page-list` 场景；支持 `loadmore` / `loading` / `nomore` / `error` 四种状态、旋转圆环与三点脉冲双加载形态、两侧装饰分割线、圆点收尾与底部安全区适配。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="load-more" title="LoadMore 加载更多" />

## 基础用法

```html
<vp-load-more
  :status="status"
  @loadmore="fetchNextPage"
  @retry="fetchNextPage"
/>
```

## 指示器形态与收尾样式

```html
<!-- 三点脉冲加载态 -->
<vp-load-more status="loading" loading-mode="dots" loading-text="拼命加载中…" />

<!-- 极简圆点收尾 -->
<vp-load-more status="nomore" is-dot />

<!-- 虚线分隔 -->
<vp-load-more status="nomore" line-style="dashed" nomore-text="已经到底啦" />

<!-- 无两侧分割线 + 底部安全区 -->
<vp-load-more status="loadmore" :line="false" safe-area-inset-bottom @loadmore="loadMore" />
```

## API

### Props

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `status` | `'loadmore' \| 'loading' \| 'nomore' \| 'error'` | `'loadmore'` | 当前加载状态 |
| `loadmoreText` | `string \| null` | 语言包默认 | `loadmore` 状态文案 |
| `loadingText` | `string \| null` | 语言包默认 | `loading` 状态文案 |
| `nomoreText` | `string \| null` | 语言包默认 | `nomore` 状态文案 |
| `errorText` | `string \| null` | 语言包默认 | `error` 状态文案 |
| `loadingMode` | `'circular' \| 'dots'` | `'circular'` | 加载指示器样式 |
| `line` | `boolean` | `true` | 非 `loading` 状态是否显示两侧分割线 |
| `lineStyle` | `'solid' \| 'dashed' \| 'dotted'` | `'solid'` | 两侧分割线线型 |
| `isDot` | `boolean` | `false` | `nomore` 状态是否以极简圆点替代文字 |
| `iconSize` | `number \| string` | `15` | 加载器与重试图标尺寸 |
| `color` | `string` | `''` | 自定义文字颜色 |
| `iconColor` | `string` | `''` | 自定义加载器与图标颜色 |
| `lineColor` | `string` | `''` | 自定义分割线颜色 |
| `fontSize` | `number \| string` | `''` | 自定义文字字号 |
| `marginTop` | `number \| string` | `''` | 上外边距（数字按 `px`） |
| `marginBottom` | `number \| string` | `''` | 下外边距（数字按 `px`） |
| `safeAreaInsetBottom` | `boolean` | `false` | 是否叠加底部安全区占位 |
| `customClass` | `string` | `''` | 根节点外部样式类 |

### Events

| 事件 | 参数 | 说明 |
| --- | --- | --- |
| `loadmore` | — | `status="loadmore"` 时点击触发 |
| `retry` | — | `status="error"` 时点击触发 |
| `click` | `status: LoadMoreStatus` | 任意状态下点击触发 |

### Slots

| 插槽 | 作用域参数 | 说明 |
| --- | --- | --- |
| `default` | `{ status, text }` | 完全自定义中间状态区 |
| `loadmore` / `loading` / `nomore` / `error` | — | 按状态分别定制展示内容 |

## 样式定制

| CSS 变量 | 说明 |
| --- | --- |
| `--vp-load-more-text-color` / `--vp-load-more-text-color-dark` | 常规状态文字颜色 |
| `--vp-load-more-action-color` / `--vp-load-more-action-color-dark` | `loadmore` 交互文字颜色 |
| `--vp-load-more-error-color` / `--vp-load-more-error-color-dark` | `error` 重试文字颜色 |
| `--vp-load-more-line-color` / `--vp-load-more-line-color-dark` | 两侧装饰分割线颜色 |
| `--vp-load-more-dot-color` / `--vp-load-more-dot-color-dark` | 圆点收尾颜色 |
