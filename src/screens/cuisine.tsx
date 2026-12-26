import { useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks'
import type { Slot } from '../lib/types'
import { AU_SLOT, dose, RECIPE } from '../lib/recipes'
import { FOOD } from '../lib/foods'
import { quantite } from '../lib/qty'
import { chrono, decouperTout, type Bout } from '../lib/etapes'
import { GLOSSAIRE } from '../lib/glossaire'
import { estPerso } from '../lib/persos'
import { demander, Echec, ENNUI } from '../lib/ia'
import { ajouterPlat, cuisiner, cuisson, finirCuisson, majCuisson, profil, retirer, state } from '../lib/store'
import { anime, Feuille, useDialogue, VueCtx } from '../ui/sheet'
import { dire, fermer, fermerTout, onglet, oter, ouvrir, taire, tic } from '../ui/nav'
import { Assiette } from '../ui/bits'
import { Icone } from '../ui/icons'
import { FOND, useTeinte } from '../ui/teinte'
import { useEveil } from '../ui/eveil'
import { enlever, lancer, pause, prolonger, restant } from './minuteurs'

const nomIng = (id: string) => FOOD[id]!.n.replace(/ (crue?s?|sèches?|secs?)( décortiquées)?$/, '')

/** Ouvre la recette pas à pas. Une recette déjà commencée reprend où elle en était. */
export function ouvrirCuisine(c?: { r: string; x: number; n: number; s: Slot; d: string }) {
  taire()
  const avant = cuisson.value
  if (c && avant?.r !== c.r) {
    cuisiner(c)
    if (avant && (avant.faites.length || avant.minuteurs.length)) dire(`${RECIPE[avant.r]!.n} est mis de côté`, { n: 'Reprendre', f: () => majCuisson(avant) })
  }
  ouvrir(() => <Cuisine />)
}

function Cuisine() {
  const vue = useContext(VueCtx)
  const f = useRef<HTMLDivElement>(null)
  const corps = useRef<HTMLDivElement>(null)
  // garde l'affichage pendant l'animation de sortie, une fois la recette terminée
  const garde = useRef(cuisson.value!)
  if (cuisson.value) garde.current = cuisson.value
  const c = garde.current
  const r = RECIPE[c.r]!
  const etapes = useMemo(() => decouperTout(r.e), [r])
  const ing = useMemo(() => dose(r, c.x).i, [r, c.x])
  const ici = r.e.findIndex((_, i) => !c.faites.includes(i))
  const fini = ici < 0
  const pret = c.ing.length === ing.length
  const [ouvert, setOuvert] = useState(!pret && !c.faites.length)
  useDialogue(f)
  useTeinte(vue, FOND)
  useEveil(!vue.sort)

  useLayoutEffect(() => { anime(f.current!, [{ transform: 'translateY(100%)' }, { transform: 'none' }], 480) }, [])
  useLayoutEffect(() => {
    if (vue.sort) anime(f.current!, [{ transform: 'none' }, { transform: 'translateY(100%)' }], 320).onfinish = () => oter(vue.id)
  }, [vue.sort])

  const vers = (sel: string) => setTimeout(() => corps.current?.querySelector(sel)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60)
  // on rouvre une recette commencée : elle reprend à la bonne étape
  useEffect(() => { if (c.faites.length) corps.current!.querySelector('.pas-ici, .fin')?.scrollIntoView({ block: 'center' }) }, [])

  const cocherIng = (id: string) => {
    tic()
    const l = c.ing.includes(id) ? c.ing.filter((x) => x !== id) : [...c.ing, id]
    majCuisson({ ing: l })
    if (l.length === ing.length) setTimeout(() => { setOuvert(false); vers('.pas-ici') }, 450)
  }
  const cocher = (i: number) => {
    tic()
    const oui = !c.faites.includes(i)
    majCuisson({ faites: oui ? [...c.faites, i] : c.faites.filter((x) => x !== i) })
    if (!oui) return
    setOuvert(false)
    vers('.pas-ici, .fin')
  }
  const noter = () => {
    const e = ajouterPlat(c.r, c.x, c.s, c.d)
    finirCuisson(); tic(); fermerTout(); onglet.value = 'journal'
    dire(`Ajouté ${AU_SLOT[c.s]}`, { n: 'Annuler', f: () => retirer(e.id) })
  }
  const eau = c.n > 1 && r.e.some((t) => /\d ?[mc]l|verre|louche/.test(t))

  return (
    <div class="cuisine" ref={f} role="dialog" aria-modal="true" aria-label={`Cuisiner : ${r.n}`} tabIndex={-1} onKeyDown={(e) => e.key === 'Escape' && fermer()}>
      <header class="cuisine-tete">
        <button class="rond" onClick={() => fermer()} aria-label="Réduire la recette"><Icone n="caretDown" t={18} /></button>
        <span class="pousse centre"><b class="une">{r.n}</b><span class="xs gris num" role="status">{fini ? 'Terminé' : `Étape ${ici + 1} sur ${r.e.length}`}</span></span>
        <button class="rond" aria-label="Arrêter la recette" onClick={() => ouvrir(() => <Arreter />)}><Icone n="x" t={16} /></button>
        <span class="barre" aria-hidden="true"><i style={{ width: `${(c.faites.length / r.e.length) * 100}%`, background: 'var(--bleu)' }} /></span>
      </header>

      <div class="cuisine-corps" ref={corps}>
        <div class="g large">
          <section class="mise">
            <h2><button class="rang rayon-tete" aria-expanded={ouvert} onClick={() => { tic(); setOuvert(!ouvert) }}>
              <span class="t2 pousse">Sors tes ingrédients</span>
              {pret ? <span class="coche oui"><Icone n="check" t={13} /></span> : <span class="num s gris">{c.ing.length ? `${c.ing.length} sur ${ing.length}` : c.n > 1 ? `${c.n} portions` : ''}</span>}
              <span class={`tourne-chev${ouvert ? ' ouvert' : ''}`}><Icone n="caretRight" t={13} c="pale" /></span>
            </button></h2>
            <div class="pli" data-plie={ouvert ? undefined : ''} inert={!ouvert}>
              <div class="liste">
                {ing.map(([id, g]) => {
                  const t = quantite(FOOD[id]!, g * c.n)
                  const ok = c.ing.includes(id)
                  return (
                    <button key={id} class="ligne art" role="checkbox" aria-checked={ok} aria-label={`${nomIng(id)}, ${t.main}`} onClick={() => cocherIng(id)}>
                      <span class={`coche${ok ? ' oui' : ''}`}>{ok && <Icone n="check" t={13} />}</span>
                      <span class="pousse ligne-n">{nomIng(id)}</span><span class="val num">{t.main}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          </section>

          {eau && <p class="avis" style={{ marginTop: 14 }}><Icone n="info" t={20} /><span>L’eau indiquée dans les étapes vaut pour une portion. Multiplie-la par {c.n}.</span></p>}

          <ol class="pas-a-pas">
            {etapes.map((l, i) => {
              const ok = c.faites.includes(i)
              return (
                <li key={i} class={ok ? 'pas-fait' : i === ici ? 'pas-ici' : ''} aria-current={i === ici ? 'step' : undefined}>
                  <button class={`coche gros${ok ? ' oui' : ''}`} role="checkbox" aria-checked={ok} aria-label={`Étape ${i + 1}`} onClick={() => cocher(i)}>{ok ? <Icone n="check" t={17} /> : i + 1}</button>
                  <div class="pousse">
                    <p class="pas-texte">{l.map((b, j) => <Morceau key={j} b={b} id={`${i}-${j}`} e={i} />)}</p>
                    {i === ici && <button class="btn plein" onClick={() => cocher(i)}><Icone n="check" t={17} />C’est fait</button>}
                  </div>
                </li>
              )
            })}
          </ol>
          {fini && (
            <section class="fin">
              <Assiette r={c.r} t={210} grande />
              <h2 class="t1">C’est prêt</h2>
              {r.x && <p class="gris equi">{r.x}</p>}
              <button class="btn plein" onClick={noter}><Icone n="plus" t={16} />Noter {AU_SLOT[c.s]}</button>
              <button class="btn doux plein" onClick={() => { finirCuisson(); tic(); fermer() }}>Terminer sans noter</button>
            </section>
          )}
        </div>
      </div>

      <footer class="cuisine-pied">
        <Minuteries />
        <button class="champ surface large demande" onClick={() => ouvrir(() => <Questions e={Math.max(0, fini ? r.e.length - 1 : ici)} />)}><Icone n="question" t={22} /><span class="gris">Une question sur la recette ?</span></button>
      </footer>
    </div>
  )
}

function Morceau({ b, id, e }: { b: Bout; id: string; e: number }) {
  if (b.ms) {
    const m = cuisson.value?.minuteurs.find((x) => x.id === id)
    return (
      <button class={`duree num${m ? ' lancee' : ''}`} aria-label={m ? `${b.t}, minuteur lancé` : `Lancer un minuteur de ${b.t}`} onClick={() => { tic(); if (!m || m.fini) lancer(id, e, b.ms!) }}>
        <Icone n="timer" t={19} />{b.t}
      </button>
    )
  }
  if (b.g !== undefined) {
    const x = GLOSSAIRE[b.g]!
    return <button class="mot" aria-haspopup="dialog" onClick={() => ouvrir(() => <Feuille titre={x.n}><p class="explique equi">{x.d}</p></Feuille>)}>{b.t}</button>
  }
  return <>{b.t}</>
}

function Minuteries() {
  const l = cuisson.value?.minuteurs ?? []
  if (!l.length) return null
  return (
    <ul class="minuteries large">
      {[...l].sort((a, b) => restant(a) - restant(b)).map((m) => (
        <li key={m.id} class={m.fini ? 'sonne' : ''}>
          <span class="pousse"><span class="xs ligne-s">Étape {m.e + 1}</span><b class="num" role="timer">{m.fini ? 'C’est l’heure' : chrono(restant(m))}</b></span>
          <button class="btn petit" onClick={() => { tic(); prolonger(m.id) }} aria-label="+1 min, ajouter une minute">+1 min</button>
          {!m.fini && <button class="rond" aria-label={m.reste === undefined ? 'Mettre en pause' : 'Reprendre'} onClick={() => { tic(); pause(m.id) }}><Icone n={m.reste === undefined ? 'pause' : 'play'} t={17} /></button>}
          <button class="rond" aria-label="Enlever le minuteur" onClick={() => { tic(); enlever(m.id) }}><Icone n={m.fini ? 'check' : 'x'} t={14} /></button>
        </li>
      ))}
    </ul>
  )
}

function Arreter() {
  return (
    <Feuille titre="Arrêter la recette ?">
      <p class="gris equi" style={{ marginBottom: 18 }}>Tes étapes cochées et tes minuteurs seront effacés. Pour y revenir plus tard, réduis-la plutôt avec la flèche.</p>
      <button class="btn plein danger" onClick={() => {
        const avant = state.value.cuisson
        finirCuisson(); tic(); fermer(2)
        dire('Recette arrêtée', { n: 'Annuler', f: () => { if (avant) { cuisiner(avant); majCuisson(avant) } } })
      }}>Arrêter</button>
    </Feuille>
  )
}

/* ---------- Questions ---------- */

function idees(r: string, e: number): string[] {
  const rec = RECIPE[r]!
  const t = rec.e[e]!
  const cle = rec.i.map(([id]) => id).filter((id) => !['epice', 'gras'].includes(FOOD[id]!.c)).slice(0, 2).map(nomIng)
  return [
    ...(/cuis|dor|saisi|enfourn|poch|mijot|grill/i.test(t) ? ['Comment savoir si c’est assez cuit ?'] : []),
    ...(/mijot|sauce|crème|bouillon|épaiss/i.test(t) ? ['C’est trop liquide, je fais quoi ?'] : []),
    ...cle.map((n) => `Par quoi remplacer : ${n.toLowerCase()} ?`),
    'Je peux le préparer à l’avance ?',
  ].slice(0, 4)
}

function Questions({ e }: { e: number }) {
  const c = cuisson.value
  const [t, setT] = useState('')
  const [encours, setEncours] = useState<string | null>(null)
  const [ennui, setEnnui] = useState<string | null>(null)
  const arret = useRef<AbortController | null>(null)
  const fin = useRef<HTMLDivElement>(null)
  useEffect(() => () => arret.current?.abort(), [])
  useEffect(() => { fin.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }) }, [c?.questions.length, encours, ennui])
  if (!c) return <Feuille titre="Une question ?"><span /></Feuille>

  const poser = async (q: string) => {
    q = q.trim()
    if (q.length < 2 || encours) return
    tic(); setT(''); setEnnui(null); setEncours(q)
    arret.current = new AbortController()
    try {
      const r = await demander({ r: c.r, ...(estPerso(c.r) && { perso: { n: RECIPE[c.r]!.n, e: RECIPE[c.r]!.e, i: dose(RECIPE[c.r]!, c.x).i.map(([id, g]): [string, number] => [nomIng(id), g]) } }), x: c.x, n: c.n, e, evite: profil.value!.evite, q, h: c.questions.slice(-4) }, arret.current.signal)
      const ici = cuisson.value
      if (ici?.r === c.r) majCuisson({ questions: [...ici.questions, { q, r }].slice(-20) })
    } catch (x) {
      if ((x as Error).name === 'AbortError') return
      setEnnui(ENNUI[x instanceof Echec ? x.motif : 'panne'])
      setT(q)
    }
    setEncours(null)
  }
  return (
    <Feuille titre="Une question ?" haute
      pied={
        <form class="champ surface" onSubmit={(ev) => { ev.preventDefault(); void poser(t) }}>
          <input value={t} onInput={(ev) => setT(ev.currentTarget.value)} placeholder={`Étape ${e + 1}, je me demande…`} aria-label="Ta question" enterkeyhint="send" maxLength={300} autoComplete="off" />
          <button type="submit" class="rond bleu-plein" disabled={t.trim().length < 2 || !!encours} aria-label="Envoyer"><Icone n="arrowUp" t={18} /></button>
        </form>
      }>
      <div class="echanges" aria-live="polite">
        {c.questions.map((x, i) => <div key={i}><p class="moi">{x.q}</p><p class="rep">{x.r}</p></div>)}
        {encours && <div><p class="moi">{encours}</p><p class="rep attente" aria-label="Réponse en cours"><i /><i /><i /></p></div>}
        {ennui && <p class="avis"><Icone n="warning" t={20} /><span>{ennui}</span></p>}
        <div ref={fin} />
      </div>
      {!encours && <div class="puces" style={{ marginTop: 18 }}>{idees(c.r, e).filter((q) => !c.questions.some((x) => x.q === q)).map((q) => <button key={q} class="puce longue" onClick={() => void poser(q)}>{q}</button>)}</div>}
      <p class="note" style={{ marginTop: 18 }}>Réponses écrites par une IA. En cas de doute sur une viande ou un poisson, fie-toi à la cuisson à cœur.</p>
    </Feuille>
  )
}

/* ---------- Rappel au-dessus des onglets ---------- */

export function EnCuisine() {
  const c = cuisson.value
  const vieux = !!c && Date.now() - c.at > 16 * 3_600_000
  useEffect(() => { if (vieux) finirCuisson() }, [vieux])
  if (!c || vieux) return null
  const r = RECIPE[c.r]!
  const i = r.e.findIndex((_, k) => !c.faites.includes(k))
  const m = [...c.minuteurs].sort((a, b) => restant(a) - restant(b))[0]
  return (
    <button class="mini verre" onClick={() => { tic(); ouvrirCuisine() }}>
      <Assiette r={c.r} t={40} />
      <span class="pousse"><span class="xs gris">{i < 0 ? 'C’est prêt' : `Étape ${i + 1} sur ${r.e.length}`}</span><b class="une">{r.n}</b></span>
      {m && <span class={`num mini-t${m.fini ? ' sonne' : ''}`}>{m.fini ? 'C’est l’heure' : chrono(restant(m))}</span>}
      <Icone n="pot" t={22} c="bleu" />
    </button>
  )
}
