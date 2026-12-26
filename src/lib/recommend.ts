import type { Profile, Recipe, Slot, Targets, Vals } from './types'
import { ajuster, AU_SLOT, convient, dose, famille, RECIPE, RECIPES, type Dose } from './recipes'
import { autourSeance, SLOTS } from './nutrition'
import { diffDays, month, weekday } from './dates'

export interface Contexte {
  profil: Profile
  date: string
  slot: Slot
  /** calories visées pour ce repas */
  kcal: number
  /** ce qu'il reste à manger dans la journée */
  reste: Targets
  cible: Targets
  seance: boolean
  favoris: string[]
  masques: string[]
  /** plats déjà notés : identifiant et date, du plus récent au plus ancien */
  historique: { r: string; d: string }[]
  /** change le tirage */
  tirage?: number
  /** préférence ajoutée par l'appelant, par exemple pour varier sur la semaine */
  plus?: (r: Recipe, slot: Slot) => number
}

export interface Suggestion extends Dose { r: Recipe; score: number; raison: string }

/** Pseudo-hasard stable entre 0 et 1. */
export function alea(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  h ^= h >>> 15
  h = Math.imul(h, 2246822507)
  h ^= h >>> 13
  return ((h >>> 0) % 100_000) / 100_000
}

export const deSaison = (r: Recipe, m: number): boolean | null => {
  if (!r.m) return null
  const [a, b] = r.m
  return a <= b ? m >= a && m <= b : m >= a || m <= b
}

export function noter(r: Recipe, c: Contexte): Suggestion {
  const d = ajuster(r, c.kcal)
  const [k, p, g, l] = d.v
  const o = c.profil.objectif
  let s = 0

  // calories
  s += 3 * (1 - Math.min(1, Math.abs(k - c.kcal) / c.kcal / 0.35))
  s -= Math.abs(d.x - 1) * 0.5

  // protéines : la part que ce repas devrait apporter
  const partP = c.reste.k > 200 ? c.reste.p / c.reste.k : c.cible.p / c.cible.k
  const pVise = Math.max(8, c.kcal * Math.min(0.11, partP))
  s += (o === 'perdre' || o === 'muscle' ? 2.6 : 1.8) * Math.min(1.1, p / pVise)

  // lipides : pénalité si le plat en fournit nettement plus que la cible du jour
  const partL = (l * 9) / k
  const cibleL = (c.cible.l * 9) / c.cible.k
  s -= Math.max(0, partL - cibleL * 1.35) * 3

  // séance
  const { avant, apres } = autourSeance(c.profil.moment)
  const av = c.seance && c.slot === avant
  const ap = c.seance && c.slot === apres
  if (av) s += (r.k?.includes('avant') ? 1.2 : 0) + Math.min(0.6, (g * 4) / k) - (partL > 0.42 ? 0.8 : 0)
  if (ap) s += (r.k?.includes('apres') ? 1.2 : 0) + Math.min(0.5, p / 80)
  if (o === 'perf') s += ((g * 4) / k) * 0.8

  // goûts et variété
  const fav = c.favoris.includes(r.id)
  if (fav) s += 0.7
  let vu = Infinity
  for (const h of c.historique) if (h.r === r.id) vu = Math.min(vu, Math.abs(diffDays(h.d, c.date)))
  if (vu < 8) s -= [3, 2.6, 1.8, 1.3, 0.9, 0.6, 0.4, 0.3][vu]!
  const dernier = c.historique[0]
  if (dernier && RECIPE[dernier.r] && diffDays(dernier.d, c.date) <= 1 && famille(RECIPE[dernier.r]!) === famille(r)) s -= 0.45

  // saison, temps
  const saison = deSaison(r, month(c.date))
  if (saison === true) s += 0.45
  if (saison === false) s -= 1.5
  if (c.slot === 'midi' && r.t <= 20) s += 0.25
  // les longs mijotés, plutôt le week-end
  if (r.t >= 60) s -= weekday(c.date) >= 5 ? 0.2 : 1.6
  if (r.s[0] === c.slot || (c.slot === 'soir' && r.s.includes('soir'))) s += 0.3

  s += alea(`${c.date}${c.slot}${r.id}${c.tirage ?? 0}`) * 1.1
  s += c.plus?.(r, c.slot) ?? 0

  return { ...d, r, score: s, raison: raison(r, d, c, { av, ap, fav, saison, vu }) }
}

function raison(r: Recipe, d: Dose, c: Contexte, f: { av: boolean; ap: boolean; fav: boolean; saison: boolean | null; vu: number }): string {
  const [k, p, g] = d.v
  const part = Math.round((p / c.cible.p) * 100)
  if (f.ap && p >= 18) return `Après ta séance : ${Math.round(p)} g de protéines pour récupérer`
  if (f.av && (g * 4) / k > 0.4) return `Avant ta séance : ${Math.round(g)} g de glucides pour l’énergie`
  if (r.t <= 10 && c.slot !== 'collation') return `Prêt en ${r.t} minutes`
  if (part >= 30 || (c.slot === 'collation' && part >= 12)) return `${part} % de tes protéines du jour`
  if (f.fav) return 'Un de tes favoris'
  if (f.saison) return 'De saison en ce moment'
  if (d.v[4] >= 12) return `${Math.round(d.v[4])} g de fibres, ça cale longtemps`
  if (r.b === 1) return 'Petit budget, bon équilibre'
  if (Math.abs(k - c.kcal) / c.kcal < 0.06) return `Pile ce qu’il te faut ${AU_SLOT[c.slot]}`
  return `${part} % de tes protéines du jour`
}

const candidats = (c: Contexte) => RECIPES.filter((r) => r.s.includes(c.slot) && !c.masques.includes(r.id) && convient(r, c.profil.evite))

/** Classement varié : on évite deux plats de la même famille à la suite. */
export function recommander(c: Contexte, n = 8): Suggestion[] {
  const l = candidats(c).map((r) => noter(r, c)).sort((a, b) => b.score - a.score)
  const out: Suggestion[] = []
  while (out.length < n && l.length) {
    let bi = 0
    let bs = -Infinity
    l.forEach((x, i) => {
      const fam = famille(x.r)
      const pen = out.reduce((a, y, j) => a + (famille(y.r) === fam ? 1.1 / (out.length - j) : 0), 0)
      if (x.score - pen > bs) { bs = x.score - pen; bi = i }
    })
    out.push(l.splice(bi, 1)[0]!)
  }
  return out
}

export type Menu = Partial<Record<Slot, { r: string; x: number }>>

/** Compose les repas restants pour tomber juste sur les calories et les protéines. `fixe` : plats déjà choisis. */
export function composerMenu(base: Omit<Contexte, 'slot' | 'kcal'>, repas: { slot: Slot; kcal: number }[], tirage: number, fixe: Partial<Record<Slot, string>> = {}): Menu {
  const listes = repas.map(({ slot, kcal }) => {
    const c: Contexte = { ...base, slot, kcal, tirage }
    const f = RECIPE[fixe[slot] ?? '']
    return f ? [noter(f, c)] : recommander(c, 9)
  })
  if (!listes.length || listes.some((l) => !l.length)) return {}
  const vise = base.reste
  let best: Suggestion[] = []
  let bestC = Infinity
  const choix: Suggestion[] = []
  const essai = (i: number) => {
    if (i === listes.length) {
      const t = [0, 1, 2, 3].map((j) => choix.reduce((a, x) => a + x.v[j]!, 0))
      let cout = (Math.abs(t[0]! - vise.k) / vise.k) * 14
      cout += (Math.max(0, vise.p - t[1]!) / vise.p) * 10 + (Math.max(0, t[1]! - vise.p * 1.35) / vise.p) * 3
      cout += (Math.max(0, t[3]! - vise.l * 1.15) / Math.max(20, vise.l)) * 5
      for (let a = 0; a < choix.length; a++) {
        cout -= choix[a]!.score * 0.22
        for (let b = a + 1; b < choix.length; b++) {
          if (choix[a]!.r.id === choix[b]!.r.id) cout += 50
          else if (famille(choix[a]!.r) === famille(choix[b]!.r)) cout += famille(choix[a]!.r) === 'laitage' ? 0.5 : 1.4
        }
      }
      if (cout < bestC) { bestC = cout; best = [...choix] }
      return
    }
    for (const x of listes[i]!) { choix.push(x); essai(i + 1); choix.pop() }
  }
  essai(0)
  // dernier réglage : même correction de portion partout pour coller au total
  const t = best.reduce((a, x) => a + x.v[0], 0)
  const f = t ? vise.k / t : 1
  const menu: Menu = {}
  best.forEach((x, i) => {
    const y = f > 0.85 && f < 1.2 ? dose(x.r, Math.min(1.9, Math.max(0.6, x.x * f))) : x
    menu[repas[i]!.slot] = { r: x.r.id, x: y.x }
  })
  return menu
}

export const totalMenu = (m: Menu): Vals =>
  SLOTS.reduce<Vals>((a, s) => {
    const e = m[s]
    if (!e || !RECIPE[e.r]) return a
    const v = dose(RECIPE[e.r]!, e.x).v
    return [a[0] + v[0], a[1] + v[1], a[2] + v[2], a[3] + v[3], a[4] + v[4]]
  }, [0, 0, 0, 0, 0])

/** Plats faisables avec une liste d'aliments : part des ingrédients importants déjà là. */
export function avecIngredients(ids: Set<string>, evite: Profile['evite'], placard: Set<string>): { r: Recipe; ok: number; manque: string[] }[] {
  return RECIPES.filter((r) => convient(r, evite))
    .map((r) => {
      const util = r.i.filter(([id]) => !placard.has(id))
      const manque = util.filter(([id]) => !ids.has(id)).map(([id]) => id)
      return { r, ok: util.length ? (util.length - manque.length) / util.length : 0, manque }
    })
    .filter((x) => x.ok >= 0.34)
    .sort((a, b) => b.ok - a.ok || a.manque.length - b.manque.length)
}
