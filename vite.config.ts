import { defineConfig } from 'vite'
import preact from '@preact/preset-vite'
import { VitePWA } from 'vite-plugin-pwa'

// GitHub Pages ne permet pas de choisir les en-têtes : la politique de sécurité est dans la page
const CSP = "default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; font-src 'self'; media-src 'self' blob:; connect-src 'self' https://assiette-sport.netlify.app https://world.openfoodfacts.org; worker-src 'self'; manifest-src 'self'; base-uri 'none'; form-action 'none'"

export default defineConfig({
  // chemins relatifs : l'app marche quel que soit le dossier où elle est publiée
  base: './',
  plugins: [
    preact(),
    { name: 'csp', apply: 'build', transformIndexHtml: () => [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP }, injectTo: 'head-prepend' }] },
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['icons/*.png', 'favicon.svg'],
      manifest: {
        name: 'Assiette',
        short_name: 'Assiette',
        description: 'Des plats choisis pour ton objectif, et un journal alimentaire qui se remplit en photo.',
        lang: 'fr',
        dir: 'ltr',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#f4f4f6',
        theme_color: '#f4f4f6',
        categories: ['health', 'fitness', 'food'],
        icons: [
          { src: './icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: './icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: './icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        share_target: { action: './', method: 'GET', params: { title: 'titre', text: 'texte', url: 'lien' } },
        shortcuts: [
          { name: 'Scanner un plat', short_name: 'Scanner', url: './?ouvrir=scan', icons: [{ src: './icons/icon-192.png', sizes: '192x192' }] },
          { name: 'Liste de courses', short_name: 'Courses', url: './?ouvrir=courses', icons: [{ src: './icons/icon-192.png', sizes: '192x192' }] },
          { name: 'Journal du jour', short_name: 'Journal', url: './?ouvrir=journal', icons: [{ src: './icons/icon-192.png', sizes: '192x192' }] },
        ],
      },
      workbox: {
        // coque de l'app et vignettes d'avance ; les grandes photos et le lecteur de codes-barres à la demande
        globPatterns: ['**/*.{js,css,html,woff2,svg}', 'plats/*-s.webp'],
        globIgnores: ['**/splash/**'],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          {
            urlPattern: ({ url, sameOrigin }) => sameOrigin && /\/plats\/.+\.webp$/.test(url.pathname),
            // affiche la photo gardée, puis la rafraîchit : une photo refaite arrive sans rien vider
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'plats-v2', expiration: { maxEntries: 200 }, cacheableResponse: { statuses: [200] } },
          },
          {
            urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname.endsWith('.wasm'),
            handler: 'CacheFirst',
            options: { cacheName: 'lecteur-v1', expiration: { maxEntries: 3 }, cacheableResponse: { statuses: [200] } },
          },
        ],
      },
    }),
  ],
  build: { target: ['es2022', 'safari16.4'], cssMinify: 'lightningcss', assetsInlineLimit: 0 },
  server: { host: '127.0.0.1' },
})
