/** Relaye l'annulation de l'appelant, et coupe de lui-même après `ms`. */
export function delai(ms: number, parent?: AbortSignal) {
  const c = new AbortController()
  const etat = { signal: c.signal, expire: false, fin: () => { clearTimeout(t); parent?.removeEventListener('abort', couper) } }
  const couper = () => c.abort()
  const t = setTimeout(() => { etat.expire = true; c.abort() }, ms)
  if (parent?.aborted) c.abort()
  else parent?.addEventListener('abort', couper, { once: true })
  return etat
}
