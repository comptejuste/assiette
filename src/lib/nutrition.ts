import type { Moment, Profile, Quotidien, Slot, Sport, Targets, Vals, Weight } from './types'
import { addDays, diffDays, weekday } from './dates'

export const SLOTS: Slot[] = ['matin', 'midi', 'collation', 'soir']

export const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x))
export const round = (x: number, step = 1) => Math.round(x / step) * step

export const ZERO: Vals = [0, 0, 0, 0, 0]
export const add = (a: Vals, b: Vals): Vals => [a[0] + b[0], a[1] + b[1], a[2] + b[2], a[3] + b[3], a[4] + b[4]]
export const mul = (a: Vals, x: number): Vals => [a[0] * x, a[1] * x, a[2] * x, a[3] * x, a[4] * x]
export const sum = (l: Vals[]): Vals => l.reduce(add, ZERO)

/** Années pleines écoulées depuis la saisie, ajoutées à l'âge saisi. */
export function ageAt(p: Pick<Profile, 'age' | 'ageLe'>, today: string): number {
  return p.age + Math.max(0, Math.floor(diffDays(p.ageLe, today) / 365.25))
}

/* ---------- IMC ---------- */

export const imc = (kg: number, cm: number) => kg / (cm / 100) ** 2

/** Seuils pédiatriques IOTF (Cole 2000 et 2007) à l'âge exact : maigreur, surpoids, obésité. */
const IOTF: Record<'h' | 'f', Record<number, [number, number, number]>> = {
  h: { 13: [15.84, 21.91, 26.84], 14: [16.41, 22.62, 27.63], 15: [16.98, 23.29, 28.3], 16: [17.54, 23.9, 28.88], 17: [18.05, 24.46, 29.41] },
  f: { 13: [16.26, 22.58, 27.76], 14: [16.88, 23.34, 28.57], 15: [17.45, 23.94, 29.11], 16: [17.91, 24.37, 29.43], 17: [18.25, 24.7, 29.69] },
}

export interface Zones { bas: number; haut: number; tresHaut: number; mineur: boolean }

export function zonesImc(sexe: 'h' | 'f', age: number): Zones {
  if (age >= 18) return { bas: 18.5, haut: 25, tresHaut: 30, mineur: false }
  const [bas, haut, tresHaut] = IOTF[sexe][clamp(age, 13, 17)]!
  return { bas, haut, tresHaut, mineur: true }
}

export type ZoneImc = 'bas' | 'normal' | 'haut' | 'tresHaut'

export function zoneImc(v: number, z: Zones): ZoneImc {
  return v < z.bas ? 'bas' : v < z.haut ? 'normal' : v < z.tresHaut ? 'haut' : 'tresHaut'
}

export const NOM_ZONE: Record<ZoneImc, string> = {
  bas: 'Sous la normale',
  normal: 'Dans la normale',
  haut: 'Au-dessus de la normale',
  tresHaut: 'Bien au-dessus de la normale',
}

/* ---------- Dépense ---------- */

/** Métabolisme de base : Mifflin-St Jeor chez l'adulte, Schofield de 10 à 17 ans. */
export function metabolisme(sexe: 'h' | 'f', kg: number, cm: number, age: number): number {
  if (age < 18) return sexe === 'h' ? 17.686 * kg + 658.2 : 13.384 * kg + 692.6
  return 10 * kg + 6.25 * cm - 5 * age + (sexe === 'h' ? 5 : -161)
}

const NAP: Record<Quotidien, number> = { assis: 1.35, debout: 1.5, physique: 1.7 }

/** Équivalents métaboliques nets (au-dessus du repos), pauses comprises. */
export const MET: Record<Sport, number> = {
  muscu: 4, course: 8, velo: 6, natation: 6, collectif: 6.5, combat: 7, hiit: 7, marche: 2.8, yoga: 1.8, autre: 4.5,
}

export const kcalSeance = (sport: Sport, minutes: number, kg: number) => MET[sport] * kg * (minutes / 60)

/* ---------- Cibles ---------- */

export interface Besoins {
  age: number
  kg: number
  base: number
  quotidien: number
  /** dépense d'une séance */
  seance: number
  /** moyenne par jour sur la semaine */
  sport: number
  depense: number
  /** écart lié à l'objectif, négatif pour une perte */
  ajust: number
  /** objectif réellement appliqué après les garde-fous */
  applique: Profile['objectif']
  /** explication d'un garde-fou, le cas échéant */
  alerte: 'imc-bas' | 'mineur' | 'mineur-doux' | 'plancher' | null
  /** kg par semaine attendus */
  rythmeKg: number
  moyenne: Targets
}

const PERTE = { 1: 0.0025, 2: 0.005, 3: 0.0075 } as const
const PRISE = { 1: 0.05, 2: 0.09, 3: 0.13 } as const
const PROT = { perdre: 2, muscle: 1.8, perf: 1.6, forme: 1.4 } as const

export function besoins(p: Profile, kg: number, today: string): Besoins {
  const age = ageAt(p, today)
  const mineur = age < 18
  const base = metabolisme(p.sexe, kg, p.taille, age)
  const quotidien = base * (NAP[p.quotidien] + (mineur ? 0.05 : 0) - 1)
  const seance = kcalSeance(p.sport, p.duree, kg)
  const sport = (seance * p.jours.length) / 7
  const depense = base + quotidien + sport

  const z = zonesImc(p.sexe, age)
  const zone = zoneImc(imc(kg, p.taille), z)
  let applique = p.objectif
  let alerte: Besoins['alerte'] = null
  let ajust = 0

  if (p.objectif === 'perdre') {
    if (zone === 'bas') {
      applique = 'forme'
      alerte = 'imc-bas'
    } else if (mineur && zone === 'normal') {
      applique = 'forme'
      alerte = 'mineur'
    } else if (mineur) {
      // en croissance : déficit symbolique, jamais plus
      ajust = -depense * 0.06
      alerte = 'mineur-doux'
    } else {
      ajust = -Math.min((PERTE[p.rythme] * kg * 7700) / 7, depense * 0.25)
      const plancher = Math.max(base, p.sexe === 'h' ? 1500 : 1200)
      if (depense + ajust < plancher) {
        ajust = Math.min(0, plancher - depense)
        alerte = 'plancher'
      }
    }
  } else if (p.objectif === 'muscle') {
    ajust = clamp(depense * PRISE[mineur ? 1 : p.rythme], 120, 480)
  }

  const k = round(depense + ajust, 10)
  return {
    age, kg, base, quotidien, seance, sport, depense, ajust, applique, alerte,
    rythmeKg: (ajust * 7) / 7700,
    moyenne: p.cibles ?? macros(k, p, kg, applique, mineur),
  }
}

/** Poids de référence pour les protéines : corrigé au-dessus d'un IMC de 30. */
const poidsRef = (kg: number, cm: number) => {
  const max = 30 * (cm / 100) ** 2
  return kg <= max ? kg : max + 0.25 * (kg - max)
}

function macros(k: number, p: Profile, kg: number, objectif: Profile['objectif'], mineur: boolean): Targets {
  const ref = poidsRef(kg, p.taille)
  const prot = Math.min((mineur ? Math.min(1.6, PROT[objectif]) : PROT[objectif]) * ref, (k * 0.32) / 4)
  const lip = clamp(0.9 * ref, (k * 0.25) / 9, (k * 0.35) / 9)
  return { k, p: Math.round(prot), l: Math.round(lip), g: Math.round(Math.max(0, k - prot * 4 - lip * 9) / 4) }
}

export const estSeance = (p: Profile, seances: Record<string, boolean>, d: string): boolean =>
  seances[d] ?? p.jours.includes(weekday(d))

/**
 * Cible d'un jour précis. Les jours de séance reçoivent l'énergie de la séance,
 * les jours de repos la rendent : la moyenne de la semaine ne change pas.
 * L'écart passe par les glucides.
 */
export function cibleDuJour(p: Profile, b: Besoins, seance: boolean): Targets {
  const m = b.moyenne
  if (!p.cycler || p.cibles || p.jours.length === 0) return m
  const plancher = Math.max(b.base, p.sexe === 'h' ? 1500 : 1200)
  let dk = seance ? b.seance - b.sport : -b.sport
  if (m.k + dk < plancher) dk = Math.min(0, plancher - m.k)
  dk = clamp(dk, -m.g * 4 * 0.45, 600)
  const k = round(m.k + dk, 10)
  return { k, p: m.p, l: m.l, g: Math.max(0, Math.round(m.g + (k - m.k) / 4)) }
}

/** Eau à boire, en ml. */
export const cibleEau = (kg: number, seance: boolean) => round(clamp(kg * 30, 1500, 3000), 250) + (seance ? 500 : 0)

/* ---------- Répartition dans la journée ---------- */

const PART: Record<Slot, number> = { matin: 25, midi: 34, collation: 11, soir: 30 }

export function parts(creneaux: Slot[], seance: boolean): Record<Slot, number> {
  const w = { ...PART, collation: seance ? 14 : 11 }
  const on = SLOTS.filter((s) => creneaux.includes(s))
  const t = on.reduce((a, s) => a + w[s], 0) || 1
  return Object.fromEntries(SLOTS.map((s) => [s, on.includes(s) ? w[s] / t : 0])) as Record<Slot, number>
}

export function slotDeLHeure(h: number, creneaux: Slot[]): Slot {
  const s: Slot = h < 10.5 && h >= 3 ? 'matin' : h >= 10.5 && h < 14.5 ? 'midi' : h >= 14.5 && h < 17.75 ? 'collation' : 'soir'
  if (creneaux.includes(s)) return s
  const i = SLOTS.indexOf(s)
  return SLOTS.slice(i).find((x) => creneaux.includes(x)) ?? creneaux[creneaux.length - 1] ?? 'soir'
}

/**
 * Calories à viser pour un repas : ce qui reste du jour, partagé entre les repas
 * à venir, sans s'éloigner trop d'un repas normal.
 */
export function cibleRepas(slot: Slot, cible: Targets, mange: Vals, notes: Set<Slot>, creneaux: Slot[], seance: boolean): number {
  const w = parts(creneaux.includes(slot) ? creneaux : [...creneaux, slot], seance)
  const i = SLOTS.indexOf(slot)
  const avenir = SLOTS.filter((s, j) => s === slot || (j > i && w[s] > 0 && !notes.has(s)))
  // un repas précédent non noté est supposé pris normalement
  const oublies = SLOTS.filter((s, j) => j < i && w[s] > 0 && !notes.has(s))
  const reste = cible.k - mange[0] - oublies.reduce((a, s) => a + w[s] * cible.k, 0)
  const total = avenir.reduce((a, s) => a + w[s], 0) || 1
  const normal = w[slot] * cible.k
  return clamp((reste * w[slot]) / total, normal * 0.62, normal * 1.4)
}

/** Repas avant et après la séance, selon l'heure d'entraînement. */
export function autourSeance(m: Moment): { avant: Slot; apres: Slot } {
  switch (m) {
    case 'matin': return { avant: 'matin', apres: 'midi' }
    case 'midi': return { avant: 'matin', apres: 'midi' }
    case 'aprem': return { avant: 'midi', apres: 'collation' }
    case 'soir': return { avant: 'collation', apres: 'soir' }
  }
}

/* ---------- Poids ---------- */

export const trie = (l: Weight[]) => [...l].sort((a, b) => (a.d < b.d ? -1 : 1))

/** Moyenne lissée (exponentielle, ~10 jours) : atténue les variations d'eau. */
export function tendance(l: Weight[]): Weight[] {
  const s = trie(l)
  let t = 0
  return s.map((w, i) => {
    if (i === 0) t = w.kg
    else {
      const a = 1 - Math.exp(-Math.max(1, diffDays(s[i - 1]!.d, w.d)) / 7)
      t += a * (w.kg - t)
    }
    return { d: w.d, kg: t }
  })
}

/** Date estimée d'arrivée au poids cible, ou null si on ne s'en approche pas. */
export function projection(kg: number, cible: number, kgSemaine: number, today: string): string | null {
  const d = cible - kg
  if (Math.abs(d) < 0.05) return today
  if (Math.abs(kgSemaine) < 0.02 || Math.sign(d) !== Math.sign(kgSemaine)) return null
  const semaines = d / kgSemaine
  return semaines > 156 ? null : addDays(today, Math.ceil(semaines * 7))
}
