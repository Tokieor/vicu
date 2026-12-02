import { describe, expect, it } from 'vitest'
import { decideLinuxPasswordStore } from '../auth/linux-keyring'

function env(extra: Record<string, string> = {}): NodeJS.ProcessEnv {
  return { ...extra }
}

describe('decideLinuxPasswordStore', () => {
  it('honours the basic escape hatch', () => {
    expect(decideLinuxPasswordStore(env({ VICU_PASSWORD_STORE: 'basic', XDG_CURRENT_DESKTOP: 'GNOME' }))).toEqual({
      backend: 'basic',
      reason: 'VICU_PASSWORD_STORE=basic',
    })
  })

  it('uses detect without a hint when the desktop already advertises a keyring', () => {
    for (const desktop of ['GNOME', 'ubuntu:GNOME', 'KDE', 'plasma', 'niri:GNOME', 'cinnamon']) {
      const decision = decideLinuxPasswordStore(env({ XDG_CURRENT_DESKTOP: desktop }))
      expect(decision.backend).toBe('detect')
      expect(decision.desktopHint).toBeUndefined()
    }
  })

  it('hints GNOME on unrecognised desktops so Chromium can find libsecret', () => {
    expect(decideLinuxPasswordStore(env({ XDG_CURRENT_DESKTOP: 'niri' }))).toEqual({
      backend: 'detect',
      desktopHint: 'niri:GNOME',
      reason: 'prefer OS keyring (libsecret) via detect',
    })
    expect(decideLinuxPasswordStore(env({})).desktopHint).toBe('GNOME')
  })

  it('never depends on an external probe, so AppImage PATH changes cannot disable encryption', () => {
    const decision = decideLinuxPasswordStore(env({ PATH: '/nonexistent' }))
    expect(decision.backend).toBe('detect')
    expect(decision.desktopHint).toBe('GNOME')
  })
})
