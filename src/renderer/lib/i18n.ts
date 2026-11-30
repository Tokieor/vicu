// 兼容层：上游 3.0 改用 i18next + locales/*.json 的词条目录，本地组件仍使用
// `t` / `useLocale` / `changeLocale`，这里把两者接起来。
//
// 本地词条（locales/zh.json 里来自原 zh.ts 的部分）以英文原文为 key，句子里可能带点号，
// 所以调用时关掉 keySeparator；上游的命名 key（如 `nav.inbox`）走各自的 useTranslation。
import { useSyncExternalStore } from 'react'

import { currentLanguage, onLanguageChange, t as i18nextT } from '../../shared/i18n'

export type Locale = 'en' | 'zh'

export const LOCALES: readonly Locale[] = ['en', 'zh'] as const

/** 各语言在设置页里的自称，不参与翻译。 */
export const LOCALE_LABELS: Record<Locale, string> = {
  en: 'English',
  zh: '简体中文',
}

export function isLocale(value: unknown): value is Locale {
  return value === 'en' || value === 'zh'
}

/** 当前语言；上游支持更多语言，非中文一律按英文处理。 */
export function getLocale(): Locale {
  return currentLanguage().toLowerCase().startsWith('zh') ? 'zh' : 'en'
}

// 上游的 t 是 i18next 的严格类型（key 必须来自 en.json），本地词条的 key 是英文原文。
const translate = i18nextT as unknown as (key: string, options?: Record<string, unknown>) => string

/**
 * 取一段文案。支持两种调用：
 *   - 本地老写法 `t('句子 {0}', 值)`：位置参数回填 `{0}`；
 *   - 上游新写法 `t('taskActions.sortedBy', { order })`：命名参数交给 i18next 插值。
 * 查找顺序：先按 i18next 的默认规则（命名 key `nav.inbox` 用点号分层），取不到再用
 * `keySeparator: false` 当整条 key 查（本地词条以英文原文为 key）。都没有时 i18next
 * 原样返回 key，也就是英文原文。
 */
export function t(key: string, ...args: unknown[]): string {
  const named = args.length === 1 && typeof args[0] === 'object' && args[0] !== null ? (args[0] as Record<string, unknown>) : null
  let text = String(translate(key, named ?? {}))
  if (text === key) text = String(translate(key, { ...(named ?? {}), keySeparator: false }))
  if (named !== null || args.length === 0) return text
  return text.replace(/\{(\d+)\}/g, (match, index) => {
    const value = args[Number(index)]
    return value === undefined ? match : String(value)
  })
}

export function changeLocale(next: Locale): void {
  if (!isLocale(next)) return
  // 写入主进程的配置（与上游语言设置同一个入口），主进程再广播给所有窗口。
  void window.api?.saveConfigPatch?.({ language: next })
}

/** 语言由主进程在首屏前初始化（main.tsx 的 initLanguage），这里只回答当前值。 */
export function initLocale(): Locale {
  return getLocale()
}

function subscribe(listener: () => void): () => void {
  return onLanguageChange(() => listener())
}

export function useLocale(): Locale {
  return useSyncExternalStore(subscribe, getLocale, getLocale)
}
