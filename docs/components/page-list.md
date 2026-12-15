---
pageClass: has-phone-preview
---

# PageList 分页列表

分页列表容器：内置下拉刷新（三态文案）、上滑加载更多、加载中 / 没有更多 / 加载失败重试 / 空态，以及滚动后出现的回到顶部按钮。分页数据由传入的 `request` 函数拉取，列表项由默认插槽渲染，基于 `list-view` 虚拟列表实现。

## 平台支持

| Web | 微信小程序 | Android | iOS | HarmonyOS |
| :- | :- | :- | :- | :- |
| 5.38 | - | 5.38 | 5.38 | 5.38 |

<PhonePreview name="page-list" title="PageList 分页列表" />

## 基础用法

页面根节点需要有确定高度（如 `flex: 1`），组件靠 `flex: 1` 撑满剩余空间。列表项在默认插槽里自行编写 `list-item` 与 `v-for`，`v-for` 必须带唯一 `:key`（不要用下标）：

```html
<view style="flex: 1">
	<vp-page-list :request="requestPage" :page-size="20">
		<template #default="{ list }">
			<list-item v-for="item in list" :key="item.id">
				<view class="row">
					<text>{{ item.title }}</text>
				</view>
			</list-item>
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

- 列表为空（首屏失败）时，空态区显示 `errorText` 重试按钮；
- 列表非空时，底部状态条显示重试按钮；
- 重试会重新请求**失败的那一页**：下拉刷新失败重试第 1 页并覆盖列表，加载更多失败重试对应页并追加。

## 属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `request` | `(page, size) => any` | - | 必填，分页请求函数 |
| `pageSize` | `number` | `20` | 每页条数 |
| `autoLoad` | `boolean` | `true` | 挂载后是否自动加载第一页 |
| `refresherEnabled` | `boolean` | `true` | 是否开启下拉刷新 |
| `refresherThreshold` | `number` | `60` | 下拉刷新触发阈值（px），刷新区高度与之一致 |
| `refresherBackground` | `string` | `'transparent'` | 刷新区背景色 |
| `lowerThreshold` | `number` | `100` | 距底部多少 px 触发加载更多 |
| `showBackTop` | `boolean` | `true` | 是否启用回到顶部按钮 |
| `backTopShowDistance` | `number` | `400` | 滚动超过该距离后显示回到顶部 |
| `backTopHideDistance` | `number` | `300` | 滚动低于该距离后隐藏回到顶部（与显示阈值形成迟滞） |
| `loadingText` | `string` | `'正在加载…'` | 加载中文案 |
| `moreText` | `string` | `'上滑加载更多'` | 可继续加载时的文案 |
| `noMoreText` | `string` | `'没有更多了'` | 没有更多文案 |
| `errorText` | `string` | `'加载失败，点击重试'` | 加载失败重试文案 |
| `emptyText` | `string` | `'暂无数据'` | 空数据文案 |
| `refresherPullingText` | `string` | `'下拉刷新'` | 下拉未达阈值文案 |
| `refresherReleaseText` | `string` | `'松手立即刷新'` | 超过阈值文案 |
| `refresherRefreshingText` | `string` | `'正在刷新…'` | 刷新中文案 |
| `emptyHeight` | `number` | `320` | 空态区域高度（px），保证内容不足一屏时仍可下拉刷新 |
| `customClass` | `string` | `''` | 根节点样式类 |
| `customListClass` | `string` | `''` | `list-view` 样式类 |
| `customStatusClass` | `string` | `''` | 加载状态条样式类 |
| `customEmptyClass` | `string` | `''` | 空态 / 首屏失败容器样式类 |
| `customBackTopClass` | `string` | `''` | 回到顶部按钮样式类 |

> 修改 `request` / `pageSize` 不会自动重新加载，需要时请调用 `reset()`。

## 事件

| 事件 | 说明 | 参数 |
| --- | --- | --- |
| `refresherrefresh` | 触发下拉刷新（请求发出前） | - |
| `loadmore` | 开始加载更多（含失败重试第 2 页及以后） | 即将请求的页码 |
| `success` | 一次请求成功 | `{ page, list, hasMore }` |
| `error` | 一次请求失败 | `{ page, error }` |
| `totop` | 点击回到顶部 | - |

## 插槽

| 插槽 | 说明 | 参数 |
| --- | --- | --- |
| `default` | 列表内容，自行编写 `list-item` + `v-for` | `{ list }` |
| `empty` | 空态内容（首屏加载中与失败时不使用） | - |
| `refresher` | 自定义刷新区 | `{ text, refreshing, distance }` |
| `backtop` | 自定义回到顶部按钮内容 | - |

## 组件方法

通过 ref 调用：

| 方法 | 说明 |
| --- | --- |
| `refresh()` | 刷新第一页（带下拉刷新动画） |
| `loadMore()` | 加载下一页；刷新中、加载中、没有更多、失败状态下忽略 |
| `retry()` | 失败后重试失败的那一页 |
| `reset()` | 清空列表并重新加载第一页 |
| `scrollToTop()` | 滚动回顶部 |
| `getList()` / `getPageNo()` / `getTotal()` / `getStatus()` / `isRefreshing()` | 读取当前列表、页码、总数（未提供时为 0）、状态（`more` / `loading` / `noMore` / `error`）、是否刷新中 |

## 主题变量

| 变量 | 说明 |
| --- | --- |
| `--vp-page-list-status-color` | 状态条文字色 |
| `--vp-page-list-retry-color` / `--vp-page-list-retry-bg` / `--vp-page-list-retry-border` | 重试按钮文字 / 底色 / 描边 |
| `--vp-page-list-empty-color` | 空态文字色 |
| `--vp-page-list-refresher-color` | 刷新区文字色 |
| `--vp-page-list-backtop-bg` | 回到顶部按钮底色 |

深色模式对应变量加 `-dark` 后缀。

## 说明

> 组件基于内置 `list-view` / `list-item` 实现，目前 App-Android 实测通过，其余端使用同一套能力；微信小程序不支持。`list-view` 在 App 端不支持 `padding`，`list-item` 不支持 `margin` / `position`，左右留白请加在 `list-item` 内部元素上。
