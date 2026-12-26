import { useContext, useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import type { Recipe, Slot, Tag } from '../lib/types'
import { SLOTS } from '../lib/nutrition'
import { ajuster, AU_SLOT, dose, etiquettes, MAX_X, MIN_X, NOM_SLOT, PRIX, RECIPE } from '../lib/recipes'
import { EVITER, FOOD } from '../lib/foods'
import { addDays } from '../lib/dates'
import { duree, kcal, quantite } from '../lib/qty'
import { ajouterPlat, basculerFavori, cuisson, estFavori, fixerPlat, gens, kcalPour, masquer, plan, profil, retirer, retirerRecette, slotCourant, state, today, versCourses } from '../lib/store'
import { anime, calme, Feuille, useDialogue, VueCtx } from '../ui/sheet'
import { dire, fermer, fermerTout, onglet, oter, ouvrir, tic } from '../ui/nav'
import { Assiette, Compte, Ligne, Pas, Segments, TroisMacros } from '../ui/bits'
import { Icone } from '../ui/icons'
import { FOND, useTeinte } from '../ui/teinte'
import { perso } from '../lib/persos'
import { choisirPlat, leRepas } from './choix'
import { ouvrirCuisine } from './cuisine'
import { allerCourses } from './jour'

/** Enregistre un plat et propose d'annuler. */
export function manger(r: string, x: number, slot: Slot, d?: string) {
  const e = ajouterPlat(r, x, slot, d)
  tic()
  dire(`Ajouté ${AU_SLOT[slot]}`, { n: 'Annuler', f: () => retirer(e.id) })
}

export function ouvrirPlat(r: string, o: { x?: number; slot?: Slot; de?: HTMLElement | null; d?: string; change?: boolean } = {}) {
  const de = o.de?.querySelector<HTMLElement>('.assiette') ?? o.de ?? null
  ouvrir(() => <Fiche r={r} x0={o.x} slot0={o.slot} de={de} d={o.d} change={o.change} />)
}

export function Fiche({ r, x0, slot0, de, d, change }: { r: string; x0?: number; slot0?: Slot; de: HTMLElement | null; d?: string; change?: boolean }) {
  const rec = RECIPE[r]!
  const mien = perso(r)
  const vue = useContext(VueCtx)
  const f = useRef<HTMLDivElement>(null)
  const photo = useRef<HTMLDivElement>(null)
  const corps = useRef<HTMLDivElement>(null)
  const p = profil.value!
  const depart: Slot = slot0 ?? (rec.s.includes(slotCourant.value) ? slotCourant.value : rec.s.find((s) => p.creneaux.includes(s)) ?? rec.s[0]!)
  const [slot] = useState(depart)
  const cible = kcalPour(slot, d)
  const [x, setX_] = useState(() => x0 ?? ajuster(rec, cible).x)
  const jour = d ?? today.value
  const prevu = plan.value[jour]?.[slot]?.r === r
  const demain = prevu && slot === 'soir' && plan.value[addDays(jour, 1)]?.midi?.r === r
  // une portion changée ici vaut aussi pour la semaine, et donc pour les courses
  const setX = (n: number) => { setX_(n); if (prevu) fixerPlat(jour, slot, { r, x: n }) }
  const [couverts, setCouverts] = useState(() => (prevu ? gens.value * (demain ? 2 : 1) : mien?.n ?? 1))
  const [volet, setVolet] = useState<'i' | 'e'>('i')
  const ds = dose(rec, x)
  const taille = Math.min(340, innerWidth * 0.82)
  useDialogue(f)
  useTeinte(vue, FOND)

  // l'assiette s'envole depuis la liste jusqu'à sa place
  const vol = (retour: boolean) => {
    const el = photo.current?.querySelector<HTMLElement>('.assiette')
    if (!el || !de?.isConnected || calme()) return null
    const a = de.getBoundingClientRect()
    if (!a.width || a.right < 0 || a.left > innerWidth || a.bottom < 0 || a.top > innerHeight) return null
    const b = el.getBoundingClientRect()
    const t = `translate(${a.left + a.width / 2 - b.left - b.width / 2}px, ${a.top + a.height / 2 - b.top - b.height / 2}px) scale(${a.width / b.width}) rotate(${retour ? -8 : -14}deg)`
    return { el, t }
  }

  useLayoutEffect(() => {
    const v = vol(false)
    if (v) {
      de!.style.visibility = 'hidden'
      anime(v.el, [{ transform: v.t }, { transform: 'none' }], 620)
      anime(f.current!, [{ backgroundColor: 'transparent' }, {}], 300)
      f.current!.querySelectorAll('[data-e]').forEach((e, i) => anime(e, [{ opacity: 0, transform: 'translateY(22px)' }, { opacity: 1, transform: 'none' }], 520, { delay: 70 + i * 40 }))
    } else anime(f.current!, [{ transform: 'translateY(100%)' }, { transform: 'none' }], 480)
    return () => { if (de) de.style.visibility = '' }
  }, [])

  useLayoutEffect(() => {
    if (!vue.sort) return
    const v = corps.current!.scrollTop < 120 ? vol(true) : null
    const fin = () => { if (de) de.style.visibility = ''; oter(vue.id) }
    if (v) {
      anime(f.current!, [{}, { backgroundColor: 'transparent' }], 300)
      f.current!.querySelectorAll('[data-e]').forEach((e) => anime(e, [{ opacity: 1 }, { opacity: 0 }], 180))
      anime(v.el, [{ transform: 'none' }, { transform: v.t }], 460).onfinish = fin
    } else {
      if (de) de.style.visibility = ''
      anime(f.current!, [{ transform: 'none' }, { transform: 'translateY(100%)' }], 320).onfinish = fin
    }
  }, [vue.sort])

  // tirer vers le bas pour fermer
  useEffect(() => {
    const c = corps.current!
    let y0 = 0, x1 = 0, actif = false, ignore = false, dy = 0
    const el = f.current!
    const debut = (e: TouchEvent) => { y0 = e.touches[0]!.clientY; x1 = e.touches[0]!.clientX; actif = false; dy = 0; ignore = c.scrollTop > 0 || !!(e.target as HTMLElement).closest('[data-fixe]') }
    const bouge = (e: TouchEvent) => {
      if (ignore) return
      dy = e.touches[0]!.clientY - y0
      if (!actif) {
        if (Math.abs(dy) < 8) return
        if (dy < 0 || Math.abs(e.touches[0]!.clientX - x1) > dy) { ignore = true; return }
        actif = true
      }
      if (e.cancelable) e.preventDefault()
      const k = Math.max(0, dy)
      photo.current!.style.transform = `translateY(${k * 0.5}px) scale(${1 - Math.min(0.16, k / 1600)})`
    }
    const fin = () => {
      if (!actif) return
      actif = false
      if (dy > 110) return fermer()
      anime(photo.current!, [{ transform: photo.current!.style.transform }, { transform: 'none' }], 340).onfinish = (e) => { photo.current && (photo.current.style.transform = ''); (e.target as Animation).cancel() }
    }
    el.addEventListener('touchstart', debut, { passive: true })
    el.addEventListener('touchmove', bouge, { passive: false })
    el.addEventListener('touchend', fin)
    return () => { el.removeEventListener('touchstart', debut); el.removeEventListener('touchmove', bouge); el.removeEventListener('touchend', fin) }
  }, [])

  const fav = estFavori(r)

  return (
    <div class="fiche" ref={f} role="dialog" aria-modal="true" aria-label={rec.n} tabIndex={-1} onKeyDown={(e) => e.key === 'Escape' && fermer()}>
      <div class="fiche-barre" data-e>
        <button class="rond" onClick={() => fermer()} aria-label="Fermer"><Icone n="caretDown" t={18} /></button>
        <span class="rang" style={{ gap: 10 }}>
          {change && d && <button class="rond" aria-label={`Changer ${leRepas(slot, d)}`} onClick={() => { tic(); choisirPlat(d, slot, 2) }}><Icone n="arrowsClockwise" t={20} /></button>}
          <button class={`rond${fav ? ' actif' : ''}`} aria-pressed={fav} aria-label="Favori" onClick={() => { tic(); basculerFavori(r) }}><Icone n={fav ? 'heartF' : 'heart'} t={21} /></button>
          <button class="rond" aria-label="Plus d’options" onClick={() => ouvrir(() => <Options r={r} x={x * couverts} />)}><Icone n="dots" t={20} /></button>
        </span>
      </div>
      <div class="fiche-corps" ref={corps}>
        <div class="fiche-photo" ref={photo}><Assiette r={r} t={taille} grande classe="xl" /></div>
        <div class="g large" data-e>
          <h1 class="t1 centre">{rec.n}</h1>
          <p class="centre gris equi" style={{ marginTop: 6 }}>{rec.d}</p>
          <p class="infos">
            <span><Icone n="clock" t={17} />{duree(rec.t)}</span>
            <span>{PRIX[rec.b]}</span>
            {rec.k?.includes('batch') && <span>Se prépare à l’avance</span>}
            {rec.k?.includes('repos') && <span>Repos au frigo</span>}
          </p>
          {mien?.url && <p class="centre" style={{ marginTop: 6 }}><a class="lien source" href={mien.url} target="_blank" rel="noopener noreferrer">{mien.ou === 'site' ? 'Voir la page' : 'Voir la vidéo'}{mien.auteur && ` de ${mien.auteur}`}</a></p>}
        </div>
        <div class="g large bloc" style={{ marginTop: 26 }} data-e>
          <div class="carte">
            <div class="portion">
              <p class="grand-kcal"><Compte v={ds.v[0]} /><small>kcal</small></p>
              <Pas nom="Taille de la portion" v={x} on={setX} pas={0.1} min={MIN_X} max={MAX_X} aff={`×${String(Math.round(x * 100) / 100).replace('.', ',')}`} />
            </div>
            <p class="xs gris" style={{ margin: '6px 0 16px' }}>{phrase(ds.v[0], cible, slot)}</p>
            <TroisMacros v={ds.v} />
          </div>
        </div>
        {mien && (
          <p class="g large note" style={{ paddingTop: 12 }} data-e>
            {mien.partielle ? 'La recette d’origine était incomplète, je l’ai complétée. ' : ''}{mien.note ? `${mien.note.replace(/[.\s]*$/, '')}. ` : ''}Quantités et calories estimées par une IA. {avertir(rec, p.evite)}
          </p>
        )}
        <div class="g large" style={{ marginTop: 26 }} data-e>
          <Segments nom="Recette" v={volet} on={setVolet} l={[{ v: 'i', n: 'Ingrédients' }, { v: 'e', n: 'Préparation' }]} />
          {volet === 'i' ? (
            <div style={{ marginTop: 12 }}>
              <div class="rang entre" style={{ padding: '6px 0 8px' }}>
                <span class="gris s">{couverts === 1 ? 'Pour toi' : `${couverts} portions`}{demain && ', avec demain midi'}</span>
                <Pas nom="Nombre de portions" v={couverts} on={setCouverts} min={1} max={16} />
              </div>
              <ul>
                {ds.i.map(([id, q]) => {
                  const t = quantite(FOOD[id]!, q * couverts)
                  return <li class="ing" key={id}><span>{FOOD[id]!.n.replace(/ (crue?s?|sèches?|secs?)( décortiquées)?$/, '')}</span><b class="num">{t.main}{t.sub && <small>{t.sub}</small>}</b></li>
                })}
              </ul>
              <p class="note" style={{ padding: '12px 0 0' }}>Viande, poisson, riz, pâtes et légumes secs : poids avant cuisson.</p>
            </div>
          ) : (
            <div style={{ marginTop: 24 }}>
              <ol class="etapes">{rec.e.map((e) => <li key={e}>{e}</li>)}</ol>
              {rec.x && <p class="avis" style={{ marginTop: 4 }}><Icone n="info" t={20} /><span>{rec.x}</span></p>}
            </div>
          )}
        </div>
      </div>
      <div class="fiche-pied" data-e>
        <button class="btn pousse" onClick={() => { tic(); ouvrirCuisine({ r, x, n: couverts, s: slot, d: jour }) }}><Icone n="pot" t={21} />{cuisson.value?.r === r ? 'Reprendre' : 'Cuisiner'}</button>
        <button class="btn doux pousse" aria-label={`Noter ${AU_SLOT[slot]}`} onClick={() => { manger(r, x, slot, d); fermerTout() }}><Icone n="plus" t={16} />Noter</button>
        <button class="btn doux" style={{ padding: 0, width: 56, flex: 'none' }} aria-label="Choisir un autre repas" onClick={() => ouvrir(() => <ChoixRepas r={r} x={x} d={d} />)}><Icone n="caretDown" t={16} /></button>
      </div>
    </div>
  )
}

/** Une recette ajoutée peut contenir ce que la personne évite. */
const avertir = (r: Recipe, evite: Tag[]) => {
  const l = EVITER.filter((e) => evite.includes(e.t) && etiquettes(r).has(e.t)).map((e) => e.n.toLowerCase())
  return l.length ? <b class="fort">Attention, contient ce que tu évites : {l.join(', ')}.</b> : null
}

const phrase = (k: number, cible: number, slot: Slot) => {
  const e = (k - cible) / cible
  if (Math.abs(e) < 0.09) return `Portion calée sur ce qu’il te faut ${AU_SLOT[slot]}.`
  return e > 0 ? `${kcal(k - cible)} kcal de plus que prévu ${AU_SLOT[slot]}.` : `${kcal(cible - k)} kcal de moins que prévu ${AU_SLOT[slot]}.`
}

function ChoixRepas({ r, x, d }: { r: string; x: number; d?: string }) {
  return (
    <Feuille titre="Pour quel repas ?">
      <div class="liste">
        {SLOTS.map((s) => <Ligne key={s} avant={<Icone n={s} t={22} />} n={NOM_SLOT[s]} on={() => { manger(r, x, s, d); fermerTout(); onglet.value = 'journal' }} />)}
      </div>
    </Feuille>
  )
}

function Options({ r, x }: { r: string; x: number }) {
  const cache = state.value.masques.includes(r)
  return (
    <Feuille titre={RECIPE[r]!.n}>
      <div class="liste">
        <Ligne avant={<Icone n="basket" />} n="Ajouter à ma liste de courses" chev={false} on={() => { versCourses(r, x); tic(); fermer(); dire('Ingrédients ajoutés aux courses', { n: 'Voir', f: allerCourses }) }} />
        <Ligne avant={<Icone n="eyeSlash" />} n={cache ? 'Me le proposer à nouveau' : 'Ne plus me le proposer'} chev={false}
          on={() => { masquer(r, !cache); fermer(cache ? 1 : 2); dire(cache ? 'Il reviendra dans tes idées' : 'Tu ne le verras plus dans tes idées', cache ? undefined : { n: 'Annuler', f: () => masquer(r, false) }) }} />
        {perso(r) && <Ligne avant={<Icone n="trash" />} n="Supprimer cette recette" chev={false} on={() => { const annuler = retirerRecette(r); tic(); fermerTout(); dire('Recette supprimée', { n: 'Annuler', f: annuler }) }} />}
      </div>
    </Feuille>
  )
}
