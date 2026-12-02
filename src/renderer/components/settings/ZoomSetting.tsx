import { useTranslation } from 'react-i18next'
import type { AppConfig } from '@/lib/vikunja-types'
import { ZOOM_FACTOR_PRESETS, normalizeZoomFactor } from '../../../shared/config-types'

/**
 * 界面缩放（设置 → 常规 → 偏好）：按设备记住整个界面的大小。主进程在窗口创建和配置写入时
 * 把值应用到所有 Electron 窗口；这里只负责选择和保存，实时预览由设置页的自动保存完成。
 */
export function ZoomSetting({
  config,
  onChange,
}: {
  config: AppConfig | null
  onChange: (patch: Partial<AppConfig>) => void
}) {
  const { t } = useTranslation()
  const choices: number[] = Array.from(ZOOM_FACTOR_PRESETS)
  const chosen = normalizeZoomFactor(config?.zoom_factor)
  // 菜单的放大/缩小或旧配置可能留下不在档位里的值：先按原值显示，不让下拉框悄悄改掉它。
  const known = choices.includes(chosen)

  return (
    <div>
      <label className="flex items-center justify-between gap-4">
        <span className="text-sm text-[var(--text-primary)]">{t('settings.preferences.zoom')}</span>
        <select
          value={chosen}
          onChange={(e) => onChange({ zoom_factor: Number(e.target.value) })}
          className="rounded-control border border-[var(--border-color)] bg-[var(--bg-primary)] px-3 py-1.5 text-sm text-[var(--text-primary)]"
        >
          {!known && <option value={chosen}>{Math.round(chosen * 100)}%</option>}
          {choices.map((factor) => (
            <option key={factor} value={factor}>{Math.round(factor * 100)}%</option>
          ))}
        </select>
      </label>
      <p className="mt-1.5 text-xs text-[var(--text-secondary)]">{t('settings.preferences.zoomNote')}</p>
    </div>
  )
}
