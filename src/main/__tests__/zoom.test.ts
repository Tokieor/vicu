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

function mockContents(current: number) {
  return {
    isDestroyed: () => false,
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
