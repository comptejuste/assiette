import { describe, expect, it } from 'vitest'
import { besoins, cibleDuJour, cibleRepas, estSeance, SLOTS, ZERO } from '../src/lib/nutrition'
import { composerSemaine, type JourVoulu } from '../src/lib/semaine'
import { aAcheter, articles, cocherArticle, devinerRayon, elaguer, enTexte, nomAchat, rayon, RAYONS, solder } from '../src/lib/courses'
import { convient, dose, MAX_X, MIN_X, RECIPE, RECIPES } from '../src/lib/recipes'
import { totalMenu } from '../src/lib/recommend'
import { addDays } from '../src/lib/dates'
import type { Courses, JourPrevu, Profile, Slot, Tag } from '../src/lib/types'

const T = '2026-12-24'
const P = (o: Partial<Profile> = {}): Profile => ({
  prenom: '', sexe: 'h', age: 25, ageLe: T, taille: 180, objectif: 'forme', rythme: 2, poidsCible: null, quotidien: 'assis',
  sport: 'muscu', jours: [0, 1, 3, 5], duree: 60, moment: 'soir', evite: [], creneaux: ['matin', 'midi', 'collation', 'soir'], cibles: null, cycler: true, ...o,
})
const jours = (p: Profile, kg: number, n = 7, repas: Slot[] = p.creneaux): JourVoulu[] =>
  Array.from({ length: n }, (_, i) => {
    const d = addDays(T, i)
    const seance = estSeance(p, {}, d)
    const cible = cibleDuJour(p, besoins(p, kg, T), seance)
    return { d, seance, cible, repas: SLOTS.filter((s) => repas.includes(s)).map((slot) => ({ slot, kcal: cibleRepas(slot, cible, ZERO, new Set(), p.creneaux, seance) })) }
  })
const semaine = (p: Profile, kg = 75, o: Partial<Parameters<typeof composerSemaine>[0]> = {}) =>
  composerSemaine({ profil: p, jours: jours(p, kg), favoris: [], masques: [], historique: [], tirage: 0, ...o })

const REGIMES: [string, Tag[]][] = [
  ['tout', []], ['végétarien', ['viande', 'porc', 'poisson', 'mer']], ['sans porc', ['porc']], ['sans lait', ['lait']], ['sans gluten', ['gluten']],
  ['végétalien', ['viande', 'porc', 'poisson', 'mer', 'lait', 'oeuf']], ['sans fruits à coque ni arachide', ['noix', 'arachide']],
]

describe('semaine', () => {
  for (const [nom, evite] of REGIMES)
    it(`tombe juste chaque jour, ${nom}`, () => {
      for (const [sexe, kg, objectif] of [['h', 82, 'muscle'], ['f', 58, 'perdre'], ['h', 70, 'forme']] as const) {
        const p = P({ sexe, objectif, evite })
        const s = semaine(p, kg)
        for (const j of jours(p, kg)) {
          const m = s[j.d]!
          expect(Object.keys(m).sort()).toEqual([...p.creneaux].sort())
          const [k, prot] = totalMenu(m)
          expect(Math.abs(k - j.cible.k) / j.cible.k, `${nom} ${sexe} ${j.d} ${k} pour ${j.cible.k}`).toBeLessThan(0.08)
          if (!evite.includes('lait')) expect(prot, `${nom} ${sexe} ${j.d}`).toBeGreaterThan(j.cible.p * 0.72)
          for (const e of Object.values(m)) {
            expect(convient(RECIPE[e!.r]!, evite)).toBe(true)
            expect(e!.x).toBeGreaterThanOrEqual(MIN_X)
            expect(e!.x).toBeLessThanOrEqual(MAX_X)
          }
        }
      }
    })
  it('ne répète ni déjeuner ni dîner, et tourne sur trois petits-déjeuners', () => {
    for (let tirage = 0; tirage < 6; tirage++) {
      const s = Object.values(semaine(P(), 75, { tirage }))
      const repas = s.flatMap((m) => [m.midi!.r, m.soir!.r])
      expect(new Set(repas).size).toBe(14)
      expect(new Set(s.map((m) => m.matin!.r)).size).toBeLessThanOrEqual(3)
      expect(new Set(s.map((m) => m.collation!.r)).size).toBeLessThanOrEqual(3)
      // pas deux fois le même petit-déjeuner à la suite
      s.slice(1).forEach((m, i) => expect(m.matin!.r).not.toBe(s[i]!.matin!.r))
    }
  })
  it('un nouveau tirage change la semaine', () => {
    const f = (tirage: number) => Object.values(semaine(P(), 75, { tirage })).map((m) => m.soir!.r)
    expect(f(0)).toEqual(f(0))
    expect(f(1).filter((r, i) => r === f(0)[i]).length).toBeLessThan(5)
  })
  it('le dîner revient le lendemain midi quand on cuisine pour deux', () => {
    const s = Object.values(semaine(P(), 75, { restes: true }))
    const pareils = s.slice(1).filter((m, i) => m.midi!.r === s[i]!.soir!.r).length
    expect(pareils).toBeGreaterThanOrEqual(4)
    const [k] = totalMenu(s[1]!)
    expect(Math.abs(k - jours(P(), 75)[1]!.cible.k) / k).toBeLessThan(0.1)
  })
  it('seulement les dîners : part normale de la journée', () => {
    const p = P()
    const s = composerSemaine({ profil: p, jours: jours(p, 75, 5, ['soir']), favoris: [], masques: [], historique: [], tirage: 0 })
    for (const j of jours(p, 75, 5, ['soir'])) {
      expect(Object.keys(s[j.d]!)).toEqual(['soir'])
      expect(Math.abs(totalMenu(s[j.d]!)[0] - j.repas[0]!.kcal)).toBeLessThan(120)
    }
  })
  it('assez rapide pour un téléphone', () => {
    semaine(P())
    const t = performance.now()
    for (let i = 0; i < 5; i++) semaine(P(), 75, { tirage: i })
    const ms = (performance.now() - t) / 5
    console.info(`semaine composée en ${ms.toFixed(0)} ms`)
    expect(ms).toBeLessThan(400)
  })
})

const vide: Courses = { plats: [], libres: [], pris: {} }
const J = (n: number) => addDays(T, n)

describe('courses', () => {
  const plan: Record<string, JourPrevu> = { [T]: { soir: { r: 'dahl-corail', x: 1 } }, [J(1)]: { soir: { r: 'bowl-saumon', x: 1 }, midi: null }, [J(2)]: { midi: { r: 'crevettes-ail', x: 1 } } }
  const g = (r: string, id: string) => dose(RECIPE[r]!, 1).i.find(([i]) => i === id)?.[1] ?? 0
  const riz = g('dahl-corail', 'riz') + g('bowl-saumon', 'riz') + g('crevettes-ail', 'riz')

  it('additionne les ingrédients des plats', () => {
    const l = articles(plan, vide, 1, T)
    const r = l.find((a) => a.id === 'riz')!
    expect(r.qte).toBe(aAcheter('riz', riz))
    expect(r.pour.length).toBe(3)
    expect(articles(plan, vide, 3, T).find((a) => a.id === 'riz')!.qte).toBe(aAcheter('riz', riz * 3))
    // rangés dans l'ordre du magasin
    const o = l.map((a) => RAYONS.indexOf(a.y))
    expect(o).toEqual([...o].sort((a, b) => a - b))
  })
  it('coche, décoche, et garde la coche quand les jours passent', () => {
    let c = cocherArticle(plan, vide, 1, T, 'riz')
    expect(articles(plan, c, 1, T).find((a) => a.id === 'riz')!.ok).toBe(true)
    expect(articles(plan, c, 1, J(1)).find((a) => a.id === 'riz')!.ok).toBe(true)
    c = cocherArticle(plan, c, 1, T, 'riz')
    expect(articles(plan, c, 1, T).find((a) => a.id === 'riz')!.ok).toBe(false)
    expect(c.pris).toEqual({})
  })
  it('redemande seulement ce qui manque après un changement de plat', () => {
    const c = cocherArticle(plan, vide, 1, T, 'riz')
    const plus = { ...plan, [J(3)]: { soir: { r: 'curry-pois-chiches', x: 1 } } }
    const r = articles(plus, c, 1, T).find((a) => a.id === 'riz')!
    expect(r.ok).toBe(false)
    expect(r.qte).toBe(aAcheter('riz', g('curry-pois-chiches', 'riz')))
    const moins = { ...plan, [J(2)]: { midi: null } }
    expect(articles(moins, vide, 1, T).some((a) => a.id === 'crevettes')).toBe(false)
  })
  it('oublie les ingrédients des jours passés', () => {
    expect(articles(plan, vide, 1, T).some((a) => a.id === 'lentilles-corail')).toBe(true)
    expect(articles(plan, vide, 1, J(1)).some((a) => a.id === 'lentilles-corail')).toBe(false)
  })
  it('le ménage des vieux jours ne change pas la liste', () => {
    let c = cocherArticle(plan, vide, 1, T, 'riz')
    c = cocherArticle(plan, c, 1, T, 'saumon')
    const avant = articles(plan, c, 1, J(2))
    const e = elaguer(plan, c, 1, J(2))
    expect(Object.keys(e.plan)).toEqual([J(2)])
    expect(articles(e.plan, e.courses, 1, J(2))).toEqual(avant)
  })
  it('une nouvelle semaine redemande le même ingrédient', () => {
    const c = cocherArticle({ [T]: { soir: { r: 'dahl-corail', x: 1 } } }, vide, 1, T, 'riz')
    const suite = { [T]: { soir: { r: 'dahl-corail', x: 1 } }, [J(7)]: { soir: { r: 'crevettes-ail', x: 1 } } }
    const r = articles(suite, c, 1, J(5)).find((a) => a.id === 'riz')!
    expect([r.ok, r.qte]).toEqual([false, aAcheter('riz', g('crevettes-ail', 'riz'))])
  })
  it('articles à la main et plats ajoutés', () => {
    let c: Courses = { plats: [{ id: 'p1', r: 'chakchouka', x: 1 }], libres: [{ id: 'l1', n: 'Papier toilette', y: 'Divers', ok: false }], pris: {} }
    c = cocherArticle({}, c, 1, T, 'l1')
    expect(c.libres[0]!.ok).toBe(true)
    for (const a of articles({}, c, 1, T)) if (!a.ok) c = cocherArticle({}, c, 1, T, a.id)
    expect(articles({}, c, 1, T).every((a) => a.ok)).toBe(true)
    expect(solder({}, c, 1, T)).toEqual(vide)
    expect(devinerRayon('lait')).toBe('Produits frais')
    expect(devinerRayon('Tomates')).toBe('Fruits et légumes')
    expect(devinerRayon('papier toilette')).toBe('Divers')
  })
  it('des quantités qu’on peut acheter, pour chaque ingrédient', () => {
    const l: string[] = []
    for (const r of RECIPES) for (const [id, q] of dose(r, 1).i) {
      const a = aAcheter(id, q)
      if (rayon(id) === 'À vérifier chez toi') expect(a).toBe('')
      else expect(a, id).toMatch(/^\d/)
      l.push(`${nomAchat(id)} : ${a}`)
    }
    expect(aAcheter('oeuf', 300)).toBe('6')
    expect(aAcheter('oignon', 105)).toBe('1')
    expect(aAcheter('oignon', 125)).toBe('2')
    expect(aAcheter('riz', 1180)).toBe('1,2 kg')
    expect(aAcheter('lait', 230)).toBe('250 ml')
    expect(aAcheter('tomates-concassees', 600)).toBe('2 boîtes')
    expect(aAcheter('persil', 12)).toBe('1 bouquet')
    expect(enTexte(articles(plan, vide, 1, T))).toContain('Fruits et légumes\n- ')
  })
})
