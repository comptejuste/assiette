import type { ComponentChildren, FunctionComponent } from 'preact'
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import { ageAt, besoins, projection } from '../lib/nutrition'
import { batch } from '@preact/signals'
import { dateMoyenne, dateAnnee, diffDays, iso } from '../lib/dates'
import { kg as fkg, nf } from '../lib/qty'
import { enregistrerProfil, flush, importer, noterPoids } from '../lib/store'
import { android, installee, installer, invite, ios, mobile } from '../lib/install'
import { Assiette, Compte, Filet, TroisMacros, Vide } from '../ui/bits'
import { Icone } from '../ui/icons'
import { anime } from '../ui/sheet'
import { dire, onglet, tic } from '../ui/nav'
import { cibleParDefaut, complet, DEPART, EtAge, EtCible, EtGouts, EtObjectif, EtPoids, EtQuotidien, EtSexe, EtSport, EtTaille, type Brouillon, type PropsEtape } from './etapes'
import { ALERTE } from './progres'

interface Etape { id: string; t: string; d?: string; c: FunctionComponent<PropsEtape>; ok?: (b: Brouillon) => boolean; si?: (b: Brouillon) => boolean; avant?: (b: Brouillon) => Partial<Brouillon> }

const ETAPES: Etape[] = [
  { id: 'objectif', t: 'Quel est ton objectif ?', c: EtObjectif, ok: (b) => !!b.objectif },
  { id: 'sexe', t: 'Tu es', c: EtSexe, ok: (b) => !!b.sexe },
  { id: 'age', t: 'Quel âge as-tu ?', c: EtAge },
  { id: 'taille', t: 'Combien mesures-tu ?', c: EtTaille },
  { id: 'poids', t: 'Combien pèses-tu ?', d: 'Le matin à jeun, c’est le plus fiable. Une estimation suffit pour commencer.', c: EtPoids },
  {
    id: 'cible', t: 'Jusqu’où veux-tu aller ?', c: EtCible,
    // pas de poids à atteindre avant 18 ans, ni quand l'app écarte l'objectif demandé
    si: (b) => (b.objectif === 'perdre' || b.objectif === 'muscle') && ageAt(b, iso()) >= 18 && besoins(complet(b), b.kg, iso()).applique === b.objectif,
    avant: (b) => ({ poidsCible: b.poidsCible ?? cibleParDefaut(b) }),
  },
  { id: 'quotidien', t: 'À quoi ressemblent tes journées ?', d: 'Hors sport.', c: EtQuotidien },
  { id: 'sport', t: 'Et le sport ?', c: EtSport },
  { id: 'gouts', t: 'Que ne mets-tu jamais dans ton assiette ?', d: 'Tu peux passer si tu manges de tout.', c: EtGouts },
]

export function Onboarding() {
  const [b, set] = useState<Brouillon>(DEPART)
  const [i, setI] = useState(-1)
  const [install, setInstall] = useState(mobile && !installee())
  const corps = useRef<HTMLDivElement>(null)
  const sens = useRef(1)
  const maj = (p: Partial<Brouillon>) => set((x) => ({ ...x, ...p }))
  const l = ETAPES.filter((e) => !e.si || e.si(b))
  const e = l[i]
  const fin = i >= l.length

  const va = (d: number) => {
    sens.current = d
    const n = i + d
    const p = l[n]?.avant?.(b)
    if (p && d > 0) maj(p)
    setI(n)
    corps.current?.scrollTo(0, 0)
  }
  useLayoutEffect(() => {
    if (i >= 0 && corps.current) anime(corps.current, [{ opacity: 0, transform: `translateX(${sens.current * 34}px)` }, { opacity: 1, transform: 'none' }], 460)
  }, [i])
  const garde = useRef(false)
  useEffect(() => {
    // une seule entrée d'historique pendant les questions : le geste retour revient à la précédente
    if (i >= 0 && !garde.current) { history.pushState({ n: 0 }, ''); garde.current = true }
    if (i < 0 && garde.current) { garde.current = false; history.back() }
    const f = () => { garde.current = false; if (i >= 0) va(-1) }
    addEventListener('popstate', f)
    return () => removeEventListener('popstate', f)
  }, [i])

  const terminer = async () => {
    const p = complet(b)
    batch(() => { noterPoids(b.kg); enregistrerProfil(p); onglet.value = 'plats' })
    tic()
    if (garde.current) setTimeout(() => history.back(), 0)
    await flush()
    void navigator.storage?.persist?.().catch(() => false)
  }

  if (i < 0) return install ? <Installer suite={() => setInstall(false)} /> : <Accueil suite={() => { tic(); va(1) }} />
  return (
    <div class="depart">
      <div class="depart-haut g large">
        <button class="rond" aria-label="Retour" onClick={() => va(-1)}><Icone n="caretLeft" t={18} /></button>
        <span class="avance" role="progressbar" aria-valuemin={0} aria-valuemax={l.length} aria-valuenow={i + 1}><i style={{ width: `${((i + 1) / (l.length + 1)) * 100}%` }} /></span>
        <span style={{ width: 40 }} />
      </div>
      <div class="depart-corps large" ref={corps} key={e?.id ?? 'fin'}>
        {fin ? <Resultat b={b} /> : e && (
          <>
            <h1 class="t1">{e.t}</h1>
            {e.d && <p class="gris equi" style={{ marginTop: 8 }}>{e.d}</p>}
            <div style={{ marginTop: 28 }}><e.c b={b} maj={maj} /></div>
          </>
        )}
      </div>
      <div class="depart-bas g large">
        <button class="btn plein" disabled={!!e?.ok && !e.ok(b)} onClick={() => (fin ? void terminer() : (tic(), va(1)))}>{fin ? 'Voir mes plats' : 'Continuer'}</button>
      </div>
    </div>
  )
}

/* ---------- Accueil ---------- */

function Accueil({ suite }: { suite: () => void }) {
  const L = Math.min(innerWidth, 560)
  const charge = async (e: Event) => {
    const f = (e.currentTarget as HTMLInputElement).files?.[0]
    if (f && !(await importer(await f.text()))) dire('Ce fichier n’est pas une sauvegarde d’Assiette')
  }
  return (
    <div class="depart accueil">
      <div class="table" aria-hidden="true" style={{ '--l': `${L}px` }}>
        <span class="a1"><Assiette r="bowl-saumon" t={L * 0.86} grande classe="xl" /></span>
        <span class="a2"><Assiette r="chakchouka" t={L * 0.5} grande classe="xl" /></span>
        <span class="a3"><Assiette r="porridge-banane" t={L * 0.42} grande classe="xl" /></span>
      </div>
      <div class="g large accueil-t">
        <h1>Assiette</h1>
        <p class="equi">Des plats choisis pour ton objectif, et un journal qui se remplit en photo.</p>
        <button class="btn plein" onClick={suite}>Commencer</button>
        <label class="btn nu plein" style={{ cursor: 'pointer' }}>Reprendre une sauvegarde<input type="file" accept="application/json,.json" class="vh" onChange={charge} /></label>
      </div>
    </div>
  )
}

/* ---------- Installation ---------- */

const Pas = ({ n, children }: { n: number; children: ComponentChildren }) => <li class="rang"><span class="num pas-n">{n}</span><span class="pousse">{children}</span></li>

export function EtapesInstall() {
  if (ios) return (
    <ol class="install">
      <Pas n={1}>Touche <b>Partager</b> <Icone n="share" t={21} c="bleu" /> dans Safari. S’il n’est pas visible, il est dans le menu <b>•••</b>.</Pas>
      <Pas n={2}>Choisis <b>Sur l’écran d’accueil</b> <Icone n="plusSquare" t={21} c="bleu" />, puis <b>Ajouter</b>.</Pas>
      <Pas n={3}>Ouvre <b>Assiette</b> depuis ton écran d’accueil.</Pas>
    </ol>
  )
  return (
    <ol class="install">
      <Pas n={1}>Ouvre le menu <b>⋮</b> de ton navigateur.</Pas>
      <Pas n={2}>Choisis <b>Installer l’application</b> ou <b>Ajouter à l’écran d’accueil</b>.</Pas>
      <Pas n={3}>Ouvre <b>Assiette</b> depuis ton écran d’accueil.</Pas>
    </ol>
  )
}

function Installer({ suite }: { suite: () => void }) {
  const [fait, setFait] = useState(false)
  return (
    <div class="depart">
      <div class="depart-corps large" style={{ paddingTop: 'calc(var(--haut) + 44px)' }}>
        <img src="icons/icon-192.png" width={76} height={76} alt="" style={{ borderRadius: 18, boxShadow: 'var(--ombre-petite)' }} />
        <h1 class="t0" style={{ marginTop: 24 }}>{fait ? 'C’est installé' : 'Installe Assiette d’abord'}</h1>
        <p class="gris equi" style={{ marginTop: 10 }}>{fait ? 'Ouvre-la depuis ton écran d’accueil pour commencer.' : ios ? 'Sur iPhone, l’app installée garde ses propres données. Commence là-bas, sinon tu devras tout ressaisir.' : 'Elle s’ouvrira en plein écran, comme une vraie app, même sans réseau.'}</p>
        {!fait && (android && invite.value
          ? <button class="btn plein" style={{ marginTop: 32 }} onClick={() => void installer().then(setFait)}>Installer</button>
          : <div style={{ marginTop: 30 }}><EtapesInstall /></div>)}
      </div>
      <div class="depart-bas g large"><button class="btn nu plein" onClick={suite}>Continuer dans le navigateur</button></div>
    </div>
  )
}

/* ---------- Résultat ---------- */

function Resultat({ b }: { b: Brouillon }) {
  const j = iso()
  const x = besoins(complet(b), b.kg, j)
  const m = x.moyenne
  const [plein, setPlein] = useState(false)
  useEffect(() => { const t = setTimeout(() => setPlein(true), 260); return () => clearTimeout(t) }, [])
  const t = Math.min(260, innerWidth - 110, innerHeight * 0.34)
  const quand = b.poidsCible && x.applique !== 'forme' ? projection(b.kg, b.poidsCible, x.rythmeKg, j) : null
  return (
    <>
      <h1 class="t1">Ton assiette du jour</h1>
      <div class="cadran" style={{ width: t, height: t, marginTop: 24 }}>
        <Vide t={t} />
        <Filet v={plein ? 1 : 0} t={t} e={t * 0.042} />
        <div class="cadran-in"><span class="cadran-n num"><Compte v={plein ? m.k : 0} /></span><span class="s gris">kcal par jour</span></div>
      </div>
      <div class="carte" style={{ marginTop: 28 }}><TroisMacros v={[m.k, m.p, m.g, m.l, 0]} /></div>
      <p class="gris equi" style={{ marginTop: 18 }}>
        {x.applique === 'perdre' && <>De quoi perdre environ <b class="fort num">{nf(Math.abs(x.rythmeKg), 1)} kg par semaine</b> sans perdre ton muscle. </>}
        {x.applique === 'muscle' && <>Un petit surplus, avec assez de protéines pour construire du muscle. </>}
        {x.applique === 'perf' && <>De quoi couvrir tes entraînements, avec une bonne part de glucides. </>}
        {x.applique === 'forme' && !x.alerte && <>De quoi garder ton poids et bien récupérer. </>}
        {quand && <>À ce rythme, tu serais à <b class="fort num">{fkg(b.poidsCible!)} kg</b> vers le {diffDays(j, quand) > 300 ? dateAnnee(quand) : dateMoyenne(quand)}. </>}
        {b.jours.length > 0 && 'Tu auras un peu plus les jours de séance, un peu moins les jours de repos.'}
      </p>
      {x.alerte && <p class="avis" style={{ marginTop: 16 }}><Icone n="info" t={20} /><span>{ALERTE[x.alerte]}</span></p>}
      <p class="note" style={{ padding: '16px 0 0' }}>Ce calcul est une moyenne, pas un avis médical. En cas de grossesse, de maladie ou de trouble du comportement alimentaire, vois ça avec un professionnel de santé.</p>
    </>
  )
}
