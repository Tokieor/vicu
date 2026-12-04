// When 面板的时刻行：时、分两格精确输入 + 清除按钮，不能再回到「上午/中午/下午/傍晚」预设片。

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { settleTime, WhenTimeField } from '../WhenTimeField'

function markup(value: string | null): string {
  return renderToStaticMarkup(
    <WhenTimeField
      value={value}
      onChange={() => {}}
      label="时间"
      hourLabel="小时"
      minuteLabel="分钟"
      clearLabel="无"
    />,
  )
}

describe('WhenTimeField', () => {
  it('把当前时刻拆成时、分两格', () => {
    const html = markup('18:30')
    expect(html).toContain('data-when-hour')
    expect(html).toContain('value="18"')
    expect(html).toContain('data-when-minute')
    expect(html).toContain('value="30"')
    expect(html).toContain('max="23"')
    expect(html).toContain('max="59"')
  })

  it('没有时刻时两格为空，清除按钮不可用', () => {
    const html = markup(null)
    expect(html).toContain('data-when-hour')
    expect(html).toMatch(/data-when-hour[^>]*value=""/)
    expect(html).toMatch(/data-when-time-clear[^>]*disabled/)
  })

  it('不再出现预设名称和自定义时间输入框', () => {
    const html = markup('18:00')
    expect(html).not.toContain('自定义时间')
    expect(html).not.toContain('Morning')
    expect(html).not.toContain('Evening')
    expect(html).not.toContain('type="time"')
  })

  it('输入框够大：宽高与字号都上调，避免误点', () => {
    const html = markup('09:05')
    expect(html).toContain('h-10 w-16')
    expect(html).toContain('text-task-title')
  })

  it('失焦时补全半截输入，不再把内容清掉', () => {
    expect(settleTime('12', '')).toEqual({ text: '12:00', hour: '12', minute: '00' })
    expect(settleTime('', '30')).toEqual({ text: '00:30', hour: '00', minute: '30' })
    expect(settleTime('9', '5')).toEqual({ text: '09:05', hour: '09', minute: '05' })
  })

  it('失焦时两格都空回到全天，小时越界则整格作废', () => {
    expect(settleTime('', '')).toEqual({ text: null, hour: '', minute: '' })
    expect(settleTime('25', '')).toEqual({ text: null, hour: '', minute: '' })
    // 小时有效、分钟越界时保留已输入的小时，按整点算，比整格丢掉更贴近用户意图。
    expect(settleTime('12', '60')).toEqual({ text: '12:00', hour: '12', minute: '00' })
  })
})
