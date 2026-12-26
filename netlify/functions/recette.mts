import Anthropic from '@anthropic-ai/sdk'
import { jsonSchemaOutputFormat } from '@anthropic-ai/sdk/helpers/json-schema'
import type { Config } from '@netlify/functions'
import { compter, echec, memeSite, pourApp, repondre, traduire } from '../lib/commun'
import { lireImage, lireSource, type Source } from '../lib/source'
import { consigne, lireDemandeRecette, nettoyerRecette, SCHEMA_RECETTE, SYSTEME_RECETTE } from '../lib/recette'

/** L'hébergeur coupe à 30 secondes : on s'arrête avant, pour pouvoir répondre proprement. */
const DUREE = 27_500

export default pourApp(async (req) => {
  const debut = Date.now()
  if (!memeSite(req)) return echec('refus', 403)
  const d = lireDemandeRecette(await req.json().catch(() => null))
  if (!d) return echec('lien', 400)

  let s: Source | null = null
  if (d.url) {
    try {
      s = await lireSource(d.url, AbortSignal.timeout(8000))
    } catch (e) {
      console.error('source', d.url.hostname, (e as Error).message.slice(0, 160))
    }
  }
  const image = lireImage(s?.image, AbortSignal.timeout(7000)).then((x) => x ?? (s?.ou === 'youtube' ? lireImage(s.image?.replace('maxres', 'mq'), AbortSignal.timeout(4000)) : undefined))
  const source = s && { ou: s.ou, url: s.url, auteur: s.auteur.replace(/^@/, '').slice(0, 60) }
  // la légende d'une vidéo ne dit pas toujours la recette : l'app propose alors un autre moyen
  const muet = () => repondre({ code: s ? 'muet' : 'ferme', titre: (s?.titre || s?.texte || '').slice(0, 140) }, 422)
  if (!d.image && !d.texte && !(s && (d.deviner ? s.titre + s.texte : s.texte).trim().length > (d.deviner ? 3 : 15))) return muet()

  try {
    if (!(await compter('recettes'))) return echec('quota', 429)
    const m = await new Anthropic({ maxRetries: 1 }).messages.parse(
      {
        model: Netlify.env.get('MODELE_RECETTE') || 'claude-haiku-5-5',
        max_tokens: 6000,
        system: SYSTEME_RECETTE,
        output_config: { effort: 'low', format: jsonSchemaOutputFormat(SCHEMA_RECETTE) },
        messages: [{ role: 'user', content: [...(d.image ? [{ type: 'image' as const, source: { type: 'base64' as const, media_type: 'image/jpeg' as const, data: d.image } }] : []), { type: 'text', text: consigne(s, d) }] }],
      },
      { signal: AbortSignal.timeout(DUREE - (Date.now() - debut)) },
    )
    if (m.stop_reason === 'refusal') return echec('refus', 502)
    if (m.stop_reason !== 'end_turn' || !m.parsed_output) { console.error('recette', m.stop_reason); return echec('panne', 502) }
    const r = nettoyerRecette(m.parsed_output)
    return r ? repondre({ ...r, source, image: await image }) : muet()
  } catch (e) {
    return traduire('recette', e)
  }
})

export const config: Config = {
  path: '/api/recette',
  method: 'POST',
  rateLimit: { windowLimit: 10, windowSize: 60, aggregateBy: ['ip', 'domain'] },
}
