import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * 一个通道只能注册一次。
 *
 * Electron 的 `ipcMain.handle` 对同一个通道第二次调用会抛
 * `Attempted to register a second handler for 'xxx'`，而 `registerIpcHandlers()` 是在
 * 建窗口之前同步跑的 —— 一旦抛错，后面所有通道都没注册，界面拿不到任何数据，窗口白屏。
 *
 * 3.0 合并时上游把任务/项目/标签通道搬到了 `handlers/portable.ts`（桌面和 Web 共用），
 * 分叉里的旧副本还留在 `ipc-handlers.ts`，25 个通道被注册两遍，就是这样白屏的。
 * 这里静态扫一遍主进程源码兜住同类问题 —— 比 mock ipcMain 更直接，因为测试里的 mock
 * 通常用 Map.set 静默覆盖，正好把这个缺陷藏住了。
 */

const MAIN = join(process.cwd(), 'src', 'main')

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) {
      // 测试自己不注册通道，跳过以免把 mock 里的字符串算进来。
      return name === '__tests__' ? [] : sourceFiles(path)
    }
    return path.endsWith('.ts') ? [path] : []
  })
}

/** `handle('x', …)` / `handleTrusted('x', …)`，即 secure-ipc 的两个入口。 */
const REGISTRATION = /\b(?:handle|handleTrusted)\(\s*'([^']+)'/g

describe('ipc channels', () => {
  it('registers every channel once', () => {
    const seen = new Map<string, string[]>()

    for (const file of sourceFiles(MAIN)) {
      const text = readFileSync(file, 'utf8')
      for (const match of text.matchAll(REGISTRATION)) {
        const channel = match[1]
        const where = seen.get(channel) ?? []
        where.push(file.slice(MAIN.length + 1).replaceAll('\\', '/'))
        seen.set(channel, where)
      }
    }

    const twice = [...seen]
      .filter(([, files]) => files.length > 1)
      .map(([channel, files]) => `${channel}: ${files.join(' + ')}`)

    // 报错时列出全部重复项，而不是第一条 —— 合并后往往一次冒出好几个。
    expect(twice).toEqual([])
    expect(seen.size).toBeGreaterThan(100)
  })
})
