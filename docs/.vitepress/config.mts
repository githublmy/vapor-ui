import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitepress'

const repoRoot = fileURLToPath(new URL('../..', import.meta.url))

// 部署路径：GitHub Pages 用子路径 /vapor-ui/，Cloudflare / EdgeOne 等根域名部署设置 DOCS_BASE=/
const base = process.env.DOCS_BASE || '/vapor-ui/'

// GitHub Pages 项目站点挂在仓库子路径下（https://<user>.github.io/vapor-ui/）
export default defineConfig({
  title: 'vapor-ui',
  description: '面向 uni-app x 蒸汽（Vapor）模式的组件库',
  base,
  lang: 'zh-CN',
  vite: {
    server: {
      fs: {
        // 允许文档组件直接引用仓库根目录下 uni_modules/vapor-ui 的图标映射与字体资源
        allow: [repoRoot]
      }
    }
  },
  head: [['link', { rel: 'icon', href: `${base}favicon.svg`, type: 'image/svg+xml' }]],
  themeConfig: {
    nav: [
      { text: '指南', link: '/guide/getting-started', activeMatch: '/guide/' },
      {
        text: '组件',
        activeMatch: '/components/',
        items: [
          { text: '基础组件', link: '/components/button' },
          { text: '反馈组件', link: '/components/toast' },
          { text: '数据展示', link: '/components/text' },
          { text: '表单组件', link: '/components/form' },
          { text: 'Layout 布局', link: '/components/layout' },
          { text: 'AI 辅助', link: '/guide/skill' }
        ]
      },
      {
        text: '工具',
        activeMatch: '/tools/',
        items: [
          { text: '时间格式化', link: '/tools/date' },
          { text: '农历与节气', link: '/tools/lunar' },
          { text: 'debounce 防抖', link: '/tools/debounce' },
          { text: 'throttle 节流', link: '/tools/throttle' },
          { text: 'createId 随机 ID', link: '/tools/id' },
          { text: 'request 网络请求', link: '/tools/request' },
          { text: 'Pinia 持久化', link: '/tools/persist' },
          { text: '国际化 locale', link: '/tools/locale' }
        ]
      },
      { text: 'AI Skill', link: '/guide/skill', activeMatch: '/guide/skill' },
      { text: '主题定制', link: '/guide/theming' },
      { text: '更新日志', link: '/guide/changelog' }
    ],
    sidebar: {
      '/guide/': [
        {
          text: '指南',
          items: [
            { text: '快速开始', link: '/guide/getting-started' },
            { text: '属性传值约定', link: '/guide/props-convention' },
            { text: '蒸汽模式检查清单', link: '/guide/vapor-checklist' },
            { text: 'AI Skill 速查', link: '/guide/skill' },
            { text: '主题定制', link: '/guide/theming' },
            { text: '更新日志', link: '/guide/changelog' }
          ]
        }
      ],
      '/tools/': [
        {
          text: '工具方法',
          items: [
            { text: '时间工具', link: '/tools/date' },
            { text: '农历工具', link: '/tools/lunar' },
            { text: 'debounce 防抖', link: '/tools/debounce' },
            { text: 'throttle 节流', link: '/tools/throttle' },
            { text: 'createId 随机 ID', link: '/tools/id' },
            { text: 'request 网络请求', link: '/tools/request' },
            { text: 'Pinia 状态持久化', link: '/tools/persist' },
            { text: '国际化 locale', link: '/tools/locale' }
          ]
        }
      ],
      '/components/': [
        {
          text: '基础组件',
          items: [
            { text: 'Button 按钮', link: '/components/button' },
            { text: 'Fab 悬浮按钮', link: '/components/fab' },
            { text: 'Icon 图标', link: '/components/icon' },
            { text: 'Tabs 标签页', link: '/components/tabs' },
            { text: 'Segmented 分段控制器', link: '/components/segmented' },
            { text: 'Pagination 分页器', link: '/components/pagination' },
            { text: 'Grid 宫格', link: '/components/grid' },
            { text: 'Layout 布局', link: '/components/layout' },
            { text: 'SafeArea 安全区域', link: '/components/safe-area' },
            { text: 'Navbar 导航栏', link: '/components/navbar' },
            { text: 'Tabbar 底部标签栏', link: '/components/tabbar' },
            { text: 'Sticky 粘性吸顶', link: '/components/sticky' },
            { text: 'BackTop 回到顶部', link: '/components/back-top' },
            { text: 'IndexBar 索引栏', link: '/components/index-bar' },
            { text: 'Space 间距布局', link: '/components/space' },
            { text: 'Sidebar 侧边导航', link: '/components/sidebar' },
            { text: 'Transition 过渡动画', link: '/components/transition' }
          ]
        },
        {
          text: '反馈组件',
          items: [
            { text: 'Toast 轻提示', link: '/components/toast' },
            { text: 'Notify 消息通知', link: '/components/notify' },
            { text: 'Modal 模态框', link: '/components/modal' },
            { text: 'Overlay 遮罩层', link: '/components/overlay' },
            { text: 'Popup 弹出层', link: '/components/popup' },
            { text: 'ActionSheet 动作面板', link: '/components/action-sheet' },
            { text: 'Loading 加载指示器', link: '/components/loading' },
            { text: 'NoticeBar 通告栏', link: '/components/notice-bar' },
            { text: 'Popover 气泡弹出框', link: '/components/popover' },
            { text: 'DropdownMenu 下拉筛选菜单', link: '/components/dropdown-menu' },
            { text: 'LoadMore 加载更多', link: '/components/load-more' },
            { text: 'Alert 警告提示', link: '/components/alert' },
            { text: 'ShareSheet 分享面板', link: '/components/share-sheet' }
          ]
        },
        {
          text: '数据展示',
          items: [
            { text: 'Text 文本', link: '/components/text' },
            { text: 'ReadMore 展开更多', link: '/components/read-more' },
            { text: 'Tag 标签', link: '/components/tag' },
            { text: 'Badge 徽标', link: '/components/badge' },
            { text: 'CountDown 倒计时', link: '/components/count-down' },
            { text: 'CountTo 数字滚动', link: '/components/count-to' },
            { text: 'Qrcode 二维码', link: '/components/qrcode' },
            { text: 'Barcode 条形码', link: '/components/barcode' },
            { text: 'CircleProgress 环形进度', link: '/components/circle-progress' },
            { text: 'LineProgress 线性进度', link: '/components/line-progress' },
            { text: 'Steps 步骤条', link: '/components/steps' },
            { text: 'Card 卡片', link: '/components/card' },
            { text: 'Cell 单元格', link: '/components/cell' },
            { text: 'DragCell 拖拽单元格', link: '/components/drag-cell' },
            { text: 'SwipeAction 滑动单元格', link: '/components/swipe-action' },
            { text: 'Collapse 折叠面板', link: '/components/collapse' },
            { text: 'Image 图片', link: '/components/image' },
            { text: 'Swiper 轮播图', link: '/components/swiper' },
            { text: 'ImagePreview 图片预览', link: '/components/image-preview' },
            { text: 'Avatar 头像', link: '/components/avatar' },
            { text: 'Divider 分割线', link: '/components/divider' },
            { text: 'Tree 树形视图', link: '/components/tree' },
            { text: 'PageList 分页列表', link: '/components/page-list' },
            { text: 'Table 数据表格', link: '/components/table' },
            { text: 'Waterfall 瀑布流', link: '/components/waterfall' },
            { text: 'Empty 空状态', link: '/components/empty' },
            { text: 'Skeleton 骨架屏', link: '/components/skeleton' },
            { text: 'Descriptions 描述列表', link: '/components/descriptions' },
            { text: 'Watermark 水印', link: '/components/watermark' }
          ]
        },
        {
          text: '表单组件',
          items: [
            { text: 'Form 表单', link: '/components/form' },
            { text: 'Input 输入框', link: '/components/input' },
            { text: 'CodeInput 验证码输入', link: '/components/code-input' },
            { text: 'Code 验证码倒计时', link: '/components/code' },
            { text: 'SlideVerify 滑动验证', link: '/components/slide-verify' },
            { text: 'Captcha 图形验证码', link: '/components/captcha' },
            { text: 'NumberKeyboard 安全数字键盘', link: '/components/number-keyboard' },
            { text: 'PlateKeyboard 车牌号键盘', link: '/components/plate-keyboard' },
            { text: 'NumberBox 数字输入框', link: '/components/number-box' },
            { text: 'Textarea 文本域', link: '/components/textarea' },
            { text: 'Checkbox 多选框', link: '/components/checkbox' },
            { text: 'Radio 单选框', link: '/components/radio' },
            { text: 'Switch 开关', link: '/components/switch' },
            { text: 'Slider 滑块', link: '/components/slider' },
            { text: 'Rate 评分', link: '/components/rate' },
            { text: 'Search 搜索框', link: '/components/search' },
            { text: 'Select 下拉选择', link: '/components/select' },
            { text: 'TreeSelect 树形选择器', link: '/components/tree-select' },
            { text: 'Cascader 级联选择器', link: '/components/cascader' },
            { text: 'Picker 滚轮选择器', link: '/components/picker' },
            { text: 'DatetimePicker 日期时间选择', link: '/components/datetime-picker' },
            { text: 'Calendar 日历选择器', link: '/components/calendar' },
            { text: 'CalendarDatetime 日历日期时间', link: '/components/calendar-datetime' },
            { text: 'Upload 上传', link: '/components/upload' },
            { text: 'Signature 手写签名', link: '/components/signature' },
            { text: 'ImageCropper 图片裁剪', link: '/components/image-cropper' }
          ]
        },
        {
          text: 'AI 辅助',
          items: [{ text: 'AI Skill 速查', link: '/guide/skill' }]
        }
      ]
    },
    socialLinks: [{ icon: 'github', link: 'https://github.com/githublmy/vapor-ui' }],
    outline: { level: [2, 3], label: '本页目录' },
    docFooter: { prev: '上一篇', next: '下一篇' },
    lastUpdated: { text: '最后更新于' },
    search: {
      provider: 'local',
      options: {
        translations: {
          button: { buttonText: '搜索文档', buttonAriaLabel: '搜索文档' },
          modal: {
            noResultsText: '没有找到结果',
            resetButtonTitle: '清除查询条件',
            footer: { selectText: '选择', navigateText: '切换', closeText: '关闭' }
          }
        }
      }
    }
  }
})
