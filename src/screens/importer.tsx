import { useEffect, useRef, useState } from 'preact/hooks'
import { Echec, lireRecette, MESSAGE, type Motif } from '../lib/ia'
import { depuisFichier } from '../lib/image'
import { cleLien, lireColle } from '../lib/lien'
import { versPerso } from '../lib/persos'
import { ajouterRecette, ecrirePhoto, recettes, retirerRecette, uid } from '../lib/store'
import { dire, fermerTout, ouvrir, remplacer, tic } from '../ui/nav'
import { Feuille } from '../ui/sheet'
import { Icone } from '../ui/icons'
import { Fiche } from './fiche'

/** `depart` : ce qu'une autre application vient de partager. */
export const ouvrirImport = (depart?: string) => ouvrir(() => <Importer depart={depart} />)

interface Demande { url?: string; texte?: string; photo?: Blob; deviner?: boolean }
interface Souci { m: Motif; titre: string }

const image = async (d: string) => {
  const [t, b] = [/^data:(image\/\w+);base64,/.exec(d)?.[1], d.slice(d.indexOf(',') + 1)]
  if (!t) return undefined
  const o = Uint8Array.from(atob(b), (c) => c.charCodeAt(0))
  return (await depuisFichier(new Blob([o], { type: t }))).carree
}

const ou = (u?: string) => (!u ? '' : /instagram\./.test(u) ? 'Instagram' : /tiktok\./.test(u) ? 'TikTok' : /youtu/.test(u) ? 'YouTube' : '')

function Importer({ depart }: { depart?: string }) {
  const [t, setT] = useState('')
  const [encours, setEncours] = useState<Demande | null>(null)
  const [lent, setLent] = useState(false)
  const [souci, setSouci] = useState<Souci | null>(null)
  // le lien reste en tête : la recette collée ensuite garde l'image et l'adresse de la vidéo
  const lien = useRef<string | undefined>(undefined)
  const arret = useRef<AbortController | null>(null)
  useEffect(() => {
    if (depart) colle(depart)
    return () => arret.current?.abort()
  }, [])

  const lancer = async (d: Demande) => {
    if (d.url) lien.current = d.url
    const deja = d.url && !d.texte && !d.photo && recettes.value.find((p) => p.url && cleLien(p.url) === cleLien(d.url!))
    if (deja) {
      remplacer(() => <Fiche r={deja.r.id} de={null} />)
      return dire('Tu as déjà cette recette')
    }
    tic(); setSouci(null); setLent(false); setEncours(d)
    arret.current = new AbortController()
    const h = setTimeout(() => setLent(true), 15000)
    try {
      const l = await lireRecette(d, arret.current.signal)
      const p = versPerso(l, uid())
      const b = l.image ? await image(l.image).catch(() => undefined) : undefined
      if (arret.current.signal.aborted) return
      if (b) { const cle = uid(); if (await ecrirePhoto(cle, b)) p.photo = cle }
      ajouterRecette(p)
      tic()
      remplacer(() => <Fiche r={p.r.id} x0={1} de={null} />)
      dire('Recette ajoutée', { n: 'Annuler', f: () => { fermerTout(); retirerRecette(p.r.id) } })
    } catch (e) {
      if ((e as Error).name === 'AbortError') return
      const x = e instanceof Echec ? e : new Echec('panne')
      setSouci({ m: x.motif, titre: x.titre })
      setEncours(null)
    } finally {
      clearTimeout(h)
    }
  }

  const colle = (s: string) => {
    const c = lireColle(s)
    if (!c) return dire('Je ne vois ni lien ni recette là-dedans')
    setT('')
    void lancer({ url: c.url ?? (souci ? lien.current : undefined), texte: c.texte })
  }
  const presse = async () => {
    try {
      const s = await navigator.clipboard.readText()
      if (s.trim()) colle(s)
      else dire('Rien n’est copié pour l’instant')
    } catch {
      dire('Appuie longtemps dans le champ, puis « Coller »')
    }
  }
  const capture = async (e: Event) => {
    const i = e.currentTarget as HTMLInputElement
    const f = i.files?.[0]
    i.value = ''
    if (!f) return
    try {
      const { grande } = await depuisFichier(f)
      void lancer({ url: souci ? lien.current : undefined, photo: grande })
    } catch { dire('Cette image ne s’ouvre pas') }
  }

  if (encours) {
    const r = ou(encours.url)
    return (
      <Feuille titre="Ajouter une recette" haute>
        <div class="vide-etat" role="status">
          <span class="rond bleu-plein g56 tourne"><Icone n="arrowsClockwise" t={24} /></span>
          <p class="t3">{encours.photo ? 'Je lis ta capture…' : r ? `Je lis la recette sur ${r}…` : 'Je lis la recette…'}</p>
          <p class="s gris equi">{lent ? 'Encore un instant, je calcule les quantités et les calories.' : 'Compte une vingtaine de secondes.'}</p>
        </div>
      </Feuille>
    )
  }

  const bloque = souci && ['muet', 'ferme', 'refus'].includes(souci.m)
  const r = ou(lien.current)
  return (
    <Feuille titre="Ajouter une recette" haute>
      {souci && (
        <div class="avis" role="alert" style={{ marginBottom: 18 }}>
          <Icone n="warning" t={20} />
          <span>
            <b class="fort" style={{ display: 'block' }}>{souci.m === 'reseau' ? 'Pas de connexion' : souci.m === 'quota' ? 'Limite du jour atteinte' : souci.m === 'muet' && r ? `Je n’ai pas trouvé la recette sur ${r}` : MESSAGE[souci.m].t}</b>
            {bloque ? `Copie la légende${r ? ` dans ${r}` : ''} et colle-la ici, ou envoie une capture d’écran où on lit la recette.`
              : souci.m === 'reseau' ? 'Il faut internet pour lire une recette.' : souci.m === 'quota' ? 'Tu pourras ajouter d’autres recettes demain.' : souci.m === 'trop' ? 'Trop de demandes d’affilée. Réessaie dans une minute.' : MESSAGE[souci.m].d}
          </span>
        </div>
      )}
      <textarea class="colle" rows={bloque ? 5 : 3} value={t} maxLength={9500} aria-label="Lien ou recette" placeholder={bloque ? 'Colle la recette ici' : 'Colle un lien Instagram, TikTok, YouTube ou d’un site de cuisine'}
        onInput={(e) => setT(e.currentTarget.value)}
        onPaste={(e) => { const s = e.clipboardData?.getData('text') ?? ''; if (!t && lireColle(s)?.url) { e.preventDefault(); colle(s) } }} />
      {t.trim()
        ? <button class="btn plein" style={{ marginTop: 12 }} onClick={() => colle(t)}>Ajouter la recette</button>
        : <button class="btn plein" style={{ marginTop: 12 }} onClick={() => void presse()}><Icone n="plusSquare" t={20} />{bloque ? 'Coller la recette' : 'Coller le lien'}</button>}
      <label class="btn doux plein" style={{ marginTop: 10 }}><Icone n="image" t={20} />Choisir une capture d’écran<input type="file" accept="image/*" class="vh" onChange={capture} /></label>
      {souci?.m === 'muet' && souci.titre && lien.current && (
        <button class="btn nu plein" style={{ marginTop: 10 }} onClick={() => void lancer({ url: lien.current, deviner: true })}>Proposer une version à la place</button>
      )}
      {souci && !bloque && lien.current && <button class="btn nu plein" style={{ marginTop: 10 }} onClick={() => void lancer({ url: lien.current })}>Réessayer</button>}
      {!souci && (
        <ol class="etapes" style={{ marginTop: 30 }}>
          <li>Sous la vidéo, touche Partager, puis Copier le lien.</li>
          <li>Reviens ici et touche « Coller le lien ».</li>
          <li>La recette arrive avec ses étapes, ses calories et sa liste de courses.</li>
        </ol>
      )}
      <p class="note" style={{ padding: '12px 0 0' }}>Je lis le texte de la publication, pas ce qui est dit dans la vidéo.</p>
    </Feuille>
  )
}
