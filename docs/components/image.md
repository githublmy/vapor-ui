---
pageClass: has-phone-preview
---

# Image 图片

增强图片组件，在原生 image 基础上增加**加载中/失败占位**、**失败重试**与**预设圆角**，支持所有原生 `mode` 缩放模式。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="image" title="Image 图片" />

## 基础用法

```html
<vp-image src="https://example.com/photo.png" style="width: 200px; height: 150px;" />
```

组件默认铺满父容器（`width: 100%; height: 100%`），建议显式设置宽高。

## 圆角 radius

`radius` 默认为 `small`，支持 6 档预设（`none` / `small` / `medium` / `large` / `pill` / `circle`）或直接传数字（px）：

```html
<vp-image src="..." radius="medium" style="width: 100px; height: 100px;" />
<vp-image src="..." radius="pill" style="width: 120px; height: 48px;" />
<vp-image src="..." radius="circle" style="width: 80px; height: 80px;" />
<vp-image src="..." :radius="16" style="width: 100px; height: 100px;" />
```

圆形头像用 `radius="circle"` 并保证宽高相等：

| 档位 | 值 |
| --- | --- |
| `none` | 0 |
| `small` | 4px |
| `medium` | 8px |
| `large` | 12px |
| `pill` | 999px（胶囊） |
| `circle` | 50%（圆形，宽高相等时为正圆，否则为椭圆） |

## 缩放模式 mode

`mode` 完全沿用官方 `image` 组件的裁剪 / 缩放模式，全部合法值与官方保持一致，行为也相同（详见[官方文档](https://doc.dcloud.net.cn/uni-app-x/component/image.html)）。下表仅列出常用值：

| 值 | 说明 |
| --- | --- |
| `scaleToFill`（默认） | 不保持纵横比，拉伸填满 |
| `aspectFit` | 保持纵横比，长边完整显示 |
| `aspectFill` | 保持纵横比，短边完整显示，另一方向裁剪 |
| `widthFix` | 宽度不变，高度自动变化 |
| `heightFix` | 高度不变，宽度自动变化 |
| `top` / `bottom` / `center` / `left` / `right` | 不缩放，只显示对应区域 |
| `top left` / `top right` / `bottom left` / `bottom right` | 不缩放，只显示对应角落区域 |

> 使用 `widthFix` / `heightFix` 时只设置其中一维尺寸，另一维由图片原图比例自动决定；不要再给另一维设置固定尺寸，否则会覆盖自适应的结果。

## 加载状态

组件自动跟踪三种状态：**loading**（加载中）→ **loaded**（成功）/**error**（失败）。

- **加载中**：显示灰色占位背景 + `loadingText` 提示文字；
- **加载失败**：显示失败图标 + `errorText` 提示文字，**点击失败占位层可重试**；
- **加载成功**：占位层消失，显示图片本体。

```html
<vp-image
  src="https://example.com/photo.png"
  loading-text="图片加载中..."
  error-text="图片加载失败，点击重试"
  style="width: 200px; height: 150px;"
  @retry="onRetry"
/>
```

### 自定义占位插槽

通过 `loading` / `error` 插槽可完全替换默认占位内容：

```html
<vp-image src="..." style="width: 200px; height: 150px;">
  <template #loading>
    <view class="my-loading">
      <vp-icon name="sync" :size="20" type="info" />
      <text>加载中…</text>
    </view>
  </template>
  <template #error>
    <view class="my-error">
      <text>自定义失败提示</text>
    </view>
  </template>
</vp-image>
```

## 动态切换图片

`src` 变化时组件会自动重置为 loading 状态并重新加载：

```html
<vp-image :src="currentUrl" style="width: 200px; height: 150px;" />
```

## 属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `src` | `string` | `''` | 图片资源地址，支持 /static 路径与网络地址 |
| `mode` | `ImageMode` | `'scaleToFill'` | 裁剪缩放模式，完全沿用官方 `image`，合法值与行为一致 |
| `radius` | `'none' \| 'small' \| 'medium' \| 'large' \| 'pill' \| 'circle' \| number` | `'small'` | 圆角尺寸，预设档位或数字（px） |
| `lazyLoad` | `boolean` | `true` | 图片懒加载，仅 `page` 与 `scroll-view` 下生效；仅微信小程序、支付宝小程序、iOS 支持（Android 默认懒加载不支持修改，Web 与 HarmonyOS 蒸汽模式不支持） |
| `fadeShow` | `boolean` | `false` | 图片显示动画效果；仅 Android 支持（Web、小程序、iOS、HarmonyOS 不支持） |
| `loadingText` | `string` | `'加载中...'` | 加载中提示文字 |
| `errorText` | `string` | `'加载失败'` | 加载失败提示文字 |
| `customClass` | `string` | `''` | 根节点附加样式类 |

> **原生属性兼容性说明**：`lazyLoad` 与 `fadeShow` 直接透传原生 `image` 组件能力，组件内部已按平台做条件编译（详见[官方文档](https://doc.dcloud.net.cn/uni-app-x/component/image.html)）：
> - `lazyLoad`：仅在微信小程序、支付宝小程序、iOS 下绑定原生 `lazy-load`；Android 端默认懒加载且不支持修改，Web 与 HarmonyOS 蒸汽模式不支持该属性。
> - `fadeShow`：仅在 Android 端绑定原生 `fade-show`；Web、小程序、iOS、HarmonyOS 不支持该属性。

## 事件

| 事件名 | 参数 | 说明 |
| --- | --- | --- |
| `load` | `ImageLoadEvent` | 图片加载成功时触发，`detail` 含 `width` / `height` |
| `error` | `ImageErrorEvent` | 图片加载失败时触发，`detail.errMsg` 为错误信息 |
| `retry` | - | 点击失败占位层重试时触发 |

事件与内置占位互不影响：失败时既会显示内置占位，也会触发 `error` 事件，方便在业务层做降级处理（埋点、切换备用图、提示等）。

```html
<vp-image
  src="https://example.com/photo.png"
  style="width: 200px; height: 150px;"
  @load="onLoad"
  @error="onError"
  @retry="onRetry"
/>
```

```ts
// 加载成功：常用于获取原图尺寸做布局适配
function onLoad(event: ImageLoadEvent) {
  console.log('图片尺寸', event.detail.width, event.detail.height)
}

// 加载失败：在这里处理失败后的业务逻辑
function onError(event: ImageErrorEvent) {
  console.error('图片加载失败', event.detail.errMsg)
  // 例如：打点上报、把 src 换成备用图、展示页面级空态等
}

// 用户点击失败占位触发重试，可在此上报或做前置检查
function onRetry() {
  console.log('用户点击了重试')
}
```

> 若希望连占位样式也完全自定义，配合 `error` 插槽使用即可。

## 插槽

| 插槽名 | 说明 |
| --- | --- |
| `loading` | 自定义加载中占位内容 |
| `error` | 自定义加载失败占位内容 |
