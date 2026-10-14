import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import type { Locator, Page } from '@playwright/test'
import type { Question } from '../src/lib/types'
import { answer, categoriesWithData, categoryButton, choiceButtons, expect, openField, test } from './fixtures'

/**
 * 画面の幅に合わせたレイアウト。スマホ（phone プロジェクト・390px）では縦1列、
 * 広い画面（desktop プロジェクト・1440×900）では幅を広く使い、本文と設問・解説を横に並べる。
 * 同じテストを両方のプロジェクトで流し、幅に応じた並び方を確かめる。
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

/** 横に並んでいる：a が b の左にあり、縦の範囲が重なる */
async function expectSideBySide(left: Locator, right: Locator) {
  const a = await box(left)
  const b = await box(right)
  expect(a.x + a.width, '左の要素の右端 ≦ 右の要素の左端').toBeLessThanOrEqual(b.x)
  expect(a.y < b.y + b.height && b.y < a.y + a.height, '縦の範囲が重なる').toBe(true)
}

/** 右にある：b の左端が a の右端より右（縦の位置は問わない） */
async function expectRightOf(left: Locator, right: Locator) {
  const a = await box(left)
  const b = await box(right)
  expect(a.x + a.width, '左の要素の右端 ≦ 右の要素の左端').toBeLessThanOrEqual(b.x)
}

/** 縦に並んでいる：a が b の上にある */
async function expectStacked(upper: Locator, lower: Locator) {
  const a = await box(upper)
  const b = await box(lower)
  expect(a.y + a.height, '上の要素の下端 ≦ 下の要素の上端').toBeLessThanOrEqual(b.y)
}

async function expectNoHorizontalScroll(page: Page, label: string) {
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth }))
  expect(scrollWidth, `${label}：横スクロールが出ない`).toBeLessThanOrEqual(innerWidth)
}

test('ホーム：広い画面ではメインを 1000px より広く使い、4つの分野が横1列に並ぶ。スマホでは縦に並ぶ', async ({ page }) => {
  await page.goto('./')
  const cards = page.locator('main a[href*="/field/"]')
  await expect(cards).toHaveCount(4)
  const main = await box(page.locator('main'))
  const boxes = await Promise.all([0, 1, 2, 3].map((i) => box(cards.nth(i))))

  if (isWide(page)) {
    expect(main.width, 'メインの幅').toBeGreaterThan(1000)
    await expect(page.getByRole('heading', { level: 1, name: 'SPI練習ドリル' })).toBeVisible()
    for (const b of boxes.slice(1)) expect(Math.abs(b.y - boxes[0].y), '分野のカードが同じ行').toBeLessThan(2)
    expect(boxes[3].x + boxes[3].width - boxes[0].x, '分野のカードの並びの幅').toBeGreaterThan(1000)
  } else {
    expect(main.width).toBeLessThanOrEqual(page.viewportSize()!.width)
    await expect(page.getByRole('heading', { level: 1, name: '分野を選んで練習' })).toBeVisible()
    for (let i = 1; i < 4; i++) expect(boxes[i].y, '分野のカードが縦に並ぶ').toBeGreaterThanOrEqual(boxes[i - 1].y + boxes[i - 1].height)
  }
  await expectNoHorizontalScroll(page, 'ホーム')
})

test('分野選択：どの幅でも出題の設定はカテゴリの下に続き、広い画面のカテゴリは同じ高さの横長のバー', async ({ page }) => {
  await openField(page, 'higengo')
  const categories = page.locator('main ul > li > button')
  const difficulty = page.getByRole('heading', { name: '難易度' })
  await expectStacked(categories.last(), difficulty)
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
  test(`本文のある問題（${field}/${category}）：広い画面では本文と選択肢が横に並び、スマホでは縦に並ぶ`, async ({ page }) => {
    await page.goto(`quiz?ids=${passageIds(field, category).join(',')}`)
    const passage = page.getByRole('region', { name: '本文' })
    const choices = choiceButtons(page)
    await expect(choices.first()).toBeVisible()
    await expect(passage).toBeVisible()

    if (isWide(page)) {
      await expectSideBySide(passage, choices.first())
      await expectSideBySide(passage, choices.last())
    } else {
      await expectStacked(passage, choices.first())
    }

    // 解答後は選択肢の場所が「解説／選択肢」のタブになり、解説が開く（選択肢の下に積まないのでスクロールが少ない）。
    // 広い画面では本文の横、スマホでは本文の下
    await answer(page, 0)
    const verdict = page.getByText(/^(正解！|不正解)/)
    const explanationTab = page.getByRole('tab', { name: '解説' })
    await expect(explanationTab).toHaveAttribute('aria-selected', 'true')
    await expect(choices).toHaveCount(0)
    if (isWide(page)) await expectRightOf(passage, verdict)
    else await expectStacked(passage, verdict)
    await expectStacked(explanationTab, verdict)
    // 選択肢のタブに切り替えると、正誤の印つきの選択肢が同じ場所に出る
    await page.getByRole('tab', { name: '選択肢' }).click()
    await expect(choices.first()).toBeDisabled()
    await expect(verdict).toHaveCount(0)
    await expect(page.getByRole('button', { name: '次の問題へ' })).toBeVisible()
    await expectNoHorizontalScroll(page, `${field}/${category}`)
  })
}

test('長い本文：広い画面では本文の枠が画面に収まり、本文だけをスクロールできる', async ({ page }) => {
  await page.goto(`quiz?ids=${passageIds('english', 'chobun').join(',')}`)
  const passage = page.getByRole('region', { name: '本文' })
  await expect(passage).toBeVisible()
  const sizes = await passage.evaluate((el) => ({ scroll: el.scrollHeight, client: el.clientHeight, overflow: getComputedStyle(el).overflowY }))
  const b = await box(passage)
  if (isWide(page)) {
    expect(b.y + b.height, '本文の枠の下端が画面内').toBeLessThanOrEqual(page.viewportSize()!.height)
    expect(sizes.overflow).toBe('auto')
    expect(sizes.scroll, '本文は枠の中でスクロールする').toBeGreaterThan(sizes.client)
    // 選択肢までページをスクロールしなくても届く
    await expect(choiceButtons(page).last()).toBeInViewport()
    // 解答して解説でページが長くなっても、スクロールしたとき本文は同じ位置に残る
    await answer(page, 0)
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
    await expect(page.getByRole('button', { name: '次の問題へ' })).toBeInViewport()
    const after = await box(passage)
    expect(Math.abs(after.y - b.y), '本文の枠が動かない').toBeLessThan(4)
    expect(after.y + after.height).toBeLessThanOrEqual(page.viewportSize()!.height)
  } else {
    expect(sizes.overflow).toBe('visible')
  }
})

test('本文の無い問題：広い画面では解答後の解説が選択肢の横に出て、スクロールしなくても読める', async ({ page }) => {
  await page.goto(`quiz?ids=${plainIds('higengo', 'wariai').join(',')}`)
  const choices = choiceButtons(page)
  await expect(choices.first()).toBeVisible()
  await answer(page, 0)
  const verdict = page.getByText(/^(正解！|不正解)/)
  const explanation = page.getByRole('heading', { name: '解説' })
  if (isWide(page)) {
    await expectRightOf(choices.first(), verdict)
    await expect(verdict).toBeInViewport()
    await expect(explanation).toBeInViewport()
    await expect(page.getByRole('button', { name: '次の問題へ' })).toBeInViewport()
  } else {
    // スマホでは解説を選択肢の下に積まず、タブで切り替える
    await expect(page.getByRole('tab', { name: '解説' })).toHaveAttribute('aria-selected', 'true')
    await expect(choices).toHaveCount(0)
    await expect(verdict).toBeInViewport()
  }
})

test('電卓：広い画面では列の中に置いて問題文・選択肢に重ならず、スマホでは右下に浮かせる', async ({ page }) => {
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

test('学習記録・模試：広い画面では横に並べ、スマホでは縦に並べる。どの幅でも横スクロールが出ない', async ({ page }) => {
  await page.goto('history')
  await expect(page.getByRole('heading', { level: 1, name: '学習記録' })).toBeVisible()
  const stats = page.getByText('解答数', { exact: true })
  const review = page.getByRole('heading', { name: '間違えた問題の復習' })
  if (isWide(page)) await expectRightOf(stats, review)
  else await expectStacked(stats, review)
  await expectNoHorizontalScroll(page, '学習記録')

  await page.goto('mock')
  await expect(page.getByRole('heading', { level: 1, name: '模試モード' })).toBeVisible()
  const preset = page.getByRole('button', { name: /^能力検査/ })
  const start = page.getByRole('button', { name: '模試を始める' })
  // どの幅でも、模試の設定と開始ボタンは検査の種類の下に続く（横には並べない）
  await expectStacked(page.getByRole('button', { name: /^構造的把握/ }), page.getByRole('heading', { name: '問題数' }))
  await expectStacked(preset, start)
  await expectNoHorizontalScroll(page, '模試')
})
