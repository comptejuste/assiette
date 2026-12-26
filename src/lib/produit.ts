import { delai } from './reseau'
import type { Food, Vals } from './types'

/** Produit emballé, depuis la base ouverte Open Food Facts. */

const CHAMPS = 'code,product_name,product_name_fr,generic_name_fr,brands,quantity,product_quantity,serving_size,serving_quantity,nutriments,nutrition_data_per'

const num = (x: unknown): number | undefined => {
  const n = typeof x === 'string' ? parseFloat(x.replace(',', '.')) : typeof x === 'number' ? x : NaN
  return Number.isFinite(n) && n >= 0 ? n : undefined
}

export type Resultat = { etat: 'ok'; f: Food } | { etat: 'incomplet'; nom: string; marque?: string; code: string } | { etat: 'inconnu'; code: string } | { etat: 'reseau' }

interface Brut { status?: number | string; product?: Record<string, unknown> }

export function lireProduit(code: string, j: Brut): Resultat {
  const p = j.product
  if (!p) return { etat: 'inconnu', code }
  const nom = String(p.product_name_fr || p.product_name || p.generic_name_fr || '').trim()
  const marque = String(p.brands || '').split(',')[0]!.trim() || undefined
  const n = (p.nutriments ?? {}) as Record<string, unknown>
  const kj = num(n['energy-kj_100g']) ?? num(n['energy_100g'])
  const P = num(n.proteins_100g)
  const G = num(n.carbohydrates_100g)
  const L = num(n.fat_100g)
  const F = num(n.fiber_100g)
  let k = num(n['energy-kcal_100g']) ?? (kj !== undefined ? kj / 4.184 : undefined)
  const calc = P !== undefined && G !== undefined && L !== undefined ? P * 4 + G * 4 + L * 9 + (F ?? 0) * 2 : undefined
  // fiche mal remplie (kJ saisis à la place des kcal, par exemple) : on recalcule
  if (calc !== undefined && (k === undefined || k > 905 || (calc > 40 && (k > calc * 1.9 || k < calc * 0.45)))) k = calc
  if (k === undefined || k > 905 || (P ?? 0) > 100 || (G ?? 0) > 100 || (L ?? 0) > 100) return nom ? { etat: 'incomplet', nom, marque, code } : { etat: 'inconnu', code }
  const u: Food['u'] = []
  const portion = num(p.serving_quantity)
  if (portion && portion >= 3 && portion <= 1000) u.push(['portion', Math.round(portion)])
  const total = num(p.product_quantity)
  if (total && total >= 10 && total <= 1500 && total !== portion) u.push([total > 600 ? 'demi-paquet' : 'paquet', Math.round(total > 600 ? total / 2 : total)])
  const v: Vals = [k, P ?? 0, G ?? 0, L ?? 0, F ?? 0].map((x) => Math.round(x * 10) / 10) as Vals
  return { etat: 'ok', f: { id: `ean-${code}`, n: nom || 'Produit sans nom', v, c: 'perso', u, m: marque, code } }
}

export async function chercherCode(code: string, signal?: AbortSignal): Promise<Resultat> {
  const d = delai(12_000, signal)
  try {
    const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=${CHAMPS}`, { signal: d.signal })
    if (r.status === 404) return { etat: 'inconnu', code }
    if (!r.ok) return { etat: 'reseau' }
    return lireProduit(code, (await r.json()) as Brut)
  } catch (e) {
    if ((e as Error).name === 'AbortError' && !d.expire) throw e
    return { etat: 'reseau' }
  } finally {
    d.fin()
  }
}

/** Clé de contrôle d'un code EAN-8, UPC-A ou EAN-13. */
export function codeValide(c: string): boolean {
  if (!/^(\d{8}|\d{12}|\d{13})$/.test(c)) return false
  const d = [...c].map(Number)
  const cle = d.pop()!
  const s = d.reverse().reduce((a, x, i) => a + x * (i % 2 ? 1 : 3), 0)
  return (10 - (s % 10)) % 10 === cle
}
