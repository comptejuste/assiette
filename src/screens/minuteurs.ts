import { effect, signal } from '@preact/signals'
import type { Minuteur } from '../lib/types'
import { cuisson, majCuisson } from '../lib/store'
import { dire } from '../ui/nav'

/** Heure, rafraîchie quatre fois par seconde tant qu'un minuteur tourne. */
export const instant = signal(Date.now())

let son: AudioContext | undefined
/** Les navigateurs n'autorisent le son qu'après un geste : on le prépare en lançant un minuteur. */
function preparerSon() {
  try {
    son ??= new AudioContext()
    void son.resume()
  } catch { /* pas de son */ }
}
function sonner() {
  navigator.vibrate?.([300, 120, 300, 120, 300])
  if (!son || son.state !== 'running') return
  for (let i = 0; i < 3; i++) {
    const t = son.currentTime + i * 0.28
    const o = son.createOscillator()
    const g = son.createGain()
    o.type = 'sine'
    o.frequency.value = i === 2 ? 1175 : 880
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.5, t + 0.015)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24)
    o.connect(g).connect(son.destination)
    o.start(t)
    o.stop(t + 0.26)
  }
}

export const restant = (m: Minuteur) => m.reste ?? Math.max(0, m.fin - instant.value)
const maj = (id: string, f: (m: Minuteur) => Minuteur | null) =>
  majCuisson({ minuteurs: cuisson.value!.minuteurs.flatMap((m) => (m.id === id ? f(m) ?? [] : [m])) })

export function lancer(id: string, e: number, ms: number) {
  preparerSon()
  instant.value = Date.now()
  majCuisson({ minuteurs: [...cuisson.value!.minuteurs.filter((m) => m.id !== id), { id, e, ms, fin: Date.now() + ms }] })
}
export const enlever = (id: string) => maj(id, () => null)
export function pause(id: string) {
  preparerSon()
  instant.value = Date.now()
  maj(id, (m) => (m.reste === undefined ? { ...m, reste: Math.max(0, m.fin - Date.now()) } : { ...m, reste: undefined, fin: Date.now() + m.reste }))
}
export function prolonger(id: string) {
  preparerSon()
  instant.value = Date.now()
  maj(id, (m) => (m.reste !== undefined ? { ...m, reste: m.reste + 60_000 } : { ...m, fini: undefined, fin: Math.max(Date.now(), m.fin) + 60_000 }))
}

// une seule horloge pour toute l'app : les minuteurs sonnent aussi hors de la recette
let horloge: ReturnType<typeof setInterval> | undefined
let rappels = 0
function battre() {
  instant.value = Date.now()
  const l = cuisson.value?.minuteurs ?? []
  const sonnent = l.filter((m) => m.reste === undefined && !m.fini && m.fin <= Date.now())
  if (sonnent.length) {
    majCuisson({ minuteurs: l.map((m) => (sonnent.includes(m) ? { ...m, fini: true } : m)) })
    dire(`Étape ${sonnent[0]!.e + 1} : c’est l’heure`)
    rappels = 0
    sonner()
  } else if (l.some((m) => m.fini) && rappels < 60) {
    // on insiste toutes les trois secondes, un quart de minute au plus
    if (++rappels % 12 === 0) sonner()
  }
}
const actif = () => !!cuisson.value?.minuteurs.some((m) => m.reste === undefined && (!m.fini || rappels < 60))
effect(() => {
  const oui = actif()
  if (oui && horloge === undefined) horloge = setInterval(() => { battre(); if (!actif()) { clearInterval(horloge); horloge = undefined } }, 250)
})
