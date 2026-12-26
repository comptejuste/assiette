import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks'
import type { Recipe, Slot } from '../lib/types'
import { autourSeance, SLOTS } from '../lib/nutrition'
import { ajuster, chercherPlats, convient, COURT_SLOT, dose, NOM_SLOT, RECIPES, vegetarien } from '../lib/recipes'
import { alea, totalMenu, type Suggestion } from '../lib/recommend'
import { addDays, dateLongue } from '../lib/dates'
import { duree, kcal } from '../lib/qty'
import {
  basculerFavori, basculerSeance, cibleLe, cleIdees, estFavori, kcalPour, menuDe, menuDuJour, profil, repasRestants, seanceLe, slotCourant, state, suggestions, today, totalLe,
} from '../lib/store'
import { dire, ouvrir, tic } from '../ui/nav'
import { Feuille } from '../ui/sheet'
import { Assiette, Segments } from '../ui/bits'
import { Icone } from '../ui/icons'
import { manger, ouvrirPlat } from './fiche'
import { ouvrirAutre } from './saisie'
import { ouvrirImport } from './importer'
import { estPerso } from '../lib/persos'
import { ouvrirJournee } from './journee'
import { Placard } from './placard'
import { Avatar } from './profil'

export function Plats() {
  const p = profil.value!
  const j = today.value
  const [choix, setChoix] = useState<Slot | null>(null)
  const [tirage, setTirage] = useState(0)
  const slot = choix && p.creneaux.includes(choix) ? choix : slotCourant.value
  const cible = cibleLe(j)
  const t = totalLe(j)
  const reste = cible.k - t[0]
  const resteP = Math.round(cible.p - t[1])
  const seance = seanceLe(j)
  const l = useMemo(() => suggestions(slot, tirage, 8), [slot, tirage, state.value, j])

  // après un repas noté, on passe au suivant
  const n = state.value.journal.length
  const avant = useRef(n)
  useEffect(() => { if (n > avant.current) setChoix(null); avant.current = n }, [n])
  useEffect(() => setChoix(null), [j])

  return (
    <>
      <header class="g large">
        <div class="entete">
          <p class="s gris" style={{ paddingTop: 9 }}>{maj(dateLongue(j))}</p>
          <Avatar />
        </div>
      </header>
      <Moments l={SLOTS.filter((s) => p.creneaux.includes(s))} v={slot} on={(s) => { tic(); setChoix(s) }} />
      <div class="g large rang entre" style={{ marginTop: 8, alignItems: 'flex-start' }}>
        <p class="s gris equi pousse">
          {reste > 120
            ? <>Il te reste <b class="fort num">{kcal(reste)} kcal</b>{resteP > 4 ? <> et <b class="fort num">{resteP} g</b> de protéines</> : null} aujourd’hui.</>
            : 'Tu as ton compte pour aujourd’hui.'}
        </p>
        <button class="puce" aria-pressed={seance} onClick={() => { basculerSeance(j); tic(); dire(`Objectif du jour : ${kcal(cibleLe(j).k)} kcal`) }}>
          <Icone n="barbell" t={18} />{seance ? 'Séance' : 'Repos'}
        </button>
      </div>

      {l.length ? <Vitrine key={`${slot}${tirage}`} l={l} slot={slot} autres={() => { tic(); setTirage(tirage + 1) }} /> : (
        <div class="vide-etat gris"><p class="equi">Aucun plat ne passe tes exclusions pour ce repas. Tu peux les ajuster dans ton profil.</p></div>
      )}

      <div class="autre"><button class="puce" onClick={() => { tic(); ouvrirAutre({ d: j, s: slot }) }}><Icone n="pencil" t={17} />J’ai mangé autre chose</button></div>

      <MaJournee />

      <div class="g large" style={{ marginTop: 12 }}>
        <button class="menu-jour touche rang" onClick={() => ouvrir(() => <Placard />)}>
          <span class="pousse"><span class="t3" style={{ display: 'block' }}>Avec ce que tu as</span><span class="s gris">Dis ce qu’il y a dans ton frigo, ou prends-le en photo.</span></span>
          <Icone n="caretRight" t={14} c="pale" />
        </button>
        <button class="menu-jour touche rang" style={{ marginTop: 12 }} onClick={() => ouvrirImport()}>
          <span class="pousse"><span class="t3" style={{ display: 'block' }}>Ajouter une recette vue en ligne</span><span class="s gris">Colle un lien Instagram, TikTok ou YouTube.</span></span>
          <Icone n="caretRight" t={14} c="pale" />
        </button>
      </div>

      <Rayons slot={slot} />

      <div class="g large bloc">
        <button class="btn doux plein" onClick={() => ouvrir(() => <Tous slot={slot} />)}><Icone n="magnifier" t={18} />{`Chercher dans les ${RECIPES.length} plats`}</button>
      </div>
    </>
  )
}

const maj = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** Le repas du moment, en titre : on change de repas en touchant un mot. */
function Moments({ l, v, on }: { l: Slot[]; v: Slot; on: (s: Slot) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const c = ref.current!
    const b = c.querySelector<HTMLElement>('[aria-selected="true"]')
    if (b) c.scrollTo({ left: b.offsetLeft - 20, behavior: c.dataset.pret ? 'smooth' : 'auto' })
    c.dataset.pret = '1'
  }, [v, l.length])
  return (
    <div class="moments large" role="tablist" aria-label="Repas" ref={ref}>
      {l.map((s) => <button key={s} role="tab" aria-selected={s === v} aria-label={s === 'collation' ? undefined : `${COURT_SLOT[s]}, ${NOM_SLOT[s].toLowerCase()}`} onClick={() => on(s)}>{COURT_SLOT[s]}</button>)}
    </div>
  )
}

/** Les assiettes tournent sur elles-mêmes en défilant. */
function Vitrine({ l, slot, autres }: { l: Suggestion[]; slot: Slot; autres: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const [i, setI] = useState(0)
  const cur = useRef(0)
  const taille = Math.round(Math.min(300, Math.max(210, innerWidth * 0.66), innerHeight * 0.36))

  const dessine = () => {
    const c = ref.current
    if (!c) return
    const mid = c.scrollLeft + c.clientWidth / 2
    let best = 0
    let bd = Infinity
    Array.from(c.children).forEach((e, k) => {
      const h = e as HTMLElement
      const d = (h.offsetLeft + h.offsetWidth / 2 - mid) / (h.offsetWidth + 26)
      const a = Math.min(1, Math.abs(d))
      h.style.transform = `translateX(${-d * taille * 0.17}px) scale(${1 - a * 0.26}) rotate(${d * 46}deg)`
      if (Math.abs(d) < bd) { bd = Math.abs(d); best = k }
    })
    if (best !== cur.current) { cur.current = best; setI(best); tic() }
  }
  useLayoutEffect(() => {
    dessine()
    const o = new ResizeObserver(dessine)
    o.observe(ref.current!)
    return () => o.disconnect()
  }, [])
  const trame = useRef(0)
  const defile = () => { cancelAnimationFrame(trame.current); trame.current = requestAnimationFrame(dessine) }
  const vers = (k: number) => {
    const h = ref.current!.children[k] as HTMLElement | undefined
    if (h) ref.current!.scrollTo({ left: h.offsetLeft + h.offsetWidth / 2 - ref.current!.clientWidth / 2, behavior: 'smooth' })
  }

  const s = l[Math.min(i, l.length - 1)]!
  const fav = estFavori(s.r.id)
  return (
    <section aria-label={`Idées pour ${NOM_SLOT[slot].toLowerCase()}`}>
      <div class="vitrine" ref={ref} onScroll={defile} style={{ '--pl': `${taille}px` }} role="listbox" aria-label="Plats proposés"
        onKeyDown={(e) => { if (e.key === 'ArrowRight') { e.preventDefault(); vers(i + 1) } if (e.key === 'ArrowLeft') { e.preventDefault(); vers(i - 1) } }}>
        {l.map((x, k) => (
          <button key={x.r.id} role="option" aria-selected={k === i} tabIndex={k === i ? 0 : -1} aria-label={x.r.n}
            onClick={(e) => (k === cur.current ? ouvrirPlat(x.r.id, { x: x.x, slot, de: e.currentTarget }) : vers(k))}>
            <Assiette r={x.r.id} t={taille} grande classe="xl" />
          </button>
        ))}
      </div>
      <div class="legende large" key={s.r.id}>
        <button class="nom t1" onClick={() => ouvrirPlat(s.r.id, { x: s.x, slot, de: ref.current!.children[i] as HTMLElement })}>{s.r.n}</button>
        <p class="chiffres num"><span><b>{kcal(s.v[0])}</b> kcal</span><span class="pt" /><span><b>{Math.round(s.v[1])} g</b> de protéines</span><span class="pt" /><span>{duree(s.r.t)}</span></p>
        <p class="raison">{s.raison}</p>
      </div>
      <div class="gestes">
        <button class="rond surface g48" aria-label="Voir d’autres idées" onClick={autres}><Icone n="shuffle" t={21} /></button>
        <button class="btn" onClick={() => manger(s.r.id, s.x, slot)}>Je mange ça</button>
        <button class={`rond surface g48${fav ? ' actif' : ''}`} aria-label="Favori" aria-pressed={fav} onClick={() => { tic(); basculerFavori(s.r.id) }}><Icone n={fav ? 'heartF' : 'heart'} t={21} /></button>
      </div>
    </section>
  )
}

/* ---------- Ma journée ---------- */

function MaJournee() {
  const j = today.value
  const reste = repasRestants(j)
  const demain = reste.length === 0
  const d = demain ? addDays(j, 1) : j
  const m = useMemo(() => (demain ? menuDe(d) : menuDuJour.value), [demain, d, menuDuJour.value, cleIdees.value])
  const l = SLOTS.filter((s) => m[s])
  if (!l.length) return null
  const t = totalMenu(m)
  const deja = demain ? 0 : totalLe(j)[0]
  return (
    <section class="g large bloc">
      <button class="menu-jour touche" onClick={() => ouvrirJournee(d)}>
        <span class="rang entre">
          <span class="pousse">
            <span class="t2" style={{ display: 'block' }}>{demain ? 'Demain' : deja ? 'La suite de ta journée' : 'Ta journée'}</span>
            <span class="s gris num">{kcal(t[0])} kcal et {Math.round(t[1])} g de protéines{deja ? ' de plus' : ''}</span>
          </span>
          <Icone n="caretRight" t={14} c="pale" />
        </span>
        <span class="menu-assiettes">
          {l.map((s) => <span key={s}><Assiette r={m[s]!.r} t={Math.min(78, (innerWidth - 92) / Math.max(3.6, l.length))} /><em>{COURT_SLOT[s]}</em></span>)}
        </span>
      </button>
    </section>
  )
}

/* ---------- Rayons ---------- */

interface Rayon { id: string; n: string; f: (r: Recipe) => boolean; tri?: (a: Recipe, b: Recipe) => number }

const prot = (r: Recipe) => { const v = dose(r).v; return (v[1] * 4) / v[0] }

const RAYONS: Rayon[] = [
  { id: 'perso', n: 'Tes recettes', f: (r) => estPerso(r.id) },
  { id: 'fav', n: 'Tes favoris', f: (r) => estFavori(r.id) },
  { id: 'vite', n: 'Prêts en 10 minutes', f: (r) => r.t <= 10 && !r.s.includes('collation') },
  { id: 'prot', n: 'Les plus protéinés', f: (r) => dose(r).v[1] >= 30, tri: (a, b) => prot(b) - prot(a) },
  { id: 'avant', n: 'Avant la séance', f: (r) => !!r.k?.includes('avant') },
  { id: 'apres', n: 'Après la séance', f: (r) => !!r.k?.includes('apres') },
  { id: 'eco', n: 'Petit budget', f: (r) => r.b === 1 && !r.s.includes('collation') },
  { id: 'vege', n: 'Sans viande ni poisson', f: (r) => vegetarien(r) && !r.s.includes('collation') && !r.s.includes('matin') },
  { id: 'batch', n: 'À préparer d’avance', f: (r) => !!r.k?.includes('batch') },
]

const visibles = () => // une recette qu'on a ajoutée soi-même se retrouve toujours
RECIPES.filter((r) => (estPerso(r.id) || convient(r, profil.value!.evite)) && !state.value.masques.includes(r.id))

function Rayons({ slot }: { slot: Slot }) {
  const j = today.value
  const p = profil.value!
  const { avant } = autourSeance(p.moment)
  const seance = seanceLe(j)
  const l = useMemo(() => {
    const base = visibles()
    const ordre = seance ? (slot === avant ? ['perso', 'fav', 'avant', 'vite', 'prot', 'eco', 'vege', 'batch'] : ['perso', 'fav', 'apres', 'vite', 'prot', 'eco', 'vege', 'batch']) : ['perso', 'fav', 'vite', 'prot', 'eco', 'vege', 'batch']
    return ordre.map((id) => {
      const x = RAYONS.find((y) => y.id === id)!
      const r = base.filter(x.f)
      return { ...x, r: x.tri ? r.sort(x.tri) : r.sort((a, b) => alea(j + id + a.id) - alea(j + id + b.id)) }
    }).filter((x) => x.r.length >= (x.id === 'fav' || x.id === 'perso' ? 1 : 3))
  }, [slot, j, seance, state.value.favoris, state.value.masques, state.value.recettes, p])
  return (
    <>
      {l.map((x) => (
        <section class="bloc rayon" key={x.id}>
          <div class="titre-bloc g large">
            <h2 class="t2">{x.n}</h2>
            {x.r.length > 4 && <button class="lien" onClick={() => ouvrir(() => <Tous slot={slot} rayon={x.id} />)}>Tout voir</button>}
          </div>
          <div class="defile">
            {x.r.slice(0, 10).map((r) => <Vertical key={r.id} r={r} slot={slot} />)}
          </div>
        </section>
      ))}
    </>
  )
}

const portion = (r: Recipe, slot: Slot) => {
  const s = r.s.includes(slot) ? slot : r.s.find((x) => profil.value!.creneaux.includes(x)) ?? r.s[0]!
  return { s, d: ajuster(r, kcalPour(s)) }
}

function Vertical({ r, slot }: { r: Recipe; slot: Slot }) {
  const { s, d } = portion(r, slot)
  return (
    <button class="plat-v touche" onClick={(e) => ouvrirPlat(r.id, { x: d.x, slot: s, de: e.currentTarget })}>
      <Assiette r={r.id} t={136} />
      <span class="t3">{r.n}</span>
      <span class="xs gris num">{kcal(d.v[0])} kcal, {Math.round(d.v[1])} g prot.</span>
    </button>
  )
}

/* ---------- Tous les plats ---------- */

type Filtre = { id: string; n: string; f: (r: Recipe) => boolean }
const FILTRES: Filtre[] = RAYONS.map((r) => ({ id: r.id, n: { perso: 'Tes recettes', fav: 'Favoris', vite: '10 min', prot: 'Protéinés', avant: 'Avant séance', apres: 'Après séance', eco: 'Petit budget', vege: 'Sans viande', batch: 'À l’avance' }[r.id]!, f: r.f }))

function Tous({ slot, rayon }: { slot: Slot; rayon?: string }) {
  const [q, setQ] = useState('')
  const [f, setF] = useState<string | null>(rayon ?? null)
  const [s, setS] = useState<Slot | 'tous'>('tous')
  const l = useMemo(() => {
    const x = FILTRES.find((y) => y.id === f)
    const base = visibles()
      .filter((r) => (s === 'tous' || r.s.includes(s)) && (!x || x.f(r)))
      .sort((a, b) => (x?.id === 'prot' ? prot(b) - prot(a) : a.n.localeCompare(b.n, 'fr')))
    return chercherPlats(q, base)
  }, [q, f, s, state.value.favoris, state.value.masques, state.value.recettes])
  return (
    <Feuille titre="Tous les plats" haute tete={
      <div style={{ flex: 'none', paddingBottom: 10 }}>
        <div class="g">
          <label class="champ"><Icone n="magnifier" t={20} /><input type="search" value={q} onInput={(e) => setQ(e.currentTarget.value)} placeholder="Un plat, un ingrédient" enterkeyhint="search" aria-label="Chercher un plat" onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />{q && <button class="rond" style={{ background: 'none' }} aria-label="Effacer" onClick={() => setQ('')}><Icone n="x" t={14} /></button>}</label>
          <div style={{ marginTop: 10 }}><Segments nom="Repas" v={s} on={setS} l={[{ v: 'tous' as const, n: 'Tous' }, ...SLOTS.map((x) => ({ v: x, n: x === 'collation' ? 'Encas' : COURT_SLOT[x] }))]} /></div>
        </div>
        <div class="defile" style={{ gap: 8, paddingTop: 10 }}>
          {FILTRES.map((x) => <button key={x.id} class="puce" aria-pressed={f === x.id} onClick={() => { tic(); setF(f === x.id ? null : x.id) }}>{x.n}</button>)}
        </div>
      </div>
    }>
      {l.length === 0 && <p class="vide-etat gris equi">{f === 'fav' && !q ? 'Touche le cœur d’un plat pour le retrouver ici.' : f === 'perso' && !q ? 'Les recettes que tu ajoutes avec un lien arrivent ici.' : 'Rien ne correspond. Essaie un autre mot ou retire un filtre.'}</p>}
      <ul>
        {l.map((r) => {
          const { s: x, d } = portion(r, slot)
          return (
            <li key={r.id}>
              <button class="plat-l" onClick={(e) => ouvrirPlat(r.id, { x: d.x, slot: x, de: e.currentTarget })}>
                <Assiette r={r.id} t={68} />
                <span class="pousse"><span class="t3">{r.n}</span><span class="s gris num">{kcal(d.v[0])} kcal, {Math.round(d.v[1])} g de protéines, {duree(r.t)}</span></span>
              </button>
            </li>
          )
        })}
      </ul>
    </Feuille>
  )
}

