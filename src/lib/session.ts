import type { Field, Question } from './types'

/** 練習の設定。URL のクエリにそのまま載せる（再読み込みしても同じ条件で出題できるように） */
export interface PracticeSetup {
  field: Field
  categories: string[]
  difficulties: (1 | 2 | 3)[]
  /** 0 は「全問」 */
  count: number
  calculator: boolean
}

export function setupToQuery(s: PracticeSetup): string {
  const p = new URLSearchParams({
    field: s.field,
    cats: s.categories.join(','),
    diff: s.difficulties.join(''),
    n: String(s.count),
    calc: s.calculator ? '1' : '0',
  })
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
  mode: 'practice' | 'mock' | 'review'
  title: string
  items: AnswerItem[]
  totalMs: number
  /** 「同じ条件でもう一度」用の URL */
  retryUrl?: string
  /** 電卓を使っていたか（解き直しでも同じにする） */
  calculator?: boolean
}
