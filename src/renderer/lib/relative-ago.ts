import { tLegacy } from '../../shared/i18n'

/**
 * `ago()` 与 `addedAgo()`（`src/shared/guided.ts`）拼出的英文句子换成中文：它们由数字加单位组成，
 * 整句不在目录里，所以按「数字 + 单位」拆开查 `zh-extra` 的 `{0} days ago` 一类词条。
 * 查不到的（例如 `today`）原样返回。
 */
export function agoText(text: string): string {
  const added = /^Added (.+)$/.exec(text)
  const body = added ? added[1] : text
  const counted = /^(\d+) (days?|weeks?|months?|years?) ago$/.exec(body)
  const inner = counted ? tLegacy(`{0} ${counted[2]} ago`, counted[1]) : tLegacy(body)
  return added ? tLegacy('Added {0}', inner) : inner
}
