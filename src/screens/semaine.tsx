import { useEffect, useRef, useState } from 'preact/hooks'
import type { Reglages, Slot } from '../lib/types'
import { SLOTS } from '../lib/nutrition'
import { dose, NOM_SLOT, RECIPE } from '../lib/recipes'
import { totalMenu } from '../lib/recommend'
import { addDays, dateRelative, diffDays, JOURS_LETTRE, monday, nomJour, weekday } from '../lib/dates'
import { kcal } from '../lib/qty'
import {
  effacerSemaine, entrees, joursPrevus, plan, preparerSemaine, profil, reglages, repasRestants, resteCourses, restaurer, seanceLe, state, today, totalLe,
} from '../lib/store'
import { dire, fermer, ouvrir, tic } from '../ui/nav'
import { Feuille } from '../ui/sheet'
import { Assiette, Inter, Ligne, Pas, Segments, Vide } from '../ui/bits'
import { Icone } from '../ui/icons'
import { ouvrirPlat } from './fiche'
import { choisirPlat, leRepas } from './choix'
import { ouvrirJournee } from './journee'
import { Liste } from './courses'
import { Avatar } from './profil'
import { voletSemaine } from './jour'

export function Semaine() {
  const v = voletSemaine.value
  const l = joursPrevus.value
  const n = resteCourses.value
  return (
    <>
      <header class="g large rang entre">
        <h1 class="t0">Ta semaine</h1>
        <span class="rang" style={{ gap: 10 }}>
          {l.length > 0 && v === 'menu' && <button class="rond surface" aria-label="Options de la semaine" onClick={() => ouvrir(() => <Options />)}><Icone n="dots" t={20} /></button>}
          <Avatar />
        </span>
      </header>
      <div class="g large" style={{ marginTop: 14 }}>
        <Segments nom="Affichage" v={v} on={(x) => (voletSemaine.value = x)} l={[{ v: 'menu' as const, n: 'Menu' }, { v: 'courses' as const, n: n ? `Courses (${n})` : 'Courses' }]} />
      </div>
      {v === 'courses' ? <Liste /> : l.length ? <Menu l={l} /> : <Depart />}
    </>
  )
}

/* ---------- Pas encore de semaine ---------- */

function Depart() {
  const j = today.value
  return (
    <>
      <Bande l={Array.from({ length: 7 }, (_, i) => addDays(j, i))} />
      <div class="g large">
        <p class="t3 centre equi" style={{ margin: '14px 16px 30px' }}>Je choisis tes repas selon tes besoins, et la liste de courses se fait toute seule.</p>
        <Reglage />
      </div>
    </>
  )
}

/** Prépare des jours et propose de revenir en arrière. */
function preparer(du: string, r: Reglages) {
  const avant = { plan: state.value.plan, courses: state.value.courses, reglages: state.value.reglages }
  const neuf = !joursPrevus.value.length
  preparerSemaine(du, r, Math.floor(Math.random() * 1e6))
  tic()
  if (neuf) dire(`Il y a ${resteCourses.value} articles sur ta liste`, { n: 'Voir', f: () => (voletSemaine.value = 'courses') })
  else dire('Semaine mise à jour', { n: 'Annuler', f: () => restaurer(avant) })
}

function Reglage({ du: du0, fin }: { du?: string; fin?: () => void }) {
  const p = profil.value!
  const j = today.value
  const demain = addDays(j, 1)
  const lundi = addDays(monday(j), 7)
  const [r, setR] = useState<Reglages>(() => ({ ...reglages.value, repas: reglages.value.repas.filter((s) => p.creneaux.includes(s)) }))
  const [du, setDu] = useState(() => du0 ?? (repasRestants(j).filter((s) => r.repas.includes(s)).length > 1 ? j : demain))
  const debuts = [...(du0 && du0 !== j && du0 !== demain && du0 !== lundi ? [{ v: du0, n: `${nomJour(du0).charAt(0).toUpperCase()}${nomJour(du0).slice(1)}` }] : []), { v: j, n: 'Aujourd’hui' }, { v: demain, n: 'Demain' }, ...(lundi > demain ? [{ v: lundi, n: 'Lundi' }] : [])].sort((a, b) => a.v.localeCompare(b.v))
  const maj = (x: Partial<Reglages>) => setR({ ...r, ...x })
  const doubles = r.repas.includes('midi') && r.repas.includes('soir')
  return (
    <div class="reglage">
      <h2 class="t3">Repas à prévoir</h2>
      <div class="puces">
        {SLOTS.filter((s) => p.creneaux.includes(s)).map((s) => (
          <button key={s} class="puce" aria-pressed={r.repas.includes(s)} onClick={() => { tic(); maj({ repas: SLOTS.filter((x) => (x === s ? !r.repas.includes(s) : r.repas.includes(x))) }) }}>{NOM_SLOT[s]}</button>
        ))}
      </div>
      <h2 class="t3">À partir de</h2>
      <Segments nom="Premier jour" v={du} on={setDu} l={debuts} />
      <div class="liste" style={{ marginTop: 22 }}>
        <Ligne n="Nombre de jours"><Pas nom="Nombre de jours" v={r.jours} on={(jours) => maj({ jours })} min={1} max={14} /></Ligne>
        <Ligne n="Personnes à table" sous="Pour les quantités à acheter"><Pas nom="Personnes à table" v={r.gens} on={(gens) => maj({ gens })} min={1} max={8} /></Ligne>
        {doubles && <Ligne n="Dîner cuisiné en double" sous="Le reste devient le déjeuner du lendemain"><Inter nom="Dîner cuisiné en double" v={r.restes} on={(restes) => maj({ restes })} /></Ligne>}
      </div>
      <button class="btn plein" style={{ marginTop: 22 }} disabled={!r.repas.length} onClick={() => { preparer(du, r); fin?.() }}>
        {r.jours === 7 ? 'Préparer ma semaine' : r.jours === 1 ? 'Préparer ma journée' : `Préparer ${r.jours} jours`}
      </button>
    </div>
  )
}

const Reglages_ = ({ du }: { du?: string }) => <Feuille titre="Préparer des repas"><Reglage du={du} fin={() => fermer()} /></Feuille>

function Options() {
  const du = joursPrevus.value[0]!
  const efface = () => {
    const avant = { plan: state.value.plan, courses: state.value.courses, reglages: state.value.reglages }
    effacerSemaine(); tic(); fermer()
    dire('Semaine effacée', { n: 'Annuler', f: () => restaurer(avant) })
  }
  return (
    <Feuille titre="Ta semaine">
      <div class="liste">
        <Ligne avant={<Icone n="shuffle" />} n="Proposer d’autres plats" sous="Mêmes réglages, nouveau menu" chev={false} on={() => { preparer(du, { ...reglages.value, jours: diffDays(du, joursPrevus.value.at(-1)!) + 1 }); fermer() }} />
        <Ligne avant={<Icone n="calendar" />} n="Changer les réglages" sous="Repas, jours, personnes" on={() => ouvrir(() => <Reglages_ du={du} />)} />
        <Ligne avant={<Icone n="trash" c="rouge" />} n={<span class="rouge">Effacer la semaine</span>} chev={false} on={efface} />
      </div>
    </Feuille>
  )
}

/* ---------- Le menu ---------- */

/** Le plat qui représente un jour : son dîner, à défaut son déjeuner. */
const phare = (d: string) => { const j = plan.value[d]; return (j?.soir ?? j?.midi ?? j?.collation ?? j?.matin)?.r }

/** Sept assiettes, une par jour. Elles se remplissent quand la semaine est prête. */
function Bande({ l, vu, on }: { l: string[]; vu?: string; on?: (d: string) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const t = Math.min(46, (Math.min(innerWidth, 620) - 24) / 7 - 5)
  useEffect(() => {
    const c = ref.current!
    const b = c.querySelector<HTMLElement>('[aria-current="true"]')
    if (b && c.scrollWidth > c.clientWidth) c.scrollTo({ left: b.offsetLeft - c.clientWidth / 2 + b.offsetWidth / 2, behavior: 'smooth' })
  }, [vu])
  return (
    <div class="bande-in large" ref={ref}>
      {l.map((d, i) => {
        const r = phare(d)
        const contenu = <><span class="jl" aria-hidden="true">{JOURS_LETTRE[weekday(d)]}</span><span class="pose" style={{ '--i': i }} key={r}>{r ? <Assiette r={r} t={t} /> : <Vide t={t} />}</span></>
        return on
          ? <button key={d} aria-current={d === vu} aria-label={dateRelative(d, today.value)} onClick={() => on(d)}>{contenu}</button>
          : <span key={d} aria-hidden="true">{contenu}</span>
      })}
    </div>
  )
}

function Menu({ l }: { l: string[] }) {
  const ref = useRef<HTMLDivElement>(null)
  const [vu, setVu] = useState(l[0]!)
  const [colle, setColle] = useState(false)
  const cle = l.join()

  // la bande suit le jour qu'on est en train de lire
  useEffect(() => {
    const e = ref.current!.closest<HTMLElement>('.ecran')!
    let id = 0
    const lire = () => {
      const bande = ref.current?.querySelector<HTMLElement>('.bande')
      if (!bande) return
      const bas = bande.getBoundingClientRect().bottom + 60
      setColle(e.scrollTop > bande.offsetTop - 24)
      const s = [...ref.current!.querySelectorAll<HTMLElement>('[data-jour]')]
      const fin = e.scrollTop + e.clientHeight >= e.scrollHeight - 4
      setVu((fin ? s.at(-1) : s.filter((x) => x.getBoundingClientRect().top <= bas).at(-1) ?? s[0])?.dataset.jour ?? l[0]!)
    }
    const f = () => { cancelAnimationFrame(id); id = requestAnimationFrame(lire) }
    e.addEventListener('scroll', f, { passive: true })
    lire()
    return () => { cancelAnimationFrame(id); e.removeEventListener('scroll', f) }
  }, [cle])

  const vers = (d: string) => { tic(); ref.current!.querySelector(`[data-jour="${d}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }
  const dernier = l.at(-1)!
  const bientot = diffDays(today.value, dernier) <= 2
  return (
    <div ref={ref}>
      <div class="bande" data-colle={colle ? '' : undefined}><Bande l={l} vu={vu} on={vers} /></div>
      <div class="g large">
        {l.map((d) => <Jour key={d} d={d} />)}
        <button class={`btn plein${bientot ? '' : ' doux'}`} style={{ marginTop: 6 }} onClick={() => ouvrir(() => <Reglages_ du={addDays(dernier, 1)} />)}>
          <Icone n="plus" t={15} />{bientot ? 'Préparer la suite' : 'Ajouter des jours'}
        </button>
      </div>
    </div>
  )
}

function Jour({ d }: { d: string }) {
  const jour = plan.value[d]!
  const l = SLOTS.filter((s) => s in jour)
  const notes = new Set(entrees(d).map((e) => e.s))
  const t = totalLe(d)[0] + totalMenu(Object.fromEntries(l.filter((s) => jour[s] && !notes.has(s)).map((s) => [s, jour[s]!])))[0]
  return (
    <section class="jour-s" data-jour={d}>
      <h2><button class="rang jour-tete" onClick={() => ouvrirJournee(d)}>
        <span class="t2 pousse">{dateRelative(d, today.value)}</span>
        {seanceLe(d) && <Icone n="barbell" t={18} c="gris" />}
        <span class="num s gris">{kcal(t)} kcal</span>
        <Icone n="caretRight" t={13} c="pale" />
      </button></h2>
      <div class="liste">{l.map((s) => <Prevu key={s} d={d} s={s} fait={notes.has(s)} />)}</div>
    </section>
  )
}

function Prevu({ d, s, fait }: { d: string; s: Slot; fait: boolean }) {
  const e = plan.value[d]![s]
  const reste = s === 'midi' && e && plan.value[addDays(d, -1)]?.soir?.r === e.r
  if (!e) {
    return (
      <button class="ligne" aria-label={`Choisir un plat pour ${leRepas(s, d)}`} onClick={() => { tic(); choisirPlat(d, s) }}>
        <Vide t={56} /><span class="pousse"><span class="xs gris ligne-s">{NOM_SLOT[s]}</span><span class="ligne-n gris">Tu manges ailleurs</span></span><Icone n="plus" t={15} c="pale" />
      </button>
    )
  }
  const r = RECIPE[e.r]!
  return (
    <button class="ligne" onClick={(ev) => ouvrirPlat(r.id, { x: e.x, slot: s, de: ev.currentTarget, d, change: true })}>
      <Assiette r={r.id} t={56} key={r.id} />
      <span class="pousse">
        <span class="xs gris ligne-s num">{NOM_SLOT[s]}, {kcal(dose(r, e.x).v[0])} kcal</span>
        <span class="ligne-n deux">{r.n}</span>
        {reste && <span class="xs bleu ligne-s">Le reste du dîner de la veille</span>}
      </span>
      {fait && <span class="coche oui" role="img" aria-label="Noté"><Icone n="check" t={13} /></span>}
    </button>
  )
}
