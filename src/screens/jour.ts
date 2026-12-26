import { signal } from '@preact/signals'
import { iso } from '../lib/dates'
import { fermerTout, onglet } from '../ui/nav'

/** Jour affiché dans le journal. */
export const jourVu = signal(iso())

/** Côté affiché dans l'onglet Semaine. */
export const voletSemaine = signal<'menu' | 'courses'>('menu')

export function allerCourses() {
  fermerTout()
  voletSemaine.value = 'courses'
  onglet.value = 'semaine'
}
