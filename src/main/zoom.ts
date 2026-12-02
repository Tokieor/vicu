/**
 * 界面缩放：把配置里的 `zoom_factor` 应用到 Electron 的 webContents。
 *
 * 设置逐设备保存在 config.json（与语言、主题一样），不进同步偏好，也不影响服务器数据。
 * 菜单的“放大/缩小/实际大小”仍然可以临时调整当前窗口；这里的设置在窗口创建时和各处
 * 配置写入时应用，作为启动时的基准值。
 */
import { BrowserWindow, type WebContents } from 'electron'
import type { AppConfig } from './config'
import { normalizeZoomFactor } from '../shared/config-types'

/** 当前生效的缩放；缺失或非法值为 1（100%）。 */
export function zoomFactorOf(config: Pick<AppConfig, 'zoom_factor'> | null | undefined): number {
  return normalizeZoomFactor(config?.zoom_factor)
}

/**
 * 快速录入/快速查看是固定宽度的浮层，底部工具栏在 CSS 层已经排好版。
 * 跟随全局缩放会让 CSS 视口变窄、按钮换行，所以这两个窗口恒定保持 100%。
 */
const POPUP_URL = /\/quick-(?:entry|view)\/index\.html(?:$|[?#])/

function zoomFactorFor(
  contents: WebContents,
  config: Pick<AppConfig, 'zoom_factor'> | null | undefined,
): number {
  try {
    if (POPUP_URL.test(contents.getURL())) return 1
  } catch {
    // 窗口关闭过程中 getURL() 可能抛错，按普通窗口处理即可。
  }
  return zoomFactorOf(config)
}

/** 应用到一个 webContents（幂等：已经是该值时不动）。 */
export function applyZoomToWebContents(
  contents: WebContents | null | undefined,
  config: Pick<AppConfig, 'zoom_factor'> | null | undefined,
): void {
  if (!contents || contents.isDestroyed()) return
  const factor = zoomFactorFor(contents, config)
  try {
    if (Math.abs(contents.getZoomFactor() - factor) < 0.001) return
    contents.setZoomFactor(factor)
  } catch (err) {
    // 窗口正在关闭、页面尚未就绪时最常见。设置已经落盘，下次创建窗口会再应用。
    console.warn('[Zoom] Could not apply zoom factor:', err instanceof Error ? err.message : err)
  }
}

/** 新窗口：立即应用，并在页面加载完成后再应用一次（导航会把缩放重置为默认值）。 */
export function applyZoomToWindow(
  win: BrowserWindow,
  config: Pick<AppConfig, 'zoom_factor'> | null | undefined,
): void {
  if (win.isDestroyed()) return
  applyZoomToWebContents(win.webContents, config)
  win.webContents.once('did-finish-load', () => applyZoomToWebContents(win.webContents, config))
}

/** 配置变更：对所有现存窗口实时应用，不重复注册加载监听。 */
export function applyZoomToAllWindows(config: Pick<AppConfig, 'zoom_factor'> | null | undefined): void {
  for (const win of BrowserWindow.getAllWindows()) {
    if (!win.isDestroyed()) applyZoomToWebContents(win.webContents, config)
  }
}
