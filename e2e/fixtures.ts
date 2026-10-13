import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { test as base, expect, type Locator, type Page } from '@playwright/test'
import { CATEGORIES, FIELDS } from '../src/data/categories'
import type { Field } from '../src/lib/types'

export { expect }
export { FIELDS }

/**
 * 共通のテスト。各テストの終わりに、ページの例外と CSP 違反が起きていないことを確かめる
 * （deploy/Caddyfile の CSP は 'self' に閉じているので、違反すると本番だけ壊れる）。
 */
export const test = base.extend<{ pageProblems: string[] }>({
  pageProblems: [
    async ({ page }, use) => {
      const problems: string[] = []
      page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`))
      page.on('console', (m) => {
        if (m.type() === 'error' && /Content Security Policy|Refused to/i.test(m.text())) problems.push(`csp: ${m.text()}`)
      })
      await use(problems)
      expect(problems, 'ページの例外・CSP 違反').toEqual([])
    },
    { auto: true },
  ],
})

const QUESTIONS_DIR = fileURLToPath(new URL('../src/data/questions/', import.meta.url))

/** 問題データ（JSON）のあるカテゴリ。テストはビルドに使ったのと同じ作業ツリーから実行する前提 */
export function categoriesWithData(field: Field) {
  return CATEGORIES.filter((c) => c.field === field && existsSync(`${QUESTIONS_DIR}${field}/${c.id}.json`))
}

export function fieldName(field: Field): string {
  return FIELDS.find((f) => f.id === field)!.name
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** 分野選択画面のカテゴリのボタン（アクセシブルネームはカテゴリ名から始まる） */
export function categoryButton(page: Page, name: string): Locator {
  return page.getByRole('button', { name: new RegExp(`^${escapeRegExp(name)}`) })
}

/**
 * 出題画面・模試の進み具合（「3/10」）。選択肢に「3/10」のような分数があっても取り違えないよう、選択肢の外だけを見る
 */
export function progress(page: Page, text: string | RegExp): Locator {
  const match = typeof text === 'string' ? new RegExp(`^${escapeRegExp(text)}$`) : text
  return page.locator('main span.tabular-nums:not(button *)').filter({ hasText: match })
}

/** 出題画面の選択肢のボタン */
export function choiceButtons(page: Page): Locator {
  return page.locator('main ul > li > button')
}

/** 分野選択画面を開き、カテゴリの読み込みが終わるまで待つ */
export async function openField(page: Page, field: Field) {
  await page.goto(`field/${field}`)
  await expect(page.getByRole('heading', { level: 1, name: `${fieldName(field)}の練習` })).toBeVisible()
  await expect(page.getByText('読み込み中…')).toHaveCount(0)
}

/** 分野選択画面で選んだ条件で練習を始め、1問目が出るまで待つ */
export async function startPractice(page: Page) {
  await page.getByRole('button', { name: /問を解く/ }).click()
  await expect(page).toHaveURL(/\/quiz\?/)
  await expect(choiceButtons(page).first()).toBeVisible()
}

/** いま表示している問題に解答し、即時採点の表示を待つ。正誤を返す */
export async function answer(page: Page, choiceIndex = 0): Promise<boolean> {
  await choiceButtons(page).nth(choiceIndex).click()
  const verdict = page.getByText(/^(正解！|不正解)/)
  await expect(verdict).toBeVisible()
  await expect(page.getByRole('heading', { name: '解説' })).toBeVisible()
  return (await verdict.innerText()).startsWith('正解')
}

/** 採点後に表示される「正答：X」の X を 0 始まりの index にする */
export async function revealedAnswerIndex(page: Page): Promise<number> {
  const text = await page.getByText(/^正答：[A-J]/).innerText()
  return 'ABCDEFGHIJ'.indexOf(text.charAt(3))
}

export interface StoredAttempt {
  id: string
  correct: boolean
  timeMs: number
  at: string
  mode: 'practice' | 'mock' | 'review'
  selected: number | null
}

/** localStorage の学習記録 */
export async function storedAttempts(page: Page): Promise<StoredAttempt[]> {
  return page.evaluate(() => {
    const raw = localStorage.getItem('spi.history.v1')
    return raw ? (JSON.parse(raw).attempts as StoredAttempt[]) : []
  })
}

/** Service Worker がページを制御するまで待つ（初回はまれに制御されないので、そのときは1回だけ読み込み直す） */
export async function waitForServiceWorker(page: Page) {
  await page.evaluate(() =>
    Promise.race([
      navigator.serviceWorker.ready.then(() => true),
      new Promise((_, reject) => setTimeout(() => reject(new Error('Service Worker が 30 秒以内に有効になりません')), 30_000)),
    ]),
  )
  const controlled = () => page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 10_000 })
  try {
    await controlled()
  } catch {
    await page.reload()
    await controlled()
  }
}

/**
 * 機内モードにする。先にブラウザの HTTP キャッシュを消し、以後の読み込みがすべて Service Worker（プリキャッシュ）から
 * 返ることを確かめられるようにする（HTTP キャッシュに残ったファイルで「たまたま動く」のを防ぐ）。
 * 返り値の配列に、Service Worker 以外から返った・失敗した読み込みがたまる。
 */
export async function goOfflineStrict(page: Page, context: import('@playwright/test').BrowserContext): Promise<string[]> {
  const cdp = await context.newCDPSession(page)
  await cdp.send('Network.clearBrowserCache')
  await cdp.detach()
  await context.setOffline(true)
  const leaks: string[] = []
  const watch = (p: Page) => {
    p.on('response', (r) => {
      const u = new URL(r.url())
      if (u.protocol.startsWith('http') && !r.fromServiceWorker()) leaks.push(`SW 以外から: ${u.pathname}${u.search}`)
    })
    p.on('requestfailed', (r) => {
      const u = new URL(r.url())
      // 画面を移ったときに中断された読み込みと、通信できないことを確かめるための読み込みは除く
      if (r.failure()?.errorText === 'net::ERR_ABORTED' || u.pathname.includes('__offline-probe')) return
      leaks.push(`失敗: ${u.pathname}${u.search} (${r.failure()?.errorText})`)
    })
  }
  watch(page)
  context.on('page', watch)
  return leaks
}
