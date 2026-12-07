# 经验教训（运行验证后记录）

## vapor-input 键盘高度事件

- 蒸汽模式 Android 真机上，内置 `input` 的 `@keyboardheightchange` 可正常派发，`event.detail.height` / `duration` 有效（实测 height≈360、duration=0），无需用 `uni.onKeyboardHeightChange` 兜底。
- 演示/调试时若把状态文本放在输入框下方，软键盘弹出会遮挡；状态文本应放在输入框上方才能实时观察。
- 部分真机禁用了 adb 输入注入（`SecurityException: INJECT_EVENTS`），`adb shell input tap/keyevent` 均失败，自动化验证需改用模拟器或人工交互。
