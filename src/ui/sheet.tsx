import type { ComponentChildren } from 'preact'
import { createContext } from 'preact'
import { useContext, useEffect, useLayoutEffect, useRef } from 'preact/hooks'
import { fermer, oter, type Vue } from './nav'
import { Icone } from './icons'
import { useTeinte, VOILE } from './teinte'

export const VueCtx = createContext<Vue>(null as unknown as Vue)

export const calme = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const RESSORT = 'cubic-bezier(0.32, 0.72, 0, 1)'
export const anime = (e: Element, k: Keyframe[], ms: number, o: KeyframeAnimationOptions = {}) =>
  e.animate(k, { duration: calme() ? 1 : ms, easing: RESSORT, fill: 'both', ...o })

/** Focus à l'ouverture, retour au point de départ à la fermeture. */
export function useDialogue(ref: { current: HTMLElement | null }) {
  useLayoutEffect(() => {
    const avant = document.activeElement as HTMLElement | null
    if (!ref.current?.contains(document.activeElement)) ref.current?.focus({ preventScroll: true })
    return () => { if (avant?.isConnected) avant.focus({ preventScroll: true }) }
  }, [])
}

interface Props { titre: string; haute?: boolean; tete?: ComponentChildren; pied?: ComponentChildren; children: ComponentChildren; sansTitre?: boolean; droite?: ComponentChildren; retour?: () => void }

export function Feuille({ titre, haute, tete, pied, children, sansTitre, droite, retour }: Props) {
  const vue = useContext(VueCtx)
  const f = useRef<HTMLDivElement>(null)
  const v = useRef<HTMLDivElement>(null)
  const corps = useRef<HTMLDivElement>(null)
  const y = useRef(0)
  useDialogue(f)
  useTeinte(vue, VOILE)

  useLayoutEffect(() => {
    anime(f.current!, [{ transform: 'translateY(100%)' }, { transform: 'none' }], 480)
    anime(v.current!, [{ opacity: 0 }, { opacity: 1 }], 320)
  }, [])

  useLayoutEffect(() => {
    if (!vue.sort) return
    const a = anime(f.current!, [{ transform: `translateY(${y.current}px)` }, { transform: 'translateY(105%)' }], 320)
    anime(v.current!, [{ opacity: getComputedStyle(v.current!).opacity }, { opacity: 0 }], 260)
    a.onfinish = () => oter(vue.id)
  }, [vue.sort])

  // glisser vers le bas pour fermer
  useEffect(() => {
    const el = f.current!
    let y0 = 0, x0 = 0, t0 = 0, actif = false, ignore = false
    const debut = (e: TouchEvent) => {
      const c = e.target as HTMLElement
      ignore = e.touches.length > 1 || !!c.closest('[data-fixe], input, textarea')
      actif = false
      y0 = e.touches[0]!.clientY; x0 = e.touches[0]!.clientX; t0 = e.timeStamp
    }
    const bouge = (e: TouchEvent) => {
      if (ignore) return
      const dy = e.touches[0]!.clientY - y0
      const dx = e.touches[0]!.clientX - x0
      if (!actif) {
        if (Math.abs(dy) < 7 && Math.abs(dx) < 7) return
        const dansCorps = corps.current?.contains(e.target as Node)
        if (dy <= 0 || Math.abs(dx) > dy || (dansCorps && corps.current!.scrollTop > 0)) { ignore = true; return }
        actif = true
        y0 += dy
        for (const a of el.getAnimations()) a.cancel()
      }
      if (e.cancelable) e.preventDefault()
      y.current = Math.max(0, e.touches[0]!.clientY - y0)
      el.style.transform = `translateY(${y.current}px)`
      v.current!.style.opacity = String(1 - Math.min(0.8, y.current / el.offsetHeight))
    }
    const fin = (e: TouchEvent) => {
      if (!actif) return
      actif = false
      const vit = y.current / Math.max(1, e.timeStamp - t0)
      el.style.transform = ''
      if (y.current > el.offsetHeight * 0.3 || (vit > 0.55 && y.current > 40)) return fermer()
      anime(el, [{ transform: `translateY(${y.current}px)` }, { transform: 'none' }], 360)
      v.current!.style.opacity = ''
      y.current = 0
    }
    el.addEventListener('touchstart', debut, { passive: true })
    el.addEventListener('touchmove', bouge, { passive: false })
    el.addEventListener('touchend', fin)
    el.addEventListener('touchcancel', fin)
    return () => { el.removeEventListener('touchstart', debut); el.removeEventListener('touchmove', bouge); el.removeEventListener('touchend', fin); el.removeEventListener('touchcancel', fin) }
  }, [])

  return (
    <>
      <div class="voile" ref={v} onClick={() => fermer()} />
      <div class={`feuille${haute ? ' haute' : ''}`} ref={f} role="dialog" aria-modal="true" aria-label={titre} tabIndex={-1}
        onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); fermer() } }}>
        <div class="poignee" />
        {!sansTitre && (
          <div class="feuille-tete">
            {retour && <button class="rond" onClick={retour} aria-label="Retour"><Icone n="caretLeft" t={18} /></button>}
            <h2 class="t2 pousse">{titre}</h2>
            {droite}
            <button class="rond" onClick={() => fermer()} aria-label="Fermer"><Icone n="x" t={16} /></button>
          </div>
        )}
        {tete}
        <div class="feuille-corps" ref={corps}>{children}</div>
        {pied && <div class="feuille-pied">{pied}</div>}
      </div>
    </>
  )
}
