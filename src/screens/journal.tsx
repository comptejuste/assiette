import { useLayoutEffect, useMemo, useRef } from 'preact/hooks'
import type { Entry, Slot } from '../lib/types'
import { SLOTS, sum } from '../lib/nutrition'
import { dose, NOM_SLOT, RECIPE } from '../lib/recipes'
import { addDays, dateRelative, diffDays, JOURS_LETTRE, monday, nomJour, dateMoyenne } from '../lib/dates'
import { kcal, nf } from '../lib/qty'
import { basculerSeance, besoin, boire, cibleLe, eauCible, entrees, plan, poidsTries, profil, seanceLe, slotCourant, state, suggestions, today, totalLe } from '../lib/store'
import { dire, ouvrir, tic } from '../ui/nav'
import { Compte, Filet, Inter, MACROS, Vide, Vignette, Assiette } from '../ui/bits'
import { Icone } from '../ui/icons'
import { ouvrirPlat } from './fiche'
import { modifierEntree, ouvrirAutre, Recherche, supprimerAvecAnnuler } from './saisie'
import { Avatar } from './profil'
import { Pesee } from './progres'
import { jourVu } from './jour'

export function Journal() {
  const j = today.value
  const d = jourVu.value > j ? j : jourVu.value
  const p = profil.value!
  const c = cibleLe(d)
  const t = totalLe(d)
  const reste = c.k - t[0]
  const auj = d === j
  const pesee = poidsTries.value.at(-1)
  const slots = SLOTS.filter((s) => p.creneaux.includes(s) || entrees(d).some((e) => e.s === s))
  const taille = Math.min(284, innerWidth - 84, innerHeight * 0.36)

  return (
    <>
      <header class="g large rang entre">
        <h1 class="t0">{dateRelative(d, j)}</h1>
        <Avatar />
      </header>
      <Semaines d={d} />

      <div class="cadran" style={{ width: taille, height: taille }}>
        <span class="xl-ombre"><Vide t={taille} /></span>
        <Filet v={t[0] / c.k} t={taille} e={taille * 0.042} />
        <div class="cadran-in" role="status">
          <span class="cadran-n num"><Compte v={Math.abs(reste)} /></span>
          <span class="s gris">{reste >= 0 ? (auj ? 'kcal à manger' : 'kcal en dessous') : 'kcal au-dessus'}</span>
          <span class="xs gris num" style={{ marginTop: 6 }}>{kcal(t[0])} sur {kcal(c.k)}</span>
        </div>
      </div>

      <div class="g large barres">
        {MACROS.map((m) => {
          const v = t[m.i]
          const vise = c[m.k]
          return (
            <div key={m.k}>
              <p class="xs gris">{m.n}</p>
              <p class="num barre-v"><b>{Math.round(v)}</b> <span class="gris">/ {vise} g</span></p>
              <span class="barre" role="img" aria-label={`${Math.round((v / vise) * 100)} %`}><i style={{ width: `${Math.min(100, (v / Math.max(1, vise)) * 100)}%`, background: m.c }} /></span>
            </div>
          )
        })}
      </div>

      {auj && pesee && diffDays(pesee.d, j) >= 7 && (
        <div class="g large" style={{ marginTop: 26 }}>
          <button class="ligne pesee touche" onClick={() => ouvrir(() => <Pesee />)}>
            <Icone n="chart" t={24} c="bleu" /><span class="pousse"><span class="t3" style={{ display: 'block' }}>Pesée de la semaine</span><span class="xs gris">Dernière le {dateMoyenne(pesee.d)}</span></span><Icone n="caretRight" t={13} c="pale" />
          </button>
        </div>
      )}

      <div class="g large" style={{ marginTop: 26 }}>
        <button class="ligne pesee touche" onClick={() => { tic(); ouvrirAutre({ d, s: slotCourant.value }) }}>
          <Icone n="plusSquare" t={24} c="bleu" /><span class="pousse"><span class="t3" style={{ display: 'block' }}>Ajouter un repas</span><span class="xs gris">Une photo, une phrase ou un aliment</span></span><Icone n="caretRight" t={13} c="pale" />
        </button>
      </div>

      <div class="g large" style={{ marginTop: 26 }}>
        {slots.map((s) => <Repas key={s} s={s} d={d} />)}
      </div>

      <div class="g large" style={{ marginTop: 10 }}>
        <Eau d={d} />
        <div class="liste" style={{ marginTop: 12 }}>
          <div class="ligne">
            <Icone n="barbell" t={24} />
            <span class="pousse"><span class="ligne-n">{seanceLe(d) ? 'Jour de séance' : 'Jour de repos'}</span>{p.cycler && !p.cibles && besoin.value && p.jours.length > 0 && <span class="xs gris ligne-s num">Objectif du jour : {kcal(c.k)} kcal</span>}</span>
            <Inter nom="Séance ce jour-là" v={seanceLe(d)} on={() => { basculerSeance(d); dire(`Objectif du jour : ${kcal(cibleLe(d).k)} kcal`) }} />
          </div>
        </div>
      </div>
    </>
  )
}

/* ---------- Semaines ---------- */

const NB = 13
function Semaines({ d }: { d: string }) {
  const j = today.value
  const ref = useRef<HTMLDivElement>(null)
  const debut = useMemo(() => addDays(monday(j), -7 * (NB - 1)), [j])
  const page = Math.max(0, Math.floor(diffDays(debut, d) / 7))
  useLayoutEffect(() => { const c = ref.current!; c.scrollTo({ left: page * c.clientWidth, behavior: c.dataset.pret ? 'smooth' : 'auto' }); c.dataset.pret = '1' }, [page])
  return (
    <div class="semaines large" ref={ref}>
      {Array.from({ length: NB }, (_, w) => (
        <div class="semaine" key={w}>
          {JOURS_LETTRE.map((l, i) => {
            const x = addDays(debut, w * 7 + i)
            const futur = x > j
            return (
              <button key={x} disabled={futur} aria-pressed={x === d} aria-label={`${nomJour(x)} ${dateMoyenne(x)}`} onClick={() => { tic(); jourVu.value = x }}>
                <span class="xs">{l}</span>
                <span class="jour"><span class="num">{Number(x.slice(8))}</span>{!futur && <Filet v={Math.min(1, totalLe(x)[0] / cibleLe(x).k)} t={40} e={3} />}</span>
              </button>
            )
          })}
        </div>
      ))}
    </div>
  )
}

/* ---------- Repas ---------- */

function Repas({ s, d }: { s: Slot; d: string }) {
  const l = entrees(d).filter((e) => e.s === s).sort((a, b) => a.at - b.at)
  const t = sum(l.map((e) => e.v))
  const j = today.value
  const p = l.length || d < j ? null : plan.value[d]?.[s]
  const idee = p ? { r: RECIPE[p.r]!, x: p.x, v: dose(RECIPE[p.r]!, p.x).v } : p === undefined && !l.length && d === j && SLOTS.indexOf(s) >= SLOTS.indexOf(slotCourant.value) ? suggestions(s, 0, 1)[0] : undefined
  return (
    <section class="repas">
      <div class="rang entre repas-tete">
        <h2 class="t2">{NOM_SLOT[s]}</h2>
        <span class="rang" style={{ gap: 12 }}>
          {l.length > 0 && <span class="num s gris">{kcal(t[0])} kcal</span>}
          <button class="rond surface" aria-label={`Ajouter : ${NOM_SLOT[s]}`} onClick={() => ouvrir(() => <Recherche lieu={{ d, s }} />)}><Icone n="plus" t={16} /></button>
        </span>
      </div>
      {l.length > 0 ? (
        <div class="liste">{l.map((e) => <Rang key={e.id} e={e} />)}</div>
      ) : idee ? (
        <button class="idee" onClick={(e) => ouvrirPlat(idee.r.id, { x: idee.x, slot: s, de: e.currentTarget, d, change: !!p })}>
          <Assiette r={idee.r.id} t={48} />
          <span class="pousse"><span class="xs gris" style={{ display: 'block' }}>{p ? 'Prévu' : 'Une idée'}</span><span class="ligne-n">{idee.r.n}</span></span>
          <span class="num s gris">{kcal(idee.v[0])} kcal</span>
        </button>
      ) : <p class="s gris" style={{ padding: '0 0 6px' }}>Rien de noté</p>}
    </section>
  )
}

/** Glisser vers la gauche découvre « Supprimer ». */
function Rang({ e }: { e: Entry }) {
  const sous = e.v[1] >= 1 ? `${Math.round(e.v[1])} g de protéines` : e.src === 'libre' ? 'Calories seules' : `${Math.round(e.v[2])} g de glucides`
  return (
    <div class="glisse">
      <button class="ligne" onClick={() => modifierEntree(e)}>
        <Vignette e={e} t={48} />
        <span class="pousse"><span class="ligne-n deux">{e.n}</span><span class="xs gris ligne-s num">{sous}</span></span>
        <span class="num"><b class="fort">{kcal(e.v[0])}</b> <span class="gris s">kcal</span></span>
      </button>
      <button class="suppr" tabIndex={-1} onClick={() => supprimerAvecAnnuler(e.id)}>Supprimer</button>
    </div>
  )
}

/* ---------- Eau ---------- */

const litres = (ml: number) => nf(ml / 1000, 2)
function Eau({ d }: { d: string }) {
  const v = state.value.eau[d] ?? 0
  const c = eauCible(d)
  const n = Math.max(c, v) / 250
  return (
    <div class="carte eau">
      <div class="rang">
        <span class="pousse"><span class="t3" style={{ display: 'block' }}>Eau</span><span class="s gris num"><b class="fort">{litres(v)} L</b> sur {litres(c)} L</span></span>
        <button class="rond" aria-label="Retirer un verre" disabled={v <= 0} onClick={() => { tic(); boire(d, -250) }}><Icone n="minus" t={15} /></button>
        <button class="rond bleu-plein" aria-label="Ajouter un verre" onClick={() => { tic(); boire(d, 250) }}><Icone n="plus" t={15} /></button>
      </div>
      <div class="verres" aria-hidden="true">{Array.from({ length: Math.min(20, n) }, (_, i) => <i key={i} class={i * 250 < v ? 'plein' : ''} />)}</div>
    </div>
  )
}
