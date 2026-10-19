import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { test as base } from '@playwright/test'
import { CATEGORIES } from '../src/data/categories'
import { lastSeenMap, nextLevel, pickFresh, pickUnit } from '../src/lib/adaptive'
import type { AttemptRecord } from '../src/lib/history'
import { isReviewAt, newTodayState, recordAnswer, reviewAdvice, serveNext, type TodayState } from '../src/lib/today'
import type { Field, Question } from '../src/lib/types'
import { answer, choiceButtons, expect, openField, progress, storedAttempts, test } from './fixtures'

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

const QUESTIONS_DIR = fileURLToPath(new URL('../src/data/questions/', import.meta.url))
const available = (f: Field, c: string) => existsSync(`${QUESTIONS_DIR}${f}/${c}.json`)
const pools: Partial<Record<Field, Question[]>> = {}
for (const c of CATEGORIES) if (available(c.field, c.id)) (pools[c.field] ??= []).push(...(JSON.parse(readFileSync(`${QUESTIONS_DIR}${c.field}/${c.id}.json`, 'utf8')) as Question[]))

/** 今日のテストを最後まで解く（correct の割合で正解する）。出した問題の並びを返す */
function runToday(s: TodayState, attempts: AttemptRecord[] = [], correctRate = 0.6) {
  const shown: { q: Question; slot: TodayState['slots'][number]; review: boolean }[] = []
  for (;;) {
    const r = serveNext(s, pools, attempts)
    if (!r) break
    s = r.state
    shown.push({ q: r.question, slot: s.slots[s.items.length], review: isReviewAt(s, s.items.length, r.question.id) })
    s = recordAnswer(s, r.question, Math.random() < correctRate ? r.question.answer : (r.question.answer + 1) % r.question.choices.length, 1000)
    if (s.items.length >= s.slots.length) break
  }
  return { state: s, shown }
}

base('今日のテストの段取り：組問が来ても、単元ごとの問題数は段取りどおり（ほかの単元の枠を上書きしない）。毎回ちょうど決めた問題数・言語が先', () => {
  for (const fields of [['gengo', 'higengo'], ['gengo', 'higengo', 'english', 'kozo']] as Field[][]) {
    for (let run = 0; run < 150; run++) {
      const { state, shown } = runToday(newTodayState({ count: 30, fields, calculator: false }, [], available))
      expect(shown).toHaveLength(30)
      for (const { q, slot } of shown) {
        expect(q.field).toBe(slot.field)
        if ('category' in slot) expect(q.category).toBe(slot.category)
      }
      // 言語 → 非言語 → 英語 → 構造的把握 の順に並ぶ
      const order = shown.map(({ q }) => ['gengo', 'higengo', 'english', 'kozo'].indexOf(q.field))
      expect([...order].sort((a, b) => a - b)).toEqual(order)
      expect(new Set(state.served).size).toBe(30)
    }
  }
})

base('今日のテストの復習：前にまちがえた問題そのものだけを「解き直し」として出す（データから消えた問題の代わりの問題には付けない）', () => {
  const at = '2026-01-01T00:00:00Z'
  const attempts: AttemptRecord[] = [
    { id: 'gg-nigo-999', correct: false, timeMs: 1, at, mode: 'practice', selected: 0 },
    { id: 'gg-nigo-001', correct: false, timeMs: 1, at, mode: 'practice', selected: 0 },
  ]
  for (let run = 0; run < 30; run++) {
    const { shown } = runToday(newTodayState({ count: 30, fields: ['gengo', 'higengo'], calculator: false }, attempts, available), attempts)
    for (const { q, review } of shown) expect(review).toBe(q.id === 'gg-nigo-001')
  }
})

base('復習すべき単元：まちがえた数が多い単元が上（1問だけのまちがいより、何問もまちがえた単元を先に）', () => {
  const at = '2026-01-01T00:00:00Z'
  const items = [
    { id: 'gg-nigo-001', correct: false },
    { id: 'hg-bunkatsu-001', correct: false }, { id: 'hg-bunkatsu-002', correct: false },
    ...[1, 2, 3, 4, 5, 6].map((n) => ({ id: `gg-narabekae-00${n}`, correct: n <= 2 })),
  ]
  const attempts = items.map((it) => ({ ...it, timeMs: 1, at, mode: 'today' as const, selected: 0 }))
  const { review } = reviewAdvice(items, attempts, ['gengo', 'higengo'])
  expect(review.map((r) => r.category)).toEqual(['narabekae', 'bunkatsu', 'nigo'])
})

test('今日のテスト：言語から始まり、解いている間は正誤・解説・難しさを出さず、途中で再読み込みしても続きから解ける。終わると答え合わせと復習すべき単元が出る', async ({ page }) => {
  test.slow()
  await page.goto('today')
  await expect(page.getByRole('heading', { level: 1, name: '今日のテスト' })).toBeVisible()
  await page.getByRole('button', { name: '10問', exact: true }).click()
  await page.getByRole('button', { name: /今日の10問を始める/ }).click()

  await expect(progress(page, '1/10')).toBeVisible()
  // 本番と同じく言語が先
  await expect(page.getByTestId('today-field')).toHaveText('言語')

  for (let i = 1; i <= 10; i++) {
    await expect(progress(page, `${i}/10`)).toBeVisible()
    if (i === 4) {
      // 解く前に再読み込みしても、同じ問題から続きを解ける
      const stem = await page.locator('main').innerText()
      await page.reload()
      await expect(progress(page, '4/10')).toBeVisible()
      expect(await page.locator('main').innerText()).toBe(stem)
    }
    const submit = page.getByRole('button', { name: i === 10 ? '解答して結果を見る' : '解答して次へ' })
    await expect(submit).toBeDisabled()
    // 選び直せる（選んだだけでは採点しない）
    await choiceButtons(page).nth(1).click()
    await choiceButtons(page).nth(0).click()
    await expect(submit).toBeEnabled()
    // 解いている間は、正誤・解説・問題の難しさ・正解した数を出さない
    await expect(page.getByText(/^(正解！|不正解)/)).toHaveCount(0)
    await expect(page.getByRole('heading', { name: '解説' })).toHaveCount(0)
    await expect(page.locator('[title="この問題の難しさ"]')).toHaveCount(0)
    await expect(page.getByText(/次の難しさ/)).toHaveCount(0)
    await submit.click()
  }

  await expect(page.getByText(/10問中 \d+問正解/)).toBeVisible()
  await expect(page.getByRole('heading', { name: '復習すべき単元' })).toBeVisible()
  const attempts = (await storedAttempts(page)).filter((a) => (a.mode as string) === 'today')
  expect(attempts).toHaveLength(10)
  expect(attempts.every((a) => a.selected === 0)).toBe(true)
  const correct = attempts.filter((a) => a.correct).length
  await expect(page.getByText(`10問中 ${correct}問正解`)).toBeVisible()

  // 答え合わせ：1問1行で正誤が出て、開くと解説が読める。難しさの移り変わりも出る
  const rows = page.locator('section', { has: page.getByRole('heading', { name: '解答の振り返り' }) }).locator(':scope > ul > li')
  await expect(rows).toHaveCount(10)
  await expect(rows.getByText('正解', { exact: true })).toHaveCount(correct)
  await rows.first().getByRole('button').first().click()
  await expect(rows.first().getByRole('heading', { name: '解説' })).toBeVisible()
  await expect(page.getByRole('heading', { name: '難しさの移り変わり' })).toBeVisible()
  await expect(page.locator('li[aria-label*="問目 難易度"]')).toHaveCount(10)
  // どの幅でも縦1列で、横スクロールが出ない
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)

  // 結果は今日のうちはそのまま見られ、ホームにも出る
  await page.reload()
  await expect(page.getByRole('heading', { name: '復習すべき単元' })).toBeVisible()
  await expect(rows).toHaveCount(10)
  await page.goto('./')
  await expect(page.getByText(/今日は 10問・正答率/)).toBeVisible()

  // もう1セット
  await page.goto('today')
  await page.getByRole('button', { name: /もう1セット解く/ }).click()
  await expect(progress(page, '1/10')).toBeVisible()
})

test('今日のテスト：途中で新しい版が届いたら、次の問題へ進むときに読み込み直して取り込み、解答は消えずに次の問題から続く', async ({ page }) => {
  test.slow()
  await page.goto('today')
  await page.getByRole('button', { name: '10問', exact: true }).click()
  await page.getByRole('button', { name: /今日の10問を始める/ }).click()
  await expect(progress(page, '1/10')).toBeVisible()

  // 1問目を解いている間に、新しい版が有効になる（Service Worker の更新と同じ知らせ。src/pwa.ts の NEED_RELOAD_EVENT）
  await page.evaluate(() => { (window as unknown as { marker: number }).marker = 1 })
  await page.evaluate(() => window.dispatchEvent(new Event('kj17:need-reload')))
  // 解答の途中では読み込み直さない（新しい版が有効になっても、この問題はそのまま）
  await page.waitForTimeout(500)
  expect(await page.evaluate(() => (window as unknown as { marker?: number }).marker)).toBe(1)
  await expect(progress(page, '1/10')).toBeVisible()

  // 「解答して次へ」で読み込み直し、2問目から続く。1問目の解答は残る
  await choiceButtons(page).first().click()
  await page.getByRole('button', { name: '解答して次へ' }).click()
  await expect(progress(page, '2/10')).toBeVisible()
  await page.waitForFunction(() => (window as unknown as { marker?: number }).marker === undefined, null, { timeout: 10_000 })
  await expect(progress(page, '2/10')).toBeVisible()
  expect((await storedAttempts(page)).filter((a) => (a.mode as string) === 'today')).toHaveLength(1)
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
