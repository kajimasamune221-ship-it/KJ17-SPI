import {
  FIELDS, answer, categoriesWithData, categoryButton, choiceButtons, expect, fieldName, openField, progress, startPractice, test,
} from './fixtures'

test('ホーム：4つの分野が並ぶ', async ({ page }) => {
  await page.goto('./')
  await expect(page.getByRole('heading', { level: 1, name: '分野を選んで練習' })).toBeVisible()
  const links = page.locator('main a[href*="/field/"]')
  await expect(links).toHaveCount(4)
  for (const f of FIELDS) {
    const link = page.locator(`main a[href$="/field/${f.id}"]`)
    await expect(link).toBeVisible()
    await expect(link).toContainText(f.name)
    await expect(link).toContainText(/\d+カテゴリ/)
  }
})

test('練習：非言語のカテゴリを選んで解くと、1問ごとに正誤と解説が出て、結果にカテゴリ別の成績が出る', async ({ page }) => {
  await page.goto('./')
  await page.locator('main a[href$="/field/higengo"]').click()
  await expect(page).toHaveURL(/\/field\/higengo$/)
  await expect(page.getByRole('heading', { level: 1, name: `${fieldName('higengo')}の練習` })).toBeVisible()

  const cat = categoriesWithData('higengo')[0]
  expect(cat, '非言語の問題データがない').toBeTruthy()
  await categoryButton(page, cat.name).click()
  await page.getByRole('button', { name: '5問', exact: true }).click()
  await startPractice(page)

  for (let i = 1; i <= 5; i++) {
    await expect(progress(page, `${i}/5`)).toBeVisible()
    // 採点前は解説が出ていない
    await expect(page.getByRole('heading', { name: '解説' })).toHaveCount(0)
    await answer(page, 0)
    // 採点後は解説のタブが開く。選択肢のタブに切り替えると、選択肢は選び直せない
    const choicesTab = page.getByRole('tab', { name: '選択肢' })
    if (await choicesTab.count()) {
      await expect(page.getByRole('tab', { name: '解説' })).toHaveAttribute('aria-selected', 'true')
      await choicesTab.click()
    }
    await expect(choiceButtons(page).first()).toBeDisabled()
    await page.getByRole('button', { name: i < 5 ? '次の問題へ' : '結果を見る' }).click()
  }

  await expect(page).toHaveURL(/\/result$/)
  await expect(page.getByText(/^5問中 \d問正解$/)).toBeVisible()
  const byCat = page.locator('section', { has: page.getByRole('heading', { name: 'カテゴリ別の成績' }) })
  await expect(byCat).toBeVisible()
  await expect(byCat.locator('li')).toHaveCount(1)
  await expect(byCat.locator('li')).toContainText(cat.name)
  await expect(byCat.locator('li')).toContainText(/\d\/5（\d+%）/)
})

test('電卓：オンにすると電卓が出て 12×3=36 を計算でき、オフにすると出ない', async ({ page }) => {
  await openField(page, 'higengo')
  const cat = categoriesWithData('higengo')[0]
  await categoryButton(page, cat.name).click()

  const toggle = page.getByRole('switch', { name: '電卓を使う' })
  await expect(toggle).toHaveAttribute('aria-checked', 'false')
  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-checked', 'true')
  await startPractice(page)
  await expect(page).toHaveURL(/[?&]calc=1(&|$)/)

  await page.getByRole('button', { name: '電卓を開く' }).click()
  const calc = page.locator('div.fixed', { has: page.getByRole('button', { name: '電卓を閉じる' }) })
  await expect(calc).toBeVisible()
  for (const key of ['1', '2', '×', '3', '=']) await calc.getByRole('button', { name: key, exact: true }).click()
  await expect(calc.getByText('36', { exact: true })).toBeVisible()

  // 1問も解かずに終了すると分野選択に戻る。設定（電卓オン）は覚えている
  await page.getByRole('button', { name: '終了' }).click()
  await expect(page).toHaveURL(/\/field\/higengo$/)
  await expect(toggle).toHaveAttribute('aria-checked', 'true')
  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-checked', 'false')
  await startPractice(page)
  await expect(page).toHaveURL(/[?&]calc=0(&|$)/)
  await expect(page.getByRole('button', { name: '電卓を開く' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: '電卓を閉じる' })).toHaveCount(0)
})

test('練習の途中で戻ると確認が出て、とどまるか、そこまでの結果を見るか選べる', async ({ page }) => {
  await openField(page, 'higengo')
  const cat = categoriesWithData('higengo')[0]
  await categoryButton(page, cat.name).click()
  await page.getByRole('button', { name: '5問', exact: true }).click()
  await startPractice(page)

  // 解答中は下部メニューが隠れる（うっかりタップで抜けないように）
  await expect(page.locator('nav.fixed')).toBeHidden()
  await answer(page, 0)

  // 確認で「キャンセル」→ そのまま出題画面にとどまる
  page.once('dialog', (d) => { expect(d.message()).toContain('練習を終了しますか'); void d.dismiss() })
  await page.goBack()
  await expect(page).toHaveURL(/\/quiz\?/)
  await expect(progress(page, '1/5')).toBeVisible()

  // 確認で「OK」→ そこまでの結果が出る
  page.once('dialog', (d) => void d.accept())
  await page.goBack()
  await expect(page).toHaveURL(/\/result$/)
  await expect(page.getByText(/^1問中 \d問正解$/)).toBeVisible()
  await expect(page.locator('nav.fixed')).toBeVisible()
})
