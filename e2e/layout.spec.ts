import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import type { Locator, Page } from '@playwright/test'
import type { Question } from '../src/lib/types'
import { answer, choiceButtons, expect, openField, test } from './fixtures'

/**
 * 画面の幅に合わせたレイアウト。スマホ（phone プロジェクト・390px）でも広い画面（desktop プロジェクト・1440×900）でも、
 * 画面を左右の列に分けず、上から下への縦1列に並べる（問題集と同じく、本文 → 設問 → 選択肢のバー → 解説のタブ）。
 * 広い画面では幅を広く使うが、並び方は同じ。同じテストを両方のプロジェクトで流して確かめる。
 */

const QUESTIONS_DIR = fileURLToPath(new URL('../src/data/questions/', import.meta.url))

function questionsOf(field: string, category: string): Question[] {
  return JSON.parse(readFileSync(`${QUESTIONS_DIR}${field}/${category}.json`, 'utf8')) as Question[]
}

/** 本文（passage）のある問題の ID（同じ組問から2問） */
function passageIds(field: string, category: string): string[] {
  const qs = questionsOf(field, category).filter((q) => q.passage)
  return qs.filter((q) => q.groupId === qs[0].groupId).slice(0, 2).map((q) => q.id)
}

/** 本文の無い問題の ID */
function plainIds(field: string, category: string, n = 2): string[] {
  return questionsOf(field, category).filter((q) => !q.passage).slice(0, n).map((q) => q.id)
}

const isWide = (page: Page) => (page.viewportSize()?.width ?? 0) >= 1024

async function box(locator: Locator) {
  const b = await locator.boundingBox()
  expect(b, 'bounding box').toBeTruthy()
  return b!
}

/** 縦に並んでいる：a が b の上にある */
async function expectStacked(upper: Locator, lower: Locator) {
  const a = await box(upper)
  const b = await box(lower)
  expect(a.y + a.height, '上の要素の下端 ≦ 下の要素の上端').toBeLessThanOrEqual(b.y)
}

/** 同じ列にある：左端がそろい（横に並べていない）、互いに横にずれていない */
async function expectSameColumn(a: Locator, b: Locator) {
  const x = await box(a)
  const y = await box(b)
  expect(Math.abs(x.x - y.x), '左端がそろう（左右の列に分けない）').toBeLessThanOrEqual(2)
}

async function expectNoHorizontalScroll(page: Page, label: string) {
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth }))
  expect(scrollWidth, `${label}：横スクロールが出ない`).toBeLessThanOrEqual(innerWidth)
}

test('ホーム：広い画面ではメインを 1000px より広く使い、4つの分野は横長のバーを縦に積む（スマホも同じ並び）', async ({ page }) => {
  await page.goto('./')
  const cards = page.locator('main a[href*="/field/"]')
  await expect(cards).toHaveCount(4)
  const main = await box(page.locator('main'))
  const boxes = await Promise.all([0, 1, 2, 3].map((i) => box(cards.nth(i))))
  for (let i = 1; i < 4; i++) {
    expect(boxes[i].y, '分野のバーが縦に並ぶ').toBeGreaterThanOrEqual(boxes[i - 1].y + boxes[i - 1].height)
    expect(Math.abs(boxes[i].x - boxes[0].x), '分野のバーの左端がそろう').toBeLessThanOrEqual(1)
  }
  // 模試・復習・学習記録も横に並べない
  const modes = [page.locator('main a[href$="/mock"]').first(), page.locator('main a[href$="/history"]').last()]
  await expectStacked(modes[0], modes[1])

  if (isWide(page)) {
    expect(main.width, 'メインの幅').toBeGreaterThan(1000)
    await expect(page.getByRole('heading', { level: 1, name: 'SPI練習ドリル' })).toBeVisible()
    expect(boxes[0].width, '分野のバーは一覧の幅いっぱい').toBeGreaterThan(1000)
  } else {
    expect(main.width).toBeLessThanOrEqual(page.viewportSize()!.width)
    await expect(page.getByRole('heading', { level: 1, name: '分野を選んで練習' })).toBeVisible()
  }
  await expectNoHorizontalScroll(page, 'ホーム')
})

test('分野選択：どの幅でも出題の設定はカテゴリの下に続き、設定の中も上から下に並ぶ。広い画面のカテゴリは同じ高さの横長のバー', async ({ page }) => {
  await openField(page, 'higengo')
  const categories = page.locator('main ul > li > button')
  const difficulty = page.getByRole('heading', { name: '難易度' })
  const count = page.getByRole('heading', { name: '出題数' })
  const calculator = page.getByText('電卓を使う', { exact: true })
  await expectStacked(categories.last(), difficulty)
  await expectStacked(difficulty, count)
  await expectStacked(count, calculator)
  await expectSameColumn(difficulty, count)
  if (isWide(page)) {
    const n = await categories.count()
    const boxes = await Promise.all(Array.from({ length: n }, (_, i) => box(categories.nth(i))))
    const main = await box(page.locator('main ul').first())
    for (const b of boxes) {
      expect(Math.abs(b.height - boxes[0].height), 'カテゴリのバーはどれも同じ高さ').toBeLessThanOrEqual(1)
      expect(b.width, 'カテゴリのバーは一覧の幅いっぱい').toBeGreaterThanOrEqual(main.width - 1)
    }
    // 出題の設定はカテゴリの下でも、開始ボタンは画面の下に固定されていつでも押せる
    await expect(page.getByRole('button', { name: /問を解く|カテゴリを選んでください/ })).toBeInViewport()
  }
  await expectNoHorizontalScroll(page, '分野選択')
})

for (const [field, category] of [['gengo', 'chobun'], ['higengo', 'hyo']] as const) {
  test(`本文のある問題（${field}/${category}）：どの幅でも本文 → 設問 → 選択肢と縦に並び、解説はタブで切り替える`, async ({ page }) => {
    const ids = passageIds(field, category)
    await page.goto(`quiz?ids=${ids.join(',')}`)
    const passage = page.getByRole('region', { name: '本文' })
    const choices = choiceButtons(page)
    await expect(choices.first()).toBeVisible()
    await expect(passage).toBeVisible()

    // 本文の下に設問、その下に選択肢（左右には並べない）
    const stemText = questionsOf(field, category).find((q) => q.id === ids[0])!.stem.split('\n')[0].slice(0, 12)
    const stem = page.locator('main').getByText(stemText).first()
    await expectStacked(passage, stem)
    await expectStacked(stem, choices.first())
    await expectSameColumn(passage, choices.first())
    if (isWide(page)) {
      const p = await box(passage)
      const c = await box(choices.first())
      expect(Math.abs(p.width - c.width), '本文と選択肢は同じ幅').toBeLessThanOrEqual(2)
      expect(c.width, '広い画面では選択肢のバーを広くとる').toBeGreaterThan(800)
    }

    // 解答後は選択肢の場所が「解説／選択肢」のタブになり、解説が開く（選択肢の下に積まないのでスクロールが少ない）
    await answer(page, 0)
    const verdict = page.getByText(/^(正解！|不正解)/)
    const explanationTab = page.getByRole('tab', { name: '解説' })
    await expect(explanationTab).toHaveAttribute('aria-selected', 'true')
    await expect(choices).toHaveCount(0)
    await expectStacked(passage, explanationTab)
    await expectStacked(explanationTab, verdict)
    await expectSameColumn(passage, verdict)
    // 選択肢のタブに切り替えると、正誤の印つきの選択肢が同じ場所に出る
    await page.getByRole('tab', { name: '選択肢' }).click()
    await expect(choices.first()).toBeDisabled()
    await expect(verdict).toHaveCount(0)
    await expect(page.getByRole('button', { name: '次の問題へ' })).toBeVisible()
    await expectNoHorizontalScroll(page, `${field}/${category}`)
  })
}

test('長い本文：どの幅でも本文は枠の中でスクロールさせずに全文を見せ、たたむと設問・選択肢が上がる', async ({ page }) => {
  await page.goto(`quiz?ids=${passageIds('english', 'chobun').join(',')}`)
  const passage = page.getByRole('region', { name: '本文' })
  await expect(passage).toBeVisible()
  const sizes = await passage.evaluate((el) => ({ scroll: el.scrollHeight, client: el.clientHeight, overflow: getComputedStyle(el).overflowY }))
  expect(sizes.overflow).toBe('visible')
  expect(sizes.scroll, '本文の枠は全文の高さ').toBeLessThanOrEqual(sizes.client + 1)
  await expectStacked(passage, choiceButtons(page).first())

  const before = await box(choiceButtons(page).first())
  await page.getByRole('button', { name: '本文をたたむ' }).click()
  const after = await box(choiceButtons(page).first())
  expect(after.y, 'たたむと選択肢が上がる').toBeLessThan(before.y - 100)
  await page.getByRole('button', { name: '本文をひらく' }).click()
  await expect(page.getByRole('button', { name: '本文をたたむ' })).toBeVisible()
})

test('英語の長文：本文は両端揃え（英語の単語の途中で改行してすき間を広げすぎない）。日本語の長文はそのまま', async ({ page }) => {
  const style = () => page.getByRole('region', { name: '本文' }).evaluate((el) => {
    const p = el.querySelector('p')!
    const s = getComputedStyle(p)
    return { align: s.textAlign, hyphens: s.hyphens || s.getPropertyValue('-webkit-hyphens'), lang: el.closest('[lang]')?.getAttribute('lang') }
  })
  // 空欄「( A )」のある本文：空欄は行の終わりで「( A」と「)」に割れない
  const blank = questionsOf('english', 'chobun').find((q) => q.passage?.includes('( A )'))!
  await page.goto(`quiz?ids=${blank.id}`)
  expect(await style()).toEqual({ align: 'justify', hyphens: 'auto', lang: 'en' })
  const a = page.getByRole('region', { name: '本文' }).getByText('( A )', { exact: true })
  expect(await a.evaluate((el) => getComputedStyle(el).whiteSpace)).toBe('nowrap')
  await expectNoHorizontalScroll(page, '英語の長文')

  await page.goto(`quiz?ids=${passageIds('gengo', 'chobun')[0]}`)
  expect((await style()).align).not.toBe('justify')
})

test('本文の無い問題：どの幅でも設問の下に選択肢、解答後は同じ場所に解説のタブが開き、解説の頭が画面に入る', async ({ page }) => {
  const ids = plainIds('higengo', 'wariai')
  await page.goto(`quiz?ids=${ids.join(',')}`)
  const choices = choiceButtons(page)
  await expect(choices.first()).toBeVisible()
  const stemText = questionsOf('higengo', 'wariai').find((q) => q.id === ids[0])!.stem.split('\n')[0].slice(0, 12)
  const stem = page.locator('main').getByText(stemText).first()
  await expectStacked(stem, choices.first())
  await expectSameColumn(stem, choices.first())
  if (isWide(page)) {
    // 広い画面では読みやすい幅の1列を中央に置く（左右に空きはあっても、列は分けない）
    const c = await box(choices.first())
    expect(c.width).toBeGreaterThan(800)
    const center = c.x + c.width / 2
    expect(Math.abs(center - page.viewportSize()!.width / 2), '列が中央にある').toBeLessThan(40)
  }

  await answer(page, 0)
  const verdict = page.getByText(/^(正解！|不正解)/)
  await expect(page.getByRole('tab', { name: '解説' })).toHaveAttribute('aria-selected', 'true')
  await expect(choices).toHaveCount(0)
  await expect(verdict).toBeInViewport()
  await expectStacked(stem, verdict)
  await expectSameColumn(stem, verdict)
  await expect(page.getByRole('button', { name: '次の問題へ' })).toBeVisible()
})

test('電卓：広い画面では選択肢の下に置いて問題文・選択肢に重ならず、スマホでは右下に浮かせる', async ({ page }) => {
  await page.goto(`quiz?ids=${plainIds('higengo', 'sonneki').join(',')}&calc=1`)
  await expect(choiceButtons(page).first()).toBeVisible()
  await page.getByRole('button', { name: '電卓を開く' }).click()
  const calc = page.getByRole('group', { name: '電卓' })
  await expect(calc).toBeVisible()
  // 表示されている電卓は1つだけ（幅に合わせて、浮かせる形と列に置く形のどちらか一方）
  await expect(calc).toHaveCount(1)
  const position = await calc.evaluate((el) => getComputedStyle(el).position)

  if (isWide(page)) {
    expect(position, '列の中に置く').not.toBe('fixed')
    // 選択肢の右ではなく、選択肢の下
    await expectStacked(choiceButtons(page).last(), calc)
    const c = await box(calc)
    const targets = [page.locator('main').getByText(/。/).first(), ...(await choiceButtons(page).all())]
    for (const t of targets) {
      const b = await box(t)
      const overlap = c.x < b.x + b.width && b.x < c.x + c.width && c.y < b.y + b.height && b.y < c.y + c.height
      expect(overlap, '電卓が問題文・選択肢に重ならない').toBe(false)
    }
    await expect(calc).toBeInViewport()
  } else {
    expect(position).toBe('fixed')
  }

  // どちらの形でも計算できる
  for (const key of ['1', '2', '×', '3', '=']) await calc.getByRole('button', { name: key, exact: true }).click()
  await expect(calc.getByText('36', { exact: true })).toBeVisible()
  // 解答しても計算の途中の値は残る
  await answer(page, 0)
  await expect(page.getByRole('group', { name: '電卓' }).getByText('36', { exact: true })).toBeVisible()
})

test('学習記録・模試：どの幅でも上から下に並べ（左右の列に分けない）、横スクロールが出ない', async ({ page }) => {
  await page.goto('history')
  await expect(page.getByRole('heading', { level: 1, name: '学習記録' })).toBeVisible()
  const stats = page.getByText('解答数', { exact: true })
  const review = page.getByRole('heading', { name: '間違えた問題の復習' })
  const byCategory = page.getByRole('heading', { name: 'カテゴリ別の正答率' })
  const transfer = page.getByRole('heading', { name: /記録の移行/ })
  await expectStacked(stats, review)
  await expectStacked(review, byCategory)
  await expectStacked(byCategory, transfer)
  await expectSameColumn(review, transfer)
  await expectNoHorizontalScroll(page, '学習記録')

  await page.goto('mock')
  await expect(page.getByRole('heading', { level: 1, name: '模試モード' })).toBeVisible()
  const preset = page.getByRole('button', { name: /^能力検査/ })
  const start = page.getByRole('button', { name: '模試を始める' })
  // どの幅でも、模試の設定と開始ボタンは検査の種類の下に続き、設定の中も上から下に並ぶ
  await expectStacked(page.getByRole('button', { name: /^構造的把握/ }), page.getByRole('heading', { name: '問題数' }))
  await expectStacked(page.getByRole('heading', { name: '問題数' }), page.getByRole('heading', { name: '制限時間' }))
  await expectStacked(page.getByRole('heading', { name: '制限時間' }), start)
  await expectStacked(preset, start)
  await expectNoHorizontalScroll(page, '模試')
})

test('入門編：どの幅でも説明 → 例題の設問 → 選択肢と縦に並ぶ（左右に分けない）', async ({ page }) => {
  await page.goto('learn/higengo/wariai')
  // 最初の「考え方」の見出し（「本番ではこう出る」は枠の中なので、列の左端の比べには使わない）
  const lesson = page.locator('#lesson-0')
  const example = page.locator('main').getByText('例題 1', { exact: true })
  const firstChoice = page.getByRole('button', { name: /^A：/ }).first()
  await expect(firstChoice).toBeVisible()
  const card = example.locator('xpath=ancestor::div[contains(@class,"rounded-2xl")][1]')
  await expectStacked(lesson, example)
  await expectStacked(example, firstChoice)
  // 例題の枠は説明と同じ列（説明の横には置かない）
  await expectSameColumn(lesson, card)
  if (isWide(page)) {
    const c = await box(firstChoice)
    expect(c.width, '広い画面では選択肢のバーを広くとる').toBeGreaterThan(700)
  }
  await expectNoHorizontalScroll(page, '入門編')
})
