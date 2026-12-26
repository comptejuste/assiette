import type { Item, Perso, Vals } from './types'
import type { RecetteLue } from '../../netlify/lib/recette'
import { base64 } from './image'
import { delai } from './reseau'

export type Confiance = 'bonne' | 'moyenne' | 'faible'
export interface Analyse { nom: string; items: Item[]; confiance: Confiance; remarque: string }

export type Motif = 'reseau' | 'quota' | 'trop' | 'vide' | 'refus' | 'panne' | 'lien' | 'muet' | 'ferme'
export class Echec extends Error {
  constructor(public motif: Motif, public titre = '') { super(motif) }
}

export const MESSAGE: Record<Motif, { t: string; d: string }> = {
  reseau: { t: 'Pas de connexion', d: 'Le scan a besoin d’internet. En attendant, tu peux chercher tes aliments à la main.' },
  quota: { t: 'Plus de scans pour aujourd’hui', d: 'La limite du jour est atteinte. Elle repart à zéro demain ; la recherche et les codes-barres marchent toujours.' },
  trop: { t: 'Doucement', d: 'Trop de scans d’affilée. Réessaie dans une minute.' },
  vide: { t: 'Rien à manger là-dedans', d: 'Je ne vois pas de plat sur cette photo. Reprends-la d’un peu plus haut, avec de la lumière.' },
  refus: { t: 'Analyse impossible', d: 'Cette photo n’a pas pu être analysée. Essaie avec une autre, ou décris ton plat à l’écrit.' },
  panne: { t: 'L’analyse n’a pas abouti', d: 'Le service ne répond pas correctement. Réessaie dans un instant.' },
  lien: { t: 'Lien non reconnu', d: 'Vérifie que tu as copié le lien en entier.' },
  muet: { t: 'Pas de recette écrite ici', d: 'Colle la recette ou envoie une capture d’écran.' },
  ferme: { t: 'Page impossible à lire', d: 'Colle la recette ou envoie une capture d’écran.' },
}

/** L'IA tourne chez Netlify, l'app est sur GitHub Pages. Sur l'ordinateur, tout est au même endroit. */
const SERVEUR = /^(localhost|127\.)/.test(location.hostname) ? '' : 'https://assiette-sport.netlify.app'

/** Les mêmes ennuis, dits pour une question de cuisine. */
export const ENNUI: Record<Motif, string> = {
  reseau: 'Pas de connexion. Les étapes et les minuteurs marchent quand même.',
  quota: 'La limite de questions du jour est atteinte. Elle repart à zéro demain.',
  trop: 'Trop de questions d’affilée. Réessaie dans une minute.',
  vide: 'Je n’ai pas compris. Tourne ta question autrement.',
  refus: 'Je ne peux pas répondre à ça. Tourne ta question autrement.',
  panne: 'Le service ne répond pas. Réessaie dans un instant.',
  lien: 'Lien non reconnu.', muet: 'Pas de recette ici.', ferme: 'Page impossible à lire.',
}

async function appel<T>(corps: object, signal?: AbortSignal, ou = '/api/analyse'): Promise<T> {
  if (!navigator.onLine) throw new Echec('reseau')
  let r: Response
  const d = delai(58_000, signal)
  try {
    r = await fetch(SERVEUR + ou, { method: 'POST', headers: { 'content-type': 'text/plain' }, body: JSON.stringify(corps), signal: d.signal })
  } catch (e) {
    if (d.expire) throw new Echec('panne')
    if ((e as Error).name === 'AbortError') throw e
    throw new Echec('reseau')
  } finally {
    d.fin()
  }
  if (r.status === 429) {
    const c = await r.json().catch(() => null)
    throw new Echec(c?.code === 'quota' ? 'quota' : 'trop')
  }
  const j = await r.json().catch(() => null)
  if (!r.ok || !j) throw new Echec(j?.code in MESSAGE ? j.code : 'panne', typeof j?.titre === 'string' ? j.titre : '')
  return j as T
}

interface Brut { nom: string; confiance: Confiance; remarque: string; items: { n: string; q: number; v: number[] }[] }
const lire = (b: Brut): Analyse => {
  if (!b.items?.length) throw new Echec('vide')
  return { nom: b.nom, confiance: b.confiance, remarque: b.remarque ?? '', items: b.items.map((i) => ({ n: i.n, q: i.q, v: i.v as Vals })) }
}

export const analyserPhoto = async (photo: Blob, note?: string, signal?: AbortSignal) =>
  lire(await appel<Brut>({ mode: 'photo', image: await base64(photo), note }, signal))
export const analyserTexte = async (texte: string, signal?: AbortSignal) => lire(await appel<Brut>({ mode: 'texte', texte }, signal))
export const lireFrigo = async (photo: Blob, signal?: AbortSignal) =>
  (await appel<{ ids: string[] }>({ mode: 'frigo', image: await base64(photo) }, signal)).ids

export type Importee = RecetteLue & { source: { ou: Perso['ou']; url: string; auteur: string } | null; image?: string }
export const lireRecette = async (d: { url?: string; texte?: string; photo?: Blob; deviner?: boolean }, signal?: AbortSignal) =>
  appel<Importee>({ url: d.url, texte: d.texte, deviner: d.deviner, image: d.photo && (await base64(d.photo)) }, signal, '/api/recette')

export const demander = async (corps: { r: string; perso?: { n: string; i: [string, number][]; e: string[] }; x: number; n: number; e: number; evite: string[]; q: string; h: { q: string; r: string }[] }, signal?: AbortSignal) =>
  (await appel<{ r: string }>(corps, signal, '/api/question')).r
