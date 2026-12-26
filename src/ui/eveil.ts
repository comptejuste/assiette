import { useEffect } from 'preact/hooks'

/** Garde l'écran allumé tant que la vue est là : les mains sont prises en cuisine, et au magasin. */
export function useEveil(actif = true) {
  useEffect(() => {
    if (!actif || !('wakeLock' in navigator)) return
    let verrou: WakeLockSentinel | undefined
    let fini = false
    // le système relâche le verrou dès que l'app passe à l'arrière-plan
    const prendre = async () => {
      if (fini || document.visibilityState !== 'visible') return
      try {
        verrou = await navigator.wakeLock.request('screen')
        if (fini) void verrou.release()
      } catch { /* refusé, par exemple en économie d'énergie */ }
    }
    void prendre()
    document.addEventListener('visibilitychange', prendre)
    return () => {
      fini = true
      document.removeEventListener('visibilitychange', prendre)
      void verrou?.release().catch(() => undefined)
    }
  }, [actif])
}
