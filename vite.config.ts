import { defineConfig, type HtmlTagDescriptor, type Plugin } from 'vite'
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

// 公開 URL（末尾は /）。LINE・X などに URL を貼ったときのカード表示（OGP）と canonical に使う。
// og:url・og:image・canonical は絶対 URL でないと意味が無いので、公開 URL が分かるときだけ出す。
//   BASE_PATH が '/'（本番の kj17-spi.kajims.com）… SITE_URL を付けなければ https://kj17-spi.kajims.com/
//   サブパスで出す（BASE_PATH=/spi/ など）… SITE_URL=https://example.com/spi/ のように公開 URL を渡す。
//     渡さなければ絶対 URL のタグは出さない（間違った URL を出すより、出さないほうがよい）
const PRODUCTION_URL = 'https://kj17-spi.kajims.com/'
const siteUrl = resolveSiteUrl(process.env.SITE_URL, base)

function resolveSiteUrl(env: string | undefined, base: string): string | null {
  const raw = env?.trim()
  if (!raw) return base === '/' ? PRODUCTION_URL : null
  let url: URL
  try {
    url = new URL(raw.endsWith('/') ? raw : `${raw}/`)
  } catch {
    throw new Error(`SITE_URL が URL ではありません: ${raw}`)
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new Error(`SITE_URL は http(s):// で始める: ${raw}`)
  if (url.search || url.hash) throw new Error(`SITE_URL に ? や # は付けない: ${raw}`)
  if (url.pathname !== base) throw new Error(`SITE_URL のパス（${url.pathname}）が BASE_PATH（${base}）と一致しない`)
  return `${url.origin}${url.pathname}`
}

/**
 * index.html の <head> に OGP・X（Twitter）のカード・canonical のタグを足す。
 * 問題数は増えていくので、文言に書くのは「2,000問以上」まで（ちょうどの数は書かない）
 */
function shareMetaTags(siteUrl: string | null): Plugin {
  const title = 'SPI練習ドリル｜機内モードでも使えるSPI対策'
  const description =
    'SPIの非言語・言語・英語・構造的把握を、登録なしでスマホから練習できます。2,000問以上、全問解説つき。最初に一度開いて保存すれば、機内モードでも使えます。'
  const meta = (property: string, content: string): HtmlTagDescriptor => ({ tag: 'meta', attrs: { property, content }, injectTo: 'head' })
  const tags: HtmlTagDescriptor[] = [
    meta('og:type', 'website'),
    meta('og:site_name', 'SPI練習ドリル'),
    meta('og:title', title),
    meta('og:description', description),
    meta('og:locale', 'ja_JP'),
    { tag: 'meta', attrs: { name: 'twitter:card', content: 'summary_large_image' }, injectTo: 'head' },
  ]
  if (siteUrl) {
    tags.push(
      meta('og:url', siteUrl),
      // public/og-image.png（1200×630。npx tsx scripts/share/generate.ts og で作り直す）
      meta('og:image', new URL('og-image.png', siteUrl).href),
      meta('og:image:type', 'image/png'),
      meta('og:image:width', '1200'),
      meta('og:image:height', '630'),
      meta('og:image:alt', 'SPI練習ドリル。非言語・言語・英語・構造的把握の練習問題2,000問以上。機内モードでも使える'),
      { tag: 'link', attrs: { rel: 'canonical', href: siteUrl }, injectTo: 'head' },
    )
  }
  return { name: 'kj17-share-meta', transformIndexHtml: () => tags }
}

// https://vite.dev/config/
export default defineConfig({
  base,
  plugins: [
    react(),
    tailwindcss(),
    shareMetaTags(siteUrl),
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
        // 共有用の URL に付くパラメータ（LINE の ?openExternalBrowser=1、広告・SNS の utm_*・fbclid）があっても、
        // 機内モードで同じプリキャッシュの画面を返す（既定の [/^utm_/, /^fbclid$/] に LINE 用を足したもの）
        ignoreURLParametersMatching: [/^utm_/, /^fbclid$/, /^openExternalBrowser$/],
      },
    }),
  ],
})
