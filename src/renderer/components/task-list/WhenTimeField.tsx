import { useEffect, useRef, useState, type FocusEvent } from 'react'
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
 * 失焦时把半截输入补成完整时刻：只填了小时就按整点算（12 → 12:00），
 * 只填了分钟就把小时当 00；两格都空才回到全天。抽成纯函数便于单测。
 */
export function settleTime(hour: string, minute: string): { text: string | null; hour: string; minute: string } {
  const validHour = inRange(hour, 23) ? pad(hour) : ''
  const validMinute = inRange(minute, 59) ? pad(minute) : ''
  if (!validHour && !validMinute) return { text: null, hour: '', minute: '' }
  const text = `${validHour || '00'}:${validMinute || '00'}`
  return { text, hour: text.slice(0, 2), minute: text.slice(3, 5) }
}

/**
 * When 面板的具体时刻输入：不再列「上午/中午/下午/傍晚」这些名字，直接给时、分两格，
 * 用数字键盘或上下键就能改到分钟。空格表示全天；清空按钮把时刻从值里去掉。
 */
export function WhenTimeField({ value, onChange, label, hourLabel, minuteLabel, clearLabel }: WhenTimeFieldProps) {
  const [hour, setHour] = useState(value?.slice(0, 2) ?? '')
  const [minute, setMinute] = useState(value?.slice(3, 5) ?? '')
  const externalValue = useRef(value)

  // 只有外部真的改了时刻（文本解析、切换端点、点「无」）才回填；自己打字引起的
  // value 变化已经反映在 hour/minute 上，不能覆盖正在输入的内容。
  useEffect(() => {
    if (value !== externalValue.current) {
      externalValue.current = value
      setHour(value?.slice(0, 2) ?? '')
      setMinute(value?.slice(3, 5) ?? '')
    }
  }, [value])

  const commit = (nextHour: string, nextMinute: string) => {
    if (!inRange(nextHour, 23) || !inRange(nextMinute, 59)) return
    const text = `${pad(nextHour)}:${pad(nextMinute)}`
    externalValue.current = text
    onChange(text)
  }

  const onGroupBlur = (event: FocusEvent<HTMLDivElement>) => {
    // 时、分、「无」之间移动焦点不算离开整个控件，别急着补全。
    if (event.currentTarget.contains(event.relatedTarget as Node | null)) return
    const settled = settleTime(hour, minute)
    setHour(settled.hour)
    setMinute(settled.minute)
    if (settled.text !== value) {
      externalValue.current = settled.text
      onChange(settled.text)
    }
  }

  const clear = () => {
    setHour('')
    setMinute('')
    externalValue.current = null
    onChange(null)
  }

  const inputClass = cn(
    'h-10 w-16 rounded-control border border-[var(--border-color)] bg-[var(--bg-secondary)]',
    'px-1 text-center text-task-title tabular-nums text-[var(--text-primary)]',
    'focus:border-[var(--accent-blue)] focus:outline-none',
  )

  return (
    <div className="flex items-center gap-1.5" role="group" aria-label={label} onBlur={onGroupBlur}>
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
        className={inputClass}
      />
      <span aria-hidden="true" className="text-section text-[var(--text-secondary)]">:</span>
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
        className={inputClass}
      />
      <button
        type="button"
        aria-label={clearLabel}
        data-when-time-clear
        disabled={value === null}
        onClick={clear}
        className={cn(
          'h-10 shrink-0 rounded-control border border-[var(--border-color)] px-3 text-meta',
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
