import { FOOD } from './foods'
import { RECIPES } from '../data/recipes'

/** Ce qu'on suppose toujours présent dans une cuisine. */
export const DE_BASE = new Set(['huile-olive', 'huile-colza', 'vinaigre', 'balsamique', 'moutarde', 'cannelle', 'paprika', 'cumin', 'curry', 'curcuma', 'ail', 'farine', 'maizena', 'sucre', 'thym', 'origan', 'piment', 'muscade', 'bouillon'])

export const nomCourt = (id: string) => FOOD[id]!.n.replace(/ (crue?s?|sèches?|secs?)( décortiquées)?$/, '')

/** Ingrédients des plats, du plus utilisé au plus rare. */
export const ingredients: { id: string; n: number }[] = (() => {
  const c = new Map<string, number>()
  for (const r of RECIPES) for (const [id] of r.i) if (!DE_BASE.has(id)) c.set(id, (c.get(id) ?? 0) + 1)
  return [...c].map(([id, n]) => ({ id, n })).sort((a, b) => b.n - a.n)
})()
