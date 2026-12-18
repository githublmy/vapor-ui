---
pageClass: has-phone-preview
---

# 农历工具 solarToLunar

中国农历、干支生肖、二十四节气与传统节日转换工具，严格遵循国家标准《GB/T 33661-2017 农历的编算和颁行》（东经 120° 北京时间 UTC+8），完整覆盖 **1900-01-01 至 2100-12-31**。

内置 20 位压缩农历码表与 2-bit 节气查表，零第三方依赖，不依赖平台 `Intl` 扩展，在 Android / iOS / HarmonyOS / 微信小程序 / Web 端表现完全一致。

## 引入

```ts
import {
  solarToLunar,
  getSolarTerm,
  getLunarFestival,
  getSolarFestival,
  getLunarDayLabel,
  getLunarYearGanZhi,
  getLunarYearZodiac
} from '@/uni_modules/vapor-ui/utils'
```

> 也可直接从 `@/uni_modules/vapor-ui/utils/lunar` 单独导入；在日历界面中展示农历可直接为 [vp-calendar](/components/calendar#农历与节气节日) 开启 `show-lunar` 属性。

<PhonePreview name="calendar" title="Calendar 农历演示" />

## 公历转农历 `solarToLunar`

```ts
solarToLunar(year: number, month: number, day: number): LunarDate | null
```

传入公历年、月（`1–12`）、日（`1–31`），返回完整农历对象；日期非法（如平年 2 月 29 日）或超出 `1900–2100` 范围时返回 `null`，不会抛出异常。

```ts
solarToLunar(2026, 12, 19)
// {
//   solarYear: 2026, solarMonth: 12, solarDay: 19,
//   lunarYear: 2026, lunarMonth: 11, lunarDay: 11,
//   isLeapMonth: false, monthDays: 29,
//   monthText: '冬月', dayText: '十一', fullText: '冬月十一',
//   ganZhiYear: '丙午', zodiac: '马',
//   solarTerm: '', lunarFestival: '', solarFestival: '',
//   festival: '', displayText: '十一', isFestival: false
// }

solarToLunar(2026, 12, 22)
// => fullText: '冬月十四', solarTerm: '冬至', festival: '冬至', displayText: '冬至', isFestival: true

solarToLunar(2027, 2, 5)
// => fullText: '腊月廿九', lunarFestival: '除夕', displayText: '除夕'（2025–2029 连续五年腊月小月 29 天）

solarToLunar(2025, 7, 25)
// => isLeapMonth: true, monthText: '闰六月', dayText: '初一', displayText: '闰六月'
```

### `LunarDate` 字段说明

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `solarYear` / `solarMonth` / `solarDay` | number | 输入的公历年、月、日 |
| `lunarYear` / `lunarMonth` / `lunarDay` | number | 对应的农历年、月（1–12）、日（1–30） |
| `isLeapMonth` | boolean | 当前农历月是否为闰月 |
| `monthDays` | number | 所在农历月总天数（`29` 或 `30`） |
| `monthText` | string | 农历月份中文名（如 `正月`、`冬月`、`腊月`、`闰六月`） |
| `dayText` | string | 农历日中文名（如 `初一`、`初十`、`十一`、`二十`、`廿五`、`三十`） |
| `fullText` | string | 完整农历短文本（`monthText + dayText`，如 `冬月十一`） |
| `ganZhiYear` | string | 干支纪年（如 `丙午`） |
| `zodiac` | string | 生肖（如 `马`） |
| `solarTerm` | string | 当天命中的二十四节气（非节气日为 `''`） |
| `lunarFestival` | string | 农历传统节日（春节、元宵、龙抬头、端午、七夕、中元、中秋、重阳、腊八、小年、除夕；闰月不计） |
| `solarFestival` | string | 公历常见节日（元旦、情人节、妇女节、植树节、愚人节、劳动节、青年节、儿童节、建党节、建军节、教师节、国庆节、圣诞节） |
| `festival` | string | 合并后的节日/节气展示名（优先级：`lunarFestival` > `solarFestival` > `solarTerm`） |
| `displayText` | string | 日历格推荐短文案（优先级：`festival` > 农历初一月份名 > `dayText`） |
| `isFestival` | boolean | 是否命中节日或节气（`festival !== ''`） |

## 辅助方法

| 方法 | 说明 |
| --- | --- |
| `getSolarTerm(year, month, day)` | O(1) 查询指定公历日的二十四节气（1900–2100），非节气日返回 `''` |
| `getLunarFestival(lunarMonth, lunarDay, isLeapMonth?, monthDays?)` | 查询农历传统节日；自动按腊月实际 29/30 天判定「除夕」，闰月返回 `''` |
| `getSolarFestival(month, day)` | 查询公历常见节日，无则返回 `''` |
| `getLunarDayLabel(year, month, day, showFestival?)` | 返回 `{ text, isFestival, lunar }`，方便在自定义日历或列表中复用展示规则 |
| `getLunarYearGanZhi(lunarYear)` | 返回指定农历年的天干地支（如 `2026 -> '丙午'`） |
| `getLunarYearZodiac(lunarYear)` | 返回指定农历年的生肖（如 `2026 -> '马'`） |
| `formatLunarMonth(lunarMonth, isLeapMonth?)` | 格式化农历月份中文名 |
| `formatLunarDay(lunarDay)` | 格式化农历日中文名 |
| `LUNAR_MIN_YEAR` / `LUNAR_MAX_YEAR` | 支持的最小 / 最大公历年份常量（`1900` / `2100`） |
