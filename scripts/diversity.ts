/**
 * 出題の偏りの検査: npm run diversity
 *
 * 問題が「同じ型ばかり」にならないよう、カテゴリごとに次を確かめる。
 *  1. 出題パターン（src/data/taxonomy/<field>/<category>.json で全問に割り当てる）
 *     - 全問にパターンが割り当てられている（未定義のパターン名は不可）
 *     - パターンは4種類以上
 *     - どのパターンも使われている（問題数に応じた最低数）
 *     - 1つのパターンに集中していない（上限 max(25%, 1.6÷種類数)）
 *  2. 正答の位置（answer）が偏っていない（1つの位置が35%を超えない・0〜3番目はどれも使う）
 *  3. 難易度の比率（難1: 25〜45%、難2: 30〜50%、難3: 15〜35%）
 *  4. 似すぎた問題が無い
 *     - 本文（組問以外）＋設問文＋選択肢の文字3-gramの Jaccard 係数が 0.75 を超える組（同じ組問どうしは除く。
 *       カテゴリの半数以上に出てくる決まり文句の 3-gram は除いて比べる）
 *     - 非言語: 問題文・本文に出てくる数値の組み合わせ（3つ以上）が同じで、文面の類似度も 0.5 を超える組
 *
 *  5. 並び順で正答がわかってしまわない（数値の選択肢で、正答だけが大小の並びから外れていない）
 *
 * --strict を付けないときは、taxonomy ファイルが無いカテゴリは警告にとどめる。
 */
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { CATEGORIES } from '../src/data/categories.ts'
import type { Question } from '../src/lib/types.ts'
import { ROOT, loadAll } from './lib.ts'

export interface Taxonomy {
  /** パターンの id → 名前（例: "juni": "順位"） */
  subtypes: Record<string, string>
  /** 問題 id → パターンの id */
  assign: Record<string, string>
}

const strict = process.argv.includes('--strict')
const only = process.argv.slice(2).filter((a) => !a.startsWith('--'))
const TAXONOMY_DIR = join(ROOT, 'src/data/taxonomy')

function trigrams(s: string): Set<string> {
  const t = s.replace(/\s+/g, '')
  const out = new Set<string>()
  for (let i = 0; i + 3 <= t.length; i++) out.add(t.slice(i, i + 3))
  return out
}

function jaccard(a: Set<string>, b: Set<string>): number {
  if (!a.size || !b.size) return 0
  let inter = 0
  for (const x of a) if (b.has(x)) inter++
  return inter / (a.size + b.size - inter)
}

function numberSignature(q: Question): string | null {
  const nums = `${q.passage ?? ''} ${q.stem}`.replace(/,/g, '').match(/\d+(?:\.\d+)?/g) ?? []
  if (nums.length < 3) return null
  return [...nums].sort().join('|')
}

/** 選択肢の数値（比 a:b は a/b、分数 a/b、「1時間30分」「2分30秒」は秒に直す）。数値が読めなければ null */
function choiceValue(c: string): number | null {
  const t = c.replace(/,/g, '').replace(/−/g, '-')
  const time = t.match(/^(?:(\d+)時間)?(?:(\d+)分)?(?:(\d+(?:\.\d+)?)秒)?/)
  if (time && (time[1] || time[2] || time[3])) return (Number(time[1] ?? 0) * 60 + Number(time[2] ?? 0)) * 60 + Number(time[3] ?? 0)
  const ratio = t.match(/(-?\d+(?:\.\d+)?)\s*[:：]\s*(\d+(?:\.\d+)?)/)
  if (ratio) return Number(ratio[1]) / Number(ratio[2])
  const frac = t.match(/(-?\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/)
  if (frac) return Number(frac[1]) / Number(frac[2])
  const m = t.match(/-?\d+(?:\.\d+)?/)
  return m ? Number(m[0]) : null
}

function isMonotone(v: number[]): boolean {
  return v.every((x, i) => i === 0 || x > v[i - 1]) || v.every((x, i) => i === 0 || x < v[i - 1])
}

const errors: string[] = []
const warnings: string[] = []
const rows: string[] = []

for (const file of loadAll()) {
  const cat = CATEGORIES.find((c) => c.field === file.field && c.id === file.category)
  if (!cat) continue
  if (only.length && !only.includes(file.category) && !only.includes(`${file.field}/${file.category}`)) continue
  const key = `${file.field}/${file.category}`
  const qs = file.questions
  const n = qs.length
  const err = (m: string) => errors.push(`${key}: ${m}`)

  // 1. 出題パターン
  const taxPath = join(TAXONOMY_DIR, file.field, `${file.category}.json`)
  let patternSummary = '(パターン未定義)'
  if (!existsSync(taxPath)) {
    ;(strict ? errors : warnings).push(`${key}: パターン表 src/data/taxonomy/${file.field}/${file.category}.json が無い`)
  } else {
    const tax = JSON.parse(readFileSync(taxPath, 'utf8')) as Taxonomy
    const ids = Object.keys(tax.subtypes ?? {})
    const counts = new Map(ids.map((id) => [id, 0]))
    for (const q of qs) {
      const st = tax.assign?.[q.id]
      if (!st) err(`${q.id} にパターンが割り当てられていない`)
      else if (!counts.has(st)) err(`${q.id} のパターン "${st}" が subtypes に無い`)
      else counts.set(st, counts.get(st)! + 1)
    }
    for (const id of Object.keys(tax.assign ?? {})) {
      if (!qs.some((q) => q.id === id)) err(`パターン表に存在しない問題 ${id} がある`)
    }
    const k = ids.length
    if (k < 4) err(`パターンが ${k} 種類しかない（4種類以上にする）`)
    const minEach = Math.max(1, Math.floor(n / (k * 3)))
    const maxShare = Math.max(0.25, 1.6 / Math.max(k, 1))
    for (const [id, c] of counts) {
      if (c < minEach) err(`パターン「${tax.subtypes[id]}」が ${c}問（最低 ${minEach}問）`)
      if (c / n > maxShare + 1e-9) err(`パターン「${tax.subtypes[id]}」が ${c}問で ${Math.round((c / n) * 100)}%（上限 ${Math.round(maxShare * 100)}%）`)
    }
    patternSummary = [...counts].map(([id, c]) => `${tax.subtypes[id]}${c}`).join(' ')
  }

  // 2. 正答の位置
  const pos = new Map<number, number>()
  for (const q of qs) pos.set(q.answer, (pos.get(q.answer) ?? 0) + 1)
  for (const [p, c] of pos) if (n >= 20 && c / n > 0.35) err(`正答の位置 ${p + 1}番目が ${c}問（${Math.round((c / n) * 100)}%）に偏っている`)
  const minChoices = Math.min(...qs.map((q) => q.choices.length))
  for (let p = 0; p < Math.min(4, minChoices); p++) if (n >= 20 && !pos.has(p)) err(`正答が ${p + 1}番目の問題が1問も無い`)

  // 3. 難易度の比率
  const share = (d: number) => qs.filter((q) => q.difficulty === d).length / n
  const ranges: [number, number, number][] = [[1, 0.25, 0.45], [2, 0.3, 0.5], [3, 0.15, 0.35]]
  for (const [d, lo, hi] of ranges) {
    const s = share(d)
    if (n >= 20 && (s < lo - 1e-9 || s > hi + 1e-9)) err(`難易度${d}が ${Math.round(s * 100)}%（${Math.round(lo * 100)}〜${Math.round(hi * 100)}%にする）`)
  }

  // 4. 似すぎた問題
  // 本文（passage）も含めて比べる（同じ組問どうしは本文が同じなので比べない）。
  // カテゴリ内の半数以上の問題に出てくる 3-gram（「次の熟語の成り立ちとして」「アとイ」などの決まり文句）は除く
  const raw = qs.map((q) => trigrams(`${q.passage ?? ''}${q.stem}${q.choices.join('')}`))
  const df = new Map<string, number>()
  for (const g of raw) for (const x of g) df.set(x, (df.get(x) ?? 0) + 1)
  const grams = raw.map((g) => new Set([...g].filter((x) => df.get(x)! <= n / 2)))
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (qs[i].groupId && qs[i].groupId === qs[j].groupId) continue
      const sim = jaccard(grams[i], grams[j])
      if (sim > 0.75) err(`${qs[i].id} と ${qs[j].id} が似すぎている（類似度 ${sim.toFixed(2)}）`)
    }
  }
  if (file.field === 'higengo') {
    // 数値の組み合わせが同じで、文面もある程度似ている（類似度 0.5 超）組は、数値を使い回した焼き直しとみなす
    const sigs = qs.map(numberSignature)
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        if (!sigs[i] || sigs[i] !== sigs[j]) continue
        if (qs[i].groupId && qs[i].groupId === qs[j].groupId) continue
        const sim = jaccard(grams[i], grams[j])
        if (sim > 0.5) err(`${qs[i].id} と ${qs[j].id} は数値の組み合わせが同じで文面も似ている（類似度 ${sim.toFixed(2)}）`)
      }
    }
  }

  // 5. 並び順で正答がわかってしまう問題（数値の選択肢で、正答だけが大小の並びから外れている）
  for (const q of qs) {
    const vals = q.choices.map(choiceValue)
    // 数値の部分（分数・比を含む）と「約」を除いた残りが同じ形の選択肢どうしだけを比べる
    const templates = new Set(q.choices.map((c) => c.replace(/約/g, '').replace(/[\d,.]+(?:\s*[\/:：]\s*[\d.]+)?/g, '#')))
    // 「40円安い／80円高い」のように数値以外の部分が選択肢ごとに違うものは、数値だけでは比べられないので見ない
    if (vals.some((v) => v === null) || templates.size > 1 || new Set(vals).size < vals.length) continue
    const others = vals.filter((_, i) => i !== q.answer) as number[]
    if (others.length >= 3 && isMonotone(others) && !isMonotone(vals as number[])) {
      err(`${q.id} は正答だけが選択肢の大小の並びから外れていて、並び順で答えがわかる（選択肢を順に並べ直す）`)
    }
  }

  const posSummary = [...pos].sort((a, b) => a[0] - b[0]).map(([p, c]) => `${p + 1}:${c}`).join(' ')
  rows.push(`${key.padEnd(22)} ${String(n).padStart(3)}問  正答位置[${posSummary}]  ${patternSummary}`)
}

console.log(rows.join('\n'))
for (const w of warnings) console.warn(`警告: ${w}`)
for (const e of errors) console.error(`エラー: ${e}`)
if (errors.length) {
  console.error(`\ndiversity 失敗（${errors.length}件）`)
  process.exit(1)
}
console.log(`\ndiversity OK（警告 ${warnings.length}件）`)
