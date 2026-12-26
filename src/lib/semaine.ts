import { composerMenu, type Contexte, type Menu } from './recommend'
import { famille, RECIPE } from './recipes'
import { estFrais, perissable, rayon } from './courses'
import type { Profile, Recipe, Slot, Targets } from './types'

export interface JourVoulu { d: string; cible: Targets; seance: boolean; repas: { slot: Slot; kcal: number }[] }
export interface Voulu {
  profil: Profile
  jours: JourVoulu[]
  favoris: string[]
  masques: string[]
  historique: { r: string; d: string }[]
  tirage: number
  /** le dîner est cuisiné pour deux repas */
  restes?: boolean
  /** plats déjà fixés */
  fixes?: Record<string, Partial<Record<Slot, string>>>
}

/** Coût d'un ingrédient de plus sur la liste. Mesuré : 55 articles au lieu de 67, sans perdre en variété. */
const NEUF = 0.6
const POISSONS = new Set(['poisson', 'mer'])
/** Se réchauffe mal ou se mange tout de suite. */
const PAS_EN_RESTE = new Set(['oeuf'])

/**
 * Compose plusieurs jours d'un coup : chaque jour tombe sur ses calories, les déjeuners et
 * dîners ne se répètent pas, les petits-déjeuners tournent sur trois, et les plats partagent
 * leurs ingrédients frais pour raccourcir la liste de courses.
 */
export function composerSemaine(v: Voulu): Record<string, Menu> {
  const plan: Record<string, Menu> = {}
  const fois = new Map<string, number>()
  const choisis: Record<Slot, Set<string>> = { matin: new Set(), midi: new Set(), collation: new Set(), soir: new Set() }
  const familles = new Map<string, number>()
  const panier = new Set<string>()
  const tours = v.jours.length <= 3 ? 2 : 3
  let historique = v.historique

  v.jours.forEach((j, i) => {
    const veille = v.jours[i - 1]
    const plus = (r: Recipe, slot: Slot) => {
      let s = 0
      const n = fois.get(r.id) ?? 0
      const fam = famille(r)
      if (slot === 'midi' || slot === 'soir') {
        s -= n * 6
        const f = familles.get(fam) ?? 0
        s -= f * (fam === 'boeuf' || fam === 'porc' ? 0.7 : 0.3)
        // deux fois du poisson et deux fois des légumes secs dans la semaine
        if ((POISSONS.has(fam) || fam === 'legumineuse') && f < 2) s += 0.5
        // le frais se cuisine en début de semaine
        if (r.i.some(([id]) => estFrais(id))) s -= Math.max(0, i - (POISSONS.has(fam) ? 2 : 4)) * (POISSONS.has(fam) ? 0.6 : 0.3)
      } else {
        if (choisis[slot].size >= tours) s += choisis[slot].has(r.id) ? 3 : -3
        if (veille && plan[veille.d]?.[slot]?.r === r.id) s -= 12
      }
      // chaque ingrédient de plus rallonge la liste, surtout s'il s'abîme une fois entamé
      for (const [id] of r.i) if (!panier.has(id) && rayon(id) !== 'À vérifier chez toi') s -= NEUF * (perissable(id) ? 1.25 : 1)
      return s
    }
    const fixe: Partial<Record<Slot, string>> = { ...v.fixes?.[j.d] }
    const reste = v.restes && veille ? RECIPE[plan[veille.d]?.soir?.r ?? ''] : undefined
    if (reste && !fixe.midi && reste.s.includes('midi') && !PAS_EN_RESTE.has(famille(reste))) fixe.midi = reste.id

    const k = j.repas.reduce((a, r) => a + r.kcal, 0)
    const f = Math.min(1, k / Math.max(1, j.cible.k))
    const base: Omit<Contexte, 'slot' | 'kcal'> = {
      profil: v.profil, date: j.d, cible: j.cible, seance: j.seance, favoris: v.favoris, masques: v.masques, historique, plus,
      reste: { k, p: j.cible.p * f, g: j.cible.g * f, l: j.cible.l * f },
    }
    const m = composerMenu(base, j.repas, v.tirage, fixe)
    plan[j.d] = m
    for (const [s, e] of Object.entries(m) as [Slot, { r: string }][]) {
      const r = RECIPE[e.r]!
      fois.set(r.id, (fois.get(r.id) ?? 0) + 1)
      choisis[s].add(r.id)
      if (s === 'midi' || s === 'soir') familles.set(famille(r), (familles.get(famille(r)) ?? 0) + 1)
      for (const [id] of r.i) panier.add(id)
    }
    historique = [...Object.values(m).map((e) => ({ r: e!.r, d: j.d })), ...historique]
  })
  return plan
}
