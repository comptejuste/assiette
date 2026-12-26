import type { ComponentChildren } from 'preact'
import { useEffect, useRef, useState } from 'preact/hooks'
import { pret, profil, slotCourant, stockageKo, today } from './lib/store'
import { dire, onglet, ouvrir, pile, taire, tic, toast, type Onglet } from './ui/nav'
import { VueCtx } from './ui/sheet'
import { Icone, type Nom } from './ui/icons'
import { Plats } from './screens/plats'
import { Semaine } from './screens/semaine'
import { Journal } from './screens/journal'
import { Profil } from './screens/profil'
import { Progres } from './screens/progres'
import { Onboarding } from './screens/onboarding'
import { EnCuisine } from './screens/cuisine'
import { ouvrirScan } from './screens/scan'
import { jourVu } from './screens/jour'

const ONGLETS: { v: Onglet; n: string; i: Nom; p: Nom; e: () => ComponentChildren }[] = [
  { v: 'plats', n: 'Plats', i: 'bowl', p: 'bowlF', e: () => <Plats /> },
  { v: 'semaine', n: 'Semaine', i: 'calendar', p: 'calendarF', e: () => <Semaine /> },
  { v: 'journal', n: 'Journal', i: 'note', p: 'noteF', e: () => <Journal /> },
  { v: 'progres', n: 'Progrès', i: 'chart', p: 'chartF', e: () => <Progres /> },
]

export function App() {
  if (!pret.value) return null
  return (
    <>
      {profil.value ? <Coeur /> : <Onboarding />}
      {profil.value && pile.value.map((v, i, l) => (
        <VueCtx.Provider value={v} key={v.id}><div class="couche" inert={l.slice(i + 1).some((x) => !x.sort)}>{v.rendu()}</div></VueCtx.Provider>
      ))}
      <Bref />
    </>
  )
}

function Coeur() {
  const o = onglet.value
  const [vus, setVus] = useState<Set<Onglet>>(() => new Set([o]))
  const refs = useRef<Partial<Record<Onglet, HTMLElement | null>>>({})
  useEffect(() => { if (!vus.has(o)) setVus(new Set([...vus, o])) }, [o])
  // passé minuit, le journal suit la date s'il montrait le jour même
  const veille = useRef(today.value)
  useEffect(() => {
    if (jourVu.value === veille.current) jourVu.value = today.value
    veille.current = today.value
  }, [today.value])
  useEffect(() => { if (stockageKo.value) dire('Le téléphone n’enregistre plus tes données', { n: 'Voir', f: () => ouvrir(() => <Profil />) }) }, [stockageKo.value])
  const couvert = pile.value.some((v) => !v.sort)
  const va = (v: Onglet) => {
    tic()
    if (v === o) {
      refs.current[v]?.scrollTo({ top: 0, behavior: 'smooth' })
      if (v === 'journal') jourVu.value = today.value
    } else onglet.value = v
  }
  const n = ONGLETS.findIndex((x) => x.v === o)
  return (
    <div inert={couvert}>
      {ONGLETS.map((x) => (vus.has(x.v) || x.v === o) && (
        <div key={x.v} class="ecran" ref={(e) => { refs.current[x.v] = e }} data-off={x.v !== o ? '' : undefined} inert={x.v !== o} id={x.v} role="tabpanel" aria-label={x.n}>{x.e()}</div>
      ))}
      <div class="nav-fond" />
      <EnCuisine />
      <nav class="nav">
        <div class="onglets verre" role="tablist" aria-label="Navigation">
          <i style={{ transform: `translateX(${n * 100}%)` }} />
          {ONGLETS.map((x) => <button key={x.v} role="tab" aria-selected={x.v === o} aria-controls={x.v} onClick={() => va(x.v)}><Icone n={x.v === o ? x.p : x.i} t={25} />{x.n}</button>)}
        </div>
        <button class="bouton-scan" aria-label="Scanner un plat" onClick={() => { tic(); ouvrirScan({ d: o === 'journal' ? jourVu.value : today.value, s: slotCourant.value }) }}><Icone n="camera" t={28} /></button>
      </nav>
    </div>
  )
}

function Bref() {
  const t = toast.value
  return (
    <div aria-live="polite">
      {t && <div class="toast" key={t.id}><span>{t.texte}</span>{t.action && <button onClick={() => { const f = t.action!.f; taire(); tic(); f() }}>{t.action.n}</button>}</div>}
    </div>
  )
}
