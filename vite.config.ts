import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

// 公開先の URL パス。kajims.com のサブドメイン直下なら '/'（既定）、
// kajims.com/spi/ のようにサブパスで出すなら BASE_PATH=/spi/ を付けてビルドする。
const base = normalizeBase(process.env.BASE_PATH ?? '/')

function normalizeBase(p: string): string {
  const withLead = p.startsWith('/') ? p : `/${p}`
  return withLead.endsWith('/') ? withLead : `${withLead}/`
}

// https://vite.dev/config/
export default defineConfig({
  base,
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'SPI練習ドリル',
        short_name: 'SPIドリル',
        description: 'SPI（言語・非言語・英語・構造的把握）をオフラインで練習できるアプリ',
        lang: 'ja',
        start_url: base,
        scope: base,
        id: base,
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#f8fafc',
        theme_color: '#4f46e5',
        icons: [
          { src: `${base}icon-192.png`, sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: `${base}icon-512.png`, sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: `${base}icon-maskable-512.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // 初回アクセス後は機内モードでも全機能が動くよう、問題データのチャンクも含めてすべてプリキャッシュする
        globPatterns: ['**/*.{js,css,html,svg,png,ico,webmanifest}'],
        navigateFallback: `${base}index.html`,
        cleanupOutdatedCaches: true,
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
      },
    }),
  ],
})
