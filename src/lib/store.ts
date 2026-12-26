import { batch, computed, signal } from '@preact/signals'
import type { Courses, Cuisson, Entry, Food, Item, JourPrevu, Perso, Profile, Reglages, Slot, State, Targets, Vals, Weight } from './types'
import { clesPhotos, ecrire, ecrirePhoto, lire, supprimerPhoto, toutEffacer } from './db'
import { besoins, cibleDuJour, cibleEau, cibleRepas, clamp, estSeance, slotDeLHeure, SLOTS, sum, trie, ZERO } from './nutrition'
import { composerMenu, noter, recommander, type Contexte, type Menu, type Suggestion } from './recommend'
import { convient, dose, items, MAX_X, MIN_X, RECIPE } from './recipes'
import { articles, cocherArticle, devinerRayon, elaguer, solder, type Article } from './courses'
import { composerSemaine, type JourVoulu } from './semaine'
import { addDays, iso } from './dates'
import { inscrire, persoValide } from './persos'

export const VIDE: State = {
  v: 1, profil: null, poids: [], journal: [], eau: {}, seances: {}, favoris: [], masques: [], mesAliments: [], recettes: [], menus: {}, plan: {}, reglages: null,
  courses: { plats: [], libres: [], pris: {} }, cuisson: null, vu: {},
}

export const state = signal<State>(VIDE)
export const pret = signal(false)
/** l'écriture sur le téléphone a échoué */
export const stockageKo = signal(false)

/* ---------- Horloge ---------- */

export const now = signal(new Date())
export const today = computed(() => iso(now.value))
const heure = computed(() => now.value.getHours() + now.value.getMinutes() / 60)

/* ---------- Chargement et écriture ---------- */

let sale = false
let minuteur: ReturnType<typeof setTimeout> | undefined

export async function flush() {
  if (!sale) return
  sale = false
  clearTimeout(minuteur)
  stockageKo.value = !(await ecrire('etat', state.value))
}

function set(p: Partial<State>) {
  state.value = { ...state.value, ...p }
  sale = true
  clearTimeout(minuteur)
  minuteur = setTimeout(flush, 60)
}

/** Remet d'équerre un état venu d'une vieille version ou d'un fichier. */
export function valider(x: unknown): State | null {
  if (!x || typeof x !== 'object' || (x as State).v !== 1) return null
  const s = x as Partial<State>
  const tab = <T>(l: unknown, ok: (e: T) => boolean): T[] => (Array.isArray(l) ? (l as T[]).filter((e) => e && typeof e === 'object' && ok(e)) : [])
  const obj = <T>(o: unknown): Record<string, T> => (o && typeof o === 'object' && !Array.isArray(o) ? (o as Record<string, T>) : {})
  const date = (d: unknown) => typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d)
  const vals = (v: unknown) => Array.isArray(v) && v.length === 5 && v.every((n) => typeof n === 'number' && Number.isFinite(n))
  const chaines = (l: unknown) => (Array.isArray(l) ? l.filter((e): e is string => typeof e === 'string') : [])
  // les plats prévus et la recette en cours peuvent être des recettes ajoutées : on les inscrit d'abord
  const recettes = tab<Perso>(s.recettes, persoValide)
  inscrire(recettes)
  const p = s.profil
  const profilOk = !!p && typeof p === 'object' && (p.sexe === 'h' || p.sexe === 'f') && p.age > 0 && p.taille > 0 && date(p.ageLe) && Array.isArray(p.creneaux) && Array.isArray(p.jours)
  return {
    v: 1,
    profil: profilOk ? { ...p!, evite: Array.isArray(p!.evite) ? p!.evite : [] } : null,
    poids: tab<Weight>(s.poids, (w) => date(w.d) && w.kg > 20 && w.kg < 400),
    journal: tab<Entry>(s.journal, (e) => date(e.d) && SLOTS.includes(e.s) && typeof e.n === 'string' && vals(e.v) && typeof e.id === 'string'),
    eau: obj<number>(s.eau),
    seances: obj<boolean>(s.seances),
    favoris: chaines(s.favoris),
    masques: chaines(s.masques),
    mesAliments: tab<Food>(s.mesAliments, (f) => typeof f.id === 'string' && typeof f.n === 'string' && vals(f.v) && Array.isArray(f.u)),
    recettes,
    menus: obj(s.menus),
    plan: Object.fromEntries(Object.entries(obj<JourPrevu>(s.plan)).filter(([d, j]) => date(d) && j && typeof j === 'object').map(([d, j]) => [d, jourValide(j)])),
    reglages: reglagesValides(s.reglages),
    courses: coursesValides(obj(s.courses)),
    cuisson: s.cuisson && typeof s.cuisson === 'object' && RECIPE[s.cuisson.r] && date(s.cuisson.d) && [s.cuisson.ing, s.cuisson.faites, s.cuisson.minuteurs, s.cuisson.questions].every(Array.isArray) ? s.cuisson : null,
    vu: obj<boolean>(s.vu),
  }
}

const fini = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x)
const platValide = (e: unknown): e is { r: string; x: number } => !!e && typeof e === 'object' && !!RECIPE[(e as { r: string }).r] && fini((e as { x: number }).x)
const jourValide = (j: JourPrevu): JourPrevu => Object.fromEntries(SLOTS.filter((s) => j[s] === null || platValide(j[s])).map((s) => [s, j[s]]))
function reglagesValides(r: unknown): Reglages | null {
  const x = r as Reglages
  if (!x || typeof x !== 'object' || !Array.isArray(x.repas) || !fini(x.jours) || !fini(x.gens)) return null
  return { repas: SLOTS.filter((s) => x.repas.includes(s)), jours: clamp(Math.round(x.jours), 1, 14), gens: clamp(Math.round(x.gens), 1, 8), restes: !!x.restes }
}
function coursesValides(c: Partial<Record<keyof Courses, unknown>>): Courses {
  const l = <T>(x: unknown) => (Array.isArray(x) ? (x as T[]) : [])
  return {
    plats: l<Courses['plats'][number]>(c.plats).filter((e) => platValide(e) && typeof e.id === 'string'),
    libres: l<Courses['libres'][number]>(c.libres).filter((e) => e && typeof e.id === 'string' && typeof e.n === 'string'),
    pris: c.pris && typeof c.pris === 'object' ? Object.fromEntries(Object.entries(c.pris).filter(([, g]) => fini(g) && g > 0)) : {},
  }
}

export async function charger() {
  const s = await lire<State>('etat')
  batch(() => {
    let e = valider(s) ?? VIDE
    // une recette laissée en plan depuis la veille ne revient pas
    if (e.cuisson && Date.now() - e.cuisson.at > 12 * 3_600_000) e = { ...e, cuisson: null }
    state.value = { ...e, ...elaguer(e.plan, e.courses, e.reglages?.gens ?? 1, addDays(iso(), -10)) }
    pret.value = true
  })
  const cligne = () => {
    if (document.visibilityState === 'visible') now.value = new Date()
    else void flush()
  }
  document.addEventListener('visibilitychange', cligne)
  addEventListener('pagehide', () => void flush())
  setInterval(() => (now.value = new Date()), 60_000)
  void menagePhotos()
}

/** Supprime les photos qui ne sont plus rattachées à un repas. */
async function menagePhotos() {
  const utiles = new Set([...state.value.journal, ...state.value.recettes].map((e) => e.photo).filter(Boolean))
  for (const k of await clesPhotos()) if (!utiles.has(k)) await supprimerPhoto(k)
}

/* ---------- Valeurs dérivées ---------- */

// chaque morceau d'état ne réveille que ce qui en dépend
const part = <K extends keyof State>(k: K) => computed(() => state.value[k])
export const profil = part('profil')
export const plan = part('plan')
export const cuisson = part('cuisson')
const journal = part('journal')
const poids = part('poids')
const seances = part('seances')
const favoris = part('favoris')
const masques = part('masques')
const menus = part('menus')
export const recettes = part('recettes')

export const poidsTries = computed(() => trie(poids.value))
export const poidsActuel = computed(() => poidsTries.value.at(-1)?.kg ?? 70)

export const besoin = computed(() => (profil.value ? besoins(profil.value, poidsActuel.value, today.value) : null))

export const seanceLe = (d: string) => (profil.value ? estSeance(profil.value, seances.value, d) : false)
export const cibleLe = (d: string): Targets =>
  profil.value && besoin.value ? cibleDuJour(profil.value, besoin.value, seanceLe(d)) : { k: 2000, p: 100, g: 220, l: 70 }
export const eauCible = (d: string) => cibleEau(poidsActuel.value, seanceLe(d))

const parJour = computed(() => {
  const m = new Map<string, Entry[]>()
  for (const e of journal.value) {
    const l = m.get(e.d)
    if (l) l.push(e)
    else m.set(e.d, [e])
  }
  return m
})
export const entrees = (d: string): Entry[] => parJour.value.get(d) ?? []
export const totalLe = (d: string): Vals => sum(entrees(d).map((e) => e.v))
export const joursNotes = computed(() => new Set(parJour.value.keys()))

export const slotCourant = computed<Slot>(() => {
  const p = profil.value
  if (!p) return 'midi'
  const s = slotDeLHeure(heure.value, p.creneaux)
  // déjà noté : on regarde le repas suivant
  const faits = new Set(entrees(today.value).map((e) => e.s))
  if (!faits.has(s)) return s
  const i = SLOTS.indexOf(s)
  return SLOTS.slice(i + 1).find((x) => p.creneaux.includes(x) && !faits.has(x)) ?? s
})

export function kcalPour(slot: Slot, d = today.value): number {
  const p = profil.value
  if (!p) return 600
  const l = entrees(d)
  return cibleRepas(slot, cibleLe(d), sum(l.map((e) => e.v)), new Set(l.map((e) => e.s)), p.creneaux, seanceLe(d))
}

export const historique = computed(() =>
  journal.value.filter((e) => e.r).sort((a, b) => b.at - a.at).slice(0, 60).map((e) => ({ r: e.r!, d: e.d })))

export function contexte(slot: Slot, d = today.value, tirage = 0): Contexte | null {
  const p = profil.value
  if (!p) return null
  const cible = cibleLe(d)
  const t = totalLe(d)
  return {
    profil: p, date: d, slot, kcal: kcalPour(slot, d), cible, seance: seanceLe(d), tirage,
    reste: { k: cible.k - t[0], p: Math.max(0, cible.p - t[1]), g: Math.max(0, cible.g - t[2]), l: Math.max(0, cible.l - t[3]) },
    favoris: favoris.value, masques: masques.value, historique: historique.value,
  }
}

/** Change quand les idées de plats peuvent changer, et seulement là. */
export const cleIdees = computed(() => ({ a: [profil.value, poids.value, journal.value, seances.value, favoris.value, masques.value, plan.value, recettes.value] }))

export function suggestions(slot: Slot, tirage = 0, n = 8): Suggestion[] {
  const d = today.value
  const c = contexte(slot, d, tirage)
  if (!c) return []
  const l = recommander(c, n)
  // le plat prévu dans la semaine passe devant
  const e = tirage || entrees(d).some((x) => x.s === slot) ? undefined : plan.value[d]?.[slot]
  if (!e) return l
  const r = RECIPE[e.r]!
  return [{ ...noter(r, c), ...dose(r, e.x), raison: 'Prévu dans ta semaine' }, ...l.filter((x) => x.r.id !== e.r)].slice(0, n)
}

/** Aliments récents, du plus récent au plus ancien. */
export const recents = computed(() => {
  const vus = new Map<string, Entry>()
  for (const e of [...journal.value].sort((a, b) => b.at - a.at)) {
    const k = e.r ?? e.items?.map((i) => i.a ?? i.n).join('+') ?? e.n
    if (!vus.has(k)) vus.set(k, e)
    if (vus.size >= 24) break
  }
  return [...vus.values()]
})

/* ---------- Actions ---------- */

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)

export const enregistrerProfil = (p: Profile) => avecSuivi({ profil: p, menus: {} })
export const majProfil = (p: Partial<Profile>) => profil.value && enregistrerProfil({ ...profil.value, ...p })

export function noterPoids(kg: number, d = today.value) {
  set({ poids: trie([...state.value.poids.filter((w) => w.d !== d), { d, kg: Math.round(kg * 10) / 10 }]) })
}
export const retirerPoids = (d: string) => state.value.poids.length > 1 && set({ poids: state.value.poids.filter((w) => w.d !== d) })

export function ajouter(e: Omit<Entry, 'id' | 'at'>): Entry {
  const n: Entry = { ...e, id: uid(), at: Date.now() }
  set({ journal: [...state.value.journal, n] })
  return n
}
export const modifier = (id: string, p: Partial<Entry>) => set({ journal: state.value.journal.map((e) => (e.id === id ? { ...e, ...p } : e)) })
export function retirer(id: string): Entry | undefined {
  const e = state.value.journal.find((x) => x.id === id)
  set({ journal: state.value.journal.filter((x) => x.id !== id) })
  return e
}
export const remettre = (e: Entry) => set({ journal: [...state.value.journal.filter((x) => x.id !== e.id), e] })

export function ajouterPlat(r: string, x: number, slot: Slot, d = today.value): Entry {
  const rec = RECIPE[r]!
  return ajouter({ d, s: slot, n: rec.n, v: dose(rec, x).v, src: 'plat', r, x, items: items(rec, x) })
}

export const totalItems = (l: Item[]): Vals =>
  l.reduce<Vals>((a, i) => [a[0] + (i.v[0] * i.q) / 100, a[1] + (i.v[1] * i.q) / 100, a[2] + (i.v[2] * i.q) / 100, a[3] + (i.v[3] * i.q) / 100, a[4] + (i.v[4] * i.q) / 100], ZERO)

export const boire = (d: string, ml: number) => set({ eau: { ...state.value.eau, [d]: Math.max(0, (state.value.eau[d] ?? 0) + ml) } })
export const basculerSeance = (d: string) => avecSuivi({ seances: { ...state.value.seances, [d]: !seanceLe(d) }, menus: { ...state.value.menus, [d]: {} } })

export const estFavori = (r: string) => state.value.favoris.includes(r)
export const basculerFavori = (r: string) =>
  set({ favoris: estFavori(r) ? state.value.favoris.filter((x) => x !== r) : [r, ...state.value.favoris] })
export const masquer = (r: string, oui: boolean) =>
  avecSuivi({ masques: oui ? [...new Set([...state.value.masques, r])] : state.value.masques.filter((x) => x !== r), favoris: oui ? state.value.favoris.filter((x) => x !== r) : state.value.favoris, menus: {} })

export const memoriserAliment = (f: Food) => set({ mesAliments: [f, ...state.value.mesAliments.filter((x) => x.id !== f.id)].slice(0, 300) })
export const oublierAliment = (id: string) => set({ mesAliments: state.value.mesAliments.filter((x) => x.id !== id) })

/** Ajoute une recette, ou remet celle qu'on vient de retirer. */
export function ajouterRecette(p: Perso) {
  const l = [p, ...state.value.recettes.filter((x) => x.r.id !== p.r.id)]
  inscrire(l)
  set({ recettes: l })
}
/** Retire une recette de partout, sauf du journal. Renvoie de quoi annuler. */
export function retirerRecette(id: string): () => void {
  const { recettes: l, plan: pl, menus: m, courses: c, favoris: f, cuisson: q } = state.value
  const sans = <T extends Record<string, { r: string } | null | undefined>>(j: T) => Object.fromEntries(Object.entries(j).filter(([, e]) => e?.r !== id)) as T
  const reste = l.filter((x) => x.r.id !== id)
  const map = <T extends Record<string, { r: string } | null | undefined>>(o: Record<string, T>) => Object.fromEntries(Object.entries(o).map(([d, j]) => [d, sans(j)]))
  inscrire(reste)
  set({ recettes: reste, plan: map(pl), menus: map(m), courses: { ...c, plats: c.plats.filter((e) => e.r !== id) }, favoris: f.filter((x) => x !== id), cuisson: q?.r === id ? null : q })
  return () => { inscrire(l); set({ recettes: l, plan: pl, menus: m, courses: c, favoris: f, cuisson: q }) }
}

export const marquerVu = (k: string) => !state.value.vu[k] && set({ vu: { ...state.value.vu, [k]: true } })

/* ---------- Menu du jour ---------- */

/** Repas encore à prendre ce jour-là. */
export function repasRestants(d = today.value): Slot[] {
  const p = profil.value
  if (!p) return []
  const faits = new Set(entrees(d).map((e) => e.s))
  const depuis = d === today.value ? SLOTS.indexOf(slotDeLHeure(heure.value, p.creneaux)) : 0
  return SLOTS.filter((s, i) => p.creneaux.includes(s) && !faits.has(s) && i >= depuis)
}
// une chaîne : ne change pas à chaque minute, seulement quand un repas passe
const restantsAuj = computed(() => repasRestants().join(' '))

export function calculerMenu(d = today.value, tirage = 0, l = repasRestants(d), fixe: Partial<Record<Slot, string>> = {}): Menu {
  const c = contexte('midi', d, tirage)
  if (!c || !l.length) return {}
  const repas = l.map((slot) => ({ slot, kcal: kcalPour(slot, d) }))
  // les protéines visées suivent la part de la journée encore à manger
  const k = repas.reduce((a, r) => a + r.kcal, 0)
  const f = Math.min(1, k / Math.max(1, c.cible.k))
  const reste = { k, p: Math.max(c.cible.p * f * 0.9, Math.min(c.reste.p, c.cible.p * f * 1.15)), g: c.cible.g * f, l: c.cible.l * f }
  return composerMenu({ ...c, reste }, repas, tirage, fixe)
}

/** Menu d'un jour : ce qui est prévu dans la semaine, sinon ce qu'on a gardé, sinon une proposition. */
export function menuDe(d: string, l = d === today.value ? (restantsAuj.value.split(' ').filter(Boolean) as Slot[]) : repasRestants(d)): Menu {
  const jour = plan.value[d] ?? {}
  const garde = menus.value[d] ?? {}
  const m: Menu = {}
  for (const s of l) {
    const e = jour[s] ?? (s in jour ? undefined : garde[s])
    if (e && RECIPE[e.r]) m[s] = e
  }
  const libres = l.filter((s) => !(s in jour))
  if (libres.every((s) => m[s])) return m
  const calc = calculerMenu(d, 0, l.filter((s) => jour[s] !== null), Object.fromEntries(Object.entries(m).map(([s, e]) => [s, e!.r])))
  for (const s of libres) m[s] ??= calc[s]
  return m
}
export const menuDuJour = computed<Menu>(() => menuDe(today.value))
export const garderMenu = (m: Menu, d = today.value) => set({ menus: { [d]: { ...m } } })

/** Choisit le plat d'un repas, dans la semaine s'il y est prévu, sinon dans le menu du jour. */
export function fixerPlat(d: string, s: Slot, e: { r: string; x: number } | null) {
  const jour = state.value.plan[d]
  if (jour && s in jour) return set({ plan: { ...state.value.plan, [d]: { ...jour, [s]: e } } })
  const m = { ...menuDe(d) }
  if (e) m[s] = e
  else delete m[s]
  garderMenu(m, d)
}

/* ---------- Semaine ---------- */

export const reglages = computed<Reglages>(() => {
  const r = state.value.reglages
  const c = profil.value?.creneaux ?? SLOTS
  return { repas: r?.repas.length ? r.repas : c, jours: r?.jours ?? 7, gens: r?.gens ?? 1, restes: r?.restes ?? false }
})
/** Jours à venir qui ont au moins un plat prévu. */
export const joursPrevus = computed(() => Object.keys(plan.value).filter((d) => d >= today.value && SLOTS.some((s) => plan.value[d]![s])).sort())

const joursVoulus = (du: string, r: Reglages): JourVoulu[] =>
  Array.from({ length: r.jours }, (_, i) => addDays(du, i)).map((d) => {
    const dispo = d === today.value ? repasRestants(d) : SLOTS
    return { d, cible: cibleLe(d), seance: seanceLe(d), repas: SLOTS.filter((s) => r.repas.includes(s) && dispo.includes(s)).map((slot) => ({ slot, kcal: kcalPour(slot, d) })) }
  }).filter((j) => j.repas.length)

/** Prépare les plats à partir d'une date. Ce qui était prévu avant cette date ne bouge pas. */
export function preparerSemaine(du: string, r: Reglages, tirage = 0) {
  const avant = Object.fromEntries(Object.entries(state.value.plan).filter(([d]) => d < du))
  const deja = Object.entries(avant).flatMap(([d, j]) => Object.values(j).filter((e) => e).map((e) => ({ r: e!.r, d }))).reverse()
  const neuf = composerSemaine({
    profil: profil.value!, jours: joursVoulus(du, r), favoris: favoris.value, masques: masques.value,
    historique: [...deja, ...historique.value], tirage, restes: r.restes,
  })
  set({ reglages: r, plan: { ...avant, ...neuf } })
}
/** Recompose un seul jour, sans reprendre les plats des autres. */
export function refaireJour(d: string, tirage: number) {
  const jour = state.value.plan[d]
  if (!jour) return garderMenu(calculerMenu(d, tirage), d)
  const autres = new Set(Object.entries(state.value.plan).filter(([x]) => x !== d).flatMap(([, j]) => Object.values(j).map((e) => e?.r)))
  const c = contexte('midi', d, tirage)!
  const l = repasRestants(d).filter((s) => jour[s])
  const repas = l.map((slot) => ({ slot, kcal: kcalPour(slot, d) }))
  const k = repas.reduce((a, r) => a + r.kcal, 0)
  const f = Math.min(1, k / Math.max(1, c.cible.k))
  const m = composerMenu({ ...c, reste: { k, p: c.cible.p * f, g: c.cible.g * f, l: c.cible.l * f }, plus: (r) => (autres.has(r.id) ? -6 : 0) }, repas, tirage)
  set({ plan: { ...state.value.plan, [d]: { ...jour, ...m } } })
}
/** Ajoute un jour à la semaine, avec le menu affiché. */
export const planifier = (d: string, m: Menu) => set({ plan: { ...state.value.plan, [d]: { ...state.value.plan[d], ...m } } })
export const effacerSemaine = () => set({ plan: Object.fromEntries(Object.entries(state.value.plan).filter(([d]) => d < today.value)) })
export const changerGens = (gens: number) => set({ reglages: { ...reglages.value, gens } })
export const restaurer = (p: Pick<State, 'plan' | 'courses' | 'reglages'>) => set({ plan: p.plan, courses: p.courses, reglages: p.reglages })

/** Plats à proposer à la place d'un autre : ceux qui ne sont pas déjà prévus passent devant. */
export function remplacants(d: string, s: Slot, n = 12, tirage = 0): Suggestion[] {
  const c = contexte(s, d, tirage)
  if (!c) return []
  const pris = new Set(Object.entries(plan.value).filter(([x]) => x >= today.value).flatMap(([, j]) => Object.values(j).map((e) => e?.r)))
  return recommander({ ...c, plus: (r) => (pris.has(r.id) ? -6 : 0) }, n)
}

/** Applique un changement, puis cale la semaine dessus : portions, et plats qui ne conviennent plus. */
function avecSuivi(p: Partial<State>) {
  const l = joursPrevus.value
  const avant = Object.fromEntries(l.map((d) => [d, cibleLe(d).k]))
  batch(() => {
    set(p)
    const pr = profil.value
    if (!l.length || !pr) return
    const neuf = { ...state.value.plan }
    let change = false
    for (const d of l) {
      const f = cibleLe(d).k / avant[d]!
      for (const s of SLOTS) {
        const e = neuf[d]![s]
        if (!e) continue
        const r = RECIPE[e.r]!
        let x: { r: string; x: number } | null = e
        if (!convient(r, pr.evite) || masques.value.includes(r.id)) {
          const y = remplacants(d, s, 1)[0]
          x = y ? { r: y.r.id, x: y.x } : null
        } else if (Math.abs(f - 1) > 0.02) x = { r: e.r, x: clamp(Math.round(e.x * f * 20) / 20, MIN_X, MAX_X) }
        if (x !== e) { neuf[d] = { ...neuf[d], [s]: x }; change = true; state.value = { ...state.value, plan: { ...neuf } } }
      }
    }
    if (change) set({ plan: neuf })
  })
}

/* ---------- Courses ---------- */

const courses = part('courses')
export const gens = computed(() => reglages.value.gens)
export const listeCourses = computed(() => articles(plan.value, courses.value, gens.value, today.value))
/** Le fond de placard ne compte pas : on l'a presque toujours. */
export const aPrendre = (l: Article[]) => l.filter((a) => a.y !== 'À vérifier chez toi')
export const resteCourses = computed(() => aPrendre(listeCourses.value).filter((a) => !a.ok).length)

export const cocher = (id: string) => set({ courses: cocherArticle(state.value.plan, state.value.courses, gens.value, today.value, id) })
export const toutPrendre = () => set({ courses: listeCourses.value.filter((a) => !a.ok).reduce((c, a) => cocherArticle(state.value.plan, c, gens.value, today.value, a.id), state.value.courses) })
/** Ajoute les ingrédients d'un plat, hors semaine. */
export const versCourses = (r: string, x: number) => set({ courses: { ...state.value.courses, plats: [...state.value.courses.plats, { id: uid(), r, x }] } })
export const retirerPlatCourses = (id: string) => set({ courses: { ...state.value.courses, plats: state.value.courses.plats.filter((p) => p.id !== id) } })
export function ajouterArticle(texte: string) {
  const n = texte.trim().replace(/\s+/g, ' ').slice(0, 60)
  if (n) set({ courses: { ...state.value.courses, libres: [...state.value.courses.libres, { id: uid(), n: n.charAt(0).toLocaleUpperCase('fr') + n.slice(1), y: devinerRayon(n), ok: false }] } })
}
export const retirerArticle = (id: string) => set({ courses: { ...state.value.courses, libres: state.value.courses.libres.filter((x) => x.id !== id) } })
export const solderCourses = () => set({ courses: solder(state.value.plan, state.value.courses, gens.value, today.value) })

/* ---------- Cuisine ---------- */

export const cuisiner = (c: Pick<Cuisson, 'r' | 'x' | 'n' | 's' | 'd'>) => set({ cuisson: { ...c, ing: [], faites: [], minuteurs: [], questions: [], at: Date.now() } })
export const majCuisson = (p: Partial<Cuisson>) => state.value.cuisson && set({ cuisson: { ...state.value.cuisson, ...p } })
export const finirCuisson = () => set({ cuisson: null })

/* ---------- Sauvegarde ---------- */

export const exporter = () => JSON.stringify({ app: 'assiette', le: new Date().toISOString(), etat: { ...state.value, journal: state.value.journal.map(({ photo: _, ...e }) => e), recettes: state.value.recettes.map(({ photo: _, ...e }) => e) } })

export async function importer(texte: string): Promise<boolean> {
  try {
    const s = valider(JSON.parse(texte)?.etat)
    if (!s?.profil) { inscrire(state.value.recettes); return false }
    state.value = s
    sale = true
    await flush()
    return true
  } catch {
    return false
  }
}

export async function reinitialiser() {
  clearTimeout(minuteur)
  sale = false
  await toutEffacer()
  inscrire([])
  state.value = VIDE
}

export { ecrirePhoto }
