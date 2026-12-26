import type { ComponentChildren } from 'preact'
import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import type { Entry, Food, Item, Slot, Vals } from '../lib/types'
import { chercher, FOOD, FOODS, valsPour } from '../lib/foods'
import { mul, SLOTS } from '../lib/nutrition'
import { fraction, kcal, nf, pluriel } from '../lib/qty'
import { AU_SLOT, COURT_SLOT } from '../lib/recipes'
import { ajouter, ecrirePhoto, memoriserAliment, modifier, oublierAliment, recents, remettre, retirer, state, today, totalItems, uid } from '../lib/store'
import { analyserPhoto, analyserTexte, Echec, MESSAGE, type Confiance } from '../lib/ia'
import { dateRelative } from '../lib/dates'
import { dire, fermer, fermerTout, onglet, ouvrir, remplacer, tic } from '../ui/nav'
import { Feuille } from '../ui/sheet'
import { Compte, Pas, Reglette, Segments, TroisMacros, Vignette } from '../ui/bits'
import { Icone, type Nom } from '../ui/icons'
import { jourVu } from './jour'
import { Scan } from './scan'

export interface Lieu { d: string; s: Slot }

const choixSlot = SLOTS.map((s) => ({ v: s, n: s === 'collation' ? 'Encas' : COURT_SLOT[s] }))
const ChoixSlot = ({ v, on }: { v: Slot; on: (s: Slot) => void }) => <Segments nom="Repas" v={v} on={on} l={choixSlot} />

/** Note le repas, ferme tout et montre le journal. */
export function noter(e: Omit<Entry, 'id' | 'at'>) {
  const x = ajouter(e)
  tic()
  fermerTout()
  jourVu.value = e.d
  onglet.value = 'journal'
  dire(`Ajouté ${AU_SLOT[e.s]}${e.d === today.value ? '' : `, ${dateRelative(e.d, today.value).toLowerCase()}`}`, { n: 'Annuler', f: () => retirer(x.id) })
}

export function supprimerAvecAnnuler(id: string) {
  const e = retirer(id)
  if (e) dire('Supprimé', { n: 'Annuler', f: () => remettre(e) })
}

/* ---------- Quantité d'un aliment ---------- */

interface PropsQte { f: Food; lieu: Lieu; q0?: number; on?: (i: Item) => void; id?: string }

export function Quantite({ f, lieu, q0, on, id }: PropsQte) {
  const unites: [string, number][] = [...f.u, ['g', 1]]
  const depart = () => {
    if (q0 === undefined) return { u: 0, n: f.u.length ? 1 : 100 }
    const u = f.u.findIndex(([, g]) => { const n = q0 / g; return n >= 0.5 && n <= 20 && Math.abs(n * 2 - Math.round(n * 2)) < 0.02 })
    return u >= 0 ? { u, n: Math.round((q0 / f.u[u]![1]) * 2) / 2 } : { u: unites.length - 1, n: q0 }
  }
  const [{ u, n }, set] = useState(depart)
  const [slot, setSlot] = useState(lieu.s)
  const enG = u === unites.length - 1
  const q = Math.round(n * unites[u]![1])
  const v = valsPour(f, q)
  const liquide = f.c === 'boisson' || /lait|boisson/i.test(f.n) && f.c === 'lait'
  const item: Item = { n: f.n, q, v: f.v, a: f.id }
  const valider = () => {
    if (on) { on(item); fermer(); return }
    if (id) { modifier(id, { s: slot, n: f.n, v, items: [item] }); tic(); fermer(); dire('Modifié'); return }
    noter({ d: lieu.d, s: slot, n: f.n, v, src: f.code ? 'code' : 'aliment', items: [item] })
  }
  const petit = (f.u[0]?.[1] ?? 100) < 40
  return (
    <Feuille titre={f.n} pied={<button class="btn plein" disabled={q <= 0} onClick={valider}>{on ? 'Ajouter à l’assiette' : id ? 'Enregistrer' : `Ajouter ${AU_SLOT[slot]}`}</button>}>
      {f.m && <p class="s gris" style={{ marginTop: -10, marginBottom: 14 }}>{f.m}</p>}
      <div class="puces" style={{ justifyContent: 'center', marginBottom: 14 }}>
        {unites.map(([l, g], i) => (
          <button key={l} class="puce" aria-pressed={i === u} onClick={() => { if (i === u) return; tic(); set({ u: i, n: i === unites.length - 1 ? q || 100 : Math.max(0.5, Math.round((q / g) * 2) / 2) || 1 }) }}>
            {l === 'g' ? (liquide ? 'Millilitres' : 'Grammes') : l.charAt(0).toUpperCase() + l.slice(1)}
          </button>
        ))}
      </div>
      {enG ? (
        <Reglette key="g" v={n} on={(x) => set({ u, n: x })} min={0} max={petit ? 300 : 1200} pas={petit ? 1 : 5} unite={liquide ? 'ml' : 'g'} nom="Quantité" />
      ) : (
        <div class="gros-pas" data-fixe>
          <button class="rond g56" aria-label="Moins" disabled={n <= 0.5} onClick={() => { tic(); set({ u, n: n - 0.5 }) }}><Icone n="minus" t={20} /></button>
          <p class="centre"><span class="nombre num" style={{ display: 'block' }}>{fraction(n)}</span><span class="s gris">{pluriel(unites[u]![0], n)}, {nf(q)} {liquide ? 'ml' : 'g'}</span></p>
          <button class="rond g56" aria-label="Plus" disabled={n >= 20} onClick={() => { tic(); set({ u, n: n + 0.5 }) }}><Icone n="plus" t={20} /></button>
        </div>
      )}
      <div class="carte" style={{ marginTop: 16 }}>
        <p class="grand-kcal" style={{ marginBottom: 14 }}><Compte v={v[0]} /><small>kcal</small></p>
        <TroisMacros v={v} />
      </div>
      {!on && <div style={{ margin: '14px 0 6px' }}><ChoixSlot v={slot} on={setSlot} /></div>}
      {id && <button class="btn danger plein" onClick={() => { fermer(); supprimerAvecAnnuler(id) }}>Supprimer</button>}
      {!id && !on && f.c === 'perso' && state.value.mesAliments.some((x) => x.id === f.id) && (
        <button class="btn danger plein" onClick={() => { oublierAliment(f.id); fermer(); dire('Aliment oublié', { n: 'Annuler', f: () => memoriserAliment(f) }) }}>Oublier cet aliment</button>
      )}
    </Feuille>
  )
}

/* ---------- Assiette composée : résultat d'un scan ou repas à corriger ---------- */

export interface Brouillon {
  n: string
  items: Item[]
  src: Entry['src']
  confiance?: Confiance
  remarque?: string
  /** photo à enregistrer : grande pour relancer l'analyse, carrée pour le journal */
  photo?: { grande: Blob; carree: Blob }
  r?: string
  x?: number
}

const pasDe = (q: number) => (q < 20 ? 1 : q < 60 ? 5 : 10)

export function Editeur({ b, lieu, e }: { b: Brouillon; lieu: Lieu; e?: Entry }) {
  const [nom, setNom] = useState(b.n)
  const [items, setItems] = useState(b.items.map((i, k) => ({ ...i, k })))
  const [part, setPart] = useState(1)
  const [slot, setSlot] = useState(lieu.s)
  const [info, setInfo] = useState({ c: b.confiance, r: b.remarque })
  const [relance, setRelance] = useState(false)
  const suivant = useRef(b.items.length)
  const vifs = items.filter((i) => i.q > 0)
  const v = mul(totalItems(vifs), part)
  const url = useMemo(() => (b.photo ? URL.createObjectURL(b.photo.carree) : undefined), [])
  useEffect(() => () => { if (url) URL.revokeObjectURL(url) }, [])

  const change = (k: number, q: number) => setItems((l) => l.map((i) => (i.k === k ? { ...i, q } : i)))
  const plus = (i: Item) => setItems((l) => [...l, { ...i, k: suivant.current++ }])

  const valider = async () => {
    const finaux = vifs.map(({ k: _, ...i }) => ({ ...i, q: Math.round(i.q * part) }))
    const n = nom.trim() || 'Repas'
    if (e) {
      // un plat de l'app dont on a changé les ingrédients garde sa photo, pas sa portion
      modifier(e.id, { n, s: slot, items: finaux, v: totalItems(finaux), x: undefined })
      tic(); fermer(); dire('Modifié')
      return
    }
    let photo: string | undefined
    if (b.photo) {
      const cle = uid()
      if (await ecrirePhoto(cle, b.photo.carree)) photo = cle
    }
    noter({ d: lieu.d, s: slot, n, v: totalItems(finaux), src: b.src, items: finaux, photo })
  }

  const corriger = async (note: string) => {
    setRelance(true)
    try {
      const a = b.photo ? await analyserPhoto(b.photo.grande, note) : await analyserTexte(`${nom}. ${note}`)
      setNom(a.nom)
      setItems(a.items.map((i) => ({ ...i, k: suivant.current++ })))
      setInfo({ c: a.confiance, r: a.remarque })
      setPart(1)
      tic()
      dire('Analyse mise à jour')
    } catch (x) {
      dire(MESSAGE[x instanceof Echec ? x.motif : 'panne'].t)
    } finally {
      setRelance(false)
    }
  }

  return (
    <Feuille titre={e ? 'Modifier' : 'Ton assiette'} haute
      pied={<button class="btn plein" disabled={!vifs.length || relance} onClick={valider}>{e ? 'Enregistrer' : `Ajouter ${AU_SLOT[slot]}`}</button>}>
      <div class="rang" style={{ gap: 16, alignItems: 'center' }}>
        {url
          ? <span class={`assiette photo${relance ? ' relance' : ''}`} style={{ width: 104, height: 104 }}><img src={url} alt="" width={104} height={104} /></span>
          : <Vignette e={e ?? { src: b.src, r: b.r }} t={104} />}
        <div class="pousse">
          <textarea class="t2 nom-edit" value={nom} rows={2} maxLength={80} aria-label="Nom du repas" enterkeyhint="done" onInput={(x) => setNom(x.currentTarget.value.replace(/\n/g, ' '))} onKeyDown={(x) => { if (x.key === 'Enter') { x.preventDefault(); x.currentTarget.blur() } }} />
          <p class="grand-kcal" style={{ marginTop: 6 }}><Compte v={v[0]} /><small>kcal</small></p>
        </div>
      </div>

      <div class="carte" style={{ marginTop: 18 }}><TroisMacros v={v} /></div>

      {info.c && (
        <p class="note" style={{ padding: '10px 4px 0' }}>
          {info.c === 'bonne' ? 'Estimation à l’œil, à 15 % près.' : info.c === 'moyenne' ? 'Estimation à l’œil, à 25 % près. Vérifie les quantités.' : 'Photo difficile à lire : vérifie bien les quantités.'}
          {info.r ? ` ${info.r}` : ''}
        </p>
      )}

      <div class="rang entre" style={{ margin: '24px 0 10px' }}>
        <h3 class="t3">Dans l’assiette</h3>
        <button class="lien rang" style={{ gap: 5 }} onClick={() => ouvrir(() => <Recherche lieu={{ d: lieu.d, s: slot }} on={plus} />)}><Icone n="plus" t={13} />Ajouter</button>
      </div>
      <div class={`liste${relance ? ' attente' : ''}`}>
        {items.map((i) => (
          <div class={`ligne${i.q <= 0 ? ' enleve' : ''}`} key={i.k}>
            <button class="pousse" style={{ padding: '4px 0' }} onClick={() => ouvrir(() => <Reglage i={i} on={(q) => change(i.k, q)} />)}>
              <span class="ligne-n">{i.n}</span>
              <span class="xs gris num">{i.q > 0 ? `${kcal((i.v[0] * i.q * part) / 100)} kcal` : 'Retiré'}</span>
            </button>
            {i.q > 0
              ? <Pas nom={i.n} v={i.q} on={(q) => change(i.k, q)} pas={pasDe(i.q)} min={0} max={2000} aff={`${nf(i.q * part)} g`} />
              : <button class="btn doux petit" onClick={() => change(i.k, b.items.find((x) => x.n === i.n)?.q || 100)}>Remettre</button>}
          </div>
        ))}
      </div>

      <div class="rang entre" style={{ marginTop: 18 }}>
        <span><span class="t3" style={{ display: 'block' }}>Ta part</span><span class="xs gris">Resservi, ou pas fini ?</span></span>
        <Pas nom="Ta part" v={part} on={setPart} pas={0.25} min={0.25} max={4} aff={`×${nf(part, 2)}`} />
      </div>

      {(b.photo || b.src === 'texte') && !e && <Correction on={corriger} off={relance} />}

      <div style={{ margin: '20px 0 8px' }}><ChoixSlot v={slot} on={setSlot} /></div>
      {e && <button class="btn danger plein" onClick={() => { fermer(); supprimerAvecAnnuler(e.id) }}>Supprimer</button>}
    </Feuille>
  )
}

function Correction({ on, off }: { on: (t: string) => void; off: boolean }) {
  const [t, setT] = useState('')
  const envoie = () => { if (t.trim().length > 1 && !off) { on(t.trim()); setT('') } }
  return (
    <div style={{ marginTop: 18 }}>
      <label class="champ">
        <Icone n="pencil" t={19} />
        <input value={t} maxLength={200} disabled={off} onInput={(e) => setT(e.currentTarget.value)} placeholder="Corrige : « c’est du skyr, sans miel »" enterkeyhint="send" aria-label="Corriger l’analyse" onKeyDown={(e) => { if (e.key === 'Enter') { e.currentTarget.blur(); envoie() } }} />
        {t.trim().length > 1 && <button class="btn petit" disabled={off} onClick={envoie}>Refaire</button>}
      </label>
    </div>
  )
}

function Reglage({ i, on }: { i: Item; on: (q: number) => void }) {
  const [q, setQ] = useState(i.q)
  return (
    <Feuille titre={i.n} pied={<button class="btn plein" onClick={() => { on(q); fermer() }}>OK</button>}>
      <Reglette v={q} on={setQ} min={0} max={i.v[0] > 600 ? 200 : 1000} pas={i.v[0] > 600 ? 1 : 5} unite="g" nom="Quantité" />
      <p class="centre gris num s" style={{ margin: '8px 0 12px' }}>{kcal((i.v[0] * q) / 100)} kcal, {Math.round((i.v[1] * q) / 100)} g de protéines</p>
      <button class="btn danger plein" onClick={() => { on(0); fermer() }}>Retirer de l’assiette</button>
    </Feuille>
  )
}

/* ---------- Recherche ---------- */

const aliment = (id: string): Food | undefined => FOOD[id] ?? state.value.mesAliments.find((f) => f.id === id)

/** Un repas mangé en dehors des plats de l'app : photo, phrase, aliment ou calories. */
export const ouvrirAutre = (lieu: Lieu) => ouvrir(() => <Recherche lieu={lieu} autre />)

/** `autre` : on n'est parti d'aucun repas précis, il se choisit donc ici, et le clavier reste fermé pour montrer les choix. */
export function Recherche({ lieu: l0, on, autre }: { lieu: Lieu; on?: (i: Item) => void; autre?: boolean }) {
  const [s, setS] = useState(l0.s)
  const lieu = { d: l0.d, s }
  const [q, setQ] = useState('')
  const [charge, setCharge] = useState(false)
  const champ = useRef<HTMLInputElement>(null)
  const stop = useRef<AbortController>(null)
  useEffect(() => { if (!autre) champ.current?.focus({ preventScroll: true }); return () => stop.current?.abort() }, [])
  const ids = useMemo(() => recents.value.flatMap((e) => (e.items?.length === 1 && e.items[0]!.a ? [e.items[0]!.a!] : [])), [recents.value])
  const l = useMemo(() => chercher(q, state.value.mesAliments, ids, 40), [q, state.value.mesAliments])
  const choisir = (f: Food, q0?: number) => ouvrir(() => <Quantite f={f} lieu={lieu} q0={q0} on={on ? (i) => { on(i); fermer() } : undefined} />)

  const estimer = async () => {
    champ.current?.blur()
    setCharge(true)
    stop.current = new AbortController()
    try {
      const a = await analyserTexte(q.trim(), stop.current.signal)
      if (on) { a.items.forEach(on); fermer() }
      else remplacer(() => <Editeur b={{ n: a.nom, items: a.items, src: 'texte', confiance: a.confiance, remarque: a.remarque }} lieu={lieu} />)
    } catch (x) {
      if ((x as Error).name === 'AbortError') return
      const m = MESSAGE[x instanceof Echec ? x.motif : 'panne']
      dire(x instanceof Echec && x.motif === 'vide' ? 'Je n’ai pas compris ce repas, précise un peu' : m.t)
      setCharge(false)
    }
  }

  return (
    <Feuille titre={on ? 'Ajouter un ingrédient' : autre ? 'Qu’as-tu mangé ?' : `Ajouter ${AU_SLOT[lieu.s]}`} haute tete={
      <div class="g" style={{ flex: 'none', paddingBottom: 12 }}>
        <label class="champ"><Icone n="magnifier" t={20} />
          <input ref={champ} type="search" value={q} maxLength={200} onInput={(e) => setQ(e.currentTarget.value)} placeholder={autre ? 'Ex. : kebab, frites et un coca' : 'Un aliment, ou décris ton repas'} enterkeyhint="search" autocomplete="off" autocorrect="off" aria-label="Chercher un aliment" onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur() }} />
          {q && <button class="rond" style={{ background: 'none' }} aria-label="Effacer" onClick={() => { setQ(''); champ.current?.focus() }}><Icone n="x" t={14} /></button>}
        </label>
        {autre && <div style={{ marginTop: 12 }}><ChoixSlot v={s} on={setS} /></div>}
      </div>
    }>
      {q.trim().length > 2 && (
        <button class="ligne estimer" disabled={charge} onClick={estimer}>
          <span class={`rond bleu-plein${charge ? ' tourne' : ''}`}><Icone n={charge ? 'arrowsClockwise' : 'text'} t={20} /></span>
          <span class="pousse"><span class="t3" style={{ display: 'block' }}>{charge ? 'Estimation en cours…' : 'Estimer ce repas'}</span><span class="xs gris coupe">« {q.trim()} »</span></span>
        </button>
      )}
      {q.trim() ? (
        l.length ? (
          <ul class="resultats">{l.map((f) => <Aliment key={f.id} f={f} on={() => choisir(f)} />)}</ul>
        ) : (
          <p class="s gris equi" style={{ padding: '18px 4px' }}>Aucun aliment ne porte ce nom. Décris ton repas en une phrase et touche « Estimer ce repas », ou crée l’aliment avec son étiquette.</p>
        )
      ) : (
        <Vierge lieu={lieu} on={on} choisir={choisir} />
      )}
    </Feuille>
  )
}

const Aliment = ({ f, on }: { f: Food; on: () => void }) => (
  <li>
    <button class="res" onClick={on}>
      <span class="pousse"><span class="ligne-n">{f.n}</span><span class="xs gris">{f.m ? `${f.m}, ` : ''}{f.u[0] ? `1 ${f.u[0][0]}` : '100 g'}</span></span>
      <span class="num s"><b class="fort">{kcal((f.v[0] * (f.u[0]?.[1] ?? 100)) / 100)}</b> <span class="gris">kcal</span></span>
      <Icone n="plus" t={14} c="bleu" />
    </button>
  </li>
)

const FREQUENTS = ['oeuf', 'banane', 'pain-complet', 'riz-cuit', 'pates-cuites', 'poulet-cuit', 'yaourt', 'pomme', 'fromage-blanc', 'thon', 'salade', 'huile-olive']

function Vierge({ lieu, on, choisir }: { lieu: Lieu; on?: (i: Item) => void; choisir: (f: Food, q?: number) => void }) {
  const rec = recents.value.filter((e) => (on ? e.items?.length === 1 : true)).slice(0, 12)
  const miens = state.value.mesAliments.slice(0, 20)
  const refaire = (e: Entry) => {
    if (e.items?.length === 1 && e.items[0]!.a) { const f = aliment(e.items[0]!.a!); if (f) return choisir(f, e.items[0]!.q) }
    noter({ d: lieu.d, s: lieu.s, n: e.n, v: e.v, src: e.src, items: e.items, r: e.r, x: e.x })
  }
  return (
    <>
      <div class={`raccourcis${on ? '' : ' quatre'}`}>
        {!on && <Raccourci i="camera" n="Prendre en photo" on={() => ouvrir(() => <Scan lieu={lieu} />)} />}
        <Raccourci i="barcode" n="Code-barres" on={() => ouvrir(() => <Scan lieu={lieu} mode="code" on={on} />)} />
        <Raccourci i="plusSquare" n="Créer un aliment" on={() => ouvrir(() => <Creer apres={(f) => { fermer(); choisir(f) }} />)} />
        {!on && <Raccourci i="fork" n="Juste des calories" on={() => ouvrir(() => <Libre lieu={lieu} />)} />}
      </div>
      {rec.length > 0 && (
        <section style={{ marginTop: 22 }}>
          <h3 class="t3" style={{ marginBottom: 4 }}>Récents</h3>
          <ul class="resultats">
            {rec.map((e) => (
              <li key={e.id}><button class="res" onClick={() => refaire(e)}>
                <Vignette e={{ r: e.r, src: e.src, photo: e.photo }} t={42} />
                <span class="pousse"><span class="ligne-n">{e.n}</span></span>
                <span class="num s"><b class="fort">{kcal(e.v[0])}</b> <span class="gris">kcal</span></span>
                <Icone n="plus" t={14} c="bleu" />
              </button></li>
            ))}
          </ul>
        </section>
      )}
      {miens.length > 0 && (
        <section style={{ marginTop: 22 }}>
          <h3 class="t3" style={{ marginBottom: 4 }}>Tes aliments</h3>
          <ul class="resultats">{miens.map((f) => <Aliment key={f.id} f={f} on={() => choisir(f)} />)}</ul>
        </section>
      )}
      <section style={{ marginTop: 22 }}>
        <h3 class="t3" style={{ marginBottom: 4 }}>Courants</h3>
        <ul class="resultats">{FREQUENTS.map((id) => FOOD[id]).filter((f): f is Food => !!f).map((f) => <Aliment key={f.id} f={f} on={() => choisir(f)} />)}</ul>
      </section>
      <p class="note" style={{ padding: '18px 0 0' }}>{FOODS.length} aliments, valeurs nutritionnelles de l’USDA.</p>
    </>
  )
}

const Raccourci = ({ i, n, on }: { i: Nom; n: string; on: () => void }) => (
  <button class="raccourci touche" onClick={on}><Icone n={i} t={24} /><span>{n}</span></button>
)

/* ---------- Calories saisies directement ---------- */

function Libre({ lieu, e }: { lieu: Lieu; e?: Entry }) {
  const [k, setK] = useState(e ? Math.round(e.v[0] / 10) * 10 : 400)
  const [n, setN] = useState(e && e.n !== 'Repas' ? e.n : '')
  const [slot, setSlot] = useState(lieu.s)
  const valider = () => {
    const x = { s: slot, n: n.trim() || 'Repas', v: [k, 0, 0, 0, 0] as Vals }
    if (e) { modifier(e.id, x); tic(); fermer(); dire('Modifié') } else noter({ d: lieu.d, ...x, src: 'libre' })
  }
  return (
    <Feuille titre="Juste des calories" pied={<button class="btn plein" disabled={k <= 0} onClick={valider}>{e ? 'Enregistrer' : `Ajouter ${AU_SLOT[slot]}`}</button>}>
      <Reglette v={k} on={setK} min={0} max={2000} pas={10} unite="kcal" nom="Calories" />
      <label class="champ" style={{ margin: '10px 0 14px' }}><input value={n} maxLength={60} onInput={(e) => setN(e.currentTarget.value)} placeholder="Nom (facultatif)" aria-label="Nom" enterkeyhint="done" onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} /></label>
      <ChoixSlot v={slot} on={setSlot} />
      <p class="note" style={{ padding: '12px 0 8px' }}>Les protéines, glucides et lipides ne seront pas comptés pour ce repas.</p>
      {e && <button class="btn danger plein" onClick={() => { fermer(); supprimerAvecAnnuler(e.id) }}>Supprimer</button>}
    </Feuille>
  )
}

/* ---------- Aliment créé depuis une étiquette ---------- */

export function Creer({ apres, nom0 = '', marque, code }: { apres: (f: Food) => void; nom0?: string; marque?: string; code?: string }) {
  const [n, setN] = useState(nom0)
  const [t, setT] = useState({ k: '', p: '', g: '', l: '', u: '' })
  const num = (s: string) => parseFloat(s.replace(',', '.'))
  const k = num(t.k)
  const [p, g, l] = [num(t.p) || 0, num(t.g) || 0, num(t.l) || 0]
  const trop = p + g + l > 101 || k > 905
  const ok = n.trim().length > 1 && Number.isFinite(k) && k >= 0 && !trop
  const calc = p * 4 + g * 4 + l * 9
  const louche = ok && calc > 30 && Math.abs(calc - k) > Math.max(40, k * 0.3)
  const champs: [keyof typeof t, string, string][] = [['k', 'Énergie', 'kcal'], ['p', 'Protéines', 'g'], ['g', 'Glucides', 'g'], ['l', 'Matières grasses', 'g']]
  const creer = () => {
    const u = num(t.u)
    const f: Food = { id: code ? `ean-${code}` : `moi-${uid()}`, n: n.trim(), v: [k, p, g, l, 0], c: 'perso', u: u > 0 ? [['portion', Math.round(u)]] : [], m: marque, code }
    memoriserAliment(f)
    tic()
    apres(f)
  }
  const Ligne = ({ c, nom, unite }: { c: keyof typeof t; nom: string; unite: string }): ComponentChildren => (
    <label class="ligne"><span class="pousse">{nom}</span>
      <input class="num saisie-n" inputMode="decimal" value={t[c]} placeholder="0" maxLength={6} aria-label={nom} onInput={(e) => setT({ ...t, [c]: e.currentTarget.value.replace(/[^\d.,]/g, '') })} />
      <span class="gris s" style={{ width: 34 }}>{unite}</span>
    </label>
  )
  return (
    <Feuille titre="Nouvel aliment" pied={<button class="btn plein" disabled={!ok} onClick={creer}>Créer</button>}>
      <label class="champ" style={{ marginBottom: 16 }}><input value={n} maxLength={60} onInput={(e) => setN(e.currentTarget.value)} placeholder="Nom du produit" aria-label="Nom du produit" enterkeyhint="next" /></label>
      <p class="s gris" style={{ padding: '0 16px 8px' }}>Pour 100 g, comme sur l’étiquette</p>
      <div class="liste">{champs.map(([c, nom, unite]) => Ligne({ c, nom, unite }))}</div>
      <div class="liste" style={{ marginTop: 14 }}>{Ligne({ c: 'u', nom: 'Une portion', unite: 'g' })}</div>
      {trop && <p class="note" style={{ color: 'var(--rouge)' }}>Ces valeurs dépassent ce que 100 g peuvent contenir. Vérifie l’étiquette.</p>}
      {louche && !trop && <p class="note">Les calories ne collent pas avec les macros ({kcal(calc)} kcal d’après le calcul). Tu as peut-être recopié les kJ ?</p>}
      <div style={{ height: 10 }} />
    </Feuille>
  )
}

/** Ouvre le bon écran pour corriger un repas noté. */
export function modifierEntree(e: Entry) {
  const lieu = { d: e.d, s: e.s }
  const seul = e.items?.length === 1 && e.items[0]!.a ? aliment(e.items[0]!.a!) : undefined
  if (seul && !e.r) return ouvrir(() => <Quantite f={seul} lieu={lieu} q0={e.items![0]!.q} id={e.id} />)
  if (!e.items?.length) return ouvrir(() => <Libre lieu={lieu} e={e} />)
  ouvrir(() => <Editeur b={{ n: e.n, items: e.items!, src: e.src, r: e.r, x: e.x }} lieu={lieu} e={e} />)
}

