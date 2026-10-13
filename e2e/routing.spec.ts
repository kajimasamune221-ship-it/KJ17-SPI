import { expect, test } from './fixtures'

test.describe('サーバー側の配信', () => {
  // Service Worker に横取りさせず、サーバー（Caddy の SPA フォールバック）そのものを確かめる
  test.use({ serviceWorkers: 'block' })

  test('画面の URL を直接開いても・読み込み直しても表示できる（SPA フォールバック）', async ({ page, baseURL }) => {
    const pages = [
      { path: 'history', heading: '学習記録' },
      { path: 'mock', heading: '模試モード' },
      { path: 'field/kozo', heading: '構造的把握の練習' },
    ]
    for (const { path, heading } of pages) {
      const res = await page.goto(path)
      expect(res?.status(), path).toBe(200)
      expect(res?.headers()['content-type'], path).toContain('text/html')
      await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible()
      const again = await page.reload()
      expect(again?.status(), `${path}（再読み込み）`).toBe(200)
      await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible()
    }

    // 画面内のリンクは公開パス（BASE_PATH）の下に向く
    await page.getByRole('link', { name: '模試', exact: true }).click()
    await expect(page.getByRole('heading', { level: 1, name: '模試モード' })).toBeVisible()
    expect(new URL(page.url()).pathname).toBe(new URL('mock', baseURL).pathname)

    // 存在しない画面はアプリの「ページが見つかりません」
    await page.goto('no-such-page')
    await expect(page.getByText('ページが見つかりません')).toBeVisible()
  })

  test('配信ヘッダ（deploy/Caddyfile で配信しているときだけ）', async ({ request }) => {
    const index = await request.get('./')
    expect(index.status()).toBe(200)
    const csp = index.headers()['content-security-policy']
    test.skip(!csp, 'deploy/Caddyfile 以外（vite preview など）で配信している')

    expect(csp).toContain("default-src 'self'")
    expect(index.headers()['cache-control']).toBe('no-cache')
    expect(index.headers()['x-content-type-options']).toBe('nosniff')

    const html = await index.text()
    const entry = html.match(/<script[^>]+src="([^"]*\/assets\/[^"]+\.js)"/)?.[1]
    expect(entry, 'index.html の entry script').toBeTruthy()
    // index.html の参照は公開パス基準の絶対パス（例: /spi/assets/...）なので、オリジンから解決する
    const asset = await request.get(new URL(entry!, index.url()).href)
    expect(asset.status()).toBe(200)
    expect(asset.headers()['content-type']).toContain('javascript')
    expect(asset.headers()['cache-control']).toBe('public, max-age=31536000, immutable')

    // 消えた旧ハッシュの成果物に index.html を返さない（JS の URL に HTML が1年キャッシュされる事故を防ぐ）
    const missing = await request.get(new URL(entry!.replace(/[^/]+\.js$/, 'index-00000000.js'), index.url()).href)
    expect(missing.status()).toBe(404)
    expect(missing.headers()['cache-control']).toBe('no-store')
    expect(missing.headers()['content-type'] ?? '').not.toContain('text/html')

    for (const path of ['sw.js', 'manifest.webmanifest']) {
      const res = await request.get(path)
      expect(res.status(), path).toBe(200)
      expect(res.headers()['cache-control'], path).toBe('no-cache')
    }
  })
})
