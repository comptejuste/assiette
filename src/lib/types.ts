import type { Recipe, Slot } from '../data/recipes'
export type { Slot, Recipe } from '../data/recipes'

/** kcal, protéines, glucides, lipides, fibres */
export type Vals = [kcal: number, p: number, g: number, l: number, f: number]

export interface Food {
  id: string
  n: string
  /** pour 100 g */
  v: Vals
  c: 'fecu' | 'leg' | 'fruit' | 'prot' | 'lait' | 'gras' | 'sucre' | 'plat' | 'sauce' | 'boisson' | 'epice' | 'perso'
  t?: Tag[]
  /** portions usuelles, en grammes */
  u: [label: string, grams: number][]
  a?: string
  /** marque, pour les produits scannés */
  m?: string
  /** code-barres */
  code?: string
}

export type Tag = 'viande' | 'porc' | 'poisson' | 'mer' | 'lait' | 'gluten' | 'oeuf' | 'noix' | 'arachide' | 'soja' | 'sesame'

export type Sexe = 'h' | 'f'
export type Objectif = 'perdre' | 'forme' | 'muscle' | 'perf'
export type Rythme = 1 | 2 | 3
export type Quotidien = 'assis' | 'debout' | 'physique'
export type Sport = 'muscu' | 'course' | 'velo' | 'natation' | 'collectif' | 'combat' | 'hiit' | 'marche' | 'yoga' | 'autre'
export type Moment = 'matin' | 'midi' | 'aprem' | 'soir'

export interface Targets { k: number; p: number; g: number; l: number }

export interface Profile {
  prenom: string
  sexe: Sexe
  age: number
  /** date à laquelle l'âge a été saisi */
  ageLe: string
  taille: number
  objectif: Objectif
  rythme: Rythme
  poidsCible: number | null
  quotidien: Quotidien
  sport: Sport
  jours: number[]
  duree: number
  moment: Moment
  evite: Tag[]
  creneaux: Slot[]
  /** cibles saisies à la main, sinon calculées */
  cibles: Targets | null
  /** varier les calories entre jours de séance et de repos */
  cycler: boolean
}

export interface Item {
  n: string
  /** grammes */
  q: number
  v: Vals
  /** aliment de la base ou perso */
  a?: string
}

export interface Entry {
  id: string
  d: string
  s: Slot
  n: string
  /** totaux */
  v: Vals
  src: 'plat' | 'scan' | 'texte' | 'code' | 'aliment' | 'libre'
  items?: Item[]
  /** recette et facteur de portion */
  r?: string
  x?: number
  /** clé de la photo */
  photo?: string
  at: number
}

/** Recette venue d'un lien, d'un texte ou d'une capture d'écran. */
export interface Perso {
  r: Recipe
  /** aliments qu'elle utilise et que l'app ne connaît pas */
  f: Food[]
  /** parts dans la recette d'origine */
  n: number
  url?: string
  ou?: 'tiktok' | 'youtube' | 'instagram' | 'site'
  auteur?: string
  /** ce que l'IA a dû estimer */
  note?: string
  partielle?: boolean
  /** clé de l'image */
  photo?: string
}

export interface Weight { d: string; kg: number }

/** Plats prévus un jour donné. null : repas pris ailleurs. */
export type JourPrevu = Partial<Record<Slot, { r: string; x: number } | null>>

export interface Reglages {
  /** repas à prévoir */
  repas: Slot[]
  jours: number
  /** personnes à table, pour les quantités à acheter */
  gens: number
  /** le dîner revient le lendemain midi */
  restes: boolean
}

export interface Courses {
  /** plats ajoutés un par un, en plus de la semaine */
  plats: { id: string; r: string; x: number }[]
  /** articles écrits à la main */
  libres: { id: string; n: string; y: string; ok: boolean }[]
  /** ce qui est dans le panier, en grammes par aliment */
  pris: Record<string, number>
}

export interface Minuteur {
  id: string
  /** étape concernée */
  e: number
  ms: number
  /** heure de fin */
  fin: number
  /** temps restant, quand il est en pause */
  reste?: number
  /** a déjà sonné */
  fini?: boolean
}

/** Recette en train d'être cuisinée. */
export interface Cuisson {
  r: string
  /** portion, et nombre de portions préparées */
  x: number
  n: number
  s: Slot
  d: string
  ing: string[]
  faites: number[]
  minuteurs: Minuteur[]
  questions: { q: string; r: string }[]
  at: number
}

export interface State {
  v: 1
  profil: Profile | null
  poids: Weight[]
  journal: Entry[]
  eau: Record<string, number>
  /** jours où la séance prévue a été changée */
  seances: Record<string, boolean>
  favoris: string[]
  masques: string[]
  mesAliments: Food[]
  recettes: Perso[]
  /** menu du jour retenu */
  menus: Record<string, Partial<Record<Slot, { r: string; x: number }>>>
  /** semaine préparée, jour par jour */
  plan: Record<string, JourPrevu>
  reglages: Reglages | null
  courses: Courses
  cuisson: Cuisson | null
  vu: Record<string, boolean>
}
