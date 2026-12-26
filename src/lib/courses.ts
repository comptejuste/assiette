import { chercher, FOOD } from './foods'
import { DE_BASE, nomCourt } from './placard'
import { dose, RECIPE } from './recipes'
import { SLOTS } from './nutrition'
import { nf } from './qty'
import type { Courses, Food, JourPrevu } from './types'

/** Dans l'ordre où on traverse le magasin. */
export const RAYONS = ['Fruits et légumes', 'Boulangerie', 'Viande et poisson', 'Produits frais', 'Épicerie', 'Surgelés', 'Divers', 'À vérifier chez toi'] as const
export type Rayon = (typeof RAYONS)[number]

const range = (y: Rayon, ids: string) => ids.split(' ').map((id) => [id, y] as const)
const PLACE: Record<string, Rayon> = Object.fromEntries([
  ...range('À vérifier chez toi', [...DE_BASE, 'miel', 'sirop-erable', 'sauce-soja', 'huile-sesame', 'sesame', 'cacao', 'mayonnaise', 'garam-masala', 'ras-el-hanout', 'levure'].join(' ')),
  ...range('Fruits et légumes', 'avocat pdt patate-douce ciboulette aneth coriandre basilic persil menthe gingembre'),
  ...range('Boulangerie', 'pain-complet pain-seigle baguette pain-burger pita pita-complete bagel pain-mie pain-mie-complet'),
  ...range('Viande et poisson', 'saumon poulet boeuf-5 cabillaud rumsteck bavette crevettes thon-frais poulet-cuisse porc dinde truite boeuf-braiser veau agneau-cru canard-cru saucisse maquereau moules-fraiches crevettes-cuites'),
  ...range('Produits frais', 'oeuf tofu jambon jambon-cru blanc-dinde saumon-fume houmous poulet-cuit beurre lardons bacon tempeh pate-pizza gnocchi'),
  ...range('Épicerie', 'tomates-concassees mais coulis boisson-soja cornichons pois-chiches haricots-rouges haricots-noirs haricots-blancs lentilles lentilles-corail pois-casses thon sardines anchois whey concentre-tomate capres raisins-secs abricots-secs dattes pruneaux compote'),
  ...range('Surgelés', 'fruits-rouges edamame petits-pois'),
])
const PAR_FAMILLE: Record<Food['c'], Rayon> = {
  leg: 'Fruits et légumes', fruit: 'Fruits et légumes', epice: 'Épicerie', prot: 'Viande et poisson', lait: 'Produits frais', fecu: 'Épicerie', gras: 'Épicerie',
  sucre: 'Épicerie', sauce: 'Épicerie', boisson: 'Épicerie', plat: 'Produits frais', perso: 'Divers',
}
export const rayon = (id: string): Rayon => PLACE[id] ?? PAR_FAMILLE[FOOD[id]!.c]

/** Viandes et poissons crus : à cuisiner dans les jours qui suivent l'achat. */
export const estFrais = (id: string) => PLACE[id] === 'Viande et poisson'
/** S'abîme une fois entamé : autant s'en servir dans deux plats. */
export const perissable = (id: string) => ['Fruits et légumes', 'Produits frais'].includes(rayon(id))

/** Rayon probable d'un article écrit à la main. */
export function devinerRayon(n: string): Rayon {
  const f = chercher(n, [], [], 1)[0]
  return f ? (PLACE[f.id] === 'À vérifier chez toi' ? 'Épicerie' : rayon(f.id)) : 'Divers'
}

/* ---------- Quantités à acheter ---------- */

/** [singulier, pluriel, grammes utiles par pièce]. Nom vide : la pièce est l'aliment lui-même. */
type Vendu = [string, string, number]
const seul = (g: number): Vendu => ['', '', g]
const BOUQUET: Vendu = ['1 bouquet', '', Infinity]
const VENDU: Record<string, Vendu> = {
  oeuf: seul(50), citron: seul(40), 'citron-vert': seul(30), banane: seul(120), pomme: seul(150), kiwi: seul(75), clementine: seul(60), mangue: seul(260), grenade: seul(150),
  avocat: seul(140), oignon: seul(100), 'oignon-rouge': seul(100), echalote: seul(25), tomate: seul(120), carotte: seul(100), courgette: seul(220), aubergine: seul(250),
  poivron: seul(150), poireau: seul(150), concombre: seul(300), betterave: seul(100), romaine: seul(240), 'patate-douce': seul(250), brocoli: seul(350), 'chou-fleur': seul(700),
  'chou-rouge': seul(500), salade: seul(200), tortilla: seul(60), 'tortilla-complete': seul(60), 'tortilla-petite': seul(40), 'tortilla-mais': seul(25), pita: seul(60), 'pita-complete': seul(64),
  bagel: seul(90), poire: seul(160), peche: seul(130), orange: seul(150), pamplemousse: seul(250), navet: seul(100), endive: seul(150), 'pak-choi': seul(200),
  'poivron-vert': seul(150), ananas: seul(500), 'pain-burger': seul(65), 'galette-riz': seul(8), baguette: seul(250),
  'pain-complet': ['tranche', 'tranches', 40], 'pain-seigle': ['tranche', 'tranches', 40], jambon: ['tranche', 'tranches', 40], 'jambon-cru': ['tranche', 'tranches', 15],
  'blanc-dinde': ['tranche', 'tranches', 30], 'saumon-fume': ['tranche', 'tranches', 35], radis: ['botte', 'bottes', 160], roquette: ['sachet', 'sachets', 100],
  'pousses-soja': ['sachet', 'sachets', 200], mozzarella: ['boule', 'boules', 125], chevre: ['bûche', 'bûches', 200], 'tomates-concassees': ['boîte', 'boîtes', 400],
  'pois-chiches': ['boîte', 'boîtes', 265], 'haricots-rouges': ['boîte', 'boîtes', 250], 'haricots-noirs': ['boîte', 'boîtes', 250], 'haricots-blancs': ['boîte', 'boîtes', 250],
  mais: ['petite boîte', 'petites boîtes', 140], thon: ['boîte', 'boîtes', 112], sardines: ['boîte', 'boîtes', 90], 'lait-coco': ['briquette', 'briquettes', 200],
  coulis: ['brique', 'briques', 500], houmous: ['pot', 'pots', 175], pesto: ['pot', 'pots', 190], tahini: ['pot', 'pots', 300], 'puree-amande': ['pot', 'pots', 300],
  'beurre-cacahuete': ['pot', 'pots', 350], cornichons: ['bocal', 'bocaux', 200], olives: ['sachet', 'sachets', 150],
  'pain-mie-complet': ['tranche', 'tranches', 35], 'pate-pizza': ['boule', 'boules', 250], celeri: ['branche', 'branches', 50], 'pois-casses': ['paquet', 'paquets', 500],
  'concentre-tomate': ['petite boîte', 'petites boîtes', 70], anchois: ['petite boîte', 'petites boîtes', 30], 'olives-vertes': ['sachet', 'sachets', 150], capres: ['petit bocal', 'petits bocaux', 60],
  'nuoc-mam': ['1 bouteille', '', Infinity], miso: ['1 pot', '', Infinity], sriracha: ['1 flacon', '', Infinity], chapelure: ['1 paquet', '', Infinity], 'feuilles-lasagnes': ['1 paquet', '', Infinity],
  ciboulette: BOUQUET, aneth: BOUQUET, coriandre: BOUQUET, basilic: BOUQUET, persil: BOUQUET, menthe: BOUQUET, gingembre: ['1 morceau', '', Infinity],
}
const LIQUIDES = new Set(['lait', 'boisson-soja'])
const monter = (g: number, pas: number) => Math.ceil(g / pas - 0.12) * pas

/** Ce qu'il faut mettre dans le panier : « 3 », « 2 boîtes », « 450 g ». Vide pour le fond de placard. */
export function aAcheter(id: string, g: number): string {
  if (rayon(id) === 'À vérifier chez toi') return ''
  const v = VENDU[id]
  if (v) {
    if (v[2] === Infinity) return v[0]
    // un léger manque ne fait pas acheter une pièce de plus
    const n = Math.max(1, Math.ceil(g / v[2] - 0.15))
    return v[0] ? `${n} ${n > 1 ? v[1] : v[0]}` : String(n)
  }
  const [petit, grand] = LIQUIDES.has(id) ? ['ml', 'L'] : ['g', 'kg']
  if (g >= 950) return `${nf(monter(g, 100) / 1000, 1)} ${grand}`
  return `${nf(monter(g, g < 100 ? 10 : LIQUIDES.has(id) ? 50 : 25))} ${petit}`
}

const NOMS: Record<string, string> = {
  citron: 'Citron', 'citron-vert': 'Citron vert', grenade: 'Grenade', 'tomates-concassees': 'Tomates concassées', mais: 'Maïs', 'pois-chiches': 'Pois chiches',
  'haricots-rouges': 'Haricots rouges', 'haricots-noirs': 'Haricots noirs', 'haricots-blancs': 'Haricots blancs', thon: 'Thon au naturel', sardines: 'Sardines à l’huile', 'crevettes-cuites': 'Crevettes cuites', 'moules-fraiches': 'Moules', 'pate-pizza': 'Pâte à pizza', anchois: 'Filets d’anchois',
}
export const nomAchat = (id: string) => NOMS[id] ?? nomCourt(id)

/* ---------- La liste ---------- */

export interface Article {
  id: string
  n: string
  y: Rayon
  qte: string
  ok: boolean
  /** plats qui s'en servent */
  pour: string[]
  libre?: true
}

type Plan = Record<string, JourPrevu>
interface Besoin { tout: number; avenir: number; pour: Set<string> }

/** Grammes nécessaires par aliment : en tout depuis le début du plan, et pour ce qui reste à cuisiner. */
export function besoinsEn(plan: Plan, courses: Pick<Courses, 'plats'>, gens: number, today: string): Map<string, Besoin> {
  const m = new Map<string, Besoin>()
  const plus = (r: string, x: number, fois: number, passe: boolean) => {
    const rec = RECIPE[r]
    if (!rec) return
    for (const [id, q] of dose(rec, x).i) {
      let b = m.get(id)
      if (!b) m.set(id, (b = { tout: 0, avenir: 0, pour: new Set() }))
      b.tout += q * fois
      if (!passe) { b.avenir += q * fois; b.pour.add(rec.n) }
    }
  }
  for (const d of Object.keys(plan).sort()) for (const s of SLOTS) { const e = plan[d]![s]; if (e) plus(e.r, e.x, gens, d < today) }
  for (const p of courses.plats) plus(p.r, p.x, 1, false)
  return m
}

/** Reste à prendre, en grammes. Ce qui a été pris couvre d'abord les jours passés. */
const reste = (b: Besoin, pris: number) => Math.max(0, Math.min(b.avenir, b.tout - pris))
/** On ne retourne pas au magasin pour une broutille. */
const couvert = (b: Besoin, pris: number) => pris > 0 && reste(b, pris) <= Math.max(5, b.avenir * 0.12)

export function articles(plan: Plan, courses: Courses, gens: number, today: string): Article[] {
  const l: Article[] = []
  for (const [id, b] of besoinsEn(plan, courses, gens, today)) {
    if (b.avenir <= 0) continue
    const pris = courses.pris[id] ?? 0
    const ok = couvert(b, pris)
    l.push({ id, n: nomAchat(id), y: rayon(id), qte: aAcheter(id, ok ? b.avenir : reste(b, pris)), ok, pour: [...b.pour] })
  }
  for (const x of courses.libres) l.push({ id: x.id, n: x.n, y: RAYONS.includes(x.y as Rayon) ? (x.y as Rayon) : 'Divers', qte: '', ok: x.ok, pour: [], libre: true })
  return l.sort((a, b) => RAYONS.indexOf(a.y) - RAYONS.indexOf(b.y) || a.n.localeCompare(b.n, 'fr'))
}

/** Coche ou décoche un article. */
export function cocherArticle(plan: Plan, c: Courses, gens: number, today: string, id: string): Courses {
  if (c.libres.some((x) => x.id === id)) return { ...c, libres: c.libres.map((x) => (x.id === id ? { ...x, ok: !x.ok } : x)) }
  const b = besoinsEn(plan, c, gens, today).get(id)
  if (!b) return c
  const pris = { ...c.pris }
  if (couvert(b, pris[id] ?? 0)) pris[id] = b.tout - b.avenir
  else pris[id] = b.tout
  if (!pris[id]) delete pris[id]
  return { ...c, pris }
}

/** Oublie les jours passés depuis plus de `garde` jours, et ce qui a été acheté pour eux. */
export function elaguer(plan: Plan, c: Courses, gens: number, limite: string): { plan: Plan; courses: Courses } {
  const vieux = Object.keys(plan).filter((d) => d < limite)
  if (!vieux.length) return { plan, courses: c }
  const mange = besoinsEn(Object.fromEntries(vieux.map((d) => [d, plan[d]!])), { plats: [] }, gens, '')
  return { plan: Object.fromEntries(Object.entries(plan).filter(([d]) => d >= limite)), courses: { ...c, pris: soustraire(c.pris, mange) } }
}

const soustraire = (pris: Record<string, number>, m: Map<string, Besoin>) =>
  Object.fromEntries(Object.entries(pris).map(([id, g]): [string, number] => [id, g - (m.get(id)?.tout ?? 0)]).filter(([, g]) => g > 0.5))

/** Courses faites : on retire les ajouts à la main, la semaine reste cochée. */
export function solder(plan: Plan, c: Courses, gens: number, today: string): Courses {
  const m = besoinsEn(plan, c, gens, today)
  const fini = (r: string, x: number) => dose(RECIPE[r]!, x).i.every(([id]) => couvert(m.get(id)!, c.pris[id] ?? 0))
  const partis = c.plats.filter((p) => !RECIPE[p.r] || fini(p.r, p.x))
  return { plats: c.plats.filter((p) => !partis.includes(p)), libres: c.libres.filter((x) => !x.ok), pris: soustraire(c.pris, besoinsEn({}, { plats: partis }, 1, '')) }
}

/** La liste en texte, pour l'envoyer à quelqu'un. */
export function enTexte(l: Article[]): string {
  return RAYONS.map((y) => {
    const r = l.filter((a) => a.y === y && !a.ok)
    return r.length ? `${y}\n${r.map((a) => `- ${a.n}${a.qte ? `, ${a.qte}` : ''}`).join('\n')}` : ''
  }).filter(Boolean).join('\n\n')
}
