/**
 * 非言語の検算用ヘルパー。
 *
 * 各 scripts/verify-<category>.ts で、問題ごとに正答を「問題文の条件から計算し直して」突き合わせる。
 * 選択肢の中で計算結果に一致するものが「ちょうど1つ」あり、それが answer であることを確かめる。
 * （誤答の選択肢がたまたま正しい値になっている事故も、ここで検出できる）
 *
 *   const v = verify('higengo', 'sonneki')
 *   v.num('hg-sonneki-001', 1500 * 1.2 * 0.9)   // 「1,620円」などの数値と比較
 *   v.frac('hg-kakuritsu-001', 3, 8)             // 「3/8」形式の分数と比較（約分して比較）
 *   v.text('hg-suiron-001', 'アだけ')            // 文字列そのものと比較
 *   v.match('hg-xxx-001', (c) => ...)            // 任意の判定
 *   v.done()                                      // ファイル内の全問を検算したか確認
 *
 * 入門編の例題は verifyTutorial('higengo', 'sonneki') で同じように検算する（scripts/tutorials/verify-<category>.ts）。
 * 例題の id は "tut-hg-sonneki-1" の形。報告のカテゴリは "入門/sonneki" になる
 */
import type { Field, Question } from '../src/lib/types.ts'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Tutorial } from '../src/lib/types.ts'
import { TUTORIALS_DIR, loadFile, tutorialExamples } from './lib.ts'

export interface VerifyReport {
  field: Field
  category: string
  total: number
  checked: number
  failures: string[]
}

export const reports: VerifyReport[] = []

const ZEN = '０１２３４５６７８９．／－'
const HAN = '0123456789./-'

/** 全角数字・桁区切りを取り除いて、文字列中の最初の数値（分数も可）を取り出す */
export function parseNumber(s: string): number | null {
  const t = [...s].map((ch) => { const i = ZEN.indexOf(ch); return i >= 0 ? HAN[i] : ch }).join('').replace(/,/g, '')
  const frac = t.match(/(-?\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/)
  if (frac) return Number(frac[1]) / Number(frac[2])
  const m = t.match(/-?\d+(?:\.\d+)?/)
  return m ? Number(m[0]) : null
}

/** 「3/8」形式の分数を [分子, 分母] で返す */
export function parseFraction(s: string): [number, number] | null {
  const m = s.replace(/\s/g, '').match(/^(\d+)\/(\d+)$/)
  return m ? [Number(m[1]), Number(m[2])] : null
}

export function gcd(a: number, b: number): number {
  a = Math.abs(a); b = Math.abs(b)
  while (b) [a, b] = [b, a % b]
  return a
}

export function nearlyEqual(a: number, b: number, eps = 1e-9): boolean {
  return Math.abs(a - b) <= eps * Math.max(1, Math.abs(a), Math.abs(b))
}

/** 組合せ nCr */
export function C(n: number, r: number): number {
  if (r < 0 || r > n) return 0
  let x = 1
  for (let i = 0; i < r; i++) x = (x * (n - i)) / (i + 1)
  return Math.round(x)
}

/** 順列 nPr */
export function P(n: number, r: number): number {
  if (r < 0 || r > n) return 0
  let x = 1
  for (let i = 0; i < r; i++) x *= n - i
  return x
}

/** 配列のすべての並べ方 */
export function permutations<T>(items: T[]): T[][] {
  if (items.length <= 1) return [items.slice()]
  const out: T[][] = []
  items.forEach((x, i) => {
    for (const rest of permutations([...items.slice(0, i), ...items.slice(i + 1)])) out.push([x, ...rest])
  })
  return out
}

/** 直積（各位置の候補のすべての組合せ） */
export function product<T>(lists: T[][]): T[][] {
  return lists.reduce<T[][]>((acc, list) => acc.flatMap((a) => list.map((x) => [...a, x])), [[]])
}

/** 検算の対象（問題・入門編の例題に共通の部分） */
type Checkable = Pick<Question, 'id' | 'choices' | 'answer'>

export function verify(field: Field, category: string) {
  return makeVerifier(field, category, loadFile(field, category).questions)
}

/** 入門編（src/data/tutorials/<field>/<category>.json）の例題を検算する */
export function verifyTutorial(field: Field, category: string) {
  const tutorial = JSON.parse(readFileSync(join(TUTORIALS_DIR, field, `${category}.json`), 'utf8')) as Tutorial
  return makeVerifier(field, `入門/${category}`, tutorialExamples(tutorial))
}

function makeVerifier<Q extends Checkable>(field: Field, category: string, questions: Q[]) {
  const file = { questions }
  const byId = new Map<string, Q>(file.questions.map((q) => [q.id, q]))
  const checked = new Set<string>()
  const failures: string[] = []

  function match(id: string, pred: (choice: string) => boolean, expected: string) {
    const q = byId.get(id)
    if (!q) { failures.push(`${id}: 問題が見つからない`); return }
    if (checked.has(id)) failures.push(`${id}: 2回検算している`)
    checked.add(id)
    const hits = q.choices.map((c, i) => (pred(c) ? i : -1)).filter((i) => i >= 0)
    if (hits.length === 0) failures.push(`${id}: 計算結果 ${expected} に一致する選択肢がない（choices=${JSON.stringify(q.choices)}）`)
    else if (hits.length > 1) failures.push(`${id}: 計算結果 ${expected} に一致する選択肢が複数ある（${hits.join(',')}）`)
    else if (hits[0] !== q.answer) failures.push(`${id}: 計算上の正答は ${hits[0]}「${q.choices[hits[0]]}」だが answer=${q.answer}「${q.choices[q.answer]}」`)
  }

  return {
    questions: file.questions,
    get(id: string): Q {
      const q = byId.get(id)
      if (!q) throw new Error(`${id} が見つからない`)
      return q
    },
    match(id: string, pred: (choice: string) => boolean, label = '(条件)') {
      match(id, pred, label)
    },
    num(id: string, value: number, eps = 1e-9) {
      match(id, (c) => { const n = parseNumber(c); return n !== null && nearlyEqual(n, value, eps) }, String(value))
    },
    frac(id: string, numerator: number, denominator: number) {
      const g = gcd(numerator, denominator)
      const [a, b] = [numerator / g, denominator / g]
      match(id, (c) => {
        if (b === 1 && parseNumber(c) === a && !c.includes('/')) return true
        const f = parseFraction(c)
        if (!f) return false
        const h = gcd(f[0], f[1])
        return f[0] / h === a && f[1] / h === b
      }, `${a}/${b}`)
    },
    text(id: string, value: string) {
      match(id, (c) => c.trim() === value.trim(), JSON.stringify(value))
    },
    done() {
      const missing = file.questions.filter((q) => !checked.has(q.id)).map((q) => q.id)
      if (missing.length) failures.push(`未検算の問題: ${missing.join(', ')}`)
      reports.push({ field, category, total: file.questions.length, checked: checked.size, failures })
    },
  }
}
