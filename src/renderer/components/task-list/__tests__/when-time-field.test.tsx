// When 面板的时刻行：时、分两格精确输入 + 清除按钮，不能再回到「上午/中午/下午/傍晚」预设片。

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { WhenTimeField } from '../WhenTimeField'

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
})
