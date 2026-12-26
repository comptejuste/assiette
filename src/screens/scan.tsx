import { useContext, useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import type { Food, Item } from '../lib/types'
import { analyserPhoto, Echec, MESSAGE } from '../lib/ia'
import { depuisFichier, depuisVideo, type Photo } from '../lib/image'
import { charger as chargerLecteur, lireCode } from '../lib/codes'
import { chercherCode, type Resultat } from '../lib/produit'
import { memoriserAliment, state } from '../lib/store'
import { fermer, oter, ouvrir, remplacer, tic } from '../ui/nav'
import { anime, useDialogue, VueCtx } from '../ui/sheet'
import { Icone } from '../ui/icons'
import { NOIR, useTeinte } from '../ui/teinte'
import { Segments } from '../ui/bits'
import { Creer, Editeur, Quantite, Recherche, type Lieu } from './saisie'

type Mode = 'plat' | 'code'
type Cam = 'attente' | 'ok' | 'refus'
type Souci = { t: string; d: string; code?: string; nom?: string; marque?: string }

export function Scan({ lieu, mode: m0 = 'plat', on }: { lieu: Lieu; mode?: Mode; on?: (i: Item) => void }) {
  const vue = useContext(VueCtx)
  const racine = useRef<HTMLDivElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const viseur = useRef<HTMLDivElement>(null)
  const flux = useRef<MediaStream | null>(null)
  const stop = useRef<AbortController | null>(null)
  const [mode, setMode] = useState<Mode>(m0)
  const [cam, setCam] = useState<Cam>('attente')
  const [torche, setTorche] = useState<boolean | null>(null)
  const [phase, setPhase] = useState<'vise' | 'analyse' | 'souci'>('vise')
  const [url, setUrl] = useState<string>()
  const [lent, setLent] = useState(false)
  const [souci, setSouci] = useState<Souci | null>(null)
  const photo = useRef<Photo | null>(null)
  useDialogue(racine)
  useTeinte(vue, NOIR)

  /* ---- Entrée et sortie ---- */
  useLayoutEffect(() => { anime(racine.current!, [{ opacity: 0 }, { opacity: 1 }], 260); anime(viseur.current!, [{ transform: 'scale(0.86)' }, { transform: 'none' }], 520) }, [])
  useLayoutEffect(() => {
    if (!vue.sort) return
    couper()
    anime(racine.current!, [{ opacity: 1 }, { opacity: 0 }], 220).onfinish = () => oter(vue.id)
  }, [vue.sort])

  /* ---- Caméra ---- */
  const couper = () => { flux.current?.getTracks().forEach((t) => t.stop()); flux.current = null }
  const demarrer = async () => {
    couper()
    if (!navigator.mediaDevices?.getUserMedia) return setCam('refus')
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1440 } } })
      if (!video.current) return s.getTracks().forEach((t) => t.stop())
      flux.current = s
      video.current.srcObject = s
      await video.current.play().catch(() => undefined)
      setCam('ok')
      const caps = (s.getVideoTracks()[0]?.getCapabilities?.() ?? {}) as { torch?: boolean }
      setTorche(caps.torch ? false : null)
    } catch {
      setCam('refus')
    }
  }
  useEffect(() => {
    void demarrer()
    const reveil = () => { if (document.visibilityState === 'hidden') couper(); else if (!flux.current && !photo.current) void demarrer() }
    document.addEventListener('visibilitychange', reveil)
    return () => { document.removeEventListener('visibilitychange', reveil); couper(); stop.current?.abort() }
  }, [])
  useEffect(() => () => { if (url) URL.revokeObjectURL(url) }, [url])

  const eclairer = () => {
    const v = !torche
    void flux.current?.getVideoTracks()[0]?.applyConstraints({ advanced: [{ torch: v } as MediaTrackConstraintSet] }).then(() => setTorche(v), () => setTorche(null))
  }

  /* ---- Photo d'un plat ---- */
  const analyser = async (p: Photo) => {
    photo.current = p
    couper()
    setUrl(URL.createObjectURL(p.carree))
    setSouci(null)
    setLent(false)
    setPhase('analyse')
    stop.current = new AbortController()
    const t = setTimeout(() => setLent(true), 7000)
    try {
      const a = await analyserPhoto(p.grande, undefined, stop.current.signal)
      tic()
      remplacer(() => <Editeur b={{ n: a.nom, items: a.items, src: 'scan', confiance: a.confiance, remarque: a.remarque, photo: p }} lieu={lieu} />)
    } catch (e) {
      if ((e as Error).name === 'AbortError') return
      setSouci(MESSAGE[e instanceof Echec ? e.motif : 'panne'])
      setPhase('souci')
    } finally {
      clearTimeout(t)
    }
  }
  const declencher = async () => {
    if (phase !== 'vise' || cam !== 'ok' || !video.current?.videoWidth) return
    tic()
    try { await analyser(await depuisVideo(video.current, viseur.current!.getBoundingClientRect())) } catch { illisible() }
  }
  const illisible = () => { setSouci({ t: 'Photo illisible', d: 'Ce fichier ne s’ouvre pas. Essaie avec une autre photo.' }); setPhase('souci') }
  const fichier = async (e: Event) => {
    const i = e.currentTarget as HTMLInputElement
    const f = i.files?.[0]
    i.value = ''
    if (!f) return
    if (mode === 'code') {
      setPhase('analyse')
      const c = await lireCode(f).catch(() => null)
      if (c) return void produit(c)
      setSouci({ t: 'Pas de code-barres lisible', d: 'Reprends la photo bien à plat, le code entier dans le cadre.' })
      setPhase('souci')
      return
    }
    try { await analyser(await depuisFichier(f)) } catch { illisible() }
  }
  const reprendre = () => {
    stop.current?.abort()
    photo.current = null
    setUrl(undefined)
    setSouci(null)
    setPhase('vise')
    if (!flux.current) { setCam('attente'); void demarrer() }
  }

  /* ---- Code-barres ---- */
  const montrer = (f: Food) => remplacer(() => <Quantite f={f} lieu={lieu} on={on ? (i) => { on(i); fermer() } : undefined} />)
  const produit = async (code: string) => {
    tic()
    setPhase('analyse')
    const connu = state.value.mesAliments.find((f) => f.code === code)
    if (connu) { memoriserAliment(connu); return montrer(connu) }
    stop.current = new AbortController()
    let r: Resultat
    try { r = await chercherCode(code, stop.current.signal) } catch { return }
    if (r.etat === 'ok') { memoriserAliment(r.f); return montrer(r.f) }
    if (r.etat === 'reseau') setSouci({ t: 'Produit introuvable pour l’instant', d: 'La base de produits ne répond pas. Vérifie ta connexion et réessaie.' })
    else if (r.etat === 'incomplet') setSouci({ t: r.nom, d: 'Ce produit est connu, mais sans ses valeurs nutritionnelles. Recopie-les depuis l’étiquette, une fois pour toutes.', code, nom: r.nom, marque: r.marque })
    else setSouci({ t: 'Produit inconnu', d: 'Il n’est pas encore dans la base. Recopie son étiquette et je le reconnaîtrai la prochaine fois.', code })
    setPhase('souci')
  }
  useEffect(() => {
    if (mode !== 'code' || phase !== 'vise' || cam !== 'ok') return
    let vivant = true
    const c = document.createElement('canvas')
    const x = c.getContext('2d', { willReadFrequently: true })!
    const tour = async () => {
      const v = video.current
      if (!vivant) return
      if (v?.videoWidth && viseur.current) {
        // on ne lit que la zone du cadre, un peu élargie
        const b = v.getBoundingClientRect()
        const w = viseur.current.getBoundingClientRect()
        const e = Math.max(b.width / v.videoWidth, b.height / v.videoHeight)
        const l = Math.min(v.videoWidth, (w.width * 1.15) / e)
        const h = Math.min(v.videoHeight, (w.height * 1.3) / e)
        const f = Math.min(1, 1100 / l)
        c.width = Math.round(l * f)
        c.height = Math.round(h * f)
        x.drawImage(v, (v.videoWidth - l) / 2 , Math.max(0, Math.min(v.videoHeight - h, v.videoHeight / 2 + (w.top + w.height / 2 - b.top - b.height / 2) / e - h / 2)), l, h, 0, 0, c.width, c.height)
        const code = await lireCode(x.getImageData(0, 0, c.width, c.height)).catch(() => null)
        if (!vivant) return
        if (code) return void produit(code)
      }
      setTimeout(tour, 120)
    }
    void chargerLecteur().then(tour, () => { if (vivant) { setSouci({ t: 'Lecteur indisponible', d: 'Le lecteur de codes-barres n’a pas pu se charger. Vérifie ta connexion.' }); setPhase('souci') } })
    return () => { vivant = false }
  }, [mode, phase, cam])

  const cherche = () => remplacer(() => <Recherche lieu={lieu} on={on} />)
  const vise = phase === 'vise'
  return (
    <div class={`scan ${mode} ${phase}`} ref={racine} role="dialog" aria-modal="true" aria-label="Scanner" tabIndex={-1} onKeyDown={(e) => e.key === 'Escape' && fermer()}>
      <video ref={video} playsInline muted autoplay class={vise && cam === 'ok' ? 'la' : ''} />
      <div class="viseur-zone">
        <div class="viseur" ref={viseur}>
          {url && <><img src={url} alt="Ta photo" /><span class="bord" /></>}
          {phase === 'analyse' && mode === 'plat' && (
            <svg class="tour" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="47.1" /></svg>
          )}
          {phase === 'analyse' && mode === 'code' && <span class="attend"><Icone n="arrowsClockwise" t={30} /></span>}
          {vise && cam === 'refus' && <span class="attend"><Icone n="camera" t={40} /></span>}
        </div>
      </div>

      <div class="scan-haut">
        <button class="rond" aria-label="Fermer" onClick={() => fermer()}><Icone n="x" t={18} /></button>
        {vise && torche !== null && <button class="rond" aria-label="Lampe" aria-pressed={torche} onClick={eclairer}><Icone n={torche ? 'flashF' : 'flash'} t={21} /></button>}
      </div>

      <div class="scan-bas" aria-live="polite">
        {phase === 'souci' && souci ? (
          <div class="scan-texte" key="s">
            <p class="t2">{souci.t}</p>
            <p class="s equi">{souci.d}</p>
            <div class="scan-actions">
              {souci.code && <button class="btn clair" onClick={() => remplacer(() => <Creer nom0={souci.nom} marque={souci.marque} code={souci.code} apres={montrer} />)}>Recopier l’étiquette</button>}
              <button class={`btn ${souci.code ? 'sombre' : 'clair'}`} onClick={photo.current && souci.t !== MESSAGE.vide.t ? () => void analyser(photo.current!) : reprendre}>{photo.current && souci.t !== MESSAGE.vide.t ? 'Réessayer' : 'Reprendre'}</button>
              {!souci.code && <button class="btn sombre" onClick={photo.current && souci.t !== MESSAGE.vide.t ? reprendre : cherche}>{photo.current && souci.t !== MESSAGE.vide.t ? 'Autre photo' : 'Chercher à la main'}</button>}
            </div>
          </div>
        ) : phase === 'analyse' ? (
          <div class="scan-texte" key="a">
            <p class="t2">{mode === 'plat' ? 'J’analyse ton assiette' : 'Je cherche ce produit'}</p>
            <p class="s">{lent ? 'Encore quelques secondes…' : mode === 'plat' ? 'Aliments, quantités, calories' : 'Un instant…'}</p>
            <div class="scan-actions"><button class="btn sombre" onClick={reprendre}>Annuler</button></div>
          </div>
        ) : (
          <>
            <p class="scan-aide">{cam === 'refus' ? 'La caméra est bloquée. Autorise-la dans les réglages, ou passe par une photo.' : mode === 'plat' ? 'Toute l’assiette dans le cercle' : 'Le code-barres dans le cadre'}</p>
            {!on && <div class="scan-modes"><Segments nom="Mode" v={mode} on={(m) => setMode(m)} l={[{ v: 'plat' as Mode, n: 'Plat' }, { v: 'code' as Mode, n: 'Code-barres' }]} /></div>}
            <div class="scan-rang">
              <label class="rond" aria-label="Choisir une photo"><Icone n="image" t={24} /><input type="file" accept="image/*" class="vh" onChange={fichier} /></label>
              {cam === 'refus' ? (
                <label class="declencheur" aria-label="Prendre une photo"><Icone n="camera" t={30} /><input type="file" accept="image/*" capture="environment" class="vh" onChange={fichier} /></label>
              ) : mode === 'plat' ? (
                <button class="declencheur" aria-label="Prendre la photo" disabled={cam !== 'ok'} onClick={declencher} />
              ) : <span class="declencheur fant" />}
              <button class="rond" aria-label="Chercher à la main" onClick={cherche}><Icone n="magnifier" t={24} /></button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export const ouvrirScan = (lieu: Lieu) => ouvrir(() => <Scan lieu={lieu} />)
