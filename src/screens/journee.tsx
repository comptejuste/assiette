import { useMemo, useRef } from 'preact/hooks'
import { SLOTS } from '../lib/nutrition'
import { dose, NOM_SLOT, RECIPE } from '../lib/recipes'
import { totalMenu } from '../lib/recommend'
import { dateRelative } from '../lib/dates'
import { kcal } from '../lib/qty'
import { ajouterPlat, cibleLe, cleIdees, menuDe, plan, planifier, refaireJour, retirer, state, today, totalLe } from '../lib/store'
import { dire, fermer, onglet, ouvrir, tic } from '../ui/nav'
import { Feuille } from '../ui/sheet'
import { Assiette, Vide } from '../ui/bits'
import { Icone } from '../ui/icons'
import { ouvrirPlat } from './fiche'
import { choisirPlat, leRepas } from './choix'
import { allerCourses } from './jour'

/** Les repas d'un jour, d'un seul tenant : les changer, les noter, les acheter. */
export const ouvrirJournee = (d: string) => ouvrir(() => <Journee d={d} />)

function Journee({ d }: { d: string }) {
  const auj = d === today.value
  const jour = plan.value[d]
  const m = useMemo(() => menuDe(d), [d, cleIdees.value, state.value.menus])
  const l = SLOTS.filter((s) => m[s])
  const lignes = SLOTS.filter((s) => m[s] || jour?.[s] === null)
  const t = totalMenu(m)
  const deja = totalLe(d)
  const c = cibleLe(d)
  const tirage = useRef(Math.floor(Math.random() * 1e6))

  return (
    <Feuille titre={auj ? 'Ta journée' : dateRelative(d, today.value)}
      droite={<button class="rond" aria-label="Tout changer" onClick={() => { tic(); refaireJour(d, ++tirage.current) }}><Icone n="shuffle" t={20} /></button>}
      pied={
        <div class="rang">
          {auj && l.length > 0 && <button class="btn pousse" onClick={() => {
            const e = l.map((s) => ajouterPlat(m[s]!.r, m[s]!.x, s, d))
            tic(); fermer(); onglet.value = 'journal'
            dire('Journée ajoutée au journal', { n: 'Annuler', f: () => e.forEach((x) => retirer(x.id)) })
          }}>Tout noter</button>}
          <button class={`btn pousse${auj ? ' doux' : ''}`} onClick={() => {
            tic()
            if (!jour) { planifier(d, m); dire('Journée ajoutée à ta semaine') }
            allerCourses()
          }}><Icone n="basket" t={20} />Courses</button>
        </div>
      }>
      <p class="s gris equi" style={{ marginBottom: 10 }}>
        {deja[0] > 0 ? 'Avec ce que tu as déjà mangé, tu arrives à ' : 'Tu arrives à '}
        <b class="fort num">{kcal(deja[0] + t[0])} kcal</b> et <b class="fort num">{Math.round(deja[1] + t[1])} g</b> de protéines, pour un objectif de {kcal(c.k)} kcal et {c.p} g.
      </p>
      <ul>
        {lignes.map((s) => {
          const e = m[s]
          const r = e && RECIPE[e.r]!
          const v = r ? dose(r, e.x).v : null
          return (
            <li key={s} class="rang">
              {r && v ? (
                <button class="plat-l" onClick={(ev) => ouvrirPlat(r.id, { x: e.x, slot: s, de: ev.currentTarget, d, change: true })}>
                  <Assiette r={r.id} t={82} key={r.id} />
                  <span class="pousse"><span class="xs gris">{NOM_SLOT[s]}</span><span class="t3">{r.n}</span><span class="s gris num">{kcal(v[0])} kcal, {Math.round(v[1])} g de protéines</span></span>
                </button>
              ) : (
                <span class="plat-l"><Vide t={82} /><span class="pousse"><span class="xs gris">{NOM_SLOT[s]}</span><span class="t3">Tu manges ailleurs</span></span></span>
              )}
              <button class="rond" aria-label={`Changer ${leRepas(s, d)}`} onClick={() => { tic(); choisirPlat(d, s) }}><Icone n="arrowsClockwise" t={19} /></button>
            </li>
          )
        })}
      </ul>
    </Feuille>
  )
}
