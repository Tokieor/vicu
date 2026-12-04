import { describe, expect, it } from 'vitest'
import {
  countdownState,
  daysBetween,
  isCountdownDocument,
  isDateOnly,
  normalizeCountdowns,
  parseDateOnly,
  sortCountdowns,
  type CountdownItem,
} from '../countdowns'

const item = (over: Partial<CountdownItem> = {}): CountdownItem => ({
  id: 'a',
  title: '考试',
  date: '2026-12-24',
  repeat: 'none',
  ...over,
})

describe('日期解析', () => {
  it('接受真实日期，拒绝不存在的日子', () => {
    expect(isDateOnly('2026-02-28')).toBe(true)
    expect(isDateOnly('2024-02-29')).toBe(true)
    expect(isDateOnly('2026-02-29')).toBe(false)
    expect(isDateOnly('2026-13-01')).toBe(false)
    expect(isDateOnly('2026-1-01')).toBe(false)
    expect(isDateOnly(null)).toBe(false)
  })

  it('按本地日历解析，不用 UTC', () => {
    const parsed = parseDateOnly('2026-12-24')
    expect(parsed?.getFullYear()).toBe(2026)
    expect(parsed?.getMonth()).toBe(11)
    expect(parsed?.getDate()).toBe(24)
  })

  it('天数差为正表示还没到，负数表示已过', () => {
    expect(daysBetween('2026-12-20', '2026-12-24')).toBe(4)
    expect(daysBetween('2026-12-24', '2026-12-20')).toBe(-4)
    expect(daysBetween('2026-12-24', '2026-12-24')).toBe(0)
  })
})

describe('倒数状态', () => {
  it('一次性条目：未来是正数，过去是负数', () => {
    expect(countdownState(item(), '2026-12-20')).toEqual({ days: 4, target: '2026-12-24' })
    expect(countdownState(item(), '2026-12-25')).toEqual({ days: -1, target: '2026-12-24' })
  })

  it('年度纪念日：今年的日子没到就用今年，到了就用明年', () => {
    expect(countdownState(item({ repeat: 'yearly', date: '2020-12-24' }), '2026-12-20')).toEqual({
      days: 4, target: '2026-12-24', years: 6,
    })
    // 当天显示「就是今天」，过了一天才滚到明年。
    expect(countdownState(item({ repeat: 'yearly', date: '2020-12-24' }), '2026-12-24')).toEqual({
      days: 0, target: '2026-12-24', years: 6,
    })
    expect(countdownState(item({ repeat: 'yearly', date: '2020-12-24' }), '2026-12-25')).toEqual({
      days: 364, target: '2027-12-24', years: 7,
    })
  })

  it('2 月 29 日在非闰年按 2 月 28 日算', () => {
    expect(countdownState(item({ repeat: 'yearly', date: '2020-02-29' }), '2026-02-20')).toEqual({
      days: 8, target: '2026-02-28', years: 6,
    })
    expect(countdownState(item({ repeat: 'yearly', date: '2020-02-29' }), '2028-02-20')).toEqual({
      days: 9, target: '2028-02-29', years: 8,
    })
  })

  it('排序按剩余天数，已过的最靠前', () => {
    const items = [
      item({ id: 'later', date: '2026-12-30' }),
      item({ id: 'past', date: '2026-12-01' }),
      item({ id: 'soon', date: '2026-12-24' }),
    ]
    expect(sortCountdowns(items, '2026-12-20').map((entry) => entry.id)).toEqual(['past', 'soon', 'later'])
  })
})

describe('文档校验', () => {
  it('拒绝错误版本与重复 id', () => {
    expect(isCountdownDocument({ version: 1, items: [item()] })).toBe(true)
    expect(isCountdownDocument({ version: 2, items: [] })).toBe(false)
    expect(isCountdownDocument({ version: 1, items: [item(), item()] })).toBe(false)
  })

  it('规范化时丢掉坏条目并去掉空白', () => {
    const document = normalizeCountdowns({
      version: 1,
      items: [item({ title: '  考试  ', note: '  提醒  ' }), item({ id: 'bad', date: '2026-02-30' }), item()],
    })
    expect(document.items).toEqual([{ id: 'a', title: '考试', date: '2026-12-24', repeat: 'none', note: '提醒' }])
  })
})
