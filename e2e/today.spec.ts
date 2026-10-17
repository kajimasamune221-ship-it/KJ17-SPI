import { test as base } from '@playwright/test'
import { lastSeenMap, nextLevel, pickFresh, pickUnit } from '../src/lib/adaptive'
import type { Question } from '../src/lib/types'
import { answer, expect, openField, progress, storedAttempts, test } from './fixtures'

/**
 * 今日のテスト（/today）と、正誤で難しさを上下させる出題（適応型）。
 * 決まり：正解すると次は1段難しく、不正解だと1段やさしく。組問の続き・復習の問題はこの決まりで選ばない
 */

const q = (id: string, difficulty: 1 | 2 | 3, groupId?: string): Question => ({
  id, field: 'higengo', category: 'x', difficulty, stem: id, choices: ['a', 'b'], answer: 0, explanation: '', ...(groupId ? { groupId } : {}),
})

base('適応型の決まり：正解で1段上・不正解で1段下、選んだ難易度の範囲の端で止まる', () => {
  expect(nextLevel(2, true)).toBe(3)
  expect(nextLevel(2, false)).toBe(1)
  expect(nextLevel(3, true)).toBe(3)
  expect(nextLevel(1, false)).toBe(1)
  // 難易度を 1 と 3 だけ選んだときは、その2つの間で動く
  expect(nextLevel(1, true, [1, 3])).toBe(3)
  expect(nextLevel(3, false, [1, 3])).toBe(1)
})

base('適応型の選び方：難しさが近い → 解いたことがない → 古い順。出した問題・組問はまとめて扱う', () => {
  const pool = [q('a1', 1), q('a2', 2), q('a3', 3), q('b2', 2), q('g1', 3, 'g'), q('g2', 2, 'g')]
  const seen = lastSeenMap([{ id: 'a2', correct: true, timeMs: 1, at: '2026-01-02T00:00:00Z', mode: 'practice', selected: 0 }])
  // 難しさ2：a2 は解いたことがあるので、解いたことのない b2 を先に
  expect(pickUnit(pool, 2, new Set(), seen)!.map((x) => x.id)).toEqual(['b2'])
  expect(pickUnit(pool, 2, new Set(['b2']), seen)!.map((x) => x.id)).toEqual(['a2'])
  // 組問は最初の設問（id 順）の難しさで選び、まとめて返す
  expect(pickUnit(pool, 3, new Set(['a3']), seen)!.map((x) => x.id)).toEqual(['g1', 'g2'])
  // 全部出したら null
  expect(pickUnit(pool, 1, new Set(pool.map((x) => x.id)), seen)).toBeNull()
  // まだ解いていない問題から：a2 は最後に回る
  expect(pickFresh(pool, 6, seen).map((x) => x.id).at(-1)).toBe('a2')
})

test('今日のテスト：言語から始まり、正誤で次の難しさが変わり、途中で再読み込みしても続きから解ける。終わると復習すべき単元が出る', async ({ page }) => {
  test.slow()
  await page.goto('today')
  await expect(page.getByRole('heading', { level: 1, name: '今日のテスト' })).toBeVisible()
  await page.getByRole('button', { name: '10問', exact: true }).click()
  await page.getByRole('button', { name: /今日の10問を始める/ }).click()

  await expect(progress(page, '1/10')).toBeVisible()
  // 本番と同じく言語が先
  await expect(page.getByTestId('today-field')).toHaveText('言語')

  const stars = () => page.locator('[title="この問題の難しさ"]').innerText()
  for (let i = 1; i <= 10; i++) {
    await expect(progress(page, `${i}/10`)).toBeVisible()
    if (i === 4) {
      // 解く前に再読み込みしても、同じ問題から続きを解ける
      const stem = await page.locator('main').innerText()
      await page.reload()
      await expect(progress(page, '4/10')).toBeVisible()
      expect(await page.locator('main').innerText()).toBe(stem)
    }
    const correct = await answer(page, 0)
    const note = page.getByText(/次の難しさ/)
    if (await note.count()) {
      const text = await note.innerText()
      expect(text).toMatch(correct ? /難しく|次も難しい/ : /やさしく|次もやさしい/)
      const nextStars = text.match(/[★☆]{3}/)![0]
      await page.getByRole('button', { name: '次の問題へ' }).click()
      expect(await stars()).toBe(nextStars)
    } else {
      await page.getByRole('button', { name: i === 10 ? '結果を見る' : '次の問題へ' }).click()
    }
  }

  await expect(page.getByText(/10問中 \d+問正解/)).toBeVisible()
  await expect(page.getByRole('heading', { name: '復習すべき単元' })).toBeVisible()
  // どの幅でも縦1列で、横スクロールが出ない
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  const attempts = await storedAttempts(page)
  expect(attempts.filter((a) => (a.mode as string) === 'today')).toHaveLength(10)

  // 結果は今日のうちはそのまま見られ、ホームにも出る
  await page.reload()
  await expect(page.getByRole('heading', { name: '復習すべき単元' })).toBeVisible()
  await page.goto('./')
  await expect(page.getByText(/今日は 10問・正答率/)).toBeVisible()

  // もう1セット
  await page.goto('today')
  await page.getByRole('button', { name: /もう1セット解く/ }).click()
  await expect(progress(page, '1/10')).toBeVisible()
})

test('練習：「正誤で難しさを上下する」をオンにすると、難しさが出て、結果に難しさの移り変わりが出る', async ({ page }) => {
  await openField(page, 'higengo')
  await page.getByRole('button', { name: 'すべて選ぶ' }).click()
  await page.getByRole('button', { name: '5問', exact: true }).click()
  await page.getByRole('switch', { name: '正誤で難しさを上下する' }).click()
  await page.getByRole('button', { name: /問を解く/ }).click()
  await expect(page).toHaveURL(/adapt=1/)
  for (let i = 1; i <= 5; i++) {
    await expect(progress(page, `${i}/5`)).toBeVisible()
    await expect(page.locator('[title="この問題の難しさ"]')).toHaveText(/^[★☆]{3}$/)
    await answer(page, 0)
    await page.getByRole('button', { name: i === 5 ? '結果を見る' : '次の問題へ' }).click()
  }
  await expect(page.getByRole('heading', { name: '難しさの移り変わり' })).toBeVisible()
  await expect(page.locator('li[aria-label*="問目 難易度"]')).toHaveCount(5)
})
