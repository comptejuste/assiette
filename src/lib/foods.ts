import data from '../data/foods.json'
import type { Food, Tag, Vals } from './types'
import { mul } from './nutrition'

export const FOODS = data as unknown as Food[]
export const FOOD: Record<string, Food> = Object.fromEntries(FOODS.map((f) => [f.id, f]))

export const norm = (s: string) =>
  s.toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9% ]+/g, ' ').replace(/\s+/g, ' ').trim()

const stem = (w: string) => (w.length > 3 ? w.replace(/(aux|eaux)$/, 'al').replace(/[sx]$/, '') : w)
const VIDES = new Set(['de', 'du', 'des', 'la', 'le', 'les', 'l', 'd', 'a', 'au', 'aux', 'et', 'en', 'un', 'une', 'avec'])
export const mots = (s: string) => norm(s).split(' ').filter((w) => w && !VIDES.has(w)).map(stem)

const index = new Map<string, { nom: string[]; alias: string[] }>()
const cle = (f: Food) => {
  let e = index.get(f.id)
  if (!e) index.set(f.id, (e = { nom: mots(f.n + ' ' + (f.m ?? '')), alias: mots(f.a ?? '') }))
  return e
}

/** Aliments les plus courants, proposés en premier à égalité. */
const COURANTS = new Set(['lait', 'baguette', 'pain-complet', 'poulet-cuit', 'pates-cuites', 'riz-cuit', 'oeuf', 'yaourt', 'thon', 'fromage-blanc', 'skyr', 'pdt-vapeur', 'chocolat-noir', 'sauce-tomate', 'emmental', 'steak-cuit', 'huile-olive', 'beurre', 'salade', 'cereales-choco', 'jus-orange', 'creme'])

/** Recherche tolérante : accents, pluriels, mots dans le désordre, début de mot. */
export function chercher(q: string, extra: Food[] = [], recents: string[] = [], max = 40): Food[] {
  const w = mots(q)
  if (!w.length) return []
  const out: [number, Food][] = []
  for (const f of [...extra, ...FOODS]) {
    const e = cle(f)
    let s = 0
    for (const m of w) {
      let b = 0
      e.nom.forEach((n, i) => {
        const p = i === 0 ? 1.4 : 1
        if (n === m) b = Math.max(b, 10 * p)
        else if (n.startsWith(m)) b = Math.max(b, (6 + (3 * m.length) / n.length) * p)
        else if (m.length > 3 && n.includes(m)) b = Math.max(b, 3)
      })
      for (const n of e.alias) {
        if (n === m) b = Math.max(b, 7)
        else if (n.startsWith(m)) b = Math.max(b, 4)
      }
      if (!b) { s = 0; break }
      s += b
    }
    if (!s) continue
    s -= e.nom.length * 0.35
    if (recents.includes(f.id)) s += 4
    if (COURANTS.has(f.id)) s += 2.5
    // on mange rarement des féculents crus : la version cuite passe devant
    if (/\b(cru|crue|sec|seche|seches|secs)\b/.test(norm(f.n))) s -= 3
    // « riz » cherche d'abord du riz, pas un plat qui commence par riz
    if (w.length === 1 && f.c === 'plat') s -= 1
    out.push([s, f])
  }
  return out.sort((a, b) => b[0] - a[0] || a[1].n.length - b[1].n.length).slice(0, max).map((x) => x[1])
}

export const valsPour = (f: Food, grams: number): Vals => mul(f.v, grams / 100)

/** Régimes proposés dans le profil, traduits en étiquettes à éviter. */
export const REGIMES: { id: string; n: string; t: Tag[] }[] = [
  { id: 'porc', n: 'Sans porc', t: ['porc'] },
  { id: 'vege', n: 'Végétarien', t: ['viande', 'porc', 'poisson', 'mer'] },
  { id: 'vegan', n: 'Végétalien', t: ['viande', 'porc', 'poisson', 'mer', 'lait', 'oeuf'] },
]

export const EVITER: { t: Tag; n: string }[] = [
  { t: 'viande', n: 'Viande' }, { t: 'porc', n: 'Porc' }, { t: 'poisson', n: 'Poisson' }, { t: 'mer', n: 'Fruits de mer' },
  { t: 'oeuf', n: 'Œufs' }, { t: 'lait', n: 'Lait' }, { t: 'gluten', n: 'Gluten' }, { t: 'noix', n: 'Fruits à coque' },
  { t: 'arachide', n: 'Arachide' }, { t: 'soja', n: 'Soja' }, { t: 'sesame', n: 'Sésame' },
]
