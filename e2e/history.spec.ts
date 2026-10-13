import { readFileSync } from 'node:fs'
import {
  answer, categoriesWithData, categoryButton, choiceButtons, expect, openField, progress, revealedAnswerIndex, startPractice, storedAttempts, test,
} from './fixtures'

test('学習記録：カテゴリ別の正答率・書き出し・読み込み（追加）・間違えた問題の復習', async ({ page }, testInfo) => {
  const cat = categoriesWithData('higengo')[0]

  // 1問解く
  await openField(page, 'higengo')
  await categoryButton(page, cat.name).click()
  await page.getByRole('button', { name: '5問', exact: true }).click()
  await startPractice(page)
  const firstCorrect = await answer(page, 0)
  const answerIndex = await revealedAnswerIndex(page)
  const [first] = await storedAttempts(page)
  expect(first).toMatchObject({ mode: 'practice', correct: firstCorrect, selected: 0 })
  expect(first.id).toMatch(/^hg-/)

  // 同じ問題を、わざと間違える（復習用の URL で1問だけ出す）
  const wrongIndex = answerIndex === 0 ? 1 : 0
  await page.goto(`quiz?ids=${first.id}`)
  await expect(progress(page, '1/1')).toBeVisible()
  expect(await answer(page, wrongIndex)).toBe(false)
  await page.getByRole('button', { name: '結果を見る' }).click()
  await expect(page).toHaveURL(/\/result$/)

  // 学習記録（下のナビから）
  await page.getByRole('link', { name: '学習記録' }).click()
  await expect(page).toHaveURL(/\/history$/)
  await expect(page.getByRole('heading', { level: 1, name: '学習記録' })).toBeVisible()
  const rates = page.locator('section', { has: page.getByRole('heading', { name: 'カテゴリ別の正答率' }) })
  const row = rates.locator('li', { hasText: cat.name })
  const expectedRate = firstCorrect ? '50%（1/2）' : '0%（0/2）'
  await expect(row).toContainText(expectedRate)
  await expect(row).toContainText('1問')

  // 書き出し
  const downloading = page.waitForEvent('download')
  await page.getByRole('button', { name: '書き出す' }).click()
  const download = await downloading
  expect(download.suggestedFilename()).toMatch(/^spi-history-\d{8}\.json$/)
  const file = testInfo.outputPath('history.json')
  await download.saveAs(file)
  const exportedText = readFileSync(file, 'utf8')
  const exported = JSON.parse(exportedText)
  expect(exported).toMatchObject({ app: 'kj17-spi', version: 1 })
  expect(exported.attempts).toHaveLength(2)
  expect(exported.attempts[0]).toMatchObject({ id: first.id, mode: 'practice', correct: firstCorrect, selected: 0 })
  expect(exported.attempts[1]).toMatchObject({ id: first.id, mode: 'review', correct: false, selected: wrongIndex })
  await expect(page.getByText('2件の記録を書き出しました。')).toBeVisible()

  // いったん全部消す
  page.once('dialog', (d) => void d.accept())
  await page.getByRole('button', { name: '記録をすべて削除' }).click()
  await expect(page.getByText(/まだ記録がありません/)).toBeVisible()
  expect(await storedAttempts(page)).toEqual([])

  // 読み込み（記録が空なので確認なしで追加になる）
  // ファイルは中身で渡す（出力先のパスに日本語が入ると、Chromium のファイル選択に渡せないことがある）
  const input = page.locator('input[type="file"]')
  const upload = { name: download.suggestedFilename(), mimeType: 'application/json', buffer: Buffer.from(exportedText) }
  await input.setInputFiles(upload)
  await expect(page.getByText('2件を読み込みました（合計 2件）。')).toBeVisible()
  await expect(row).toContainText(expectedRate)
  expect(await storedAttempts(page)).toEqual(exported.attempts)

  // もう一度読み込む：［キャンセル］＝いまの記録に追加。同じ記録は重複させない
  let dialogMessage = ''
  page.once('dialog', (d) => { dialogMessage = d.message(); void d.dismiss() })
  await input.setInputFiles(upload)
  await expect(page.getByText('0件を読み込みました（合計 2件）。')).toBeVisible()
  expect(dialogMessage).toContain('置き換え')
  expect(await storedAttempts(page)).toHaveLength(2)

  // 間違えた問題の復習
  const review = page.getByRole('button', { name: '1問を復習する' })
  await expect(review).toBeEnabled()
  await review.click()
  await expect(page).toHaveURL(new RegExp(`/quiz\\?ids=${first.id}$`))
  await expect(progress(page, '1/1')).toBeVisible()
  await expect(choiceButtons(page).first()).toBeEnabled()
})
