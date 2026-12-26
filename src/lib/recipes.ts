import { RECIPES, type Recipe, type Slot } from '../data/recipes'
import { FOOD, mots } from './foods'
import { snap } from './qty'
import { add, clamp, mul, ZERO } from './nutrition'
import type { Item, Tag, Vals } from './types'

export { RECIPES }
export const RECIPE: Record<string, Recipe> = Object.fromEntries(RECIPES.map((r) => [r.id, r]))

export interface Dose { x: number; i: [id: string, grams: number][]; v: Vals }

const cache = new Map<string, Dose>()

/** Recette mise à l'échelle. Les macros viennent des grammes réellement affichés. */
export function dose(r: Recipe, x = 1): Dose {
  x = Math.round(x * 20) / 20
  const k = `${r.id}@${x}`
  let d = cache.get(k)
  if (!d) {
    let v: Vals = ZERO
    const i = r.i.map(([id, g]): [string, number] => {
      const q = snap(id, g * x, r.id.startsWith('moi-'))
      v = add(v, mul(FOOD[id]!.v, q / 100))
      return [id, q]
    })
    cache.set(k, (d = { x, i, v }))
  }
  return d
}

export const MIN_X = 0.6
export const MAX_X = 2

/** Portion qui approche le mieux une cible de calories. */
export function ajuster(r: Recipe, kcal: number): Dose {
  const x0 = clamp(kcal / dose(r).v[0], MIN_X, 1.75)
  let best = dose(r, x0)
  for (const e of [-0.05, 0.05, -0.1, 0.1, -0.15, 0.15]) {
    const d = dose(r, clamp(x0 + e, MIN_X, 1.75))
    if (Math.abs(d.v[0] - kcal) < Math.abs(best.v[0] - kcal) - 4) best = d
  }
  return best
}

const tagsCache = new Map<string, Set<Tag>>()
export function etiquettes(r: Recipe): Set<Tag> {
  let s = tagsCache.get(r.id)
  if (!s) tagsCache.set(r.id, (s = new Set(r.i.flatMap(([id]) => FOOD[id]!.t ?? []))))
  return s
}

export const convient = (r: Recipe, evite: Tag[]) => {
  const t = etiquettes(r)
  return !evite.some((e) => t.has(e))
}

export const vegetarien = (r: Recipe) => convient(r, ['viande', 'poisson', 'mer'])

const textes = new Map<string, { nom: string[]; reste: string[] }>()
const texteDe = (r: Recipe) => {
  let t = textes.get(r.id)
  if (!t) textes.set(r.id, (t = { nom: mots(r.n), reste: [...mots(r.d), ...r.i.flatMap(([id]) => mots(`${FOOD[id]!.n} ${FOOD[id]!.a ?? ''}`))] }))
  return t
}
/** Plats qui répondent à une recherche : d'abord par le nom, puis par les ingrédients. */
export function chercherPlats(q: string, l: Recipe[]): Recipe[] {
  const w = mots(q)
  if (!w.length) return l
  const note = (r: Recipe) => {
    const t = texteDe(r)
    let s = 0
    for (const m of w) {
      const b = t.nom.some((n) => n.startsWith(m)) ? 3 : t.reste.some((n) => n.startsWith(m)) ? 1 : 0
      if (!b) return 0
      s += b
    }
    return s
  }
  return l.map((r) => [note(r), r] as const).filter(([s]) => s).sort((a, b) => b[0] - a[0] || a[1].n.localeCompare(b[1].n, 'fr')).map(([, r]) => r)
}

export const items = (r: Recipe, x: number): Item[] => dose(r, x).i.map(([id, q]) => ({ n: FOOD[id]!.n, q, v: FOOD[id]!.v, a: id }))

/** Famille de la protéine principale, pour varier les propositions. */
const familles: Record<string, string> = {
  poulet: 'volaille', 'poulet-cuit': 'volaille', 'poulet-cuisse': 'volaille', dinde: 'volaille', 'blanc-dinde': 'volaille',
  'boeuf-5': 'boeuf', rumsteck: 'boeuf', bavette: 'boeuf', 'boeuf-braiser': 'boeuf', veau: 'veau', 'agneau-cru': 'agneau',
  porc: 'porc', jambon: 'porc', 'jambon-cru': 'porc', saucisse: 'porc', lardons: 'porc', bacon: 'porc',
  saumon: 'poisson', 'saumon-fume': 'poisson', cabillaud: 'poisson', thon: 'poisson', 'thon-frais': 'poisson', sardines: 'poisson', truite: 'poisson', maquereau: 'poisson',
  crevettes: 'mer', 'crevettes-cuites': 'mer', 'moules-fraiches': 'mer',
  oeuf: 'oeuf', tofu: 'soja', edamame: 'soja', tempeh: 'soja', 'pois-chiches': 'legumineuse', 'pois-casses': 'legumineuse', lentilles: 'legumineuse', 'lentilles-corail': 'legumineuse',
  'haricots-rouges': 'legumineuse', 'haricots-noirs': 'legumineuse', 'haricots-blancs': 'legumineuse',
  skyr: 'laitage', 'yaourt-grec': 'laitage', 'fromage-blanc': 'laitage', cottage: 'laitage', ricotta: 'laitage', whey: 'laitage', lait: 'laitage', yaourt: 'laitage',
  mozzarella: 'fromage', 'mozza-rapee': 'fromage', parmesan: 'fromage', comte: 'fromage', emmental: 'fromage', cheddar: 'fromage', feta: 'fromage', chevre: 'fromage',
}
const famCache = new Map<string, string>()
export function famille(r: Recipe): string {
  let f = famCache.get(r.id)
  if (!f) {
    let best = 0
    f = 'autre'
    for (const [id, g] of r.i) {
      const p = (FOOD[id]!.v[1] * g) / 100
      if (familles[id] && p > best) { best = p; f = familles[id]! }
    }
    famCache.set(r.id, f)
  }
  return f
}

export const NOM_SLOT: Record<Slot, string> = { matin: 'Petit-déjeuner', midi: 'Déjeuner', collation: 'Collation', soir: 'Dîner' }
export const AU_SLOT: Record<Slot, string> = { matin: 'au petit-déjeuner', midi: 'au déjeuner', collation: 'à la collation', soir: 'au dîner' }
export const LE_SLOT: Record<Slot, string> = { matin: 'le petit-déjeuner', midi: 'le déjeuner', collation: 'la collation', soir: 'le dîner' }
export const COURT_SLOT: Record<Slot, string> = { matin: 'Matin', midi: 'Midi', collation: 'Collation', soir: 'Soir' }

export const PRIX = ['', 'Petit budget', 'Budget moyen', 'Plus cher'] as const
