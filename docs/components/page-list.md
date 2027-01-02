---
pageClass: has-phone-preview
---

# PageList 分页列表

分页列表容器：内置下拉刷新（三态文案）、上滑加载更多、加载中 / 没有更多 / 加载失败重试 / 空态，以及滚动后出现的回到顶部按钮。分页数据由传入的 `request` 函数拉取，组件内部基于 `list-view` + 同文件 `list-item` 实现虚拟列表回收复用，单行内容由默认作用域插槽渲染。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | 5.38 | 5.38 | 5.38 | 5.38 |

<PhonePreview name="page-list" title="PageList 分页列表" />

## 基础用法

页面根节点需要有确定高度（如 `flex: 1`），组件靠 `flex: 1` 撑满剩余空间。组件内部已自动包裹 `list-item` 与 `v-for`（默认按 `item-key="id"` 提取唯一键并触发 App 蒸汽模式回收复用），使用方在默认插槽中直接编写单行内容即可：

```html
<view style="flex: 1">
	<vp-page-list :request="requestPage" :page-size="20" item-key="id">
		<template #default="{ item, index }">
			<view class="row">
				<text>{{ item.title }}</text>
			</view>
		</template>
	</vp-page-list>
</view>
```

## 请求函数

`request(page, size)` 返回 Promise（或直接返回值），`page` 从 1 开始。返回值支持两种形式：

```ts
// 1. 直接返回数组：返回条数 < pageSize 视为没有更多
function requestPage(page: number, size: number) {
	return api.getList({ page, size })
}

// 2. 返回对象：hasMore 优先，其次按 total 判断
async function requestPage(page: number, size: number) {
	const res = await api.getList({ page, size })
	return { list: res.rows, total: res.total }
}
```

请求 reject 或同步抛错都会进入失败态：

- 列表为空（首屏失败）时，空态区显示失败图标 + 带刷新图标的重试胶囊（文案使用 `errorText`，可通过 `error` 插槽自定义），点击整块区域重试；
- 列表非空时下拉刷新第 1 页失败，保留旧列表与原底部状态，在列表顶部展示带告警与刷新图标的可点击重试提示条（文案支持 `refreshErrorText`，结构可通过 `refresh-error` 插槽自定义）；
- 加载更多（第 2 页及以后）失败时，底部状态条显示带刷新图标的重试胶囊按钮；
- 静默刷新（`silentRefresh()`）失败时保持旧列表与原状态不变，仅派发 `@error`。

空态（`empty`）与首屏失败（`error`）在视口撑满的居中容器内渲染，默认内置中性灰图标、旋转加载圆环、下拉箭头旋转指示与透明底描边重试胶囊；自定义首屏加载（`loading`）采用顶部对齐 + `min-height` 撑满容器，便于直接放置骨架屏而不被悬空或裁切。

## 常见用法

**切换数据维度（如顶部 tab）**：组件不会监听 `request` 变化，切换后调 `reload()` 清空列表并重新请求第 1 页。

```html
<vp-tabs v-model="activeTab" :items="TABS" @change="onTabChange"></vp-tabs>
<vp-page-list ref="listRef" :request="requestByType">
	<template #default="{ item }">
		<view class="row">
			<text>{{ item.title }}</text>
		</view>
	</template>
</vp-page-list>
```

```ts
const listRef = ref<any>(null)

function requestByType(page : number, size : number) {
	// 读当前 activeTab 对应的数据维度
	return api.getList({ page, size, type: activeTab.value })
}

function onTabChange() : void {
	listRef.value?.reload()
}
```

**自定义插槽**：`refresher` 作用域给出 `text` / `refreshing` / `distance`，`empty`、`loading` 与 `back-top` 无作用域。

```html
<vp-page-list :request="requestPage" :refresher-threshold="72" :back-top-show-distance="120">
	<template #default="{ item }">
		<view class="row"><text>{{ item.title }}</text></view>
	</template>
	<template #refresher="{ text, refreshing, distance }">
		<view class="my-refresher">
			<vp-icon :name="refreshing ? 'sync' : 'reload'" :size="16" type="primary" />
			<text>{{ text }}（{{ distance }}px）</text>
		</view>
	</template>
	<template #loading>
		<view class="my-loading">
			<vp-icon name="sync" :size="20" type="primary" />
			<text>正在加载列表数据…</text>
		</view>
	</template>
	<template #empty>
		<vp-icon name="frown" :size="28" type="info" />
		<text>还没有任何记录</text>
	</template>
	<template #back-top>
		<vp-icon name="totop" :size="20" />
	</template>
</vp-page-list>
```

> 同一组件既有默认插槽又有具名插槽时，全部写成 `<template>` 形式，否则编译报 `Mixed v-slot usage`。

**手动触发首次加载**：`auto-load="false"` 时组件挂载后不请求，由业务在合适时机调 `reload()`（或 `loadMore()`）拉起第 1 页。

```html
<vp-page-list :auto-load="false" :page-size="10" :request="requestPage">…</vp-page-list>
```

```ts
function loadFirstPage() : void {
	listRef.value?.reload()
}
```

**仅列表模式（`list-only`）**：只想复用虚拟列表能力、不需要分页交互时，开启 `list-only` 并直接传入 `:list` 数组（无需传 `request`），组件会强制关闭下拉刷新、上拉加载，并隐藏加载中、没有更多、空态、首屏失败及顶部刷新失败提示；回到顶部按钮默认关闭（如需显示可显式传 `:show-back-top="true"`）：

```html
<vp-page-list list-only :list="items" item-key="id">
	<template #default="{ item }">
		<view class="row">
			<text>{{ item.title }}</text>
		</view>
	</template>
</vp-page-list>
```

## 触底事件（`@scrolltolower`）与加载更多（`@load-more`）

组件同时提供 `@scrolltolower` 和 `@load-more` 两个事件，二者处于不同语义层级，互不冲突：

- **`@scrolltolower(event)`**：透传底层 `list-view` 的物理滚动触底事件（参数 `UniScrollToLowerEvent`，距离由 `lower-threshold` 控制），**所有模式与状态下滚动到底部都会触发**。适合游标分页、外部 Store / `:list` 自管加载、完读埋点、阅读解锁按钮、触底切换分类等场景。
- **`@load-more(page)`**：组件内部的分页业务事件（参数为即将请求的页码 `page`），仅在**常规 `:request` 分页模式**下触发加载第 2 页及以上时派发，且内置状态门控与防重入（`loading` / `noMore` / 刷新中不会重复触发）。

### 触发时机对比

| 交互场景 | `@scrolltolower` | `@load-more` | 说明 |
| --- | :---: | :---: | --- |
| `:request` 模式，`status === 'more'` 且未在刷新/下拉中滚动触底 | 触发（先） | 触发（后） | 物理触底后自动进入内部 `loadMore()`，两者顺序触发 |
| `:request` 模式，`noMore` / `loading` / `error` / `idle` 或刷新中滚动触底 | 触发 | 不触发 | 物理触底照常上报，但不触发翻页请求 |
| `list-only` 或受控 `:list` 模式滚动触底 | 触发 | 不触发 | 内部不接管分页，交由业务自行处理 |
| 点击底部「上滑加载更多」或主动调用 `ref.loadMore()` | 不触发 | 触发 | 非滚动触底，仅派发分页业务事件 |
| 第 2 页及以后加载失败后点击重试或调用 `ref.retry()` | 不触发 | 触发 | 重试对应失败页码 |

::: tip 使用建议
- 组件托管标准 `page / size` 分页（传 `:request`）时，监听 `@load-more` / `@success` 即可；如需顺带统计触底次数或做埋点，可同时监听 `@scrolltolower`，但**不要**在 `@scrolltolower` 中再手动发一遍分页请求。
- 自管数据或使用游标分页时，传 `list-only :list="items"`（不传 `:request`）并监听 `@scrolltolower`，可完全自主控制追加时机与防重逻辑。
:::

### 示例：常规分页同时监听 `@scrolltolower` 与 `@load-more`（对应演示示例 9）

在常规 `:request` 分页模式下，可同时监听 `@scrolltolower`（如计数/埋点）与 `@load-more`（感知翻页请求）：滚动到第 1 页底部时，先触发 `@scrolltolower`，再由组件自动触发 `@load-more(2)` 并请求第 2 页；当数据全部加载完进入 `noMore` 后再次触底，仍会触发 `@scrolltolower` 而不会再触发 `@load-more`。

```html
<vp-page-list
	ref="fullListRef"
	:request="requestPage"
	:page-size="10"
	@scrolltolower="onScrollToLower"
	@load-more="onLoadMore"
	@success="onSuccess"
>
	<template #default="{ item }">
		<view class="row"><text>{{ item.title }}</text></view>
	</template>
</vp-page-list>
```

```ts
const lowerCount = ref<number>(0)

function onScrollToLower(e : UniScrollToLowerEvent) : void {
	lowerCount.value = lowerCount.value + 1
	// 仅做埋点或状态记录，不重复发起分页请求
}

function onLoadMore(page : number) : void {
	console.log('开始请求第', page, '页')
}
```

### 示例：`list-only` 自管数据触底增量加载（对应演示示例 11）

在 `list-only` + 受控 `:list` 模式下，组件关闭内置分页交互，直接通过 `@scrolltolower` 自行拉取下一批数据并追加到数组；达到数据上限后，继续滚动到底部仍会持续派发 `@scrolltolower`：

```html
<vp-page-list
	ref="lowerListRef"
	list-only
	:list="items"
	item-key="id"
	:lower-threshold="80"
	@scrolltolower="onReachBottom"
>
	<template #default="{ item }">
		<view class="row"><text>{{ item.title }}</text></view>
	</template>
</vp-page-list>
```

```ts
const items = ref<any[]>(initialItems)
const hitCount = ref<number>(0)
let loading = false

async function onReachBottom(e : UniScrollToLowerEvent) : Promise<void> {
	hitCount.value = hitCount.value + 1
	if (loading || items.value.length >= 30) return
	loading = true
	try {
		const more = await fetchNextBatch(items.value.length)
		items.value = items.value.concat(more)
	} finally {
		loading = false
	}
}
```

## 属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `request` | `(page, size) => any` | - | 分页请求函数（配合 `list` / `setList()` 仅做列表展示时可不传） |
| `list` | `any[]` | - | 直接传入的列表数据（响应式直连零拷贝，支持 `push` / `splice` / 原地替换 / `sort` / 重新赋值，传入后不触发自动请求） |
| `listOnly` | `boolean` | `false` | 仅显示列表模式：开启后强制关闭下拉刷新与上拉加载，并隐藏加载中 / 没有更多 / 空态 / 错误提示等所有非列表状态 |
| `pageSize` | `number` | `20` | 每页条数 |
| `itemKey` | `string \| ((item, index) => string \| number)` | `'id'` | 每行唯一 `:key` 的字段名或取值函数（取不到值时兜底下标，建议保证数据含唯一键避免 iOS 顺序错乱） |
| `itemType` | `string \| ((item, index) => number)` | `''` | 可选，多样式卡片按不同整数拆分 `list-item` 复用缓存池（请避开组件内置的 `9001`～`9005`；未配置时统一为 `0`） |
| `autoLoad` | `boolean` | `true` | 挂载后是否自动加载第一页 |
| `refresherEnabled` | `boolean` | `true` | 是否开启下拉刷新 |
| `refresherThreshold` | `number` | `50` | 下拉刷新触发阈值（px），刷新区高度与之一致 |
| `refresherMaxDragDistance` | `number` | `0`（自动取阈值 × 1.5，即 `75`） | 下拉刷新最大拖拽距离（px，不小于 `refresherThreshold`）；App / 小程序透传至 `list-view`，Web 端作为指数阻尼下拉的渐近上限 |
| `refresherBackground` | `string` | `'transparent'` | 刷新区背景色 |
| `lowerThreshold` | `number` | `100` | 距底部多少 px 触发 `scrolltolower` 及加载更多 |
| `showScrollbar` | `boolean` | `false` | 是否显示滚动条 |
| `scrollWithAnimation` | `boolean` | `true` | 滚动定位（如回到顶部）是否使用过渡动画 |
| `showBackTop` | `boolean` | `true`（`listOnly` 时默认 `false`） | 是否启用回到顶部按钮（两种模式均支持显式传入 `true` / `false` 覆盖） |
| `backTopShowDistance` | `number` | `400` | 滚动超过该距离后显示回到顶部 |
| `backTopHideDistance` | `number` | `300` | 滚动低于该距离后隐藏回到顶部（若不小于显示阈值，内部自动按 `backTopShowDistance * 0.75` 兜底，避免临界闪烁） |
| `loadingText` | `string` | `'正在加载…'` | 加载中文案 |
| `moreText` | `string` | `'上滑加载更多'` | 可继续加载时的文案（内容不足一屏时也支持直接点击触发加载） |
| `noMoreText` | `string` | `'没有更多了'` | 没有更多文案 |
| `errorText` | `string` | `'加载失败，点击重试'` | 加载失败重试文案 |
| `refreshErrorText` | `string` | `''` | 已有数据时顶部下拉刷新失败提示条文案（为空时回退使用 `errorText`） |
| `emptyText` | `string` | `'暂无数据'` | 空数据文案 |
| `refresherPullingText` | `string` | `'下拉刷新'` | 下拉未达阈值文案 |
| `refresherReleaseText` | `string` | `'松开立即刷新'` | 超过阈值文案（仅 App / Web 生效，微信小程序端不支持 `refresherpulling` 事件） |
| `refresherRefreshingText` | `string` | `'正在刷新…'` | 刷新中文案 |
| `emptyHeight` | `number` | `320` | 空态高度兜底值（px）。正常按列表视口实测高度撑满，测量失败时才用它 |
| `safeAreaInsetBottom` | `boolean` | `false` | 是否适配底部安全区（全屏无 tabBar 页面建议开启，避免底部状态条与回到顶部按钮贴近手势条） |
| `customClass` | `string` | `''` | 根节点样式类 |
| `customListClass` | `string` | `''` | `list-view` 样式类 |
| `customStatusClass` | `string` | `''` | 加载状态条样式类 |
| `customEmptyClass` | `string` | `''` | 空态 / 首屏失败 / 首屏加载容器样式类 |
| `customBackTopClass` | `string` | `''` | 回到顶部按钮样式类 |
| `customRefreshErrorClass` | `string` | `''` | 顶部下拉刷新失败提示条样式类 |

> 修改 `request` / `pageSize` 不会自动重新加载，需要时请调用 `reload()`。

## 事件

| 事件 | 说明 | 参数 |
| --- | --- | --- |
| `refresher-refresh` | 触发下拉刷新（请求发出前） | - |
| `load-more` | 开始加载更多（含失败重试第 2 页及以后） | 即将请求的页码 |
| `success` | 一次请求成功 | `{ page, list, hasMore, total }`（`total` 为 -1 表示请求未提供） |
| `error` | 一次请求失败 | `{ page, error }` |
| `to-top` | 点击回到顶部 | - |
| `scroll` | 列表滚动时触发 | `UniScrollEvent` |
| `scrolltolower` | 列表滚动到底部时触发（受 `lowerThreshold` 控制，分页与 `listOnly` / `:list` 模式均透传） | `UniScrollToLowerEvent` |

## 插槽

| 插槽 | 说明 | 参数 |
| --- | --- | --- |
| `default` | 单条列表项内容（组件内部已包裹 `list-item` 并处理回收复用） | `{ item, index }` |
| `empty` | 空态内容（首屏加载中与失败时不使用） | - |
| `loading` | 自定义首屏加载中内容（如骨架屏或加载动效；顶部对齐且按 `min-height` 撑满） | - |
| `error` | 自定义首屏加载失败内容 | `{ retry }` |
| `refresh-error` | 自定义顶部下拉刷新失败提示条内容（已有数据时刷新第 1 页失败） | `{ retry }` |
| `status` | 自定义底部加载状态条内容 | `{ status, retry, loadMore }` |
| `refresher` | 自定义刷新区 | `{ text, refreshing, distance }` |
| `back-top` | 自定义回到顶部按钮内容 | - |

## 组件方法

通过 ref 调用（组件目录内 `types.ts` 导出了 `PageListInstance`、`PageListStatus`、`PageListItemKey`、`PageListItemType`、`PageListSuccessEvent`、`PageListErrorEvent`、`PageListSetListOptions` 供 TypeScript 标注）：

| 方法 | 说明 |
| --- | --- |
| `refresh()` | 刷新第一页（开启 `refresherEnabled` 时带下拉刷新动画，关闭时退化为普通第 1 页加载；两种模式均派发 `refresher-refresh` 事件并允许打断第 2 页及以后的翻页加载） |
| `silentRefresh()` | 静默刷新第一页（不清空列表、不弹下拉动画，成功后无缝替换；失败时保留旧数据与状态；进行中会暂停翻页加载） |
| `loadMore()` | 加载下一页；刷新中、静默刷新中、加载中、没有更多、失败状态下忽略 |
| `retry()` | 失败后重试；同时存在顶部刷新失败与底部翻页失败时，优先重试顶部刷新 |
| `reload()` | 清空列表并重新加载第一页 |
| `scrollToTop()` | 滚动回顶部 |
| `setList(nextList, options?)` | 手动更新当前列表数据（局部增删改，不丢失滚动位置）；`options` 可选传 `{ total?, status?, pageNo?, abortPending? }` 同步分页状态（`abortPending` 默认 `true`，自动作废在途请求避免旧响应回写覆盖） |
| `measure()` | 重新测量列表视口高度（横竖屏旋转、分屏或容器由隐藏变为可见后调用） |
| `getList()` / `getPageNo()` / `getTotal()` / `getStatus()` / `isRefreshing()` | 读取当前列表（浅拷贝，更新请调 `setList`）、页码、总数（未提供时为 0）、状态（`idle` / `more` / `loading` / `noMore` / `error`）、是否刷新中 |

## 主题变量

| 变量 | 说明 |
| --- | --- |
| `--vp-page-list-status-color` | 状态条文字色 |
| `--vp-page-list-divider-color` | 没有更多状态左右分割线色 |
| `--vp-page-list-spinner-color` / `--vp-page-list-spinner-track` | 加载/刷新旋转圆环高亮色 / 轨道色（默认中性灰） |
| `--vp-page-list-retry-color` / `--vp-page-list-retry-bg` / `--vp-page-list-retry-border` | 重试胶囊按钮文字 / 底色（默认 `transparent`）/ 描边 |
| `--vp-page-list-empty-color` | 空态文字色 |
| `--vp-page-list-refresher-color` | 刷新区文字色 |
| `--vp-page-list-refresh-error-bg` / `--vp-page-list-refresh-error-color` | 已有数据时顶部刷新失败提示条底色 / 文字色 |
| `--vp-page-list-back-top-bg` | 回到顶部按钮底色，默认 `rgba(0,0,0,0.5)`，图标固定白色（深浅色一致） |
| `--vp-page-list-back-top-right` / `--vp-page-list-back-top-bottom` | 回到顶部按钮右侧 / 底部定位间距，默认 `16px` / `24px` |

深色模式对应变量加 `-dark` 后缀（`--vp-page-list-back-top-*` 除外，深浅色共用）。

## 说明

> 组件基于内置 `list-view` / `list-item` 实现，支持 App（Android / iOS / HarmonyOS）、Web 与微信小程序。`list-view` 在 App 端不支持 `padding`，左右留白请加在默认插槽内的行容器元素上；组件内部状态条、首屏失败、空态、首屏加载与纯列表安全区分别保留了 `list-item` 的 `type` 值 `9001`～`9005`，使用 `itemType` 自定义多类型卡片时请避开该范围。
>
> **原生能力平台差异**（组件内部已按平台条件编译，详见[官方文档](https://doc.dcloud.net.cn/uni-app-x/component/list-view.html)）：
> - `direction`、`refresher-max-drag-distance`、`@scrollend`：仅在 App 与微信小程序下绑定原生属性/事件；Web 端默认竖向滚动，回顶锁由 `@scroll` 与定时兜底解除。
> - 下拉刷新交互：App 与微信小程序使用原生 `list-view` 下拉刷新；Web 端内置自定义指数阻尼下拉刷新（基于 `translate3d` 合成与 `requestAnimationFrame` 合帧驱动），默认按 `refresherThreshold`（`50px`）触发、`refresherMaxDragDistance`（默认 `75px`）作为渐近上限，并支持 `refresher` 插槽与 `refresherBackground`。
> - `@refresherpulling`：仅在 App 端绑定原生事件；Web 端由内部阻尼手势同步 `refresher` 插槽的 `distance` 与状态文案；微信小程序端 `list-view` 不支持该事件，下拉过程中不会切换「松开立即刷新」文案与实时 `distance`。
>
> **回收复用与吸顶说明**：组件已将 `list-view` 与第一个带 `:key` 的 `list-item v-for` 封装在同一 `.uvue` 文件内，App 蒸汽模式下默认触发编译期 DOM / 实例回收复用，并在动态切换系统/应用深浅色主题时自动刷新回收池且保持当前滚动位置；若行内子组件存在不受 props 控制的内部状态，请在子组件 `onReuse` 生命周期中重置。若业务需要在 `list-view` 下直接插入 `sticky-header` / `sticky-section`，请在业务页面直接编写 `list-view`。
