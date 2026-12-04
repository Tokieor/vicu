// 日历标题必须和「今天」等其他栏目用同一套阅读列定位，切换页面时不能左右/上下跳动。

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { CalendarHeader } from '../CalendarHeader'
import { PAGE_HEADER_COLUMN_CLASS, PageHeader } from '../../shared/PageHeader'

function columnClass(html: string): string {
  return html.match(/class="([^"]*max-w-reading[^"]*)"/)?.[1] ?? ''
}

function titleClass(html: string): string {
  return html.match(/<h1 class="([^"]+)"/)?.[1] ?? ''
}

function iconWrapperClass(html: string): string {
  return html.match(/<span class="([^"]*h-8[^"]*)"/)?.[1] ?? ''
}

describe('CalendarHeader', () => {
  it('把标题放在与 PageHeader 相同的阅读列、留白和图标线上', () => {
    const calendar = renderToStaticMarkup(
      <CalendarHeader
        view="day"
        title="2026年12月4日周五"
        onViewChange={() => {}}
        onPrev={() => {}}
        onNext={() => {}}
        onToday={() => {}}
        showingToday
      />,
    )
    const page = renderToStaticMarkup(<PageHeader title="Calendar" icon={<span className="h-5 w-5" />} />)

    expect(columnClass(calendar)).toContain(PAGE_HEADER_COLUMN_CLASS)
    expect(columnClass(page)).toContain(PAGE_HEADER_COLUMN_CLASS)
    expect(titleClass(calendar)).toBe(titleClass(page))
    expect(iconWrapperClass(calendar)).toBe(iconWrapperClass(page))
    // 和其他页面一样给滚动条留位，避免内容区宽度变化时标题横向漂移。
    expect(calendar).toContain('pr-[var(--scrollbar-size)]')
  })
})
