import './ui/px'
import { render } from 'preact'
import { registerSW } from 'virtual:pwa-register'
import './ui/police.css'
import './ui/base.css'
import './ui/bits.css'
import './screens/plats.css'
import './screens/semaine.css'
import './screens/cuisine.css'
import './screens/journal.css'
import './screens/saisie.css'
import './screens/scan.css'
import './screens/progres.css'
import './screens/depart.css'
import { App } from './app'
import { charger, pret } from './lib/store'
import { ecouterInstallation } from './lib/install'
import { brancherHistorique, dire, onglet } from './ui/nav'
import { RECIPES } from './data/recipes'
import { effect } from '@preact/signals'
import { ouvrirScan } from './screens/scan'
import { allerCourses } from './screens/jour'
import { profil, slotCourant, today } from './lib/store'
import { estPerso } from './lib/persos'
import { ouvrirImport } from './screens/importer'

ecouterInstallation()
brancherHistorique()

// le clavier d'iOS recouvre la page sans la redimensionner : on mesure sa hauteur
const vv = window.visualViewport
if (vv) {
  const f = () => document.documentElement.style.setProperty('--kb', `${Math.max(0, Math.round(innerHeight - vv.height - vv.offsetTop))}px`)
  vv.addEventListener('resize', f)
  vv.addEventListener('scroll', f)
}
// iOS décale parfois la page entière quand le clavier se ferme
addEventListener('focusout', () => setTimeout(() => { if (!document.activeElement || document.activeElement === document.body) scrollTo(0, 0) }, 60))

void charger()
render(<App />, document.getElementById('app')!)

// raccourcis de l'icône : /?ouvrir=scan, /?ouvrir=courses ou /?ouvrir=journal
const params = new URLSearchParams(location.search)
const cible = params.get('ouvrir')
// sur Android, « Partager » vers l'app depuis Instagram, TikTok ou YouTube
const partage = ['lien', 'texte', 'titre'].map((k) => params.get(k)).filter(Boolean).join('\n')
if (cible || partage) history.replaceState(history.state, '', location.pathname)
const fini = effect(() => {
  if (!pret.value) return
  queueMicrotask(() => {
    fini()
    if (!profil.value) return
    if (partage) return ouvrirImport(partage)
    if (cible === 'journal') onglet.value = 'journal'
    if (cible === 'courses') allerCourses()
    if (cible === 'scan') ouvrirScan({ d: today.value, s: slotCourant.value })
  })
})

const maj = registerSW({
  onNeedRefresh: () => dire('Nouvelle version prête', { n: 'Mettre à jour', f: () => void maj(true) }),
  onRegisteredSW(_url, r) {
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && navigator.onLine) void r?.update().catch(() => undefined) })
    precharger()
  },
})

/** Met les grandes photos en cache pendant les temps morts, pour l'usage sans réseau. */
function precharger() {
  const c = (navigator as { connection?: { saveData?: boolean; effectiveType?: string } }).connection
  if (c?.saveData || /2g/.test(c?.effectiveType ?? '')) return
  const l = RECIPES.filter((r) => !estPerso(r.id)).map((r) => `plats/${r.id}.webp`)
  void caches.delete('plats-v1')
  const suite = async () => {
    let u = l.shift()
    while (u && (await caches.match(u))) u = l.shift()
    if (!u) return
    fetch(u).then(() => setTimeout(() => void suite(), 250), () => undefined)
  }
  setTimeout(() => void suite(), 9000)
}
