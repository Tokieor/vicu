/**
 * 倒数日 / 纪念日的数据规则（桌面端与 Web 端共用，import-free）。
 *
 * 数据本身不放在 settings 里，而是序列化进一条隐藏的 Vikunja 任务（见
 * `src/main/countdown-protocol.ts` 与 docs/cross-app-semantics-v1.md 第 10 章），所以这里是纯
 * 数据层：只管条目结构、校验和日期计算，不碰 IPC 或界面。
 */

/** 一条倒数日 / 纪念日。 */
export interface CountdownItem {
  /** 本地生成的稳定 id，用于列表 key 和删除。 */
  id: string
  /** 显示名称，例如「年假」「结婚纪念日」。 */
  title: string
  /** 本地日历日期 `YYYY-MM-DD`（不是 UTC 时间戳，避免跨时区挪一天）。 */
  date: string
  /** `none`：一次性倒数；`yearly`：每年重复的纪念日。 */
  repeat: 'none' | 'yearly'
  /** 可选备注。 */
  note?: string
}

/** 存进 carrier 的整个文档。 */
export interface CountdownDocument {
  version: 1
  items: CountdownItem[]
}

export const COUNTDOWN_VERSION = 1 as const

/** 空文档。 */
export function emptyCountdownDocument(): CountdownDocument {
  return { version: COUNTDOWN_VERSION, items: [] }
}

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/

/** `YYYY-MM-DD` 且是真实存在的日期（拒绝 2026-02-30 这类）。 */
export function isDateOnly(value: unknown): value is string {
  if (typeof value !== 'string') return false
  const match = DATE_RE.exec(value)
  if (!match) return false
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (month < 1 || month > 12 || day < 1 || day > 31) return false
  const date = new Date(year, month - 1, day)
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day
}

/** 把本地日期格式化成 `YYYY-MM-DD`。 */
export function formatDateOnly(date: Date): string {
  const year = String(date.getFullYear()).padStart(4, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/** 解析 `YYYY-MM-DD` 为本地日历当天的 00:00，非法返回 null。 */
export function parseDateOnly(value: string): Date | null {
  if (!isDateOnly(value)) return null
  const match = DATE_RE.exec(value)!
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
}

/** 两个本地日历日期相差的天数（用 UTC 差值算，避开夏令时导致的 23/25 小时）。 */
export function daysBetween(from: string, to: string): number {
  const a = parseDateOnly(from)
  const b = parseDateOnly(to)
  if (!a || !b) return 0
  const utc = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())
  return Math.round((utc(b) - utc(a)) / 86_400_000)
}

/** 非闰年的 2 月 29 日按 2 月 28 日庆祝。 */
function occurrenceIn(year: number, month: number, day: number): string {
  if (month === 2 && day === 29) {
    const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
    if (!leap) return formatDateOnly(new Date(year, 1, 28))
  }
  return formatDateOnly(new Date(year, month - 1, day))
}

/** 一次倒数 / 纪念日的状态，供界面显示。 */
export interface CountdownState {
  /** 距目标还有几天；负数表示已经过去。 */
  days: number
  /** 实际要倒数的那一天（`yearly` 可能是今年或明年的某天）。 */
  target: string
  /** 周年数，仅 `yearly` 且已经过了第一次时出现。 */
  years?: number
}

/**
 * 算出「今天」看到的状态。`today` 传本地日历日期 `YYYY-MM-DD`。
 *
 * - 一次性条目：目标已过就返回负天数（界面显示「已过 N 天」）。
 * - 每年重复：今年的日子还没到就用今年，到了/过了就用明年，并算出届时的周年数。
 */
export function countdownState(item: CountdownItem, today: string): CountdownState {
  const original = parseDateOnly(item.date)
  if (!original) return { days: 0, target: today }
  if (item.repeat !== 'yearly') return { days: daysBetween(today, item.date), target: item.date }

  const current = parseDateOnly(today)
  if (!current) return { days: 0, target: item.date }
  const month = original.getMonth() + 1
  const day = original.getDate()
  let year = current.getFullYear()
  let target = occurrenceIn(year, month, day)
  if (daysBetween(today, target) < 0) {
    year += 1
    target = occurrenceIn(year, month, day)
  }
  const years = year - original.getFullYear()
  return { days: daysBetween(today, target), target, years: years > 0 ? years : undefined }
}

/** 按目标日期排序，方便界面直接渲染。 */
export function sortCountdowns(items: readonly CountdownItem[], today: string): CountdownItem[] {
  return [...items].sort((a, b) => {
    const left = countdownState(a, today)
    const right = countdownState(b, today)
    return left.days - right.days || a.title.localeCompare(b.title)
  })
}

/** 生成条目 id（优先浏览器 / Electron 的 crypto.randomUUID）。 */
export function newCountdownId(): string {
  const uuid = globalThis.crypto?.randomUUID?.()
  return uuid ?? `cd-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

// --- 校验与规范化 ---------------------------------------------------------------------------

/** 一条条目是否可信任（从 carrier 解出来的数据必须先过这一关）。 */
export function isCountdownItem(value: unknown): value is CountdownItem {
  if (!value || typeof value !== 'object') return false
  const item = value as Partial<CountdownItem>
  if (typeof item.id !== 'string' || item.id === '') return false
  if (typeof item.title !== 'string' || item.title.trim() === '' || item.title.length > 200) return false
  if (!isDateOnly(item.date)) return false
  if (item.repeat !== 'none' && item.repeat !== 'yearly') return false
  if (item.note !== undefined && (typeof item.note !== 'string' || item.note.length > 2000)) return false
  return true
}

/** 文档是否可信任；重复 id 视为损坏。 */
export function isCountdownDocument(value: unknown): value is CountdownDocument {
  if (!value || typeof value !== 'object') return false
  const document = value as Partial<CountdownDocument>
  if (document.version !== COUNTDOWN_VERSION) return false
  if (!Array.isArray(document.items)) return false
  const ids = new Set<string>()
  for (const item of document.items) {
    if (!isCountdownItem(item) || ids.has(item.id)) return false
    ids.add(item.id)
  }
  return true
}

/** 丢掉损坏的条目与重复 id；carrier 被别的版本写过也不会让整个界面打不开。 */
export function normalizeCountdowns(value: unknown): CountdownDocument {
  if (!value || typeof value !== 'object') return emptyCountdownDocument()
  const items = (value as { items?: unknown }).items
  if (!Array.isArray(items)) return emptyCountdownDocument()
  const seen = new Set<string>()
  const kept: CountdownItem[] = []
  for (const item of items) {
    if (!isCountdownItem(item) || seen.has(item.id)) continue
    seen.add(item.id)
    kept.push({ ...item, title: item.title.trim(), note: item.note?.trim() || undefined })
  }
  return { version: COUNTDOWN_VERSION, items: kept }
}
