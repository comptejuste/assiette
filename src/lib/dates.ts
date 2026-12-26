export const JOUR = 86_400_000

const pad = (n: number) => String(n).padStart(2, '0')

/** Date locale au format AAAA-MM-JJ. */
export const iso = (d: Date = new Date()): string => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

/** Midi local, pour éviter les pièges du changement d'heure. */
export const parse = (s: string): Date => {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y!, m! - 1, d!, 12)
}

export const addDays = (s: string, n: number): string => {
  const d = parse(s)
  d.setDate(d.getDate() + n)
  return iso(d)
}

export const diffDays = (a: string, b: string): number => Math.round((parse(b).getTime() - parse(a).getTime()) / JOUR)

/** Lundi = 0 … dimanche = 6. */
export const weekday = (s: string): number => (parse(s).getDay() + 6) % 7

export const monday = (s: string): string => addDays(s, -weekday(s))

export const month = (s: string): number => parse(s).getMonth() + 1

const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('fr-FR', o)
const fLong = f({ weekday: 'long', day: 'numeric', month: 'long' })
const fShort = f({ day: 'numeric', month: 'short' })
const fMid = f({ day: 'numeric', month: 'long' })
const fDay = f({ weekday: 'long' })
const fYear = f({ day: 'numeric', month: 'long', year: 'numeric' })

export const dateLongue = (s: string) => fLong.format(parse(s))
export const dateCourte = (s: string) => fShort.format(parse(s)).replace('.', '')
export const dateMoyenne = (s: string) => fMid.format(parse(s))
export const dateAnnee = (s: string) => fYear.format(parse(s))
export const nomJour = (s: string) => fDay.format(parse(s))

export const JOURS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche']
export const JOURS_LETTRE = ['L', 'M', 'M', 'J', 'V', 'S', 'D']

export function dateRelative(s: string, today: string): string {
  const n = diffDays(s, today)
  if (n === 0) return 'Aujourd’hui'
  if (n === 1) return 'Hier'
  if (n === -1) return 'Demain'
  const t = n > 1 && n < 7 ? nomJour(s) : dateLongue(s)
  return t.charAt(0).toUpperCase() + t.slice(1)
}
