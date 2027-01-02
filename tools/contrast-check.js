#!/usr/bin/env node
/**
 * vapor-ui 对比度回归检查
 *
 * 用途：主题色板改动后，自动校验所有组件的文字 / 图形对比度是否仍满足 WCAG AA。
 * 做法：批量编译各组件 index.scss → 解析产物 CSS → 按「自身背景 / 显式宿主容器 /
 *       同组件同修饰类 / 页面底色」配对前景色与背景色 → 按 WCAG 2.x 相对亮度公式计算对比度。
 *
 * 判定阈值：
 *   - color（文字）：≥ 4.5:1（AA 正文）
 *   - 品牌填充上的白字：≥ 3:1（WCAG 1.4.11 非文本对比度，与主流组件库一致）
 *   - 功能性图形（loading 圆环 / 脉冲点 / spinner 描边）：≥ 3:1（WCAG 1.4.11 非文本对比度）
 *
 * 用法：node tools/contrast-check.js
 * 退出码：0 = 全部达标；1 = 存在未达标项（可用于 CI 阻断）
 *
 * 依赖：sass（通过 npx 自动获取，无需本地 node_modules）
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const { execSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const PLUGIN = path.join(ROOT, 'uni_modules', 'vapor-ui');
const COMPONENTS = path.join(PLUGIN, 'components');

/* 页面底色：浅色与 App.uvue 一致，深色与 theme.scss 的 $vp-bg-dark 保持一致 */
const PAGE_BG = { light: '#f4f6fa', dark: '#0f1216' };

const TEXT_MIN = 4.5;
const GRAPHIC_MIN = 3.0;
/* 品牌填充（实心按钮 / 实心标签 / 徽标 / 轻提示语义底色）上的白字：全部按 WCAG AA 正文 4.5:1 强校验 */
const FILL_TEXT_MIN = 4.5;
/* 失效控件的修饰类：WCAG 1.4.3 规定失效组件的文字没有对比度要求，只提示不阻断 */
const INACTIVE_MODIFIERS = ['disabled', 'placeholder', 'muted'];

/* 已知例外：当前色板所有品牌填充上的白字均达到 3:1，无例外。
   如实测出现低于 3:1 的填充色，默认阻断；确需保留时再在此显式登记。 */
const FILL_TEXT_EXCEPTIONS = [];
function findFillException(fg, bg) {
	return FILL_TEXT_EXCEPTIONS.find((e) => e.fg === fg && e.bg === bg);
}

/* 品牌填充规则：实心按钮 / 实心标签 / switch on 轨道 / radio 选中段 / 徽标气泡 / 轻提示类型底色 / 标签栏徽标。
   这些都是「纯品牌色块 + on-bg 内容」，白字按 WCAG 1.4.11 非文本对比度 3:1 判定，
   不能拿页面底色去比（白字对白底必然不达标）。 */
function isBrandFillRule(rule) {
	return (
		/--(solid|filled)/.test(rule.sel) ||
		rule.sel.includes('__track--on') ||
		rule.sel.includes('--button--checked') ||
		/\.vp-badge__bubble--/.test(rule.sel) ||
		/\.vp-count-down__block--/.test(rule.sel) ||
		/\.vp-count-to__block--(primary|success|warning|danger|info)/.test(rule.sel) ||
		/\.vp-toast__body--/.test(rule.sel) ||
		/\.vp-notify__bar--/.test(rule.sel) ||
		rule.sel === '.vp-number-keyboard__key--confirm' ||
		rule.sel === '.vp-plate-keyboard__confirm-btn' ||
		rule.sel === '.vp-grid-item__badge' ||
		rule.sel === '.vp-sidebar-item__badge' ||
		rule.sel === '.vp-share-sheet__badge' ||
		/\.vp-alert--solid-/.test(rule.sel) ||
		rule.sel === '.vp-segmented__badge' ||
		rule.sel === '.vp-tabs__badge' ||
		rule.sel === '.vp-fab__badge' ||
		rule.sel === '.vp-back-top__btn--primary' ||
		rule.sel === '.vp-back-top__btn--dark' ||
		rule.sel === '.vp-step__node--process' ||
		rule.sel === '.vp-step__node--warning' ||
		rule.sel === '.vp-step__node--error' ||
		rule.sel === '.vp-signature__confirm-btn' ||
		rule.sel === '.vp-image-cropper__confirm-btn' ||
		/\.vp-slide-verify__banner--/.test(rule.sel) ||
		/\.vp-swipe-action__btn--/.test(rule.sel)
	);
}

/* 非宿主背景选择器：遮罩层、局部装饰块、进度条填充等不应被同组件普通文字误选为默认背景 */
function isNonContainerBg(sel) {
	return (
		sel.includes('__mask') ||
		sel.includes('__dot') ||
		sel.includes('__status-line') ||
		sel.includes('__line') ||
		sel.includes('__vline') ||
		sel.includes('__icon-box') ||
		sel.includes('__refresh-error') ||
		sel.includes('__badge') ||
		sel.includes('__progress') ||
		sel.includes('__fill') ||
		sel.includes('__track') ||
		sel.includes('__thumb') ||
		sel.includes('__indicator') ||
		sel.includes('__back-top') ||
		sel.includes('__remove') ||
		sel.includes('__plus-bar') ||
		sel.includes('--hover') ||
		sel.includes('--pressing')
	);
}

/* 显式宿主背景映射：针对多背景组件，按真实 DOM 层级指定文字/图形所处的宿主背景规则。
   返回 string 表示匹配指定选择器，返回 null 表示直接透出页面底色 PAGE_BG，返回 undefined 走通用配对。 */
function explicitHostSelector(sel) {
	// vp-popup：所有内部标题位于面板 .vp-popup__panel 上，而非遮罩 .vp-popup__mask
	if (sel.startsWith('.vp-popup__')) return '.vp-popup__panel';

	// vp-modal：所有内部文案位于 .vp-modal__panel
	if (sel.startsWith('.vp-modal__')) return '.vp-modal__panel';

	// vp-action-sheet：取消文案在 .vp-action-sheet__cancel，其余选项/标题/说明在 .vp-action-sheet__sheet
	if (sel === '.vp-action-sheet__cancel-text') return '.vp-action-sheet__cancel';
	if (sel.startsWith('.vp-action-sheet__')) return '.vp-action-sheet__sheet';

	// vp-picker：工具栏与选项都在 .vp-picker 面板内
	if (sel.startsWith('.vp-picker__')) return '.vp-picker';

	// vp-calendar：按真实背景容器显式配对
	if (sel === '.vp-calendar__shortcut-text--active') return '.vp-calendar__shortcut--active';
	if (sel.startsWith('.vp-calendar__shortcut-text')) return '.vp-calendar__shortcut';
	if (sel === '.vp-calendar__day-num--solid' || sel === '.vp-calendar__day-sub--solid') return '.vp-calendar__day--solid';
	if (sel === '.vp-calendar__day-num--in-range' || sel === '.vp-calendar__day-sub--in-range') return '.vp-calendar__day--in-range';
	if (sel === '.vp-calendar__day-num--today' || sel === '.vp-calendar__day-sub--today') return '.vp-calendar__day--today';
	if (sel === '.vp-calendar__grid-text--solid') return '.vp-calendar__grid-item--solid';
	if (sel === '.vp-calendar__grid-text--current') return '.vp-calendar__grid-item--current';
	if (sel === '.vp-calendar__confirm-text--solid') return '.vp-calendar__confirm-btn--solid';
	if (sel.startsWith('.vp-calendar__')) return '.vp-calendar';

	// vp-calendar-datetime：顶栏与时间条文案均位于 .vp-calendar-datetime 面板内
	if (sel.startsWith('.vp-calendar-datetime__')) return '.vp-calendar-datetime';

	// vp-avatar-group：+N 溢出文字位于 .vp-avatar-group__more-inner 内
	if (sel === '.vp-avatar-group__more-text') return '.vp-avatar-group__more-inner';

	// vp-page-list：顶部刷新失败文案在 .vp-page-list__refresh-error；其余状态/空态/下拉刷新文案直接透出页面底色
	if (sel === '.vp-page-list__refresh-error-text') return '.vp-page-list__refresh-error';
	if (sel.startsWith('.vp-page-list__')) return null;

	// vp-empty：标题与描述直接位于页面底色上，而非 .vp-empty__icon-box 内
	if (sel === '.vp-empty__title' || sel === '.vp-empty__desc') return null;

	// vp-divider：文案位于左右线条之间，直接透出页面底色
	if (sel === '.vp-divider__text') return null;

	// vp-line-progress：右侧百分比文字直接位于页面底色上，而非进度条填充 __fill 内
	if (sel === '.vp-line-progress__text') return null;

	// vp-slider：气泡文字位于 .vp-slider__tooltip 内；末端数值与刻度标注直接位于页面底色上
	if (sel === '.vp-slider__tooltip-text') return '.vp-slider__tooltip';
	if (sel.startsWith('.vp-slider__value') || sel.startsWith('.vp-slider__mark-label')) return null;

	// vp-search：输入框文字在 .vp-search__box 内，操作按钮在 .vp-search 外层
	if (sel.startsWith('.vp-search__field')) return '.vp-search__box';
	if (sel.startsWith('.vp-search__action')) return '.vp-search';

	// vp-select：触发框文字在 .vp-select__field 内，多选标签在 .vp-select__tag 内，折叠徽标在 .vp-select__count 内，
	// 其余搜索/选项/状态文案均在 .vp-select__panel 内
	if (sel.startsWith('.vp-select__value')) return '.vp-select__field';
	if (sel === '.vp-select__tag-text--disabled') return '.vp-select__tag--disabled';
	if (sel.startsWith('.vp-select__tag-text')) return '.vp-select__tag';
	if (sel === '.vp-select__count-text--disabled') return '.vp-select__count--disabled';
	if (sel.startsWith('.vp-select__count-text')) return '.vp-select__count';
	if (sel.startsWith('.vp-select__')) return '.vp-select__panel';

	// vp-tree-select：触发框文字在 .vp-tree-select__field 内，多选标签在 .vp-tree-select__tag 内，
	// 折叠徽标在 .vp-tree-select__count 内，摘要与快捷工具文案在 .vp-tree-select__summary 内，
	// 顶栏标题与操作按钮文案在 .vp-tree-select__popup 内
	if (sel.startsWith('.vp-tree-select__value')) return '.vp-tree-select__field';
	if (sel === '.vp-tree-select__tag-text--disabled') return '.vp-tree-select__tag--disabled';
	if (sel.startsWith('.vp-tree-select__tag-text')) return '.vp-tree-select__tag';
	if (sel === '.vp-tree-select__count-text--disabled') return '.vp-tree-select__count--disabled';
	if (sel.startsWith('.vp-tree-select__count-text')) return '.vp-tree-select__count';
	if (sel.startsWith('.vp-tree-select__summary-') || sel.startsWith('.vp-tree-select__tool-text')) return '.vp-tree-select__summary';
	if (sel.startsWith('.vp-tree-select__')) return '.vp-tree-select__popup';

	// vp-loading：全屏遮罩态文字在 .vp-loading__card 内；常规文字/圆环/脉冲点位于页面底色上
	if (sel === '.vp-loading__text--overlay') return '.vp-loading__card';
	if (sel.startsWith('.vp-loading__')) return null;

	// vp-upload：蒙层进度/重试白字位于 .vp-upload__mask 上；列表重试按钮在 .vp-upload__row-retry；其余标题/说明在页面底色上
	if (sel === '.vp-upload__mask-text' || sel === '.vp-upload__retry-text') return '.vp-upload__mask';
	if (sel === '.vp-upload__row-retry-text') return '.vp-upload__row-retry';
	if (sel === '.vp-upload__add-text') return '.vp-upload__add';
	if (sel === '.vp-upload__addrow-text') return '.vp-upload__addrow';
	if (sel === '.vp-upload__title' || sel === '.vp-upload__count' || sel === '.vp-upload__name' || sel === '.vp-upload__meta') {
		return null;
	}

	// vp-toast：文字与加载图形位于同修饰符的 .vp-toast__body（或默认 .vp-toast__body）
	if (sel === '.vp-toast__text' || sel === '.vp-toast__text--loading' || sel === '.vp-toast__spinner' || sel === '.vp-toast__dot') return '.vp-toast__body';
	const toastMatch = sel.match(/^\.vp-toast__text--([a-z-]+)$/);
	if (toastMatch) return `.vp-toast__body--${toastMatch[1]}`;

	// vp-badge：气泡文字位于同修饰符的 .vp-badge__bubble--*
	const badgeMatch = sel.match(/^\.vp-badge__bubble-text--([a-z-]+)$/);
	if (badgeMatch) return `.vp-badge__bubble--${badgeMatch[1]}`;

	// vp-count-down：纯文本与色块分隔符位于页面底色上，而非数字色块 .vp-count-down__block 内
	if (sel.startsWith('.vp-count-down__text') || sel.startsWith('.vp-count-down__sep')) return null;

	// vp-count-to：色块数字位于同修饰符 .vp-count-to__block 内；纯文本、滚轮纯文本、分隔符与前后缀直接透出页面底色
	if (sel === '.vp-count-to__block-digit') return '.vp-count-to__block';
	const countToBlockMatch = sel.match(/^\.vp-count-to__block-digit--([a-z-]+)$/);
	if (countToBlockMatch) return `.vp-count-to__block--${countToBlockMatch[1]}`;
	if (
		sel.startsWith('.vp-count-to__text') ||
		sel.startsWith('.vp-count-to__digit') ||
		sel.startsWith('.vp-count-to__sep') ||
		sel.startsWith('.vp-count-to__affix')
	) {
		return null;
	}

	// vp-navbar：标题、副标题与左右操作文案位于背景层 .vp-navbar__bg 之上
	if (sel.startsWith('.vp-navbar__')) return '.vp-navbar__bg';

	// vp-tabbar：角标白字位于 .vp-tabbar__badge 气泡上，其余标签文字位于背景层 .vp-tabbar__bg 之上
	if (sel === '.vp-tabbar__badge-text') return '.vp-tabbar__badge';
	if (sel.startsWith('.vp-tabbar__')) return '.vp-tabbar__bg';

	// vp-fab：角标白字位于 .vp-fab__badge，菜单标签位于 .vp-fab__action-label，子项缺省字位于 .vp-fab__action-btn，
	// 主按钮文案按变体/类型配对对应的 .vp-fab__btn 规则
	if (sel === '.vp-fab__badge-text') return '.vp-fab__badge';
	if (sel.startsWith('.vp-fab__action-label-text')) return '.vp-fab__action-label';
	if (sel === '.vp-fab__action-fallback') return '.vp-fab__action-btn';
	if (sel === '.vp-fab__text--default') return '.vp-fab__btn--default';
	const fabTextMatch = sel.match(/^\.vp-fab__text--(solid|soft|plain)\.vp-fab__text--([a-z-]+)$/);
	if (fabTextMatch) return `.vp-fab__btn--${fabTextMatch[1]}.vp-fab__btn--${fabTextMatch[2]}`;
	const fabLoadMatch = sel.match(/^\.vp-fab__loading--(solid|soft|plain)\.vp-fab__loading--([a-z-]+)$/);
	if (fabLoadMatch) return `.vp-fab__btn--${fabLoadMatch[1]}.vp-fab__btn--${fabLoadMatch[2]}`;
	if (sel === '.vp-fab__loading--default') return '.vp-fab__btn--default';
	if (sel === '.vp-fab__text' || sel === '.vp-fab__loading') return '.vp-fab__btn--solid.vp-fab__btn--primary';

	// vp-drag-cell：删除栏白字位于 .vp-drag-cell__delete-bar 语义危险色底上
	if (sel === '.vp-drag-cell__delete-text') return '.vp-drag-cell__delete-bar';

	// vp-step：节点序号位于同状态 .vp-step__node--*，快捷状态标签位于 .vp-step__tag--*，其余标题/描述/时间透出页面底色
	if (sel === '.vp-step__node-num') return '.vp-step__node';
	const stepNodeNumMatch = sel.match(/^\.vp-step__node-num--([a-z-]+)$/);
	if (stepNodeNumMatch) return `.vp-step__node--${stepNodeNumMatch[1]}`;
	const stepTagTextMatch = sel.match(/^\.vp-step__tag-text--([a-z-]+)$/);
	if (stepTagTextMatch) return `.vp-step__tag--${stepTagTextMatch[1]}`;
	if (sel.startsWith('.vp-step__')) return null;

	// vp-swipe-action：操作按钮文字位于对应语义色按钮 .vp-swipe-action__btn--* 上
	if (sel === '.vp-swipe-action__btn-text') return '.vp-swipe-action__btn--info';
	const swipeBtnTextMatch = sel.match(/^\.vp-swipe-action__btn-text--([a-z-]+)$/);
	if (swipeBtnTextMatch) return `.vp-swipe-action__btn--${swipeBtnTextMatch[1]}`;

	// vp-popover：气泡文案与菜单项按 light / dark 分别位于 .vp-popover__card--light / --dark 上，角标位于 .vp-popover__badge
	if (sel === '.vp-popover__badge-text') return '.vp-popover__badge';
	if (sel === '.vp-popover__text--dark' || sel === '.vp-popover__action-text--dark') return '.vp-popover__card--dark';
	if (sel.startsWith('.vp-popover__')) return '.vp-popover__card--light';

	// vp-dropdown-menu：标题文字位于 .vp-dropdown-menu__bar
	if (sel.startsWith('.vp-dropdown-menu__')) return '.vp-dropdown-menu__bar';

	// vp-dropdown-item：所有选项与空态文案位于 .vp-dropdown-item__panel
	if (sel.startsWith('.vp-dropdown-item__')) return '.vp-dropdown-item__panel';

	// vp-cascader：重试按钮文案位于 .vp-cascader__retry-btn，其余文案位于 .vp-cascader
	if (sel === '.vp-cascader__retry-text') return '.vp-cascader__retry-btn';
	if (sel.startsWith('.vp-cascader__')) return '.vp-cascader';

	// vp-rate：字符与辅助文案直接透出页面底色
	if (sel.startsWith('.vp-rate__')) return null;

	// vp-code-input：格内字符位于方框 .vp-code-input__cell--box 上，禁用文字位于禁用格上
	if (sel === '.vp-code-input__text--disabled') return '.vp-code-input__cell--disabled';
	if (sel === '.vp-code-input__text') return '.vp-code-input__cell--box';

	// vp-code：基础默认文字透出页面底色（变体与语义色组合规则走通用同修饰符匹配）
	if (sel === '.vp-code__text') return null;

	// vp-slide-verify：轨道提示文字位于同状态 __track 上，舞台底部结果条白字位于 __banner--success，遮罩文案位于 __stage-mask
	if (sel === '.vp-slide-verify__hint--success') return '.vp-slide-verify__track--success';
	if (sel === '.vp-slide-verify__hint--fail') return '.vp-slide-verify__track--fail';
	if (sel === '.vp-slide-verify__hint' || sel === '.vp-slide-verify__hint--verifying') return '.vp-slide-verify__track';
	if (sel === '.vp-slide-verify__banner-text') return '.vp-slide-verify__banner--success';
	if (sel === '.vp-slide-verify__stage-mask-text') return '.vp-slide-verify__stage-mask';
	if (sel === '.vp-slide-verify__title') return null;

	// vp-captcha：状态遮罩文字位于 __overlay，纯视图兜底字符位于 __fallback
	if (sel === '.vp-captcha__overlay-text') return '.vp-captcha__overlay';
	if (sel === '.vp-captcha__fallback-char') return '.vp-captcha__fallback';

	// vp-waterfall：默认卡片标题/说明位于 .vp-waterfall__card 上，空态文案直接透出页面底色
	if (sel === '.vp-waterfall__card-title' || sel === '.vp-waterfall__card-desc') return '.vp-waterfall__card';
	if (sel === '.vp-waterfall__empty-text') return null;

	// vp-grid-item：徽标文字位于 .vp-grid-item__badge，其余文案位于 .vp-grid-item__content
	if (sel === '.vp-grid-item__badge-text') return '.vp-grid-item__badge';
	if (sel.startsWith('.vp-grid-item__')) return '.vp-grid-item__content';

	// vp-segmented：激活文案位于 .vp-segmented__thumb，徽标位于 .vp-segmented__badge，常态位于 .vp-segmented 轨道上
	if (sel === '.vp-segmented__badge-text') return '.vp-segmented__badge';
	if (sel === '.vp-segmented__label--active') return '.vp-segmented__thumb';
	if (sel.startsWith('.vp-segmented__')) return '.vp-segmented';

	// vp-pagination：激活页文字位于 __item--active，简洁模式信息位于 .vp-pagination__item 同级默认底色上，其余文字位于页码按钮
	if (sel === '.vp-pagination__text--active') return '.vp-pagination__item--active';
	if (sel === '.vp-pagination__text--ellipsis') return '.vp-pagination__item--ellipsis';
	if (sel === '.vp-pagination__text--disabled') return '.vp-pagination__item--disabled';
	if (sel.startsWith('.vp-pagination__text')) return '.vp-pagination__item';
	if (sel.startsWith('.vp-pagination__info')) return '.vp-pagination__item';

	// vp-back-top：文字按主题风格配对对应的 .vp-back-top__btn--* 背景
	if (sel === '.vp-back-top__text--default') return '.vp-back-top__btn--default';
	if (sel === '.vp-back-top__text--primary') return '.vp-back-top__btn--primary';
	if (sel === '.vp-back-top__text--dark') return '.vp-back-top__btn--dark';

	// vp-swiper：角标、底部标题、数字指示器位于各自深色半透明衬底上，空态/错误位于容器底色上
	if (sel === '.vp-swiper__badge-text') return '.vp-swiper__badge';
	if (sel === '.vp-swiper__title') return '.vp-swiper__title-bar';
	if (sel === '.vp-swiper__number-text') return '.vp-swiper__number';
	if (sel === '.vp-swiper__empty-text' || sel === '.vp-swiper__error-text') return '.vp-swiper__viewport';

	// vp-image-preview：所有文字均位于深墨半透明胶囊/卡片或纯黑画布上
	if (sel === '.vp-image-preview__index-text') return '.vp-image-preview__index-pill';
	if (sel === '.vp-image-preview__title' || sel === '.vp-image-preview__desc') return '.vp-image-preview__caption';
	if (sel === '.vp-image-preview__scale-text') return '.vp-image-preview__toolbar';
	if (sel === '.vp-image-preview__error-text' || sel === '.vp-image-preview__retry-text') return '.vp-image-preview__error-box';

	// vp-image-cropper：暗房深墨面板与确认按钮各对应其真实宿主容器
	if (sel === '.vp-image-cropper__title') return '.vp-image-cropper__header';
	if (sel === '.vp-image-cropper__size-text') return '.vp-image-cropper__size-pill';
	if (sel === '.vp-image-cropper__status-text') return '.vp-image-cropper__status-card';
	if (sel === '.vp-image-cropper__retry-text') return '.vp-image-cropper__retry-btn';
	if (sel === '.vp-image-cropper__angle-text' || sel === '.vp-image-cropper__angle-text--active') return '.vp-image-cropper__angle-badge';
	if (sel === '.vp-image-cropper__ratio-text--active') return '.vp-image-cropper__ratio-pill--active';
	if (sel === '.vp-image-cropper__ratio-text') return '.vp-image-cropper__ratio-pill';
	if (sel === '.vp-image-cropper__tool-label') return '.vp-image-cropper__panel';
	if (sel === '.vp-image-cropper__cancel-text') return '.vp-image-cropper__cancel-btn';
	if (sel === '.vp-image-cropper__confirm-text') return '.vp-image-cropper__confirm-btn';

	// vp-index-bar：吸顶标题、右侧索引栏常态/激活圆点及居中/侧边提示气泡各对应其真实底色容器
	if (sel === '.vp-index-bar__sticky-text') return '.vp-index-bar__sticky';
	if (sel === '.vp-index-bar__item-text') return '.vp-index-bar__sidebar';
	if (sel === '.vp-index-bar__item-text--active') return '.vp-index-bar__item-badge--active';
	if (sel === '.vp-index-bar__tip-text--center') return '.vp-index-bar__tip--center';
	if (sel === '.vp-index-bar__tip-text--side') return '.vp-index-bar__tip--side';

	// vp-notify：文字位于四档语义实心背景 .vp-notify__bar--primary 上
	if (sel === '.vp-notify__text' || sel === '.vp-notify__text--left') return '.vp-notify__bar--primary';

	// vp-number-keyboard：顶栏文字位于 __header，确认键白字/加载图标位于 __key--confirm，其余键帽文字位于 __key
	if (sel === '.vp-number-keyboard__title' || sel === '.vp-number-keyboard__close-text') return '.vp-number-keyboard__header';
	if (sel === '.vp-number-keyboard__key-text--confirm' || sel === '.vp-number-keyboard__loading') return '.vp-number-keyboard__key--confirm';
	if (sel === '.vp-number-keyboard__key-text--action') return '.vp-number-keyboard__key--muted';
	if (sel.startsWith('.vp-number-keyboard__key-text')) return '.vp-number-keyboard__key';

	// vp-plate-keyboard：顶栏标题/清空位于 __header，确认键白字位于 __confirm-btn，槽位文字按普通/激活/新能源映射，按键文字位于 __key 或 __key--muted
	if (sel === '.vp-plate-keyboard__title' || sel === '.vp-plate-keyboard__clear-text') return '.vp-plate-keyboard__header';
	if (sel === '.vp-plate-keyboard__confirm-text') return '.vp-plate-keyboard__confirm-btn';
	if (sel === '.vp-plate-keyboard__slot-text--active') return '.vp-plate-keyboard__slot--active';
	if (sel === '.vp-plate-keyboard__slot-ev-text' || sel === '.vp-plate-keyboard__slot-text--ev') return '.vp-plate-keyboard__slot--ev-idle';
	if (sel === '.vp-plate-keyboard__slot-text') return '.vp-plate-keyboard__slot';
	if (sel === '.vp-plate-keyboard__key-text--action') return '.vp-plate-keyboard__key--muted';
	if (sel.startsWith('.vp-plate-keyboard__key-text')) return '.vp-plate-keyboard__key';

	// vp-table：表头文案位于 __header，汇总文案位于 __summary，空态位于 __empty，勾选字形位于激活复选框 __checkbox--active，其余正文与展开字形位于 __row
	if (sel.startsWith('.vp-table__th-text')) return '.vp-table__header';
	if (sel.startsWith('.vp-table__sum-text')) return '.vp-table__summary';
	if (sel === '.vp-table__empty-text') return '.vp-table__empty';
	if (sel === '.vp-table__check-glyph') return '.vp-table__checkbox--active';
	if (sel === '.vp-table__expand-glyph') return '.vp-table__row';
	if (sel.startsWith('.vp-table__cell-text')) return '.vp-table__row';

	// vp-qrcode：状态遮罩文字位于 __overlay，刷新按钮文字位于 __refresh，错误文字位于 __error
	if (sel === '.vp-qrcode__overlay-text') return '.vp-qrcode__overlay';
	if (sel === '.vp-qrcode__refresh-text') return '.vp-qrcode__refresh';
	if (sel === '.vp-qrcode__error-text') return '.vp-qrcode__error';

	// vp-barcode：错误提示文字位于 __error
	if (sel === '.vp-barcode__error-text') return '.vp-barcode__error';

	// vp-signature：空白引导文字在 __board，错误在 __error，轻量操作文字在 __action-btn，确认白字在 __confirm-btn
	if (sel === '.vp-signature__placeholder-text') return '.vp-signature__board';
	if (sel === '.vp-signature__error-text') return '.vp-signature__error';
	if (sel === '.vp-signature__action-text' || sel === '.vp-signature__action-text--disabled') return '.vp-signature__action-btn';
	if (sel === '.vp-signature__confirm-text') return '.vp-signature__confirm-btn';

	// vp-space / vp-space-item：行内分隔符直接透出页面底色
	if (sel === '.vp-space__split-text' || sel === '.vp-space-item__split-text') return null;

	// vp-sidebar-item：徽标白字位于 __badge，激活文字位于 --active，其余位于默认轨道底
	if (sel === '.vp-sidebar-item__badge-text') return '.vp-sidebar-item__badge';
	if (sel === '.vp-sidebar-item__title--active') return '.vp-sidebar-item--active';
	if (sel.startsWith('.vp-sidebar-item__')) return '.vp-sidebar-item';

	// vp-load-more：状态文字直接透出页面底色
	if (sel.startsWith('.vp-load-more__')) return null;

	// vp-alert：solid 反色文案位于最严格实心底 --solid-info，其余语义文案位于对应 --soft-{type}
	if (sel === '.vp-alert__title--solid' || sel === '.vp-alert__desc--solid' || sel === '.vp-alert__action-text--solid' || sel === '.vp-alert__close-text--solid') {
		return '.vp-alert--solid-info';
	}
	const alertSemanticMatch = sel.match(/^\.vp-alert__(?:title|action-text|close-text)--([a-z-]+)$/);
	if (alertSemanticMatch) return `.vp-alert--soft-${alertSemanticMatch[1]}`;
	if (sel.startsWith('.vp-alert__')) return '.vp-alert--soft-info';

	// vp-share-sheet：徽标白字位于 __badge，取消文字位于 __cancel，其余位于主面板 .vp-share-sheet
	if (sel === '.vp-share-sheet__badge-text') return '.vp-share-sheet__badge';
	if (sel === '.vp-share-sheet__cancel-text') return '.vp-share-sheet__cancel';
	if (sel.startsWith('.vp-share-sheet__')) return '.vp-share-sheet';

	// vp-descriptions-item：带边框标签位于 __label--bordered，其余直接透出页面/卡片底色
	if (sel === '.vp-descriptions-item__label-text--bordered') return '.vp-descriptions-item__label--bordered';
	if (sel.startsWith('.vp-descriptions-item__')) return null;

	return undefined;
}

/* ---------- 1. 批量编译 SCSS ---------- */
function compile() {
	const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vapor-ui-sass-'));
	const files = fs.readdirSync(COMPONENTS)
		.map((dir) => path.join(COMPONENTS, dir, 'index.scss'))
		.filter((f) => fs.existsSync(f));
	if (files.length === 0) {
		throw new Error('未找到组件样式：' + COMPONENTS);
	}
	// 按批编译组件 SCSS，避免 Windows 下命令行参数总长度超出 8191 字符上限
	const CHUNK_SIZE = 15;
	for (let i = 0; i < files.length; i += CHUNK_SIZE) {
		const chunk = files.slice(i, i + CHUNK_SIZE);
		const pairs = chunk
			.map((file) => {
				const out = path.join(outDir, path.basename(path.dirname(file)) + '.css');
				return `"${file}:${out}"`;
			})
			.join(' ');
		const cmd = `npx --yes sass@1.77.8 --no-source-map --style=expanded ${pairs}`;
		execSync(cmd, { stdio: ['ignore', 'ignore', 'inherit'] });
	}
	return outDir;
}

/* ---------- 2. 解析 CSS ---------- */
function parseCss(css) {
	const rules = [];
	let i = 0;
	let buf = '';
	const stack = [];
	css = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@charset[^;]*;/g, '');
	while (i < css.length) {
		const c = css[i];
		if (c === '{') {
			const header = buf.trim();
			buf = '';
			if (header.startsWith('@media')) {
				stack.push(header);
				i++;
				continue;
			}
			if (header.startsWith('@')) {
				let depth = 1, j = i + 1;
				while (j < css.length && depth > 0) {
					if (css[j] === '{') depth++;
					else if (css[j] === '}') depth--;
					j++;
				}
				i = j;
				continue;
			}
			let depth = 1, j = i + 1;
			while (j < css.length && depth > 0) {
				if (css[j] === '{') depth++;
				else if (css[j] === '}') depth--;
				j++;
			}
			const decls = {};
			for (const line of css.slice(i + 1, j - 1).split(';')) {
				const idx = line.indexOf(':');
				if (idx < 0) continue;
				const p = line.slice(0, idx).trim();
				const v = line.slice(idx + 1).trim();
				if (p && v) decls[p] = v;
			}
			const dark = stack.some((s) => /prefers-color-scheme:\s*dark/.test(s));
			for (const sel of header.split(',')) {
				rules.push({ sel: sel.trim(), decls, dark });
			}
			i = j;
			continue;
		}
		if (c === '}') {
			if (stack.length > 0) stack.pop();
			buf = '';
			i++;
			continue;
		}
		buf += c;
		i++;
	}
	return rules;
}

/* ---------- 3. 选择器特征 ---------- */
function classesOf(sel) {
	return (sel.match(/\.[A-Za-z0-9_-]+/g) || []).map((c) => c.slice(1));
}
function componentOf(sel) {
	const first = classesOf(sel)[0];
	if (!first) return '';
	const cut = first.search(/__|--/);
	return cut < 0 ? first : first.slice(0, cut);
}
function modifiersOf(sel) {
	const set = new Set();
	for (const cls of classesOf(sel)) {
		const parts = cls.split('--');
		for (let i = 1; i < parts.length; i++) set.add(parts[i]);
	}
	return [...set].sort().join('+');
}

/* ---------- 4. 颜色工具 ---------- */
function parseRgb(hex) {
	return [
		parseInt(hex.slice(1, 3), 16),
		parseInt(hex.slice(3, 5), 16),
		parseInt(hex.slice(5, 7), 16)
	];
}
function toHex(r, g, b) {
	const clamp = (n) => Math.max(0, Math.min(255, Math.round(n)));
	return '#' + [r, g, b].map((n) => clamp(n).toString(16).padStart(2, '0')).join('');
}
function compositeRgba(r, g, b, a, backdropHex) {
	const [br, bg, bb] = parseRgb(backdropHex || '#ffffff');
	const alpha = Math.max(0, Math.min(1, a));
	return toHex(
		r * alpha + br * (1 - alpha),
		g * alpha + bg * (1 - alpha),
		b * alpha + bb * (1 - alpha)
	);
}
function hexOf(value, backdropHex) {
	if (!value || value === 'transparent' || value === 'none') return null;
	// 提取 var(..., fallback) 的回退值（支持嵌套 var）
	let candidate = value;
	const varFallback = value.match(/var\([^,]+,\s*(.+)\)\s*$/);
	if (varFallback) candidate = varFallback[1].trim();
	// 优先匹配 #hex
	const hexMatch = candidate.match(/(#[0-9a-fA-F]{3,8})\b/);
	if (hexMatch) {
		let hex = hexMatch[1];
		if (hex.length === 4) hex = '#' + hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3];
		return hex.slice(0, 7).toLowerCase();
	}
	// 支持 rgba(r, g, b, a) / rgb(r, g, b) 与底色合成
	const rgbaMatch = candidate.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/);
	if (rgbaMatch) {
		const r = Number(rgbaMatch[1]);
		const g = Number(rgbaMatch[2]);
		const b = Number(rgbaMatch[3]);
		const a = rgbaMatch[4] !== undefined ? Number(rgbaMatch[4]) : 1;
		return compositeRgba(r, g, b, a, backdropHex || '#ffffff');
	}
	return null;
}
function luminance(hex) {
	const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((s) =>
		s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
	);
	return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function contrast(a, b) {
	const l1 = luminance(a);
	const l2 = luminance(b);
	const hi = Math.max(l1, l2);
	const lo = Math.min(l1, l2);
	return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100;
}

/* ---------- 5. 配对与检查 ----------
   判定分六类：
   - 文字（color）：必须 ≥ 4.5:1（AA 正文），不达标即阻断
   - 品牌填充上的白字：必须 ≥ 3:1（WCAG 1.4.11 非文本对比度），不达标即阻断
   - 功能性图形（loading 圆环 / 脉冲点 / spinner 描边）：必须 ≥ 3:1（WCAG 1.4.11），不达标即阻断
   - 失效控件文字（--disabled / --placeholder / --muted）：仅作提示，不阻断
   - 品牌填充与页面底色的对比：仅作提示
   - 装饰性描边（卡片边框、标签边框等）：仅作提示，不阻断
*/
function main() {
	const outDir = compile();
	let rules = [];
	try {
		for (const file of fs.readdirSync(outDir)) {
			if (!file.endsWith('.css')) continue;
			rules = rules.concat(parseCss(fs.readFileSync(path.join(outDir, file), 'utf8')));
		}
	} finally {
		fs.rmSync(outDir, { recursive: true, force: true });
	}

	const text = [];
	const fillText = [];
	const inactiveText = [];
	const functional = [];
	const decorative = [];
	const fillVsPage = [];

	for (const mode of ['light', 'dark']) {
		const dark = mode === 'dark';
		// 深色模式按选择器合并浅色基础声明与深色覆写，避免“深色改了背景但未改字色”漏检
		let pool;
		if (!dark) {
			pool = rules.filter((r) => !r.dark);
		} else {
			const lightBySel = new Map();
			for (const r of rules) {
				if (!r.dark) {
					lightBySel.set(r.sel, Object.assign({}, lightBySel.get(r.sel) || {}, r.decls));
				}
			}
			const darkBySel = new Map();
			for (const r of rules) {
				if (r.dark) {
					darkBySel.set(r.sel, Object.assign({}, darkBySel.get(r.sel) || {}, r.decls));
				}
			}
			pool = [];
			const seen = new Set();
			for (const [sel, dDecls] of darkBySel.entries()) {
				seen.add(sel);
				pool.push({
					sel,
					decls: Object.assign({}, lightBySel.get(sel) || {}, dDecls),
					dark: true
				});
			}
			// 浅色声明了 color 且未在深色覆写的选择器（例如继承浅色白字但宿主背景变深/亮），也纳入深色校验
			for (const [sel, lDecls] of lightBySel.entries()) {
				if (!seen.has(sel) && (lDecls['color'] || lDecls['background-color'])) {
					pool.push({ sel, decls: lDecls, dark: true });
				}
			}
		}
		const hasRuleBg = (r) => Boolean(r.decls['background-color'] || (r.decls['background-image'] && /linear-gradient\(/i.test(r.decls['background-image'])));
		const bgRules = pool.filter(hasRuleBg);
		const containerBgRules = bgRules.filter((r) => !isNonContainerBg(r.sel));
		const lightBgRules = rules.filter((r) => !r.dark && hasRuleBg(r));

		/* 品牌填充色块：实心按钮 / 实心标签的底色，「压在色块上的前景色」（on-bg）逐个与它们核对。 */
		const brandFillRules = bgRules.filter((r) => {
			if (!/--(solid|filled)\./.test(r.sel)) return false;
			if (isNonContainerBg(r.sel)) return false;
			return !modifiersOf(r.sel).split('+').includes('pressing');
		});

		const findRuleBySelector = (selector) => {
			// 深色模式未重写的半透明蒙层（如 .vp-upload__mask）回退到浅色定义
			return bgRules.find((r) => r.sel === selector) || (dark ? lightBgRules.find((r) => r.sel === selector) : null);
		};

		const findBg = (rule) => {
			const sel = rule.sel;
			// 1. 规则自身声明了有效背景色（如 .vp-tabs__badge、.vp-tag--primary），优先使用自身背景
			if (rule.decls['background-color'] && hexOf(rule.decls['background-color'], PAGE_BG[mode])) {
				return rule;
			}
			// 2. 显式宿主容器映射（处理多容器组件与遮罩层干扰）
			const explicit = explicitHostSelector(sel);
			if (explicit === null) return null;
			if (typeof explicit === 'string') {
				return findRuleBySelector(explicit) || null;
			}
			// 3. 同组件 + 同修饰类（仅从内容容器候选池查找，跳过遮罩/装饰块）
			const comp = componentOf(sel);
			const mods = modifiersOf(sel);
			let found = containerBgRules.find((r) => componentOf(r.sel) === comp && modifiersOf(r.sel) === mods);
			if (!found) {
				// 兜底查找含非容器类但修饰符完全匹配（如 __track--on）
				found = bgRules.find((r) => componentOf(r.sel) === comp && modifiersOf(r.sel) === mods && mods !== '');
			}
			if (!found) {
				// 回退：label 用复合修饰符（如 radio 的 --button-checked）表示父容器组合状态（--button--checked）
				const single = mods.split('+');
				if (single.length === 1 && single[0].includes('-')) {
					const key = single[0].split('-').sort().join('+');
					found = bgRules.find((r) => componentOf(r.sel) === comp && modifiersOf(r.sel) === key);
				}
			}
			return found || null;
		};

		for (const rule of pool) {
			// 1. 文字（color）
			const colorValue = rule.decls['color'];
			if (colorValue && !/--on-bg/.test(rule.sel)) {
				const fg = hexOf(colorValue, PAGE_BG[mode]);
				const bgRule = findBg(rule);
				// 蒙层（如 .vp-upload__mask）及渐变底托（如 .vp-swiper__title-bar）最坏场景下盖在纯白图上，按纯白合成最严格校验
				const bgDecl = bgRule ? (bgRule.decls['background-color'] || bgRule.decls['background-image']) : null;
				const isImageOverlay = bgRule && (bgRule.sel.includes('__mask') || (!bgRule.decls['background-color'] && bgRule.decls['background-image']));
				const backdrop = isImageOverlay ? '#ffffff' : PAGE_BG[mode];
				const bg = bgRule ? hexOf(bgDecl, backdrop) : PAGE_BG[mode];
				if (fg && bg) {
					const onFill = !!bgRule && isBrandFillRule(bgRule) && /^#(ffffff|fff)$/.test(fg);
					const exception = onFill ? findFillException(fg, bg) : null;
					const inactive = modifiersOf(rule.sel).split('+').some((m) => INACTIVE_MODIFIERS.includes(m));
					const row = {
						mode, selector: rule.sel, fg, bg,
						on: bgRule ? bgRule.sel : '页面底色',
						ratio: contrast(fg, bg), min: onFill ? FILL_TEXT_MIN : TEXT_MIN,
						exempt: exception ? exception.reason : null
					};
					if (onFill) {
						fillText.push(row);
					} else if (inactive) {
						inactiveText.push(row);
					} else {
						text.push(row);
					}
				}
			}

			// 2. on-bg 前景色（实心按钮图标、复选框对勾等）
			if (/--on-bg/.test(rule.sel) && rule.decls['color']) {
				const fg = hexOf(rule.decls['color'], PAGE_BG[mode]);
				if (fg) {
					for (const fill of brandFillRules) {
						const fillBg = hexOf(fill.decls['background-color'], PAGE_BG[mode]);
						if (!fillBg) continue;
						const exception = findFillException(fg, fillBg);
						fillText.push({
							mode, selector: rule.sel, fg, bg: fillBg,
							on: fill.sel,
							ratio: contrast(fg, fillBg), min: FILL_TEXT_MIN,
							exempt: exception ? exception.reason : null
						});
					}
				}
			}

			// 3. 描边与旋转加载环（border-color / border-top-color）
			const borderValue = rule.decls['border-color'];
			const borderTopValue = rule.decls['border-top-color'];
			const isSpinnerTop =
				!!borderTopValue &&
				(rule.sel.includes('__ring') || rule.sel.includes('__spinner'));

			if (isSpinnerTop) {
				const fg = hexOf(borderTopValue, PAGE_BG[mode]);
				const bgRule = findBg(rule);
				const bg = bgRule ? hexOf(bgRule.decls['background-color'], PAGE_BG[mode]) : PAGE_BG[mode];
				if (fg && bg) {
					const exception = findFillException(fg, bg);
					functional.push({
						mode, selector: rule.sel, fg, bg,
						on: bgRule ? bgRule.sel : '页面底色',
						ratio: contrast(fg, bg), min: GRAPHIC_MIN,
						exempt: exception ? exception.reason : null
					});
				}
			}

			if (borderValue) {
				const fg = hexOf(borderValue, PAGE_BG[mode]);
				const bgRule = findBg(rule);
				const bg = bgRule ? hexOf(bgRule.decls['background-color'], PAGE_BG[mode]) : null;
				if (fg) {
					const isFunctional = rule.sel.includes('__loading');
					if (isFunctional) {
						if (bg) {
							const exception = findFillException(fg, bg);
							functional.push({
								mode, selector: rule.sel, fg, bg,
								on: bgRule.sel, ratio: contrast(fg, bg), min: GRAPHIC_MIN,
								exempt: exception ? exception.reason : null
							});
						}
					} else if (bg && fg !== bg) {
						decorative.push({
							mode, selector: rule.sel, fg, bg: PAGE_BG[mode],
							on: '页面底色', ratio: contrast(fg, PAGE_BG[mode]), min: GRAPHIC_MIN
						});
					}
				}
			}

			// 4. 加载脉冲点（.vp-loading__dot*）功能性图形检查
			if (/^\.vp-loading__dot/.test(rule.sel) && rule.decls['background-color']) {
				const fg = hexOf(rule.decls['background-color'], PAGE_BG[mode]);
				if (fg) {
					functional.push({
						mode, selector: rule.sel, fg, bg: PAGE_BG[mode],
						on: '页面底色', ratio: contrast(fg, PAGE_BG[mode]), min: GRAPHIC_MIN,
						exempt: null
					});
				}
			}
		}

		// 品牌填充色（实心按钮 / 实心标签的底色）与页面底色的对比：仅作提示
		for (const r of bgRules) {
			if (!/--(solid|filled)/.test(r.sel)) continue;
			const bg = hexOf(r.decls['background-color'], PAGE_BG[mode]);
			if (!bg || bg === '#ffffff') continue;
			fillVsPage.push({
				mode, selector: r.sel, fg: bg, bg: PAGE_BG[mode],
				on: '页面底色', ratio: contrast(bg, PAGE_BG[mode]), min: GRAPHIC_MIN
			});
		}
	}

	const blocking = [...text, ...fillText, ...functional];
	const failed = blocking.filter((r) => r.ratio < r.min && !r.exempt);
	const exempted = blocking.filter((r) => r.exempt);

	const print = (title, list, blockingRows) => {
		console.log(`## ${title}\n`);
		if (!list.length) {
			console.log('（无）\n');
			return;
		}
		console.log('| 前景 | 背景 | 对比度 | 阈值 | 判定 | 选择器 |');
		console.log('| --- | --- | --- | --- | --- | --- |');
		for (const r of list.slice().sort((a, b) => a.ratio - b.ratio)) {
			const mark = r.exempt ? '⚠️ 例外' : blockingRows ? (r.ratio >= r.min ? '✅' : '❌') : 'ℹ️';
			console.log(`| ${r.fg} | ${r.bg} | ${r.ratio}:1 | ${r.min}:1 | ${mark} | \`${r.selector}\` |`);
		}
		console.log('');
	};

	console.log('# vapor-ui 对比度检查\n');
	console.log(`> 浅色模式页面底色 ${PAGE_BG.light}，深色模式页面底色 ${PAGE_BG.dark}\n`);
	print('文字对比度（阻断项，阈值 4.5:1）', text, true);
	print('品牌填充上的白字（阻断项，阈值 3:1，按 WCAG 1.4.11 非文本对比度判定）', fillText, true);
	print('功能性图形对比度（阻断项，阈值 3:1）', functional, true);
	print('失效控件文字（提示项，不阻断，WCAG 1.4.3 失效组件豁免）', inactiveText, false);
	print('品牌填充与页面底色（提示项，不阻断）', fillVsPage, false);
	print('装饰性描边（提示项，不阻断）', decorative, false);

	if (exempted.length) {
		console.log('已知例外（不阻断）：');
		for (const r of exempted) {
			console.log(`  - ${r.mode} ${r.selector} ${r.fg} on ${r.bg} = ${r.ratio}:1 —— ${r.exempt}`);
		}
		console.log('');
	}

	console.log(
		`共 ${blocking.length} 项阻断检查，未达标 ${failed.length} 项` +
			(failed.length
				? '：\n' + failed.map((r) => `  - ${r.mode} ${r.selector} ${r.fg} on ${r.bg} = ${r.ratio}:1`).join('\n')
				: ' ✅')
	);
	process.exit(failed.length ? 1 : 0);
}

main();
