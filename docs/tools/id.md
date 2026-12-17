---
pageClass: has-phone-preview
---

# createId 随机 ID

`createId(prefix = '', length = 16, idCase = 'lower')` 生成随机 ID，由「随机串 + 自增序号」组成，默认位数下同一毫秒内连续生成也不会重复。

## 引入

```ts
import { createId } from '@/uni_modules/vapor-ui/utils'
```

<PhonePreview name="id" title="createId 随机 ID" path="pages/tool/id" />

## 参数

| 参数 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `prefix` | `string` | `''` | 前缀，保持传入时的大小写 |
| `length` | `number` | `16` | 生成 ID 的位数（**不含前缀**），取值 1–128 |
| `idCase` | `'lower' \| 'upper'` | `'lower'` | 生成部分的字母大小写 |

## 示例

```ts
createId()                          // 3f9k2j1a8c3d9e2b（16 位小写）
createId('user-', 12)               // user-3f9k2j1a8c3d（12 位小写）
createId('row-', 6)                 // row-3f9k2j
createId('user-', 12, 'upper')      // user-3F9K2J1A8C3D（12 位大写）
```

## 短位数说明

位数很短（≤4 位）时会退化为自增序号，在计数器回绕前不重复：4 位约 168 万次、3 位约 4.7 万次、2 位约 1296 次、1 位约 36 次调用后开始回绕。

> 基于 `Math.random`，不是加密安全随机数，仅适合列表 `key`、临时节点 id 等场景。安全场景请使用后端或平台提供的加密随机 API。

## 跨端说明

只使用 `Math.random`，不依赖 `crypto` 或 DOM API，Web 与 App 三端行为一致。
