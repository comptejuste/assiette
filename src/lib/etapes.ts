import { GLOSSAIRE } from './glossaire'

export interface Bout { t: string; /** durée d'un minuteur */ ms?: number; /** rang dans le glossaire */ g?: number }

const DUREE = /(\d+)(?: à (\d+))? (secondes?|minutes?|heures?)(?: (\d+)(?! (?:à \d+ )?(?:secondes?|minutes?|heures?|c\.|g |ml|cl))(?=[\s.,]|$))?/g
const UNITE = { s: 1000, m: 60_000, h: 3_600_000 }
const MOTS = new RegExp(`(^|[^\\p{L}])(${GLOSSAIRE.map((x) => `(${x.m})`).join('|')})(?!\\p{L})`, 'giu')

/** Coupe le texte d'une étape en morceaux : texte, durées à lancer, mots expliqués.
    `vus` retient les mots déjà expliqués plus haut dans la recette. */
export function decouper(texte: string, vus = new Set<number>()): Bout[] {
  const marques: { i: number; f: number; b: Bout }[] = []
  for (const m of texte.matchAll(DUREE)) {
    const u = m[3]![0] as keyof typeof UNITE
    // « 2 minutes 30 », « 1 heure 30 » : le second nombre est dans l'unité du dessous
    const ms = Number(m[1]) * UNITE[u] + Number(m[4] ?? 0) * (u === 'h' ? UNITE.m : UNITE.s)
    marques.push({ i: m.index, f: m.index + m[0].length, b: { t: m[0], ms } })
  }
  for (const m of texte.matchAll(MOTS)) {
    const g = m.slice(3).findIndex((x) => x !== undefined)
    if (vus.has(g)) continue
    vus.add(g)
    const i = m.index + m[1]!.length
    marques.push({ i, f: i + m[2]!.length, b: { t: m[2]!, g } })
  }
  marques.sort((a, b) => a.i - b.i)
  const out: Bout[] = []
  let ici = 0
  for (const { i, f, b } of marques) {
    if (i < ici) continue
    if (i > ici) out.push({ t: texte.slice(ici, i) })
    out.push(b)
    ici = f
  }
  if (ici < texte.length) out.push({ t: texte.slice(ici) })
  return out
}

/** Les étapes d'une recette, chaque mot n'étant expliqué qu'une fois. */
export function decouperTout(l: readonly string[]): Bout[][] {
  const vus = new Set<number>()
  return l.map((t) => decouper(t, vus))
}

/** 8:05, ou 1:30:00 au-delà d'une heure. */
export function chrono(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const d = (n: number) => String(n).padStart(2, '0')
  return h ? `${h}:${d(m)}:${d(s % 60)}` : `${m}:${d(s % 60)}`
}
