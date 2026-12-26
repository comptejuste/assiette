/** Recettes ajoutées par la personne. Une fois inscrites, elles servent partout comme les autres plats. */
import { RECIPES, type Recipe } from '../data/recipes'
import { FOOD, norm } from './foods'
import { lirePhoto } from './db'
import { RECIPE } from './recipes'
import type { RecetteLue } from '../../netlify/lib/recette'
import type { Food, Perso, Vals } from './types'

export const estPerso = (r: string) => r.startsWith('moi-')

const persos = new Map<string, Perso>()
export const perso = (r: string): Perso | undefined => persos.get(r)

/** Met à jour les plats connus. Un plat retiré sort des idées, mais les écrans ouverts peuvent encore le lire. */
export function inscrire(l: readonly Perso[]) {
  for (let i = RECIPES.length - 1; i >= 0; i--) if (estPerso(RECIPES[i]!.id)) RECIPES.splice(i, 1)
  for (const p of l) {
    for (const f of p.f) FOOD[f.id] ??= f
    RECIPES.push(p.r)
    RECIPE[p.r.id] = p.r
    persos.set(p.r.id, p)
  }
}

const vals = (v: unknown): v is Vals => Array.isArray(v) && v.length === 5 && v.every((n) => typeof n === 'number' && Number.isFinite(n))
const chaine = (x: unknown): x is string => typeof x === 'string'

/** Une recette venue d'une sauvegarde doit être complète, sinon elle casserait les écrans qui l'affichent. */
export function persoValide(x: unknown): x is Perso {
  const p = x as Perso
  if (!p || typeof p !== 'object' || !p.r || !Array.isArray(p.f)) return false
  const { r } = p
  const f = new Set(p.f.filter((a) => a && chaine(a.id) && a.id.startsWith('ing-') && chaine(a.n) && vals(a.v) && chaine(a.c) && Array.isArray(a.u)).map((a) => a.id))
  return f.size === p.f.length && chaine(r.id) && estPerso(r.id) && chaine(r.n) && chaine(r.d) && Array.isArray(r.s) && r.s.length > 0 && r.t > 0 && [1, 2, 3].includes(r.b)
    && Array.isArray(r.e) && r.e.length > 0 && r.e.every(chaine) && Array.isArray(r.i) && r.i.length > 0
    && r.i.every((i) => Array.isArray(i) && chaine(i[0]) && (f.has(i[0]) || (!i[0].startsWith('ing-') && Object.hasOwn(FOOD, i[0]))) && i[1] > 0)
    && (p.url === undefined || /^https:\/\//.test(p.url))
}

/** Réponse du serveur, rangée comme les recettes de l'app : une part, et des aliments connus ou créés au passage. */
export function versPerso(l: RecetteLue & { source?: { ou: Perso['ou']; url: string; auteur: string } | null }, id: string): Perso {
  const f: Food[] = []
  const i = l.i.map((x): [string, number] => {
    if (x.id && FOOD[x.id]) return [x.id, x.q]
    const a = `ing-${norm(x.n).replace(/[ %]+/g, '-')}`
    // le même aliment dans deux recettes ne fait qu'une ligne sur la liste de courses
    f.push(FOOD[a] ?? { id: a, n: x.n, v: x.v, c: x.c, t: x.t, u: [] })
    return [a, x.q]
  })
  const r: Recipe = { id: `moi-${id}`, n: l.n, d: l.d, s: l.s, t: l.t, b: l.b, i, e: l.e, ...(l.x && { x: l.x }) }
  return { r, f, n: l.portions, ...(l.source && { url: l.source.url, ou: l.source.ou, auteur: l.source.auteur }), ...(l.remarque && { note: l.remarque }), ...(l.partielle && { partielle: true }) }
}

const images = new Map<string, Promise<string | undefined>>()
/** Image d'une recette ajoutée, lue une seule fois sur le téléphone. */
export function imagePerso(r: string): Promise<string | undefined> {
  const cle = persos.get(r)?.photo
  if (!cle) return Promise.resolve(undefined)
  let p = images.get(cle)
  if (!p) images.set(cle, (p = lirePhoto(cle).then((b) => (b ? URL.createObjectURL(b) : undefined))))
  return p
}
