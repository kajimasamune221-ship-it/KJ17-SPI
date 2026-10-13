import { choiceButtons, expect, progress, storedAttempts, test } from './fixtures'

/** 「1分05秒」「42秒」をミリ秒にする */
function parseDuration(text: string): number {
  const m = text.match(/(?:(\d+)分)?(\d+)秒/)
  if (!m) throw new Error(`所要時間を読めない: ${text}`)
  return ((Number(m[1] ?? 0) * 60) + Number(m[2])) * 1000
}

test('模試：時間切れで自動的に次の問題へ進み（最後の問題なら結果へ）、時間切れの問題は不正解として結果に出る', async ({ page }) => {
  // 制限時間を待たずに済むよう、ページの時計を差し替えてから開く
  await page.clock.install()
  await page.goto('mock')
  await expect(page.getByRole('heading', { level: 1, name: '模試モード' })).toBeVisible()
  await page.getByRole('button', { name: /^能力検査/ }).click()
  await page.getByRole('button', { name: '10問', exact: true }).click()
  await page.getByRole('button', { name: '標準', exact: true }).click()
  await page.getByRole('button', { name: '模試を始める' }).click()

  await expect(progress(page, '1/10')).toBeVisible()
  await expect(page.getByRole('button', { name: '解答して次へ' })).toBeDisabled()
  // 模試では電卓は出ない
  await expect(page.getByRole('button', { name: '電卓を開く' })).toHaveCount(0)

  const remaining = progress(page, /^\d+秒$/)
  const limitSec = Number((await remaining.innerText()).replace('秒', ''))
  expect(limitSec).toBeGreaterThan(0)

  // 何も選ばずに制限時間を過ぎる → 自動で2問目へ
  await page.clock.runFor((limitSec + 2) * 1000)
  await expect(progress(page, '2/10')).toBeVisible()
  const [timedOut] = await storedAttempts(page)
  expect(timedOut).toMatchObject({ mode: 'mock', correct: false, selected: null })
  // 解答時間は制限時間で頭打ちにする（読み取った残り秒数は制限時間より最大数秒少ない）
  expect(timedOut.timeMs).toBeGreaterThanOrEqual(limitSec * 1000)
  expect(timedOut.timeMs).toBeLessThan((limitSec + 2) * 1000)

  // 2〜9問目は最初の選択肢で答えて進む
  for (let i = 2; i <= 9; i++) {
    await expect(progress(page, `${i}/10`)).toBeVisible()
    await choiceButtons(page).first().click()
    await page.getByRole('button', { name: '解答して次へ' }).click()
  }

  // 最後の問題も時間切れにする → そのまま結果へ
  await expect(progress(page, '10/10')).toBeVisible()
  await expect(page.getByRole('button', { name: '解答して終了' })).toBeDisabled()
  const lastLimitSec = Number((await remaining.innerText()).replace('秒', ''))
  await page.clock.runFor((lastLimitSec + 2) * 1000)
  await expect(page).toHaveURL(/\/result$/)
  await expect(page.getByText('模試：能力検査（言語＋非言語）')).toBeVisible()
  const summary = page.getByText(/^10問中 \d+問正解$/)
  await expect(summary).toBeVisible()
  const correct = Number((await summary.innerText()).match(/中 (\d+)問/)![1])
  expect(correct).toBeLessThanOrEqual(8)

  // 所要時間は時間切れの2問ぶんを含む
  const duration = page.getByText(/^所要時間 /)
  await expect(duration).toBeVisible()
  expect(parseDuration(await duration.innerText())).toBeGreaterThanOrEqual((limitSec + lastLimitSec) * 1000)
  await expect(page.getByRole('heading', { name: 'カテゴリ別の成績' })).toBeVisible()

  // 振り返りの1問目と10問目は「時間切れ」で不正解
  // 開いた振り返りの中にも選択肢の li があるので、直下の行だけを数える
  const reviewList = page.locator('section', { has: page.getByRole('heading', { name: '解答の振り返り' }) }).locator(':scope > ul > li')
  await expect(reviewList).toHaveCount(10)
  for (const [index, label] of [[0, 'Q1'], [9, 'Q10']] as const) {
    const row = reviewList.nth(index)
    await expect(row).toContainText(label)
    await expect(row.getByText('時間切れ', { exact: true })).toBeVisible()
    await row.getByRole('button').first().click()
    await expect(row.getByText(/^時間切れ\s*正答：[A-J]/)).toBeVisible()
  }

  const attempts = await storedAttempts(page)
  expect(attempts).toHaveLength(10)
  expect(attempts.every((a) => a.mode === 'mock')).toBe(true)
  expect(attempts[9]).toMatchObject({ correct: false, selected: null })
  expect(attempts.filter((a) => a.correct)).toHaveLength(correct)
})
