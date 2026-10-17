import type { Level } from './adaptive'
import type { Field, Question } from './types'

/** 練習の設定。URL のクエリにそのまま載せる（再読み込みしても同じ条件で出題できるように） */
export interface PracticeSetup {
  field: Field
  categories: string[]
  difficulties: (1 | 2 | 3)[]
  /** 0 は「全問」 */
  count: number
  calculator: boolean
  /** 正誤に合わせて難易度を上下させる（選んだ難易度の範囲の中で） */
  adaptive: boolean
  /** 解いたことのない問題を先に出す */
  fresh: boolean
}

export function setupToQuery(s: PracticeSetup): string {
  const p = new URLSearchParams({
    field: s.field,
    cats: s.categories.join(','),
    diff: s.difficulties.join(''),
    n: String(s.count),
    calc: s.calculator ? '1' : '0',
  })
  if (s.adaptive) p.set('adapt', '1')
  if (s.fresh) p.set('fresh', '1')
  return p.toString()
}

export function queryToSetup(p: URLSearchParams): PracticeSetup | null {
  const field = p.get('field') as Field | null
  const categories = (p.get('cats') ?? '').split(',').filter(Boolean)
  if (!field || categories.length === 0) return null
  const difficulties = [...(p.get('diff') ?? '123')].map(Number).filter((d): d is 1 | 2 | 3 => d === 1 || d === 2 || d === 3)
  return {
    field,
    categories,
    difficulties: difficulties.length ? difficulties : [1, 2, 3],
    count: Math.max(0, Number(p.get('n') ?? 10) || 0),
    calculator: p.get('calc') === '1',
    adaptive: p.get('adapt') === '1',
    fresh: p.get('fresh') === '1',
  }
}

/** 1問ぶんの解答結果 */
export interface AnswerItem {
  question: Question
  selected: number | null
  correct: boolean
  timeMs: number
  timedOut?: boolean
}

/** 結果画面に渡す内容 */
export interface SessionResult {
  mode: 'practice' | 'mock' | 'review' | 'today'
  title: string
  items: AnswerItem[]
  totalMs: number
  /** 「同じ条件でもう一度」用の URL */
  retryUrl?: string
  /** 電卓を使っていたか（解き直しでも同じにする） */
  calculator?: boolean
  /** 正誤で難易度を上下させたとき、分野ごとの難しさの移り変わり（出した問題の難易度の並び） */
  adaptive?: { field: Field; path: Level[] }[]
}
