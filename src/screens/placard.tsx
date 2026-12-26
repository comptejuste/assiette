import { signal } from '@preact/signals'
import { useMemo, useState } from 'preact/hooks'
import { FOOD, norm } from '../lib/foods'
import { ajuster, convient, dose, RECIPES } from '../lib/recipes'
import { avecIngredients } from '../lib/recommend'
import { Echec, lireFrigo, MESSAGE } from '../lib/ia'
import { depuisFichier } from '../lib/image'
import { kcalPour, profil, slotCourant, state } from '../lib/store'
import { kcal } from '../lib/qty'
import { dire, tic } from '../ui/nav'
import { Feuille } from '../ui/sheet'
import { Assiette } from '../ui/bits'
import { Icone } from '../ui/icons'
import { ouvrirPlat } from './fiche'
import { DE_BASE, ingredients, nomCourt } from '../lib/placard'

const choisis = signal<string[]>([])

export function Placard() {
  const [q, setQ] = useState('')
  const [lit, setLit] = useState(false)
  const [tout, setTout] = useState(false)
  const p = profil.value!
  const sel = choisis.value
  const tous = useMemo(() => {
    const vus = new Set(RECIPES.filter((r) => convient(r, p.evite)).flatMap((r) => r.i.map(([id]) => id)))
    return ingredients.filter((i) => vus.has(i.id))
  }, [p.evite])
  const w = norm(q)
  const l = w ? tous.filter((i) => norm(`${nomCourt(i.id)} ${FOOD[i.id]!.a ?? ''}`).includes(w)) : tous.slice(0, tout ? 90 : 14)
  const chips = [...sel, ...l.filter((i) => !sel.includes(i.id)).map((i) => i.id)]
  const res = useMemo(() => (sel.length < 2 ? [] : avecIngredients(new Set(sel), p.evite, DE_BASE).filter((x) => !state.value.masques.includes(x.r.id)).slice(0, 14)), [sel, p.evite])
  const bascule = (id: string) => { tic(); choisis.value = sel.includes(id) ? sel.filter((x) => x !== id) : [...sel, id]; setQ('') }

  const photo = async (e: Event) => {
    const i = e.currentTarget as HTMLInputElement
    const f = i.files?.[0]
    i.value = ''
    if (!f) return
    setLit(true)
    try {
      const ids = (await lireFrigo((await depuisFichier(f)).grande)).filter((id) => tous.some((t) => t.id === id))
      const neufs = ids.filter((id) => !choisis.value.includes(id))
      choisis.value = [...choisis.value, ...neufs]
      tic()
      dire(neufs.length ? `${neufs.length} ingrédient${neufs.length > 1 ? 's' : ''} reconnu${neufs.length > 1 ? 's' : ''}` : 'Rien de nouveau sur cette photo')
    } catch (x) {
      dire(MESSAGE[x instanceof Echec ? x.motif : 'panne'].t)
    } finally {
      setLit(false)
    }
  }

  return (
    <Feuille titre="Avec ce que tu as" haute droite={sel.length ? <button class="lien" onClick={() => { tic(); choisis.value = [] }}>Effacer</button> : undefined}>
      <div class="rang" style={{ marginBottom: 14 }}>
        <label class="champ pousse"><Icone n="magnifier" t={20} /><input type="search" value={q} onInput={(e) => setQ(e.currentTarget.value)} placeholder="Un ingrédient" aria-label="Chercher un ingrédient" enterkeyhint="done" onKeyDown={(e) => { if (e.key === 'Enter') { if (l[0] && w) bascule(l[0].id); else e.currentTarget.blur() } }} /></label>
        <label class={`rond bleu-plein g52${lit ? ' tourne' : ''}`} aria-label="Photographier mon frigo"><Icone n={lit ? 'arrowsClockwise' : 'camera'} t={23} /><input type="file" accept="image/*" capture="environment" class="vh" disabled={lit} onChange={photo} /></label>
      </div>
      <div class="puces">
        {chips.map((id) => <button key={id} class="puce" aria-pressed={sel.includes(id)} onClick={() => bascule(id)}>{nomCourt(id)}</button>)}
        {!w && !tout && <button class="puce bleu" onClick={() => setTout(true)}>Plus</button>}
        {!chips.length && <p class="s gris">Cet ingrédient n’est dans aucun plat.</p>}
      </div>
      <p class="note" style={{ padding: '12px 0 0' }}>Huile, sel, épices, farine et ail sont supposés être chez toi.</p>
      {sel.length < 2 ? (
        <p class="vide-etat gris equi" style={{ padding: '30px 10px' }}>{sel.length ? 'Encore un ingrédient et je te propose des plats.' : 'Touche ce que tu as sous la main, ou photographie ton frigo.'}</p>
      ) : res.length ? (
        <ul style={{ marginTop: 20 }}>
          {res.map(({ r, manque }) => {
            const s = r.s.includes(slotCourant.value) ? slotCourant.value : r.s.find((x) => p.creneaux.includes(x)) ?? r.s[0]!
            const x = ajuster(r, kcalPour(s)).x
            return (
              <li key={r.id}><button class="plat-l" onClick={(e) => ouvrirPlat(r.id, { x, slot: s, de: e.currentTarget })}>
                <Assiette r={r.id} t={68} />
                <span class="pousse"><span class="t3">{r.n}</span>
                  <span class={`s ${manque.length ? 'gris' : 'bleu'}`}>{manque.length ? `Il manque ${liste(manque.map((m) => nomCourt(m).toLowerCase()))}` : `Tu as tout, ${kcal(dose(r, x).v[0])} kcal`}</span></span>
              </button></li>
            )
          })}
        </ul>
      ) : <p class="vide-etat gris equi" style={{ padding: '30px 10px' }}>Rien de proche pour l’instant. Ajoute un féculent, un légume ou une source de protéines.</p>}
    </Feuille>
  )
}

const liste = (l: string[]) => (l.length <= 3 ? l.join(', ') : `${l.slice(0, 2).join(', ')} et ${l.length - 2} autres`)
