import type { ComponentChildren } from 'preact'
import type { Moment, Objectif, Profile, Quotidien, Rythme, Sexe, Slot, Sport, Tag } from '../lib/types'
import { ageAt, besoins, clamp, SLOTS } from '../lib/nutrition'
import { iso, JOURS } from '../lib/dates'
import { kcal, kg as fkg, nf } from '../lib/qty'
import { EVITER, REGIMES } from '../lib/foods'
import { NOM_SLOT } from '../lib/recipes'
import { tic } from '../ui/nav'
import { Inter, Ligne, Reglette, Segments } from '../ui/bits'
import { Icone } from '../ui/icons'

/** Profil en cours de saisie, partagé par le questionnaire de départ et les réglages. */
export type Brouillon = Omit<Profile, 'sexe' | 'objectif'> & { sexe?: Sexe; objectif?: Objectif; kg: number }
export interface PropsEtape { b: Brouillon; maj: (p: Partial<Brouillon>) => void }

export const DEPART: Brouillon = {
  prenom: '', age: 20, ageLe: iso(), taille: 172, rythme: 2, poidsCible: null, quotidien: 'assis', sport: 'muscu', jours: [0, 2, 4], duree: 60, moment: 'soir',
  evite: [], creneaux: [...SLOTS], cibles: null, cycler: true, kg: 70,
}

export const complet = (b: Brouillon): Profile => {
  const { kg: _, ...p } = b
  return { ...p, sexe: b.sexe ?? 'h', objectif: b.objectif ?? 'forme' }
}

function Choix<T extends string | number>({ v, l, on, nom }: { v?: T; l: { v: T; n: string; d?: ComponentChildren }[]; on: (v: T) => void; nom: string }) {
  return (
    <div class="choix" role="radiogroup" aria-label={nom}>
      {l.map((x) => (
        <button key={x.v} role="radio" aria-checked={x.v === v} onClick={() => { tic(); on(x.v) }}>
          <span class="pousse"><span class="t3" style={{ display: 'block' }}>{x.n}</span>{x.d && <span class="s gris">{x.d}</span>}</span>
          <span class={`coche${x.v === v ? ' oui' : ''}`}>{x.v === v && <Icone n="check" t={13} />}</span>
        </button>
      ))}
    </div>
  )
}

export const OBJECTIFS: { v: Objectif; n: string; d: string }[] = [
  { v: 'perdre', n: 'Perdre du gras', d: 'Manger un peu moins, garder le muscle' },
  { v: 'muscle', n: 'Prendre du muscle', d: 'Manger un peu plus, avec assez de protéines' },
  { v: 'perf', n: 'Mieux performer', d: 'De l’énergie pour l’entraînement et la récupération' },
  { v: 'forme', n: 'Rester en forme', d: 'Garder ton poids et manger équilibré' },
]
export const EtObjectif = ({ b, maj }: PropsEtape) => <Choix nom="Objectif" v={b.objectif} l={OBJECTIFS} on={(objectif) => maj({ objectif, poidsCible: null })} />

export const EtSexe = ({ b, maj }: PropsEtape) => (
  <>
    <Choix nom="Sexe" v={b.sexe} l={[{ v: 'h', n: 'Homme' }, { v: 'f', n: 'Femme' }]} on={(sexe) => maj({ sexe })} />
    <p class="note">Le calcul des besoins n’est pas le même pour les deux.</p>
  </>
)
export const EtAge = ({ b, maj }: PropsEtape) => <Reglette nom="Âge" v={ageAt(b, iso())} min={13} max={90} unite="ans" on={(age) => maj({ age, ageLe: iso() })} />
export const EtTaille = ({ b, maj }: PropsEtape) => <Reglette nom="Taille" v={b.taille} min={130} max={215} unite="cm" on={(taille) => maj({ taille })} />
export const EtPoids = ({ b, maj }: PropsEtape) => <Reglette nom="Poids" v={b.kg} min={30} max={250} pas={0.1} dec={1} unite="kg" on={(kg) => maj({ kg })} />

/** Bornes du poids visé : jamais sous un IMC de 18,5, jamais au-delà de 30. */
export function bornesCible(b: Brouillon): [number, number] {
  const h2 = (b.taille / 100) ** 2
  const demi = (x: number, f: (n: number) => number) => f(x * 2) / 2
  if (b.objectif === 'perdre') return [Math.min(demi(18.5 * h2, Math.ceil), demi(b.kg, Math.floor)), demi(b.kg, Math.floor)]
  return [demi(b.kg, Math.ceil), Math.max(demi(b.kg, Math.ceil) + 1, demi(Math.min(30 * h2, b.kg + 25), Math.floor))]
}
export const cibleParDefaut = (b: Brouillon) => {
  const [min, max] = bornesCible(b)
  return Math.round(clamp(b.objectif === 'perdre' ? b.kg * 0.94 : b.kg * 1.05, min, max) * 2) / 2
}

export function EtCible({ b, maj }: PropsEtape) {
  const [min, max] = bornesCible(b)
  const v = clamp(b.poidsCible ?? cibleParDefaut(b), min, max)
  const perte = b.objectif === 'perdre'
  const noms = perte ? ['Tranquille', 'Régulier', 'Rapide'] : ['Sec', 'Régulier', 'Rapide']
  const l = ([1, 2, 3] as Rythme[]).map((r, i) => {
    const x = besoins(complet({ ...b, rythme: r }), b.kg, iso())
    return { v: r, n: noms[i]!, d: <span class="num">{x.rythmeKg < 0 ? '−' : '+'}{nf(Math.abs(x.rythmeKg), 2)} kg par semaine, {kcal(x.moyenne.k)} kcal par jour</span> }
  })
  return (
    <>
      <Reglette nom="Poids visé" v={v} min={min} max={max} pas={0.5} dec={1} unite="kg" on={(poidsCible) => maj({ poidsCible })} />
      <p class="centre s gris num" style={{ margin: '2px 0 22px' }}>{perte ? '−' : '+'}{fkg(Math.abs(b.kg - v))} kg par rapport à aujourd’hui</p>
      <Choix nom="Rythme" v={b.rythme} l={l} on={(rythme) => maj({ rythme })} />
    </>
  )
}

export const QUOTIDIENS: { v: Quotidien; n: string; d: string }[] = [
  { v: 'assis', n: 'Plutôt assis', d: 'Bureau, cours, voiture' },
  { v: 'debout', n: 'Souvent debout', d: 'Commerce, beaucoup de marche' },
  { v: 'physique', n: 'Physique', d: 'Chantier, livraison, restauration' },
]
export const EtQuotidien = ({ b, maj }: PropsEtape) => <Choix nom="Quotidien" v={b.quotidien} l={QUOTIDIENS} on={(quotidien) => maj({ quotidien })} />

export const SPORTS: { v: Sport; n: string }[] = [
  { v: 'muscu', n: 'Musculation' }, { v: 'course', n: 'Course' }, { v: 'velo', n: 'Vélo' }, { v: 'natation', n: 'Natation' }, { v: 'collectif', n: 'Sport collectif' },
  { v: 'combat', n: 'Combat' }, { v: 'hiit', n: 'Cross-training' }, { v: 'marche', n: 'Marche' }, { v: 'yoga', n: 'Yoga, Pilates' }, { v: 'autre', n: 'Autre' },
]
export const MOMENTS: { v: Moment; n: string }[] = [{ v: 'matin', n: 'Matin' }, { v: 'midi', n: 'Midi' }, { v: 'aprem', n: 'Aprèm' }, { v: 'soir', n: 'Soir' }]
const DUREES = [30, 45, 60, 75, 90, 120]

export const EtSport = ({ b, maj }: PropsEtape) => (
  <>
    <h3 class="t3 sous-t">Ton sport principal</h3>
    <div class="puces">{SPORTS.map((s) => <button key={s.v} class="puce" aria-pressed={b.sport === s.v} onClick={() => { tic(); maj({ sport: s.v }) }}>{s.n}</button>)}</div>
    <h3 class="t3 sous-t">Tes jours</h3>
    <div class="jours">
      {JOURS.map((j, i) => (
        <button key={j} aria-pressed={b.jours.includes(i)} aria-label={j} onClick={() => { tic(); maj({ jours: b.jours.includes(i) ? b.jours.filter((x) => x !== i) : [...b.jours, i].sort() }) }}>{j[0]}</button>
      ))}
    </div>
    {b.jours.length > 0 ? (
      <>
        <h3 class="t3 sous-t">Durée d’une séance</h3>
        <div class="puces">{DUREES.map((d) => <button key={d} class="puce" aria-pressed={b.duree === d} onClick={() => { tic(); maj({ duree: d }) }}>{d < 60 ? `${d} min` : d % 60 ? `1 h ${d - 60}` : `${d / 60} h`}</button>)}</div>
        <h3 class="t3 sous-t">Moment de la journée</h3>
        <Segments nom="Moment" v={b.moment} l={MOMENTS} on={(moment) => maj({ moment })} />
      </>
    ) : <p class="note" style={{ padding: '12px 0 0' }}>Aucun jour choisi : l’app compte seulement ta vie quotidienne.</p>}
  </>
)

export function EtGouts({ b, maj }: PropsEtape) {
  const a = (t: Tag[]) => t.every((x) => b.evite.includes(x))
  const met = (t: Tag[], oui: boolean) => maj({ evite: oui ? [...new Set([...b.evite, ...t])] : b.evite.filter((x) => !t.includes(x)) })
  return (
    <>
      <div class="puces">
        {REGIMES.filter((r) => r.id !== 'porc').map((r) => <button key={r.id} class="puce" aria-pressed={a(r.t)} onClick={() => { tic(); met(r.t, !a(r.t)) }}>{r.n}</button>)}
      </div>
      <h3 class="t3 sous-t">Je ne mange pas</h3>
      <div class="puces">
        {EVITER.map((e) => <button key={e.t} class="puce" aria-pressed={b.evite.includes(e.t)} onClick={() => {
          tic()
          const oui = !b.evite.includes(e.t)
          // écarter la viande écarte aussi le porc
          met(e.t === 'viande' && oui ? ['viande', 'porc'] : [e.t], oui)
        }}>{e.n}</button>)}
      </div>
      <p class="note" style={{ padding: '14px 0 0' }}>En cas d’allergie, vérifie toujours les étiquettes : l’app ne connaît pas les traces.</p>
    </>
  )
}

export function EtRepas({ b, maj }: PropsEtape) {
  const bascule = (s: Slot) => {
    const l = b.creneaux.includes(s) ? b.creneaux.filter((x) => x !== s) : SLOTS.filter((x) => x === s || b.creneaux.includes(x))
    if (l.length) maj({ creneaux: l })
  }
  return (
    <div class="liste">
      {SLOTS.map((s) => <Ligne key={s} avant={<Icone n={s} t={23} />} n={NOM_SLOT[s]}><Inter nom={NOM_SLOT[s]} v={b.creneaux.includes(s)} on={() => bascule(s)} /></Ligne>)}
    </div>
  )
}
