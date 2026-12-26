import type { Food } from './types'

export const nf = (x: number, d = 0) => new Intl.NumberFormat('fr-FR', { maximumFractionDigits: d, minimumFractionDigits: 0 }).format(x)
export const kcal = (x: number) => nf(Math.round(x))
export const g1 = (x: number) => nf(x, x < 10 && x % 1 >= 0.05 ? 1 : 0)
export const kg = (x: number) => new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(x)

const FRAC: Record<string, string> = { '0.25': '¼', '0.5': '½', '0.75': '¾' }
export function fraction(x: number): string {
  const e = Math.floor(x + 1e-6)
  const r = Math.round((x - e) * 4) / 4
  if (r === 1) return String(e + 1)
  const f = FRAC[String(r)]
  if (!f) return String(e)
  return e ? `${e} ${f}` : f
}

/** [singulier, pluriel, grammes, pas, grammes calés sur un nombre entier de pas] */
type Piece = [string, string, number, number, boolean]
const PIECES: Record<string, Piece> = {
  oeuf: ['œuf', 'œufs', 50, 1, true],
  tortilla: ['tortilla', 'tortillas', 60, 1, true],
  'tortilla-complete': ['tortilla', 'tortillas', 60, 1, true],
  'tortilla-petite': ['petite tortilla', 'petites tortillas', 40, 1, true],
  'tortilla-mais': ['tortilla', 'tortillas', 25, 1, true],
  pita: ['pita', 'pitas', 60, 0.5, true],
  'pita-complete': ['pita', 'pitas', 64, 0.5, true],
  'pain-burger': ['pain', 'pains', 65, 1, true],
  bagel: ['bagel', 'bagels', 90, 1, true],
  'pain-mie-complet': ['tranche', 'tranches', 35, 2, true],
  'feuilles-lasagnes': ['feuille', 'feuilles', 18, 1, true],
  bouillon: ['cube', 'cubes', 10, 0.5, true],
  thon: ['boîte', 'boîtes', 112, 0.5, false],
  'pain-complet': ['tranche', 'tranches', 40, 0.5, true],
  'pain-seigle': ['tranche', 'tranches', 40, 0.5, true],
  'galette-riz': ['galette', 'galettes', 8, 1, true],
  jambon: ['tranche', 'tranches', 40, 0.5, true],
  'blanc-dinde': ['tranche', 'tranches', 30, 0.5, true],
  'jambon-cru': ['tranche', 'tranches', 15, 1, true],
  banane: ['banane', 'bananes', 120, 0.5, false],
  pomme: ['pomme', 'pommes', 150, 0.5, false],
  kiwi: ['kiwi', 'kiwis', 75, 0.5, false],
  poire: ['poire', 'poires', 160, 0.5, false],
  peche: ['pêche', 'pêches', 130, 0.5, false],
  orange: ['orange', 'oranges', 150, 0.5, false],
  pamplemousse: ['pamplemousse', 'pamplemousses', 250, 0.5, false],
  mangue: ['mangue', 'mangues', 260, 0.25, false],
  'abricots-secs': ['abricot', 'abricots', 8, 1, false],
  clementine: ['clémentine', 'clémentines', 60, 1, true],
  avocat: ['avocat', 'avocats', 140, 0.25, false],
  dattes: ['datte', 'dattes', 10, 1, false],
  oignon: ['oignon', 'oignons', 100, 0.25, false],
  'oignon-rouge': ['oignon', 'oignons', 100, 0.25, false],
  echalote: ['échalote', 'échalotes', 25, 0.5, false],
  ail: ['gousse', 'gousses', 4, 0.5, false],
  tomate: ['tomate', 'tomates', 120, 0.5, false],
  carotte: ['carotte', 'carottes', 100, 0.5, false],
  courgette: ['courgette', 'courgettes', 220, 0.5, false],
  aubergine: ['aubergine', 'aubergines', 250, 0.5, false],
  poivron: ['poivron', 'poivrons', 150, 0.5, false],
  'poivron-vert': ['poivron', 'poivrons', 150, 0.5, false],
  'patate-douce': ['patate douce', 'patates douces', 250, 0.5, false],
  navet: ['navet', 'navets', 100, 0.5, false],
  endive: ['endive', 'endives', 150, 1, true],
  'pak-choi': ['pak choï', 'pak choïs', 200, 0.5, false],
  celeri: ['branche', 'branches', 50, 0.5, false],
  poireau: ['poireau', 'poireaux', 150, 0.5, false],
  concombre: ['concombre', 'concombres', 300, 0.25, false],
  'chocolat-noir': ['carré', 'carrés', 10, 0.5, false],
}

/** [c. à soupe, c. à café] en grammes */
const CUILLERES: Record<string, [number, number]> = {
  'huile-olive': [10, 4], 'huile-colza': [10, 4], 'huile-sesame': [10, 4], miel: [20, 7], 'sirop-erable': [18, 6],
  'beurre-cacahuete': [15, 6], 'puree-amande': [15, 6], tahini: [15, 6], 'sauce-soja': [15, 5], moutarde: [15, 5],
  vinaigre: [12, 4], balsamique: [12, 4], citron: [12, 4], 'citron-vert': [12, 4], 'creme-legere': [20, 7], pesto: [15, 5],
  chia: [11, 4], sesame: [9, 3], 'graines-courge': [10, 4], cacao: [7, 3], maizena: [8, 3], farine: [8, 3], sucre: [12, 4],
  'coco-rapee': [5, 2], persil: [4, 1.5], menthe: [4, 1.5], coriandre: [4, 1.5], ciboulette: [3, 1], aneth: [3, 1], basilic: [3, 1],
  gingembre: [12, 4], 'nuoc-mam': [15, 5], miso: [18, 6], sriracha: [15, 5], 'concentre-tomate': [16, 5], chapelure: [8, 3],
  mayonnaise: [14, 5], capres: [9, 4], 'raisins-secs': [12, 4], pignons: [9, 3], levure: [12, 4], parmesan: [8, 3], 'fromage-frais': [18, 6], houmous: [20, 7],
}
const EPICES = new Set(['cannelle', 'paprika', 'cumin', 'curry', 'curcuma', 'garam-masala', 'ras-el-hanout', 'piment', 'thym', 'origan', 'muscade'])
const LIQUIDES = new Set(['lait', 'boisson-soja', 'boisson-amande', 'boisson-avoine', 'lait-coco'])

/** Cale les grammes d'un ingrédient sur une quantité réaliste. */
export function snap(id: string, grams: number, exact = false): number {
  // un œuf pour six parts fait un sixième d'œuf : l'arrondir fausserait tout
  if (exact) return grams < 10 ? Math.max(0.5, Math.round(grams * 2) / 2) : Math.round(grams)
  const p = PIECES[id]
  if (p?.[4]) return Math.max(p[3], Math.round(grams / p[2] / p[3]) * p[3]) * p[2]
  if (grams < 12) return Math.max(1, Math.round(grams))
  if (grams < 40 && CUILLERES[id]) return Math.round(grams)
  return Math.max(5, Math.round(grams / 5) * 5)
}

export interface Qty { main: string; sub?: string }

/** Quantité lisible : « 3 œufs », « 1 c. à soupe », « 130 g ». */
export function quantite(f: Food, grams: number): Qty {
  const g = `${nf(grams)} g`
  const p = PIECES[f.id]
  const demi = p?.[4] ? Math.max(0.5, Math.round((grams / p[2]) * 2) / 2) : 0
  if (p && demi && Math.abs(demi * p[2] - grams) > grams * 0.02 && grams % (p[2] * p[3])) {
    // quantité d'une recette ajoutée, qui ne tombe pas sur une pièce entière
    return Math.abs(demi * p[2] - grams) < grams * 0.2 ? { main: `${fraction(demi)} ${demi >= 2 ? p[1] : p[0]}`, sub: g } : { main: g }
  }
  if (p) {
    const n = Math.max(p[3], Math.round(grams / p[2] / p[3]) * p[3])
    return { main: `${fraction(n)} ${n >= 2 ? p[1] : p[0]}`, sub: g }
  }
  if (EPICES.has(f.id)) return { main: grams < 1.5 ? '1 pincée' : `${fraction(Math.max(0.5, Math.round((grams / 2) * 2) / 2))} c. à café` }
  const c = CUILLERES[f.id]
  if (c && grams < c[0] * 4.2) {
    if (grams >= c[0] * 0.85) return { main: `${fraction(Math.round((grams / c[0]) * 2) / 2)} c. à soupe`, sub: g }
    return { main: `${fraction(Math.max(0.5, Math.round((grams / c[1]) * 2) / 2))} c. à café`, sub: g }
  }
  if (LIQUIDES.has(f.id)) return { main: `${nf(grams)} ml` }
  return { main: g }
}

/** « 25 min », « 1 h 10 ». */
export const duree = (min: number) => (min < 60 ? `${min} min` : `${Math.floor(min / 60)} h${min % 60 ? ` ${String(min % 60).padStart(2, '0')}` : ''}`)

const pl = (w: string) => (/[sxz]$/.test(w) ? w : /eau$/.test(w) ? `${w}x` : `${w}s`)
/** « tranche » devient « tranches » à partir de deux. */
export function pluriel(label: string, n: number): string {
  if (n < 2 || label.startsWith('c. ')) return label
  if (label === 'petit-suisse') return 'petits-suisses'
  const m = label.split(' ')
  return / (de|à|au|aux) /.test(label) ? [pl(m[0]!), ...m.slice(1)].join(' ') : m.map(pl).join(' ')
}
