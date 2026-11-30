// 主进程与渲染进程共用的快捷键默认值。
//
// 平台由调用方传入：主进程读 process.platform，渲染进程读 window.api.platform，
// 这样同一个模块在两边都能用，也不会被 import 时机绑死在某一个平台上。

/**
 * 「唤醒主窗口」全局快捷键的默认值。
 *
 * 和快速录入（Alt+Shift+V）/ 快速查看（Alt+Shift+B）凑成同一组组合键，
 * 但用 M（main window）区分，默认值之间不会互相抢占。
 *
 * 3.0 起两个平台都用 Alt+Shift+M：macOS 的 Command+Shift+M 是上游 Pro 的
 * 「导入会议笔记」（见 lib/voice/shortcut-conflicts.ts 的 APP_SHORTCUTS），
 * 默认值撞上应用内快捷键会被提示，等于开箱即坏。Electron 在 macOS 上把 Alt 当 Option。
 */
export function defaultWakeHotkey(_isMac: boolean): string {
  return 'Alt+Shift+M'
}

/**
 * 「快速添加任务」全局快捷键的默认值。
 *
 * 触发后只弹出快速录入小窗（输入框 + 日期/提醒/优先级等工具条），主窗口在前台时
 * 则直接进入主窗口内的新建任务状态。用 N（new task）区分，与 V/B/M 不冲突。
 *
 * 同样两个平台一致：macOS 的 Command+Shift+N 是上游的「新建日程」。
 */
export function defaultQuickAddHotkey(_isMac: boolean): string {
  return 'Alt+Shift+N'
}

/**
 * 两个 Electron accelerator 是否是同一个组合键。
 *
 * 用户录出来的顺序固定（Ctrl+Alt+Shift+Key），但配置文件可能被手改或由
 * 旧版本写入（Shift+Alt+M 之类），所以在比较前先拆开、归一化、排序。
 */
export function sameAccelerator(a: string, b: string): boolean {
  return normalizeAccelerator(a) === normalizeAccelerator(b)
}

function normalizeAccelerator(accelerator: string): string {
  return accelerator
    .split('+')
    .map((part) => part.trim().toLowerCase())
    .filter(Boolean)
    .sort()
    .join('+')
}
