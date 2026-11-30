import { createInstance, type ParseKeys, type TFunction } from 'i18next'
import { SOURCE_CATALOG, availableLanguages, loadCatalog } from './catalogs'
import { SOURCE_LANGUAGE, matchLanguage } from './languages'

// The app's text in the reader's language (docs/translating.md for translators, CLAUDE.md
// "Translations" for the rules in code). One i18next instance per process and window, ready as
// soon as this module is imported: English is in the bundle, so `t` never has to wait. Main picks
// the language (src/main/i18n.ts) and the windows follow it (src/renderer/lib/language.ts).
//
//   import { t } from '../shared/i18n'            anywhere outside React, called when the text is needed
//   const { t } = useTranslation()                in a component, so it draws again when the language changes
//
// Never call `t` at module scope (a table of labels filled at import keeps its first language):
// keep the key, a `TranslationKey`, and translate where the text is shown.

declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'translation'
    // Every `t('some.key')` is checked against the English catalog by the compiler.
    //
    // 本地分叉加的词条以英文原文为 key（`t('Start and end dates')`），不在 en.json 里，
    // 这里用一层索引签名放行：命名 key 仍是可见的提示，未知的英文原文 key 也能通过。
    resources: { translation: typeof SOURCE_CATALOG & Record<string, string> }
  }
}

/** A key of `locales/en.json` (plural keys without their `_one` / `_other` ending). */
export type TranslationKey = ParseKeys

const NAMESPACE = 'translation'

export const i18n = createInstance()

void i18n.init({
  lng: SOURCE_LANGUAGE,
  fallbackLng: SOURCE_LANGUAGE,
  resources: { [SOURCE_LANGUAGE]: { [NAMESPACE]: SOURCE_CATALOG } },
  // Synchronous: the resources are given, nothing is fetched.
  initAsync: false,
  // Text goes into React (which escapes) or native menus and notifications (plain text). A window
  // that writes HTML itself escapes what it writes, translated or not.
  interpolation: { escapeValue: false },
  // An empty translation is a missing one: show the English text.
  returnEmptyString: false,
  react: { useSuspense: false },
})

/** The text for a key in the language in use. Follows `setLanguage`; safe to keep and call later. */
export const t: TFunction = i18n.t

/** `t` fixed to English: what the cross-app fixtures pin, and what a log or a server reads. */
export const englishT: TFunction = i18n.getFixedT(SOURCE_LANGUAGE)

let switching: Promise<void> = Promise.resolve()

/**
 * 本地分叉的词条：2.8 时代以**英文原文为 key** 的中文（`src/shared/i18n/zh.ts`，1814 条）。
 *
 * 它们不进 `locales/zh.json`：那个文件只放和 `en.json` 一一对应的命名 key（`nav.inbox`），
 * 这样上游改词条、加语言时不会和这一批撞在一起。选中文时把它们并进同一个 bundle，
 * `t('Start and end dates')` 与 `t('nav.calendar')` 于是都能查到中文。
 * 默认分隔符 '.' 会把带句点的英文原文拆成路径，所以查这一批用 `tLegacy`（keySeparator: false）。
 */
async function addLegacyCatalog(tag: string): Promise<void> {
  if (!tag.toLowerCase().startsWith('zh')) return
  const { ZH } = await import('./zh')
  const { ZH_EXTRA } = await import('./zh-extra')
  // deep 合并，但不覆盖 locales/zh.json 里的命名 key。
  i18n.addResourceBundle(tag, NAMESPACE, ZH, true, false)
  // 3.0 里写在 src/shared 常量中的界面文字（手写补充表）。
  i18n.addResourceBundle(tag, NAMESPACE, ZH_EXTRA, true, false)
}

/**
 * Shows `tag` from now on: loads its catalog on first use, then switches. Missing keys, and a
 * language without a catalog, read English. Calls run one after another, so the last one wins.
 */
export function setLanguage(tag: string): Promise<void> {
  switching = switching.then(async () => {
    if (tag !== SOURCE_LANGUAGE && !i18n.hasResourceBundle(tag, NAMESPACE)) {
      const catalog = await loadCatalog(tag)
      if (catalog) i18n.addResourceBundle(tag, NAMESPACE, catalog, true, true)
      await addLegacyCatalog(tag)
    }
    if (i18n.language !== tag) await i18n.changeLanguage(tag)
  }).catch(() => { /* keep the language in use */ })
  return switching
}

/** The language in use. */
export function currentLanguage(): string {
  return i18n.language || SOURCE_LANGUAGE
}

/**
 * 本地分叉的旧写法：`tLegacy('句子 {0}', 值)`。
 *
 * 2.8 时代以英文原文为 key 的词条（`locales/zh.json` 里来自原 zh.ts 的部分）都按这个方式取：
 * 先按 i18next 的默认规则查（命名 key `nav.inbox` 用点号分层），取不到再用 `keySeparator: false`
 * 把整条字符串当 key 查，最后用位置参数回填 `{0}` `{1}`。取不到词条时返回 key 本身，也就是英文原文。
 */
export function tLegacy(key: string, ...args: unknown[]): string {
  const named = args.length === 1 && typeof args[0] === 'object' && args[0] !== null ? (args[0] as Record<string, unknown>) : null
  let text = String(i18n.t(key as never, named ?? {}))
  if (text === key) text = String(i18n.t(key as never, { ...(named ?? {}), keySeparator: false }))
  if (named !== null || args.length === 0) return text
  return text.replace(/\{(\d+)\}/g, (match, index) => {
    const value = args[Number(index)]
    return value === undefined ? match : String(value)
  })
}

/** 词条是否存在（任一语言目录里有这个 key）：DOM 级翻译用它判断要不要动这段文字。 */
export function hasTranslation(key: string): boolean {
  if (i18n.exists(key as never)) return true
  return i18n.exists(key as never, { keySeparator: false })
}

/** Runs `listener` after every change of language; returns the function that stops it. */
export function onLanguageChange(listener: (language: string) => void): () => void {
  i18n.on('languageChanged', listener)
  return () => { i18n.off('languageChanged', listener) }
}

/**
 * `t` fixed to a language other than the one shown: text Vicu writes for other people is in the
 * language chosen for it (cross-app semantics 21.19). Loads that catalog on first use; a language
 * without a catalog, and a key it lacks, reads English.
 */
export async function translatorFor(tag: string): Promise<{ language: string; t: TFunction }> {
  const language = matchLanguage([tag], availableLanguages(false)) ?? SOURCE_LANGUAGE
  if (language !== SOURCE_LANGUAGE && !i18n.hasResourceBundle(language, NAMESPACE)) {
    const catalog = await loadCatalog(language)
    if (catalog) i18n.addResourceBundle(language, NAMESPACE, catalog, true, true)
  }
  return { language, t: i18n.getFixedT(language) }
}

export { availableLanguages } from './catalogs'
export * from './languages'
