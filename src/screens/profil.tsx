import type { FunctionComponent } from 'preact'
import { useState } from 'preact/hooks'
import type { Targets } from '../lib/types'
import { ageAt, besoins, clamp, SLOTS } from '../lib/nutrition'
import { iso, JOURS_LETTRE } from '../lib/dates'
import { kcal, kg as fkg, nf } from '../lib/qty'
import { EVITER, REGIMES } from '../lib/foods'
import { COURT_SLOT, RECIPE } from '../lib/recipes'
import { besoin, cibleLe, enregistrerProfil, exporter, importer, majProfil, masquer, poidsActuel, profil, reinitialiser, stockageKo, state, today } from '../lib/store'
import { android, installee, installer, invite } from '../lib/install'
import { dire, fermer, fermerTout, onglet, ouvrir, remplacer, tic } from '../ui/nav'
import { Feuille } from '../ui/sheet'
import { Assiette, Inter, Ligne, Pas, Reglette, Segments } from '../ui/bits'
import { Icone } from '../ui/icons'
import { cibleParDefaut, complet, EtAge, EtCible, EtGouts, EtObjectif, EtQuotidien, EtRepas, EtSexe, EtSport, EtTaille, MOMENTS, OBJECTIFS, QUOTIDIENS, SPORTS, type Brouillon, type PropsEtape } from './etapes'
import { Pesee } from './progres'
import { EtapesInstall } from './onboarding'

export function Avatar() {
  const n = profil.value?.prenom.trim()
  return <button class="rond surface avatar" aria-label="Profil et réglages" onClick={() => ouvrir(() => <Profil />)}>{n ? <b>{n[0]!.toUpperCase()}</b> : <Icone n="user" t={21} />}</button>
}

function Modif({ titre, C, avant, apres, haute }: { titre: string; C: FunctionComponent<PropsEtape>; avant?: (b: Brouillon) => Partial<Brouillon>; apres?: (b: Brouillon) => boolean; haute?: boolean }) {
  const [b, set] = useState<Brouillon>(() => { const x: Brouillon = { ...profil.value!, kg: poidsActuel.value }; return { ...x, ...avant?.(x) } })
  const enregistrer = () => {
    const k = cibleLe(today.value).k
    enregistrerProfil(complet(b))
    tic()
    if (apres?.(b)) return
    fermer()
    const n = cibleLe(today.value).k
    dire(n !== k ? `Nouvel objectif du jour : ${kcal(n)} kcal` : 'Enregistré')
  }
  return (
    <Feuille titre={titre} haute={haute} pied={<button class="btn plein" onClick={enregistrer}>Enregistrer</button>}>
      <C b={b} maj={(p) => set((x) => ({ ...x, ...p }))} />
      <div style={{ height: 12 }} />
    </Feuille>
  )
}

/** Un poids à viser n'a de sens que pour un adulte dont l'objectif n'a pas été écarté. */
const viseUnPoids = (b: Brouillon) =>
  (b.objectif === 'perdre' || b.objectif === 'muscle') && ageAt(b, iso()) >= 18 && besoins(complet(b), b.kg, iso()).applique === b.objectif

const ouvrirCible = (remplace = false) => {
  const f = () => <Modif titre="Poids visé" C={EtCible} haute avant={(b) => ({ poidsCible: b.poidsCible ?? cibleParDefaut(b) })} />
  remplace ? remplacer(f) : ouvrir(f)
}

export function Profil() {
  const p = profil.value!
  const b = besoin.value!
  const br: Brouillon = { ...p, kg: poidsActuel.value }
  const vise = viseUnPoids(br)
  const regime = REGIMES.filter((r) => r.id !== 'porc').reverse().find((r) => r.t.every((t) => p.evite.includes(t)))
  const autres = p.evite.filter((t) => !regime?.t.includes(t))
  const gouts = [regime?.n, ...autres.map((t) => `sans ${EVITER.find((e) => e.t === t)!.n.toLowerCase()}`)].filter(Boolean).join(', ')
  const jours = p.jours.length === 0 ? 'Aucun' : p.jours.length === 7 ? 'Tous les jours' : p.jours.map((j) => JOURS_LETTRE[j]).join(' ')
  const masques = state.value.masques.filter((m) => RECIPE[m])
  return (
    <Feuille titre={p.prenom.trim() || 'Profil'} haute>
      {stockageKo.value && <p class="avis" style={{ marginBottom: 16 }}><Icone n="warning" t={20} /><span>Le téléphone refuse d’enregistrer (stockage plein, ou navigation privée). Exporte tes données pour ne rien perdre.</span></p>}

      <h3 class="t3 tt">Toi</h3>
      <div class="liste">
        <label class="ligne"><span class="pousse">Prénom</span><input class="saisie-t" value={p.prenom} maxLength={24} placeholder="Facultatif" autocomplete="given-name" enterkeyhint="done" onChange={(e) => majProfil({ prenom: e.currentTarget.value.trim() })} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} /></label>
        <Ligne n="Sexe" v={p.sexe === 'h' ? 'Homme' : 'Femme'} on={() => ouvrir(() => <Modif titre="Sexe" C={EtSexe} />)} />
        <Ligne n="Âge" v={`${b.age} ans`} on={() => ouvrir(() => <Modif titre="Âge" C={EtAge} />)} />
        <Ligne n="Taille" v={`${p.taille} cm`} on={() => ouvrir(() => <Modif titre="Taille" C={EtTaille} />)} />
        <Ligne n="Poids" v={`${fkg(poidsActuel.value)} kg`} on={() => ouvrir(() => <Pesee />)} />
      </div>

      <h3 class="t3 tt">Objectif</h3>
      <div class="liste">
        <Ligne n="Objectif" v={OBJECTIFS.find((o) => o.v === p.objectif)!.n} on={() => ouvrir(() => <Modif titre="Objectif" C={EtObjectif} apres={(x) => { if (!viseUnPoids(x)) return false; ouvrirCible(true); return true }} />)} />
        {vise && <Ligne n="Poids visé" v={p.poidsCible ? `${fkg(p.poidsCible)} kg` : 'À choisir'} on={() => ouvrirCible()} />}
        <Ligne n="Calories et macros" sous={<span class="num">{kcal(b.moyenne.k)} kcal, {b.moyenne.p} g de protéines</span>} v={p.cibles ? 'À la main' : 'Auto'} on={() => ouvrir(() => <Cibles />)} />
      </div>

      <h3 class="t3 tt">Activité</h3>
      <div class="liste">
        <Ligne n="Quotidien" v={QUOTIDIENS.find((q) => q.v === p.quotidien)!.n} on={() => ouvrir(() => <Modif titre="Quotidien" C={EtQuotidien} />)} />
        <Ligne n="Sport" sous={p.jours.length ? `${jours}, ${p.duree} min, ${MOMENTS.find((m) => m.v === p.moment)!.n.toLowerCase()}` : 'Aucun jour'} v={SPORTS.find((s) => s.v === p.sport)!.n} on={() => ouvrir(() => <Modif titre="Sport" C={EtSport} haute />)} />
        {p.jours.length > 0 && !p.cibles && <Ligne n="Plus les jours de séance" sous="Et un peu moins les jours de repos"><Inter nom="Plus les jours de séance" v={p.cycler} on={(cycler) => majProfil({ cycler })} /></Ligne>}
      </div>

      <h3 class="t3 tt">Dans l’assiette</h3>
      <div class="liste">
        <Ligne n="Mes repas" v={p.creneaux.length === 4 ? 'Les quatre' : SLOTS.filter((s) => p.creneaux.includes(s)).map((s) => COURT_SLOT[s]).join(', ')} on={() => ouvrir(() => <Modif titre="Mes repas" C={EtRepas} />)} />
        <Ligne n="Je ne mange pas" sous={gouts || undefined} v={gouts ? undefined : 'Je mange de tout'} on={() => ouvrir(() => <Modif titre="Je ne mange pas" C={EtGouts} haute />)} />
        {masques.length > 0 && <Ligne n="Plats masqués" v={masques.length} on={() => ouvrir(() => <Masques />)} />}
      </div>

      {!installee() && (
        <>
          <h3 class="t3 tt">Application</h3>
          <div class="liste"><Ligne avant={<Icone n="plusSquare" t={22} />} n="Mettre sur l’écran d’accueil" on={() => (android && invite.value ? void installer() : ouvrir(() => <Feuille titre="Sur l’écran d’accueil"><div style={{ padding: '8px 0 18px' }}><EtapesInstall /></div></Feuille>))} /></div>
        </>
      )}

      <h3 class="t3 tt">Tes données</h3>
      <div class="liste">
        <Ligne avant={<Icone n="download" t={22} />} n="Exporter une sauvegarde" on={() => void sauver()} chev={false} />
        <label class="ligne" style={{ cursor: 'pointer' }}><Icone n="upload" t={22} /><span class="pousse">Reprendre une sauvegarde</span><input type="file" accept="application/json,.json" class="vh" onChange={(e) => {
          const f = e.currentTarget.files?.[0]
          e.currentTarget.value = ''
          if (f) void f.text().then(importer).then((ok) => { if (ok) fermerTout(); dire(ok ? 'Sauvegarde reprise' : 'Ce fichier n’est pas une sauvegarde d’Assiette') })
        }} /></label>
        <Ligne avant={<Icone n="trash" t={22} />} n={<span style={{ color: 'var(--rouge)' }}>Tout effacer</span>} chev={false} on={() => ouvrir(() => <Effacer />)} />
      </div>
      <p class="note">Tout reste sur ce téléphone : pas de compte, rien n’est envoyé, sauf la photo, la phrase ou le lien que tu fais analyser. Pense à exporter une sauvegarde avant de changer de téléphone.</p>

      <p class="note" style={{ paddingTop: 26, paddingBottom: 10 }}>
        Les photos à analyser passent par Claude, l’IA d’Anthropic, et l’app n’en garde une copie que dans ton journal. Valeurs nutritionnelles : USDA FoodData Central. Produits scannés : <a href="https://fr.openfoodfacts.org" target="_blank" rel="noopener">Open Food Facts</a>, sous licence ODbL. Les photos des plats sont des images de synthèse. Cette app donne des repères, elle ne remplace pas un avis médical.
      </p>
    </Feuille>
  )
}

/* ---------- Cibles ---------- */

function Cibles() {
  const p = profil.value!
  const auto = besoins({ ...p, cibles: null }, poidsActuel.value, today.value)
  const [main, setMain] = useState(!!p.cibles)
  const [c, setC] = useState<Targets>(p.cibles ?? auto.moyenne)
  // même à la main, on ne descend pas sous un minimum sans danger
  const min = Math.ceil((auto.age < 18 ? auto.depense * 0.94 : Math.max(auto.base, p.sexe === 'h' ? 1500 : 1200)) / 100) * 100
  const g = (x: Omit<Targets, 'g'>) => Math.max(0, Math.round((x.k - x.p * 4 - x.l * 9) / 4))
  const change = (d: Partial<Targets>) => setC((x) => { const y = { ...x, ...d }; return { ...y, g: g(y) } })
  const v = main ? c : auto.moyenne
  return (
    <Feuille titre="Calories et macros" pied={<button class="btn plein" onClick={() => { majProfil({ cibles: main ? { ...c, k: Math.max(min, c.k) } : null }); tic(); fermer(); dire('Objectif enregistré') }}>Enregistrer</button>}>
      <Segments nom="Mode" v={main ? 1 : 0} on={(x) => { setMain(x === 1); if (x === 1 && !p.cibles) setC(auto.moyenne) }} l={[{ v: 0, n: 'Automatique' }, { v: 1, n: 'À la main' }]} />
      {main ? (
        <>
          <div style={{ marginTop: 18 }}><Reglette v={clamp(c.k, min, 6000)} on={(k) => change({ k })} min={min} max={6000} pas={10} unite="kcal" nom="Calories" /></div>
          <div class="liste" style={{ marginTop: 14 }}>
            <Ligne n="Protéines" sous={`${nf(c.p / poidsActuel.value, 1)} g par kg de poids`}><Pas nom="Protéines" v={c.p} on={(x) => change({ p: x })} pas={5} min={20} max={350} aff={`${c.p} g`} /></Ligne>
            <Ligne n="Lipides" sous={`${Math.round(((c.l * 9) / c.k) * 100)} % des calories`}><Pas nom="Lipides" v={c.l} on={(x) => change({ l: x })} pas={5} min={20} max={300} aff={`${c.l} g`} /></Ligne>
            <Ligne n="Glucides" sous="Le reste des calories" v={<span class="num">{c.g} g</span>} />
          </div>
          <p class="note">Le minimum proposé est de {kcal(min)} kcal : en dessous, tu perdrais surtout du muscle et de l’énergie.</p>
        </>
      ) : (
        <>
          <p class="grand-kcal centre" style={{ margin: '30px 0 6px' }}>{kcal(v.k)}<small>kcal par jour</small></p>
          <p class="centre gris s num">{v.p} g de protéines, {v.g} g de glucides, {v.l} g de lipides</p>
          <p class="note" style={{ textAlign: 'center', padding: '18px 10px 6px' }}>Recalculé à chaque pesée, selon ton objectif et tes entraînements.</p>
        </>
      )}
    </Feuille>
  )
}

function Masques() {
  const l = state.value.masques.filter((m) => RECIPE[m])
  return (
    <Feuille titre="Plats masqués">
      {l.map((m) => <div class="plat-l" key={m}><Assiette r={m} t={56} /><span class="pousse t3">{RECIPE[m]!.n}</span><button class="btn doux petit" onClick={() => { tic(); masquer(m, false); if (l.length === 1) fermer() }}>Remettre</button></div>)}
    </Feuille>
  )
}

function Effacer() {
  return (
    <Feuille titre="Tout effacer ?" pied={<div class="rang"><button class="btn doux pousse" onClick={() => fermer()}>Garder</button><button class="btn pousse" style={{ background: '#d7331c', color: '#fff' }} onClick={() => { fermerTout(); setTimeout(() => { onglet.value = 'plats'; void reinitialiser() }, 480) }}>Effacer</button></div>}>
      <p class="gris equi" style={{ paddingBottom: 24 }}>Ton profil, ton journal, tes pesées et tes photos seront supprimés de ce téléphone. Il n’y a pas de copie ailleurs.</p>
    </Feuille>
  )
}

async function sauver() {
  const f = new File([exporter()], `assiette-${iso()}.json`, { type: 'application/json' })
  try {
    if (navigator.canShare?.({ files: [f] })) return await navigator.share({ files: [f] })
  } catch (e) {
    if ((e as Error).name === 'AbortError') return
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(f)
  a.download = f.name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 4000)
}
