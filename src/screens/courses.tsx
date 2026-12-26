import { useEffect, useRef, useState } from 'preact/hooks'
import { enTexte, RAYONS, type Article } from '../lib/courses'
import { RECIPE } from '../lib/recipes'
import { ajouterArticle, aPrendre, changerGens, cocher, gens, joursPrevus, listeCourses, resteCourses, restaurer, retirerArticle, retirerPlatCourses, solderCourses, state } from '../lib/store'
import { dire, onglet, tic } from '../ui/nav'
import { Assiette, Pas } from '../ui/bits'
import { Icone } from '../ui/icons'
import { useEveil } from '../ui/eveil'
import { voletSemaine } from './jour'

const CHEZ_TOI = 'À vérifier chez toi'

/** La liste de courses, à cocher au fil des rayons. */
export function Liste() {
  const l = listeCourses.value
  const n = resteCourses.value
  const total = aPrendre(l).length
  const ajoutes = state.value.courses.plats
  const coches = l.some((a) => a.libre && a.ok) || (ajoutes.length > 0 && !n && total > 0)
  useEveil(onglet.value === 'semaine' && l.length > 0)

  const partager = async () => {
    const text = enTexte(l)
    try {
      if (navigator.share) await navigator.share({ text })
      else { await navigator.clipboard.writeText(text); dire('Liste copiée') }
    } catch (e) {
      if ((e as Error).name !== 'AbortError') dire('Le partage n’a pas marché')
    }
  }
  const ranger = () => {
    const avant = { plan: state.value.plan, courses: state.value.courses, reglages: state.value.reglages }
    solderCourses(); tic()
    dire('Articles retirés', { n: 'Annuler', f: () => restaurer(avant) })
  }

  return (
    <div class="g large courses">
      {total > 0 && (
        <>
          <div class="rang entre">
            <p class="pousse" role="status">{n ? <><b class="fort num">{n}</b> <span class="gris">{n > 1 ? 'articles' : 'article'} à prendre</span></> : <b class="fort">Tout est dans le panier</b>}</p>
            {joursPrevus.value.length > 0 && <Pas nom="Personnes à table" v={gens.value} on={changerGens} min={1} max={8} aff={`${gens.value} pers.`} />}
          </div>
          <span class="barre" aria-hidden="true"><i style={{ width: `${((total - n) / total) * 100}%`, background: 'var(--bleu)' }} /></span>
        </>
      )}
      <Ajout />
      {!l.length && (
        <div class="vide-etat gris" style={{ paddingTop: 34 }}>
          <p class="equi">{joursPrevus.value.length ? 'Rien à acheter pour les plats prévus.' : 'Prépare ta semaine et la liste se remplit toute seule.'}</p>
          {!joursPrevus.value.length && <button class="btn doux petit" onClick={() => { tic(); voletSemaine.value = 'menu' }}>Préparer ma semaine</button>}
        </div>
      )}
      {RAYONS.map((y) => { const r = l.filter((a) => a.y === y); return r.length > 0 && <Rayon key={y} y={y} l={r} /> })}
      {ajoutes.length > 0 && (
        <section class="rayon-l">
          <h2 class="t2">Plats ajoutés</h2>
          <div class="liste">
            {ajoutes.map((p) => (
              <div class="ligne" key={p.id}>
                <Assiette r={p.r} t={44} /><span class="pousse ligne-n deux">{RECIPE[p.r]!.n}</span>
                <button class="rond" aria-label={`Retirer ${RECIPE[p.r]!.n}`} onClick={() => { tic(); retirerPlatCourses(p.id) }}><Icone n="x" t={13} /></button>
              </div>
            ))}
          </div>
        </section>
      )}
      {l.length > 0 && (
        <div style={{ display: 'grid', gap: 10, marginTop: 28 }}>
          {coches && <button class="btn doux plein" onClick={ranger}>Retirer ce qui est coché</button>}
          {n > 0 && <button class="btn doux plein" onClick={partager}><Icone n="share" t={20} />Partager la liste</button>}
        </div>
      )}
    </div>
  )
}

function Ajout() {
  const [t, setT] = useState('')
  const ajoute = () => { if (t.trim()) { ajouterArticle(t); tic(); setT('') } }
  return (
    <form class="champ surface" onSubmit={(e) => { e.preventDefault(); ajoute() }}>
      <Icone n="plus" t={16} />
      <input value={t} onInput={(e) => setT(e.currentTarget.value)} placeholder="Ajouter un article" aria-label="Ajouter un article" enterkeyhint="done" maxLength={60} autoComplete="off" />
      {t.trim() && <button type="submit" class="btn petit">Ajouter</button>}
    </form>
  )
}

/** Un rayon se replie quand tout est pris, juste après la dernière coche. */
function Rayon({ y, l }: { y: string; l: Article[] }) {
  const fait = l.every((a) => a.ok)
  const [plie, setPlie] = useState(fait)
  const avant = useRef(fait)
  useEffect(() => {
    if (fait === avant.current) return
    avant.current = fait
    if (!fait) return setPlie(false)
    const t = setTimeout(() => setPlie(true), 700)
    return () => clearTimeout(t)
  }, [fait])
  const pris = l.filter((a) => a.ok).length
  return (
    <section class="rayon-l">
      <h2>
        <button class="rang rayon-tete" aria-expanded={!plie} onClick={() => { tic(); setPlie(!plie) }}>
          <span class={`t2 pousse${plie && fait ? ' gris' : ''}`}>{y}</span>
          {fait ? <span class="coche oui"><Icone n="check" t={13} /></span> : <span class="num s gris">{pris ? `${pris} sur ${l.length}` : l.length}</span>}
          <span class={`tourne-chev${plie ? '' : ' ouvert'}`}><Icone n="caretRight" t={13} c="pale" /></span>
        </button>
      </h2>
      <div class="pli" data-plie={plie ? '' : undefined} inert={plie}>
        <div class="liste">{l.map((a) => <Rang key={a.id} a={a} />)}</div>
        {y === CHEZ_TOI && <p class="note">Tu en as sans doute déjà. Coche ce qu’il ne faut pas racheter.</p>}
      </div>
    </section>
  )
}

function Rang({ a }: { a: Article }) {
  const b = (
    <button class="ligne art" role="checkbox" aria-checked={a.ok} aria-label={`${a.n}${a.qte ? `, ${a.qte}` : ''}`} onClick={() => { tic(); cocher(a.id) }}>
      <span class={`coche${a.ok ? ' oui' : ''}`}>{a.ok && <Icone n="check" t={13} />}</span>
      <span class="pousse"><span class="ligne-n">{a.n}</span>{a.pour.length > 0 && <span class="xs gris ligne-s une">{a.pour.join(', ')}</span>}</span>
      {a.qte && <span class="val num">{a.qte}</span>}
    </button>
  )
  if (!a.libre) return b
  return <div class="glisse">{b}<button class="suppr" tabIndex={-1} onClick={() => retirerArticle(a.id)}>Retirer</button></div>
}
