import type { ComponentChildren, CSSProperties } from 'preact'
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import type { Entry, Item, Vals } from '../lib/types'
import { lirePhoto } from '../lib/db'
import { estPerso, imagePerso } from '../lib/persos'
import { kcal } from '../lib/qty'
import { Icone } from './icons'
import { calme } from './sheet'
import { tic } from './nav'

/* ---------- Assiettes ---------- */

function Img({ src, t, tot, alt = '' }: { src: string; t: number; tot?: boolean; alt?: string }) {
  const [ok, setOk] = useState(false)
  const img = useRef<HTMLImageElement>(null)
  useLayoutEffect(() => { setOk(!!img.current?.complete && img.current.naturalWidth > 0) }, [src])
  return (
    <img ref={img} src={src} width={t} height={t} alt={alt} loading={tot ? 'eager' : 'lazy'} decoding="async" draggable={false}
      onLoad={() => setOk(true)} onError={() => setOk(false)} style={{ opacity: ok ? 1 : 0 }} />
  )
}

/** Photo d'un plat, découpée au ras de l'assiette. Tant qu'elle charge : une assiette vide.
    La vignette est déjà dans le téléphone : elle s'affiche d'abord, et seule quand le réseau manque. */
export function Assiette({ r, t, grande, style, classe, alt = '' }: { r: string; t: number; grande?: boolean; style?: CSSProperties; classe?: string; alt?: string }) {
  if (estPerso(r)) return <Ajoutee r={r} t={t} style={style} classe={classe} alt={alt} />
  return (
    <span class={`assiette${classe ? ` ${classe}` : ''}`} data-r={r} style={{ width: t, height: t, ...style }}>
      <span class="porcelaine"><i /></span>
      <Img src={`plats/${r}-s.webp`} t={t} tot={grande} alt={alt} />
      {grande && <Img src={`plats/${r}.webp`} t={t} tot />}
    </span>
  )
}

/** Plat d'une recette ajoutée : l'image de la vidéo, posée au milieu de l'assiette. */
function Ajoutee({ r, t, style, classe, alt }: { r: string; t: number; style?: CSSProperties; classe?: string; alt?: string }) {
  const [url, setUrl] = useState<string>()
  useEffect(() => { let mort = false; setUrl(undefined); void imagePerso(r).then((u) => { if (!mort) setUrl(u) }); return () => { mort = true } }, [r])
  return (
    <span class={`assiette ajoutee${classe ? ` ${classe}` : ''}`} data-r={r} style={{ width: t, height: t, ...style }}>
      <span class="porcelaine"><i /></span>
      {url ? <img src={url} width={t} height={t} alt={alt} draggable={false} /> : <span class="assiette-in"><Icone n="pot" t={t * 0.34} c="pale" /></span>}
    </span>
  )
}

/** Assiette vide, pour ce qui n'a pas de photo. */
export const Vide = ({ t, children }: { t: number; children?: ComponentChildren }) => (
  <span class="assiette" style={{ width: t, height: t }}><span class="porcelaine"><i /></span>{children && <span class="assiette-in">{children}</span>}</span>
)

/** Vignette d'un repas noté : photo prise, plat de l'app, ou assiette vide. */
export function Vignette({ e, t = 48 }: { e: Pick<Entry, 'photo' | 'r' | 'src'>; t?: number }) {
  const [url, setUrl] = useState<string>()
  useEffect(() => {
    if (!e.photo) return setUrl(undefined)
    let u: string | undefined, mort = false
    void lirePhoto(e.photo).then((b) => { if (b && !mort) setUrl((u = URL.createObjectURL(b))) })
    return () => { mort = true; if (u) URL.revokeObjectURL(u) }
  }, [e.photo])
  if (e.photo && url) return <span class="assiette photo" style={{ width: t, height: t }}><img src={url} width={t} height={t} alt="" /></span>
  if (e.r) return <Assiette r={e.r} t={t} />
  return <Vide t={t}><Icone n={e.src === 'code' ? 'barcode' : 'fork'} t={t * 0.36} c="pale" /></Vide>
}

/* ---------- Anneau ---------- */

const arc = (r: number) => 2 * Math.PI * r

/** Filet bleu peint sur le bord de l'assiette. Au-delà de 100 %, il repasse sur lui-même. */
export function Filet({ v, t, e, fond = true }: { v: number; t: number; e: number; fond?: boolean }) {
  const r = t / 2 - e / 2
  const L = arc(r)
  const un = Math.min(1, Math.max(0, v))
  const deux = Math.min(1, Math.max(0, v - 1))
  return (
    <svg class="filet" width={t} height={t} viewBox={`0 0 ${t} ${t}`} aria-hidden="true">
      {fond && <circle cx={t / 2} cy={t / 2} r={r} class="filet-fond" stroke-width={e} />}
      {un > 0.004 && <circle cx={t / 2} cy={t / 2} r={r} class="filet-v" stroke-width={e} stroke-dasharray={`${L * un} ${L}`} />}
      {deux > 0.004 && <circle cx={t / 2} cy={t / 2} r={r} class="filet-v2" stroke-width={e * 0.42} stroke-dasharray={`${L * deux} ${L}`} />}
    </svg>
  )
}

/** Nombre qui défile jusqu'à sa valeur. */
export function useDefile(v: number, ms = 700): number {
  const [x, setX] = useState(v)
  const de = useRef(v)
  useEffect(() => {
    const a = de.current
    if (a === v) return
    if (calme()) { de.current = v; setX(v); return }
    let id = 0
    const t0 = performance.now()
    const f = (t: number) => {
      const p = Math.min(1, (t - t0) / ms)
      const y = a + (v - a) * (1 - (1 - p) ** 4)
      de.current = y
      setX(y)
      if (p < 1) id = requestAnimationFrame(f)
      else de.current = v
    }
    id = requestAnimationFrame(f)
    return () => cancelAnimationFrame(id)
  }, [v])
  return x
}
export const Compte = ({ v }: { v: number }) => <>{kcal(useDefile(v))}</>

/* ---------- Macros ---------- */

export const MACROS = [
  { k: 'p', i: 1, n: 'Protéines', c: 'var(--prot)' },
  { k: 'g', i: 2, n: 'Glucides', c: 'var(--glu)' },
  { k: 'l', i: 3, n: 'Lipides', c: 'var(--lip)' },
] as const

/** Trois chiffres et leur pastille, pour un plat ou un repas. */
export const TroisMacros = ({ v }: { v: Vals }) => (
  <dl class="trois">
    {MACROS.map((m) => (
      <div key={m.k}><dt><i style={{ background: m.c }} />{m.n}</dt><dd class="num">{Math.round(v[m.i])}<small> g</small></dd></div>
    ))}
  </dl>
)

/* ---------- Contrôles ---------- */

export function Segments<T extends string | number>({ v, l, on, nom }: { v: T; l: readonly { v: T; n: string }[]; on: (v: T) => void; nom: string }) {
  const i = Math.max(0, l.findIndex((x) => x.v === v))
  return (
    <div class="seg" role="radiogroup" aria-label={nom} data-fixe>
      <i style={{ width: `calc((100% - 6px) / ${l.length})`, transform: `translateX(${i * 100}%)` }} />
      {l.map((x) => <button key={x.v} role="radio" aria-checked={x.v === v} onClick={() => { if (x.v !== v) { tic(); on(x.v) } }}>{x.n}</button>)}
    </div>
  )
}

export const Inter = ({ v, on, nom }: { v: boolean; on: (v: boolean) => void; nom: string }) => (
  <button class="inter" role="switch" aria-checked={v} aria-label={nom} onClick={() => { tic(); on(!v) }} />
)

export function Pas({ v, on, pas = 1, min = 0, max = 9999, aff, nom }: { v: number; on: (v: number) => void; pas?: number; min?: number; max?: number; aff?: string; nom: string }) {
  const f = (d: number) => { const n = Math.round(Math.min(max, Math.max(min, v + d * pas)) * 100) / 100; if (n !== v) { tic(); on(n) } }
  return (
    <span class="pas" role="group" aria-label={nom} data-fixe>
      <button onClick={() => f(-1)} disabled={v <= min} aria-label={`Moins, ${nom}`}><Icone n="minus" t={14} /></button>
      <b aria-live="polite">{aff ?? v}</b>
      <button onClick={() => f(1)} disabled={v >= max} aria-label={`Plus, ${nom}`}><Icone n="plus" t={14} /></button>
    </span>
  )
}

const TROUS = 10
/** Réglette à faire glisser, avec le nombre éditable au clavier au-dessus. */
export function Reglette({ v, on, min, max, pas = 1, unite, nom, dec = 0 }: { v: number; on: (v: number) => void; min: number; max: number; pas?: number; unite: string; nom: string; dec?: number }) {
  const s = useRef<HTMLDivElement>(null)
  const [saisie, setSaisie] = useState<string | null>(null)
  const interne = useRef(v)
  const n = Math.round((max - min) / pas)
  const pos = (x: number) => Math.round((x - min) / pas) * TROUS
  const aff = (x: number) => x.toFixed(dec).replace('.', ',')
  // les grands traits tombent sur des nombres ronds, quel que soit le minimum
  const dix = 10 * pas
  const premier = Math.ceil(min / dix - 1e-6) * dix
  const decal = Math.round((premier - min) / pas) * TROUS

  useLayoutEffect(() => { s.current!.scrollLeft = pos(v) }, [min, max])
  useEffect(() => { if (interne.current !== v) { interne.current = v; s.current!.scrollLeft = pos(v) } }, [v])

  const defile = () => {
    const x = Math.min(max, Math.max(min, Math.round((min + Math.round(s.current!.scrollLeft / TROUS) * pas) * 100) / 100))
    if (x === interne.current || saisie !== null) return
    interne.current = x
    tic()
    on(x)
  }
  const valide = () => {
    const x = parseFloat((saisie ?? '').replace(',', '.'))
    setSaisie(null)
    if (!Number.isFinite(x)) return
    const y = Math.round(Math.min(max, Math.max(min, Math.round(x / pas) * pas)) * 100) / 100
    interne.current = y
    s.current!.scrollLeft = pos(y)
    on(y)
  }
  return (
    <div class="reglette" data-fixe>
      <label class="nombre-l">
        <span class="vh">{nom}</span>
        <input class="nombre num" inputMode={dec ? 'decimal' : 'numeric'} value={saisie ?? aff(v)} style={{ width: `${Math.max(2, (saisie ?? aff(v)).length) + 0.35}ch` }}
          onFocus={(e) => { setSaisie(aff(v)); const t = e.currentTarget; setTimeout(() => t.select(), 0) }} onInput={(e) => setSaisie(e.currentTarget.value.replace(/[^\d.,]/g, '').slice(0, 5))}
          onBlur={valide} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur() }} enterkeyhint="done" />
        <span class="gris t2">{unite}</span>
      </label>
      <div class="regle" ref={s} onScroll={defile} aria-hidden="true">
        <div class="regle-in" style={{ width: `calc(${n * TROUS}px + 100%)` }}>
          <div class="traits" style={{ width: n * TROUS + 2, '--d': `${decal}px` }} />
          <div class="grads" style={{ width: n * TROUS }}>
            {Array.from({ length: Math.floor((max - premier) / dix + 1e-6) + 1 }, (_, i) => <span key={i} style={{ left: decal + i * TROUS * 10 }}>{Math.round((premier + i * dix) * 10) / 10}</span>)}
          </div>
        </div>
      </div>
      <i class="curseur" />
    </div>
  )
}

/* ---------- Divers ---------- */

export const Ligne = ({ n, v, sous, on, chev = !!on, avant, children }: { n: ComponentChildren; v?: ComponentChildren; sous?: ComponentChildren; on?: () => void; chev?: boolean; avant?: ComponentChildren; children?: ComponentChildren }) => {
  const c = (
    <>
      {avant}
      <span class="pousse"><span class="ligne-n">{n}</span>{sous && <span class="xs gris ligne-s">{sous}</span>}</span>
      {v !== undefined && <span class="val">{v}</span>}
      {children}
      {chev && <Icone n="caretRight" t={13} c="pale" />}
    </>
  )
  return on ? <button class="ligne" onClick={on}>{c}</button> : <div class="ligne">{c}</div>
}

export const resumeItems = (l: Item[]) => l.map((i) => i.n.toLowerCase()).join(', ')

/** Appui long, pour les menus de contexte. */
export const attendre = (ms: number) => new Promise<void>((ok) => setTimeout(ok, ms))
