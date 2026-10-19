import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { CATEGORIES } from '../src/data/categories'
import type { Tutorial } from '../src/lib/types'
import { choiceButtons, expect, test } from './fixtures'

/**
 * 入門編（/learn）：章（カテゴリ）ごとの考え方を、例題を解きながら読む。
 * 例題は練習と同じ問題の表示で解き、選ぶと「解説／選択肢」のタブで手順つきの解き方が出る。学習記録には残さない
 */

const TUTORIALS_DIR = fileURLToPath(new URL('../src/data/tutorials/', import.meta.url))
const tutorialOf = (field: string, category: string) => JSON.parse(readFileSync(`${TUTORIALS_DIR}${field}/${category}.json`, 'utf8')) as Tutorial

test('入門編：ホームから一覧を開くと、すべての章（カテゴリ）に入門編がある', async ({ page }) => {
  await page.goto('./')
  await page.getByRole('link', { name: /はじめての人は入門編から/ }).click()
  await expect(page.getByRole('heading', { level: 1, name: '入門編' })).toBeVisible()
  for (const c of CATEGORIES) expect(existsSync(`${TUTORIALS_DIR}${c.field}/${c.id}.json`), `${c.field}/${c.id} の入門編`).toBe(true)
  await expect(page.locator('main a[href*="/learn/"]')).toHaveCount(CATEGORIES.length)
  await expect(page.getByText('準備中')).toHaveCount(0)
})

test('入門編：例題を解くと手順つきの解き方がタブで出て、もう一度解ける。学習記録には残らない', async ({ page }) => {
  const t = tutorialOf('higengo', 'wariai')
  const ex = t.lessons.find((l) => l.example)!.example!
  await page.goto('learn/higengo/wariai')
  await expect(page.getByRole('heading', { level: 1, name: '割合と比の考え方' })).toBeVisible()
  await expect(page.getByText('ひとことで言うと')).toBeVisible()
  for (const l of t.lessons) await expect(page.getByRole('heading', { level: 2, name: l.title })).toBeVisible()

  // 最初の例題：正答を選ぶ
  const first = page.locator('main').getByText('例題 1', { exact: true }).locator('xpath=ancestor::div[contains(@class,"rounded-2xl")][1]')
  await first.getByRole('button', { name: new RegExp(`^${'ABCDEFGHIJ'[ex.answer]}：`) }).click()
  await expect(first.getByRole('tab', { name: '解説' })).toHaveAttribute('aria-selected', 'true')
  await expect(first.getByText('正解！')).toBeVisible()
  for (let i = 1; i <= ex.steps.length; i++) await expect(first.getByText(`手順 ${i}`, { exact: true })).toBeVisible()
  // 選択肢のタブで正誤の印つきの選択肢に戻れる
  await first.getByRole('tab', { name: '選択肢' }).click()
  await expect(first.locator('ul > li > button').first()).toBeDisabled()
  // もう一度解く → 選択肢が押せる状態に戻る
  await first.getByRole('button', { name: 'もう一度解く' }).click()
  await expect(first.locator('ul > li > button').first()).toBeEnabled()
  await expect(first.getByRole('tab')).toHaveCount(0)

  const attempts = await page.evaluate(() => JSON.parse(localStorage.getItem('spi.history.v1') ?? '{"attempts":[]}').attempts.length)
  expect(attempts, '例題は学習記録に残さない').toBe(0)

  // 読み終えたら、その章のやさしい問題を解ける
  await page.getByRole('link', { name: /やさしい問題を5問解く/ }).click()
  await expect(choiceButtons(page).first()).toBeVisible()
  await expect(page.locator('main').getByText('割合と比').first()).toBeVisible()
})

test('入門編：全部の章に「★1〜★3 の解き方」のタブがあり、段階ごとの特徴 → 問題（選択肢は短いタイルを2つずつ。選ぶと正誤がわかる）→ すぐ下に解き方（はじめから出ている）→ その難易度の5問練習 と並ぶ', async ({ page }) => {
  test.slow()
  for (const c of CATEGORIES) {
    const t = tutorialOf(c.field, c.id)
    expect(t.levels?.map((l) => l.level), `${c.field}/${c.id} の ★1〜★3`).toEqual([1, 2, 3])
    await page.goto(`learn/${c.field}/${c.id}`)
    // はじめは「考え方」のタブ。★1〜★3 は別のタブにあるので、考え方のページは長くならない
    await expect(page.getByRole('tab', { name: '考え方' })).toHaveAttribute('aria-selected', 'true')
    await expect(page.getByTestId('level-1')).toHaveCount(0)
    await page.getByRole('tab', { name: '★1〜★3 の解き方' }).click()
    await expect(page).toHaveURL(/[?&]tab=levels/)
    await expect(page.getByRole('heading', { level: 2, name: '★1〜★3 の解き方' })).toBeVisible()
    await expect(page.locator('#lesson-0')).toHaveCount(0)
    // 説明や about に Markdown の記号（**）がそのまま出ていない
    expect(await page.getByRole('tabpanel').innerText()).not.toContain('**')
    for (const lv of t.levels!) {
      const block = page.getByTestId(`level-${lv.level}`)
      await expect(block.getByText(`★${lv.level} の例題`, { exact: true })).toBeVisible()
      // 手順つきの解き方は、選ぶ前からすぐ下に出ている（考え方の伝授）
      for (let i = 1; i <= lv.example.steps.length; i++) await expect(block.getByText(`手順 ${i}`, { exact: true })).toBeVisible()
      // 選択肢は選べる。正答は選ぶまで出さない。選ぶと正誤と正答の印が出て、選びなおせる
      const tiles = block.getByRole('list', { name: '選択肢' }).locator(':scope > li > button')
      await expect(tiles).toHaveCount(lv.example.choices.length)
      await expect(block.locator('[data-correct]')).toHaveCount(0)
      await expect(block.getByText('正答', { exact: true })).toHaveCount(0)
      await tiles.nth((lv.example.answer + 1) % lv.example.choices.length).click()
      await expect(block.getByText(`おしい！ 正答は ${'ABCDEFGHIJ'[lv.example.answer]} です`)).toBeVisible()
      await expect(tiles.nth(lv.example.answer)).toHaveAttribute('data-correct', 'true')
      await block.getByRole('button', { name: '選びなおす' }).click()
      await expect(block.locator('[data-correct]')).toHaveCount(0)
      await tiles.nth(lv.example.answer).click()
      await expect(block.getByText('正解！')).toBeVisible()
      // その章・その難易度の練習へ
      const link = block.getByRole('link', { name: `★${lv.level}の問題を5問解く` })
      await expect(link).toHaveAttribute('href', new RegExp(`cats=${c.id}&diff=${lv.level}(&|$)`))
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `${c.field}/${c.id} の横スクロール`).toBe(true)
  }

  // 短い選択肢は、どの幅でも横に2つずつ並ぶ（タイルの上の端がそろい、左右に分かれる）
  await page.goto('learn/higengo/wariai?tab=levels')
  const tiles = page.getByTestId('level-1').getByRole('list', { name: '選択肢' }).locator(':scope > li')
  const [a, b] = [await tiles.nth(0).boundingBox(), await tiles.nth(1).boundingBox()]
  expect(Math.abs(a!.y - b!.y)).toBeLessThan(2)
  expect(b!.x).toBeGreaterThan(a!.x + a!.width - 1)
  // 考え方のタブに戻れる。考え方のタブの終わりからも ★1〜★3 の解き方へ行ける
  await page.getByRole('button', { name: '考え方を読みなおす' }).click()
  await expect(page.locator('#lesson-0')).toBeVisible()
  await page.getByRole('button', { name: '★1〜★3 の解き方を見る' }).click()
  await expect(page.getByTestId('level-1')).toBeVisible()

  // ★2 の練習へ進むと、その章の難易度2の問題だけが出る
  await page.getByTestId('level-2').getByRole('link', { name: '★2の問題を5問解く' }).click()
  await expect(choiceButtons(page).first()).toBeVisible()
  await expect(page).toHaveURL(/diff=2/)
  await expect(page.getByText('難易度 ★★☆')).toBeVisible()
})

test('入門編：分野選択からその分野の章の一覧へ行ける。正答率の低いカテゴリの結果からも入門編へ行ける', async ({ page }) => {
  await page.goto('field/english')
  await page.getByRole('link', { name: /入門編で考え方を読む/ }).click()
  await expect(page).toHaveURL(/\/learn#english$/)
  await expect(page.getByRole('heading', { level: 2, name: /英語/ })).toBeInViewport()

  // 1問だけ解いてわざと間違える → 結果のカテゴリ別の成績に入門編へのリンクが出る
  await page.goto('quiz?ids=hg-wariai-001')
  const q = JSON.parse(readFileSync(fileURLToPath(new URL('../src/data/questions/higengo/wariai.json', import.meta.url)), 'utf8'))[0]
  await page.getByRole('button', { name: new RegExp(`^${'ABCDEFGHIJ'[(q.answer + 1) % q.choices.length]}：`) }).click()
  await page.getByRole('button', { name: '結果を見る' }).click()
  await page.getByRole('link', { name: '入門編で考え方を読む' }).click()
  await expect(page.getByRole('heading', { level: 1, name: '割合と比の考え方' })).toBeVisible()
})
