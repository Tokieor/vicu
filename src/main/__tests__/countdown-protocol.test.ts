import { describe, expect, it } from 'vitest'
import { isHiddenTask } from '../../shared/hidden-tasks'
import type { CountdownItem } from '../../shared/countdowns'
import {
  COUNTDOWN_CARRIER_SEARCH,
  COUNTDOWN_CARRIER_TITLE,
  encodeCountdownEnvelope,
  hasCountdownMarker,
  parseCountdownEnvelope,
} from '../countdown-protocol'

const item: CountdownItem = { id: 'x', title: '生日', date: '1990-05-20', repeat: 'yearly' }

describe('倒数日 carrier 协议', () => {
  it('编码后是隐藏任务：marker 认得，通用隐藏规则也认得', () => {
    const description = encodeCountdownEnvelope({ version: 1, items: [item] })
    expect(description).toMatch(/^<!-- vicu-countdown:v1:/)
    expect(hasCountdownMarker(description)).toBe(true)
    expect(isHiddenTask(description)).toBe(true)
    expect(description).toContain(COUNTDOWN_CARRIER_SEARCH)
    expect(COUNTDOWN_CARRIER_TITLE).toContain('do not delete')
  })

  it('编解码往返保真', () => {
    const document = { version: 1 as const, items: [item, { id: 'y', title: '过年', date: '2027-02-06', repeat: 'none' as const }] }
    const parsed = parseCountdownEnvelope(encodeCountdownEnvelope(document))
    expect(parsed.isCarrier).toBe(true)
    expect(parsed.document).toEqual(document)
  })

  it('非 carrier 直接返回 false', () => {
    expect(parseCountdownEnvelope('普通任务描述')).toEqual({ isCarrier: false })
    expect(hasCountdownMarker('<!-- vicu-prefs:v1:abc -->')).toBe(false)
  })

  it('坏 marker 与坏 JSON 报错，不把数据当空', () => {
    expect(parseCountdownEnvelope('<!-- vicu-countdown:v1:!!! -->')).toMatchObject({ isCarrier: true, error: expect.any(String) })
    expect(parseCountdownEnvelope('<!-- vicu-countdown:oops -->')).toMatchObject({ isCarrier: true, error: expect.any(String) })
  })

  it('未来版本只读', () => {
    expect(parseCountdownEnvelope('<!-- vicu-countdown:v2:abcd -->')).toMatchObject({ isCarrier: true, futureVersion: 2 })
  })

  it('单条坏数据被规范化丢掉，其余保留', () => {
    const good = encodeCountdownEnvelope({ version: 1, items: [item] })
    const bytes = Buffer.from(good.match(/:([A-Za-z0-9_-]+={0,2}) -->$/)![1], 'base64url')
    const raw = JSON.parse(bytes.toString('utf8'))
    raw.items.push({ id: 'bad', title: '', date: '2026-02-30', repeat: 'none' })
    const broken = `<!-- vicu-countdown:v1:${Buffer.from(JSON.stringify(raw)).toString('base64url')} -->`
    expect(parseCountdownEnvelope(broken).document?.items).toEqual([item])
  })
})
