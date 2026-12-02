import { beforeEach, describe, expect, it, vi } from 'vitest'

const e = vi.hoisted(() => ({
  windows: [] as unknown[],
  setZoomFactor: vi.fn(),
}))

vi.mock('electron', () => ({
  BrowserWindow: { getAllWindows: () => e.windows },
}))

import { applyZoomToAllWindows, applyZoomToWebContents, applyZoomToWindow, zoomFactorOf } from '../zoom'

type Contents = Parameters<typeof applyZoomToWebContents>[0]
type Win = Parameters<typeof applyZoomToWindow>[0]

function mockContents(current: number, url = 'file:///opt/Vicu/resources/renderer/index.html') {
  return {
    isDestroyed: () => false,
    getURL: vi.fn(() => url),
    getZoomFactor: vi.fn(() => current),
    setZoomFactor: e.setZoomFactor,
    once: vi.fn(),
  }
}

beforeEach(() => {
  e.setZoomFactor.mockClear()
  e.windows.length = 0
})

describe('zoomFactorOf', () => {
  it('reads the saved value and falls back to 100%', () => {
    expect(zoomFactorOf({ zoom_factor: 1.25 })).toBe(1.25)
    expect(zoomFactorOf({})).toBe(1)
    expect(zoomFactorOf(null)).toBe(1)
  })
})

describe('applyZoomToWebContents', () => {
  it('applies the saved factor', () => {
    applyZoomToWebContents(mockContents(1) as unknown as Contents, { zoom_factor: 1.25 })
    expect(e.setZoomFactor).toHaveBeenCalledWith(1.25)
  })

  it('does nothing when already at that factor', () => {
    applyZoomToWebContents(mockContents(1.25) as unknown as Contents, { zoom_factor: 1.25 })
    expect(e.setZoomFactor).not.toHaveBeenCalled()
  })

  it('ignores destroyed contents', () => {
    const c = { ...mockContents(1), isDestroyed: () => true }
    applyZoomToWebContents(c as unknown as Contents, { zoom_factor: 1.5 })
    expect(e.setZoomFactor).not.toHaveBeenCalled()
  })

  it('keeps quick entry and quick view popups at 100%', () => {
    const entry = mockContents(1.25, 'file:///opt/Vicu/resources/renderer/quick-entry/index.html')
    const view = mockContents(1.25, 'http://localhost:5173/quick-view/index.html#/x')
    applyZoomToWebContents(entry as unknown as Contents, { zoom_factor: 1.25 })
    applyZoomToWebContents(view as unknown as Contents, { zoom_factor: 1.25 })
    expect(e.setZoomFactor).toHaveBeenCalledTimes(2)
    expect(e.setZoomFactor).toHaveBeenNthCalledWith(1, 1)
    expect(e.setZoomFactor).toHaveBeenNthCalledWith(2, 1)
  })
})

describe('applyZoomToWindow', () => {
  it('applies now and again after the page loads (navigation resets zoom)', () => {
    const c = mockContents(1)
    const win = { isDestroyed: () => false, webContents: c } as unknown as Win
    applyZoomToWindow(win, { zoom_factor: 1.1 })
    expect(e.setZoomFactor).toHaveBeenCalledWith(1.1)
    expect(c.once).toHaveBeenCalledWith('did-finish-load', expect.any(Function))
  })
})

describe('applyZoomToAllWindows', () => {
  it('updates every open window when the setting changes', () => {
    const a = mockContents(1)
    const b = mockContents(1.5)
    e.windows.push(
      { isDestroyed: () => false, webContents: a },
      { isDestroyed: () => false, webContents: b },
    )
    applyZoomToAllWindows({ zoom_factor: 0.9 })
    expect(e.setZoomFactor).toHaveBeenCalledTimes(2)
    expect(e.setZoomFactor).toHaveBeenCalledWith(0.9)
    // 配置变更不重复注册加载监听，避免监听器累积。
    expect(a.once).not.toHaveBeenCalled()
  })
})
