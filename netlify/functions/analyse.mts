import Anthropic from '@anthropic-ai/sdk'
import { jsonSchemaOutputFormat } from '@anthropic-ai/sdk/helpers/json-schema'
import type { AutoParseableOutputFormat } from '@anthropic-ai/sdk/lib/parser'
import type { Config } from '@netlify/functions'
import { compter, echec, memeSite, pourApp, repondre, traduire } from '../lib/commun'
import { lireDemande, nettoyer, nettoyerFrigo, SCHEMA_FRIGO, SCHEMA_REPAS, SYSTEME_FRIGO, SYSTEME_REPAS } from '../lib/releve'

export default pourApp(async (req) => {
  if (!memeSite(req)) return echec('refus', 403)
  const d = lireDemande(await req.json().catch(() => null))
  if (!d) return echec('refus', 400)

  try {
    if (!(await compter('scans'))) return echec('quota', 429)

    if (d.mode === 'frigo') {
      const r = await demander(SYSTEME_FRIGO, jsonSchemaOutputFormat(SCHEMA_FRIGO), [photo(d.image), { type: 'text', text: 'Quels ingrédients de la liste vois-tu ?' }])
      return typeof r === 'string' ? echec(r, 502) : repondre({ ids: nettoyerFrigo(r.ingredients) })
    }

    const r = await demander(
      SYSTEME_REPAS,
      jsonSchemaOutputFormat(SCHEMA_REPAS),
      d.mode === 'texte'
        ? [{ type: 'text', text: `Voici le repas, décrit par la personne :\n<description>${d.texte}</description>` }]
        : [photo(d.image), { type: 'text', text: d.note ? `Voici le repas. La personne précise, et sa précision l’emporte sur ce que tu crois voir :\n<precision>${d.note}</precision>` : 'Voici le repas.' }],
    )
    return typeof r === 'string' ? echec(r, 502) : repondre(nettoyer(r))
  } catch (e) {
    return traduire('analyse', e)
  }
})

export const config: Config = {
  path: '/api/analyse',
  method: 'POST',
  rateLimit: { windowLimit: 12, windowSize: 60, aggregateBy: ['ip', 'domain'] },
}

const photo = (data: string): Anthropic.ImageBlockParam => ({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data } })

async function demander<T extends object>(system: string, format: AutoParseableOutputFormat<T>, content: Anthropic.ContentBlockParam[]): Promise<T | 'refus' | 'panne'> {
  const client = new Anthropic({ maxRetries: 1 })
  const signal = AbortSignal.timeout(50_000)
  for (let essai = 0; essai < 2; essai++) {
    try {
      const m = await client.messages.parse(
        {
          model: Netlify.env.get('MODELE_SCAN') || 'claude-haiku-5-5',
          max_tokens: 8000,
          system,
          output_config: { effort: 'medium', format },
          messages: [{ role: 'user', content }],
        },
        { signal },
      )
      if (m.stop_reason === 'refusal') return 'refus'
      if (m.stop_reason === 'end_turn' && m.parsed_output) return m.parsed_output
      console.error('analyse', m.stop_reason)
    } catch (e) {
      // une réponse coupée ne se lit pas en JSON : on redemande une fois. Le reste remonte.
      if (e instanceof Anthropic.APIError) throw e
      console.error('analyse', (e as Error).message.slice(0, 200))
    }
  }
  return 'panne'
}
