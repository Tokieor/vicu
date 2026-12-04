import { ChevronLeft, ChevronRight } from 'lucide-react'
import { SmartListIcon } from '@/components/shared/SmartListIcon'
import { PAGE_HEADER_COLUMN_CLASS } from '@/components/shared/PageHeader'
import { cn } from '@/lib/cn'
import { t } from '@/lib/i18n'
import type { CalendarViewKind } from '@/lib/vikunja-types'

// 视图名就地翻译（下面的 {t(option.label)}）：表格在模块作用域建，不能在这里调 t。
const VIEWS: { value: CalendarViewKind; label: string }[] = [
  { value: 'month', label: 'Month' }, // i18n-ignore
  { value: 'week', label: 'Week' }, // i18n-ignore
  { value: 'day', label: 'Day view' }, // i18n-ignore
  { value: 'agenda', label: 'Agenda' }, // i18n-ignore
]

interface CalendarHeaderProps {
  view: CalendarViewKind
  /** The date range the view is showing, already written for the reader. */
  title: string
  onViewChange: (view: CalendarViewKind) => void
  onPrev: () => void
  onNext: () => void
  onToday: () => void
  /** The view already shows today, so the button reads as a state. */
  showingToday: boolean
  /** Filters and switches that belong to the view on screen. */
  children?: React.ReactNode
}

/** The calendar's one header: which projection, which range, and the arrows between ranges. */
export function CalendarHeader({
  view,
  title,
  onViewChange,
  onPrev,
  onNext,
  onToday,
  showingToday,
  children,
}: CalendarHeaderProps) {
  return (
    // Below the window's drag band, so every control can be pressed (the Plan screen does the same).
    // Same reading column and gutter as PageHeader: the title must not move when switching pages.
    <header className="shrink-0 border-b border-border pr-[var(--scrollbar-size)]">
      <div className={cn(PAGE_HEADER_COLUMN_CLASS, 'flex flex-wrap items-center gap-x-3 gap-y-2')}>
        <div className="flex min-w-0 items-start gap-2.5">
          <span className="flex h-8 shrink-0 items-center">
            <SmartListIcon list="calendar" className="h-5 w-5" />
          </span>
          <h1 className="text-page-title leading-8 text-[var(--text-primary)]">{t('Calendar')}</h1>
        </div>

        <div role="radiogroup" aria-label={t('Calendar view')} className="flex rounded-full border border-border p-0.5">
          {VIEWS.map((option) => (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={view === option.value}
              data-calendar-view={option.value}
              onClick={() => onViewChange(option.value)}
              className={cn(
                'rounded-full px-3 py-0.5 text-meta font-medium',
                view === option.value ? 'bg-bg-selected text-text' : 'text-text-secondary hover:text-text',
              )}
            >
              {t(option.label)}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-0.5">
          <button
            type="button"
            aria-label={t('Previous page')}
            data-calendar-prev
            onClick={onPrev}
            className="flex h-7 w-7 items-center justify-center rounded-control text-text-secondary hover:bg-bg-hover"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label={t('Next page')}
            data-calendar-next
            onClick={onNext}
            className="flex h-7 w-7 items-center justify-center rounded-control text-text-secondary hover:bg-bg-hover"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            data-calendar-today
            onClick={onToday}
            aria-pressed={showingToday}
            className={cn(
              'rounded-control px-2 py-1 text-meta font-medium hover:bg-bg-hover',
              showingToday ? 'text-text-secondary' : 'text-text',
            )}
          >
            {t('Today')}
          </button>
        </div>

        <h2 className="text-meta font-semibold text-text" data-calendar-title>
          {title}
        </h2>

        {children}
      </div>
    </header>
  )
}
