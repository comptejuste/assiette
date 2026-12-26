// Dessine l'icône et les écrans de lancement. Usage : node tools/icons.mjs
import { createRequire } from 'node:module'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import sharp from 'sharp'
const { chromium } = createRequire('/opt/')('playwright')

// l'assiette vue de dessus, son puits, et le filet bleu aux trois quarts
const assiette = (r, sombre = false) => `
  <defs>
    <radialGradient id="p" cx="34%" cy="26%" r="85%"><stop offset="0" stop-color="${sombre ? '#303035' : '#ffffff'}"/><stop offset=".55" stop-color="${sombre ? '#26262a' : '#fafafc'}"/><stop offset="1" stop-color="${sombre ? '#17171a' : '#dcdce4'}"/></radialGradient>
    <radialGradient id="w" cx="62%" cy="72%" r="75%"><stop offset="0" stop-color="${sombre ? '#26262a' : '#ffffff'}"/><stop offset="1" stop-color="${sombre ? '#18181b' : '#eeeef3'}"/></radialGradient>
    <filter id="o" x="-40%" y="-40%" width="180%" height="190%"><feDropShadow dx="0" dy="${r * 0.09}" stdDeviation="${r * 0.09}" flood-color="${sombre ? '#000' : '#0a1450'}" flood-opacity=".42"/></filter>
    <filter id="i" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="${r * 0.012}"/></filter>
  </defs>
  <circle r="${r}" fill="url(#p)" filter="url(#o)"/>
  <circle r="${r * 0.655}" fill="none" stroke="${sombre ? '#000' : '#8d8fa6'}" stroke-opacity=".34" stroke-width="${r * 0.02}" filter="url(#i)"/>
  <circle r="${r * 0.65}" fill="url(#w)"/>
  <circle r="${r * 0.83}" fill="none" stroke="${sombre ? '#8a9dff' : '#2444d8'}" stroke-width="${r * 0.098}" stroke-linecap="round" stroke-dasharray="${2 * Math.PI * r * 0.83 * 0.74} 9999" transform="rotate(-90)"/>`
const icone = (t, r, coins = 0) => `<svg xmlns="http://www.w3.org/2000/svg" width="${t}" height="${t}" viewBox="-512 -512 1024 1024"><defs><linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a68f4"/><stop offset="1" stop-color="#1c38bd"/></linearGradient></defs><rect x="-512" y="-512" width="1024" height="1024" rx="${coins}" fill="url(#f)"/>${assiette(r)}</svg>`

mkdirSync('public/icons', { recursive: true })
mkdirSync('public/splash', { recursive: true })
const b = await chromium.launch()
const c = await b.newContext({ viewport: { width: 1024, height: 1024 } })
const p = await c.newPage()
const rendre = async (svg, l, h, fond = 'transparent') => {
  await p.setViewportSize({ width: l, height: h })
  await p.setContent(`<body style="margin:0;background:${fond}">${svg}</body>`)
  return p.screenshot({ omitBackground: fond === 'transparent' })
}
const grand = await rendre(icone(1024, 392), 1024, 1024)
const masque = await rendre(icone(1024, 330), 1024, 1024)
for (const [n, t, s] of [['apple-180', 180, grand], ['icon-192', 192, grand], ['icon-512', 512, grand], ['maskable-512', 512, masque]])
  await sharp(s).resize(t, t, { kernel: 'lanczos3' }).png({ compressionLevel: 9, palette: true, quality: 95, effort: 10 }).toFile(`public/icons/${n}.png`)
writeFileSync('public/favicon.svg', icone(64, 400, 230).replace(/ width="64" height="64"/, ''))

const ECRANS = [[440, 956, 3], [430, 932, 3], [420, 912, 3], [402, 874, 3], [428, 926, 3], [393, 852, 3], [390, 844, 3], [375, 812, 3], [414, 896, 3], [414, 896, 2], [414, 736, 3], [375, 667, 2]]
const liens = []
for (const [l, h, d] of ECRANS)
  for (const sombre of [false, true]) {
    const [L, H] = [l * d, h * d]
    const r = Math.round(L * 0.17)
    const s = await rendre(`<svg xmlns="http://www.w3.org/2000/svg" width="${L}" height="${H}" viewBox="${-L / 2} ${-H / 2} ${L} ${H}" style="display:block">${assiette(r, sombre)}</svg>`, L, H, sombre ? '#0c0c0e' : '#f4f4f6')
    const n = `${L}x${H}${sombre ? '-n' : ''}.png`
    await sharp(s).png({ palette: true, colours: 128, effort: 10, compressionLevel: 9 }).toFile(`public/splash/${n}`)
    liens.push(`    <link rel="apple-touch-startup-image" href="/splash/${n}" media="(device-width: ${l}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${d}) and (orientation: portrait) and (prefers-color-scheme: ${sombre ? 'dark' : 'light'})" />`)
  }
await b.close()
const html = readFileSync('index.html', 'utf8')
writeFileSync('index.html', html.replace(/<!-- splash -->[\s\S]*<!-- \/splash -->/, `<!-- splash -->\n${liens.join('\n')}\n    <!-- /splash -->`))
