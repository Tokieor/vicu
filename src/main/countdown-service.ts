import { emptyCountdownDocument, normalizeCountdowns, type CountdownDocument } from '../shared/countdowns'
import { hiddenTaskForcedFields } from '../shared/hidden-tasks'
import { createTask, updateTask } from './api-client'
import type { ApiResult } from './api-result'
import { loadCountdownCarriers, rememberCreatedTask } from './carrier-service'
import type { CarrierTask } from './carrier-discovery'
import { loadConfig } from './config'
import {
  COUNTDOWN_CARRIER_TITLE,
  encodeCountdownEnvelope,
  parseCountdownEnvelope,
} from './countdown-protocol'
import { invalidateProjectCounts } from './project-counts-service'

/**
 * 倒数日 / 纪念日只存在一条隐藏任务里：读的时候把用户所有 carrier 的条目合并去重（两台设备
 * 同时首次写入也不会丢），写的时候只更新 id 最小的那一条，没有就建在 Inbox。
 * carrier 的可见性由 description 里的 `vicu-countdown:` marker 决定（跨端语义第 10 章）。
 */

interface LoadedCarriers {
  carriers: CarrierTask[]
  document: CountdownDocument
}

async function readCarriers(): Promise<ApiResult<LoadedCarriers>> {
  const result = await loadCountdownCarriers()
  if (!result.success) return result
  const carriers = [...result.data].sort((a, b) => a.id - b.id)
  const document = emptyCountdownDocument()
  const seen = new Set<string>()
  let futureVersion: number | undefined
  let malformed = 0
  for (const task of carriers) {
    const parsed = parseCountdownEnvelope(task.description)
    if (!parsed.isCarrier) continue
    if (parsed.futureVersion) {
      futureVersion = Math.max(futureVersion ?? 0, parsed.futureVersion)
      continue
    }
    if (!parsed.document) {
      malformed += 1
      continue
    }
    for (const item of parsed.document.items) {
      if (seen.has(item.id)) continue
      seen.add(item.id)
      document.items.push(item)
    }
  }
  // 新版本写的 carrier 是只读的，不能拿旧格式去覆盖它。
  if (futureVersion) return { success: false, error: `Update Vicu to sync countdowns (version ${futureVersion})` }
  // 全坏了就报错，别拿空文档把用户的数据抹掉；部分坏了则保留能读的。
  if (malformed > 0 && document.items.length === 0) return { success: false, error: 'Malformed countdown metadata' }
  return { success: true, data: { carriers, document } }
}

/** 读取所有倒数日 / 纪念日。未连接 Vikunja 时返回错误，界面据此提示而不是显示空列表。 */
export async function loadCountdowns(): Promise<ApiResult<CountdownDocument>> {
  const result = await readCarriers()
  if (!result.success) return result
  return { success: true, data: result.data.document }
}

/** 保存整个文档（界面每次增删改都传完整文档）。 */
export async function saveCountdowns(document: CountdownDocument): Promise<ApiResult<CountdownDocument>> {
  const normalized = normalizeCountdowns(document)
  const loaded = await readCarriers()
  if (!loaded.success) return loaded

  const description = encodeCountdownEnvelope(normalized)
  const fields = {
    title: COUNTDOWN_CARRIER_TITLE,
    description,
    ...hiddenTaskForcedFields(),
  }
  const carrier = loaded.data.carriers[0]
  if (carrier) {
    const written = await updateTask(carrier.id, fields)
    if (!written.success) return written
    return { success: true, data: normalized }
  }

  const config = loadConfig()
  if (!config?.inbox_project_id) {
    return { success: false, error: 'Choose an Inbox project before saving countdowns' }
  }
  const created = await createTask(config.inbox_project_id, fields)
  if (!created.success) return created
  if (rememberCreatedTask(created.data)) invalidateProjectCounts()
  const task = created.data as { id: number; done?: boolean }
  // 某些服务端创建时忽略 done，会留下一条可见的开放任务，补一次写入把它关掉。
  if (task.done !== true) {
    const written = await updateTask(task.id, fields)
    if (!written.success) return written
  }
  return { success: true, data: normalized }
}
