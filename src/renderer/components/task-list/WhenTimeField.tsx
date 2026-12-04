import { useEffect, useState } from 'react'
import { cn } from '@/lib/cn'

interface WhenTimeFieldProps {
  /** "HH:mm" or null for an all-day value. */
  value: string | null
  onChange: (time: string | null) => void
  /** Accessible name of the whole field. */
  label: string
  hourLabel: string
  minuteLabel: string
  /** Label of the button that removes the clock. */
  clearLabel: string
}

const pad = (digits: string) => digits.padStart(2, '0')
const inRange = (digits: string, max: number) => /^\d{1,2}$/.test(digits) && Number(digits) <= max

/**
 * When 面板的具体时刻输入：不再列「上午/中午/下午/傍晚」这些名字，直接给时、分两格，
 * 用数字键盘或上下键就能改到分钟。空格表示全天；清空按钮把时刻从值里去掉。
 */
export function WhenTimeField({ value, onChange, label, hourLabel, minuteLabel, clearLabel }: WhenTimeFieldProps) {
  const [hour, setHour] = useState(value?.slice(0, 2) ?? '')
  const [minute, setMinute] = useState(value?.slice(3, 5) ?? '')

  // 外部改了这一头的时刻（文本解析、切换到另一端）才回填；自己打字时保留正在输入的形式。
  useEffect(() => {
    const draft = inRange(hour, 23) && inRange(minute, 59) ? `${pad(hour)}:${pad(minute)}` : null
    if (draft !== value) {
      setHour(value?.slice(0, 2) ?? '')
      setMinute(value?.slice(3, 5) ?? '')
    }
  }, [value, hour, minute])

  const commit = (nextHour: string, nextMinute: string) => {
    if (!inRange(nextHour, 23) || !inRange(nextMinute, 59)) return
    onChange(`${pad(nextHour)}:${pad(nextMinute)}`)
  }

  const restore = () => {
    setHour(value?.slice(0, 2) ?? '')
    setMinute(value?.slice(3, 5) ?? '')
  }

  const clear = () => {
    setHour('')
    setMinute('')
    onChange(null)
  }

  const inputClass = cn(
    'h-8 w-11 rounded-control border border-[var(--border-color)] bg-[var(--bg-secondary)]',
    'px-1 text-center text-meta text-[var(--text-primary)]',
  )

  return (
    <div className="flex items-center gap-1" role="group" aria-label={label}>
      <input
        type="number"
        min={0}
        max={23}
        step={1}
        inputMode="numeric"
        aria-label={hourLabel}
        data-when-hour
        value={hour}
        onChange={(event) => {
          const next = event.target.value
          setHour(next)
          commit(next, minute)
        }}
        onBlur={restore}
        className={inputClass}
      />
      <span aria-hidden="true" className="text-meta text-[var(--text-secondary)]">:</span>
      <input
        type="number"
        min={0}
        max={59}
        step={1}
        inputMode="numeric"
        aria-label={minuteLabel}
        data-when-minute
        value={minute}
        onChange={(event) => {
          const next = event.target.value
          setMinute(next)
          commit(hour, next)
        }}
        onBlur={restore}
        className={inputClass}
      />
      <button
        type="button"
        aria-label={clearLabel}
        data-when-time-clear
        disabled={value === null}
        onClick={clear}
        className={cn(
          'h-8 shrink-0 rounded-control border border-[var(--border-color)] px-2.5 text-chip',
          value === null
            ? 'cursor-default text-[var(--text-secondary)] opacity-60'
            : 'text-[var(--text-primary)] hover:bg-[var(--bg-hover)]',
        )}
      >
        {clearLabel}
      </button>
    </div>
  )
}
