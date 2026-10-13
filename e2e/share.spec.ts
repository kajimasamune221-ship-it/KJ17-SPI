import { expect, goOfflineStrict, test, waitForServiceWorker } from './fixtures'

/**
 * URL を配って使ってもらうための部分（docs/share/）。
 * 共有カード（OGP）、ホームの非公式表記、LINE などで共有した URL（?openExternalBrowser=1）の機内モード動作を確かめる。
 */

const PRODUCTION_URL = 'https://kj17-spi.kajims.com/'

/** ビルドに使った公開 URL（vite.config.ts の resolveSiteUrl と同じ決め方）。null なら絶対 URL のタグは出ない */
function expectedSiteUrl(baseURL: string): string | null {
  const env = process.env.SITE_URL?.trim()
  if (env) return env.endsWith('/') ? env : `${env}/`
  return new URL(baseURL).pathname === '/' ? PRODUCTION_URL : null
}

/** 配信された index.html の生の HTML から、property / name ごとの meta の content を拾う（クローラーは JS を動かさない） */
function metaTags(html: string): Map<string, string[]> {
  const out = new Map<string, string[]>()
  for (const [tag] of html.matchAll(/<meta\b[^>]*>/g)) {
    const key = tag.match(/\b(?:property|name)="([^"]+)"/)?.[1]
    const content = tag.match(/\bcontent="([^"]*)"/)?.[1]
    if (key && content !== undefined) out.set(key, [...(out.get(key) ?? []), content])
  }
  return out
}

test('ホームの下に、非公式であることと学習記録の扱いが出ていて、スマホの下部メニューに隠れない', async ({ page }) => {
  await page.goto('./')
  const footer = page.locator('main footer')
  await expect(footer).toContainText('SPI は株式会社リクルートマネジメントソリューションズの登録商標です。')
  await expect(footer).toContainText('このアプリは同社とは関係のない非公式の練習用アプリで、問題・解説はすべてオリジナルです。')
  await expect(footer).toContainText('学習記録はこの端末のブラウザにだけ保存され、どこにも送信されません。')

  // いちばん下までスクロールしたとき、最後の行が下部メニュー（固定表示）より上に出ている
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  const lastLine = footer.locator('p').last()
  await expect(lastLine).toBeInViewport({ ratio: 1 })
  const nav = page.locator('nav.fixed')
  if (await nav.isVisible()) {
    const navBox = (await nav.boundingBox())!
    const lineBox = (await lastLine.boundingBox())!
    expect(lineBox.y + lineBox.height, '最後の行の下端 ≦ 下部メニューの上端').toBeLessThanOrEqual(navBox.y)
  }
})

test('共有カード（OGP）のタグが index.html に入っていて、og:image の画像が配信される', async ({ request, baseURL }) => {
  const res = await request.get('./')
  expect(res.status()).toBe(200)
  const html = await res.text()
  const meta = metaTags(html)
  const one = (key: string) => {
    expect(meta.get(key)?.length ?? 0, `${key} は1つ`).toBe(1)
    return meta.get(key)![0]
  }

  expect(one('og:type')).toBe('website')
  expect(one('og:site_name')).toBe('SPI練習ドリル')
  expect(one('og:title')).toContain('SPI練習ドリル')
  expect(one('og:description')).toMatch(/機内モード/)
  expect(one('og:locale')).toBe('ja_JP')
  expect(one('twitter:card')).toBe('summary_large_image')

  const canonical = [...html.matchAll(/<link\b[^>]*\brel="canonical"[^>]*>/g)].map(([t]) => t.match(/\bhref="([^"]+)"/)?.[1])
  const site = expectedSiteUrl(baseURL!)
  if (site) {
    // 本番（ルート直下のビルド）では https://kj17-spi.kajims.com/og-image.png
    expect(one('og:url')).toBe(site)
    expect(one('og:image')).toBe(new URL('og-image.png', site).href)
    expect(one('og:image:type')).toBe('image/png')
    expect(one('og:image:width')).toBe('1200')
    expect(one('og:image:height')).toBe('630')
    expect(one('og:image:alt')).toContain('SPI練習ドリル')
    expect(canonical).toEqual([site])
  } else {
    // サブパスのビルドで公開 URL（SITE_URL）が分からないときは、間違った絶対 URL を出さない
    for (const key of ['og:url', 'og:image', 'og:image:type', 'og:image:width', 'og:image:height', 'og:image:alt']) expect(meta.has(key), key).toBe(false)
    expect(canonical).toEqual([])
  }

  // 画像そのもの（public/og-image.png）。1200×630 の PNG で、共有時に読み込みが重くならない大きさ
  const image = await request.get('og-image.png')
  expect(image.status()).toBe(200)
  expect(image.headers()['content-type']).toContain('image/png')
  const body = await image.body()
  expect(body.subarray(1, 4).toString('latin1')).toBe('PNG')
  expect([body.readUInt32BE(16), body.readUInt32BE(20)], '幅×高さ').toEqual([1200, 630])
  expect(body.length).toBeLessThan(150 * 1024)
})

test('機内モード：LINE などで共有した URL（?openExternalBrowser=1・utm_*）で開いてもアプリが出る', async ({ page, context }) => {
  await page.goto('./')
  await waitForServiceWorker(page)
  const leaks = await goOfflineStrict(page, context)

  for (const path of ['./?openExternalBrowser=1', './?utm_source=line&utm_medium=social']) {
    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1, name: '分野を選んで練習' }), path).toBeVisible()
    await expect(page.locator('main a[href*="/field/"]'), path).toHaveCount(4)
    await expect(page.getByRole('status').filter({ hasText: 'オフライン中' }), path).toBeVisible()
  }

  // 画面遷移以外の読み込みでも、共有用のパラメータは無視してプリキャッシュから返す（workbox の ignoreURLParametersMatching）。
  // 知らないパラメータは無視しないので、オフラインでは取れない（パラメータの指定が効いていることの対照）
  const fetched = await page.evaluate(async () => {
    const get = (u: string) => fetch(u).then(async (r) => (r.ok && (await r.text()).includes('<div id="root">') ? 'ok' : `status ${r.status}`), () => 'failed')
    return { line: await get('./?openExternalBrowser=1'), unknown: await get('./?kj17probe=1') }
  })
  expect(fetched).toEqual({ line: 'ok', unknown: 'failed' })

  expect(leaks.filter((l) => !l.includes('kj17probe'))).toEqual([])
})
