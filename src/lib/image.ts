/** Préparation des photos avant envoi : réduites, recadrées, en JPEG. */

type Source = CanvasImageSource & { width?: number; height?: number }

async function ouvrir(b: Blob): Promise<{ s: Source; l: number; h: number; fin: () => void }> {
  try {
    const i = await createImageBitmap(b, { imageOrientation: 'from-image' })
    return { s: i, l: i.width, h: i.height, fin: () => i.close() }
  } catch {
    const url = URL.createObjectURL(b)
    const i = new Image()
    i.src = url
    try {
      await i.decode()
    } catch {
      URL.revokeObjectURL(url)
      throw new Error('image')
    }
    return { s: i, l: i.naturalWidth, h: i.naturalHeight, fin: () => URL.revokeObjectURL(url) }
  }
}

const jpeg = (c: HTMLCanvasElement, q: number) => new Promise<Blob>((ok, ko) => c.toBlob((b) => (b ? ok(b) : ko(new Error('image'))), 'image/jpeg', q))

function dessiner(s: Source, sx: number, sy: number, sl: number, sh: number, l: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = l
  c.height = h
  const x = c.getContext('2d')!
  x.imageSmoothingQuality = 'high'
  x.drawImage(s, sx, sy, sl, sh, 0, 0, l, h)
  return c
}

export interface Photo {
  /** image envoyée à l'analyse */
  grande: Blob
  /** carré gardé dans le journal */
  carree: Blob
}

const MAX = 1152
const CARRE = 560

function decouper(s: Source, l: number, h: number, cote = Math.min(l, h), cx = l / 2, cy = h / 2): Promise<[Blob, Blob]> {
  const f = Math.min(1, MAX / Math.max(l, h))
  const g = dessiner(s, 0, 0, l, h, Math.round(l * f), Math.round(h * f))
  const x = Math.min(l - cote, Math.max(0, cx - cote / 2))
  const y = Math.min(h - cote, Math.max(0, cy - cote / 2))
  const c = dessiner(s, x, y, cote, cote, Math.min(CARRE, Math.round(cote)), Math.min(CARRE, Math.round(cote)))
  return Promise.all([jpeg(g, 0.82), jpeg(c, 0.84)])
}

export async function depuisFichier(b: Blob): Promise<Photo> {
  const i = await ouvrir(b)
  try {
    const [grande, carree] = await decouper(i.s, i.l, i.h)
    return { grande, carree }
  } finally {
    i.fin()
  }
}

/** Image de la caméra, limitée à ce qui était visible à l'écran (object-fit: cover). */
export async function depuisVideo(v: HTMLVideoElement, cercle: DOMRect): Promise<Photo> {
  const b = v.getBoundingClientRect()
  const e = Math.max(b.width / v.videoWidth, b.height / v.videoHeight)
  const l = Math.min(v.videoWidth, b.width / e)
  const h = Math.min(v.videoHeight, b.height / e)
  const vue = dessiner(v, (v.videoWidth - l) / 2, (v.videoHeight - h) / 2, l, h, Math.round(l), Math.round(h))
  const [grande, carree] = await decouper(vue, vue.width, vue.height, Math.min(vue.width, (cercle.width / e) * 1.04), (cercle.left + cercle.width / 2 - b.left) / e, (cercle.top + cercle.height / 2 - b.top) / e)
  return { grande, carree }
}

export const base64 = (b: Blob) =>
  new Promise<string>((ok, ko) => {
    const r = new FileReader()
    r.onload = () => ok(String(r.result).split(',')[1] ?? '')
    r.onerror = () => ko(r.error)
    r.readAsDataURL(b)
  })
