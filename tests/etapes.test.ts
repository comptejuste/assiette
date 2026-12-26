import { describe, expect, test } from 'vitest'
import { chrono, decouper, decouperTout } from '../src/lib/etapes'
import { GLOSSAIRE } from '../src/lib/glossaire'
import { RECIPES } from '../src/data/recipes'

const min = (t: string) => decouper(t).filter((b) => b.ms).map((b) => b.ms! / 60_000)

describe('étapes', () => {
  test('durées', () => {
    expect(min('Cuis 5 minutes.')).toEqual([5])
    expect(min('Cuis-les 2 à 3 minutes en remuant.')).toEqual([2])
    expect(min('Cuis 1 minute 30 au micro-ondes et attends 1 minute.')).toEqual([1.5, 1])
    expect(min('Mijote 1 heure 30 à feu doux.')).toEqual([1.5 * 60])
    expect(min('Mixe 40 secondes.')).toEqual([40 / 60])
    expect(min('4 minutes côté peau puis 2 minutes de l’autre')).toEqual([4, 2])
    expect(min('Ajoute-les les 10 dernières minutes.')).toEqual([])
    expect(min('Laisse au frigo toute la nuit.')).toEqual([])
    expect(min('Verse 300 ml d’eau. Four à 200 °C.')).toEqual([])
  })
  test('le texte reste entier', () => {
    for (const r of RECIPES) decouperTout(r.e).forEach((l, i) => expect(l.map((b) => b.t).join('')).toBe(r.e[i]))
  })
  test('chaque durée écrite donne un minuteur', () => {
    for (const r of RECIPES) for (const t of r.e) {
      const n = (t.match(/\d+ (?:seconde|minute|heure)/g) ?? []).length
      expect(decouper(t).filter((b) => b.ms).length, `${r.id} : ${t}`).toBe(n)
    }
  })
  test('mots expliqués une fois par recette, tous utiles', () => {
    const vus = new Map<number, number>()
    for (const r of RECIPES) {
      const l = decouperTout(r.e).flat().flatMap((b) => (b.g === undefined ? [] : [b.g]))
      expect(new Set(l).size).toBe(l.length)
      l.forEach((g) => vus.set(g, (vus.get(g) ?? 0) + 1))
    }
    expect(GLOSSAIRE.filter((_, i) => !vus.has(i)).map((x) => x.n)).toEqual([])
  })
  test('chrono', () => {
    expect(chrono(485_000)).toBe('8:05')
    expect(chrono(5_400_000)).toBe('1:30:00')
    expect(chrono(-3)).toBe('0:00')
  })
})
