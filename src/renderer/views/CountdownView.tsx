import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { PageHeader } from '@/components/shared/PageHeader'
import { ReadingScroll } from '@/components/layout/ReadingScroll'
import { SmartListIcon } from '@/components/shared/SmartListIcon'
import { ListSkeleton } from '@/components/shared/ListSkeleton'
import { useCountdowns, useSaveCountdowns } from '@/hooks/use-countdowns'
import {
  countdownState,
  formatDateOnly,
  isDateOnly,
  newCountdownId,
  sortCountdowns,
  type CountdownDocument,
  type CountdownItem,
} from '../../shared/countdowns'

const INPUT = 'rounded-control border border-[var(--border-color)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent-blue)]'
const BUTTON = 'rounded-control bg-accent-fill px-3 py-2 text-sm font-medium text-on-accent transition-colors hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50'

/** 倒数日 / 纪念日：条目存在一条隐藏的 Vikunja 任务里，这里只负责展示和编辑。 */
export function CountdownView() {
  const { t } = useTranslation()
  const today = formatDateOnly(new Date())
  const { data, isLoading, error } = useCountdowns()
  const save = useSaveCountdowns()

  const [title, setTitle] = useState('')
  const [date, setDate] = useState('')
  const [repeat, setRepeat] = useState<'none' | 'yearly'>('none')
  const [note, setNote] = useState('')

  const items = sortCountdowns(data?.items ?? [], today)
  const saveError = save.error instanceof Error ? save.error.message : null

  function commit(next: CountdownDocument) {
    save.mutate(next)
  }

  function add(event: React.FormEvent) {
    event.preventDefault()
    const name = title.trim()
    if (!name || !isDateOnly(date)) return
    const item: CountdownItem = {
      id: newCountdownId(),
      title: name,
      date,
      repeat,
      ...(note.trim() ? { note: note.trim() } : {}),
    }
    commit({ version: 1, items: [...(data?.items ?? []), item] })
    setTitle('')
    setDate('')
    setNote('')
    setRepeat('none')
  }

  function remove(id: string) {
    commit({ version: 1, items: (data?.items ?? []).filter((item) => item.id !== id) })
  }

  if (isLoading) return <ListSkeleton title={t('views.countdown.title')} identity="countdown" />

  const loadError = error instanceof Error ? error.message : null

  return (
    <div className="flex h-full flex-col">
      <PageHeader
        title={t('views.countdown.title')}
        subtitle={t('views.countdown.subtitle')}
        icon={<SmartListIcon list="countdown" className="h-5 w-5" />}
      />
      <ReadingScroll>
        <div className="mx-auto flex max-w-2xl flex-col gap-5 px-4 py-4">
          <form onSubmit={add} className="rounded-card border border-[var(--border-color)] bg-[var(--bg-primary)] p-5">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">{t('views.countdown.addTitle')}</h2>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1 text-xs text-[var(--text-secondary)]">
                {t('views.countdown.name')}
                <input className={INPUT} value={title} onChange={(event) => setTitle(event.target.value)} maxLength={200} required />
              </label>
              <label className="flex flex-col gap-1 text-xs text-[var(--text-secondary)]">
                {t('views.countdown.date')}
                <input type="date" className={INPUT} value={date} onChange={(event) => setDate(event.target.value)} required />
              </label>
              <label className="flex flex-col gap-1 text-xs text-[var(--text-secondary)]">
                {t('views.countdown.repeat')}
                <select className={INPUT} value={repeat} onChange={(event) => setRepeat(event.target.value as 'none' | 'yearly')}>
                  <option value="none">{t('views.countdown.repeatOnce')}</option>
                  <option value="yearly">{t('views.countdown.repeatYearly')}</option>
                </select>
              </label>
              <label className="flex flex-col gap-1 text-xs text-[var(--text-secondary)]">
                {t('views.countdown.note')}
                <input className={INPUT} value={note} onChange={(event) => setNote(event.target.value)} maxLength={2000} />
              </label>
            </div>
            <div className="mt-3 flex items-center gap-3">
              <button type="submit" className={BUTTON} disabled={save.isPending || !title.trim() || !isDateOnly(date)}>
                {t('views.countdown.add')}
              </button>
              {save.isPending && <span className="text-xs text-[var(--text-secondary)]">{t('views.countdown.saving')}</span>}
            </div>
          </form>

          {loadError && <p role="alert" className="rounded-card border border-[var(--border-color)] bg-[var(--bg-primary)] p-4 text-sm text-status-today">{loadError}</p>}
          {saveError && <p role="alert" className="rounded-card border border-[var(--border-color)] bg-[var(--bg-primary)] p-4 text-sm text-status-today">{saveError}</p>}

          {!loadError && items.length === 0 && (
            <div className="rounded-card border border-[var(--border-color)] bg-[var(--bg-primary)] p-8 text-center">
              <p className="text-sm font-medium text-[var(--text-primary)]">{t('views.countdown.empty')}</p>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">{t('views.countdown.emptyHint')}</p>
            </div>
          )}

          {items.map((item) => {
            const state = countdownState(item, today)
            const label = state.days === 0
              ? t('views.countdown.today')
              : state.days > 0
                ? t('views.countdown.daysLeft', { days: state.days })
                : t('views.countdown.daysAgo', { days: -state.days })
            return (
              <div key={item.id} className="flex items-start gap-4 rounded-card border border-[var(--border-color)] bg-[var(--bg-primary)] px-4 py-3">
                <div className="flex h-14 w-20 shrink-0 flex-col items-center justify-center rounded-control bg-[var(--bg-hover)]">
                  <span className={`text-lg font-semibold ${state.days < 0 ? 'text-[var(--text-secondary)]' : 'text-accent-blue'}`}>{Math.abs(state.days)}</span>
                  <span className="text-xs text-[var(--text-secondary)]">{state.days < 0 ? t('views.countdown.daysUnitPast') : t('views.countdown.daysUnitLeft')}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span className="text-sm font-medium text-[var(--text-primary)]">{item.title}</span>
                    <span className="text-xs text-[var(--text-secondary)]">{state.target}</span>
                    {state.years !== undefined && (
                      <span className="text-xs text-[var(--text-secondary)]">{t('views.countdown.years', { years: state.years })}</span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{label}</p>
                  {item.note && <p className="mt-1 text-xs text-[var(--text-secondary)]">{item.note}</p>}
                </div>
                <button
                  type="button"
                  aria-label={t('views.countdown.delete', { title: item.title })}
                  title={t('views.countdown.delete', { title: item.title })}
                  onClick={() => remove(item.id)}
                  disabled={save.isPending}
                  className="rounded-control px-2 py-1 text-xs text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] disabled:opacity-50"
                >
                  ×
                </button>
              </div>
            )
          })}
        </div>
      </ReadingScroll>
    </div>
  )
}
