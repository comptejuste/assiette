import { describe, expect, it } from 'vitest'
import { FOOD, FOODS, chercher } from '../src/lib/foods'
import { RECIPES, ajuster, convient, dose, etiquettes, famille } from '../src/lib/recipes'
import { ageAt, autourSeance, besoins, cibleDuJour, cibleRepas, imc, metabolisme, parts, projection, slotDeLHeure, tendance, zoneImc, zonesImc } from '../src/lib/nutrition'
import { composerMenu, recommander, totalMenu, type Contexte } from '../src/lib/recommend'
import { quantite, snap } from '../src/lib/qty'
import { addDays, diffDays, monday, weekday } from '../src/lib/dates'
import type { Objectif, Profile, Slot } from '../src/lib/types'

const T = '2026-12-24' // jeudi
const P = (o: Partial<Profile> = {}): Profile => ({
  prenom: '', sexe: 'h', age: 25, ageLe: T, taille: 180, objectif: 'forme', rythme: 2, poidsCible: null, quotidien: 'assis',
  sport: 'muscu', jours: [0, 1, 3, 5], duree: 60, moment: 'soir', evite: [], creneaux: ['matin', 'midi', 'collation', 'soir'], cibles: null, cycler: true, ...o,
})

describe('dates', () => {
  it('semaine et décalages', () => {
    expect(weekday(T)).toBe(3)
    expect(monday(T)).toBe('2026-12-21')
    expect(addDays('2026-03-28', 2)).toBe('2026-03-30') // passage à l'heure d'été
    expect(diffDays('2026-10-24', '2026-10-26')).toBe(2)
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
  })
})

describe('IMC et métabolisme', () => {
  it('valeurs connues', () => {
    expect(imc(75, 180)).toBeCloseTo(23.15, 2)
    expect(metabolisme('h', 75, 180, 25)).toBe(1755)
    expect(metabolisme('f', 60, 165, 30)).toBeCloseTo(1320.25, 2)
    expect(metabolisme('h', 60, 172, 16)).toBeCloseTo(17.686 * 60 + 658.2, 3)
  })
  it('seuils adultes et mineurs', () => {
    expect(zoneImc(24.9, zonesImc('h', 30))).toBe('normal')
    expect(zoneImc(25, zonesImc('h', 30))).toBe('haut')
    expect(zoneImc(18, zonesImc('h', 16))).toBe('normal')
    expect(zoneImc(18, zonesImc('h', 20))).toBe('bas')
    expect(zoneImc(24.4, zonesImc('f', 16))).toBe('haut')
  })
  it('l’âge avance avec le temps', () => {
    expect(ageAt({ age: 17, ageLe: '2026-01-10' }, '2027-01-09')).toBe(17)
    expect(ageAt({ age: 17, ageLe: '2026-01-10' }, '2027-01-11')).toBe(18)
  })
})

describe('cibles', () => {
  it('perte, maintien et prise dans le bon ordre', () => {
    const k = (o: Objectif) => besoins(P({ objectif: o }), 80, T).moyenne.k
    expect(k('perdre')).toBeLessThan(k('forme'))
    expect(k('muscle')).toBeGreaterThan(k('forme'))
  })
  it('ne descend jamais sous le métabolisme de base ni sous 1200 / 1500', () => {
    for (const sexe of ['h', 'f'] as const) for (const kg of [48, 60, 80, 110, 150]) for (const taille of [150, 165, 185]) for (const age of [18, 40, 75]) for (const rythme of [1, 2, 3] as const) {
      const p = P({ sexe, taille, age, rythme, objectif: 'perdre', jours: [], quotidien: 'assis' })
      const b = besoins(p, kg, T)
      expect(b.moyenne.k + 6).toBeGreaterThanOrEqual(Math.min(b.depense, Math.max(b.base, sexe === 'h' ? 1500 : 1200)))
      expect(b.ajust).toBeLessThanOrEqual(0)
      expect(-b.ajust).toBeLessThanOrEqual(b.depense * 0.25 + 1)
    }
  })
  it('garde-fous : IMC bas et mineurs', () => {
    expect(besoins(P({ objectif: 'perdre' }), 55, T)).toMatchObject({ applique: 'forme', alerte: 'imc-bas', ajust: 0 })
    expect(besoins(P({ objectif: 'perdre', age: 16, taille: 175 }), 65, T)).toMatchObject({ applique: 'forme', alerte: 'mineur', ajust: 0 })
    const b = besoins(P({ objectif: 'perdre', age: 16, taille: 175, rythme: 3 }), 85, T)
    expect(b.alerte).toBe('mineur-doux')
    expect(-b.ajust / b.depense).toBeLessThan(0.07)
  })
  it('macros cohérentes avec les calories', () => {
    for (const o of ['perdre', 'forme', 'muscle', 'perf'] as const) for (const kg of [50, 70, 95, 140]) {
      const m = besoins(P({ objectif: o }), kg, T).moyenne
      expect(Math.abs(m.p * 4 + m.g * 4 + m.l * 9 - m.k)).toBeLessThan(15)
      expect(m.g).toBeGreaterThan(60)
      expect((m.l * 9) / m.k).toBeGreaterThan(0.24)
      expect((m.l * 9) / m.k).toBeLessThan(0.36)
    }
  })
  it('jours de séance et de repos : même moyenne sur la semaine', () => {
    const p = P()
    const b = besoins(p, 75, T)
    const s = cibleDuJour(p, b, true).k
    const r = cibleDuJour(p, b, false).k
    expect(s).toBeGreaterThan(r)
    expect(Math.abs((s * 4 + r * 3) / 7 - b.moyenne.k)).toBeLessThan(12)
  })
  it('répartition des repas', () => {
    expect(Object.values(parts(['matin', 'midi', 'collation', 'soir'], false)).reduce((a, b) => a + b)).toBeCloseTo(1)
    expect(parts(['midi', 'soir'], false).matin).toBe(0)
    const c = { k: 2400, p: 140, g: 260, l: 80 }
    const tous: Slot[] = ['matin', 'midi', 'collation', 'soir']
    // rien noté à midi : on suppose le petit-déjeuner pris
    expect(cibleRepas('midi', c, [0, 0, 0, 0, 0], new Set(), tous, false)).toBeCloseTo(0.34 * 2400, 0)
    // gros écart à midi : le dîner baisse, mais reste un vrai repas
    const d = cibleRepas('soir', c, [2300, 0, 0, 0, 0], new Set<Slot>(['matin', 'midi', 'collation']), tous, false)
    expect(d).toBeGreaterThan(0.6 * 0.3 * 2400)
    expect(slotDeLHeure(20, tous)).toBe('soir')
    expect(slotDeLHeure(8, ['midi', 'soir'])).toBe('midi')
    expect(slotDeLHeure(23, ['matin', 'midi'])).toBe('midi')
  })
  it('projection et tendance', () => {
    expect(projection(80, 76, -0.4, T)).toBe(addDays(T, 70))
    expect(projection(80, 84, -0.4, T)).toBeNull()
    expect(projection(80, 76, 0, T)).toBeNull()
    const t = tendance([{ d: '2026-12-03', kg: 79 }, { d: '2026-12-01', kg: 80 }, { d: '2026-12-02', kg: 82 }])
    expect(t.map((x) => x.d)).toEqual(['2026-12-01', '2026-12-02', '2026-12-03'])
    expect(t[1]!.kg).toBeLessThan(80.5)
  })
})

describe('aliments et recettes', () => {
  it('valeurs plausibles et étiquettes propres', () => {
    for (const f of FOODS) {
      expect(f.v.every((x) => Number.isFinite(x) && x >= 0), f.id).toBe(true)
      expect(f.v[1] + f.v[2] + f.v[3] + f.v[4], f.id).toBeLessThanOrEqual(101.5)
      expect(f.v[0], f.id).toBeLessThanOrEqual(900)
      if (f.t?.includes('porc')) expect(f.t, f.id).toContain('viande')
    }
  })
  it('chaque recette est complète', () => {
    for (const r of RECIPES) {
      for (const [id] of r.i) expect(FOOD[id], `${r.id} ${id}`).toBeTruthy()
      expect(new Set(r.i.map((x) => x[0])).size, r.id).toBe(r.i.length)
      expect(r.e.length, r.id).toBeGreaterThan(0)
      const [k, p] = dose(r).v
      if (r.s.includes('soir') || r.s[0] === 'midi') { expect(k, r.id).toBeGreaterThan(430); expect(k, r.id).toBeLessThan(720); expect(p, r.id).toBeGreaterThanOrEqual(20) }
      if (r.s[0] === 'collation') { expect(k, r.id).toBeGreaterThan(170); expect(k, r.id).toBeLessThan(400) }
      expect(famille(r), r.id).not.toBe('')
    }
    expect(new Set(RECIPES.map((r) => r.id)).size).toBe(RECIPES.length)
  })
  it('ajuste les portions à la cible', () => {
    for (const r of RECIPES) for (const f of [0.75, 1, 1.4]) {
      const k = dose(r).v[0] * f
      // les collations à l'unité (deux œufs, trois galettes) tombent moins juste
      expect(Math.abs(ajuster(r, k).v[0] - k) / k, `${r.id} ×${f}`).toBeLessThan(r.s[0] === 'collation' ? 0.36 : 0.13)
    }
  })
  it('régimes : il reste du choix partout', () => {
    for (const evite of [['porc'], ['viande', 'porc', 'poisson', 'mer'], ['viande', 'porc', 'poisson', 'mer', 'lait', 'oeuf'], ['gluten'], ['lait']] as const)
      for (const s of ['matin', 'midi', 'collation', 'soir'] as const) {
        const n = RECIPES.filter((r) => r.s.includes(s) && convient(r, [...evite])).length
        expect(n, `${evite} ${s}`).toBeGreaterThanOrEqual(s === 'matin' ? 2 : 3)
      }
    expect(etiquettes(RECIPES.find((r) => r.id === 'galette-bretonne')!).has('porc')).toBe(true)
  })
  it('quantités lisibles', () => {
    expect(quantite(FOOD['oeuf']!, 150)).toEqual({ main: '3 œufs', sub: '150 g' })
    expect(quantite(FOOD['avocat']!, 70)).toEqual({ main: '½ avocat', sub: '70 g' })
    expect(quantite(FOOD['huile-olive']!, 10)).toEqual({ main: '1 c. à soupe', sub: '10 g' })
    expect(quantite(FOOD['huile-olive']!, 4)).toEqual({ main: '1 c. à café', sub: '4 g' })
    expect(quantite(FOOD['poulet']!, 160)).toEqual({ main: '160 g' })
    expect(quantite(FOOD['lait']!, 250)).toEqual({ main: '250 ml' })
    expect(snap('oeuf', 180)).toBe(200)
    expect(snap('riz', 83)).toBe(85)
  })
})

describe('recherche', () => {
  const premier = (q: string) => chercher(q)[0]?.id
  it('trouve ce qu’on tape', () => {
    expect(premier('œuf')).toBe('oeuf')
    expect(premier('oeufs durs')).toBe('oeuf-dur')
    expect(premier('riz')).toBe('riz-cuit')
    expect(premier('nutella')).toBe('pate-tartiner')
    expect(premier('coca')).toBe('cola')
    expect(premier('kebab')).toBe('kebab')
    expect(premier('steak hache')).toMatch(/^steak-cuit/)
    expect(chercher('creme fraiche').slice(0, 2).map((f) => f.id)).toContain('creme')
    expect(chercher('zzzz')).toEqual([])
    expect(chercher('   ')).toEqual([])
  })
})

describe('recommandations', () => {
  const cible = { k: 2400, p: 150, g: 260, l: 80 }
  const C = (o: Partial<Contexte> = {}): Contexte => ({ profil: P(), date: T, slot: 'soir', kcal: 720, reste: { k: 720, p: 45, g: 80, l: 25 }, cible, seance: false, favoris: [], masques: [], historique: [], ...o })
  it('stables dans la journée, différentes d’un jour à l’autre', () => {
    const a = recommander(C()).map((x) => x.r.id)
    expect(recommander(C()).map((x) => x.r.id)).toEqual(a)
    const jours = new Set(Array.from({ length: 10 }, (_, i) => recommander(C({ date: addDays(T, i) }))[0]!.r.id))
    expect(jours.size).toBeGreaterThan(3)
  })
  it('respectent les exclusions, l’historique et la saison', () => {
    const l = recommander(C({ profil: P({ evite: ['viande', 'porc', 'poisson', 'mer'] }) }), 20)
    expect(l.length).toBeGreaterThan(5)
    for (const x of l) expect(etiquettes(x.r).has('viande')).toBe(false)
    const top = recommander(C())[0]!.r.id
    expect(recommander(C({ historique: [{ r: top, d: addDays(T, -1) }] })).slice(0, 3).map((x) => x.r.id)).not.toContain(top)
    expect(recommander(C({ masques: [top] }), 60).map((x) => x.r.id)).not.toContain(top)
    expect(recommander(C()).slice(0, 5).map((x) => x.r.id)).not.toContain('saumon-asperges')
  })
  it('visent les calories du repas', () => {
    for (const kcal of [450, 650, 850, 1050]) for (const x of recommander(C({ kcal })).slice(0, 5)) expect(Math.abs(x.v[0] - kcal) / kcal).toBeLessThan(0.15)
  })
  it('mettent en avant le bon plat autour de la séance', () => {
    const l = recommander(C({ seance: true }), 4)
    expect(l.filter((x) => x.r.k?.includes('apres')).length).toBeGreaterThanOrEqual(2)
    expect(l.some((x) => x.raison.startsWith('Après ta séance'))).toBe(true)
    expect(autourSeance('soir')).toEqual({ avant: 'collation', apres: 'soir' })
  })
  it('composent une journée proche de la cible', () => {
    for (const o of ['perdre', 'forme', 'muscle', 'perf'] as const) for (const kg of [58, 75, 92]) for (const evite of [[], ['viande', 'porc', 'poisson', 'mer']] as Profile['evite'][]) {
      const profil = P({ objectif: o, evite })
      const cible = besoins(profil, kg, T).moyenne
      const w = parts(profil.creneaux, false)
      const repas = profil.creneaux.map((slot) => ({ slot, kcal: w[slot] * cible.k }))
      const t0 = performance.now()
      const m = composerMenu({ profil, date: T, reste: cible, cible, seance: false, favoris: [], masques: [], historique: [] }, repas, 1)
      expect(performance.now() - t0).toBeLessThan(400)
      const v = totalMenu(m)
      expect(Object.keys(m).length).toBe(4)
      expect(Math.abs(v[0] - cible.k) / cible.k, `${o} ${kg} kcal`).toBeLessThan(0.08)
      expect(v[1] / cible.p, `${o} ${kg} ${evite.length ? 'végé' : ''} prot ${Math.round(v[1])}/${cible.p}`).toBeGreaterThan(evite.length ? 0.7 : 0.85)
    }
  })
})
