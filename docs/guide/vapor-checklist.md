# 蒸汽模式开发 / 提测检查清单

用于需求开发完成、组件库发版前、VDOM 迁移蒸汽模式后逐项自查。配套规则见 `.trae/rules/vapor-mode.md`、`.trae/rules/vapor-css.md`、`.trae/rules/vapor-performance.md`。

## A. 项目配置
- [ ] `manifest.json` 的 `uni-app-x` 节点：`"vapor": true`、`"styleIsolationVersion": "2"`
- [ ] 视图层编译目标确认：默认字节码；需要 wgt 热更新时确认 HBuilderX 5.31+
- [ ] 最低系统版本符合目标：Android 6.0+（target 36）、iOS 15+、鸿蒙 API 20+
- [ ] HBuilderX 版本满足目标平台（鸿蒙 5.0+、iOS 5.11+、Android 5.21+、DevTools 5.31+）

## B. 代码自查
- [ ] 页面/组件全部使用 `<script setup>`，无 `export default` 选项式
- [ ] 无 `mixins`，复用逻辑为 composable
- [ ] 无关系选择器：全局搜索 `" > "`、`" + "`、`" ~ "` 以及 class 之间的空格组合
- [ ] 无伪类/伪元素：`:active`、`:first-child`、`:nth-child`、`::before`、`::after`
- [ ] 层级用 BEM 类名表达，class 名只含 `A-Z a-z 0-9 _ -`
- [ ] 文字样式只写在 `text` / `button`，未写在 `view` 上
- [ ] 未对 `min-height` / `max-height` / `min-width` / `max-width` / `font-size` / `line-height` / `border-width` 等仅支持 `<length>` 的属性使用 `%` 百分比值（如 `min-height: 100%`）
- [ ] `input` / `textarea` 未设置 `box-sizing: border-box`
- [ ] uvue 页面未直接调用 `UTSAndroid` / `UTSiOS` / 原生 API，需要时已收敛到 UTS 插件
- [ ] 未使用 UTS 兼容模式组件，均已替换为标准模式组件
- [ ] `list-item` 的 `v-for` 带 `:key`，且与 `list-view` 同文件；同一 `list-view` 只有第一组 `v-for` 依赖复用
- [ ] `scroll-view`、`swiper` 等布尔属性已显式传值，不依赖默认值
- [ ] `swiper-item` 未依赖 `position` 非 absolute 的写法；高度按需用 `auto-height`
- [ ] 无 `reactive`，响应式统一 `ref`；样式统一 scss 且写在页面/组件内

## C. 组件库专属（vapor-ui）
- [ ] 组件样式默认隔离，不依赖页面或全局同名 class
- [ ] 需要外部定制时提供 `externalClasses` 或 `styleIsolation`；在 `styleIsolationVersion: "2"` 下，微信小程序外部样式类由运行时通过 `u-p` 自动补 `~` / `^` 前缀，统一使用动态 `:class` / `:custom-class` 拼接与透传，**禁止**为 `MP-WEIXIN` 写静态 `custom-class="custom-class"` 或在脚本中跳过 `props.customClass`
- [ ] 多档位仍通过 class 叠加实现，未新增后代/伪类选择器
- [ ] 版本号、`uni_modules/vapor-ui/changelog.md`、`docs/guide/changelog.md` 三处同步
- [ ] `demo/` 下对应演示页已覆盖新增/变更属性

## D. 验证顺序
1. 编译目标平台（蒸汽模式无静态语法检查，直接看编译结果）
2. 启动 App：首屏渲染、路由跳转、返回、控制台无报错
3. 关键交互：表单校验、列表滚动与复用、弹窗、手势、主题切换
4. 多平台分别验证（Android / iOS / 鸿蒙不能互相推断）
5. 清理调试用 `console.log`，保留业务必要日志

## E. 性能与发布
- [ ] 高频重复网格/列表已精简嵌套并成组 `flatten` 拍平（避免孤立单节点拍平），交互采用单容器坐标反算；默认关闭弹层已做懒挂载与关闭回收
- [ ] 高频小状态（如选中键）已与大网格/列表 `computed` 脱钩，高频 `<text>` 与容器已显式指定 `px` 宽高
- [ ] 手势与滚动位移使用 `transform` + 直接元素 API 操作，未在 `onLoad` 中阻塞页面入场动画
- [ ] 性能数据只在 release 包或正式包上采集，不使用 debug 运行数据
- [ ] 长列表重点看复用是否生效、快速滑动是否白块
- [ ] 分包与包体积检查（主包超限时按分包规范拆分）；Android 蒸汽模式按需权衡 `.so` 库压缩配置
- [ ] 打包前核对 Android target 36、鸿蒙 API 20，老旧原生插件先确认兼容
- [ ] 需要 wgt 热更新时使用字节码编译目标

## F. 结果记录
- [ ] 每层结论只写 `未执行` / `通过` / `失败` / `阻塞`，并注明平台与 HBuilderX 版本
- [ ] 语法通过不等于编译通过，编译通过不等于运行与业务验收通过
- [ ] 失败项记录复现步骤、日志位置与剩余风险
