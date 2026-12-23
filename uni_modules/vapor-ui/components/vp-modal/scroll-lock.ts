/**
 * 复用公共滚动锁，与 vp-popup 等弹层共享引用计数。
 */
export { lockPageScroll, unlockPageScroll } from '../../utils/scroll-lock'
