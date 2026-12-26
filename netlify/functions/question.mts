import Anthropic from '@anthropic-ai/sdk'
import type { Config } from '@netlify/functions'
import { compter, echec, memeSite, pourApp, repondre, traduire } from '../lib/commun'
import { lireQuestion, lisser, preparer } from '../lib/cuisine'

export default pourApp(async (req) => {
  if (!memeSite(req)) return echec('refus', 403)
  const d = lireQuestion(await req.json().catch(() => null))
  if (!d) return echec('refus', 400)
  try {
    if (!(await compter('questions'))) return echec('quota', 429)
    const m = await new Anthropic({ maxRetries: 1 }).messages.create(
      { model: Netlify.env.get('MODELE_QUESTION') || 'claude-haiku-5-5', max_tokens: 3000, output_config: { effort: 'low' }, ...preparer(d) },
      { signal: AbortSignal.timeout(40_000) },
    )
    if (m.stop_reason === 'refusal') return echec('refus', 502)
    const r = lisser(m.content.map((b) => (b.type === 'text' ? b.text : '')).join(''))
    return r && m.stop_reason === 'end_turn' ? repondre({ r }) : echec('panne', 502)
  } catch (e) {
    return traduire('question', e)
  }
})

export const config: Config = {
  path: '/api/question',
  method: 'POST',
  rateLimit: { windowLimit: 12, windowSize: 60, aggregateBy: ['ip', 'domain'] },
}
