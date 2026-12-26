import { signal } from '@preact/signals'
import type { ComponentChildren } from 'preact'

export type Onglet = 'plats' | 'semaine' | 'journal' | 'progres'
export const onglet = signal<Onglet>('plats')

/** Une vue posée au-dessus de l'écran : feuille, fiche de plat, caméra. */
export interface Vue { id: number; rendu: () => ComponentChildren; sort: boolean; sur?: () => void }

export const pile = signal<Vue[]>([])
let compteur = 0

const profondeur = () => pile.value.filter((v) => !v.sort).length

/** Ouvre une vue. Chaque vue a son cran dans l'historique : le geste retour la ferme. */
export function ouvrir(rendu: () => ComponentChildren, sur?: () => void) {
  pile.value = [...pile.value, { id: ++compteur, rendu, sort: false, sur }]
  history.pushState({ n: profondeur() }, '')
}

/** Remplace la vue du dessus sans toucher à l'historique. */
export function remplacer(rendu: () => ComponentChildren) {
  const l = pile.value
  let i = l.length - 1
  while (i >= 0 && l[i]!.sort) i--
  if (i < 0) return ouvrir(rendu)
  pile.value = l.map((v, j) => (j === i ? { id: ++compteur, rendu, sort: false, sur: v.sur } : v))
}

let attendu = 0
let aReculer = 0

/** Ferme n vues. Plusieurs fermetures d'affilée ne font qu'un seul retour dans l'historique. */
export function fermer(n = 1) {
  const d = profondeur()
  n = Math.min(n, d)
  if (!n) return
  reduire(d - n)
  if (!aReculer)
    queueMicrotask(() => {
      attendu++
      history.go(-aReculer)
      aReculer = 0
    })
  aReculer += n
}
export const fermerTout = () => fermer(profondeur())

function reduire(n: number) {
  let vivantes = 0
  const partis: Vue[] = []
  pile.value = pile.value.map((v) => {
    if (v.sort) return v
    vivantes++
    if (vivantes <= n) return v
    partis.push(v)
    return { ...v, sort: true }
  })
  for (const v of partis) v.sur?.()
}

/** Appelé par la vue quand son animation de sortie est finie. */
export const oter = (id: number) => (pile.value = pile.value.filter((v) => v.id !== id))

export function brancherHistorique() {
  history.replaceState({ n: 0 }, '')
  addEventListener('popstate', (e) => {
    if (attendu > 0) { attendu--; return }
    reduire((e.state as { n?: number } | null)?.n ?? 0)
  })
}

/* ---- Message bref ---- */

export interface Toast { id: number; texte: string; action?: { n: string; f: () => void } }
export const toast = signal<Toast | null>(null)
let tt: ReturnType<typeof setTimeout> | undefined
export function dire(texte: string, action?: Toast['action']) {
  clearTimeout(tt)
  toast.value = { id: ++compteur, texte, action }
  tt = setTimeout(() => (toast.value = null), action ? 5200 : 2800)
}
export const taire = () => { clearTimeout(tt); toast.value = null }

/* ---- Retour tactile ---- */

let bascule: HTMLLabelElement | null = null
/** Petit « tic » : vibration sur Android, interrupteur caché sur iPhone (iOS 18 et plus). */
export function tic() {
  try {
    if (navigator.vibrate) { if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate(8); return }
    if (!bascule) {
      bascule = document.createElement('label')
      bascule.setAttribute('aria-hidden', 'true')
      bascule.style.cssText = 'position:fixed;left:-99px;opacity:0;pointer-events:none'
      const i = document.createElement('input')
      i.type = 'checkbox'
      i.tabIndex = -1
      i.setAttribute('switch', '')
      bascule.append(i)
      document.body.append(bascule)
    }
    bascule.click()
  } catch { /* sans importance */ }
}
