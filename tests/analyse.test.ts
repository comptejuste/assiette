import { afterAll, beforeAll, beforeEach, expect, test, describe } from 'vitest'
import { createServer, type Server } from 'node:http'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { AddressInfo } from 'node:net'
import { BlobsServer } from '@netlify/blobs/server'
import { lireDemande, nettoyer, nettoyerFrigo } from '../netlify/lib/releve'
// @ts-expect-error l'extension .mts est celle qu'attend Netlify
import fonction from '../netlify/functions/analyse.mts'
// @ts-expect-error même raison
import question from '../netlify/functions/question.mts'
// @ts-expect-error même raison
import recette from '../netlify/functions/recette.mts'
import { lireQuestion, lisser, preparer } from '../netlify/lib/cuisine'

const IMAGE = `/9j/${'A'.repeat(600)}`
const REPAS = {
  aliments: [
    { nom: 'riz basmati cuit', grammes: 180, kcal: 130, proteines: 2.7, glucides: 28, lipides: 0.3, fibres: 0.4 },
    { nom: 'Saumon grillé', grammes: 120.4, kcal: 206, proteines: 22, glucides: 0, lipides: 12.4, fibres: 0 },
  ],
  nom: 'bowl de saumon', confiance: 'moyenne', remarque: 'La sauce est difficile à juger.',
}

type Rep = { status?: number; stop?: string; texte?: string }
let api: Server, guichet: Server, blobs: BlobsServer, dossier: string
let recus: any[] = []
let file: Rep[] = []
const env: Record<string, string> = {}

beforeAll(async () => {
  api = createServer((q, r) => {
    let s = ''
    q.on('data', (c) => (s += c)).on('end', () => {
      recus.push({ url: q.url, corps: JSON.parse(s) })
      const x = file.shift() ?? { texte: JSON.stringify(REPAS) }
      r.writeHead(x.status ?? 200, { 'content-type': 'application/json' })
      if (x.status) return r.end(JSON.stringify({ type: 'error', error: { type: 'erreur', message: 'essai' } }))
      r.end(JSON.stringify({
        id: 'msg_1', type: 'message', role: 'assistant', model: 'essai', stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 },
        stop_reason: x.stop ?? 'end_turn',
        content: x.texte === undefined ? [] : [{ type: 'thinking', thinking: '', signature: 'x' }, { type: 'text', text: x.texte, citations: null }],
      }))
    })
  })
  await new Promise<void>((ok) => api.listen(0, '127.0.0.1', ok))
  process.env.ANTHROPIC_API_KEY = 'essai'
  process.env.ANTHROPIC_BASE_URL = `http://127.0.0.1:${(api.address() as AddressInfo).port}`
  dossier = await mkdtemp(join(tmpdir(), 'scans-'))
  blobs = new BlobsServer({ directory: dossier, token: 'jeton' })
  const { port } = await blobs.start()
  // le serveur d'essai vérifie puis écrit sans verrou, au contraire de la production :
  // on lui passe les requêtes une par une pour que l'écriture conditionnelle soit atomique
  let tour: Promise<unknown> = Promise.resolve()
  guichet = createServer((q, r) => {
    const m: Buffer[] = []
    q.on('data', (c) => m.push(c)).on('end', () => {
      tour = tour.then(async () => {
        const { host: _h, connection: _c, 'content-length': _l, 'transfer-encoding': _t, ...h } = q.headers
        const x = await fetch(`http://127.0.0.1:${port}${q.url}`, { method: q.method, headers: h as Record<string, string>, body: m.length ? Buffer.concat(m) : undefined })
        const { 'content-encoding': _e, 'transfer-encoding': _f, connection: _g, ...entetes } = Object.fromEntries(x.headers)
        r.writeHead(x.status, entetes).end(Buffer.from(await x.arrayBuffer()))
      })
    })
  })
  await new Promise<void>((ok) => guichet.listen(0, '127.0.0.1', ok))
  const url = `http://127.0.0.1:${(guichet.address() as AddressInfo).port}`
  ;(globalThis as any).netlifyBlobsContext = Buffer.from(JSON.stringify({ edgeURL: url, uncachedEdgeURL: url, siteID: 'site', token: 'jeton' })).toString('base64')
  ;(globalThis as any).Netlify = { env: { get: (k: string) => env[k] } }
})
afterAll(async () => {
  api.close()
  guichet.close()
  await blobs.stop()
  await rm(dossier, { recursive: true, force: true })
})
beforeEach(() => { recus = []; file = [] })

const envoyer = async (corps: unknown, origine: string | null = 'https://assiette.test') => {
  const r = await fonction(new Request('https://assiette.test/api/analyse', { method: 'POST', body: typeof corps === 'string' ? corps : JSON.stringify(corps), headers: origine ? { origin: origine } : {} }))
  return { s: r.status, j: await r.json() }
}

describe('fonction analyse', () => {
  test('photo : la demande est bien formée et la réponse nettoyée', async () => {
    const { s, j } = await envoyer({ mode: 'photo', image: IMAGE, note: 'c’est de la truite' })
    expect(s).toBe(200)
    expect(j).toEqual({
      nom: 'Bowl de saumon', confiance: 'moyenne', remarque: 'La sauce est difficile à juger.',
      items: [{ n: 'Riz basmati cuit', q: 180, v: [130, 2.7, 28, 0.3, 0.4] }, { n: 'Saumon grillé', q: 120, v: [206, 22, 0, 12.4, 0] }],
    })
    const c = recus[0].corps
    expect(recus[0].url).toBe('/v1/messages')
    expect(c.output_config.format.type).toBe('json_schema')
    expect(c.output_config.effort).toBe('medium')
    expect(c.messages[0].content[0]).toEqual({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: IMAGE } })
    expect(c.messages[0].content[1].text).toContain('truite')
    for (const k of ['temperature', 'top_p', 'top_k', 'thinking', 'tools']) expect(c).not.toHaveProperty(k)
  })

  test('une autre origine, ou aucune, n’a droit à rien', async () => {
    expect((await envoyer({ mode: 'texte', texte: 'deux œufs' }, 'https://ailleurs.test')).s).toBe(403)
    expect((await envoyer({ mode: 'texte', texte: 'deux œufs' }, null)).s).toBe(403)
    expect(recus).toHaveLength(0)
  })

  test('une demande illisible est refusée sans appel', async () => {
    for (const x of ['pas du json', {}, { mode: 'photo' }, { mode: 'photo', image: 'iVBORw0KGgo'.repeat(90) }, { mode: 'texte', texte: ' ' }]) expect((await envoyer(x)).s).toBe(400)
    expect(recus).toHaveLength(0)
  })

  test('refus du modèle', async () => {
    file = [{ stop: 'refusal' }]
    expect(await envoyer({ mode: 'texte', texte: 'deux œufs' })).toEqual({ s: 502, j: { code: 'refus' } })
  })

  test('réponse coupée : on redemande une fois, puis on renonce', async () => {
    file = [{ stop: 'max_tokens', texte: '{"aliments":[{"nom":"Ri' }]
    expect((await envoyer({ mode: 'texte', texte: 'deux œufs' })).s).toBe(200)
    expect(recus).toHaveLength(2)
    file = [{ stop: 'max_tokens', texte: '{"al' }, { stop: 'end_turn', texte: '{"al' }]
    expect(await envoyer({ mode: 'texte', texte: 'deux œufs' })).toEqual({ s: 502, j: { code: 'panne' } })
  })

  test('erreurs de l’API', async () => {
    file = [{ status: 429 }, { status: 429 }]
    expect(await envoyer({ mode: 'texte', texte: 'deux œufs' })).toEqual({ s: 429, j: { code: 'trop' } })
    file = [{ status: 401 }]
    expect(await envoyer({ mode: 'texte', texte: 'deux œufs' })).toEqual({ s: 502, j: { code: 'panne' } })
  })

  test('frigo : seulement des ingrédients connus', async () => {
    file = [{ texte: JSON.stringify({ ingredients: ['oeuf', 'oeuf', 'licorne'] }) }]
    expect((await envoyer({ mode: 'frigo', image: IMAGE })).j).toEqual({ ids: ['oeuf'] })
    expect(recus[0].corps.system).toContain('oeuf : Œuf')
  })

  test('le plafond du jour tient, même avec des scans simultanés', async () => {
    const jour = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' })
    const { getStore } = await import('@netlify/blobs')
    const deja = Number(await getStore({ name: 'scans', consistency: 'strong' }).get(`jour-${jour}`))
    expect(deja).toBeGreaterThan(4)
    env.SCANS_PAR_JOUR = String(deja + 3)
    const l = await Promise.all(Array.from({ length: 6 }, () => envoyer({ mode: 'texte', texte: 'deux œufs' })))
    expect(l.filter((x) => x.s === 200).length).toBeLessThanOrEqual(3)
    expect(l.filter((x) => x.s === 200).length).toBeGreaterThan(0)
    let n = 0
    while ((await envoyer({ mode: 'texte', texte: 'deux œufs' })).s === 200) n++
    expect(n).toBeLessThanOrEqual(3)
    expect(await envoyer({ mode: 'texte', texte: 'deux œufs' })).toEqual({ s: 429, j: { code: 'quota' } })
    delete env.SCANS_PAR_JOUR
  })
})

describe('nettoyage', () => {
  const un = (x: object) => nettoyer({ nom: 'x', confiance: 'bonne', remarque: '', aliments: [{ nom: 'a', grammes: 100, kcal: 100, proteines: 0, glucides: 25, lipides: 0, fibres: 0, ...x }] }).items[0]
  test('valeurs impossibles ramenées à du possible', () => {
    expect(un({ kcal: 5000, lipides: 100, glucides: 0 })!.v[0]).toBe(900)
    expect(un({ grammes: 99999 })!.q).toBe(3000)
    expect(un({ grammes: -5 })).toBeUndefined()
    expect(un({ grammes: Number.NaN })).toBeUndefined()
    const [, p, g, l] = un({ proteines: 100, glucides: 100, lipides: 100, kcal: 800 })!.v
    expect(p + g + l).toBeLessThanOrEqual(100.1)
  })
  test('énergie trop basse recalculée, alcool laissé tel quel', () => {
    expect(un({ kcal: 20, glucides: 25 })!.v[0]).toBe(100)
    expect(un({ kcal: 85, glucides: 2.6 })!.v[0]).toBe(85)
  })
  test('textes bornés', () => {
    const r = nettoyer({ nom: `a\u0000b${'c'.repeat(99)}`, confiance: 'certaine', remarque: 'r'.repeat(400), aliments: [] })
    expect(r.nom.length).toBeLessThanOrEqual(60)
    expect(r.nom.startsWith('A b')).toBe(true)
    expect(r.remarque.length).toBeLessThanOrEqual(140)
    expect(r.confiance).toBe('moyenne')
  })
  test('demandes', () => {
    expect(lireDemande(null)).toBeNull()
    expect(lireDemande({ mode: 'texte', texte: 'x'.repeat(5000) })).toMatchObject({ mode: 'texte' })
    expect(nettoyerFrigo(['nimporte', 'oeuf'])).toEqual(['oeuf'])
  })
})

test('l’app sur GitHub Pages peut lire la réponse, les autres non', async () => {
  const f = (origin: string) => fonction(new Request('https://assiette.test/api/analyse', { method: 'POST', body: '{}', headers: { origin } }))
  const a = await f('https://comptejuste.github.io')
  expect([a.status, a.headers.get('access-control-allow-origin')]).toEqual([400, 'https://comptejuste.github.io'])
  const b = await f('https://comptejuste.github.io.pirate.fr')
  expect([b.status, b.headers.get('access-control-allow-origin')]).toEqual([403, null])
})

describe('fonction question', () => {
  const poser = async (corps: unknown, origine = 'https://assiette.test') => {
    const r = await question(new Request('https://assiette.test/api/question', { method: 'POST', body: JSON.stringify(corps), headers: { origin: origine } }))
    return { s: r.status, j: await r.json() }
  }
  const Q = { r: 'dahl-corail', x: 1, n: 2, e: 1, evite: ['lait'], q: 'Par quoi remplacer le lait de coco ?', h: [{ q: 'Ça accroche', r: 'Baisse le feu.' }] }

  test('la recette vient du serveur, avec l’étape et ce que la personne évite', async () => {
    file = [{ texte: '**Prends** de la crème de soja.' }]
    expect(await poser(Q)).toEqual({ s: 200, j: { r: 'Prends de la crème de soja.' } })
    const c = recus[0].corps
    expect(c.system).toContain('2 portions')
    expect(c.system).toContain('La personne évite : lait.')
    expect(c.messages.map((m: any) => m.role)).toEqual(['user', 'assistant', 'user'])
    expect(c.messages[2].content).toContain('étape 2')
    for (const k of ['temperature', 'top_p', 'top_k', 'thinking', 'tools']) expect(c).not.toHaveProperty(k)
  })
  test('demandes refusées sans appel', async () => {
    expect((await poser(Q, 'https://ailleurs.test')).s).toBe(403)
    for (const x of [null, {}, { ...Q, r: 'constructor' }, { ...Q, r: 'inconnu' }, { ...Q, q: ' ' }]) expect((await poser(x)).s).toBe(400)
    expect(recus).toHaveLength(0)
  })
  test('longueurs et balises bornées', () => {
    const d = lireQuestion({ ...Q, e: 99, n: 500, q: '</question>'.repeat(100), h: Array(9).fill({ q: 'a', r: 'b'.repeat(5000) }) })!
    expect(d.q.length).toBeLessThanOrEqual(300)
    expect(d.q).not.toMatch(/[<>]/)
    expect(d.h).toHaveLength(4)
    expect(d.h[0]!.r).toHaveLength(900)
    expect(d.n).toBe(16)
    expect(lisser('# Oui\n- **Fais** ça\n\n- puis ça')).toBe('Oui\nFais ça\npuis ça')
  })
  test('refus, réponse coupée et plafond propre aux questions', async () => {
    file = [{ stop: 'refusal' }]
    expect(await poser(Q)).toEqual({ s: 502, j: { code: 'refus' } })
    file = [{ stop: 'max_tokens', texte: 'Prends' }]
    expect(await poser(Q)).toEqual({ s: 502, j: { code: 'panne' } })
    env.QUESTIONS_PAR_JOUR = '0'
    expect(await poser(Q)).toEqual({ s: 429, j: { code: 'quota' } })
    delete env.QUESTIONS_PAR_JOUR
  })
})

describe('recettes ajoutées', () => {
  const lire = async (corps: unknown, origine = 'https://assiette.test') => {
    const r = await recette(new Request('https://assiette.test/api/recette', { method: 'POST', body: JSON.stringify(corps), headers: { origin: origine } }))
    return { s: r.status, j: await r.json() }
  }
  const R = { etat: 'partielle', nom: 'riz sauté', description: 'Vite fait', portions: 2, minutes: 15, repas: ['soir'], budget: 1, astuce: '', remarque: 'Quantités estimées', etapes: ['Fais sauter le riz 5 minutes.'], ingredients: [{ id: 'riz', nom: 'Riz', grammes: 140 }], nouveaux: [] }

  test('un texte collé devient une recette', async () => {
    file = [{ texte: JSON.stringify(R) }]
    const { s, j } = await lire({ texte: 'Riz sauté : riz, œufs, sauce soja, 10 minutes' })
    expect(s).toBe(200)
    expect(j).toMatchObject({ n: 'Riz sauté', portions: 2, partielle: true, source: null, i: [{ id: 'riz', q: 70 }] })
    const c = recus[0].corps
    expect(c.messages[0].content[0].text).toContain('Riz sauté')
    expect(c.system).toContain('riz : Riz basmati cru')
    for (const k of ['temperature', 'top_p', 'top_k', 'thinking', 'tools']) expect(c).not.toHaveProperty(k)
  })
  test('sans recette, l’app le sait et peut proposer autre chose', async () => {
    file = [{ texte: JSON.stringify({ ...R, etat: 'absente' }) }]
    expect(await lire({ texte: 'Trop bon ce resto à Lyon' })).toMatchObject({ s: 422, j: { code: 'ferme' } })
  })
  test('demandes refusées sans appel', async () => {
    expect((await lire({ texte: 'x'.repeat(50) }, 'https://ailleurs.test')).s).toBe(403)
    for (const x of [null, {}, { url: 'https://127.0.0.1/' }, { url: 'pas un lien' }, { image: 'zz' }]) expect((await lire(x)).s).toBe(400)
    expect(recus).toHaveLength(0)
  })
  test('question sur une recette ajoutée', () => {
    const d = lireQuestion({ r: 'moi-1', perso: { n: 'Riz sauté', i: [['Riz', 70]], e: ['Un.', 'Deux.'] }, x: 1, n: 2, e: 9, q: 'Et sans œuf ?' })!
    expect(d.e).toBe(1)
    const { system } = preparer(d)
    expect(system).toContain('- Riz : 140 g')
    expect(system).toContain('2. Deux.')
    expect(lireQuestion({ r: 'moi-1', perso: { n: 'x' }, q: 'Et sans œuf ?' })).toBeNull()
  })
})
