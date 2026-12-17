---
pageClass: has-phone-preview
---

# 时间工具 createDate

链式日期工具，入口是 `createDate()`，**不传参数时取当前时间**。支持任意格式模板、时间边界与日期加减，所有计算按设备本地时区进行。

## 引入

```ts
import { createDate } from '@/uni_modules/vapor-ui/utils'
```

> `@` 指向项目根目录；也可以按相对路径导入，例如 `../../uni_modules/vapor-ui/utils`。

<PhonePreview name="date" title="时间工具" path="pages/tool/date" />

## 入参

`createDate(input?)` 的 `input` 支持毫秒时间戳、10 位秒级时间戳、日期字符串和 `Date`。日期字符串支持 `YYYY-MM-DD`、`YYYY/MM/DD`，日期与时间之间可用空格或 `T`，时间可带 `HH:mm[:ss[.SSS]]`；其他格式（如带时区的 ISO 8601）交给运行时解析。纯数字字符串只有长度不少于 10 位时才按时间戳处理，避免 `'2026'` 这类短串被误解析成 1970 年，过短的纯数字串视为非法。数字入参中，绝对值小于 `1e10` 时（正负对称）按秒级时间戳处理，11 位及以上按毫秒处理。未传参数时取当前时间，显式传入 `null` 视为非法入参。非法入参不会抛异常，可通过 `isValid()` 判断。

## 格式化

```ts
createDate().format(pattern = 'YYYY-MM-DD HH:mm:ss'): string
```

| token | 含义 | 示例 |
| --- | --- | --- |
| `YYYY` | 四位年份 | `2026` |
| `YY` | 两位年份 | `26` |
| `MM` / `M` | 两位 / 一位月份 | `01` / `1` |
| `DD` / `D` | 两位 / 一位日期 | `02` / `2` |
| `HH` / `H` | 两位 / 一位小时（24 小时制） | `03` / `3` |
| `mm` / `m` | 两位 / 一位分钟 | `04` / `4` |
| `ss` / `s` | 两位 / 一位秒 | `05` / `5` |
| `SSS` | 三位毫秒 | `006` |

```ts
createDate().format('YYYY-MM-DD HH:mm:ss')
createDate('2026-12-06').format('YYYY年MM月DD日')
createDate(1764972000000).format('YY-M-D H:m')
createDate('2026-02-30').format() // ''，非法日期
```

模板中除 token 外的字符都会原样输出，因此可以自由组合年月、年月日时分和任意分隔符，日期与时间之间的分隔符也能随意替换：

```ts
createDate().format('YYYY年MM月')                 // 2026年12月
createDate().format('YYYY年MM月DD日_HH:mm')       // 2026年12月06日_08:30
createDate().format('YYYY.MM.DD | HH时mm分ss秒')  // 2026.12.06 | 08时30分00秒
createDate().format('YYYYMMDDHHmmss')             // 20261206083000
```

> 如需在模板中原样输出 `Y`、`M`、`D`、`H`、`m`、`s`、`S` 等字面字符，可用方括号 `[...]` 转义，例如 `createDate().format('YYYY-MM-DD[T]HH:mm:ss')` 或 `createDate().format('YYYY-MM-DD [at] HH:mm')`。

## 时间边界与日期计算

边界方法返回新的 `DateTime`，不会修改原对象，可以继续链式调用。`startOf` / `endOf` 支持 `day`、`month`、`year`，也提供了语义化的快捷方法。

| 方法 | 说明 |
| --- | --- |
| `startOf(unit)` / `endOf(unit)` | 指定单位（`day` / `month` / `year`）的开始 / 结束 |
| `startOfDay()` / `endOfDay()` | 当天开始 `00:00:00.000` / 结束 `23:59:59.999` |
| `startOfMonth()` / `endOfMonth()` | 当月第一天 / 最后一天 |
| `startOfYear()` / `endOfYear()` | 当年第一天 / 最后一天 |
| `daysInMonth()` | 当月天数（28–31） |
| `isLeapYear()` | 是否闰年 |
| `add(amount, unit)` | 增加时间，unit 支持 `year` / `month` / `day` / `hour` / `minute` / `second` |
| `subtract(amount, unit)` | 减少时间，unit 同上 |
| `toDate()` | 转为新的 `Date`，非法时间返回 `null` |
| `valueOf()` / `timestamp()` | 毫秒时间戳，非法时间返回 `NaN` |
| `isValid()` | 是否为合法时间 |

```ts
createDate().startOfMonth().format('YYYY-MM-DD')              // 当前月第一天
createDate().endOfMonth().format('YYYY-MM-DD')                // 当前月最后一天
createDate('2026-02-03').startOfMonth().format('YYYY-MM-DD')  // 2026-02-01
createDate('2026-02-03').endOfMonth().format('YYYY-MM-DD')    // 2026-02-28
createDate().endOfDay().format('YYYY-MM-DD HH:mm:ss.SSS')     // 当天 23:59:59.999
createDate('2024-02-01').daysInMonth()                        // 29
createDate('2024-01-01').isLeapYear()                         // true
```

所有计算均按设备本地时区进行。非法时间调用 `.format()` 返回空串，`.daysInMonth()` 返回 `0`，`.isLeapYear()` 返回 `false`，`.isValid()` 返回 `false`。传入未知单位（如 `week`）同样会得到非法实例，不会静默降级。

## 时间加减

`add(amount, unit)` / `subtract(amount, unit)` 支持年、月、日、时、分、秒，数量可以为负数。

```ts
createDate().add(7, 'day').format('YYYY-MM-DD')        // 7 天后
createDate().subtract(7, 'day').format('YYYY-MM-DD')   // 7 天前
createDate().add(-7, 'day').format('YYYY-MM-DD')       // 等价于 subtract(7, 'day')

createDate('2026-01-31').add(1, 'month').format('YYYY-MM-DD') // 2026-02-28，自动处理月末
createDate('2024-02-29').add(1, 'year').format('YYYY-MM-DD')  // 2025-02-28
createDate().add(2, 'hour').format('YYYY-MM-DD HH:mm')
createDate().subtract(90, 'minute').format('YYYY-MM-DD HH:mm')
createDate().add(3661, 'second').format('YYYY-MM-DD HH:mm:ss')
```

年和月会按目标月份的实际天数自动收敛，例如 1 月 31 日加 1 个月得到 2 月最后一天；日、时、分、秒按本地日历字段计算。

## 跨端说明

只使用 `Date`，不使用 `Intl`、`toLocaleString` 或 DOM API，Web 与 App 三端行为一致。
