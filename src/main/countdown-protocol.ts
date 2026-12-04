import { base64ToBytes, bytesToBase64Url, bytesToUtf8, utf8Bytes } from '../shared/bytes'
import { HIDDEN_TASK_READ_MAX_BYTES, HIDDEN_TASK_WRITE_MAX_BYTES, kindMarkerPattern } from '../shared/hidden-tasks'
import {
  COUNTDOWN_VERSION,
  isCountdownDocument,
  normalizeCountdowns,
  type CountdownDocument,
} from '../shared/countdowns'

/**
 * 倒数日 / 纪念日的 carrier：一条隐藏的已完成 Vikunja 任务，标题固定，description 只有
 * `<!-- vicu-countdown:v1:<base64url JSON> -->`。和其它 `vicu-*` 一样，隐藏靠 marker 而不是标题
 * （docs/cross-app-semantics-v1.md 第 10 章）。
 */

/** 固定标题，每次写入都重发；隐藏与否只看 marker。 */
export const COUNTDOWN_CARRIER_TITLE = 'Vicu countdowns (sync metadata — do not delete)'
/** 服务端搜索词（marker 名）。 */
export const COUNTDOWN_CARRIER_SEARCH = 'vicu-countdown'

const MARKER_START_RE = kindMarkerPattern('countdown')
const MARKER_RE = /<!--[ \t\r\n]*vicu-countdown:v(\d+):([A-Za-z0-9_-]+={0,2})[ \t\r\n]*-->/

export interface ParsedCountdownEnvelope {
  isCarrier: boolean
  document?: CountdownDocument
  /** 更高版本写的：只读，绝不覆盖。 */
  futureVersion?: number
  error?: string
}

/** description 里有本 kind 的 marker 就算 carrier，哪怕内容坏了。 */
export function hasCountdownMarker(description?: string | null): boolean {
  return !!description && MARKER_START_RE.test(description)
}

/** 解码 carrier；损坏的内容返回 error，未来版本返回 futureVersion。 */
export function parseCountdownEnvelope(description?: string | null): ParsedCountdownEnvelope {
  if (!hasCountdownMarker(description)) return { isCarrier: false }
  const marker = MARKER_RE.exec(description!)
  if (!marker) return { isCarrier: true, error: 'Malformed countdown metadata' }
  const version = Number(marker[1])
  if (version > COUNTDOWN_VERSION) {
    return { isCarrier: true, futureVersion: version, error: `Countdown metadata version ${version} is not supported` }
  }
  if (version !== COUNTDOWN_VERSION) {
    return { isCarrier: true, error: `Countdown metadata version ${version} is not supported` }
  }
  try {
    const bytes = base64ToBytes(marker[2])
    if (bytes.byteLength > HIDDEN_TASK_READ_MAX_BYTES) throw new Error('Countdown metadata is too large')
    const raw = JSON.parse(bytesToUtf8(bytes)) as unknown
    const payloadVersion = (raw as { version?: unknown } | null)?.version
    if (typeof payloadVersion === 'number' && payloadVersion > COUNTDOWN_VERSION) {
      return { isCarrier: true, futureVersion: payloadVersion, error: `Countdown metadata version ${payloadVersion} is not supported` }
    }
    // 单条损坏不应让整个视图打不开，所以这里规范化而不是严格校验。
    const document = isCountdownDocument(raw) ? raw : normalizeCountdowns(raw)
    return { isCarrier: true, document }
  } catch (error) {
    return { isCarrier: true, error: error instanceof Error ? error.message : 'Cannot decode countdown metadata' }
  }
}

/** carrier 的 description：只有 marker。 */
export function encodeCountdownEnvelope(document: CountdownDocument): string {
  if (!isCountdownDocument(document)) throw new Error('Invalid countdown document')
  const bytes = utf8Bytes(JSON.stringify(document))
  if (bytes.byteLength > HIDDEN_TASK_WRITE_MAX_BYTES) throw new Error('Countdown metadata is too large')
  return `<!-- vicu-countdown:v${COUNTDOWN_VERSION}:${bytesToBase64Url(bytes)} -->`
}
