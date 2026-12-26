/** Ce que la personne a collé : un lien, une recette écrite, ou les deux. */
export function lireColle(s: string): { url?: string; texte?: string } | null {
  const m = /https?:\/\/[^\s<>"']+|(?:^|\s)((?:[\w-]+\.)*(?:instagram|tiktok|youtube)\.com\/[^\s<>"']+|youtu\.be\/[^\s<>"']+)/i.exec(s)
  const brut = m && (m[1] ?? m[0]).trim().replace(/[).,;!?»]+$/, '')
  const url = brut ? (/^https?:/i.test(brut) ? brut : `https://${brut}`) : undefined
  // un partage ajoute souvent une petite phrase autour du lien : ce n'est pas la recette
  const reste = (m ? s.replace(m[0], ' ') : s).trim()
  const texte = reste.length > (url ? 160 : 20) ? reste.slice(0, 9000) : undefined
  return url || texte ? { url, texte } : null
}

/** La même vidéo se partage avec des liens différents : on ne garde que ce qui l'identifie. */
export function cleLien(u: string): string {
  try {
    const x = new URL(u)
    const h = x.hostname.replace(/^(www|m|vm|vt)\./, '')
    const y = h === 'youtu.be' ? x.pathname.slice(1) : h === 'youtube.com' ? x.searchParams.get('v') ?? /^\/shorts\/([\w-]+)/.exec(x.pathname)?.[1] : undefined
    if (y) return `yt:${y}`
    const i = h === 'instagram.com' ? /\/(?:reels?|p|tv)\/([\w-]+)/.exec(x.pathname)?.[1] : undefined
    return i ? `ig:${i}` : h + x.pathname.replace(/\/$/, '')
  } catch {
    return u
  }
}
