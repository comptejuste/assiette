/** Lit ce qu'une page publique dit d'une recette : légende d'une vidéo, ou recette d'un site. */
import { lookup } from 'node:dns/promises'
import { isIP } from 'node:net'

export type Ou = 'tiktok' | 'youtube' | 'instagram' | 'site'
export interface Source { ou: Ou; url: string; titre: string; auteur: string; texte: string; image?: string }

const AGENT = 'Mozilla/5.0 (compatible; RecipeReader/1.0)'
const LIMITE = 4_000_000

/* ---------- Adresses permises ---------- */

/** Adresse interne ou réservée : on n'y va jamais. */
export function interne(ip: string): boolean {
  const v = isIP(ip)
  if (v === 6) {
    const x = ip.toLowerCase()
    const m = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(x)
    return m ? interne(m[1]!) : !/^[23]/.test(x) || x.startsWith('2002:') || x.startsWith('2001:0:') || x.startsWith('2001::')
  }
  if (v !== 4) return true
  const [a, b] = ip.split('.').map(Number) as [number, number]
  return a === 0 || a === 10 || a === 127 || a >= 224 || (a === 100 && b >= 64 && b < 128) || (a === 169 && b === 254) || (a === 172 && b >= 16 && b < 32) || (a === 192 && (b === 168 || b === 0)) || (a === 198 && (b === 18 || b === 19))
}

export function lireUrl(x: unknown): URL | null {
  if (typeof x !== 'string' || x.length > 2000) return null
  try {
    const u = new URL(x)
    if (u.protocol === 'http:') u.protocol = 'https:'
    if (u.protocol !== 'https:' || u.port || u.username || u.password || !u.hostname.includes('.') || isIP(u.hostname.replace(/^\[|\]$/g, ''))) return null
    u.hash = ''
    return u
  } catch {
    return null
  }
}

async function permis(u: URL): Promise<void> {
  const l = await lookup(u.hostname, { all: true })
  if (!l.length || l.some((a) => interne(a.address))) throw new Error('adresse interdite')
}

/** Suit les redirections une par une, en vérifiant chaque adresse. `assez` arrête dès qu'une adresse suffit. */
async function aller(u: URL, signal: AbortSignal, assez?: (u: URL) => boolean): Promise<{ r: Response | null; u: URL }> {
  for (let i = 0; i < 6; i++) {
    if (assez?.(u)) return { r: null, u }
    await permis(u)
    const r = await fetch(u, { redirect: 'manual', signal, headers: { 'user-agent': AGENT, 'accept-language': 'fr,en;q=0.7' } })
    const l = r.headers.get('location')
    if (r.status < 300 || r.status >= 400 || !l) return { r, u }
    await r.body?.cancel()
    const v = lireUrl(new URL(l, u).href)
    if (!v) throw new Error('redirection interdite')
    u = v
  }
  throw new Error('trop de redirections')
}

async function corps(r: Response, max = LIMITE): Promise<Buffer> {
  const m: Uint8Array[] = []
  let n = 0
  for await (const x of r.body ?? []) {
    n += x.length
    if (n > max) throw new Error('page trop lourde')
    m.push(x)
  }
  return Buffer.concat(m)
}

const page = async (u: string, s: AbortSignal) => {
  const x = await aller(new URL(u), s)
  if (!x.r!.ok) { await x.r!.body?.cancel(); throw new Error(`${new URL(u).hostname} ${x.r!.status}`) }
  return (await corps(x.r!)).toString('utf8')
}

/** Photo du plat, renvoyée à l'app qui la recadre et la garde sur le téléphone. */
export async function lireImage(u: string | undefined, s: AbortSignal): Promise<string | undefined> {
  const v = lireUrl(u)
  if (!v) return undefined
  try {
    const { r } = await aller(v, s)
    const t = r!.headers.get('content-type')?.split(';')[0] ?? ''
    if (!r!.ok || !/^image\/(jpeg|png|webp)$/.test(t)) { await r!.body?.cancel(); return undefined }
    return `data:${t};base64,${(await corps(r!, 2_500_000)).toString('base64')}`
  } catch {
    return undefined
  }
}

/* ---------- Lecture du HTML ---------- */

const NOMMEES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', eacute: 'é', egrave: 'è', ecirc: 'ê', agrave: 'à', acirc: 'â', ccedil: 'ç', ocirc: 'ô', icirc: 'î', ucirc: 'û', ugrave: 'ù', oelig: 'œ', rsquo: '’', lsquo: '‘', deg: '°', frac12: '½', frac14: '¼', frac34: '¾', hellip: '…', ndash: '–', mdash: '—' }
const caractere = (n: number) => (n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '')
export const decoder = (s: string) => s.replace(/&(?:#x([\da-f]{1,6})|#(\d{1,7})|(\w{2,8}));/gi, (t, h, d, n) => (h ? caractere(parseInt(h, 16)) : d ? caractere(Number(d)) : NOMMEES[n] ?? t))
export const enTexte = (h: string) =>
  decoder(h.replace(/<(script|style|noscript|svg|nav|footer|header|form)\b[\s\S]*?<\/\1\s*>/gi, ' ').replace(/<!--[\s\S]*?-->/g, ' ').replace(/<br\s*\/?>|<\/(p|div|li|h\d|tr|ul|ol)>/gi, '\n').replace(/<[^>]*>/g, ' '))
    .replace(/[^\S\n]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim()

export function meta(h: string, nom: string): string {
  for (const b of h.match(/<meta\b[^>]*>/gi) ?? []) {
    const a = Object.fromEntries([...b.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)].map((m) => [m[1]!.toLowerCase(), m[2] ?? m[3] ?? '']))
    if ((a.property ?? a.name)?.toLowerCase() === nom && a.content) return decoder(a.content)
  }
  return ''
}

type Json = Record<string, unknown>
const liste = (x: unknown): unknown[] => (Array.isArray(x) ? x : x === undefined || x === null ? [] : [x])
const chaine = (x: unknown): string => (typeof x === 'string' ? enTexte(x) : typeof x === 'number' ? String(x) : '')

/** Recette décrite selon schema.org, comme sur la plupart des sites de cuisine. */
export function recetteLd(h: string): { titre: string; auteur: string; texte: string; image?: string } | null {
  const vues: Json[] = []
  const fouille = (x: unknown, p = 0) => {
    if (p > 6 || !x || typeof x !== 'object') return
    if (Array.isArray(x)) return x.forEach((y) => fouille(y, p + 1))
    const o = x as Json
    if (liste(o['@type']).includes('Recipe')) vues.push(o)
    fouille(o['@graph'], p + 1)
    fouille(o.mainEntity, p + 1)
  }
  for (const m of h.matchAll(/<script\b[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try { fouille(JSON.parse(m[1]!.trim())) } catch { /* bloc abîmé */ }
  }
  const o = vues.find((v) => liste(v.recipeIngredient).length)
  if (!o) return null
  const etapes = (x: unknown): string[] => liste(x).flatMap((e) => (typeof e === 'string' ? [enTexte(e)] : e && typeof e === 'object' ? ((e as Json).itemListElement ? etapes((e as Json).itemListElement) : [chaine((e as Json).text ?? (e as Json).name)]) : [])).filter(Boolean)
  const im = liste(o.image)[0]
  const au = liste(o.author)[0]
  return {
    titre: chaine(o.name),
    auteur: typeof au === 'string' ? au : chaine((au as Json)?.name),
    image: typeof im === 'string' ? im : ((im as Json)?.url as string | undefined),
    texte: [
      chaine(o.description), `Pour : ${chaine(liste(o.recipeYield).at(-1)) || 'non précisé'}`, `Temps total : ${chaine(o.totalTime) || chaine(o.cookTime) || 'non précisé'}`,
      'Ingrédients', ...liste(o.recipeIngredient).map((i) => `- ${chaine(i)}`), 'Préparation', ...etapes(o.recipeInstructions).map((e, i) => `${i + 1}. ${e}`),
    ].filter(Boolean).join('\n'),
  }
}

/* ---------- Chaque réseau ---------- */

const hote = (u: URL, d: string) => u.hostname === d || u.hostname.endsWith(`.${d}`)
export const ouEst = (u: URL): Ou => (hote(u, 'tiktok.com') ? 'tiktok' : hote(u, 'youtube.com') || hote(u, 'youtu.be') ? 'youtube' : hote(u, 'instagram.com') ? 'instagram' : 'site')

export function idYoutube(u: URL): string | null {
  const id = hote(u, 'youtu.be') ? u.pathname.slice(1).split('/')[0] : u.searchParams.get('v') ?? /^\/(?:shorts|embed|live)\/([^/]+)/.exec(u.pathname)?.[1]
  return id && /^[\w-]{11}$/.test(id) ? id : null
}
export const idInstagram = (u: URL) => /\/(?:reels?|p|tv)\/([\w-]{5,40})/.exec(u.pathname)?.[1] ?? null
const videoTiktok = (u: URL) => /^\/@[^/]*\/(?:video|photo)\/\d+/.test(u.pathname)

const oembed = async (u: string, s: AbortSignal) => JSON.parse(await page(u, s)) as { title?: string; author_name?: string }

/** Texte complet sous une vidéo YouTube. */
export function descriptionYoutube(h: string): string {
  for (const r of [/"attributedDescription":\{"content":("(?:[^"\\]|\\.)*")/, /"shortDescription":("(?:[^"\\]|\\.)*")/]) {
    const m = r.exec(h)
    try { if (m) return JSON.parse(m[1]!) as string } catch { /* autre forme */ }
  }
  return ''
}

/** Légende, auteur et image d'une vidéo TikTok, dans les données de sa page. */
export function pageTiktok(h: string): { texte: string; auteur: string; image?: string } {
  try {
    const j = JSON.parse(/<script[^>]*id="__UNIVERSAL_DATA_FOR_REHYDRATION__"[^>]*>([\s\S]*?)<\/script>/.exec(h)![1]!)
    const v = j.__DEFAULT_SCOPE__['webapp.video-detail'].itemInfo.itemStruct
    return { texte: String(v.desc ?? ''), auteur: String(v.author?.uniqueId ?? ''), image: v.video?.cover || v.imagePost?.images?.[0]?.imageURL?.urlList?.[0] || undefined }
  } catch {
    return { texte: '', auteur: '' }
  }
}

/** Légende d'une publication Instagram, lue dans la version prévue pour être intégrée ailleurs. */
export function legendeInstagram(h: string): { texte: string; auteur: string; image?: string } {
  const auteur = enTexte(/class="[^"]*\bUsernameText\b[^"]*"[^>]*>([\s\S]*?)</.exec(h)?.[1] ?? '')
  const image = decoder(/<img[^>]*class="[^"]*EmbeddedMediaImage[^"]*"[^>]*>/.exec(h)?.[0].match(/\ssrc="([^"]+)"/)?.[1] ?? '') || undefined
  const bloc = /<div class="Caption">([\s\S]*?)<div class="CaptionComments/.exec(h)?.[1] ?? /<div class="Caption">([\s\S]*?)<\/div>/.exec(h)?.[1]
  if (bloc) return { texte: enTexte(bloc.replace(/<a class="CaptionUsername"[\s\S]*?<\/a>/, '')), auteur, image }
  // selon les cas, la légende n'est que dans les données de la page
  const j = /\\?"edge_media_to_caption\\?":\{\\?"edges\\?":\[\{\\?"node\\?":\{(?:\\?"[\w]+\\?":\\?"[^"]*?\\?",)*?\\?"text\\?":(\\?"(?:[^"\\]|\\.)*?\\?")\}/.exec(h)?.[1]
  if (j) for (const x of [j, `"${j}"`]) try { let t = JSON.parse(x) as string; if (t.startsWith('"')) t = JSON.parse(t) as string; return { texte: t, auteur, image } } catch { /* autre forme */ }
  return { texte: '', auteur, image }
}

/** Une panne d'une des deux lectures n'empêche pas l'autre. */
const essai = <T>(ou: string, p: Promise<T>): Promise<T | null> => p.catch((e) => { console.error('source', ou, (e as Error).message.slice(0, 160)); return null })

export async function lireSource(u: URL, s: AbortSignal): Promise<Source> {
  const ou = ouEst(u)
  if (ou === 'tiktok') {
    const { u: v } = videoTiktok(u) ? { u } : await aller(u, s, videoTiktok)
    const url = `https://www.tiktok.com${v.pathname.replace('/photo/', '/video/')}`
    const h = await essai('tiktok', page(url, s))
    return { ou, url, titre: '', ...pageTiktok(h ?? '') }
  }
  if (ou === 'youtube') {
    const id = idYoutube(u)
    if (!id) throw new Error('vidéo introuvable')
    const url = `https://www.youtube.com/watch?v=${id}`
    const [o, h] = await Promise.all([essai('youtube', oembed(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url)}`, s)), essai('youtube page', page(url, s))])
    return { ou, url, titre: o?.title ?? '', auteur: o?.author_name ?? '', texte: h ? descriptionYoutube(h) : '', image: o ? `https://i.ytimg.com/vi/${id}/maxresdefault.jpg` : undefined }
  }
  if (ou === 'instagram') {
    const id = idInstagram(u) ?? idInstagram((await aller(u, s, (x) => !!idInstagram(x))).u)
    if (!id) throw new Error('publication introuvable')
    const url = `https://www.instagram.com/p/${id}/`
    const h = await essai('instagram', page(`${url}embed/captioned/`, s))
    const l = h ? legendeInstagram(h) : { texte: '', auteur: '', image: undefined }
    if (l.texte) return { ou, url, titre: '', ...l }
    const p = await essai('instagram page', page(url, s))
    return { ou, url, titre: '', auteur: l.auteur, texte: p ? meta(p, 'og:title') || meta(p, 'og:description') : '', image: l.image ?? (p ? meta(p, 'og:image') || undefined : undefined) }
  }
  const h = await page(u.href, s)
  const r = recetteLd(h)
  if (r) return { ou, url: u.href, ...r, image: r.image ? new URL(r.image, u).href : meta(h, 'og:image') || undefined }
  return { ou, url: u.href, titre: meta(h, 'og:title') || enTexte(/<title[^>]*>([\s\S]*?)<\/title>/i.exec(h)?.[1] ?? ''), auteur: '', texte: enTexte(h), image: meta(h, 'og:image') || undefined }
}
