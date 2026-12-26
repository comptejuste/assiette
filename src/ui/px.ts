import { options } from 'preact'

/** Preact 11 n'ajoute plus « px » aux nombres des styles : on le fait ici, une fois pour toutes. */
const SANS = /^(opacity|zIndex|flex|flexGrow|flexShrink|order|lineHeight|fontWeight|scale|columns|--)/
const avant = options.vnode
options.vnode = (v) => {
  const p = v.props as { style?: unknown }
  if (typeof v.type === 'string' && p.style && typeof p.style === 'object') {
    const s: Record<string, unknown> = {}
    for (const [k, x] of Object.entries(p.style as object)) s[k] = typeof x === 'number' && x !== 0 && !SANS.test(k) ? `${x}px` : x
    p.style = s
  }
  avant?.(v)
}
