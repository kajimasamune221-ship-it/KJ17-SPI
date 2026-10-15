/**
 * 非言語の検算をまとめて実行する: npm run verify
 * scripts/verify-<category>.ts をすべて読み込み、各ファイルの v.done() の結果を集計する。
 * 非言語のカテゴリで検算スクリプトが無いもの・未検算の問題があるものは失敗にする。
 * 入門編の例題の検算（scripts/tutorials/verify-<category>.ts）も読み込み、非言語の入門編で検算が無いもの・未検算の例題があるものは失敗にする。
 * 引数でカテゴリを絞れる: npx tsx scripts/verify-all.ts sonneki hayasa
 */
import { existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { categoriesOf } from '../src/data/categories.ts'
import { ROOT, loadAll, loadTutorials } from './lib.ts'
import { reports } from './verify-lib.ts'

const scriptsDir = join(ROOT, 'scripts')
const only = process.argv.slice(2)
const scripts = readdirSync(scriptsDir)
  .filter((n) => /^verify-.+\.ts$/.test(n) && n !== 'verify-lib.ts' && n !== 'verify-all.ts')
  .filter((n) => only.length === 0 || only.includes(n.replace(/^verify-|\.ts$/g, '')))
  .sort()

const problems: string[] = []
for (const id of only) {
  if (!scripts.includes(`verify-${id}.ts`)) problems.push(`指定したカテゴリ "${id}" の検算スクリプト scripts/verify-${id}.ts がない`)
}

for (const name of scripts) {
  try {
    await import(pathToFileURL(join(scriptsDir, name)).href)
  } catch (e) {
    problems.push(`${name} の実行中にエラー: ${e instanceof Error ? e.message : String(e)}`)
  }
}

// 入門編の例題の検算
const tutorialDir = join(ROOT, 'scripts/tutorials')
const tutorialScripts = existsSync(tutorialDir)
  ? readdirSync(tutorialDir).filter((n) => /^verify-.+\.ts$/.test(n)).filter((n) => only.length === 0 || only.includes(n.replace(/^verify-|\.ts$/g, ''))).sort()
  : []
for (const name of tutorialScripts) {
  try {
    await import(pathToFileURL(join(tutorialDir, name)).href)
  } catch (e) {
    problems.push(`tutorials/${name} の実行中にエラー: ${e instanceof Error ? e.message : String(e)}`)
  }
}
for (const t of loadTutorials().filter((t) => t.field === 'higengo' && (only.length === 0 || only.includes(t.category)))) {
  if (!reports.some((r) => r.field === 'higengo' && r.category === `入門/${t.category}`)) {
    problems.push(`higengo/入門/${t.category}: 例題の検算スクリプト scripts/tutorials/verify-${t.category}.ts がない`)
  }
}

const files = loadAll()
for (const c of categoriesOf('higengo').filter((c) => only.length === 0 || only.includes(c.id))) {
  const hasFile = files.some((f) => f.field === 'higengo' && f.category === c.id)
  if (hasFile && !reports.some((r) => r.field === 'higengo' && r.category === c.id)) {
    problems.push(`higengo/${c.id}: 検算スクリプト scripts/verify-${c.id}.ts がない`)
  }
}

let checked = 0
for (const r of reports) {
  checked += r.checked
  const mark = r.failures.length ? 'NG' : 'OK'
  console.log(`${mark}  ${r.field}/${r.category.padEnd(10)} ${r.checked}/${r.total}${r.category.startsWith('入門/') ? '例題' : '問'}`)
  for (const f of r.failures) problems.push(`${r.field}/${r.category}: ${f}`)
}

for (const p of problems) console.error(`エラー: ${p}`)
if (problems.length) {
  console.error(`\nverify 失敗（${problems.length}件）`)
  process.exit(1)
}
console.log(`\nverify OK（${reports.length}カテゴリ・${checked}問を検算）`)
