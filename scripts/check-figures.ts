/**
 * 解説の図を、実際の画面（スマホ 390px・パソコン 1440px）に出して崩れを調べる（npm run check:figures）。
 * 先に npm run build しておく。ここで vite preview を立てて、図のある問題を ?ids= でまとめて開き、1問ずつ解答して解説の図を見る。
 *  - ページが横にはみ出さない
 *  - 表・樹形図・勝敗表が図の幅に収まる（図の中で横スクロールにならない）
 *  - 文字が図の外に出ない
 *  - 線分図の細い区切りの中で、文字が3行以上に折り返さない
 * 入門編も、図のある章を開き、「考え方」のタブは例題をすべて解いて解き方の図を出してから、「★1〜★3 の解き方」のタブはそのまま、同じように調べる。
 * 引数に問題 id かカテゴリ（例：hg-suiron-015、suiron）を渡すと、それだけを調べる。
 * validate の幅の見積もりは目安なので、図を足したり直したりしたらこれで確かめる（CLAUDE.md 4.2）
 */
import { spawn } from 'node:child_process'
import { chromium } from '@playwright/test'
import { lessonExamples, loadAll, loadTutorials, tutorialExamples } from './lib.ts'

const PORT = 4410
const only = process.argv.slice(2)
const ids = loadAll()
  .flatMap((file) => file.questions)
  .filter((q) => q.figures?.length && (only.length === 0 || only.some((o) => q.id === o || q.category === o)))
  .map((q) => q.id)
const chapters = loadTutorials()
  .filter((t) => (only.length === 0 || only.includes(t.category)) &&
    (t.tutorial.lessons.some((l) => l.figures?.length) || tutorialExamples(t.tutorial).some((e) => e.figures?.length)))
  .map((t) => ({ path: `learn/${t.field}/${t.category}`, examples: lessonExamples(t.tutorial).length, levels: !!t.tutorial.levels }))
console.log(`図のある問題 ${ids.length}問と入門編 ${chapters.length}章を、390px と 1440px で調べます`)

const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' })
const base = `http://localhost:${PORT}`
for (let i = 0; ; i++) {
  try {
    if ((await fetch(base)).ok) break
  } catch { /* 立ち上がるまで待つ */ }
  if (i > 50) throw new Error('vite preview が立ち上がりません（先に npm run build してください）')
  await new Promise((r) => setTimeout(r, 200))
}

/** 画面の中で実行する検査（ブラウザの型を scripts に持ち込まないよう、文字列で渡す。share/generate.ts と同じ） */
const FIND_ISSUES = `(() => {
  const issues = []
  if (document.documentElement.scrollWidth > window.innerWidth + 1) issues.push('ページが横にはみ出す（' + document.documentElement.scrollWidth + 'px）')
  for (const fig of document.querySelectorAll('figure')) {
    const box = fig.getBoundingClientRect()
    for (const el of fig.querySelectorAll('.overflow-x-auto')) {
      if (el.scrollWidth > el.clientWidth + 1) issues.push('図が幅に収まらない（' + el.scrollWidth + '/' + el.clientWidth + 'px）')
    }
    for (const el of fig.querySelectorAll('svg text, span, td, th')) {
      const text = (el.textContent || '').trim()
      if (!text || el.children.length) continue
      const r = el.getBoundingClientRect()
      if (r.width && (r.right > box.right + 2 || r.left < box.left - 2)) {
        issues.push('文字が図の外に出る：「' + text.slice(0, 12) + '」')
        break
      }
    }
    for (const el of fig.querySelectorAll('div.flex.overflow-hidden > div span.min-w-0')) {
      const lineHeight = parseFloat(getComputedStyle(el).lineHeight) || 16
      if (el.getBoundingClientRect().height > lineHeight * 2.5) issues.push('線分図の区切りで文字が3行以上に折り返す：「' + (el.textContent || '').slice(0, 12) + '」')
    }
  }
  return [...new Set(issues)]
})()`

const problems: string[] = []
const browser = await chromium.launch()
try {
  for (const [width, height] of [[390, 844], [1440, 900]]) {
    // Service Worker を止めて、いまの dist をそのまま見る
    const ctx = await browser.newContext({ viewport: { width, height }, serviceWorkers: 'block' })
    const page = await ctx.newPage()
    page.on('pageerror', (e) => problems.push(`${width}px：ページの例外 ${e.message}`))
    for (let i = 0; i < ids.length; i += 50) {
      const chunk = ids.slice(i, i + 50)
      await page.goto(`${base}/quiz?ids=${chunk.join(',')}`)
      for (const id of chunk) {
        await page.locator('main ul > li > button').first().click()
        await page.locator('section', { hasText: '解説' }).first().waitFor()
        const found = await page.evaluate<string[]>(FIND_ISSUES)
        for (const issue of found) problems.push(`${id}（${width}px）：${issue}`)
        await page.getByRole('button', { name: /次の問題へ|結果を見る/ }).click()
      }
    }
    // 入門編：例題を上から1問ずつ解いて（解き方の図が出る）、章の全部の図を調べる
    for (const ch of chapters) {
      await page.goto(`${base}/${ch.path}`)
      await page.getByRole('heading', { level: 1 }).waitFor()
      for (let n = 0; n < ch.examples; n++) {
        const choice = page.locator('main ul > li > button:not([disabled])').first()
        if (!(await choice.count())) break
        await choice.click()
      }
      const solved = await page.getByText('手順 1', { exact: true }).count()
      if (solved !== ch.examples) problems.push(`${ch.path}（${width}px）：例題 ${ch.examples}問のうち ${solved}問しか解き方を出せない`)
      for (const issue of await page.evaluate<string[]>(FIND_ISSUES)) problems.push(`${ch.path}（${width}px）：${issue}`)
      if (!ch.levels) continue
      // ★1〜★3 の解き方のタブ（解き方の図は、選ばなくても出ている）
      await page.goto(`${base}/${ch.path}?tab=levels`)
      await page.getByTestId('level-3').waitFor()
      for (const issue of await page.evaluate<string[]>(FIND_ISSUES)) problems.push(`${ch.path}?tab=levels（${width}px）：${issue}`)
    }
    await ctx.close()
  }
} finally {
  await browser.close()
  server.kill()
}

if (problems.length) {
  console.error(problems.join('\n'))
  console.error(`\ncheck-figures 失敗：${problems.length}件`)
  process.exit(1)
}
console.log(`check-figures OK（${ids.length}問と入門編 ${chapters.length}章の図・390px と 1440px）`)
