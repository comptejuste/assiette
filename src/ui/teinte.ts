import { useEffect } from 'preact/hooks'
import type { Vue } from './nav'

/** La barre d'état du téléphone prend la couleur de ce qui est affiché juste dessous. */
type Teinte = [clair: string, sombre: string]
export const FOND: Teinte = ['#f4f4f6', '#0c0c0e']
export const VOILE: Teinte = ['#acacb0', '#050506']
export const NOIR: Teinte = ['#0a0a0c', '#0a0a0c']

const pile: { t: Teinte }[] = []
function appliquer() {
  const t = pile.at(-1)?.t ?? FOND
  document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((m) => { m.content = t[m.media.includes('dark') ? 1 : 0] })
}

export function useTeinte(vue: Vue, t: Teinte) {
  useEffect(() => {
    if (vue.sort) return
    const x = { t }
    pile.push(x)
    appliquer()
    return () => { pile.splice(pile.indexOf(x), 1); appliquer() }
  }, [vue.sort])
}
