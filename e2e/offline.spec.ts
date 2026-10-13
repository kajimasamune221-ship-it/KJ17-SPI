import {
  FIELDS, answer, categoriesWithData, categoryButton, choiceButtons, expect, openField, progress, startPractice, test, waitForServiceWorker,
} from './fixtures'

test('オフライン：一度開いたあとは機内モードでも全分野の問題データが読める（全チャンクがプリキャッシュ済み）', async ({ page, context }) => {
  test.slow()

  await page.goto('./')
  await expect(page.locator('main a[href*="/field/"]')).toHaveCount(4)
  await waitForServiceWorker(page)

  await context.setOffline(true)
  // 本当に通信できないこと（プリキャッシュに無い URL は取れない）を先に確かめる
  const probe = await page.evaluate(() =>
    fetch(`./__offline-probe-${Date.now()}`, { cache: 'no-store' }).then(() => 'online', () => 'offline'),
  )
  expect(probe).toBe('offline')

  // 読み込み直しても Service Worker から表示される
  await page.reload()
  await expect(page.getByRole('heading', { level: 1, name: '分野を選んで練習' })).toBeVisible()
  await expect(page.locator('main a[href*="/field/"]')).toHaveCount(4)
  expect(await page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)

  for (const f of FIELDS) {
    // 分野選択画面はその分野の全カテゴリの JSON を読み込んで問題数を出す
    await openField(page, f.id)
    const cats = categoriesWithData(f.id)
    expect(cats.length, `${f.name}の問題データ`).toBeGreaterThan(0)
    for (const c of cats) {
      const button = categoryButton(page, c.name)
      await expect(button, `${f.name}／${c.name}`).toBeEnabled()
      await expect(button.getByText(/^(\d+問|準備中)$/), `${f.name}／${c.name}の問題数`).toHaveText(/^[1-9]\d*問$/)
    }
    // 実際に出題・採点できる
    await page.getByRole('button', { name: 'すべて選ぶ' }).click()
    await startPractice(page)
    await expect(choiceButtons(page).nth(1)).toBeVisible()
    await answer(page, 0)
  }

  // 学習記録（全問題を読み込む）と模試もオフラインで動く
  await page.goto('history')
  await expect(page.getByRole('heading', { level: 1, name: '学習記録' })).toBeVisible()
  await expect(page.locator('section', { has: page.getByRole('heading', { name: 'カテゴリ別の正答率' }) }).locator('h3')).toHaveCount(4)

  await page.goto('mock')
  await page.getByRole('button', { name: '10問', exact: true }).click()
  await page.getByRole('button', { name: '模試を始める' }).click()
  await expect(progress(page, '1/10')).toBeVisible()
  await expect(choiceButtons(page).first()).toBeVisible()
})

test('機内モード：準備が済むと「機内モードOK」と出て、アプリを閉じたあと電波なしで開き直しても各画面の URL から直接使える', async ({ page, context }) => {
  test.slow()

  // 通信できる場所で一度開く → 全問題の保存が済むと「機内モードOK」
  await page.goto('./')
  await waitForServiceWorker(page)
  await expect(page.getByRole('status').filter({ hasText: '機内モードOK' })).toBeVisible()
  await expect(page.getByText(/全問題をこの端末に保存済みです/)).toBeVisible()
  await page.close()

  // 機内モードにしてから、アプリ（タブ）を開き直す
  await context.setOffline(true)
  const p = await context.newPage()
  for (const path of ['./', 'field/higengo', 'field/english', 'mock', 'history', 'quiz?field=gengo&cats=nigo&diff=123&n=5&calc=0']) {
    await p.goto(path)
    await expect(p.getByRole('status').filter({ hasText: 'オフライン中' }), path).toBeVisible()
    await expect(p.getByText('読み込み中…'), path).toHaveCount(0)
    await expect(p.locator('main h1, main ul > li > button').first(), path).toBeVisible()
  }
  // 最後に開いた出題画面で、そのまま解答・採点できる
  await expect(progress(p, '1/5')).toBeVisible()
  await answer(p, 0)

  // 電波が戻ると表示も戻る
  await context.setOffline(false)
  await expect(p.getByRole('status').filter({ hasText: '機内モードOK' })).toBeVisible()
})

test('ヘッダーのロゴでホームに戻ったあと、機内モードで読み込み直しても開ける（サブパス配信でも Service Worker の範囲内）', async ({ page, context, baseURL }) => {
  await page.goto('./')
  await waitForServiceWorker(page)
  await page.locator('main a[href$="/field/higengo"]').click()
  await expect(page).toHaveURL(/\/field\/higengo$/)
  await page.locator('header a').first().click()
  // ホームの URL は baseURL そのもの（/spi/ の末尾の / が落ちない）
  await expect(page).toHaveURL(baseURL!)
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('heading', { level: 1, name: '分野を選んで練習' })).toBeVisible()
})
