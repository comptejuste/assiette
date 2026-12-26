import { useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks'
import type { Weight } from '../lib/types'
import { clamp, imc, NOM_ZONE, projection, tendance, zoneImc, zonesImc } from '../lib/nutrition'
import { addDays, dateAnnee, dateCourte, dateMoyenne, dateRelative, diffDays, JOURS_LETTRE, nomJour, weekday } from '../lib/dates'
import { kcal, kg as fkg, nf } from '../lib/qty'
import { besoin, cibleLe, entrees, noterPoids, poidsActuel, poidsTries, profil, retirerPoids, today, totalLe } from '../lib/store'
import { dire, fermer, onglet, ouvrir, tic } from '../ui/nav'
import { Feuille } from '../ui/sheet'
import { Ligne, Reglette, Segments } from '../ui/bits'
import { Icone } from '../ui/icons'
import { Avatar } from './profil'
import { jourVu } from './jour'

export function Progres() {
  return (
    <>
      <header class="g large rang entre"><h1 class="t0">Progrès</h1><Avatar /></header>
      <Poids />
      <SemaineKcal />
      <Imc />
      <Calcul />
    </>
  )
}

/* ---------- Poids ---------- */

type Plage = 30 | 90 | 180 | 365
const PLAGES = [{ v: 30 as Plage, n: '1 mois' }, { v: 90 as Plage, n: '3 mois' }, { v: 180 as Plage, n: '6 mois' }, { v: 365 as Plage, n: '1 an' }]

function Poids() {
  const j = today.value
  const p = profil.value!
  const l = poidsTries.value
  const [plage, setPlage] = useState<Plage>(() => { const n = diffDays(l[0]?.d ?? j, j); return n > 180 ? 365 : n > 90 ? 180 : n > 30 ? 90 : 30 })
  const [vu, setVu] = useState<Weight | null>(null)
  const debut = addDays(j, -plage)
  const visibles = l.filter((w) => w.d >= debut)
  const tend = useMemo(() => tendance(l), [l])
  const actuel = l.at(-1)
  if (!actuel) return null
  const ref = visibles[0] ?? actuel
  const ecart = actuel.kg - ref.kg
  const b = besoin.value!
  const cible = b.applique === 'perdre' || b.applique === 'muscle' ? p.poidsCible : null
  const quand = cible ? projection(tend.at(-1)!.kg, cible, b.rythmeKg, j) : null
  const atteint = cible !== null && (b.applique === 'perdre' ? actuel.kg <= cible : actuel.kg >= cible)
  return (
    <section class="g large" style={{ marginTop: 22 }}>
      <div class="carte">
        <div class="rang entre" style={{ alignItems: 'flex-start' }}>
          <div>
            <p class="s gris">{vu ? dateAnnee(vu.d) : `Poids, ${dateRelative(actuel.d, j).toLowerCase()}`}</p>
            <p class="grand-kcal" style={{ marginTop: 4 }}>{fkg((vu ?? actuel).kg)}<small>kg</small></p>
          </div>
          <button class="btn petit" onClick={() => ouvrir(() => <Pesee />)}><Icone n="plus" t={13} />Pesée</button>
        </div>
        {visibles.length > 1 ? (
          <Courbe points={visibles} tend={tend.filter((w) => w.d >= debut)} debut={visibles[0]!.d < debut ? debut : visibles[0]!.d} fin={j} cible={cible} on={setVu} />
        ) : (
          <p class="s gris equi" style={{ padding: '22px 0 20px' }}>{l.length > 1 ? 'Aucune pesée sur cette période.' : 'Ta courbe commence à la deuxième pesée. Une fois par semaine suffit, le matin à jeun.'}</p>
        )}
        <Segments nom="Période" v={plage} on={(x) => { setPlage(x); setVu(null) }} l={PLAGES} />
      </div>
      <p class="s gris equi" style={{ padding: '14px 4px 0' }}>
        {visibles.length > 1 && Math.abs(ecart) >= 0.1 && <><b class="fort num">{ecart > 0 ? '+' : '−'}{fkg(Math.abs(ecart))} kg</b> depuis le {dateMoyenne(ref.d)}. </>}
        {atteint ? 'Objectif atteint. Tu peux passer en « rester en forme » dans ton profil.' : cible && quand ? <>À ce rythme, <b class="fort num">{fkg(cible)} kg</b> vers le {diffDays(j, quand) > 300 ? dateAnnee(quand) : dateMoyenne(quand)}.</> : null}
        {l.length > 2 && <> <button class="lien" onClick={() => ouvrir(() => <Historique />)}>Toutes les pesées</button></>}
      </p>
    </section>
  )
}

const H = 176
/** Points mesurés, tendance lissée et objectif. On lit une valeur en glissant le doigt. */
function Courbe({ points, tend, debut, fin, cible, on }: { points: Weight[]; tend: Weight[]; debut: string; fin: string; cible: number | null; on: (w: Weight | null) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const [l, setL] = useState(0)
  const [i, setI] = useState<number | null>(null)
  useLayoutEffect(() => {
    const o = new ResizeObserver(() => setL(ref.current!.clientWidth))
    o.observe(ref.current!)
    setL(ref.current!.clientWidth)
    return () => o.disconnect()
  }, [])
  const D = 34
  const jours = Math.max(1, diffDays(debut, fin))
  const val = points.map((w) => w.kg)
  let bas = Math.min(...val)
  let haut = Math.max(...val)
  const montre = cible !== null && cible > bas - Math.max(6, (haut - bas) * 2) && cible < haut + Math.max(6, (haut - bas) * 2)
  if (montre) { bas = Math.min(bas, cible); haut = Math.max(haut, cible) }
  const pas = [0.5, 1, 2, 5, 10, 20].find((s) => (haut - bas + s) / s <= 4) ?? 20
  bas = Math.floor((bas - pas * 0.3) / pas) * pas
  haut = Math.ceil((haut + pas * 0.3) / pas) * pas
  const X = (d: string) => 5 + (clamp(diffDays(debut, d), 0, jours) / jours) * (l - D - 10)
  const Y = (k: number) => 12 + (1 - (k - bas) / (haut - bas)) * (H - 24)
  const grads: number[] = []
  for (let g = bas; g <= haut + 0.01; g += pas) grads.push(g)
  const chemin = tend.map((w, n) => `${n ? 'L' : 'M'}${X(w.d).toFixed(1)} ${Y(w.kg).toFixed(1)}`).join('')
  const lire = (e: PointerEvent) => {
    const x = e.clientX - ref.current!.getBoundingClientRect().left
    let b = 0
    points.forEach((w, n) => { if (Math.abs(X(w.d) - x) < Math.abs(X(points[b]!.d) - x)) b = n })
    if (b !== i) { setI(b); on(points[b]!); tic() }
  }
  const fini = () => { setI(null); on(null) }
  return (
    <div class="courbe" ref={ref} data-fixe onPointerDown={lire} onPointerMove={(e) => (e.pointerType === 'mouse' || e.buttons) && lire(e)} onPointerUp={(e) => e.pointerType !== 'mouse' && fini()} onPointerLeave={fini} onPointerCancel={fini}
      role="img" aria-label={`Poids de ${fkg(points[0]!.kg)} à ${fkg(points.at(-1)!.kg)} kg`}>
      {l > 0 && (
        <svg width={l} height={H + 22}>
          {grads.map((g) => <g key={g}><line x1={0} x2={l - D} y1={Y(g)} y2={Y(g)} class="grille" /><text x={l} y={Y(g) + 4} text-anchor="end">{nf(g, 1)}</text></g>)}
          {montre && <g><line x1={0} x2={l - D} y1={Y(cible)} y2={Y(cible)} class="objectif" /><text x={4} y={Y(cible) + (Y(cible) > H - 30 ? -7 : 16)} class="fort">Objectif {fkg(cible)}</text></g>}
          <path d={chemin} class="tendance" />
          {points.map((w, n) => <circle key={w.d} cx={X(w.d)} cy={Y(w.kg)} r={n === i ? 5.5 : points.length > 60 ? 1.8 : 3.2} class={n === i ? 'pt vu' : 'pt'} />)}
          {i !== null && points[i] && <line x1={X(points[i]!.d)} x2={X(points[i]!.d)} y1={4} y2={H} class="croix" />}
          <text x={4} y={H + 16}>{dateCourte(debut)}</text>
          <text x={l - D} y={H + 16} text-anchor="end">{dateCourte(fin)}</text>
        </svg>
      )}
    </div>
  )
}

export function Pesee() {
  const j = today.value
  const [d, setD] = useState(j)
  const [k, setK] = useState(poidsActuel.value)
  return (
    <Feuille titre="Ton poids" pied={<button class="btn plein" onClick={() => { noterPoids(k, d); tic(); fermer(); dire('Pesée notée') }}>Enregistrer</button>}>
      <Reglette v={k} on={setK} min={30} max={250} pas={0.1} dec={1} unite="kg" nom="Poids" />
      <div class="liste" style={{ marginTop: 12 }}>
        <label class="ligne"><span class="pousse">Date</span><input type="date" class="date" value={d} max={j} min={addDays(j, -730)} onChange={(e) => { const x = e.currentTarget.value; if (x && x <= j) setD(x) }} /></label>
      </div>
      <p class="note">Ton poids varie de 1 à 2 kg d’un jour à l’autre à cause de l’eau. La courbe lisse ces écarts.</p>
    </Feuille>
  )
}

function Historique() {
  const l = [...poidsTries.value].reverse()
  return (
    <Feuille titre="Pesées" haute>
      <div class="liste">
        {l.map((w, i) => (
          <div class="glisse" key={w.d}>
            <div class="ligne" style={{ minHeight: 54 }}><span class="pousse">{dateAnnee(w.d)}</span>
              {l[i + 1] && Math.abs(w.kg - l[i + 1]!.kg) >= 0.05 && <span class="xs gris num">{w.kg > l[i + 1]!.kg ? '+' : '−'}{fkg(Math.abs(w.kg - l[i + 1]!.kg))}</span>}
              <b class="num">{fkg(w.kg)} kg</b>
            </div>
            {l.length > 1 && <button class="suppr" onClick={() => { retirerPoids(w.d); dire('Pesée supprimée', { n: 'Annuler', f: () => noterPoids(w.kg, w.d) }) }}>Supprimer</button>}
          </div>
        ))}
      </div>
      <p class="note">Glisse une ligne vers la gauche pour la supprimer.</p>
    </Feuille>
  )
}

/* ---------- Calories de la semaine ---------- */

function SemaineKcal() {
  const j = today.value
  const [sel, setSel] = useState<string | null>(null)
  const jours = Array.from({ length: 7 }, (_, i) => addDays(j, i - 6))
  const don = jours.map((d) => ({ d, v: totalLe(d)[0], p: totalLe(d)[1], c: cibleLe(d), n: entrees(d).length }))
  const notes = don.filter((x) => x.n && x.d !== j)
  const moy = notes.length ? notes.reduce((a, x) => a + x.v, 0) / notes.length : 0
  const moyP = notes.length ? notes.reduce((a, x) => a + x.p, 0) / notes.length : 0
  const moyC = notes.length ? notes.reduce((a, x) => a + x.c.k, 0) / notes.length : 0
  const max = Math.max(...don.map((x) => Math.max(x.v, x.c.k))) * 1.04
  const s = don.find((x) => x.d === sel)
  let suite = 0
  for (let d = entrees(j).length ? j : addDays(j, -1); entrees(d).length; d = addDays(d, -1)) suite++
  return (
    <section class="g large bloc">
      <div class="titre-bloc"><h2 class="t2">Tes 7 derniers jours</h2></div>
      <div class="carte">
        <p class="s gris" style={{ minHeight: 42 }} aria-live="polite">
          {s ? <>{maj(nomJour(s.d))} : <b class="fort num">{kcal(s.v)} kcal</b> pour un objectif de {kcal(s.c.k)}, et {Math.round(s.p)} g de protéines.</>
            : notes.length ? <>En moyenne <b class="fort num">{kcal(moy)} kcal</b> pour un objectif de {kcal(moyC)}, et {Math.round(moyP)} g de protéines par jour.</>
            : 'Note tes repas : ta moyenne apparaîtra ici dès demain.'}
        </p>
        <div class="colonnes" data-fixe>
          {don.map((x) => (
            <button key={x.d} aria-pressed={sel === x.d} aria-label={`${nomJour(x.d)}, ${kcal(x.v)} kcal sur ${kcal(x.c.k)}`} onClick={() => { tic(); setSel(sel === x.d ? null : x.d) }}>
              <span class="col">
                <i class={`${x.d === j ? 'auj' : ''}${sel && sel !== x.d ? ' efface' : ''}`} style={{ height: `${(x.v / max) * 100}%` }} />
                <em style={{ bottom: `${(x.c.k / max) * 100}%` }} />
              </span>
              <span class={`xs${x.d === j ? ' fort' : ' gris'}`}>{JOURS_LETTRE[weekday(x.d)]}</span>
            </button>
          ))}
        </div>
        <p class="note" style={{ padding: '10px 0 0' }}>Le trait marque l’objectif du jour.{s ? '' : ' Touche un jour pour le détail.'}{suite > 2 ? ` ${suite} jours notés d’affilée.` : ''}</p>
        {s && <button class="btn doux petit" style={{ marginTop: 12 }} onClick={() => { jourVu.value = s.d; onglet.value = 'journal' }}>Voir ce jour</button>}
      </div>
    </section>
  )
}
const maj = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/* ---------- IMC ---------- */

function Imc() {
  const p = profil.value!
  const b = besoin.value!
  const v = imc(poidsActuel.value, p.taille)
  const z = zonesImc(p.sexe, b.age)
  const zone = zoneImc(v, z)
  const min = z.bas - 5
  const max = z.tresHaut + 5
  const X = (x: number) => clamp(((x - min) / (max - min)) * 100, 1.5, 98.5)
  const h2 = (p.taille / 100) ** 2
  return (
    <section class="g large bloc">
      <div class="titre-bloc"><h2 class="t2">IMC</h2></div>
      <div class="carte">
        <div class="rang entre" style={{ alignItems: 'baseline' }}>
          <p class="grand-kcal">{fkg(v)}</p>
          <p class="t3">{NOM_ZONE[zone]}</p>
        </div>
        <div class="jauge" role="img" aria-label={`IMC de ${fkg(v)}, normale entre ${nf(z.bas, 1)} et ${nf(z.haut, 1)}`}>
          <i class="norme" style={{ left: `${X(z.bas)}%`, right: `${100 - X(z.haut)}%` }} />
          <i class="aiguille" style={{ left: `${X(v)}%` }} />
          <span style={{ left: `${X(z.bas)}%` }}>{nf(z.bas, 1)}</span>
          <span style={{ left: `${X(z.haut)}%` }}>{nf(z.haut, 1)}</span>
        </div>
        <p class="s gris equi" style={{ marginTop: 14 }}>
          Pour {nf(p.taille / 100, 2)} m{z.mineur ? ` à ${b.age} ans` : ''}, la zone normale va de <span class="num">{nf(z.bas * h2, 0)} à {nf(z.haut * h2, 0)} kg</span>. L’IMC ne fait pas la différence entre muscle et graisse : si tu fais de la musculation, regarde plutôt ta courbe et tes performances.
        </p>
      </div>
    </section>
  )
}

/* ---------- Calcul des besoins ---------- */

export const ALERTE: Record<'imc-bas' | 'mineur' | 'mineur-doux' | 'plancher', string> = {
  'imc-bas': 'Ton poids est déjà sous la normale pour ta taille. L’app ne te propose donc pas de déficit, mais de quoi couvrir tes besoins.',
  mineur: 'Tu es encore en pleine croissance et ton poids est normal : pas de déficit. Manger à ta faim et t’entraîner fera le travail.',
  'mineur-doux': 'Tu es encore en pleine croissance : le déficit reste volontairement très léger. Pour perdre du poids à ton âge, le mieux est d’en parler à un médecin.',
  plancher: 'Le rythme choisi te ferait descendre trop bas. L’objectif a été remonté à un minimum sans danger.',
}

function Calcul() {
  const b = besoin.value!
  const p = profil.value!
  const auto = !p.cibles
  return (
    <section class="g large bloc">
      <div class="titre-bloc"><h2 class="t2">D’où vient ton objectif</h2></div>
      <div class="liste">
        <Ligne n="Corps au repos" sous={b.age < 18 ? 'Formule de Schofield, 10 à 17 ans' : 'Formule de Mifflin-St Jeor'} v={<span class="num">{kcal(b.base)}</span>} />
        <Ligne n="Vie quotidienne" v={<span class="num">+ {kcal(b.quotidien)}</span>} />
        {p.jours.length > 0 && <Ligne n="Sport, en moyenne par jour" sous={`${kcal(b.seance)} kcal par séance`} v={<span class="num">+ {kcal(b.sport)}</span>} />}
        {Math.abs(b.ajust) > 1 && <Ligne n={b.ajust < 0 ? 'Pour perdre du poids' : 'Pour prendre du muscle'} sous={`Environ ${nf(Math.abs(b.rythmeKg), 2)} kg par semaine`} v={<span class="num">{b.ajust < 0 ? '−' : '+'} {kcal(Math.abs(b.ajust))}</span>} />}
        <Ligne n={<b>{auto ? 'Objectif moyen par jour' : 'Total calculé'}</b>} v={<b class="num fort">{kcal(b.depense + b.ajust)} kcal</b>} />
        {!auto && <Ligne n={<b>Ton objectif, choisi à la main</b>} v={<b class="num fort">{kcal(p.cibles!.k)} kcal</b>} />}
      </div>
      {b.alerte && auto && <p class="avis" style={{ marginTop: 12 }}><Icone n="info" t={20} /><span>{ALERTE[b.alerte]}</span></p>}
      <p class="note">Ce sont des moyennes : deux personnes identiques peuvent avoir 10 % d’écart. Si ton poids ne bouge pas comme prévu au bout de trois semaines, ajuste l’objectif dans ton profil.</p>
    </section>
  )
}

