---
layout: home

hero:
  name: vapor-ui
  text: uni-app x 蒸汽模式组件库
  tagline: 为 uni-app x 蒸汽（Vapor）模式打造，101 个开箱即用的组件，内置 599 个图标字形（601 个名称），支持深色模式与多语言国际化。
  actions:
    - theme: brand
      text: 快速开始
      link: /guide/getting-started
    - theme: alt
      text: 组件总览
      link: /components/button
    - theme: alt
      text: AI Skill
      link: /guide/skill

features:
  - title: 蒸汽模式原生适配
    details: 严格遵循蒸汽模式约束——仅 class 选择器、无伪元素、样式不继承；gap 在蒸汽模式 5.33+ 支持，点击态走 hover-class。
  - title: 单一主题源
    details: 全部配色与尺寸 token 来自 theme.scss，改一处全局联动；文字对比度全部达到 WCAG AA。
  - title: 深色模式
    details: 内置 prefers-color-scheme 深色样式，组件内即用；导航栏等宿主层配置见指南。
  - title: 图标内置
    details: vp-icon 内置 599 个 iconfont 字形（含标准别名共 601 个名称），6 档语义色，支持压在品牌色块上的前景色。
  - title: 虚拟列表树形
    details: vp-tree 基于 list-view 虚拟列表，大数据量只渲染可见行，支持多选半选与搜索定位。
  - title: easycom 免注册
    details: 放入 uni_modules 即可按 easycom 规则直接使用，无需 import 与注册。
---
