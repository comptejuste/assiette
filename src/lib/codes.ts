import wasm from 'zxing-wasm/reader/zxing_reader.wasm?url'
import { codeValide } from './produit'

/** Lecteur de codes-barres, chargé seulement quand on s'en sert. */
let module_: Promise<typeof import('zxing-wasm/reader')> | null = null
export const charger = () =>
  (module_ ??= import('zxing-wasm/reader').then(
    (m) => {
      m.prepareZXingModule({ overrides: { locateFile: (p, base) => (p.endsWith('.wasm') ? wasm : base + p) }, fireImmediately: false })
      return m
    },
    (e) => { module_ = null; throw e },
  ))

export async function lireCode(image: ImageData | Blob): Promise<string | null> {
  const { readBarcodes } = await charger()
  const l = await readBarcodes(image, { formats: ['EANUPC'], tryHarder: true, maxNumberOfSymbols: 2 })
  for (const r of l) {
    // un UPC-A est un EAN-13 qui commence par zéro
    const c = r.text.replace(/\D/g, '')
    if (r.isValid && codeValide(c)) return c.length === 12 ? `0${c}` : c
  }
  return null
}
