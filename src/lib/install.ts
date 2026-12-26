import { signal } from '@preact/signals'

const ua = typeof navigator === 'undefined' ? '' : navigator.userAgent
export const ios = /iP(hone|ad|od)/.test(ua) || (typeof navigator !== 'undefined' && navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
export const android = /Android/i.test(ua)
export const mobile = ios || android
export const installee = () => matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true

interface Invite extends Event { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }
/** Fenêtre d'installation d'Android, quand le navigateur la propose. */
export const invite = signal<Invite | null>(null)

export function ecouterInstallation() {
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); invite.value = e as Invite })
  addEventListener('appinstalled', () => (invite.value = null))
}
export async function installer(): Promise<boolean> {
  const e = invite.value
  if (!e) return false
  await e.prompt()
  const r = await e.userChoice
  invite.value = null
  return r.outcome === 'accepted'
}
