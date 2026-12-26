import Anthropic from '@anthropic-ai/sdk'
import { getStore } from '@netlify/blobs'

export type Code = 'quota' | 'trop' | 'refus' | 'panne' | 'lien'
export const repondre = (corps: object, status = 200) => Response.json(corps, { status, headers: { 'cache-control': 'no-store' } })
export const echec = (code: Code, status: number) => repondre({ code }, status)
const reglage = (nom: string, defaut: number) => {
  const n = Number(Netlify.env.get(nom) || NaN)
  return Number.isFinite(n) && n >= 0 ? n : defaut
}

/** L'app est publiée là. */
const APP = 'https://comptejuste.github.io'
/** Autorise l'app, et elle seule, à lire les réponses. */
export const pourApp = (f: (req: Request) => Promise<Response>) => async (req: Request) => {
  const r = await f(req)
  r.headers.set('vary', 'origin')
  if (req.headers.get('origin') === APP) r.headers.set('access-control-allow-origin', APP)
  return r
}

/** L'IA est payée par le propriétaire du site : seules l'app et ce site y ont droit. */
export function memeSite(req: Request): boolean {
  if (req.headers.get('origin') === APP) return true
  try {
    return new URL(req.headers.get('origin') ?? '').host === new URL(req.url).host
  } catch {
    return false
  }
}

const PLAFONDS = { scans: ['SCANS_PAR_MOIS', 'SCANS_PAR_JOUR'], questions: ['QUESTIONS_PAR_MOIS', 'QUESTIONS_PAR_JOUR'], recettes: ['RECETTES_PAR_MOIS', 'RECETTES_PAR_JOUR'] } as const

/** Plafonds du jour et du mois, tous appareils confondus. */
export async function compter(quoi: keyof typeof PLAFONDS): Promise<boolean> {
  const s = getStore({ name: quoi, consistency: 'strong' })
  const jour = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' })
  const [mois, parJour] = PLAFONDS[quoi]
  return (await unDePlus(s, `mois-${jour.slice(0, 7)}`, reglage(mois, 400))) && (await unDePlus(s, `jour-${jour}`, reglage(parJour, 40)))
}

async function unDePlus(s: ReturnType<typeof getStore>, cle: string, max: number): Promise<boolean> {
  for (let i = 0; i < 6; i++) {
    const r = await s.getWithMetadata(cle, { type: 'text' })
    const n = Number(r?.data ?? 0)
    if (n >= max) return false
    // écriture refusée si une autre demande est passée entre-temps : on relit
    const w = await s.set(cle, String(n + 1), r?.etag ? { onlyIfMatch: r.etag } : { onlyIfNew: true })
    if (w.modified) return true
  }
  return false
}

export function traduire(ou: string, e: unknown): Response {
  if (e instanceof Anthropic.APIError) console.error(ou, e.status ?? e.name, e.message.slice(0, 300))
  else console.error(ou, (e as Error).name, (e as Error).message)
  return e instanceof Anthropic.RateLimitError ? echec('trop', 429) : echec('panne', 502)
}
