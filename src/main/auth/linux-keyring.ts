/**
 * Linux password-store backend selection for Electron's safeStorage (D-AUTH-4).
 *
 * Chromium's default "detect" backend uses libsecret (GNOME Keyring) or KWallet when the desktop
 * advertises one. Vicu used to pin "basic" on every Linux system because the detect path can
 * deadlock when a secrets service is running without a login collection (fresh accounts and
 * minimal installs). Pinning avoided the hang, but Electron 44's basic backend offers no
 * encryption at all, so sign-in tokens were written to auth.json in plaintext.
 *
 * The backend must be chosen before app.whenReady(), so it cannot be based on whether
 * safeStorage actually encrypts (that is only known after ready). Probing the Secret Service with
 * an external `dbus-send` was unreliable under AppImage/PATH changes and made working keyrings
 * fall back to basic — the token was encrypted but Settings still warned. Instead we prefer
 * "detect" by default and nudge Chromium towards libsecret on desktops it does not recognise
 * (niri, sway, ...). Systems with no keyring simply keep the basic fallback inside Chromium's
 * detect path; VICU_PASSWORD_STORE=basic forces the old behaviour for setups where detect hangs.
 *
 * Free of Electron so the decision can be unit tested.
 */

export type LinuxPasswordStoreBackend = 'basic' | 'detect'

export interface LinuxKeyringDecision {
  backend: LinuxPasswordStoreBackend
  /** Value to assign to XDG_CURRENT_DESKTOP so Chromium advertises libsecret to itself. */
  desktopHint?: string
  reason: string
}

/** Chromium only probes libsecret/KWallet when the desktop name mentions one of these. */
const KEYRING_DESKTOPS = /(?:^|:)(?:gnome|unity|kde|plasma|cinnamon|mate|xfce)(?::|$)/i

/** Decide which Chromium password-store backend to use on Linux. */
export function decideLinuxPasswordStore(env: NodeJS.ProcessEnv): LinuxKeyringDecision {
  if (env.VICU_PASSWORD_STORE === 'basic') {
    return { backend: 'basic', reason: 'VICU_PASSWORD_STORE=basic' }
  }
  const desktop = env.XDG_CURRENT_DESKTOP ?? ''
  if (KEYRING_DESKTOPS.test(desktop)) {
    return { backend: 'detect', reason: `desktop advertises a keyring (${desktop})` }
  }
  // Tiling WMs and other desktops are not recognised by Chromium even when a keyring is present.
  // Appending :GNOME lets the detect path find libsecret without changing the session's desktop.
  return {
    backend: 'detect',
    desktopHint: desktop ? `${desktop}:GNOME` : 'GNOME',
    reason: 'prefer OS keyring (libsecret) via detect',
  }
}
