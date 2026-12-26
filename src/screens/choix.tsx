import { useMemo, useState } from 'preact/hooks'
import type { Slot } from '../lib/types'
import { ajuster, chercherPlats, convient, LE_SLOT, NOM_SLOT, RECIPE, RECIPES } from '../lib/recipes'
import { addDays, nomJour } from '../lib/dates'
import { duree, kcal } from '../lib/qty'
import { fixerPlat, kcalPour, menuDe, plan, profil, remplacants, state, today } from '../lib/store'
import { dire, fermer, ouvrir, tic } from '../ui/nav'
import { Feuille } from '../ui/sheet'
import { Assiette } from '../ui/bits'
import { Icone } from '../ui/icons'

/** « le dîner », « le dîner de demain », « le dîner de jeudi ». */
export function leRepas(s: Slot, d: string) {
  const j = today.value
  return LE_SLOT[s] + (d === j ? '' : d === addDays(j, 1) ? ' de demain' : ` de ${nomJour(d)}`)
}

/** Propose d'autres plats pour un repas. `vues` : nombre de vues à fermer une fois le choix fait. */
export const choisirPlat = (d: string, s: Slot, vues = 1) => ouvrir(() => <Choix d={d} s={s} vues={vues} />)

function Choix({ d, s, vues }: { d: string; s: Slot; vues: number }) {
  const [q, setQ] = useState('')
  const [tirage, setTirage] = useState(0)
  const prevu = !!plan.value[d] && s in plan.value[d]!
  const actuel = useMemo(() => (prevu ? plan.value[d]![s] : menuDe(d)[s]) ?? null, [])
  const l = useMemo(() => {
    if (!q.trim()) return remplacants(d, s, 13, tirage).filter((x) => x.r.id !== actuel?.r).slice(0, 12)
    const k = kcalPour(s, d)
    const p = profil.value!
    return chercherPlats(q, RECIPES.filter((r) => convient(r, p.evite) && !state.value.masques.includes(r.id) && r.id !== actuel?.r)).slice(0, 30).map((r) => ({ r, ...ajuster(r, k) }))
  }, [q, tirage])

  const prendre = (e: { r: string; x: number } | null) => {
    const avant = actuel
    fixerPlat(d, s, e)
    tic()
    fermer(vues)
    dire(e ? `${RECIPE[e.r]!.n}, c’est noté` : `Rien de prévu pour ${leRepas(s, d)}`, { n: 'Annuler', f: () => fixerPlat(d, s, avant) })
  }

  return (
    <Feuille titre={`Changer ${leRepas(s, d)}`} haute
      droite={!q && <button class="rond" aria-label="Voir d’autres plats" onClick={() => { tic(); setTirage(tirage + 1) }}><Icone n="shuffle" t={20} /></button>}
      tete={
        <div class="g" style={{ flex: 'none', paddingBottom: 12 }}>
          <label class="champ"><Icone n="magnifier" t={20} /><input type="search" value={q} onInput={(e) => setQ(e.currentTarget.value)} placeholder="Un plat, un ingrédient" enterkeyhint="search" aria-label="Chercher un plat" onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />{q && <button class="rond" style={{ background: 'none' }} aria-label="Effacer" onClick={() => setQ('')}><Icone n="x" t={14} /></button>}</label>
        </div>
      }
      pied={prevu && actuel && !q ? <button class="btn doux plein" onClick={() => prendre(null)}>Je mange ailleurs</button> : undefined}>
      {!l.length && <p class="vide-etat gris equi">Rien ne correspond. Essaie un autre mot.</p>}
      <ul class="grille-plats">
        {l.map((e) => (
          <li key={e.r.id}>
            <button class="touche" onClick={() => prendre({ r: e.r.id, x: e.x })}>
              <Assiette r={e.r.id} t={128} />
              <span class="t3">{e.r.n}</span>
              <span class="xs gris num">{kcal(e.v[0])} kcal, {Math.round(e.v[1])} g prot.</span>
              <span class="xs gris num">{duree(e.r.t)}{e.r.s.includes(s) ? '' : `, plutôt ${NOM_SLOT[e.r.s[0]!].toLowerCase()}`}</span>
            </button>
          </li>
        ))}
      </ul>
    </Feuille>
  )
}
