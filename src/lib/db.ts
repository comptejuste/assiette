/** Petit stockage clé-valeur sur IndexedDB, avec repli sur localStorage. */
const NOM = 'assiette'
let ouvert: Promise<IDBDatabase | null> | null = null

function ouvrir(): Promise<IDBDatabase | null> {
  return (ouvert ??= new Promise((ok) => {
    if (typeof indexedDB === 'undefined') return ok(null)
    let r: IDBOpenDBRequest
    try {
      r = indexedDB.open(NOM, 1)
    } catch {
      return ok(null)
    }
    r.onupgradeneeded = () => {
      r.result.createObjectStore('kv')
      r.result.createObjectStore('photos')
    }
    r.onsuccess = () => {
      const db = r.result
      db.onversionchange = () => db.close()
      // iOS peut fermer la base quand l'app dort : on rouvrira au prochain accès
      db.onclose = () => (ouvert = null)
      ok(db)
    }
    r.onerror = () => ok(null)
    r.onblocked = () => ok(null)
  }))
}

type Magasin = 'kv' | 'photos'

async function op<T>(m: Magasin, mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T | undefined> {
  for (let essai = 0; essai < 2; essai++) {
    const db = await ouvrir()
    if (!db) return undefined
    try {
      return await new Promise<T>((ok, ko) => {
        const t = db.transaction(m, mode)
        const r = f(t.objectStore(m))
        t.oncomplete = () => ok(r.result)
        t.onerror = () => ko(t.error)
        t.onabort = () => ko(t.error)
      })
    } catch (e) {
      ouvert = null
      if (essai) throw e
    }
  }
  return undefined
}

export async function lire<T>(k: string): Promise<T | undefined> {
  try {
    const v = await op<T>('kv', 'readonly', (s) => s.get(k) as IDBRequest<T>)
    if (v !== undefined) return v
  } catch { /* repli */ }
  try {
    const s = localStorage.getItem(`${NOM}:${k}`)
    return s ? (JSON.parse(s) as T) : undefined
  } catch {
    return undefined
  }
}

export async function ecrire(k: string, v: unknown): Promise<boolean> {
  try {
    if (await ouvrir()) {
      await op('kv', 'readwrite', (s) => s.put(v, k))
      return true
    }
  } catch { /* repli */ }
  try {
    localStorage.setItem(`${NOM}:${k}`, JSON.stringify(v))
    return true
  } catch {
    return false
  }
}

export const lirePhoto = (k: string) => op<Blob>('photos', 'readonly', (s) => s.get(k) as IDBRequest<Blob>).catch(() => undefined)
export const ecrirePhoto = (k: string, b: Blob) => op('photos', 'readwrite', (s) => s.put(b, k)).then(() => true, () => false)
export const supprimerPhoto = (k: string) => op('photos', 'readwrite', (s) => s.delete(k)).catch(() => undefined)
export const clesPhotos = async () => ((await op<IDBValidKey[]>('photos', 'readonly', (s) => s.getAllKeys()).catch(() => [])) ?? []) as string[]

export async function toutEffacer() {
  await op('kv', 'readwrite', (s) => s.clear()).catch(() => undefined)
  await op('photos', 'readwrite', (s) => s.clear()).catch(() => undefined)
  try {
    for (const k of Object.keys(localStorage)) if (k.startsWith(`${NOM}:`)) localStorage.removeItem(k)
  } catch { /* rien */ }
}
